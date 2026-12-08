
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace Masa.Api.Packs;

public sealed record PackGenerationAttempt(
    int Number,
    string Raw,
    PackValidationResult Validation);

public sealed record PackGenerationResult(
    IReadOnlyList<PackGenerationAttempt> Attempts)
{
    public bool IsValid =>
        Attempts.Count > 0 && Attempts[^1].Validation.IsValid;

    public PackValidationResult Validation => Attempts[^1].Validation;

    public string Raw => Attempts[^1].Raw;
}

public sealed class PackGenerationRunner(
    IStudyPackModel model,
    PackValidator validator)
{
    public const int MaxAttempts = 2;

    private static readonly string[] ChoiceLetters =
        ["A", "B", "C", "D"];

    private static readonly Regex ChoicePrefix = new(
        @"^\s*(?:\(([A-D])\)|([A-D])[\)\.:\-])\s*",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    public async Task<PackGenerationResult> GenerateAsync(
        string prompt,
        JsonNode schema,
        CancellationToken cancellationToken)
    {
        var attempts = new List<PackGenerationAttempt>();

        for (var attempt = 1; attempt <= MaxAttempts; attempt++)
        {
            cancellationToken.ThrowIfCancellationRequested();

            var currentPrompt = attempt == 1
                ? prompt
                : BuildRetryPrompt(
                    prompt,
                    attempts[^1].Validation.Error!);

            var raw = StripCodeFence(await model.GenerateJsonAsync(
                currentPrompt,
                schema,
                cancellationToken));

            var balancedRaw = BalanceAnswerDistribution(raw);
            var validation = validator.Validate(balancedRaw);

            attempts.Add(new PackGenerationAttempt(
                attempt,
                raw,
                validation));

            if (validation.IsValid)
                break;
        }

        return new PackGenerationResult(attempts);
    }

    private static string StripCodeFence(string raw)
    {
        var text = raw.Trim();
        if (!text.StartsWith("```", StringComparison.Ordinal))
            return text;

        var firstNl = text.IndexOf('\n');
        if (firstNl < 0) return text;

        text = text[(firstNl + 1)..];
        var end = text.LastIndexOf("```", StringComparison.Ordinal);
        if (end >= 0) text = text[..end];
        return text.Trim();
    }

    private static string BalanceAnswerDistribution(string raw)
    {
        JsonObject? root;

        try
        {
            root = JsonNode.Parse(raw) as JsonObject;
        }
        catch (JsonException)
        {
            return raw;
        }

        if (root?["questions"] is not JsonArray questions ||
            questions.Count != PackValidator.QuestionCount)
        {
            return raw;
        }

        for (var i = 0; i < questions.Count; i++)
        {
            if (questions[i] is not JsonObject question ||
                question["choices"] is not JsonArray choices ||
                choices.Count != 4 ||
                question["correctChoice"] is not JsonValue correctNode)
            {
                return raw;
            }

            string? correctChoice;

            try
            {
                correctChoice = correctNode.GetValue<string>()?.ToUpperInvariant();
            }
            catch (InvalidOperationException)
            {
                return raw;
            }

            if (correctChoice is null ||
                !ChoiceLetters.Contains(correctChoice))
            {
                return raw;
            }

            var optionTexts = new List<string>();
            var optionLabels = new List<string?>();

            foreach (var choice in choices)
            {
                if (choice is not JsonValue value)
                    return raw;

                string? text;

                try
                {
                    text = value.GetValue<string>();
                }
                catch (InvalidOperationException)
                {
                    return raw;
                }

                if (text is null)
                    return raw;

                var match = ChoicePrefix.Match(text);

                if (match.Success)
                {
                    var label = match.Groups[1].Success
                        ? match.Groups[1].Value
                        : match.Groups[2].Value;

                    optionLabels.Add(label.ToUpperInvariant());
                    optionTexts.Add(text[match.Length..].Trim());
                }
                else
                {
                    optionLabels.Add(null);
                    optionTexts.Add(text.Trim());
                }
            }

            var hasLabels = optionLabels.Any(label => label is not null);

            // Etiketler varsa dördü de bulunmalı ve benzersiz olmalı.
            if (hasLabels)
            {
                if (optionLabels.Any(label => label is null) ||
                    optionLabels.Distinct(StringComparer.Ordinal).Count() != 4)
                {
                    return raw;
                }
            }

            // Doğru cevabı önce etiketine göre bul.
            // Etiket yoksa mevcut JSON sözleşmesine göre dizi sırasını kullan.
            var correctIndex = hasLabels
                ? optionLabels.FindIndex(label => label == correctChoice)
                : Array.IndexOf(ChoiceLetters, correctChoice);

            if (correctIndex < 0)
                return raw;

            var correctText = optionTexts[correctIndex];

            if (string.IsNullOrWhiteSpace(correctText))
                return raw;

            var distractors = optionTexts
                .Where((_, index) => index != correctIndex)
                .ToList();

            // 10 soru için dağılım:
            // A=3, B=3, C=2, D=2.
            var targetIndex = i % 4;

            var reordered = new List<string>(4);
            var distractorIndex = 0;

            for (var position = 0; position < 4; position++)
            {
                var text = position == targetIndex
                    ? correctText
                    : distractors[distractorIndex++];

                if (string.IsNullOrWhiteSpace(text))
                    return raw;

                // Etiketli girdilerde yeni konuma uygun etiketi yaz.
                reordered.Add(hasLabels
                    ? $"{ChoiceLetters[position]}) {text}"
                    : text);
            }

            question["choices"] = new JsonArray(
                reordered
                    .Select(text => (JsonNode?)JsonValue.Create(text))
                    .ToArray());

            question["correctChoice"] = ChoiceLetters[targetIndex];
        }

        return root.ToJsonString();
    }

    private static string BuildRetryPrompt(
        string originalPrompt,
        string validationError)
    {
        var sb = new StringBuilder(originalPrompt);

        sb.AppendLine();
        sb.AppendLine("ÖNCEKİ ÜRETİM DOĞRULAMADAN GEÇEMEDİ.");
        sb.AppendLine("Aşağıdaki hatayı düzelt ve paketin tamamını yeniden üret.");
        sb.AppendLine();
        sb.AppendLine("Doğrulama hatası:");
        sb.AppendLine(validationError);
        sb.AppendLine();
        sb.AppendLine("Önemli kurallar:");
        sb.AppendLine("- Önceki JSON'u kısmen değil, tamamen yeniden üret.");
        sb.AppendLine("- Bütün şema ve içerik kurallarına uy.");
        sb.AppendLine("- Her soruda dört farklı seçenek üret.");
        sb.AppendLine("- Doğru cevap metnini ve doğru cevap harfini eşleştir.");
        sb.AppendLine("- Seçenekleri A), B), C), D) sırasıyla etiketle.");
        sb.AppendLine("- Tekrarlanan soru ve kartlardan kaçın.");
        sb.AppendLine("- Kaynakta bulunmayan bilgi uydurma.");
        sb.AppendLine("- Yalnızca geçerli JSON döndür.");

        return sb.ToString();
    }
}
