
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
        var chunker = new TextChunker();
        var chunks = chunker.Chunk(pages);

        if (chunks.Count == 0)
            throw new InvalidOperationException(
                "RAG için kullanılabilir metin bulunamadı.");

        // Her üretim işlemi için bağımsız vektör deposu.
        var store = new InMemoryVectorStore();

        // PDF parçalarını embedding vektörlerine dönüştür.
        foreach (var chunk in chunks)
        {
            ct.ThrowIfCancellationRequested();

            var vector = await embeddings.EmbedDocumentAsync(
                chunk.Text,
                ct);

            store.Add(chunk, vector);
        }

        // Farklı çalışma paketi ihtiyaçları için retrieval yap.
        var selectedChunks = new Dictionary<int, StoredVector>();

        foreach (var query in RetrievalQueries)
        {
            ct.ThrowIfCancellationRequested();

            var queryVector = await embeddings.EmbedQueryAsync(
                query,
                ct);

            var results = store.Search(
                queryVector,
                TopKPerCategory);

            foreach (var result in results)
            {
                selectedChunks.TryAdd(
                    result.Chunk.Index,
                    result);
            }
        }

        // Tekrarlanan parçaları kaldır ve sayfa sırasına göre birleştir.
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
