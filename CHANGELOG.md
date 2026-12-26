# 1.0.0 · 2026-12-25

- Hồ sơ, kinh nghiệm, dự án, bài viết văn bản, kho tệp và liên hệ bằng tiếng Việt.
- Quản trị một chủ sở hữu, bản nháp, hộp thư, CV PDF và link tải có thời hạn.
- Migration PostgreSQL, Docker Compose, health check, kiểm thử và workflow CI.

# Staging integration (unreleased)

- Reusable infra-deploy CI/CD with independently built application and migrations, pinned PostgreSQL, isolated staging enrollment and health checks.
- Actual disposable Docker drill exercises migration, owner creation, two image releases and rollback with persistent database.
- Automatic staging remains disabled until operator enrollment and GitHub configuration. No changes to production or import from old website.
