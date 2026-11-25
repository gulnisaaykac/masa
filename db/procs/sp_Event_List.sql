USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_Event_List
    @UserId int
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        e.Id,
        e.CourseId,
        c.Name AS CourseName,
        e.Title,
        e.EventType,
        e.DueAt,
        e.Source,
        e.IsConfirmed
    FROM dbo.Events e
    INNER JOIN dbo.Courses c ON c.Id = e.CourseId
    WHERE c.UserId = @UserId
    ORDER BY e.DueAt ASC;
END
GO