
using Masa.Api.Materials;
using Masa.Api.Packs;

namespace Masa.Api.Tests;

public class InMemoryVectorStoreTests
{
    private readonly InMemoryVectorStore _store = new();

    [Fact]
    public void Add_stores_vector()
    {
        var chunk = new TextChunk(0, 1, "RAG is a system.");

        _store.Add(chunk, [1f, 0f]);

        Assert.Equal(1, _store.Count);
    }

    [Fact]
    public void Search_returns_most_similar_chunk_first()
    {
        var first = new TextChunk(0, 1, "RAG information.");
        var second = new TextChunk(1, 2, "Unrelated information.");
        var third = new TextChunk(2, 3, "Retrieval information.");

        _store.Add(first, [1f, 0f]);
        _store.Add(second, [0f, 1f]);
        _store.Add(third, [0.9f, 0.1f]);

        var result = _store.Search([1f, 0f], topK: 2);

        Assert.Equal(2, result.Count);
        Assert.Equal(first.Text, result[0].Chunk.Text);
        Assert.Equal(third.Text, result[1].Chunk.Text);
    }

    [Fact]
    public void Search_returns_only_top_k_results()
    {
        _store.Add(new TextChunk(0, 1, "First"), [1f, 0f]);
        _store.Add(new TextChunk(1, 1, "Second"), [0f, 1f]);
        _store.Add(new TextChunk(2, 1, "Third"), [0.5f, 0.5f]);

        var result = _store.Search([1f, 0f], topK: 1);

        Assert.Single(result);
    }

    [Fact]
    public void Clear_removes_all_vectors()
    {
        _store.Add(
            new TextChunk(0, 1, "Test"),
            [1f, 0f]);

        _store.Clear();

        Assert.Equal(0, _store.Count);
    }

    [Fact]
    public void Cosine_similarity_of_identical_vectors_is_one()
    {
        var result = InMemoryVectorStore.CosineSimilarity(
            [1f, 0f],
            [1f, 0f]);

        Assert.Equal(1f, result, 5);
    }

    [Fact]
    public void Different_vector_dimensions_throw_exception()
    {
        Assert.Throws<ArgumentException>(() =>
            InMemoryVectorStore.CosineSimilarity(
                [1f, 0f],
                [1f, 0f, 0f]));
    }

    [Fact]
    public void Zero_vector_returns_zero_similarity()
    {
        var result = InMemoryVectorStore.CosineSimilarity(
            [0f, 0f],
            [1f, 0f]);

        Assert.Equal(0f, result);
    }
}
