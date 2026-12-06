
using Masa.Api.Materials;
using Masa.Api.Packs;

namespace Masa.Api.Tests;

public class RagServiceTests
{
    [Fact]
    public async Task BuildContext_returns_retrieved_chunks()
    {
        var embeddings = new FakeEmbeddingService();
        var service = new RagService(embeddings);

        var pages = new[]
        {
            new MaterialPageRow
            {
                PageNumber = 2,
                Text = new string('A', 2500)
            }
        };

        var result = await service.BuildContextAsync(
            pages,
            CancellationToken.None);

        Assert.Contains("[PDF Sayfa 2]", result);
        Assert.Contains(new string('A', 100), result);

        Assert.Equal(1, embeddings.DocumentBatchCallCount);
        Assert.Equal(1, embeddings.QueryBatchCallCount);
    }

    [Fact]
    public async Task BuildContext_removes_duplicate_chunks()
    {
        var embeddings = new FakeEmbeddingService();
        var service = new RagService(embeddings);

        var pages = new[]
        {
            new MaterialPageRow
            {
                PageNumber = 1,
                Text = "First page content."
            }
        };

        var result = await service.BuildContextAsync(
            pages,
            CancellationToken.None);

        Assert.Equal(
            1,
            CountOccurrences(result, "[PDF Sayfa 1]"));
    }

    [Fact]
    public async Task BuildContext_throws_when_pages_are_empty()
    {
        var embeddings = new FakeEmbeddingService();
        var service = new RagService(embeddings);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.BuildContextAsync(
                Array.Empty<MaterialPageRow>(),
                CancellationToken.None));

        Assert.Equal(0, embeddings.DocumentBatchCallCount);
        Assert.Equal(0, embeddings.QueryBatchCallCount);
    }

    [Fact]
    public async Task BuildContext_preserves_page_numbers()
    {
        var embeddings = new FakeEmbeddingService();
        var service = new RagService(embeddings);

        var pages = new[]
        {
            new MaterialPageRow
            {
                PageNumber = 3,
                Text = "First page content."
            },
            new MaterialPageRow
            {
                PageNumber = 7,
                Text = "Second page content."
            }
        };

        var result = await service.BuildContextAsync(
            pages,
            CancellationToken.None);

        Assert.Contains("[PDF Sayfa 3]", result);
        Assert.Contains("[PDF Sayfa 7]", result);
    }

    private static int CountOccurrences(
        string text,
        string search)
    {
        return (text.Length - text.Replace(search, "").Length)
            / search.Length;
    }

    private sealed class FakeEmbeddingService : IEmbeddingService
    {
        public int DocumentBatchCallCount { get; private set; }
        public int QueryBatchCallCount { get; private set; }

        public Task<float[]> EmbedDocumentAsync(
            string text,
            CancellationToken ct)
        {
            ct.ThrowIfCancellationRequested();
            return Task.FromResult(new float[] { 1f, 0f });
        }

        public Task<float[]> EmbedQueryAsync(
            string text,
            CancellationToken ct)
        {
            ct.ThrowIfCancellationRequested();
            return Task.FromResult(new float[] { 1f, 0f });
        }

        public Task<IReadOnlyList<float[]>> EmbedDocumentsAsync(
            IReadOnlyList<string> texts,
            CancellationToken ct)
        {
            ct.ThrowIfCancellationRequested();
            DocumentBatchCallCount++;

            IReadOnlyList<float[]> result = texts
                .Select(_ => new float[] { 1f, 0f })
                .ToList();

            return Task.FromResult(result);
        }

        public Task<IReadOnlyList<float[]>> EmbedQueriesAsync(
            IReadOnlyList<string> texts,
            CancellationToken ct)
        {
            ct.ThrowIfCancellationRequested();
            QueryBatchCallCount++;

            IReadOnlyList<float[]> result = texts
                .Select(_ => new float[] { 1f, 0f })
                .ToList();

            return Task.FromResult(result);
        }
    }
}


