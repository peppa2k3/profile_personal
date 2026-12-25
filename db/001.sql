CREATE TABLE profile (
 id integer PRIMARY KEY CHECK (id=1),
 name text NOT NULL, role text NOT NULL, bio text NOT NULL,
 github text NOT NULL, experience text NOT NULL DEFAULT ''
);
INSERT INTO profile(id,name,role,bio,github) VALUES
(1,'Nguyễn Văn A','IT Helpdesk & Developer','Mình làm IT Helpdesk và phát triển các công cụ tự động hóa. Đây là nơi mình chia sẻ dự án, ghi chép kỹ thuật và tài liệu mình dùng hằng ngày.','https://github.com');

CREATE TABLE entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 section text NOT NULL CHECK(section IN ('blog','projects')),
 slug text NOT NULL, title text NOT NULL, summary text NOT NULL,
 body text NOT NULL, url text NOT NULL DEFAULT '', tag text NOT NULL,
 published boolean NOT NULL DEFAULT false, updated timestamptz NOT NULL DEFAULT now(),
 UNIQUE(section,slug)
);
CREATE INDEX entries_listing ON entries(section,published,updated DESC);
CREATE TABLE assets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL,
 bytes bytea NOT NULL CHECK(octet_length(bytes) BETWEEN 1 AND 10485760),
 size integer NOT NULL CHECK(size = octet_length(bytes)),
 listed boolean NOT NULL DEFAULT false, cv boolean NOT NULL DEFAULT false,
 digest text UNIQUE, expires timestamptz, created timestamptz NOT NULL DEFAULT now(),
 CHECK(NOT cv OR listed)
);
CREATE UNIQUE INDEX only_one_cv ON assets(cv) WHERE cv;
CREATE TABLE messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL,email text NOT NULL,
 body text NOT NULL, created timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE quotas (key text PRIMARY KEY, hits integer NOT NULL, until_at timestamptz NOT NULL);
