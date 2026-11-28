
using Masa.Api.Materials;

namespace Masa.Api.Tests;

public class TextChunkerTests
{
    private readonly TextChunker _chunker = new();

    [Fact]
    public void Short_text_creates_one_chunk()
    {
        var pages = new[]
        {
            new MaterialPageRow
            {
                PageNumber = 1,
                Text = "RAG is a retrieval augmented generation system."
            }
        };

        var result = _chunker.Chunk(pages);

        Assert.Single(result);
        Assert.Equal(1, result[0].PageNumber);
        Assert.Contains("RAG", result[0].Text);
    }

    [Fact]
    public void Long_text_is_split_into_overlapping_chunks()
    {
        var pages = new[]
        {
            new MaterialPageRow
            {
                PageNumber = 1,
                Text = new string('a', 2500)
            }
        };

        var result = _chunker.Chunk(pages);

        Assert.Equal(3, result.Count);
        Assert.Equal(1000, result[0].Text.Length);
        Assert.Equal(1000, result[1].Text.Length);
        Assert.Equal(800, result[2].Text.Length);

        Assert.Equal(0, result[0].Index);
        Assert.Equal(1, result[1].Index);
        Assert.Equal(2, result[2].Index);
    }

    [Fact]
    public void Empty_pages_are_ignored()
    {
        var pages = new[]
        {
            new MaterialPageRow
            {
                PageNumber = 1,
                Text = ""
            },
            new MaterialPageRow
            {
                PageNumber = 2,
                Text = "   "
            }
        };

        var result = _chunker.Chunk(pages);

        Assert.Empty(result);
    }

    [Fact]
    public void Chunks_preserve_original_page_numbers()
    {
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

        var result = _chunker.Chunk(pages);

        Assert.Equal(3, result[0].PageNumber);
        Assert.Equal(7, result[1].PageNumber);
    }
}
