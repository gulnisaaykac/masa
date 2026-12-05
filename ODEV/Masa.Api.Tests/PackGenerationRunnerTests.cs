
using System.Text.Json.Nodes;
using Masa.Api.Packs;

namespace Masa.Api.Tests;

public class PackGenerationRunnerTests
{
    private readonly PackValidator _validator = new();

    [Fact]
    public async Task First_attempt_success_does_not_retry()
    {
        var validJson = PackValidatorTests.ValidPack().ToJsonString();
        var model = new FakeStudyPackModel(validJson);

        var runner = new PackGenerationRunner(model, _validator);

        var result = await runner.GenerateAsync(
            "Test prompt",
            JsonNode.Parse("{}")!,
            CancellationToken.None);

        Assert.True(result.IsValid);
        Assert.Single(result.Attempts);
        Assert.Equal(1, model.CallCount);
    }

    [Fact]
    public async Task Second_attempt_success_returns_valid_pack()
    {
        var validJson = PackValidatorTests.ValidPack().ToJsonString();

        var model = new FakeStudyPackModel(
            "{}",
            validJson);

        var runner = new PackGenerationRunner(model, _validator);

        var result = await runner.GenerateAsync(
            "Test prompt",
            JsonNode.Parse("{}")!,
            CancellationToken.None);

        Assert.True(result.IsValid);
        Assert.Equal(2, result.Attempts.Count);
        Assert.Equal(2, model.CallCount);
        Assert.NotNull(result.Validation.Pack);

        Assert.Contains(
            "ÖNCEKİ ÜRETİM DOĞRULAMADAN GEÇEMEDİ",
            model.Prompts[1]);
    }

    [Fact]
    public async Task Two_failed_attempts_return_invalid_result()
    {
        var model = new FakeStudyPackModel(
            "{}",
            "{}");

        var runner = new PackGenerationRunner(model, _validator);

        var result = await runner.GenerateAsync(
            "Test prompt",
            JsonNode.Parse("{}")!,
            CancellationToken.None);

        Assert.False(result.IsValid);
        Assert.Equal(2, result.Attempts.Count);
        Assert.Equal(2, model.CallCount);
        Assert.Null(result.Validation.Pack);
    }

    private sealed class FakeStudyPackModel(params string[] responses)
        : IStudyPackModel
    {
        private int _index;

        public int CallCount => _index;

        public List<string> Prompts { get; } = [];

        public Task<string> GenerateJsonAsync(
            string prompt,
            JsonNode schema,
            CancellationToken ct)
        {
            ct.ThrowIfCancellationRequested();

            Prompts.Add(prompt);

            if (_index >= responses.Length)
            {
                throw new InvalidOperationException(
                    "Beklenenden fazla model çağrısı yapıldı.");
            }

            var response = responses[_index];
            _index++;

            return Task.FromResult(response);
        }
    }
}
