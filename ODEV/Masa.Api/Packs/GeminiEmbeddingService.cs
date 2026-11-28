
using System.Net.Http.Json;
using System.Text.Json.Nodes;

namespace Masa.Api.Packs;

public interface IEmbeddingService
{
    Task<float[]> EmbedDocumentAsync(
        string text,
        CancellationToken ct);

    Task<float[]> EmbedQueryAsync(
        string text,
        CancellationToken ct);

    Task<IReadOnlyList<float[]>> EmbedDocumentsAsync(
        IReadOnlyList<string> texts,
        CancellationToken ct);

    Task<IReadOnlyList<float[]>> EmbedQueriesAsync(
        IReadOnlyList<string> texts,
        CancellationToken ct);
}

public sealed class GeminiEmbeddingService(
    HttpClient http,
    IConfiguration configuration) : IEmbeddingService
{
    private const string Model = "gemini-embedding-001";
    private const int Dimensions = 768;

    public Task<float[]> EmbedDocumentAsync(
        string text,
        CancellationToken ct)
    {
        return EmbedSingleAsync(text, "RETRIEVAL_DOCUMENT", ct);
    }

    public Task<float[]> EmbedQueryAsync(
        string text,
        CancellationToken ct)
    {
        return EmbedSingleAsync(text, "RETRIEVAL_QUERY", ct);
    }

    public Task<IReadOnlyList<float[]>> EmbedDocumentsAsync(
        IReadOnlyList<string> texts,
        CancellationToken ct)
    {
        return EmbedBatchAsync(texts, "RETRIEVAL_DOCUMENT", ct);
    }

    public Task<IReadOnlyList<float[]>> EmbedQueriesAsync(
        IReadOnlyList<string> texts,
        CancellationToken ct)
    {
        return EmbedBatchAsync(texts, "RETRIEVAL_QUERY", ct);
    }

    private async Task<float[]> EmbedSingleAsync(
        string text,
        string taskType,
        CancellationToken ct)
    {
        var result = await EmbedBatchAsync(
            [text],
            taskType,
            ct);

        return result[0];
    }

    private async Task<IReadOnlyList<float[]>> EmbedBatchAsync(
        IReadOnlyList<string> texts,
        string taskType,
        CancellationToken ct)
    {
        if (texts.Count == 0)
            return [];

        if (texts.Any(string.IsNullOrWhiteSpace))
            throw new ArgumentException(
                "Metin listesinde boş içerik bulunamaz.",
                nameof(texts));

        var apiKey = configuration["Llm:ApiKey"];

        if (string.IsNullOrWhiteSpace(apiKey))
            throw new InvalidOperationException(
                "Llm:ApiKey user-secrets içinde tanımlı değil.");

        var requests = new JsonArray();

        foreach (var text in texts)
        {
            requests.Add(new JsonObject
            {
                ["model"] = $"models/{Model}",
                ["content"] = new JsonObject
                {
                    ["parts"] = new JsonArray
                    {
                        new JsonObject { ["text"] = text }
                    }
                },
                ["taskType"] = taskType,
                ["outputDimensionality"] = Dimensions
            });
        }

        var body = new JsonObject
        {
            ["requests"] = requests
        };

        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            $"v1beta/models/{Model}:batchEmbedContents")
        {
            Content = JsonContent.Create(body)
        };

        request.Headers.Add("x-goog-api-key", apiKey);

        using var response = await http.SendAsync(request, ct);

        if (!response.IsSuccessStatusCode)
        {
            var error = await response.Content.ReadAsStringAsync(ct);

            throw new HttpRequestException(
                $"Gemini Embedding {(int)response.StatusCode}: {error}");
        }

        var json = await response.Content.ReadFromJsonAsync<JsonNode>(ct);
        var embeddings = json?["embeddings"]?.AsArray();

        if (embeddings is null || embeddings.Count != texts.Count)
            throw new InvalidOperationException(
                "Gemini embedding sonuç sayısı beklenenle eşleşmiyor.");

        var result = new List<float[]>();

        foreach (var embedding in embeddings)
        {
            var values = embedding?["values"]?.AsArray();

            if (values is null || values.Count != Dimensions)
                throw new InvalidOperationException(
                    "Gemini geçersiz boyutta embedding döndürdü.");

            result.Add(values
                .Select(value => (float)value!.GetValue<double>())
                .ToArray());
        }

        return result;
    }
}

