USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_Today_List
    @UserId int
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Now datetime2 = sysutcdatetime();

    SELECT
        e.Id,
        e.CourseId,
        c.Name AS CourseName,
        e.Title,
        e.EventType,
        e.DueAt,
        DATEDIFF(day, CONVERT(date, @Now), CONVERT(date, e.DueAt)) AS DaysLeft
    FROM dbo.Events e
    INNER JOIN dbo.Courses c ON c.Id = e.CourseId
    WHERE c.UserId = @UserId
      AND e.IsConfirmed = 1
      AND e.DueAt >= @Now
      AND e.DueAt < DATEADD(day, 14, @Now)
    ORDER BY e.DueAt ASC;

    SELECT TOP (20)
        k.Id,
        k.StudyPackId,
        c.Name AS CourseName,
        k.Front,
        k.Back,
        k.DueAt
    FROM dbo.Cards k
    INNER JOIN dbo.StudyPacks p ON p.Id = k.StudyPackId
    INNER JOIN dbo.Materials m ON m.Id = p.MaterialId
    INNER JOIN dbo.Courses c ON c.Id = m.CourseId
    WHERE c.UserId = @UserId
      AND k.DueAt <= @Now
    ORDER BY
        CASE WHEN EXISTS (
            SELECT 1
            FROM dbo.Events e
            WHERE e.CourseId = c.Id
              AND e.IsConfirmed = 1
              AND e.DueAt >= @Now
              AND e.DueAt < DATEADD(day, 3, @Now)
        ) THEN 0 ELSE 1 END,
        CASE WHEN k.LastResult = N'again' THEN 0 ELSE 1 END,
        k.DueAt ASC;
END
GO