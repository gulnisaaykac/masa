USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_Material_Insert
    @UserId int,
    @CourseId int,
    @FileName nvarchar(260),
    @PageCount int,
    @Truncated bit
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.Courses
        WHERE Id = @CourseId
          AND UserId = @UserId
    )
        RETURN;

    INSERT INTO dbo.Materials (CourseId, FileName, StoredPath, Status, Truncated, PageCount)
    VALUES (@CourseId, @FileName, N'pending', N'bekliyor', @Truncated, @PageCount);

    DECLARE @Id int = CONVERT(int, SCOPE_IDENTITY());

    UPDATE dbo.Materials
    SET StoredPath = CONCAT(N'storage/', @UserId, N'/', @Id, N'.pdf')
    WHERE Id = @Id;

    SELECT Id, CourseId, FileName, Status, PageCount, Truncated, ErrorMessage
    FROM dbo.Materials
    WHERE Id = @Id;
END
GO