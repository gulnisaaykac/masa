
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace Masa.Api.Packs;

public sealed record PackValidationResult(ValidPack? Pack, string? Error)
{
    public bool IsValid => Pack is not null;
}

/// <summary>
/// Gemini structured output sonrasında JSON ve içerik kalitesini doğrular.
/// Kurallara uymayan içerikleri değiştirmeden reddeder.
/// </summary>
public sealed class PackValidator
{
    public const int SummaryMaxLength = 1200;
    public const int TermsMin = 5, TermsMax = 8;
    public const int CardCount = 10, QuestionCount = 10;

    private static readonly string[] ChoiceLetters = ["A", "B", "C", "D"];
    private static readonly string[] EventTypes = ["sinav", "teslim"];

    private static readonly Regex ChoicePrefix = new(
        @"^\s*(?:\(([A-D])\)|([A-D])[\)\.:\-])\s*",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public PackValidationResult Validate(string rawJson)
    {
        StudyPackContent? content;

        try
        {
            content = JsonSerializer.Deserialize<StudyPackContent>(
                rawJson,
                JsonOptions);
        }
        catch (JsonException)
        {
            return Fail("Model cevabı JSON değil.");
        }

        if (content is null)
            return Fail("Model cevabı boş.");

        // SUMMARY
        if (IsBlank(content.Summary) ||
            content.Summary!.Length > SummaryMaxLength)
        {
            return Fail(
                $"Özet boş veya {SummaryMaxLength} karakterden uzun.");
        }

        // TERMS
        var terms = content.Terms ?? [];

        if (terms.Count is < TermsMin or > TermsMax)
        {
            return Fail(
                $"Terim sayısı {TermsMin}-{TermsMax} arasında olmalı ({terms.Count}).");
        }

        if (terms.Any(t =>
                t is null ||
                IsBlank(t.Word) ||
                IsBlank(t.Definition)))
        {
            return Fail("Terimde kelime veya tanım boş.");
        }

        var normalizedTerms = terms
            .Select(t => Normalize(t.Word!))
            .ToList();

        if (HasDuplicates(normalizedTerms))
            return Fail("Tekrarlanan terimler bulundu.");

        // CARDS
        var cards = content.Cards ?? [];

        if (cards.Count != CardCount)
            return Fail($"Kart sayısı {CardCount} olmalı ({cards.Count}).");

        if (cards.Any(c =>
                c is null ||
                IsBlank(c.Front) ||
                IsBlank(c.Back)))
        {
            return Fail("Kartta ön veya arka yüz boş.");
        }

        var normalizedCardFronts = cards
            .Select(c => Normalize(c.Front!))
            .ToList();

        if (HasDuplicates(normalizedCardFronts))
            return Fail("Tekrarlanan flashcard soruları bulundu.");

        // QUESTIONS
        var questions = content.Questions ?? [];

        if (questions.Count != QuestionCount)
        {
            return Fail(
                $"Soru sayısı {QuestionCount} olmalı ({questions.Count}).");
        }

        foreach (var q in questions)
        {
            if (q is null || IsBlank(q.Text))
                return Fail("Soru metni boş.");

            if (q.Choices is not { Count: 4 } ||
                q.Choices.Any(IsBlank))
            {
                return Fail("Her soruda dört dolu şık olmalı.");
            }

            if (!ChoiceLetters.Contains(q.CorrectChoice))
                return Fail("Doğru şık A, B, C veya D olmalı.");

            if (IsBlank(q.Explanation))
                return Fail("Soru açıklaması boş.");

            var choiceLabels = new List<string?>();
            var normalizedChoices = new List<string>();

            foreach (var choice in q.Choices)
            {
                var text = choice!;
                var match = ChoicePrefix.Match(text);

                if (match.Success)
                {
                    var label = match.Groups[1].Success
                        ? match.Groups[1].Value
                        : match.Groups[2].Value;

                    choiceLabels.Add(label.ToUpperInvariant());
                    text = text[match.Length..].Trim();
                }
                else
                {
                    choiceLabels.Add(null);
                }

                normalizedChoices.Add(Normalize(text));
            }

            var hasLabels = choiceLabels.Any(label => label is not null);

            if (hasLabels)
            {
                if (choiceLabels.Any(label => label is null))
                {
                    return Fail(
                        "Seçeneklerin harf etiketleri eksik veya tutarsız.");
                }

                for (var i = 0; i < ChoiceLetters.Length; i++)
                {
                    if (choiceLabels[i] != ChoiceLetters[i])
                    {
                        return Fail(
                            "Seçenek etiketleri A, B, C, D sırasıyla eşleşmiyor.");
                    }
                }
            }

            if (normalizedChoices.Any(string.IsNullOrWhiteSpace))
                return Fail("Seçenek etiketi dışında metin boş olamaz.");

            if (HasDuplicates(normalizedChoices))
            {
                return Fail(
                    "Bir soruda birbirinin aynısı olan seçenekler bulundu.");
            }
        }

        // DUPLICATE QUESTIONS
        var normalizedQuestions = questions
            .Select(q => Normalize(q.Text!))
            .ToList();

        if (HasDuplicates(normalizedQuestions))
            return Fail("Tekrarlanan çoktan seçmeli sorular bulundu.");

        // CORRECT ANSWER DISTRIBUTION
        var answerCounts = ChoiceLetters.ToDictionary(
            letter => letter,
            letter => questions.Count(q =>
                string.Equals(
                    q.CorrectChoice,
                    letter,
                    StringComparison.Ordinal)));

        foreach (var letter in ChoiceLetters)
        {
            var count = answerCounts[letter];

            if (count is < 2 or > 4)
            {
                return Fail(
                    $"Doğru cevap dağılımı hatalı. {letter} seçeneği " +
                    $"{count} kez doğru. Her seçenek 2-4 kez doğru olmalı.");
            }
        }

        // DATES
        var dates = new List<ValidDate>();

        foreach (var d in content.Dates ?? [])
        {
            if (d is null)
                return Fail("Tarih kaydı boş.");

            if (!EventTypes.Contains(d.EventType))
            {
                return Fail(
                    "Tarih türü yalnız sinav veya teslim olabilir.");
            }

            if (IsBlank(d.DueAt))
                continue;

            if (!DateTime.TryParse(
                    d.DueAt,
                    CultureInfo.InvariantCulture,
                    DateTimeStyles.AdjustToUniversal |
                    DateTimeStyles.AssumeUniversal,
                    out var dueAt))
            {
                return Fail("Tarih okunamadı.");
            }

            if (IsBlank(d.Title))
                return Fail("Tarih başlığı boş.");

            dates.Add(new ValidDate(
                d.Title!.Trim(),
                dueAt,
                d.EventType!));
        }

        return new PackValidationResult(
            new ValidPack(
                content.Summary!.Trim(),
                terms,
                cards,
                questions,
                dates),
            null);
    }

    private static string Normalize(string value)
    {
        var normalized = value
            .Normalize(NormalizationForm.FormKC)
            .ToLowerInvariant()
            .Trim();

        normalized = Regex.Replace(
            normalized,
            @"\s+",
            " ");

        normalized = Regex.Replace(
            normalized,
            @"[^\p{L}\p{N}\s]",
            "");

        return normalized;
    }

    private static bool HasDuplicates(IEnumerable<string> values)
    {
        var list = values.ToList();

        return list.Count != list
            .Distinct(StringComparer.Ordinal)
            .Count();
    }

    private static bool IsBlank(string? value) =>
        string.IsNullOrWhiteSpace(value);

    private static PackValidationResult Fail(string error) =>
        new(null, error);
}


