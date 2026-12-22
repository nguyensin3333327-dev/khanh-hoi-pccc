# Khánh Hội - PCCC: mã nguồn web đang chuẩn bị

**Chưa đủ điều kiện vận hành hoặc nhập dữ liệu thật.** Bản này chưa được kiểm thử trên dự án Supabase đích, chưa triển khai lên Cloudflare và chưa qua đánh giá an toàn thông tin. Báo sự cố chỉ ghi cơ sở dữ liệu, không gửi thông báo, không tự gọi 114 và không điều động xe.

## Những gì đã có

- Đăng nhập và đăng ký qua Supabase Auth; tài khoản mới ở trạng thái chờ duyệt.
- Quản trị viên duyệt vai trò và gán chủ cơ sở vào một cơ sở. RLS được thiết kế để chủ cơ sở chỉ truy cập dữ liệu cơ sở mình; cán bộ được xem danh mục tên/địa chỉ, tạo lịch và ghi kết quả kiểm tra của mình.
- Tạo cơ sở, thêm/xóa mục thiết bị, hồ sơ, nhân viên, đội PCCC; ghi nhận sự cố và lịch kiểm tra.

## Còn thiếu trước khi dùng thật

Chưa có bản đồ/tọa độ, trụ nước, điểm chữa cháy công cộng, tổ liên gia, danh bạ cảnh sát khu vực, nhập/xuất Word/Excel, ảnh biên bản, mẫu kiểm tra chính thức, thông báo tin báo đáng tin cậy, định tuyến xe chữa cháy, ghi nhật ký kiểm toán, sao lưu/khôi phục hoặc MFA bắt buộc. Chưa có gói cài đặt native. Mật khẩu, khôi phục tài khoản, xác nhận email và chính sách chống lạm dụng phụ thuộc cấu hình Supabase. Tên và hình nhận diện cần được cơ quan có thẩm quyền cho phép.

Trước khi vận hành phải có hạ tầng được cơ quan phê duyệt; kiểm thử độc lập trên chính dự án Supabase và tên miền triển khai, bao gồm chính sách RLS, quyền tài khoản và khóa, MFA, thời hạn phiên, cơ chế cấp/thu hồi tài khoản, bảo vệ dữ liệu, ghi nhật ký, sao lưu/khôi phục, cảnh báo, quy trình 114 và diễn tập. Không dùng mã nguồn này để thay thế quy trình tiếp nhận, xử lý khẩn cấp.

## Chuẩn bị môi trường riêng

Trong thư mục này, với Node.js 20 trở lên:

```sh
npm ci
npm test
npm run build
```

Kết quả tĩnh nằm trong `dist/`; `wrangler.jsonc` cấu hình Cloudflare Workers Static Assets dùng thư mục này. `_headers` chứa chính sách trình duyệt cho tên miền Supabase đã cấu hình; cần xác minh các header sau khi triển khai. URL và publishable key trong `app.js` là thông tin phía trình duyệt; không đưa `service_role`, secret key hoặc mật khẩu vào mã nguồn.

Nếu thiết bị từng mở bản demo cũ tại cùng tên miền, truy cập trang mới kèm tham số `?v=20261222` một lần. Trang mới gỡ đăng ký service worker cũ của ứng dụng mà không xóa dữ liệu `localStorage` hoặc bộ nhớ cache; các tệp mới dùng tên riêng để tránh tải nhầm mã cũ.

Đối với Cloudflare Workers Builds: kết nối repository, chọn nhánh `main`, đặt **Root directory** là `cloud-web`, **Build command** là `npm ci && npm run build`, và **Deploy command** là `npx wrangler deploy`. Tệp `.node-version` chọn Node.js 22 cho quá trình build. Tạo Worker mới, không kết nối hoặc ghi đè Worker của ứng dụng an ninh hiện có.

`schema.sql` là migration **chỉ áp dụng một lần trên dự án Supabase riêng, mới**. Đọc và kiểm tra trước khi thực thi; không chạy trên dự án hiện có. Nó tạo bảng và chính sách RLS, sao chép các tài khoản Auth đã có thành hồ sơ chờ duyệt, đồng thời tạo hồ sơ chờ cho tài khoản mới. Kiểm thử đi kèm chạy trên PGlite, không thay thế kiểm thử trên Supabase thật.

Sau khi migration được phê duyệt và thực thi, quản trị viên dự án có thể cấp vai trò ban đầu trong SQL Editor. Trước tiên lấy UUID của tài khoản được ủy quyền từ **Authentication → Users**, rồi thay chuỗi mẫu bên dưới bằng UUID đó:

```sql
update public.pccc_profiles
set role = 'admin', active = true
where user_id = 'DAN_UUID_QUAN_TRI_VAO_DAY'
returning user_id, role, active;
```

Kiểm tra câu lệnh trả về đúng một dòng. Không gửi mật khẩu, `service_role`, secret key hoặc mã truy cập cho người khác. Cấu hình xác nhận email, URL ứng dụng, chống lạm dụng đăng ký và MFA trong Supabase trước khi mở quyền truy cập. Chỉ quản trị viên đã xác minh danh tính mới được duyệt tài khoản và gán cơ sở.
