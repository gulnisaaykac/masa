USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_Material_SetStatus
    @UserId int,
    @Id int,
    @Status nvarchar(20),
    @ErrorMessage nvarchar(500)
AS
BEGIN
    SET NOCOUNT ON;

    IF @Status NOT IN (N'bekliyor', N'hazirlaniyor', N'hazir', N'hatali')
    BEGIN
        RAISERROR('VALIDATION', 16, 1);
        RETURN;
    END

    UPDATE m
    SET Status = @Status,
        ErrorMessage = @ErrorMessage
    FROM dbo.Materials m
    INNER JOIN dbo.Courses c ON c.Id = m.CourseId
    WHERE m.Id = @Id
      AND c.UserId = @UserId;

    SELECT
        m.Id,
        m.CourseId,
        m.FileName,
        m.Status,
        m.PageCount,
        m.Truncated,
        m.ErrorMessage
    FROM dbo.Materials m
    INNER JOIN dbo.Courses c ON c.Id = m.CourseId
    WHERE m.Id = @Id
      AND c.UserId = @UserId;
END
GO