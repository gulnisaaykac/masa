

using Masa.Api.Materials;

namespace Masa.Api.Packs;

public sealed record StoredVector(
    TextChunk Chunk,
    float[] Embedding
);

public sealed record VectorSearchResult(
    StoredVector Vector,
    float Score
);

public sealed class InMemoryVectorStore
{
    private readonly List<StoredVector> _vectors = [];
    private readonly Lock _lock = new();

    public int Count
    {
        get
        {
            lock (_lock)
                return _vectors.Count;
        }
    }

    public void Add(
        TextChunk chunk,
        float[] embedding)
    {
        ArgumentNullException.ThrowIfNull(chunk);
        ArgumentNullException.ThrowIfNull(embedding);

        if (embedding.Length == 0)
            throw new ArgumentException(
                "Embedding boş olamaz.",
                nameof(embedding));

        lock (_lock)
        {
            _vectors.Add(new StoredVector(
                chunk,
                embedding.ToArray()));
        }
    }

    // Eski Search metodu korunmuştur.
    public IReadOnlyList<StoredVector> Search(
        float[] queryEmbedding,
        int topK = 5)
    {
        return SearchWithScores(queryEmbedding, topK)
            .Select(result => result.Vector)
            .ToList();
    }

    // Benzerlik puanlarıyla birlikte sonuç döndürür.
    public IReadOnlyList<VectorSearchResult> SearchWithScores(
        float[] queryEmbedding,
        int topK = 5)
    {
        ArgumentNullException.ThrowIfNull(queryEmbedding);

        if (queryEmbedding.Length == 0)
            throw new ArgumentException(
                "Sorgu embedding'i boş olamaz.",
                nameof(queryEmbedding));

        if (topK <= 0)
            throw new ArgumentOutOfRangeException(nameof(topK));

        List<StoredVector> snapshot;

        lock (_lock)
            snapshot = _vectors.ToList();

        return snapshot
            .Select(vector => new VectorSearchResult(
                vector,
                CosineSimilarity(
                    queryEmbedding,
                    vector.Embedding)))
            .OrderByDescending(item => item.Score)
            .Take(topK)
            .ToList();
    }

    public void Clear()
    {
        lock (_lock)
            _vectors.Clear();
    }

    public static float CosineSimilarity(
        float[] first,
        float[] second)
    {
        ArgumentNullException.ThrowIfNull(first);
        ArgumentNullException.ThrowIfNull(second);

        if (first.Length == 0 || second.Length == 0)
            throw new ArgumentException(
                "Vektörler boş olamaz.");

        if (first.Length != second.Length)
            throw new ArgumentException(
                "Vektör boyutları eşit olmalıdır.");

        double dotProduct = 0;
        double firstMagnitude = 0;
        double secondMagnitude = 0;

        for (var i = 0; i < first.Length; i++)
        {
            dotProduct += first[i] * second[i];
            firstMagnitude += first[i] * first[i];
            secondMagnitude += second[i] * second[i];
        }

        if (firstMagnitude == 0 || secondMagnitude == 0)
            return 0;

        return (float)(
            dotProduct /
            (Math.Sqrt(firstMagnitude) *
             Math.Sqrt(secondMagnitude))
        );
    }
}
