USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_Event_Delete
    @UserId int,
    @Id int
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Affected int;

    DELETE e
    FROM dbo.Events e
    INNER JOIN dbo.Courses c ON c.Id = e.CourseId
    WHERE e.Id = @Id
      AND c.UserId = @UserId;

    SET @Affected = @@ROWCOUNT;

    SELECT @Affected AS Affected;
END
GO