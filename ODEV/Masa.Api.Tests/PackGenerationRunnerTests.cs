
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

    [Fact]
    public async Task Imbalanced_answers_are_balanced_automatically()
    {
        var pack = PackValidatorTests.ValidPack();

        foreach (var question in pack["questions"]!.AsArray())
        {
            question!["correctChoice"] = "B";
        }

        var model = new FakeStudyPackModel(pack.ToJsonString());
        var runner = new PackGenerationRunner(model, _validator);

        var result = await runner.GenerateAsync(
            "Test prompt",
            JsonNode.Parse("{}")!,
            CancellationToken.None);

        Assert.True(result.IsValid, result.Validation.Error);
        Assert.Single(result.Attempts);

        var questions = result.Validation.Pack!.Questions;

        Assert.Equal(3, questions.Count(q => q.CorrectChoice == "A"));
        Assert.Equal(3, questions.Count(q => q.CorrectChoice == "B"));
        Assert.Equal(2, questions.Count(q => q.CorrectChoice == "C"));
        Assert.Equal(2, questions.Count(q => q.CorrectChoice == "D"));

        foreach (var question in questions)
        {
            var correctIndex = Array.IndexOf(
                new[] { "A", "B", "C", "D" },
                question.CorrectChoice);

            Assert.Equal("b", question.Choices![correctIndex]);
        }
    }

    [Fact]
    public async Task Shuffled_choice_labels_preserve_the_actual_correct_answer()
    {
        var pack = PackValidatorTests.ValidPack();

        foreach (var question in pack["questions"]!.AsArray())
        {
            question!["choices"] = new JsonArray(
                "A) Yanlış seçenek bir",
                "C) Gerçek doğru cevap",
                "B) Yanlış seçenek iki",
                "D) Yanlış seçenek üç");

            question["correctChoice"] = "C";
        }

        var model = new FakeStudyPackModel(pack.ToJsonString());
        var runner = new PackGenerationRunner(model, _validator);

        var result = await runner.GenerateAsync(
            "Test prompt",
            JsonNode.Parse("{}")!,
            CancellationToken.None);

        Assert.True(result.IsValid, result.Validation.Error);

        var questions = result.Validation.Pack!.Questions;

        for (var i = 0; i < questions.Count; i++)
        {
            var question = questions[i];

            var correctIndex = Array.IndexOf(
                new[] { "A", "B", "C", "D" },
                question.CorrectChoice);

            Assert.Equal("Gerçek doğru cevap", RemoveLabel(
                question.Choices![correctIndex]));

            for (var j = 0; j < 4; j++)
            {
                Assert.StartsWith(
                    $"{new[] { "A", "B", "C", "D" }[j]}) ",
                    question.Choices[j]);
            }
        }
    }

    [Fact]
    public void Validator_rejects_choice_labels_that_do_not_match_positions()
    {
        var pack = PackValidatorTests.ValidPack();

        var firstQuestion = pack["questions"]![0]!;

        firstQuestion["choices"] = new JsonArray(
            "A) Birinci seçenek",
            "C) İkinci seçenek",
            "B) Üçüncü seçenek",
            "D) Dördüncü seçenek");

        var result = _validator.Validate(pack.ToJsonString());

        Assert.False(result.IsValid);
        Assert.Contains("etiketleri", result.Error);
    }

    private static string RemoveLabel(string value)
    {
        var index = value.IndexOf(')');

        return index >= 0
            ? value[(index + 1)..].Trim()
            : value;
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

