# Khánh Hội - PCCC: mã nguồn web đang chuẩn bị

**Chưa đủ điều kiện vận hành hoặc nhập dữ liệu thật.** Ứng dụng chưa qua đánh giá an toàn thông tin. Ứng dụng không gửi báo cháy, không tự gọi 114 và không điều động xe.

## Những gì đã có

- Đăng nhập và đăng ký qua Supabase Auth; tài khoản mới ở trạng thái chờ duyệt.
- Quản trị viên duyệt vai trò và gán chủ cơ sở vào một cơ sở. RLS được thiết kế để chủ cơ sở chỉ truy cập dữ liệu cơ sở mình; cán bộ được xem danh mục tên/địa chỉ, tạo lịch và ghi kết quả kiểm tra của mình.
- Tạo cơ sở, thêm/xóa mục thiết bị, hồ sơ, nhân viên, đội PCCC; ghi nhận sự cố và lịch kiểm tra.
- Quản trị viên có thể nhập/xuất danh sách cơ sở và từng danh mục thiết bị/hồ sơ/nhân viên/đội PCCC bằng CSV UTF-8 tương thích Excel. Nhập tối đa 500 dòng/tệp; tên và địa chỉ cơ sở là bắt buộc, trường còn lại có thể để trống. Nhập chỉ thêm mới, không cập nhật hoặc xóa dữ liệu đang có.
- Bản phát triển hiển thị cơ sở được phép trên OpenStreetMap qua Geoapify. Địa chỉ được gửi tới Geoapify khi tra cứu trong biểu mẫu hoặc mở bản đồ để tính tọa độ tạm thời. Tọa độ gần đúng và phải xác minh thực địa; nếu không tìm được, cơ sở vẫn được lưu và quản trị viên có thể sửa địa chỉ. Tọa độ không được lưu lâu dài và không được dùng để điều động.

## Còn thiếu trước khi dùng thật

Chưa có trụ nước, điểm chữa cháy công cộng, tổ liên gia, danh bạ cảnh sát khu vực, xuất Word/XLSX, ảnh biên bản, mẫu kiểm tra chính thức, định tuyến xe chữa cháy, ghi nhật ký kiểm toán, hoặc quy trình sao lưu/khôi phục toàn bộ đã kiểm chứng. Bản đồ chưa phân loại an toàn xanh/vàng/đỏ. MFA chưa được bật trên hệ thống đang chạy. Chưa có gói cài đặt native. Mật khẩu, khôi phục tài khoản, xác nhận email và chính sách chống lạm dụng phụ thuộc cấu hình Supabase. Tên và hình nhận diện cần được cơ quan có thẩm quyền cho phép.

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

## Cấu hình bản đồ

Tạo dự án Geoapify gói Free và khóa dành riêng cho trình duyệt, hạn chế khóa theo HTTP referrer của đúng tên miền triển khai và các API cần thiết. Khóa trình duyệt có thể xem được; không dùng khóa server hoặc khóa bí mật. Đặt biến build Cloudflare `GEOAPIFY_BROWSER_KEY`, sau đó build lại. Không đưa khóa vào repository. Mỗi lần tải trang, địa chỉ của các cơ sở tài khoản được phép xem được gửi tới Geoapify để tìm vị trí. Kết quả được giữ tạm trong bộ nhớ của trang. Nền bản đồ và tra cứu cùng dùng hạn mức gói Free; khi hết lượt hoặc có lỗi, bản đồ có thể ngừng hiển thị. Kiểm tra chính sách dữ liệu và hạn mức trước khi sử dụng.

`cloudflare-upload.zip` là gói cũ trước khi có bản đồ; không dùng gói đó để triển khai phiên bản này. Phải build lại với biến môi trường trên.

Sau khi migration được phê duyệt và thực thi, quản trị viên dự án có thể cấp vai trò ban đầu trong SQL Editor. Trước tiên lấy UUID của tài khoản được ủy quyền từ **Authentication → Users**, rồi thay chuỗi mẫu bên dưới bằng UUID đó:

```sql
update public.pccc_profiles
set role = 'admin', active = true
where user_id = 'DAN_UUID_QUAN_TRI_VAO_DAY'
returning user_id, role, active;
```

Kiểm tra câu lệnh trả về đúng một dòng. Không gửi mật khẩu, `service_role`, secret key hoặc mã truy cập cho người khác. Cấu hình xác nhận email, URL ứng dụng, chống lạm dụng đăng ký và MFA trong Supabase trước khi mở quyền truy cập. Chỉ quản trị viên đã xác minh danh tính mới được duyệt tài khoản và gán cơ sở.
