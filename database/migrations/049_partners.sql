CREATE TABLE partners (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL,
 category text NOT NULL,
 details jsonb NOT NULL DEFAULT '{}',
 version integer NOT NULL DEFAULT 1,
 archived boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX partner_name ON partners(lower(name)) WHERE NOT archived;
CREATE TABLE partner_requests (
 id uuid PRIMARY KEY,
 incident_id uuid NOT NULL REFERENCES incidents ON DELETE CASCADE,
 ticket_id uuid REFERENCES citizen_status_reports ON DELETE SET NULL,
 partner_id uuid NOT NULL REFERENCES partners,
 unit_name text NOT NULL,
 request text NOT NULL,
 result text,
 created_at timestamptz NOT NULL DEFAULT now(),
 finished_at timestamptz
);
CREATE INDEX partner_incident ON partner_requests(incident_id,created_at);
-- Address records only. No availability, dispatch location or contact is inferred.
WITH sources AS (VALUES
 (0,'https://congan.haiphong.gov.vn/Gioi-thieu/So-dien-thoai-duong-day-nong-3401.html?lang=1'),
 (1,'https://congbao.haiphong.gov.vn/3rdparty/pdfjs/web/viewer.html?file=%2Fupload%2F105430%2F20260424%2FNQ17_DS_a85e7.pdf'),
 (2,'https://cdn.haiphong.gov.vn/gov-hpg/6326/tintuc/2025/7/57-tb638876696696294583.pdf#page=1'),
 (3,'https://cdn.haiphong.gov.vn/gov-hpg/6846/tintuc/2025/12/3.-snnmt-huong-dan-tu-choi-tiep-nhan-ctrsh.signed639010676561722167.pdf#page=5'),
 (4,'https://cdn.haiphong.gov.vn/gov-hpg/1/tintuc/2025/3/dieule638773682182439120.pdf#page=5'),
 (5,'https://hongbang.haiphong.gov.vn/pho-bien-giao-duc-phap-luat/phuong-hong-bang-cong-bo-cong-khai-dau-moi-tiep-nhan-thong-tin-978853'),
 (6,'https://congan.haiphong.gov.vn/Tin-hoat-dong-cua-CATP/Tin-PCCC--CNCH/Doi-Canh-sat-PCCC-va-CNCH-khu-vuc-1-kip-thoi-cuu-3-nguoi-mac-ket-trong-vu-chay-o-39-Dien-Bien-Phu-phuong-Hong-Bang-188828.html?lang=1')
), directory AS (VALUES
 ('Công an phường Hồng Bàng','Công an','88 Điện Biên Phủ, phường Hồng Bàng, Hải Phòng',0),
 ('Điểm Trạm Y tế Hồng Bàng số 1','Y tế','109 Điện Biên Phủ, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 2','Y tế','38 Đinh Tiên Hoàng, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 3','Y tế','48 Phan Bội Châu, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 4','Y tế','72 Hùng Duệ Vương, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 5','Y tế','54 Hàm Nghi, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 6','Y tế','05 Phạm Phú Thứ, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 7','Y tế','119B Hùng Vương, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 8','Y tế','92 Nguyễn Trung Thành, phường Hồng Bàng, Hải Phòng',1),
 ('Công ty Điện lực Hải Phòng','Điện lực','09 Trần Hưng Đạo, phường Hồng Bàng, Hải Phòng',2),
 ('Công ty TNHH MTV Môi trường đô thị Hải Phòng','Môi trường','01 Lý Tự Trọng, phường Hồng Bàng, Hải Phòng',3),
 ('Công ty TNHH MTV Thoát nước Hải Phòng','Thoát nước','01 Lý Tự Trọng, phường Hồng Bàng, Hải Phòng',4),
 ('UBND phường Hồng Bàng','Chính quyền','01 Đinh Tiên Hoàng, phường Hồng Bàng, Hải Phòng',5),
 ('Đội Cảnh sát PCCC và CNCH khu vực 1','PCCC và CNCH','',6)
)
INSERT INTO partners(name, category, details)
 SELECT name,category,jsonb_build_object('address',address,'source',url,'state','Chưa xác nhận')
 FROM directory d(name,category,address,num) JOIN sources s(num,url) USING(num);
