
using System.Net;
using System.Text;
using System.Text.Json;
using Masa.Api.Packs;
using Microsoft.Extensions.Configuration;

namespace Masa.Api.Tests;

public class GeminiEmbeddingServiceTests
{
    [Fact]
    public async Task Document_embedding_returns_vector()
    {
        var handler = new FakeHttpHandler(
            CreateResponse(CreateVector(0.1f, 0.2f, 0.3f)));

        using var http = CreateHttpClient(handler);
        var service = new GeminiEmbeddingService(
            http,
            CreateConfiguration());

        var result = await service.EmbedDocumentAsync(
            "RAG is a retrieval system.",
            CancellationToken.None);

        Assert.Equal(768, result.Length);
        Assert.Equal(0.1f, result[0], 5);
        Assert.Equal(0.2f, result[1], 5);
        Assert.Equal(0.3f, result[2], 5);

        Assert.Contains("RETRIEVAL_DOCUMENT", handler.RequestBody);
        Assert.Contains("batchEmbedContents", handler.RequestUrl);
    }

    [Fact]
    public async Task Query_embedding_sends_retrieval_query_task_type()
    {
        var handler = new FakeHttpHandler(
            CreateResponse(CreateVector(0.5f, 0.6f)));

        using var http = CreateHttpClient(handler);
        var service = new GeminiEmbeddingService(
            http,
            CreateConfiguration());

        var result = await service.EmbedQueryAsync(
            "What is RAG?",
            CancellationToken.None);

        Assert.Equal(768, result.Length);
        Assert.Contains("RETRIEVAL_QUERY", handler.RequestBody);
    }

    [Fact]
    public async Task Empty_text_throws_exception()
    {
        var handler = new FakeHttpHandler("{}");

        using var http = CreateHttpClient(handler);
        var service = new GeminiEmbeddingService(
            http,
            CreateConfiguration());

        await Assert.ThrowsAsync<ArgumentException>(
            () => service.EmbedDocumentAsync(
                " ",
                CancellationToken.None));
    }

    [Fact]
    public async Task Batch_embedding_returns_all_vectors()
    {
        var handler = new FakeHttpHandler(
            CreateResponse(
                CreateVector(0.1f, 0.2f),
                CreateVector(0.3f, 0.4f)));

        using var http = CreateHttpClient(handler);
        var service = new GeminiEmbeddingService(
            http,
            CreateConfiguration());

        var result = await service.EmbedDocumentsAsync(
            ["First text", "Second text"],
            CancellationToken.None);

        Assert.Equal(2, result.Count);
        Assert.Equal(768, result[0].Length);
        Assert.Equal(768, result[1].Length);
    }

    private static float[] CreateVector(
        float first,
        float second,
        float third = 0f)
    {
        var vector = new float[768];

        vector[0] = first;
        vector[1] = second;
        vector[2] = third;

        return vector;
    }

    private static string CreateResponse(params float[][] vectors)
    {
        return JsonSerializer.Serialize(new
        {
            embeddings = vectors.Select(vector => new
            {
                values = vector
            })
        });
    }

    private static HttpClient CreateHttpClient(FakeHttpHandler handler)
    {
        return new HttpClient(handler)
        {
            BaseAddress = new Uri(
                "https://generativelanguage.googleapis.com/")
        };
    }

    private static IConfiguration CreateConfiguration()
    {
        return new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Llm:ApiKey"] = "test-api-key"
            })
            .Build();
    }

    private sealed class FakeHttpHandler(string responseJson)
        : HttpMessageHandler
    {
        public string RequestBody { get; private set; } = "";
        public string RequestUrl { get; private set; } = "";

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            RequestUrl = request.RequestUri!.ToString();

            RequestBody = await request.Content!
                .ReadAsStringAsync(cancellationToken);

            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(
                    responseJson,
                    Encoding.UTF8,
                    "application/json")
            };
        }
    }
}


