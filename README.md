# Khánh Hội - PCCC (bản mẫu)

Bản mẫu PWA responsive cho quản lý dữ liệu phòng cháy chữa cháy, chạy trên Windows, iOS và Android thông qua trình duyệt. Mã nguồn không dùng thư viện bên thứ ba; dữ liệu mẫu được lưu trong `localStorage` của trình duyệt.

## Chạy thử

Mở `index.html` trong trình duyệt để xem giao diện. Để bật cài đặt PWA và quyền GPS, phục vụ thư mục này qua HTTPS (hoặc localhost), ví dụ với Python có sẵn:

```sh
python3 -m http.server 8000
```

Trên Windows có thể dùng `py -m http.server 8000`. Điện thoại cần mở bản được host qua HTTPS để cài PWA và dùng GPS.

Trên Windows dùng Chrome/Edge để cài ứng dụng. Trên iOS mở bằng Safari và chọn **Thêm vào màn hình chính**; trên Android dùng menu trình duyệt để cài đặt.

## Có trong bản mẫu

- Bản đồ sơ đồ minh họa với trạng thái cơ sở, trụ nước; liên kết mở Google Maps.
- Danh sách cơ sở, trụ nước, điểm chữa cháy công cộng, tổ liên gia, cán bộ, lịch kiểm tra và yêu cầu tài khoản.
- Thêm, xem, xóa dữ liệu mẫu; tìm kiếm; nhập CSV theo từng danh sách và xuất CSV UTF-8 có BOM để Excel hiển thị tiếng Việt.
- Mục cảnh báo cháy: chủ cơ sở có thể tạo tin báo demo, lấy GPS sau khi bấm nút, theo dõi trạng thái và mở chỉ đường Google Maps từ điểm xuất phát được nhập/xác nhận.
- Giao diện responsive và cache tĩnh để mở lại khi offline sau lần tải đầu.

## Giới hạn và yêu cầu trước khi triển khai thật

Đây **không phải hệ thống nghiệp vụ, không lưu dữ liệu lên máy chủ và không gửi báo động cho người dùng khác hoặc lực lượng chức năng**. Tin báo chỉ tạo cảnh báo cục bộ trên thiết bị đang dùng. Toàn bộ thông tin mẫu là giả lập; không nhập thông tin cá nhân hoặc hồ sơ thật. Chọn vai trò, duyệt tài khoản, kết quả kiểm tra và GPS hiện chỉ minh họa giao diện/chức năng cục bộ.

Trước khi dùng thật cần có đơn vị chủ quản và phê duyệt triển khai; backend được cơ quan có thẩm quyền chấp thuận; xác thực và phân quyền kiểm tra ở máy chủ; mã hóa, nhật ký truy cập, sao lưu, quản lý thiết bị và đánh giá an toàn thông tin. Cần xác nhận căn cứ xử lý dữ liệu cá nhân, biểu mẫu kiểm tra chính thức đang có hiệu lực, quyền sử dụng Google Maps Platform và nhận diện/biểu trưng chính thức. Google Maps có thể hiển thị tuyến thay thế nhưng không tính tuyến chuyên dụng cho xe chữa cháy, không xét khả năng tiếp cận/hẻm/cấm tải và không tự chọn tuyến. Người điều phối phải xác minh tuyến và phương tiện; ứng dụng không thay thế tổng đài 114. Khi có tình huống thật, gọi 114.

Bản PWA này không tạo gói cài đặt native `.exe`, `.msi`, `.ipa` hoặc `.apk`. Nếu yêu cầu phân phối qua Microsoft Store/App Store/Google Play, cần đóng gói và kiểm thử riêng trên các nền tảng tương ứng.
