
using System.Text;
using System.Text.Json.Nodes;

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
                : BuildRetryPrompt(prompt, attempts[^1].Validation.Error!);

            var raw = await model.GenerateJsonAsync(
                currentPrompt,
                schema,
                cancellationToken);

            var validation = validator.Validate(raw);

            attempts.Add(new PackGenerationAttempt(
                attempt,
                raw,
                validation));

            if (validation.IsValid)
                break;
        }

        return new PackGenerationResult(attempts);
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
        sb.AppendLine("- Doğru cevap dağılımını kontrol et.");
        sb.AppendLine("- Tekrarlanan soru ve kartlardan kaçın.");
        sb.AppendLine("- Kaynakta bulunmayan bilgi uydurma.");
        sb.AppendLine("- Yalnızca geçerli JSON döndür.");

        return sb.ToString();
    }
}
