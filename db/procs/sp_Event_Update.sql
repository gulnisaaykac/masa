USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_Event_Update
    @UserId int,
    @Id int,
    @Title nvarchar(120),
    @EventType nvarchar(20),
    @DueAt datetime2
AS
BEGIN
    SET NOCOUNT ON;

    IF @EventType NOT IN (N'sinav', N'teslim')
    BEGIN
        RAISERROR('VALIDATION', 16, 1);
        RETURN;
    END

    UPDATE e
    SET Title = @Title,
        EventType = @EventType,
        DueAt = @DueAt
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