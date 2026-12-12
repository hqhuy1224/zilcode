-- Chạy một lần trong SQL Studio, sau script tạo ba bảng chot_*.
-- Không thay đổi bảng chấm công, sản lượng hoặc dữ liệu gốc.
IF DB_NAME() <> N'applicationjs_site' OR SCHEMA_ID(N'applicationjs_b') IS NULL
    THROW 51100, N'Sai database/schema.', 1;
IF OBJECT_ID(N'applicationjs_b.chot_thang', N'U') IS NULL
 OR OBJECT_ID(N'applicationjs_b.chot_cong_ct', N'U') IS NULL
 OR OBJECT_ID(N'applicationjs_b.chot_sanluong_ct', N'U') IS NULL
    THROW 51101, N'Chưa tạo đủ ba bảng chốt tháng.', 1;

-- M?t batch, kh?ng d?ng GO ?? ch?y tr?c ti?p trong Zilcode SQL Studio.
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER applicationjs_b.TR_chot_cong_ct_baove
ON applicationjs_b.chot_cong_ct AFTER INSERT, UPDATE, DELETE AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM (SELECT idchotthang FROM inserted UNION SELECT idchotthang FROM deleted) d
        JOIN applicationjs_b.chot_thang h WITH (UPDLOCK, HOLDLOCK) ON h.idchotthang=d.idchotthang WHERE h.trangthai <> ''NHAP'')
        THROW 51102, N''Không sửa chi tiết đợt đã xuất hoặc đã chốt. Hãy tạo phiên bản mới.'', 1;
    IF EXISTS (SELECT 1 FROM inserted d JOIN applicationjs_b.chot_thang h ON h.idchotthang=d.idchotthang
        WHERE YEAR(d.ngaylamviec)<>h.nam OR MONTH(d.ngaylamviec)<>h.thang)
        THROW 51103, N''Ngày công ngoài kỳ chốt.'', 1;
END;';

    EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER applicationjs_b.TR_chot_sanluong_ct_baove
ON applicationjs_b.chot_sanluong_ct AFTER INSERT, UPDATE, DELETE AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM (SELECT idchotthang FROM inserted UNION SELECT idchotthang FROM deleted) d
        JOIN applicationjs_b.chot_thang h WITH (UPDLOCK, HOLDLOCK) ON h.idchotthang=d.idchotthang WHERE h.trangthai <> ''NHAP'')
        THROW 51104, N''Không sửa chi tiết đợt đã xuất hoặc đã chốt. Hãy tạo phiên bản mới.'', 1;
    IF EXISTS (SELECT 1 FROM inserted d JOIN applicationjs_b.chot_thang h ON h.idchotthang=d.idchotthang
        WHERE YEAR(d.ngaylamviec)<>h.nam OR MONTH(d.ngaylamviec)<>h.thang OR d.donvi<>N''KET_THUNG'' OR d.hesoqd IS NULL)
        THROW 51105, N''Ngày/đơn vị/quy cách chốt sản lượng không hợp lệ.'', 1;
END;';

    EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER applicationjs_b.TR_chot_thang_xacnhan
ON applicationjs_b.chot_thang AFTER INSERT, UPDATE, DELETE AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM deleted WHERE trangthai <> ''NHAP'')
        THROW 51106, N''Đợt đã xuất/đã chốt là bất biến. Hãy tạo phiên bản mới.'', 1;
    IF EXISTS (SELECT 1 FROM inserted i LEFT JOIN deleted d ON i.idchotthang=d.idchotthang
        WHERE d.idchotthang IS NULL AND i.trangthai <> ''NHAP'')
        THROW 51107, N''Đợt mới phải được tạo ở trạng thái NHAP.'', 1;
    IF EXISTS (SELECT 1 FROM inserted WHERE ISJSON(ghichu)<>1 OR ghichu IS NULL)
        THROW 51108, N''Thiếu thông tin nhận diện đợt chốt.'', 1;
    IF NOT EXISTS (SELECT 1 FROM inserted WHERE trangthai IN (''CHO_XAC_NHAN'',''DA_CHOT'')) RETURN;
    IF (SELECT COUNT(*) FROM inserted)<>1
        THROW 51109, N''Chỉ xác nhận một đợt mỗi lần.'', 1;

    DECLARE @id bigint, @nam int, @thang int, @vung nvarchar(100), @state varchar(16), @note nvarchar(max),
        @version int, @lock int, @resource nvarchar(255), @source bigint, @previous varchar(30), @latest varchar(30);
    SELECT @id=idchotthang,@nam=nam,@thang=thang,@vung=vung,@state=trangthai,@note=ghichu,@version=phienban FROM inserted;
    SET @resource=N''chot_thang_ky:''+CONVERT(nvarchar(10),@nam)+N'':''+CONVERT(nvarchar(2),@thang);
    EXEC @lock=sys.sp_getapplock @Resource=@resource,@LockMode=''Exclusive'',@LockOwner=''Transaction'',@LockTimeout=10000;
    IF @lock<0 THROW 51110, N''Khu vực/kỳ này đang được xử lý. Hãy thử lại sau.'', 1;
    IF TRY_CONVERT(bigint,JSON_VALUE(@note,''$.congCount'')) IS NULL OR TRY_CONVERT(bigint,JSON_VALUE(@note,''$.salesCount'')) IS NULL
        THROW 51111, N''Thiếu số dòng dự kiến.'', 1;
    IF TRY_CONVERT(bigint,JSON_VALUE(@note,''$.congCount''))<>(SELECT COUNT_BIG(*) FROM applicationjs_b.chot_cong_ct WHERE idchotthang=@id)
     OR TRY_CONVERT(bigint,JSON_VALUE(@note,''$.salesCount''))<>(SELECT COUNT_BIG(*) FROM applicationjs_b.chot_sanluong_ct WHERE idchotthang=@id)
     OR NOT EXISTS(SELECT 1 FROM applicationjs_b.chot_cong_ct WHERE idchotthang=@id)
     OR NOT EXISTS(SELECT 1 FROM applicationjs_b.chot_sanluong_ct WHERE idchotthang=@id)
        THROW 51112, N''Chi tiết chưa đủ. Không công bố đợt chốt.'', 1;
    IF EXISTS (SELECT manhanvien,ngaylamviec FROM applicationjs_b.chot_cong_ct WHERE idchotthang=@id
        GROUP BY manhanvien,ngaylamviec HAVING SUM(COALESCE(cong_chot,cong_goc))>1)
        THROW 51113, N''Tổng công một nhân viên trong một ngày vượt 1.'', 1;
    IF @state=''CHO_XAC_NHAN''
    BEGIN
        IF COALESCE(JSON_VALUE(@note,''$.kind''),'''')<>''EXPORT''
            THROW 51114, N''Thiếu thông tin đợt xuất Excel.'', 1;
        RETURN;
    END;

    IF COALESCE(JSON_VALUE(@note,''$.kind''),'''')<>''APPROVED''
        THROW 51115, N''Thiếu thông tin xác nhận.'', 1;
    SET @source=TRY_CONVERT(bigint,JSON_VALUE(@note,''$.sourceExportId''));
    IF NOT EXISTS (SELECT 1 FROM applicationjs_b.chot_thang WITH (HOLDLOCK)
        WHERE idchotthang=@source AND nam=@nam AND thang=@thang AND vung=@vung AND trangthai=''CHO_XAC_NHAN'')
        THROW 51116, N''Đợt xuất nguồn không hợp lệ.'', 1;
    IF EXISTS(SELECT 1 FROM applicationjs_b.chot_thang WHERE idchotthang=@source AND
        (COALESCE(JSON_QUERY(ghichu,''$.templates''),'''')<>COALESCE(JSON_QUERY(@note,''$.templates''),'''') OR
         COALESCE(JSON_QUERY(ghichu,''$.names''),'''')<>COALESCE(JSON_QUERY(@note,''$.names''),'''')))
        THROW 51123, N''Thông tin dòng không khớp đợt xuất nguồn.'', 1;
    IF EXISTS (SELECT 1 FROM inserted WHERE nguoixacnhan IS NULL OR thoigian_xacnhan IS NULL
        OR tenfile_cong IS NULL OR tenfile_sanluong IS NULL OR LEN(checksumfile_cong)<>64 OR LEN(checksumfile_sanluong)<>64
        OR checksumfile_cong IS NULL OR checksumfile_sanluong IS NULL)
        THROW 51117, N''Thiếu người xác nhận hoặc thông tin hai file.'', 1;
    SELECT TOP (1) @latest=CONVERT(varchar(30),idchotthang)
    FROM applicationjs_b.chot_thang WITH (UPDLOCK,HOLDLOCK)
    WHERE nam=@nam AND thang=@thang AND vung=@vung AND trangthai=''DA_CHOT'' AND idchotthang<>@id
    ORDER BY phienban DESC;
    SET @previous=COALESCE(JSON_VALUE(@note,''$.previousApprovedId''),'''');
    IF COALESCE(@latest,'''')<>@previous
        THROW 51118, N''Đã có phiên bản khác vừa chốt. Hãy đối chiếu lại.'', 1;
    IF EXISTS (SELECT 1 FROM applicationjs_b.chot_thang WHERE nam=@nam AND thang=@thang AND vung=@vung
        AND trangthai=''DA_CHOT'' AND idchotthang<>@id AND phienban>=@version)
        THROW 51119, N''Phiên bản mới phải lớn hơn phiên bản đã chốt.'', 1;
    IF EXISTS (SELECT 1 FROM applicationjs_b.chot_thang h JOIN inserted i ON h.nam=i.nam AND h.thang=i.thang AND h.vung=i.vung
        WHERE h.idchotthang<>i.idchotthang AND h.trangthai=''DA_CHOT''
        AND h.checksumfile_cong=i.checksumfile_cong AND h.checksumfile_sanluong=i.checksumfile_sanluong)
        THROW 51120, N''Hai file này đã được chốt. Không ghi trùng.'', 1;
    IF EXISTS (SELECT manhanvien,madiemban,ngaylamviec,cong_goc FROM applicationjs_b.chot_cong_ct WHERE idchotthang=@id
        EXCEPT SELECT manhanvien,madiemban,ngaylamviec,cong_goc FROM applicationjs_b.chot_cong_ct WHERE idchotthang=@source)
     OR EXISTS (SELECT manhanvien,madiemban,ngaylamviec,cong_goc FROM applicationjs_b.chot_cong_ct WHERE idchotthang=@source
        EXCEPT SELECT manhanvien,madiemban,ngaylamviec,cong_goc FROM applicationjs_b.chot_cong_ct WHERE idchotthang=@id)
        THROW 51121, N''Chi tiết công không khớp bản xuất gốc.'', 1;
    IF EXISTS (SELECT manhanvien,madiemban,ngaylamviec,masanpham,donvi,hesoqd,sanluong_goc FROM applicationjs_b.chot_sanluong_ct WHERE idchotthang=@id
        EXCEPT SELECT manhanvien,madiemban,ngaylamviec,masanpham,donvi,hesoqd,sanluong_goc FROM applicationjs_b.chot_sanluong_ct WHERE idchotthang=@source)
     OR EXISTS (SELECT manhanvien,madiemban,ngaylamviec,masanpham,donvi,hesoqd,sanluong_goc FROM applicationjs_b.chot_sanluong_ct WHERE idchotthang=@source
        EXCEPT SELECT manhanvien,madiemban,ngaylamviec,masanpham,donvi,hesoqd,sanluong_goc FROM applicationjs_b.chot_sanluong_ct WHERE idchotthang=@id)
        THROW 51122, N''Chi tiết sản lượng không khớp bản xuất gốc.'', 1;

    -- Kiểm tra tổng công cả những điểm bán/vùng khác của cùng nhân viên trong kỳ.
    DECLARE @closed TABLE(manhanvien nvarchar(100),madiemban nvarchar(50),ngaylamviec date,cong decimal(9,8),
        PRIMARY KEY(manhanvien,madiemban,ngaylamviec));
    INSERT @closed SELECT manhanvien,madiemban,ngaylamviec,COALESCE(cong_chot,cong_goc)
        FROM applicationjs_b.chot_cong_ct WHERE idchotthang=@id;
    ;WITH latest AS (
        SELECT idchotthang,ROW_NUMBER() OVER(PARTITION BY vung ORDER BY phienban DESC) AS rn
        FROM applicationjs_b.chot_thang
        WHERE nam=@nam AND thang=@thang AND vung<>@vung AND trangthai=''DA_CHOT''
    )
    INSERT @closed SELECT d.manhanvien,d.madiemban,d.ngaylamviec,COALESCE(d.cong_chot,d.cong_goc)
    FROM applicationjs_b.chot_cong_ct d JOIN latest h ON h.idchotthang=d.idchotthang AND h.rn=1
    WHERE EXISTS(SELECT 1 FROM applicationjs_b.chot_cong_ct own WHERE own.idchotthang=@id AND own.manhanvien=d.manhanvien);

    DECLARE @bad bit=0;
    ;WITH rawround AS (
        SELECT DISTINCT cc.idchamcong,cc.manhanvien,cc.madiemban,cc.ngay,cc.cong,cc.thoigianden,cc.lan
        FROM applicationjs_b.chamcong_v cc
        WHERE cc.nam=@nam AND cc.thang=@thang AND cc.dulieu=0
        AND EXISTS(SELECT 1 FROM applicationjs_b.chot_cong_ct own WHERE own.idchotthang=@id AND own.manhanvien=cc.manhanvien)
    ), prior AS (
        SELECT *,COALESCE(SUM(cong) OVER(PARTITION BY manhanvien,ngay ORDER BY thoigianden,lan,idchamcong
            ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) AS used FROM rawround
    ), rawday AS (
        SELECT manhanvien,madiemban,DATEFROMPARTS(@nam,@thang,ngay) AS ngaylamviec,
            SUM(CASE WHEN used>=1 THEN 0 WHEN used+cong>1 THEN 1-used ELSE cong END) AS cong
        FROM prior GROUP BY manhanvien,madiemban,ngay
    ), final AS (
        SELECT r.manhanvien,r.ngaylamviec,COALESCE(c.cong,r.cong) AS cong
        FROM rawday r LEFT JOIN @closed c ON c.manhanvien=r.manhanvien AND c.madiemban=r.madiemban AND c.ngaylamviec=r.ngaylamviec
        UNION ALL
        SELECT c.manhanvien,c.ngaylamviec,c.cong FROM @closed c
        WHERE NOT EXISTS(SELECT 1 FROM rawday r WHERE r.manhanvien=c.manhanvien AND r.madiemban=c.madiemban AND r.ngaylamviec=c.ngaylamviec)
    )
    SELECT TOP(1) @bad=1 FROM final GROUP BY manhanvien,ngaylamviec HAVING SUM(cong)>1;
    IF @bad=1 THROW 51124, N''Tổng công đã chốt và công ở các điểm bán/khu vực khác vượt 1/người/ngày.'',1;
END;';

    EXEC sys.sp_executesql N'CREATE OR ALTER VIEW applicationjs_b.chot_thang_cauhinh_v AS
SELECT CAST(1 AS int) AS phienban,
    CAST(CASE WHEN
        EXISTS(SELECT 1 FROM sys.triggers WHERE object_id=OBJECT_ID(N''applicationjs_b.TR_chot_thang_xacnhan'') AND is_disabled=0)
        AND EXISTS(SELECT 1 FROM sys.triggers WHERE object_id=OBJECT_ID(N''applicationjs_b.TR_chot_cong_ct_baove'') AND is_disabled=0)
        AND EXISTS(SELECT 1 FROM sys.triggers WHERE object_id=OBJECT_ID(N''applicationjs_b.TR_chot_sanluong_ct_baove'') AND is_disabled=0)
        THEN 1 ELSE 0 END AS int) AS san_sang;';
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

EXEC sys.sp_executesql N'SELECT * FROM applicationjs_b.chot_thang_cauhinh_v;';
