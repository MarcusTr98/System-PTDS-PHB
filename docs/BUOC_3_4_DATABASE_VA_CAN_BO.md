# Hoàn thiện dữ liệu và vai trò công tác

## Thứ tự chạy trong pgAdmin

Chọn đúng cơ sở dữ liệu `phong_thu_dan_su` rồi mở Query Tool.

1. Nếu đã có 38 mã TDP-01 đến TDP-38, giữ nguyên. Nếu chưa, chạy `003_seed_38_to_minh_hoa.sql`.
2. Chạy `004_vai_tro_nghiep_vu.sql` một lần để tạo danh mục vai trò công tác.
3. Chạy `005_seed_diem_va_can_bo_minh_hoa.sql` để thêm 5 điểm, liên kết 38 tổ và cán bộ minh họa.
4. Chạy `006_kiem_tra_du_lieu.sql`. Có 5 truy vấn, kết quả mong đợi lần lượt là 38, 5, 38, 38, 6. Nếu pgAdmin chỉ hiện kết quả cuối, bôi đen từng câu SELECT và Execute riêng.

Các điểm chưa có tọa độ, sức chứa và địa chỉ chính thức. Phân tuyến chia vòng chỉ để thử dữ liệu. Cán bộ đều là bản ghi giả định. Vai trò công tác chưa tạo tài khoản đăng nhập hoặc chức năng đăng nhập cho ứng dụng.

## Sau khi kiểm tra

Bước 4 còn phần tích hợp tài khoản cán bộ vào ứng dụng. Bước 5 xây dựng màn hình điều hành và bản đồ. Các bước còn lại theo `TIEN_DO_VA_BUOC_TIEP_THEO.md`.

Lược đồ bổ sung ở migration 004 đã được đưa vào `schema.dbml`. Tệp `001_schema.sql` vẫn là lược đồ ban đầu. Khi dựng cơ sở dữ liệu mới, chạy 001 rồi các tệp 003, 004, 005 theo thứ tự.

## Kết quả kiểm tra cục bộ

Đã chạy 004 và 005 trên cơ sở dữ liệu phát triển cục bộ. Truy vấn 006 trả lần lượt 38, 5, 38, 38, 6. Trang ứng dụng có thêm danh sách cán bộ minh họa và vai trò công tác. Chức năng đăng nhập chưa có.
