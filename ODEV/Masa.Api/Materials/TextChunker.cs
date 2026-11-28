
namespace Masa.Api.Materials;

public sealed record TextChunk(
    int Index,
    int PageNumber,
    string Text
);

public sealed class TextChunker
{
    public const int ChunkSize = 1000;
    public const int Overlap = 150;

    public IReadOnlyList<TextChunk> Chunk(
        IEnumerable<MaterialPageRow> pages)
    {
        var chunks = new List<TextChunk>();
        var index = 0;

        foreach (var page in pages)
        {
            var text = page.Text.Trim();

            if (string.IsNullOrWhiteSpace(text))
                continue;

            var start = 0;

            while (start < text.Length)
            {
                var length = Math.Min(
                    ChunkSize,
                    text.Length - start
                );

                var end = start + length;

                if (end < text.Length)
                {
                    var breakPoint = text.LastIndexOf(
                        ' ',
                        end - 1,
                        length
                    );

                    if (breakPoint > start)
                        end = breakPoint;
                }

                var chunkText = text[start..end].Trim();

                if (chunkText.Length > 0)
                {
                    chunks.Add(new TextChunk(
                        index++,
                        page.PageNumber,
                        chunkText
                    ));
                }

                if (end >= text.Length)
                    break;

                start = Math.Max(
                    start + 1,
                    end - Overlap
                );
            }
        }

        return chunks;
    }
}
