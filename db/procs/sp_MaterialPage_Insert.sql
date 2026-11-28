USE MasaDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_MaterialPage_Insert
    @MaterialId int,
    @PageNumber int,
    @Text nvarchar(max)
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.MaterialPages (MaterialId, PageNumber, Text)
    VALUES (@MaterialId, @PageNumber, @Text);

    SELECT Id, MaterialId, PageNumber, Text
    FROM dbo.MaterialPages
    WHERE Id = CONVERT(int, SCOPE_IDENTITY());
END
GO