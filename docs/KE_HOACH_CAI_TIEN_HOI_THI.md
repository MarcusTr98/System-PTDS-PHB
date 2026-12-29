# Hội thi sáng kiến ứng dụng CNTT trong quản lý nhà nước cấp phường

Nhánh local `codex/hoi-thi-ptds`. Ưu tiên số liệu thật, dùng dữ liệu giả định có nhãn khi còn thiếu. Phần mềm hỗ trợ tổng hợp và ra quyết định. BCH giữ thẩm quyền chỉ huy.

## Checklist web

- [x] Super Admin (IT cơ sở), Trưởng ban Nguyễn Hoàng Việt và Phó Trưởng ban Trần Quang Bằng dùng tài khoản riêng, cùng cấp và cùng quyền. Bỏ chức vụ thư ký. Phân quyền Tổ trưởng TDP và Tổ đội trưởng dân quân theo nhiệm vụ. Lực lượng tại chỗ dùng Guest như người dân.
- [x] Tận dụng luồng phản hồi nhiệm vụ. TDP bấm Hoàn thành, xác nhận kết quả và số liệu một lần. Không cần biểu mẫu báo cáo cấp tổ. BCH nhận thông báo kèm số liệu và xem chi tiết theo nhiệm vụ, tổ, đợt.
- [x] BCH đối chiếu, nhập bổ sung, chỉnh sửa và chốt. Giữ số liệu gốc, người sửa, thời điểm và phiên bản. Tránh cộng trùng khi cập nhật. Tách tự khai QR khỏi số đã kiểm đếm.
- [x] Dựng hai mẫu tạm có kỳ, địa bàn, người lập, phần ký. Mẫu một TDP gồm nhiệm vụ, kết quả, số người hỗ trợ, thiệt hại, tồn tại và kiến nghị. Mẫu nhiều TDP gồm bảng từng tổ, tổng toàn phạm vi chọn, tổ chưa hoàn thành và nhận xét BCH.
- [x] Xem trước đúng khổ A4, lưu phiên bản, tải Word/PDF và in. Xuất Excel .xlsx gồm chi tiết nhiệm vụ, tổng hợp theo TDP và biểu đồ số nhiệm vụ đã hoàn thành/còn lại. Đối chiếu cùng kỳ và phiên bản với bản in.
- [x] Thiết kế lại báo cáo sơ bộ màn dọc. Mỗi điểm sơ tán là một thẻ tên, mã, sức chứa, đến, đi, đang trú, tự khai QR riêng. Giữ bảng trên màn rộng. Kiểm tra tất cả bảng báo cáo ở 320–430 px và máy tính bảng dọc.
- [x] Giữ danh sách sơ tán. Ghim cơ quan thường trực tại Ban Chỉ huy quân sự phường Hồng Bàng. Thêm điểm giả định thường xuyên ngập úng, nguy cơ sạt lở, cây dễ gãy đổ. Tách điểm nguy cơ lâu dài khỏi sự cố từng đợt.
- [x] Kiểm kê mọi lớp ghim. Cho Super Admin và cả hai lãnh đạo BCH thêm, sửa, di chuyển, xoá ghim ở danh sách và bản đồ. Kiểm tra quyền API, đồng bộ hai chiều, lưu lịch sử khi ghim đã có nghiệp vụ.
- [x] Đặt liên kết https://nchmf.gov.vn/ trong màn chỉ huy. BCH chọn bản tin, ghi nguồn, giờ phát, phạm vi, hiệu lực, xem trước và đăng lên trang chủ. Xem giao diện Guest khi đang đăng nhập.
- [ ] Kiểm thử từ xác nhận đến in và Excel, phân quyền, điện thoại, máy chiếu, máy in. Tách cảnh báo diễn tập khỏi cổng công khai và giữ nguyên hồ sơ thật.

### Kiểm thử local

- [x] Kiểm thử Chromium các màn dọc 320, 360, 390, 430 và 768 px, xem trước, chốt, tải Word và Excel, lưu PDF qua hộp thoại in. Đã kiểm tra quyền và sao lưu, khôi phục trên PostgreSQL tạm.
- [x] Bộ mẫu trong [bieu_mau](bieu_mau) dùng 38 TDP, 6 tổ được giao việc, 72 lượt hỗ trợ, 45 lượt sơ tán. Đây là số liệu giả định. Biểu mẫu còn chờ BCH đối chiếu.
- [ ] Tổng duyệt trên điện thoại thật, máy chiếu và máy in tại hội thi. Xác nhận tọa độ, sức chứa và dữ liệu cán bộ.
- Xem hướng dẫn nâng cấp nhánh hội thi trong [sổ tay](SO_TAY.md). Tài khoản IT giữ tên đăng nhập `admin`. Tài khoản Trưởng ban dùng `truongban` và biến mật khẩu riêng `COMMANDER_PASSWORD`.
- Nhật ký hệ thống ghi thao tác với ghim. Các điểm có ràng buộc dữ liệu có thể bị chặn xóa. Gỡ cảnh báo sự kiện vẫn giữ bản ghi để đối chiếu.

## BCH phối hợp

- [ ] Cung cấp danh sách cán bộ, số điện thoại, chức vụ, TDP và địa bàn phụ trách, địa chỉ và số trực cơ quan thường trực.
- [ ] Chốt chỉ tiêu khi hoàn thành, cách tính, người duyệt và ký. Gửi mẫu đầu ra cấp phường hoặc báo cáo cũ nếu có. Không yêu cầu mẫu TDP gửi lên.
- [ ] Đối chiếu điểm sơ tán hiện có, bổ sung vị trí nguy cơ và số liệu đợt thực tế nếu có. Xác nhận nguồn tin và người đăng cảnh báo.
- [ ] Cử đầu mối thử luồng, đối chiếu Excel và bản in. Cung cấp tiêu chí, thời lượng, lịch thi và phối hợp thử thiết bị.

## Sau cùng

- [ ] Sau khi kiểm thử web và bản in, cập nhật PPTX và bài thuyết trình cho anh trong trang phục dân quân. Minh hoạ giá trị quản lý nhà nước bằng một tình huống xuyên suốt, đo thời gian tổng hợp nếu có thể.
