# Triển khai và quản lý bản demo Hồng Bàng trên Render và Neon

[Website](https://ptds-hongbang.onrender.com) · [GitHub](https://github.com/MarcusTr98/System-PTDS-PHB) · [Render Dashboard](https://dashboard.render.com/) · [Neon Console](https://console.neon.tech/)

**Cập nhật giao diện hoặc backend** — xem mục 2. **Thay đổi database** — đọc mục 5 trước khi đẩy code. **Chuẩn bị trình diễn** — xem mục 7.

Trạng thái bên dưới mô tả nhánh demo. Nhánh `codex/vue-modernization` chỉ kiểm thử cục bộ. Khi phát hành P2 được phê duyệt, build bằng `npm ci --include=dev && npm run build`, khởi động bằng `npm start` với `FRONTEND_MODE=vue`. Không chạy migration để đổi giao diện. Xem [quy trình kiểm thử và quay lui](P2.md).

## 1. Hệ thống đang chạy ở đâu?

| Thành phần | Nơi lưu và cách xem |
|---|---|
| Mã nguồn | GitHub, nhánh dự kiến triển khai là `codex/render-preview` |
| Frontend, Node.js, API, real-time SSE | Render → Web Service → Events và Logs |
| Dữ liệu online | Neon PostgreSQL tại Singapore. Mở project, chọn đúng branch và database trong Tables hoặc SQL Editor |
| Dữ liệu phát triển | PostgreSQL trên Mac, được chọn bằng `DATABASE_URL` trong `.env` |
| Phiên đăng nhập và kết nối SSE | Phiên ứng dụng nằm trong `login_sessions` trên PostgreSQL. Vé cổng demo và kết nối SSE nằm trong tiến trình Node.js |
| Bản sao thủ công | `backups/` cho local và `backups/neon/` cho online trên máy thực hiện sao lưu |

Trình duyệt kết nối qua HTTPS tới Render. Backend kết nối PostgreSQL trên Neon qua TLS. Có thể tắt máy Mac. Hai database độc lập, thay đổi trên máy không tự đồng bộ lên cloud. Nhánh GitHub quản lý code, nhánh Neon quản lý dữ liệu. Đổi nhánh Git không đổi database.

## 2. Cập nhật website đang chạy

Trong Render, chọn dịch vụ → **Settings → Build & Deploy**. Kiểm tra đúng repository, **Branch** là `codex/render-preview` và **Auto-Deploy** là **On Commit** nếu muốn tự triển khai sau mỗi lần push. Nếu chọn **Off**, dùng **Manual Deploy → Deploy latest commit**. Nếu chọn **After CI Checks Pass**, cần có kiểm thử CI chạy và đạt. [Cơ chế deploy của Render](https://render.com/docs/deploys).

Chạy tại thư mục gốc dự án. Trước khi bắt đầu sửa, kiểm tra `git status`. Nếu đang có thay đổi dở ở nhánh khác, lưu công việc trước khi chuyển nhánh.

```bash
git status -sb
git switch codex/render-preview
git pull --ff-only origin codex/render-preview
```

Sau khi sửa, chỉ chọn đúng tệp cần đưa lên. Ví dụ dưới đây dành cho một thay đổi CSS. Thay đường dẫn và nội dung commit theo công việc thực tế.

```bash
npm test
git status --short
git add -- frontend/assets/style.css
git diff --cached --stat
git diff --cached
git commit -m "Tối ưu giao diện trên điện thoại"
git push origin codex/render-preview
git rev-parse --short HEAD
```

Nếu kiểm thử lỗi hoặc có file ngoài dự kiến, dừng trước khi commit. Không ép push. Không commit mật khẩu, SQL sao lưu, hồ sơ cá nhân hay tài liệu khách hàng chưa duyệt.

Trong **Render → Events**, so mã commit với kết quả lệnh cuối. Chờ **Live**, kiểm tra [healthz](https://ptds-hongbang.onrender.com/healthz) rồi thử đăng nhập và mở dữ liệu. Healthz chạy `SELECT 1` với thời hạn 3 giây. Kiểm tra riêng dữ liệu và quyền truy cập. Push riêng lên `main` không cập nhật dịch vụ nếu Render đang theo dõi nhánh demo.

## 3. Chuyển GitHub sang Private

1. Kiểm tra dịch vụ dùng GitHub đã liên kết hay chỉ dùng URL repository công khai. Nếu là URL công khai, chuyển sang kết nối GitHub có xác thực trước.
2. Trong GitHub → Settings → Applications → Installed GitHub Apps → Render → Configure, kiểm tra quyền truy cập đúng repo `System-PTDS-PHB`. Nếu thuộc tổ chức, có thể cần quản trị viên tổ chức cấp quyền.
3. Trong repository → Settings → General → Danger Zone → Change repository visibility, chọn Private khi đã sẵn sàng.
4. Chạy thử Manual Deploy ngoài giờ demo. Kiểm tra log lấy mã nguồn và mã commit. Nếu lỗi quyền, kết nối lại GitHub và kiểm tra quyền của tài khoản triển khai.

GitHub Private chỉ giới hạn người xem mã nguồn. Website vẫn có địa chỉ Internet và lớp đăng nhập riêng. Nếu bí mật từng bị công khai, cần thay bí mật đó. [Kết nối Render với GitHub](https://render.com/docs/github).

## 4. Dựng lại bản demo khi cần

**Neon** — tạo project ở Singapore, chọn PostgreSQL 18 nếu có, chọn Just Postgres for now. Website đã có xác thực và SSE. Trong Connect, chọn đúng database, tắt Connection pooling để lấy URL trực tiếp. Không gửi URL qua chat.

| Biến hoặc tệp | Công dụng |
|---|---|
| `.env` → `DATABASE_URL` | PostgreSQL cục bộ |
| `.env` → `NEON_DATABASE_URL` | Kết nối quản trị Neon dùng từ máy được tin cậy để nhập và sao lưu |
| `.env.render` → `DATABASE_URL` | Kết nối cho ứng dụng bằng tài khoản Neon giới hạn quyền |
| Render → Environment | Cấu hình thực sự được sử dụng online. Sửa file trên máy không thay đổi môi trường Render |

Chỉ khi cần sao chép từ máy lên **Neon trống**, kiểm tra đúng đích và quyền đưa dữ liệu lên cloud, sau đó chạy `npm run neon:import`. Công cụ hiện kiểm tra 39 bảng. Nếu schema thay đổi phải rà lại công cụ trước. Không chạy lại để đồng bộ hoặc cập nhật database đang dùng.

**Render** — chọn New Web Service, kết nối GitHub và cấu hình như sau.

| Trường | Giá trị |
|---|---|
| Branch | `codex/render-preview` |
| Region | Singapore nếu có |
| Runtime / Root Directory | Node / để trống |
| Build / Start | `npm ci` / `npm start` |
| Instance | Free cho bản demo |
| Health Check Path | `/healthz` |

Trong Environment, dùng Add from .env nếu có. Bản cấu hình riêng hiện tại có 9 biến gồm `NODE_VERSION`, `NODE_ENV`, `HB_MODE`, `HB_PREVIEW_PASSWORD`, `DATABASE_URL`, `MFA_KEY`, `SUPER_ADMIN_PASSWORD`, `DEPUTY_PASSWORD` và `SECRETARY_PASSWORD`. Kiểm tra Node 24, `NODE_ENV=production`, `HB_MODE=preview`. Render cấp cổng và URL dịch vụ. Mã hiện tại kiểm tra tên miền HTTPS kết thúc bằng `.onrender.com` và dữ liệu diễn tập.

**Giữ file cấu hình đã tạo riêng.** Lệnh `npm run render:env` trong repo lấy URL từ `NEON_DATABASE_URL` cùng các bí mật local. Chạy lại để tạo file mới có thể đưa quyền quản trị lên web. Khi dựng lại, cấp tài khoản ứng dụng riêng, giữ khóa MFA tương ứng dữ liệu và kiểm tra từng biến trước khi triển khai. Không gửi file này cho khách.

## 5. Xem và nâng cấp database

Mở Neon Console → project → chọn đúng branch, database và schema `public`. Dùng Tables để xem hoặc SQL Editor để truy vấn. Có thể đối chiếu endpoint với cấu hình ứng dụng trên máy riêng mà không chia sẻ mật khẩu.

```sql
SELECT current_database(), current_user, pg_size_pretty(pg_database_size(current_database()));
SELECT count(*) FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
SELECT count(*) FROM public.schema_migrations;
SELECT count(*) FROM public.staff;
```

Khi nhập lần đầu có 39 bảng và 22 migration. Số dòng nghiệp vụ sẽ thay đổi theo sử dụng.

Push code không tự chạy migration. Khi cần đổi cấu trúc, sao lưu Neon, thử trên bản sao, xác nhận database đích và dùng quyền quản trị riêng. `npm run db:migrate` đọc `DATABASE_URL`, mặc định là local trên Mac. Không chạy `install.sql` lên database đang hoạt động. Ưu tiên thêm cột tương thích với bản cũ trước khi deploy code mới. Xem [hướng dẫn SQL](../database/release/README.md).

## 6. Sao lưu và xử lý lỗi

Trên máy quản trị có PostgreSQL cục bộ, công cụ PostgreSQL tương thích và quyền tạo database thử, chạy từ thư mục gốc:

```bash
npm run neon:backup
```

Chờ thông báo đối chiếu thành công. Giữ cùng cặp `backups/neon/01-schema.sql` và `backups/neon/02-data.sql`. Mỗi lần chạy có thể thay cặp trước. Nếu cần giữ nhiều mốc, lưu riêng từng cặp đã mã hóa ở kho độc lập. Lưu khóa MFA ở nơi an toàn riêng. `npm run db:backup` sao lưu local. Hiện chưa có lịch tự chạy.

| Hiện tượng | Kiểm tra |
|---|---|
| Deploy lỗi | Events, Logs, quyền GitHub, nhánh, Node, biến môi trường và kết nối Neon |
| Website lỗi sau deploy | Xem bản deploy thành công trước và cân nhắc Rollback. Quay lui code không hoàn tác dữ liệu |
| Mất phiên | Đăng nhập lại sau khi dịch vụ khởi động. Không đặt lại PIN người dùng chỉ vì mất phiên |
| Máy chủ hoạt động nhưng không có dữ liệu | Kiểm tra đúng endpoint, branch Neon, quyền ứng dụng và sự kiện đang mở |
| Cần khôi phục SQL | Phục hồi vào database trống riêng, đối chiếu dữ liệu và thử đăng nhập trước khi đổi kết nối |

## 7. Trước khi trình diễn

Render và Neon có thể tạm ngưng khi không có lưu lượng. Dự trù thời gian khởi động trước buổi trình diễn và kiểm tra hạn mức trong dashboard của từng dịch vụ. Dữ liệu PostgreSQL vẫn nằm trên Neon. File ghi lên ổ tạm Render có thể mất khi deploy hoặc khởi động lại. Xem [Render Free](https://render.com/docs/free) và [Neon PostgreSQL](https://neon.com/docs/reference/compatibility).

- Mở website trước 3–5 phút, không deploy sát giờ trình diễn.
- Hộp thoại trình duyệt dùng tên `demo` và mật khẩu `HB_PREVIEW_PASSWORD`. Sau đó đăng nhập tài khoản nghiệp vụ riêng. Thoát tài khoản trong web có thể vẫn giữ lớp truy cập demo trong trình duyệt. Dùng cửa sổ riêng tư trên máy dùng chung và đóng toàn bộ cửa sổ riêng tư khi xong.
- Kiểm tra trên điện thoại qua 4G và laptop. Mở bản đồ, danh sách điểm sơ tán, thử cập nhật trên sự kiện diễn tập và kiểm tra màn hình còn lại.
- Chuẩn bị slide dự phòng. Gói miễn phí chỉ phù hợp trình diễn có kiểm soát. Trước vận hành thật cần chốt hạ tầng, bảo mật, quyền lưu dữ liệu và phương án khôi phục với đơn vị sử dụng.
