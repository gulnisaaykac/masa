USE MasaDb;
GO

SET NOCOUNT ON;

DECLARE @Email nvarchar(256) = N'demo@masa.local';
DECLARE @OldId int = (SELECT Id FROM dbo.Users WHERE Email = @Email);

IF @OldId IS NOT NULL
BEGIN
    DELETE FROM dbo.Courses WHERE UserId = @OldId;
    DELETE FROM dbo.Users WHERE Id = @OldId;
END

DECLARE @user TABLE (Id int, Email nvarchar(256), FullName nvarchar(120), CreatedAt datetime2);
INSERT INTO @user (Id, Email, FullName, CreatedAt)
EXEC dbo.sp_User_Insert
    @Email = @Email,
    @PasswordHash = N'AQAAAAIAAYagAAAAEHPSTNd8Lc0F6lig2kqLf8jJCvGBfJ+yPiIJtZjodzHfsLsKGa0asJpnonT5okUtOQ==',
    @FullName = N'Demo Öğrenci';

DECLARE @UserId int = (SELECT Id FROM @user);

DECLARE @course TABLE (Id int, UserId int, Name nvarchar(80), Code nvarchar(20), Color nvarchar(7));

INSERT INTO @course (Id, UserId, Name, Code, Color)
EXEC dbo.sp_Course_Insert
    @UserId = @UserId, @Name = N'Veri Yapıları', @Code = N'VY', @Color = N'#2563EB';
DECLARE @VyId int = (SELECT Id FROM @course WHERE Code = N'VY');

INSERT INTO @course (Id, UserId, Name, Code, Color)
EXEC dbo.sp_Course_Insert
    @UserId = @UserId, @Name = N'İşletim Sistemleri', @Code = N'IS', @Color = N'#16A34A';
DECLARE @IsId int = (SELECT Id FROM @course WHERE Code = N'IS');

INSERT INTO @course (Id, UserId, Name, Code, Color)
EXEC dbo.sp_Course_Insert
    @UserId = @UserId, @Name = N'Programlama Dilleri', @Code = N'PD', @Color = N'#D97706';

DECLARE @material TABLE (
    Id int, CourseId int, FileName nvarchar(260), Status nvarchar(20),
    PageCount int, Truncated bit, ErrorMessage nvarchar(500)
);

INSERT INTO @material (Id, CourseId, FileName, Status, PageCount, Truncated, ErrorMessage)
EXEC dbo.sp_Material_Insert
    @UserId = @UserId, @CourseId = @VyId, @FileName = N'veri-yapilari.pdf',
    @PageCount = 2, @Truncated = 0;

DECLARE @VyMaterial int = (SELECT Id FROM @material WHERE CourseId = @VyId);

EXEC dbo.sp_Material_SetStatus
    @UserId = @UserId, @Id = @VyMaterial, @Status = N'hazirlaniyor', @ErrorMessage = NULL;

DECLARE @pack TABLE (StudyPackId int);
INSERT INTO @pack (StudyPackId)
EXEC dbo.sp_StudyPack_Save
    @UserId = @UserId,
    @MaterialId = @VyMaterial,
    @Summary = N'Yığın son giren ilk çıkar. Kuyruk ilk giren ilk çıkar.',
    @PromptVersion = N'v1',
    @TermsJson = N'[{"word":"yığın","definition":"Son giren ilk çıkar."},{"word":"kuyruk","definition":"İlk giren ilk çıkar."},{"word":"ağaç","definition":"Kök ve dallardan oluşan yapı."},{"word":"graf","definition":"Düğüm ve kenarlardan oluşan yapı."},{"word":"liste","definition":"Elemanların sırayla durduğu yapı."}]',
    @CardsJson = N'[{"front":"Yığın nereden çıkar?","back":"Tepeden."},{"front":"Kuyruk nereden çıkar?","back":"Baştan."},{"front":"Ağacın en üst düğümü?","back":"Kök."},{"front":"VY again 1","back":"Yine."},{"front":"VY again 2","back":"Yine."},{"front":"VY diğer 1","back":"Diğer."},{"front":"VY diğer 2","back":"Diğer."},{"front":"VY diğer 3","back":"Diğer."},{"front":"VY diğer 4","back":"Diğer."},{"front":"VY diğer 5","back":"Diğer."}]',
    @QuestionsJson = N'[{"text":"Yığın nedir?","choices":["Kuyruk","Yığın","Ağaç","Graf"],"correctChoice":"B","explanation":"Son giren ilk çıkar."}]',
    @DatesJson = N'[]';

DECLARE @VyPack int = (SELECT StudyPackId FROM @pack);

UPDATE c
SET LastResult = N'again',
    DueAt = DATEADD(day, -1, sysutcdatetime())
FROM dbo.Cards c
WHERE c.Id IN (
    SELECT TOP (2) Id
    FROM dbo.Cards
    WHERE StudyPackId = @VyPack
    ORDER BY Id
);

INSERT INTO dbo.CardReviews (CardId, Result)
SELECT Id, N'again'
FROM dbo.Cards
WHERE StudyPackId = @VyPack
  AND LastResult = N'again';

DELETE FROM @material;
INSERT INTO @material (Id, CourseId, FileName, Status, PageCount, Truncated, ErrorMessage)
EXEC dbo.sp_Material_Insert
    @UserId = @UserId, @CourseId = @IsId, @FileName = N'isletim-sistemleri.pdf',
    @PageCount = 1, @Truncated = 0;

DECLARE @IsMaterial int = (SELECT Id FROM @material WHERE CourseId = @IsId);

EXEC dbo.sp_Material_SetStatus
    @UserId = @UserId, @Id = @IsMaterial, @Status = N'hazirlaniyor', @ErrorMessage = NULL;

DELETE FROM @pack;
INSERT INTO @pack (StudyPackId)
EXEC dbo.sp_StudyPack_Save
    @UserId = @UserId,
    @MaterialId = @IsMaterial,
    @Summary = N'İşletim sistemi donanım ile program arasında durur.',
    @PromptVersion = N'v1',
    @TermsJson = N'[{"word":"süreç","definition":"Çalışan program."}]',
    @CardsJson = N'[{"front":"IS bugün","back":"Bugün çalışılacak kart."}]',
    @QuestionsJson = N'[{"text":"Süreç nedir?","choices":["Dosya","Çalışan program","Disk","Kablo"],"correctChoice":"B","explanation":"Çalışan programdır."}]',
    @DatesJson = N'[]';

DECLARE @Final datetime2 = DATEADD(day, 2, sysutcdatetime());
DECLARE @Odev datetime2 = DATEADD(day, 10, sysutcdatetime());

EXEC dbo.sp_Event_Insert
    @UserId = @UserId, @CourseId = @VyId, @Title = N'Final',
    @EventType = N'sinav', @DueAt = @Final;

EXEC dbo.sp_Event_Insert
    @UserId = @UserId, @CourseId = @IsId, @Title = N'Ödev',
    @EventType = N'teslim', @DueAt = @Odev;

INSERT INTO dbo.Events (CourseId, Title, EventType, DueAt, Source, IsConfirmed)
VALUES (@VyId, N'Ara sınav', N'sinav', DATEADD(day, 1, sysutcdatetime()), N'pdf', 0);

EXEC dbo.sp_Today_List @UserId = @UserId;