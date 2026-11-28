USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_Material_ListByCourse
    @UserId int,
    @CourseId int
AS
BEGIN
    SET NOCOUNT ON;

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
    WHERE m.CourseId = @CourseId
      AND c.UserId = @UserId
    ORDER BY m.UploadedAt DESC, m.Id DESC;
END
GO