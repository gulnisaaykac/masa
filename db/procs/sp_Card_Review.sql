USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_Card_Review
    @UserId int,
    @Id int,
    @Result nvarchar(10)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @Result NOT IN (N'again', N'good')
    BEGIN
        RAISERROR('VALIDATION', 16, 1);
        RETURN;
    END

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.Cards k
        INNER JOIN dbo.StudyPacks p ON p.Id = k.StudyPackId
        INNER JOIN dbo.Materials m ON m.Id = p.MaterialId
        INNER JOIN dbo.Courses c ON c.Id = m.CourseId
        WHERE k.Id = @Id
          AND c.UserId = @UserId
    )
        RETURN;

    DECLARE @DueAt datetime2 =
        CASE @Result
            WHEN N'again' THEN DATEADD(day, 1, sysutcdatetime())
            ELSE DATEADD(day, 3, sysutcdatetime())
        END;

    BEGIN TRY
        BEGIN TRAN;

        UPDATE dbo.Cards
        SET DueAt = @DueAt,
            LastResult = @Result
        WHERE Id = @Id;

        INSERT INTO dbo.CardReviews (CardId, Result)
        VALUES (@Id, @Result);

        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        THROW;
    END CATCH

    SELECT Id, DueAt, LastResult
    FROM dbo.Cards
    WHERE Id = @Id;
END
GO
