# Lộ trình

| Bản | Phạm vi |
| --- | --- |
| 1.0 | Trang cá nhân tiếng Việt, kinh nghiệm, liên hệ, quản trị một chủ sở hữu, dự án và bài viết dạng văn bản, kho tệp nhỏ, chia sẻ có hạn, SEO, Docker và CI |
| [1.1](UPGRADE-1.1.md) | Nhập dữ liệu cũ có dry run, thư viện ảnh, CV nhiều phiên bản, email thông báo và xác thực hai bước |
| [1.2](UPGRADE-1.2.md) | Trình soạn thảo Markdown, thẻ, tìm kiếm, lịch đăng, GitHub sync |
| [1.3](UPGRADE-1.3.md) | Portfolio chuyên nghiệp, kỹ năng, kinh nghiệm, chứng chỉ, case study, ảnh và tài liệu |
| 1.4 | Kho S3 riêng tư, tải tiếp, quét tệp, mật khẩu và hạn mức tải |
| 1.5 | Thống kê, công cụ IT, staging, kiểm tra phục hồi và chuyển domain |

## Tham chiếu nghiệp vụ

[Profile_website develop tại 5108d2b](https://github.com/peppa2k3/Profile_website/tree/5108d2bcc54e57958649e33a8bbb6b9967e272e2) là nguồn tham khảo cho Home, ProjectDetail, Experience, Contact, CVManager và AdminDashboard. Giữ hệ thống cũ chạy độc lập.

Khi chuyển dữ liệu, sao lưu MongoDB và thư mục uploads cùng thời điểm. Ánh xạ User sang profile, Experience sang phần kinh nghiệm, Project sang bài loại projects, Message sang hộp thư. Kiểm tra tệp theo filename trên đĩa vì đường dẫn CV cũ không đồng nhất. Chỉ công khai CV được duyệt. Không nhập mật khẩu hay phiên cũ. So sánh số bản ghi, kiểm tra URL cũ, lập chuyển hướng từ ID sang slug trước khi chuyển DNS. Nếu cần quay lại, trỏ proxy về bản cũ và giữ các thay đổi phát sinh ở hệ mới để đối soát.
