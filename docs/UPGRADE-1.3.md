# Portfolio v1.3

- Migration `004.sql` bổ sung các mục kỹ năng, kinh nghiệm, chứng chỉ, metadata case study,
  gallery và tài liệu dự án; không xóa hay đổi quyền tệp hiện có. Các mục mới mặc định nháp.
- Quản trị: Hồ sơ, Nội dung, Kỹ năng & chứng chỉ, Showcase dự án, Tệp & CV, thư viện ảnh.
  Công khai ảnh bằng cách liên kết từ mục/dự án công khai; tài liệu phải bật công khai riêng.
- Project detail có vai trò, trạng thái, bài toán, giải pháp, kết quả và demo/source.
- Dữ liệu Hải Đặng chỉ nhập khi chủ sở hữu yêu cầu, không tự seed khi migrate. Thông tin dự án
  dựa trên repo công khai; minh họa là đồ họa nguyên bản, không phải screenshot. Không tạo chứng
  chỉ/CV hoặc kinh nghiệm không có bằng chứng.
  
Sao lưu PostgreSQL và xác minh người dùng hiện tại trước khi nâng cấp; dừng ghi trong cửa sổ bảo trì.
Chạy migrate với image tools tương ứng rồi thay web image. Để nạp bộ nội dung công khai đã duyệt:
  
```bash
npm run portfolio:setup -- --name 'Hải Đặng'
npm run portfolio:setup -- --name 'Hải Đặng' --apply
```

Lệnh giữ ID/slug của 3 dự án hiện tại, giữ ảnh bìa đã có, không chạm tài khoản, CV, chứng chỉ hoặc
file riêng tư, không tạo trùng các mục do chính bộ nhập này tạo. Sao lưu trước khi sửa nội dung;
chỉ chạy lệnh apply một lần để tránh ghi đè chỉnh sửa sau đó. Bản demo SQL cũ chỉ dùng ở DB thử.
