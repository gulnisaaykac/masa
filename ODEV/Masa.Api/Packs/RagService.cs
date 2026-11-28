
using System.Text;
using Masa.Api.Materials;

namespace Masa.Api.Packs;

public sealed class RagService(IEmbeddingService embeddings)
{
    private const int TopKPerCategory = 3;

    private static readonly string[] RetrievalQueries =
    [
        "Dersin ana konusu, temel fikirleri ve önemli konu başlıkları nelerdir?",
        "Ders içerisinde geçen önemli kavramlar, terimler ve tanımları nelerdir?",
        "Flashcard oluşturmak için kullanılabilecek önemli bilgiler, açıklamalar ve soru cevaplar nelerdir?",
        "Sınavda sorulabilecek önemli bilgiler, kurallar, yöntemler ve ayrıntılar nelerdir?",
        "Metinde belirtilen sınav tarihleri, teslim tarihleri ve önemli zaman bilgileri nelerdir?"
    ];

    public async Task<string> BuildContextAsync(
        IEnumerable<MaterialPageRow> pages,
        CancellationToken ct)
    {
        var chunks = new TextChunker().Chunk(pages);

        if (chunks.Count == 0)
            throw new InvalidOperationException(
                "RAG için kullanılabilir metin bulunamadı.");

        var store = new InMemoryVectorStore();

        // PDF parçalarının embedding işlemi tek toplu istekte yapılır.
        var documentTexts = chunks
            .Select(chunk => chunk.Text)
            .ToList();

        var documentVectors = await embeddings.EmbedDocumentsAsync(
            documentTexts,
            ct);

        if (documentVectors.Count != chunks.Count)
            throw new InvalidOperationException(
                "Embedding sayısı metin parçası sayısıyla eşleşmiyor.");

        for (var i = 0; i < chunks.Count; i++)
        {
            store.Add(chunks[i], documentVectors[i]);
        }

        // Beş retrieval sorgusu da tek toplu istekte dönüştürülür.
        var queryVectors = await embeddings.EmbedQueriesAsync(
            RetrievalQueries,
            ct);

        if (queryVectors.Count != RetrievalQueries.Length)
            throw new InvalidOperationException(
                "Retrieval embedding sayısı beklenenle eşleşmiyor.");

        var selectedChunks = new Dictionary<int, StoredVector>();

        for (var i = 0; i < queryVectors.Count; i++)
        {
            ct.ThrowIfCancellationRequested();

            var results = store.Search(
                queryVectors[i],
                TopKPerCategory);

            foreach (var result in results)
            {
                selectedChunks.TryAdd(
                    result.Chunk.Index,
                    result);
            }
        }

        var context = new StringBuilder();

        foreach (var item in selectedChunks.Values
                     .OrderBy(x => x.Chunk.PageNumber)
                     .ThenBy(x => x.Chunk.Index))
        {
            context.AppendLine(
                $"[PDF Sayfa {item.Chunk.PageNumber}]");

            context.AppendLine(item.Chunk.Text);
            context.AppendLine();
        }

        return context.ToString().Trim();
    }
}

