USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_Event_Confirm
    @UserId int,
    @Id int
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE e
    SET IsConfirmed = 1
    FROM dbo.Events e
    INNER JOIN dbo.Courses c ON c.Id = e.CourseId
    WHERE e.Id = @Id
      AND c.UserId = @UserId;

    SELECT e.Id, e.CourseId, e.Title, e.EventType, e.DueAt, e.Source, e.IsConfirmed
    FROM dbo.Events e
    INNER JOIN dbo.Courses c ON c.Id = e.CourseId
    WHERE e.Id = @Id
      AND c.UserId = @UserId;
END
GO