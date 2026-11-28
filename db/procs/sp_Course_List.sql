USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_Course_List
    @UserId int
AS
BEGIN
    SET NOCOUNT ON;

    SELECT Id, Name, Code, Color
    FROM dbo.Courses
    WHERE UserId = @UserId
    ORDER BY Name ASC;
END
GO
