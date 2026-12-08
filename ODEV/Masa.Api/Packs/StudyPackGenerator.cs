
using System.Data;
using System.Text;
using System.Text.Json;
using Dapper;
using Masa.Api.Common;
using Masa.Api.Data;
using Masa.Api.Materials;

namespace Masa.Api.Packs;

public sealed class StudyPackGenerator(
    SqlConnectionFactory db,
    PromptStore prompts,
    IStudyPackModel model,
    PackValidator validator,
    RagService rag,
    IHostEnvironment env,
    ILogger<StudyPackGenerator> logger)
{
    public static readonly TimeSpan Timeout = TimeSpan.FromSeconds(180);

    private static readonly JsonSerializerOptions CamelCase =
        new(JsonSerializerDefaults.Web);

    public async Task<GenerateResponse> GenerateAsync(
        int userId,
        int materialId,
        CancellationToken cancellationToken)
    {
        using var conn = db.Create();

        var material = await conn.QuerySingleOrDefaultAsync<MaterialRow>(
            "sp_Material_Get",
            new { Id = materialId, UserId = userId },
            commandType: CommandType.StoredProcedure)
            ?? throw ApiException.NotFound("Malzeme bulunamadı.");

        if (material.Status == MaterialStatus.Preparing)
            throw ApiException.Validation("Paket zaten hazırlanıyor.");

        await SetStatus(
            conn,
            userId,
            materialId,
            MaterialStatus.Preparing,
            null);

        try
        {
            using var timeout = CancellationTokenSource
                .CreateLinkedTokenSource(cancellationToken);

            timeout.CancelAfter(Timeout);

            var token = timeout.Token;

            var pages = (await conn.QueryAsync<MaterialPageRow>(
                "sp_MaterialPage_List",
                new { MaterialId = materialId, UserId = userId },
                commandType: CommandType.StoredProcedure)).ToList();

            var bundle = await prompts.LoadAsync(token);

            var ragContext = await rag.BuildContextAsync(
                pages,
                token);

            var prompt = BuildPrompt(bundle, ragContext);

            var runner = new PackGenerationRunner(model, validator);

            var generation = await runner.GenerateAsync(
                prompt,
                bundle.Schema,
                token);

            // Başarısız denemelerin ham cevaplarını logla.
            foreach (var attempt in generation.Attempts)
            {
                if (!attempt.Validation.IsValid)
                {
                    await WriteRawLog(
                        materialId,
                        attempt.Number,
                        attempt.Raw,
                        attempt.Validation.Error!);
                }
            }

            if (!generation.IsValid)
            {
                var error = generation.Validation.Error
                    ?? "Paket doğrulanamadı.";

                logger.LogWarning(
                    "Paket doğrulanamadı. MaterialId: {MaterialId}, Error: {Error}, Attempts: {Attempts}",
                    materialId,
                    error,
                    generation.Attempts.Count);

                await SetStatus(
                    conn,
                    userId,
                    materialId,
                    MaterialStatus.Failed,
                    Shorten(error));

                throw ApiException.PackInvalid(error);
            }

            var pack = generation.Validation.Pack!;

            var studyPackId = await conn.QuerySingleAsync<int>(
                "sp_StudyPack_Save",
                new
                {
                    MaterialId = materialId,
                    UserId = userId,
                    PromptVersion = bundle.Version,
                    pack.Summary,
                    TermsJson = JsonSerializer.Serialize(
                        pack.Terms,
                        CamelCase),
                    CardsJson = JsonSerializer.Serialize(
                        pack.Cards,
                        CamelCase),
                    QuestionsJson = JsonSerializer.Serialize(
                        pack.Questions,
                        CamelCase),
                    DatesJson = JsonSerializer.Serialize(
                        pack.Dates,
                        CamelCase),
                },
                commandType: CommandType.StoredProcedure);

            logger.LogInformation(
                "StudyPack başarıyla kaydedildi. MaterialId: {MaterialId}, StudyPackId: {StudyPackId}, Attempts: {Attempts}",
                materialId,
                studyPackId,
                generation.Attempts.Count);

            return new GenerateResponse(
                materialId,
                studyPackId,
                MaterialStatus.Ready,
                bundle.Version,
                material.Truncated);
        }
        catch (OperationCanceledException ex)
        {
            logger.LogError(
                ex,
                "Paket üretimi zaman aşımına uğradı veya iptal edildi. MaterialId: {MaterialId}",
                materialId);

            await SetStatus(
                conn,
                userId,
                materialId,
                MaterialStatus.Failed,
                "Paket zamanında hazırlanamadı.");

            throw ApiException.PackInvalid(
                "Paket zamanında hazırlanamadı.");
        }
        catch (Exception ex)
        {
            logger.LogError(
                ex,
                "Paket üretimi başarısız. MaterialId: {MaterialId}",
                materialId);

            await SetStatus(
                conn,
                userId,
                materialId,
                MaterialStatus.Failed,
                "Paket hazırlanamadı.");

            throw;
        }
    }

    public static string BuildPrompt(
        PromptBundle bundle,
        string ragContext)
    {
        var sb = new StringBuilder(bundle.Instruction)
            .Append("\n\n");

        foreach (var example in bundle.Examples)
            sb.Append(example.ToJsonString()).Append("\n\n");

        sb.AppendLine(
            "Ders materyalinden RAG ile getirilen ilgili içerikler:");

        sb.AppendLine(ragContext);

        return sb.ToString();
    }

    private static Task SetStatus(
        IDbConnection conn,
        int userId,
        int materialId,
        string status,
        string? message) =>
        conn.ExecuteAsync(
            "sp_Material_SetStatus",
            new
            {
                Id = materialId,
                UserId = userId,
                Status = status,
                ErrorMessage = message
            },
            commandType: CommandType.StoredProcedure);

    private async Task WriteRawLog(
        int materialId,
        int attempt,
        string raw,
        string error)
    {
        try
        {
            var dir = Path.Combine(
                env.ContentRootPath,
                "logs");

            Directory.CreateDirectory(dir);

            var file = Path.Combine(
                dir,
                $"pack-{materialId}-{DateTime.UtcNow:yyyyMMddHHmmssfff}-attempt{attempt}.json");

            await File.WriteAllTextAsync(
                file,
                $"// {error}\n{raw}");
        }
        catch (Exception ex)
        {
            logger.LogWarning(
                ex,
                "Ham model cevabı loglanamadı.");
        }
    }

    private static string Shorten(string s) =>
        s.Length <= 200 ? s : s[..200];
}
