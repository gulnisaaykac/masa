USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_MaterialPage_List
    @UserId int,
    @MaterialId int
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        p.PageNumber,
        p.Text
    FROM dbo.MaterialPages p
    INNER JOIN dbo.Materials m ON m.Id = p.MaterialId
    INNER JOIN dbo.Courses c ON c.Id = m.CourseId
    WHERE p.MaterialId = @MaterialId
      AND c.UserId = @UserId
    ORDER BY p.PageNumber ASC;
END
GO