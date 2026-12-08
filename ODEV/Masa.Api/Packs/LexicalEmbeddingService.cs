using System.Text.RegularExpressions;

namespace Masa.Api.Packs;

/// <summary>
/// Harici embedding API'si olmadan (Groq) basit kelime frekansı vektörü üretir.
/// RAG seçimi için yeterlidir; Gemini embedding yerine kullanılır.
/// </summary>
public sealed partial class LexicalEmbeddingService : IEmbeddingService
{
    private const int Dimensions = 256;

    public Task<float[]> EmbedDocumentAsync(string text, CancellationToken ct) =>
        Task.FromResult(Embed(text));

    public Task<float[]> EmbedQueryAsync(string text, CancellationToken ct) =>
        Task.FromResult(Embed(text));

    public Task<IReadOnlyList<float[]>> EmbedDocumentsAsync(
        IReadOnlyList<string> texts,
        CancellationToken ct) =>
        Task.FromResult<IReadOnlyList<float[]>>(texts.Select(Embed).ToList());

    public Task<IReadOnlyList<float[]>> EmbedQueriesAsync(
        IReadOnlyList<string> texts,
        CancellationToken ct) =>
        Task.FromResult<IReadOnlyList<float[]>>(texts.Select(Embed).ToList());

    private static float[] Embed(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            throw new ArgumentException("Metin boş olamaz.", nameof(text));

        var vector = new float[Dimensions];
        var tokens = TokenRegex().Matches(text.ToLowerInvariant());

        foreach (Match match in tokens)
        {
            var token = match.Value;
            if (token.Length < 2) continue;

            var bucket = (uint)StringComparer.Ordinal.GetHashCode(token) % Dimensions;
            vector[bucket] += 1f;
        }

        var norm = MathF.Sqrt(vector.Sum(v => v * v));
        if (norm > 0)
        {
            for (var i = 0; i < vector.Length; i++)
                vector[i] /= norm;
        }

        return vector;
    }

    [GeneratedRegex(@"[\p{L}\p{N}]+", RegexOptions.CultureInvariant)]
    private static partial Regex TokenRegex();
}
