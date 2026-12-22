# Khánh Hội - PCCC: mã nguồn web đang chuẩn bị

**Chưa đủ điều kiện vận hành hoặc nhập dữ liệu thật.** Ứng dụng chưa qua đánh giá an toàn thông tin. Ứng dụng không gửi báo cháy, không tự gọi 114 và không điều động xe.

## Những gì đã có

- Sau khi đăng nhập, menu chức năng nằm bên trái trên máy tính và chuyển thành thanh cuộn ngang trên điện thoại. Trang Bản đồ số hiển thị bản đồ rộng, số cơ sở xanh/vàng/đỏ và địa chỉ/thiết bị cần khắc phục; chọn địa chỉ để mở chi tiết cơ sở.
- Ứng dụng hỗ trợ cài dưới dạng PWA trên Windows, Android và iPhone từ trang HTTPS; bộ nhớ ngoại tuyến chỉ lưu vỏ ứng dụng/tệp tĩnh, không lưu dữ liệu cơ sở hoặc phiên làm việc. Đăng nhập, dữ liệu, tra cứu và bản đồ vẫn cần Internet.
- Quản trị viên có mục Quản lý tài khoản để duyệt, phân quyền và khóa/mở quyền truy cập dữ liệu, cùng danh bạ số điện thoại chủ cơ sở để xem, gọi hoặc sửa thông tin. Khóa quyền không thu hồi ngay phiên đăng nhập hoặc xóa dữ liệu đã hiển thị trên thiết bị.
- Chức năng xóa cơ sở chỉ hoạt động sau khi áp dụng `facility-delete.sql`. Quản trị viên chỉ xóa được cơ sở không còn tài khoản, mục hồ sơ/thiết bị/nhân viên/đội PCCC, kiểm tra hoặc sự cố liên quan; dữ liệu liên quan không tự động bị xóa.
- Đăng nhập và đăng ký qua Supabase Auth; tài khoản mới ở trạng thái chờ duyệt.
- Quản trị viên duyệt vai trò và gán chủ cơ sở vào một cơ sở. RLS được thiết kế để chủ cơ sở chỉ truy cập dữ liệu cơ sở mình; cán bộ được xem danh mục tên/địa chỉ, tạo lịch và ghi kết quả kiểm tra của mình.
- Tạo cơ sở, thêm/xóa mục thiết bị, hồ sơ, nhân viên, đội PCCC; ghi nhận sự cố và lịch kiểm tra.
- Đang phát triển số lượng thiết bị, ngày lập và thời hạn hồ sơ theo tháng, và các trường loại/khu vực/ngày/kết quả sự cố. Ngày hết hạn từ thời hạn được tính theo tháng lịch và phải đối chiếu hồ sơ thực tế.
- Quản trị viên có thể nhập/xuất danh sách cơ sở và từng danh mục thiết bị/hồ sơ/nhân viên/đội PCCC bằng CSV UTF-8 hoặc XLSX. Nhập tối đa 500 dòng/tệp, 20 cột và 1 MB; tên và địa chỉ cơ sở là bắt buộc, trường còn lại có thể để trống. Nhập chỉ thêm mới, không cập nhật hoặc xóa dữ liệu đang có. Khi nhập Excel, cột số điện thoại phải được định dạng văn bản để giữ số 0 đầu.
- Đang phát triển danh sách trụ nước cho quản trị viên: thêm, sửa, xóa, nhập/xuất CSV và ghi nhận tình trạng chưa xác minh/còn hoạt động/không hoạt động. Bản đồ tra cứu địa chỉ trụ nước qua Geoapify; tọa độ gần đúng và cần xác minh.
- Đang phát triển danh sách điểm chữa cháy công cộng, thiết bị của từng điểm, tổ liên gia và cảnh sát khu vực cho quản trị viên; có nhập/xuất CSV hoặc XLSX riêng từng loại. Thiết bị nhập bằng địa chỉ của một điểm đã có và địa chỉ đó phải duy nhất.
- Phân loại bản đồ và thống kê được tính từ danh mục thiết bị PCCC đã nhập: đỏ khi có thiết bị quá hạn hoặc đánh giá quản trị là mất an toàn; vàng khi thiết bị hết hạn trong 30 ngày hoặc đánh giá quản trị là cảnh báo; xanh khi không ghi nhận thiết bị quá hạn. Hồ sơ không phải thiết bị không ảnh hưởng hạn thiết bị. Thiếu/sai dữ liệu có thể làm phân loại không chính xác; cần xác minh thực tế. Cán bộ kiểm tra không có quyền xem danh mục thiết bị nên bản đồ của vai trò này hiển thị xám.
- Đang phát triển xuất tổng hợp thông tin cơ sở thành Word; tài liệu này không phải biên bản kiểm tra chính thức. Cán bộ kiểm tra có thể tải ảnh JPEG/PNG biên bản lên kho riêng tư; quản trị viên và cán bộ tạo lịch có thể tải ảnh tương ứng.
- Bản phát triển hiển thị cơ sở được phép trên OpenStreetMap qua Geoapify. Địa chỉ được gửi tới Geoapify khi tra cứu trong biểu mẫu hoặc mở bản đồ để tính tọa độ tạm thời. Tọa độ gần đúng và phải xác minh thực địa; nếu không tìm được, cơ sở vẫn được lưu và quản trị viên có thể sửa địa chỉ. Tọa độ không được lưu lâu dài và không được dùng để điều động.

## Còn thiếu trước khi dùng thật

Chưa có mẫu kiểm tra chính thức, định tuyến xe chữa cháy, ghi nhật ký kiểm toán, hoặc quy trình sao lưu/khôi phục toàn bộ đã kiểm chứng. MFA chưa được bật trên hệ thống đang chạy. Không tạo bộ cài native `.exe`, `.apk` hoặc `.ipa`; ứng dụng được cài từ trình duyệt theo dạng PWA. Mật khẩu, khôi phục tài khoản, xác nhận email và chính sách chống lạm dụng phụ thuộc cấu hình Supabase. Tên và hình nhận diện cần được cơ quan có thẩm quyền cho phép.

Trước khi vận hành phải có hạ tầng được cơ quan phê duyệt; kiểm thử độc lập trên chính dự án Supabase và tên miền triển khai, bao gồm chính sách RLS, quyền tài khoản và khóa, MFA, thời hạn phiên, cơ chế cấp/thu hồi tài khoản, bảo vệ dữ liệu, ghi nhật ký, sao lưu/khôi phục, cảnh báo, quy trình 114 và diễn tập. Không dùng mã nguồn này để thay thế quy trình tiếp nhận, xử lý khẩn cấp.

## Chuẩn bị môi trường riêng

Trong thư mục này, với Node.js 20 trở lên:

```sh
npm ci
npm test
npm run build
```

Kết quả tĩnh nằm trong `dist/`; `wrangler.jsonc` cấu hình Cloudflare Workers Static Assets dùng thư mục này. `_headers` chứa chính sách trình duyệt cho tên miền Supabase đã cấu hình; cần xác minh các header sau khi triển khai. URL và publishable key trong `app.js` là thông tin phía trình duyệt; không đưa `service_role`, secret key hoặc mật khẩu vào mã nguồn.

## Cài ứng dụng trên thiết bị

Triển khai trang lên HTTPS và chờ Cloudflare báo **Ready**. Trên Windows, mở trang bằng Microsoft Edge hoặc Chrome, chọn biểu tượng **Cài đặt ứng dụng** ở thanh địa chỉ (hoặc menu → **Cài đặt trang web dưới dạng ứng dụng**). Trên Android, mở bằng Chrome → menu ⋮ → **Cài đặt ứng dụng** hoặc **Thêm vào màn hình chính**. Trên iPhone/iPad, mở bằng Safari → **Chia sẻ** → **Thêm vào màn hình chính** → **Thêm**. Mở biểu tượng mới để chạy cửa sổ độc lập.

PWA cần được cài từ tên miền HTTPS, không mở `index.html` trực tiếp từ tệp ZIP. Không có gói App Store/TestFlight hoặc file cài `.exe`/`.apk`; đăng nhập và thao tác dữ liệu cần kết nối mạng.

Nếu thiết bị từng mở bản demo cũ tại cùng tên miền, truy cập trang mới kèm tham số `?v=20261222` một lần. Trang mới gỡ đăng ký service worker cũ của ứng dụng mà không xóa dữ liệu `localStorage` hoặc bộ nhớ cache; các tệp mới dùng tên riêng để tránh tải nhầm mã cũ.

Đối với Cloudflare Workers Builds: kết nối repository, chọn nhánh `main`, đặt **Root directory** là `cloud-web`, **Build command** là `npm ci && npm run build`, và **Deploy command** là `npx wrangler deploy`. Tệp `.node-version` chọn Node.js 22 cho quá trình build. Tạo Worker mới, không kết nối hoặc ghi đè Worker của ứng dụng an ninh hiện có.

`schema.sql` là migration **chỉ áp dụng một lần trên dự án Supabase riêng, mới**. Đọc và kiểm tra trước khi thực thi; không chạy trên dự án hiện có. Nó tạo bảng và chính sách RLS, sao chép các tài khoản Auth đã có thành hồ sơ chờ duyệt, đồng thời tạo hồ sơ chờ cho tài khoản mới. Kiểm thử đi kèm chạy trên PGlite, không thay thế kiểm thử trên Supabase thật.

`hydrants.sql` là migration bổ sung cho danh sách trụ nước. Chỉ thử trên dự án thử nghiệm riêng sau `schema.sql`; chưa chạy trên cơ sở dữ liệu đang dùng. Mã giao diện cần migration này trước khi triển khai, nếu không tài khoản quản trị không tải được dữ liệu. Trước khi áp dụng vào môi trường đang dùng phải xem xét migration, kiểm tra phân quyền trên Supabase thật và xác minh bản sao lưu/khôi phục.

`community.sql`, `safety.sql` và `records.sql` bổ sung các danh mục cộng đồng, đánh giá an toàn và trường hồ sơ/sự cố. Phải kiểm thử trên dự án thử nghiệm sau `schema.sql` và áp dụng đúng thứ tự trước khi triển khai giao diện mới. Không chạy lại `schema.sql` trên cơ sở dữ liệu đang dùng. Các danh mục mới chỉ dành cho quản trị viên; xóa một điểm chữa cháy yêu cầu xóa các thiết bị liên kết trước.

`inspection-attachments.sql` tạo bucket Supabase Storage riêng tư và bảng liên kết ảnh kiểm tra. Phải thử cả SQL lẫn quyền tải lên/tải xuống trên một dự án Supabase thử nghiệm riêng; PGlite không mô phỏng API Storage. Nếu tải ảnh thành công nhưng lưu liên kết thất bại, ứng dụng báo lỗi và ảnh có thể còn trong bucket; quản trị viên cần kiểm tra trước khi thử lại.

`facility-delete.sql` thay các khóa ngoại tài khoản và mục cơ sở thành `ON DELETE RESTRICT` và tạo hàm xóa cơ sở cho quản trị viên. Cần sao lưu, thử trên dự án thử nghiệm, đối chiếu tên ràng buộc với cơ sở dữ liệu hiện tại rồi chạy toàn bộ migration trong Supabase SQL Editor trước khi sử dụng chức năng xóa. Các kiểm tra và sự cố đã có khóa ngoại chặn xóa. Nếu không áp dụng migration, nút xóa báo lỗi và không tự xóa theo cách cũ.

## Cấu hình bản đồ

Tạo dự án Geoapify gói Free và khóa dành riêng cho trình duyệt, hạn chế khóa theo HTTP referrer của đúng tên miền triển khai và các API cần thiết. Khóa trình duyệt có thể xem được; không dùng khóa server hoặc khóa bí mật. Đặt biến build Cloudflare `GEOAPIFY_BROWSER_KEY`, sau đó build lại. Không đưa khóa vào repository. Khi mở bản đồ, địa chỉ của các cơ sở và trụ nước tài khoản được phép xem được gửi tới Geoapify để tìm vị trí. Kết quả được giữ tạm trong bộ nhớ của trang. Nền bản đồ và tra cứu cùng dùng hạn mức gói Free; khi hết lượt hoặc có lỗi, bản đồ có thể ngừng hiển thị. Kiểm tra chính sách dữ liệu và hạn mức trước khi sử dụng.

`cloudflare-upload.zip` là gói cũ trước khi có bản đồ; không dùng gói đó để triển khai phiên bản này. Phải build lại với biến môi trường trên.

Sau khi migration được phê duyệt và thực thi, quản trị viên dự án có thể cấp vai trò ban đầu trong SQL Editor. Trước tiên lấy UUID của tài khoản được ủy quyền từ **Authentication → Users**, rồi thay chuỗi mẫu bên dưới bằng UUID đó:

```sql
update public.pccc_profiles
set role = 'admin', active = true
where user_id = 'DAN_UUID_QUAN_TRI_VAO_DAY'
returning user_id, role, active;
```

Kiểm tra câu lệnh trả về đúng một dòng. Không gửi mật khẩu, `service_role`, secret key hoặc mã truy cập cho người khác. Cấu hình xác nhận email, URL ứng dụng, chống lạm dụng đăng ký và MFA trong Supabase trước khi mở quyền truy cập. Chỉ quản trị viên đã xác minh danh tính mới được duyệt tài khoản và gán cơ sở.
