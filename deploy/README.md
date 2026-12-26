# Staging trên VPS của Hải (operator-only)

App `personal-profile/staging`; project `infra-personal-profile-staging`; SSH user `infra-ci-profile`. Không dùng user/key của pilot hoặc stack profile cũ. Không nhập dữ liệu thật, không sửa MongoDB/Traefik daemon/DNS hiện có.

## 1. Chuẩn bị

- Review và checkout commit đã pass CI ở repo này; infra-deploy phải đang checkout đúng `a8e19bb47a7208950d1e11dfab6aeb8e3b6fd4c7` trong thư mục thuộc admin. VPS đã chạy pilot thành công. Docker Engine 28+, tối thiểu 4 GiB đĩa trống.
- Tạo **key SSH Ed25519 mới** trên máy quản trị (không passphrase cho CI, private key lưu GitHub Environment secret, không gửi chat). Copy **public key** lên VPS, ví dụ `/home/deploy/profile-staging-ci.pub`.
- Chọn email tài khoản chủ sở hữu. Secret DB và auth sẽ được sinh tự động và lưu trong root-only runtime.env.
- Localhost mặc định: 127.0.0.1:19082. Với HTTPS, DNS A/AAAA phải trỏ đúng VPS, domain chưa được dùng, biết network/HTTPS entrypoint/resolver Traefik thực tế. Không gửi dữ liệu thật lên staging.

## 2. Enrollment

Từ checkout của admin, dry-run trước. Ví dụ localhost:

```bash
sudo /usr/bin/python3 -I deploy/enroll_staging.py \
  --infra-dir /home/haidangadmin/infra-deploy \
  --public-key /home/deploy/profile-staging-ci.pub \
  --owner-email 'owner@example.com'
```

HTTPS thêm `--domain profile-stage.example.com --network traefik --entrypoint websecure --resolver letsencrypt` (phải thay bằng cấu hình thực). Dry run PASS mới chạy lại lệnh y hệt với `--apply`. Script sẽ không ghi đè enrollment khác, không sửa SSH daemon, không đổi controller dùng chung, không tự khởi động container. Có thể retry **cùng cấu hình**; thay domain/secret sau enrollment cần operator duyệt và không chạy lại bootstrap khác cấu hình.

Kiểm tra `id infra-ci-profile` và `sudo -l -U infra-ci-profile`. Chỉ cho phép `/usr/local/sbin/infra-deploy-host personal-profile staging`, không nhóm docker.

## 3. GitHub, GHCR

Repo ứng dụng Settings → Environments → staging: tạo `DEPLOY_SSH_HOST`, `DEPLOY_SSH_USER=infra-ci-profile`, `DEPLOY_SSH_KEY` riêng, `DEPLOY_SSH_KNOWN_HOSTS` (dòng đúng hostname/port từ VPS), `DEPLOY_SSH_PORT` nếu khác 22. Không dùng key pilot.

Hai image `ghcr.io/peppa2k3/profile_personal/web` và `.../migrate` do workflow publish theo SHA sau CI. GHCR visibility mặc định có thể private; operator cần mở package public (chỉ nếu chủ repo đồng ý, source repo public) hoặc đăng nhập root Docker config bằng credential **pull-only** như infra-deploy docs. Không commit hoặc gửi token.

Chỉ khi các bước hoàn tất, tạo repository Actions variable `PROFILE_STAGING_ENABLED=true`. Workflow push branch `deploy/profile-staging`/develop sẽ test, publish hai digest và gửi đúng target qua SSH. Trước khi bật variable, deploy được skip. Nếu cần chạy lại lần đầu sau setup, rerun workflow trước (khi chưa có current release); sau release thành công tránh rebuild/rerun một SHA có digest khác, tạo commit mới hoặc dùng status/rollback. Manual dispatch chỉ hoạt động khi workflow có trên default branch; không merge main để chỉ bật nút. Không có production workflow.

## 4. Sau deployment

```bash
curl -fsS http://127.0.0.1:19082/health
docker ps --filter label=com.docker.compose.project=infra-personal-profile-staging
```

Nếu HTTPS, kiểm tra cả `https://<staging-domain>/health`. PostgreSQL và migration service chỉ ở mạng app riêng; only web joins existing proxy if configured. Website chưa có owner mặc định. Tạo tài khoản một lần bằng admin (mật khẩu riêng, 14–128 ký tự, không gửi chat):

```bash
read -rs -p 'Mật khẩu chủ sở hữu staging: ' OWNER_PASSWORD; echo
export OWNER_PASSWORD
sudo --preserve-env=OWNER_PASSWORD docker compose \
  --project-name infra-personal-profile-staging \
  --project-directory /etc/infra-deploy/apps/personal-profile/staging \
  -f /etc/infra-deploy/apps/personal-profile/staging/compose.yml \
  --env-file /etc/infra-deploy/apps/personal-profile/staging/runtime.env \
  --env-file /var/lib/infra-deploy/personal-profile/staging/release.env \
  run --rm --no-deps -e OWNER_PASSWORD migrate npm run owner
unset OWNER_PASSWORD
```

Kiểm tra login, nội dung thử, quyền riêng tư và HTTPS/noindex. Nếu localhost, dùng SSH tunnel từ máy quản trị, ví dụ `ssh -L 19082:127.0.0.1:19082 haidangadmin@<VPS>`, rồi truy cập `http://127.0.0.1:19082`.

## 5. Database/rollback

Named volume riêng; migration image chạy trước web, advisory lock và SQL migration idempotent; deploy không chạm DB cũ. Chỉ migration additive, phải review tương thích ngược và backup PostgreSQL trước mỗi nâng cấp có schema change. Rollback của infra-deploy khôi phục **image**, không rollback schema/dữ liệu. Không dùng down -v hay prune tự động. Kiểm thử backup/restore trên staging riêng trước khi đưa dữ liệu thật lên.

Workflow `staging-ops.yml` hỗ trợ status/rollback sau khi được đưa vào default branch; admin vẫn có thể gọi host controller bằng request JSON cố định từ VPS. Ví dụ status:

```bash
printf '%s' '{"version":1,"app":"personal-profile","environment":"staging","operation":"status"}' | sudo /usr/local/sbin/infra-deploy-host personal-profile staging
```
