
using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;

namespace Masa.Api.Packs;

public interface IStudyPackModel
{
    /// <summary>Modelin ham JSON cevabını döner; doğrulama PackValidator'da.</summary>
    Task<string> GenerateJsonAsync(string prompt, JsonNode schema, CancellationToken ct);
}

/// <summary>Gemini generateContent REST çağrısı; geçici hatalarda otomatik yeniden dener.</summary>
public sealed class GeminiClient(
    HttpClient http,
    IConfiguration configuration,
    IHostEnvironment env) : IStudyPackModel
{
    private const int MaxAttempts = 3;

    public async Task<string> GenerateJsonAsync(
        string prompt,
        JsonNode schema,
        CancellationToken ct)
    {
        // Development ortamında sahte cevap dosyası verilirse model çağrılmaz.
        var fake = configuration["Llm:FakeResponseFile"];

        if (env.IsDevelopment() && !string.IsNullOrWhiteSpace(fake))
        {
            return await File.ReadAllTextAsync(
                Path.GetFullPath(Path.Combine(env.ContentRootPath, fake)), ct);
        }

        var apiKey = configuration["Llm:ApiKey"];

        if (string.IsNullOrWhiteSpace(apiKey))
            throw new InvalidOperationException(
                "Llm:ApiKey user-secrets içinde tanımlı değil.");

        var model = configuration["Llm:Model"] ?? "gemini-3.8-flash";

        var body = new JsonObject
        {
            ["contents"] = new JsonArray
            {
                new JsonObject
                {
                    ["role"] = "user",
                    ["parts"] = new JsonArray
                    {
                        new JsonObject { ["text"] = prompt }
                    }
                }
            },
            ["generationConfig"] = new JsonObject
            {
                ["responseMimeType"] = "application/json",
                ["responseJsonSchema"] = schema.DeepClone()
            }
        };

        for (var attempt = 1; attempt <= MaxAttempts; attempt++)
        {
            ct.ThrowIfCancellationRequested();

            using var request = new HttpRequestMessage(
                HttpMethod.Post,
                $"v1beta/models/{Uri.EscapeDataString(model)}:generateContent")
            {
                Content = JsonContent.Create(body)
            };

            request.Headers.Add("x-goog-api-key", apiKey);

            using var response = await http.SendAsync(request, ct);

            if (response.IsSuccessStatusCode)
            {
                var json = await response.Content.ReadFromJsonAsync<JsonNode>(ct);

                var result = json?["candidates"]?[0]?["content"]?["parts"]?[0]?["text"]
                    ?.GetValue<string>();

                if (string.IsNullOrWhiteSpace(result))
                    throw new InvalidOperationException(
                        "Gemini boş veya geçersiz bir cevap döndürdü.");

                return result;
            }

            var errorBody = await response.Content.ReadAsStringAsync(ct);

            var retryable =
                response.StatusCode == HttpStatusCode.TooManyRequests ||
                response.StatusCode == HttpStatusCode.ServiceUnavailable ||
                (int)response.StatusCode >= 500;

            if (!retryable || attempt == MaxAttempts)
            {
                throw new HttpRequestException(
                    $"Gemini {(int)response.StatusCode}: {errorBody}",
                    null,
                    response.StatusCode);
            }

            var delaySeconds = Math.Pow(2, attempt);

            // Sunucu Retry-After bildirirse onu tercih et.
            if (response.Headers.RetryAfter?.Delta is TimeSpan retryAfter)
            {
                delaySeconds = Math.Max(
                    delaySeconds,
                    retryAfter.TotalSeconds);
            }

            await Task.Delay(
                TimeSpan.FromSeconds(delaySeconds), ct);
        }

        throw new InvalidOperationException(
            "Gemini isteği tamamlanamadı.");
    }
}

