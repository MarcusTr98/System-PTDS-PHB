# Danh mục cần xác nhận

| Dữ liệu đang có trong bản mẫu | Cần xác nhận tại địa phương |
|---|---|
| 38 tổ dân phố | Tên, mã và vị trí. Mỗi ghim là một mốc tham khảo, chưa thể hiện ranh giới |
| 79 hồ sơ cán bộ | 3 cán bộ phường và 2 người mỗi tổ. Thay tên và số mẫu trong môi trường được duyệt |
| 5 điểm sơ tán | Tọa độ, địa chỉ, sức chứa khảo sát, người phụ trách, ngày và nguồn xác nhận. Các khoảng tầng 2+ là giả định |
| 9 tủ cứu hộ tại cầu | Vị trí tủ, số áo phao và số phao riêng. Để trống nếu chưa kiểm kê, nhập 0 khi đã kiểm tra và không có |
| Đội hỗ trợ và thông báo | Đầu mối, danh sách, nội dung được phép công bố và kênh liên hệ chính thức |

## Thu thập và nhập dữ liệu

Các mẫu [cán bộ](bieu_mau/can_bo.csv), [điểm sơ tán](bieu_mau/diem_so_tan.csv) và [đội hỗ trợ](bieu_mau/doi_ho_tro.csv) dùng để thu thập thông tin.

Để nhập vào ứng dụng, dùng **Cán bộ → Quản lý danh mục → Xuất CSV** làm mẫu đúng cột. Giữ ID khi chỉnh sửa. Để trống ID khi thêm mới. Giữ cột điện thoại ở dạng văn bản. Sao lưu trước khi nhập hàng loạt và đối chiếu lại sau khi nhập. Không đưa số điện thoại thật vào kho mã nguồn hoặc bản demo.
