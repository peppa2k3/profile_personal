INSERT INTO entries(section,slug,title,summary,body,url,tag,published) VALUES
('projects','usb-helpdesk-ai','Trợ lý kỹ thuật','Đọc log và hỗ trợ chẩn đoán lỗi máy tính từ USB.','Công cụ dành cho kỹ thuật viên khi cần kiểm tra nhiều máy. Mục tiêu là tổng hợp tín hiệu từ log để rút ngắn thời gian khoanh vùng sự cố, kể cả khi máy không có mạng.','','AI',true),
('projects','workflow','Tự động hóa web','Tự động hóa các thao tác lặp lại trên trình duyệt.','Một trong những bài toán của dự án là đợi giao diện cập nhật sau thao tác nhấp chuột trước khi chuyển sang bước tiếp theo.','','Automation',true),
('projects','esp-mqtt','Điều khiển IoT','Điều khiển thiết bị qua Wi-Fi từ giao diện web.','Thiết bị ESP gửi trạng thái kết nối qua MQTT. Giao diện web cho phép theo dõi trạng thái và gửi lệnh qua máy chủ.','','IoT',true),
('blog','doc-log','Đọc log máy tính nên bắt đầu từ đâu?','Ba ghi chú để khoanh vùng một sự cố khi có quá nhiều log.','Ghi lại thời điểm người dùng gặp lỗi và thao tác ngay trước đó.

Lọc log theo khoảng thời gian này, sau đó so sánh với một lần máy chạy bình thường. Một cảnh báo xuất hiện ở cả hai lần chưa chắc là nguyên nhân.

Khi chia sẻ log, hãy bỏ tên người dùng, khóa truy cập và dữ liệu nội bộ.','','Helpdesk',true)
ON CONFLICT DO NOTHING;
