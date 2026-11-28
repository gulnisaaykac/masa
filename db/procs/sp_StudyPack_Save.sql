USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_StudyPack_Save
    @UserId int,
    @MaterialId int,
    @Summary nvarchar(max),
    @RawJson nvarchar(max) = NULL,
    @PromptVersion nvarchar(20),
    @TermsJson nvarchar(max),
    @CardsJson nvarchar(max),
    @QuestionsJson nvarchar(max),
    @DatesJson nvarchar(max)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @RawJson IS NULL SET @RawJson = N'{}';
    IF @TermsJson IS NULL SET @TermsJson = N'[]';
    IF @CardsJson IS NULL SET @CardsJson = N'[]';
    IF @QuestionsJson IS NULL SET @QuestionsJson = N'[]';
    IF @DatesJson IS NULL SET @DatesJson = N'[]';

    IF @Summary IS NULL OR LEN(LTRIM(RTRIM(@Summary))) = 0
        OR ISJSON(@RawJson) <> 1
        OR ISJSON(@TermsJson) <> 1
        OR ISJSON(@CardsJson) <> 1
        OR ISJSON(@QuestionsJson) <> 1
        OR ISJSON(@DatesJson) <> 1
    BEGIN
        RAISERROR('VALIDATION', 16, 1);
        RETURN;
    END

    DECLARE @CourseId int;
    DECLARE @Status nvarchar(20);

    SELECT @CourseId = m.CourseId, @Status = m.Status
    FROM dbo.Materials m
    INNER JOIN dbo.Courses c ON c.Id = m.CourseId
    WHERE m.Id = @MaterialId
      AND c.UserId = @UserId;

    IF @CourseId IS NULL
    BEGIN
        RAISERROR('NOT_FOUND', 16, 1);
        RETURN;
    END

    IF @Status <> N'hazirlaniyor'
    BEGIN
        RAISERROR('VALIDATION', 16, 1);
        RETURN;
    END

    IF (SELECT COUNT(*) FROM OPENJSON(@CardsJson)) NOT BETWEEN 1 AND 10
    BEGIN
        RAISERROR('VALIDATION', 16, 1);
        RETURN;
    END

    BEGIN TRY
        BEGIN TRAN;

        DELETE FROM dbo.StudyPacks WHERE MaterialId = @MaterialId;

        INSERT INTO dbo.StudyPacks (MaterialId, Summary, RawJson, PromptVersion)
        VALUES (@MaterialId, @Summary, @RawJson, @PromptVersion);

        DECLARE @StudyPackId int = CONVERT(int, SCOPE_IDENTITY());

        INSERT INTO dbo.Terms (StudyPackId, Word, Definition)
        SELECT @StudyPackId, Word, Definition
        FROM OPENJSON(@TermsJson)
        WITH (
            Word nvarchar(80) '$.word',
            Definition nvarchar(400) '$.definition'
        );

        INSERT INTO dbo.Cards (StudyPackId, Front, Back, DueAt)
        SELECT @StudyPackId, Front, Back, sysutcdatetime()
        FROM OPENJSON(@CardsJson)
        WITH (
            Front nvarchar(300) '$.front',
            Back nvarchar(600) '$.back'
        );

        INSERT INTO dbo.Questions
            (StudyPackId, Prompt, ChoiceA, ChoiceB, ChoiceC, ChoiceD, CorrectChoice, Explanation)
        SELECT
            @StudyPackId, Text, ChoiceA, ChoiceB, ChoiceC, ChoiceD, CorrectChoice, Explanation
        FROM OPENJSON(@QuestionsJson)
        WITH (
            Text nvarchar(500) '$.text',
            ChoiceA nvarchar(200) '$.choices[0]',
            ChoiceB nvarchar(200) '$.choices[1]',
            ChoiceC nvarchar(200) '$.choices[2]',
            ChoiceD nvarchar(200) '$.choices[3]',
            CorrectChoice nvarchar(1) '$.correctChoice',
            Explanation nvarchar(400) '$.explanation'
        );

        INSERT INTO dbo.Events (CourseId, Title, EventType, DueAt, Source, IsConfirmed)
        SELECT @CourseId, d.Title, d.EventType, d.DueAt, N'pdf', 0
        FROM OPENJSON(@DatesJson)
        WITH (
            Title nvarchar(120) '$.title',
            EventType nvarchar(20) '$.eventType',
            DueAt datetime2 '$.dueAt'
        ) d
        WHERE d.DueAt IS NOT NULL
          AND d.EventType IN (N'sinav', N'teslim')
          AND NOT EXISTS (
              SELECT 1
              FROM dbo.Events e
              WHERE e.CourseId = @CourseId
                AND e.Title = d.Title
                AND CONVERT(date, e.DueAt) = CONVERT(date, d.DueAt)
          );

        UPDATE dbo.Materials
        SET Status = N'hazir', ErrorMessage = NULL
        WHERE Id = @MaterialId;

        COMMIT;

        SELECT @StudyPackId AS StudyPackId;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        THROW;
    END CATCH
END
GO