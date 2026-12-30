# Personal Platform · v1.3.0

Website cá nhân có trang quản trị tiếng Việt. Một ứng dụng Next.js App Router dùng TypeScript, PostgreSQL, Drizzle ORM và Better Auth. Giao diện responsive, font cục bộ và hình minh họa SVG. Xem [lộ trình và cách chuyển dữ liệu](docs/ROADMAP.md).

Xem [hướng dẫn nâng cấp portfolio 1.3](docs/UPGRADE-1.3.md) cho kỹ năng, chứng chỉ, case study, gallery và tài liệu.

Xem [hướng dẫn nâng cấp 1.2](docs/UPGRADE-1.2.md) để dùng Markdown, tự lưu, khôi phục phiên bản, hẹn giờ đăng, tìm kiếm và đồng bộ GitHub.

Xem [hướng dẫn nâng cấp 1.1](docs/UPGRADE-1.1.md) để thiết lập xác thực hai bước, email, avatar, ảnh bìa, khôi phục CV và nhập dữ liệu cũ.

## Chạy với Docker Compose

Yêu cầu Docker Compose v2. Thực hiện ở thư mục gốc trên máy có Bash.

```bash
cp .env.example .env
openssl rand -hex 32
openssl rand -hex 32
```

Trong .env, dùng hai kết quả riêng cho BETTER_AUTH_SECRET và POSTGRES_PASSWORD. Điền OWNER_EMAIL của bạn, đặt SITE_URL bằng origin chính xác, ví dụ http://localhost:3000, không có dấu / cuối. Compose tự tạo DATABASE_URL nội bộ từ mật khẩu hex. Không đưa .env vào Git.

```bash
docker compose up -d --build
docker compose ps -a
read -rs -p 'Mật khẩu chủ sở hữu (14–128 ký tự) ' OWNER_PASSWORD
export OWNER_PASSWORD
docker compose run --rm -e OWNER_PASSWORD migrate npm run owner
unset OWNER_PASSWORD
```

Lệnh tạo tài khoản chỉ chạy khi chưa có người dùng. Đổi OWNER_EMAIL trong môi trường không đổi email trong database. Không có đăng ký từ web hay mật khẩu mặc định. Để nạp 3 dự án minh họa và 1 bài viết công khai trên máy thử, chạy `docker compose run --rm migrate npm run db:migrate -- --demo`. Không chạy demo trên dữ liệu thật.

Mở [trang chủ](http://localhost:3000) và [quản trị](http://localhost:3000/admin). Chỉnh tên, vai trò, giới thiệu, liên kết GitHub và kinh nghiệm trong Hồ sơ. Tại Nội dung, nhập slug dạng du-an-moi và đánh dấu Công khai khi muốn đăng. Thay đổi hiển thị khi tải lại trang. Liên hệ lưu trong Hộp thư, có thể bật thông báo SMTP.

## Chạy Node.js 24 với PostgreSQL riêng

Tạo database trống, cấu hình DATABASE_URL trong .env với quyền tạo bảng, OWNER_EMAIL, SITE_URL và BETTER_AUTH_SECRET như trên. Lệnh CLI đọc .env tại thư mục gốc.

```bash
npm ci
npm run db:migrate
read -rs -p 'Mật khẩu chủ sở hữu ' OWNER_PASSWORD
export OWNER_PASSWORD
npm run owner
unset OWNER_PASSWORD
npm run dev
```

Bản tối ưu chạy bằng `npm run build && npm start`. Máy chạy Node mặc định lắng nghe 127.0.0.1, có thể đổi bằng BIND_HOST. Container dùng cổng 3000 và chỉ ánh xạ ra loopback máy chủ.

## Kiểm thử

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Các lệnh `npm run test:integration` và `npm run e2e` cần database thử riêng đã migrate và E2E_DISPOSABLE=true. Dùng các biến môi trường như trong [CI](.github/workflows/ci.yml), tạo chủ sở hữu thử, giữ OWNER_PASSWORD trong môi trường thử. Đặt SITE_URL=http://127.0.0.1:3000, dừng server đang chiếm cổng rồi chạy `npx playwright install chromium` và `E2E_DISPOSABLE=true npm run e2e`. Kiểm thử ghi và xóa dữ liệu. CI chạy trên push develop/main và pull request, không tự deploy.

## Vận hành và giới hạn

- Server Components đọc PostgreSQL. Server Actions kiểm tra chủ sở hữu trước khi ghi dữ liệu quản trị. Better Auth chỉ được gọi phía máy chủ. Trang công khai và sitemap lọc bản nháp. Bài viết dùng văn bản thuần hoặc Markdown, bỏ qua HTML thô.
- Tệp tải lên mặc định riêng tư, tối đa 10 MiB mỗi tệp, lưu trong PostgreSQL. Link 24 giờ hiển thị một lần, tạo lại sẽ thay link cũ. Người nhận link có thể chuyển tiếp. Thu hồi link không ẩn tệp đã công khai. Chọn Chuyển về riêng tư để ẩn và thu hồi. Khi thay CV, CV cũ chuyển về riêng tư.
- Chỉ tải tệp đã kiểm tra lên. Bộ lọc đuôi tệp và kiểm tra đầu PDF không thay thế quét mã độc. Tránh ghi URL /s/ vào access log. Hạn mức toàn site mỗi phút là 10 lần đăng nhập, 8 thao tác xác thực hai bước và 5 liên hệ, nên thêm giới hạn theo IP tại proxy trước khi mở ra Internet. Dữ liệu quản trị được tải theo từng mục, phù hợp kho nhỏ.
- Dùng HTTPS cho production. Với Traefik dạng container, kết nối riêng service web vào mạng proxy hiện có và trỏ router tới port 3000, giữ Host và X-Forwarded-Proto. Không công khai PostgreSQL. Kiểm tra /health trả HTTP 200 và kiểm tra thao tác đăng nhập, lưu nháp sau mỗi lần nâng cấp.
- Sao lưu cả DB trước khi nâng cấp, bao gồm tệp và dữ liệu đăng nhập. Ví dụ chạy `docker compose exec -T db pg_dump -U platform -Fc platform > ../platform.dump`. Bảo vệ bản sao ngoài repo. Kiểm tra khôi phục bằng pg_restore trên database riêng. Khi rollback sử dụng image trước và bản sao DB tương ứng sau khi dừng ghi, đối soát dữ liệu mới. Không xóa volume bằng down -v.
