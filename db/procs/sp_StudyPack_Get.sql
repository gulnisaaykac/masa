USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_StudyPack_Get
    @UserId int,
    @Id int
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        p.Id,
        p.MaterialId,
        c.Name AS CourseName,
        m.FileName,
        p.Summary,
        m.Truncated,
        p.PromptVersion,
        p.CreatedAt
    FROM dbo.StudyPacks p
    INNER JOIN dbo.Materials m ON m.Id = p.MaterialId
    INNER JOIN dbo.Courses c ON c.Id = m.CourseId
    WHERE p.Id = @Id
      AND c.UserId = @UserId;

    SELECT t.Id, t.Word, t.Definition
    FROM dbo.Terms t
    INNER JOIN dbo.StudyPacks p ON p.Id = t.StudyPackId
    INNER JOIN dbo.Materials m ON m.Id = p.MaterialId
    INNER JOIN dbo.Courses c ON c.Id = m.CourseId
    WHERE p.Id = @Id
      AND c.UserId = @UserId
    ORDER BY t.Id;

    SELECT k.Id, k.Front, k.Back, k.DueAt, k.LastResult
    FROM dbo.Cards k
    INNER JOIN dbo.StudyPacks p ON p.Id = k.StudyPackId
    INNER JOIN dbo.Materials m ON m.Id = p.MaterialId
    INNER JOIN dbo.Courses c ON c.Id = m.CourseId
    WHERE p.Id = @Id
      AND c.UserId = @UserId
    ORDER BY k.Id;

    SELECT
        q.Id,
        q.Prompt AS Text,
        q.ChoiceA,
        q.ChoiceB,
        q.ChoiceC,
        q.ChoiceD,
        q.CorrectChoice,
        q.Explanation
    FROM dbo.Questions q
    INNER JOIN dbo.StudyPacks p ON p.Id = q.StudyPackId
    INNER JOIN dbo.Materials m ON m.Id = p.MaterialId
    INNER JOIN dbo.Courses c ON c.Id = m.CourseId
    WHERE p.Id = @Id
      AND c.UserId = @UserId
    ORDER BY q.Id;
END
GO