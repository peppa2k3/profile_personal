# Vận hành Personal Platform 1.2

## Nâng cấp từ 1.1

Sao lưu PostgreSQL và cấu hình. Dùng Node 24 và chạy `npm ci`, `npm run db:migrate`, `npm run build`, sau đó khởi động lại web. Với Compose, chạy `docker compose up -d --build` và kiểm tra migrate thoát 0, /health trả 200. Giữ nguyên khóa xác thực. Bản 1.2 không cần biến môi trường mới hay tiến trình chạy lịch riêng.

Migration 003 giữ nguyên các bài cũ ở chế độ văn bản thuần. Sau khi nâng cấp, kiểm tra một bài cũ, đăng nhập và tạo một bản nháp. Nếu cần quay lại, dừng ghi, sao lưu các thay đổi mới và khôi phục ứng dụng cùng bản sao DB 1.1. Không chỉ hạ mã nguồn vì phiên bản 1.1 không hiểu giờ đăng, thẻ hoặc lịch sử mới.

## Biên tập

- Tại Quản trị → Nội dung, chọn Tạo nội dung. Dùng thanh công cụ Markdown để thêm tiêu đề, danh sách, liên kết hoặc khối mã. Nút Xem trước hiển thị kết quả bên dưới. Dùng khối mã có tên ngôn ngữ để tô màu cú pháp. HTML thô và ảnh nhúng trong Markdown bị bỏ qua. Đặt ảnh bìa qua thư viện.
- Mỗi bài có một danh mục và tối đa mười thẻ phân tách bằng dấu phẩy. Trang Bài viết và Dự án có bộ lọc riêng. Tìm kiếm theo chuỗi con, có phân biệt dấu tiếng Việt. Bộ lọc chỉ dùng các bài đã công khai.
- Sau khi ngừng nhập khoảng 0,9 giây, bản làm việc được lưu riêng trên máy chủ. Chờ hiện Đã tự lưu bản nháp trước khi rời trang. Mỗi bài có một bản tự lưu và toàn hệ thống dùng chung một bản tự lưu cho mục Tạo nội dung. Tránh sửa cùng một bài ở nhiều thẻ trình duyệt. Khi quay lại, bấm Mở bản tự lưu để tiếp tục.
- Lưu nội dung mới áp dụng các chỉnh sửa. Nếu một phiên khác đã lưu bài trước, trang sẽ báo xung đột. Lịch sử giữ tối đa 20 phiên bản trước của từng bài. Khi chọn bản cũ, trình soạn thảo nạp nội dung ở trạng thái nháp và xóa giờ đăng trong biểu mẫu. Kiểm tra lại tùy chọn công khai trước khi lưu. Xóa bài cũng xóa lịch sử và bản tự lưu của bài đó.
- Đánh dấu Công khai và để trống giờ để đăng ngay. Muốn hẹn giờ, nhập ngày giờ Việt Nam (UTC+7) và đánh dấu Công khai. Khách thấy bài từ yêu cầu đầu tiên sau mốc này theo đồng hồ PostgreSQL. Đặt lịch tương lai cho bài đã công khai sẽ ẩn bài đến thời điểm đã chọn. Bỏ đánh dấu và lưu để hủy lịch, chuyển thành nháp. Nếu dùng CDN, tránh cache trang quá mốc hẹn giờ.

## Dự án GitHub

Chọn Đồng bộ GitHub, nhập owner/repo hoặc đường dẫn HTTPS tới repo công khai. Máy chủ cần truy cập được api.github.com. Lần đầu sẽ tạo dự án nháp. Xem lại nội dung trước khi công khai. Bấm Làm mới GitHub để cập nhật thông tin kho, số sao, fork và ngôn ngữ theo yêu cầu. Hệ thống nhận dạng theo ID số của GitHub và giữ nội dung đã biên tập. Các dự án tạo thủ công trước đó không tự liên kết theo URL. Chưa hỗ trợ repo riêng tư hoặc đồng bộ định kỳ. Khi gặp giới hạn API, thử lại sau.

## Kiểm tra

Xem quy trình trong README và .github/workflows/ci.yml. Các bài kiểm thử API GitHub dùng phản hồi giả lập, kiểm thử ghi dự án dùng PostgreSQL thử riêng. Dashboard hiển thị số nội dung đang công khai, bản nháp, bài hẹn đăng, tin nhắn và tệp tại thời điểm tải trang.
