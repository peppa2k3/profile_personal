# Nâng cấp Personal Platform 1.1

## Cập nhật từ 1.0

1. Sao lưu PostgreSQL, cấu hình và BETTER_AUTH_SECRET, xác nhận có thể khôi phục ở môi trường riêng. Giữ nguyên secret qua các lần deploy.
2. Trên máy dùng Node 24, chạy `npm ci`, `npm run db:migrate`, `npm run build`, rồi khởi động lại dịch vụ. Với Compose, chạy `docker compose up -d --build`, kiểm tra migrate thoát 0 và web healthy. Không chạy lại lệnh tạo tài khoản nếu đã có chủ sở hữu.
3. Kiểm tra /health, đăng nhập, mở Thư viện ảnh và xác minh CV hiện tại. Bản nâng cấp không tự nhập dữ liệu cũ, không tự bật 2FA và không gửi email khi chưa cấu hình.
4. Nếu cần quay lại, dừng ghi, giữ bản sao DB hiện tại rồi khôi phục đồng bộ ứng dụng 1.0 và bản sao DB trước nâng cấp trong mạng riêng. 1.0 không có bước xác minh TOTP. Chặn truy cập quản trị từ bên ngoài cho tới khi triển khai lại bản hỗ trợ 2FA. Đối soát mọi thay đổi phát sinh trước khi mở lại.

## Quản trị

- **Thư viện ảnh** nhận JPEG, PNG và WebP tĩnh tối đa 5 MiB và 24 triệu điểm ảnh. Ứng dụng chuyển sang WebP tối đa 1600 × 1600, bỏ metadata. Chọn ảnh trong Hồ sơ hoặc Nội dung. Ảnh gắn với hồ sơ hoặc bất kỳ bài công khai nào đều có URL công khai. Xóa ảnh sẽ bỏ liên kết ở mọi nơi. Giữ ảnh gốc riêng.
- **Tệp & CV** hiển thị ngày kích hoạt gần nhất của từng PDF đã làm CV kể từ 1.1. CV đang dùng ở 1.0 lấy ngày tải lên làm mốc. Nút Khôi phục CV công khai bản đã chọn và ẩn bản đang dùng, đồng thời thu hồi link chia sẻ của bản bị thay. Xóa tệp sẽ xóa luôn phiên bản đó.
- **Bảo mật** cho phép bật 2FA bằng mật khẩu và ứng dụng TOTP. Bắt đầu thiết lập sẽ đăng xuất các phiên khác. Lưu mã dự phòng ở nơi riêng trước khi xác nhận. Đăng nhập thử bằng trình duyệt thứ hai. Khi mất thiết bị, đăng nhập bằng mật khẩu rồi đánh dấu Dùng mã dự phòng và nhập một mã còn hiệu lực. Tắt rồi bật lại để cấp bộ mã mới. Dùng HTTPS, đồng bộ đồng hồ máy chủ và điện thoại.
- **Email** là tùy chọn. Đặt SMTP_HOST, SMTP_PORT (587 STARTTLS hoặc 465 TLS), SMTP_USER, SMTP_PASSWORD và SMTP_FROM tại runtime. Thư gửi tới OWNER_EMAIL chỉ có liên kết hộp thư. Khi SMTP lỗi, tin vẫn lưu trong DB, tải lại Hộp thư và bấm Gửi thông báo để thử lại. Không có hàng đợi nền bền vững. Nếu tiến trình bị dừng ngay lúc gửi, cần kiểm tra trạng thái pending trước khi xử lý thủ công.

## Nhập dữ liệu Profile_website

Dùng bản sao riêng từ MongoDB và uploads cùng thời điểm. Không đặt dữ liệu cá nhân trong Git, Docker build context hoặc thư mục public. Công cụ Node đọc bốn file users.json (đúng một hồ sơ), experiences.json, projects.json và messages.json. Mỗi file là mảng JSON hoặc một đối tượng JSON trên mỗi dòng theo định dạng mongoexport thông thường. Dùng [] cho tập rỗng. ID dự án và tin nhắn là ObjectId 24 ký tự hex hoặc đối tượng $oid. Ảnh và PDF phải nằm ngay trong thư mục uploads cạnh bốn file. Không đọc URL từ mạng hay lấy mật khẩu cũ.

Chạy trên database thử đã migrate. Thay đường dẫn mẫu bằng thư mục chứa dữ liệu.

```bash
npm run import:legacy -- --dir /data/legacy
npm run import:legacy -- --dir /data/legacy --replace-profile
```

Hai lệnh trên thực hiện ghi thử trong transaction và ROLLBACK. Kiểm tra thống kê và bản sao lưu trước khi nhập. Muốn giữ nguyên hồ sơ hiện tại, bỏ tùy chọn --replace-profile ở cả bước thử và bước ghi.

```bash
npm run import:legacy -- --dir /data/legacy --replace-profile --apply
```

Với Compose, có thể dùng `docker compose run --rm -v /data/legacy:/legacy:ro migrate npm run import:legacy -- --dir /legacy` để chạy thử. Tài khoản node trong container cần đọc được bản sao.

- --replace-profile ghi thông tin hồ sơ, kinh nghiệm, avatar và GitHub lên trang công khai. Mặc định bỏ qua nhóm này. CV luôn nhập riêng tư dựa vào filename. Duyệt PDF trước khi kích hoạt.
- Mỗi dự án được lưu nháp với slug legacy-<ObjectId>, liên kết HTTPS ưu tiên deployed rồi source. Ảnh đầu là ảnh bìa, ảnh khác vào thư viện. Tin nhắn đưa vào hộp thư và không gửi thông báo. Không chuyển mọi trường phụ, trạng thái đọc, màu giao diện, tài khoản và phiên cũ.
- Tệp thiếu hoặc quá giới hạn, giá trị sai định dạng và lỗi database sẽ hủy toàn đợt. Sửa trên bản sao và chạy lại. Dùng cho một nguồn cũ duy nhất. Bảng legacy_imports đánh dấu hồ sơ, tên tệp và ID đã nhập. Chạy lại bỏ qua bản ghi đã nhập kể cả khi đã sửa hoặc xóa ở trang quản trị. Đây là thao tác nhập một lần, không đồng bộ hai chiều.
- Đối soát số lượng, xem lại từng bản nháp, CV và quyền xem ảnh trước khi thay đổi domain.
