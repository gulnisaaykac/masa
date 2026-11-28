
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
}

public sealed class GeminiEmbeddingService(
    HttpClient http,
    IConfiguration configuration) : IEmbeddingService
{
    private const string Model = "gemini-embedding-001";

    public Task<float[]> EmbedDocumentAsync(
        string text,
        CancellationToken ct)
    {
        return EmbedAsync(text, "RETRIEVAL_DOCUMENT", ct);
    }

    public Task<float[]> EmbedQueryAsync(
        string text,
        CancellationToken ct)
    {
        return EmbedAsync(text, "RETRIEVAL_QUERY", ct);
    }

    private async Task<float[]> EmbedAsync(
        string text,
        string taskType,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(text))
            throw new ArgumentException("Metin boş olamaz.", nameof(text));

        var apiKey = configuration["Llm:ApiKey"];

        if (string.IsNullOrWhiteSpace(apiKey))
            throw new InvalidOperationException(
                "Llm:ApiKey user-secrets içinde tanımlı değil.");

        var body = new JsonObject
        {
            ["content"] = new JsonObject
            {
                ["parts"] = new JsonArray
                {
                    new JsonObject { ["text"] = text }
                }
            },
            ["taskType"] = taskType,
            ["outputDimensionality"] = 768
        };

        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            $"v1beta/models/{Model}:embedContent")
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

        var values = json?["embedding"]?["values"]?.AsArray();

        if (values is null || values.Count == 0)
            throw new InvalidOperationException(
                "Gemini boş embedding cevabı döndürdü.");

        return values
            .Select(value => (float)value!.GetValue<double>())
            .ToArray();
    }
}
