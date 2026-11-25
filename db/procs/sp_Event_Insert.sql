USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_Event_Insert
    @UserId int,
    @CourseId int,
    @Title nvarchar(120),
    @EventType nvarchar(20),
    @DueAt datetime2
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.Courses
        WHERE Id = @CourseId
          AND UserId = @UserId
    )
    BEGIN
        RAISERROR('NOT_FOUND', 16, 1);
        RETURN;
    END

    IF @EventType NOT IN (N'sinav', N'teslim')
    BEGIN
        RAISERROR('VALIDATION', 16, 1);
        RETURN;
    END

    INSERT INTO dbo.Events (CourseId, Title, EventType, DueAt, Source, IsConfirmed)
    VALUES (@CourseId, @Title, @EventType, @DueAt, N'manuel', 1);

    SELECT Id, CourseId, Title, EventType, DueAt, Source, IsConfirmed
    FROM dbo.Events
    WHERE Id = CONVERT(int, SCOPE_IDENTITY());
END
GO