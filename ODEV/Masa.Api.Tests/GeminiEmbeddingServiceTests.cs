
using System.Net;
using System.Text;
using Masa.Api.Packs;
using Microsoft.Extensions.Configuration;

namespace Masa.Api.Tests;

public class GeminiEmbeddingServiceTests
{
    [Fact]
    public async Task Document_embedding_returns_vector()
    {
        var handler = new FakeHttpHandler(
            """
            {
                "embedding": {
                    "values": [0.1, 0.2, 0.3]
                }
            }
            """);

        using var http = new HttpClient(handler)
        {
            BaseAddress = new Uri("https://generativelanguage.googleapis.com/")
        };

        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Llm:ApiKey"] = "test-api-key"
            })
            .Build();

        var service = new GeminiEmbeddingService(http, configuration);

        var result = await service.EmbedDocumentAsync(
            "RAG is a retrieval system.",
            CancellationToken.None);

        Assert.Equal(3, result.Length);
        Assert.Equal(0.1f, result[0], 5);
        Assert.Equal(0.2f, result[1], 5);
        Assert.Equal(0.3f, result[2], 5);
    }

    [Fact]
    public async Task Query_embedding_sends_retrieval_query_task_type()
    {
        var handler = new FakeHttpHandler(
            """
            {
                "embedding": {
                    "values": [0.5, 0.6]
                }
            }
            """);

        using var http = new HttpClient(handler)
        {
            BaseAddress = new Uri("https://generativelanguage.googleapis.com/")
        };

        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Llm:ApiKey"] = "test-api-key"
            })
            .Build();

        var service = new GeminiEmbeddingService(http, configuration);

        await service.EmbedQueryAsync(
            "What is RAG?",
            CancellationToken.None);

        Assert.Contains(
            "RETRIEVAL_QUERY",
            handler.RequestBody);
    }

    [Fact]
    public async Task Empty_text_throws_exception()
    {
        var handler = new FakeHttpHandler("{}");

        using var http = new HttpClient(handler);

        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Llm:ApiKey"] = "test-api-key"
            })
            .Build();

        var service = new GeminiEmbeddingService(http, configuration);

        await Assert.ThrowsAsync<ArgumentException>(
            () => service.EmbedDocumentAsync(
                " ",
                CancellationToken.None));
    }

    private sealed class FakeHttpHandler(string responseJson)
        : HttpMessageHandler
    {
        public string RequestBody { get; private set; } = "";

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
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
