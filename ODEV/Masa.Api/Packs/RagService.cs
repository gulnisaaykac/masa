

using System.Text;
using Masa.Api.Materials;

namespace Masa.Api.Packs;

public sealed class RagService(IEmbeddingService embeddings)
{
    private const int TopKPerCategory = 3;
    private const int MaxContextChars = 18000;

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

        Console.WriteLine(
            $"Toplam chunk sayısı: {chunks.Count}");

        var store = new InMemoryVectorStore();

        // Belge parçalarının embedding işlemi.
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

        Console.WriteLine(
            $"Vektör deposundaki kayıt sayısı: {store.Count}");

        // Retrieval sorgularının embedding işlemi.
        var queryVectors = await embeddings.EmbedQueriesAsync(
            RetrievalQueries,
            ct);

        if (queryVectors.Count != RetrievalQueries.Length)
            throw new InvalidOperationException(
                "Retrieval embedding sayısı beklenenle eşleşmiyor.");

        var selectedChunks = new Dictionary<int, StoredVector>();

        // Her sorgu için en benzer chunk'ları bul.
        for (var i = 0; i < queryVectors.Count; i++)
        {
            ct.ThrowIfCancellationRequested();

            var results = store.SearchWithScores(
                queryVectors[i],
                TopKPerCategory);

            Console.WriteLine(
                $"--- Retrieval Sorgusu {i + 1} ---");

            foreach (var result in results)
            {
                Console.WriteLine(
                    $"Sayfa: {result.Vector.Chunk.PageNumber} | " +
                    $"Chunk: {result.Vector.Chunk.Index} | " +
                    $"Benzerlik: {result.Score:F4}");

                selectedChunks.TryAdd(
                    result.Vector.Chunk.Index,
                    result.Vector);
            }
        }

        Console.WriteLine(
            $"Benzersiz seçilen chunk sayısı: {selectedChunks.Count}");

        // Seçilen chunk'ları sayfa sırasına göre bağlama dönüştür.
        var context = new StringBuilder();

        foreach (var item in selectedChunks.Values
                     .OrderBy(x => x.Chunk.PageNumber)
                     .ThenBy(x => x.Chunk.Index))
        {
            var block =
                $"[PDF Sayfa {item.Chunk.PageNumber}]\n{item.Chunk.Text}\n\n";

            if (context.Length + block.Length > MaxContextChars)
                break;

            context.Append(block);
        }

        var contextText = context.ToString().Trim();
        if (contextText.Length == 0)
            throw new InvalidOperationException(
                "RAG için kullanılabilir metin bulunamadı.");

        return contextText;
    }
}
