import { Content, Dashboard } from "./content";
import { PortfolioAdmin, ShowcaseAdmin } from "./portfolio";
import { saveFileMetadata } from "./portfolio-actions";
import Security from "@/components/security";
import Gallery from "./photos";
import PhotoSelect from "@/components/photo-select";
import { photos } from "@/lib/media";
import { retryNotification, restoreCV } from "@/app/actions";
import { requireOwner } from "@/lib/owner";
import { db, getProfile, files, messages } from "@/lib/db";
import { desc } from "drizzle-orm";
import { saveProfile, upload, logout } from "@/app/actions";
import { Remove, FileActions, Submit, FileInput } from "@/components/controls";
import Link from "next/link";
const tabs = {
  profile: "Hồ sơ",
  entries: "Nội dung",
  portfolio: "Kỹ năng & chứng chỉ",
  showcase: "Showcase dự án",
  media: "Thư viện ảnh",
  files: "Tệp & CV",
  security: "Bảo mật",
  messages: "Hộp thư",
};
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; status?: string }>;
}) {
  const owner = await requireOwner();
  const { tab = "profile", status } = await searchParams;
  const uploads = tab === "files" ? await files(false) : [];
  const versions = uploads
    .filter((f) => f.activated)
    .sort((a, b) => Number(b.activated) - Number(a.activated));
  const p = await getProfile();
  const images = ["profile", "entries"].includes(tab) ? await photos() : [];
  return (
    <section className="admin">
      <div className="split">
        <h1>Quản trị</h1>
        <form action={logout}>
          <button>Đăng xuất</button>
        </form>
      </div>
      <Dashboard />
      <div className="row tabs">
        {Object.entries(tabs).map(([k, v]) => (
          <Link
            key={k}
            className={tab === k ? "btn" : "outline btn"}
            href={"/admin?tab=" + k}
          >
            {v}
          </Link>
        ))}
      </div>
      {status && (
        <p role="status">
          {status === "github"
            ? "Không đọc được repo. Kiểm tra tên repo công khai hoặc thử lại sau."
            : status === "synced"
              ? "Đã đồng bộ GitHub. Dự án mới được lưu ở chế độ nháp."
              : status === "conflict"
                ? "Nội dung đã thay đổi ở phiên khác. Tải lại trước khi sửa."
                : status === "saved"
                  ? "Đã cập nhật."
                  : status === "duplicate"
                    ? "Đường dẫn đã tồn tại."
                    : "Dữ liệu không hợp lệ. Kiểm tra định dạng và giới hạn."}
        </p>
      )}
      {tab === "security" && (
        <Security enabled={Boolean(owner.twoFactorEnabled)} />
      )}
      {tab === "media" && <Gallery />}
      {tab === "profile" && (
        <form action={saveProfile} className="panel">
          <label>
            Họ tên
            <input name="name" required maxLength={64} defaultValue={p.name} />
          </label>
          <label>
            Chuyên môn
            <input name="role" required maxLength={90} defaultValue={p.role} />
          </label>
          <label>
            Giới thiệu
            <textarea
              name="bio"
              required
              maxLength={800}
              defaultValue={p.bio}
            />
          </label>
          <label>
            Kinh nghiệm
            <textarea
              name="experience"
              maxLength={4000}
              defaultValue={p.experience}
            />
          </label>
          <label>
            GitHub (HTTPS)
            <input
              type="url"
              pattern="https://.*"
              name="github"
              defaultValue={p.github}
            />
          </label>
          <PhotoSelect name="avatar" current={p.avatar} photos={images} />
          <Submit>Lưu hồ sơ</Submit>
        </form>
      )}
      {tab === "entries" && <Content images={images} />}
      {tab === "portfolio" && <PortfolioAdmin />}
      {tab === "showcase" && <ShowcaseAdmin />}
      {tab === "files" && (
        <>
          <form className="panel" action={upload}>
            <label>
              Tải lên riêng tư · tối đa 10 MB · PDF, ZIP, TXT, PNG, JPG, WebP,
              DOCX, XLSX, PPTX
              <FileInput />
            </label>
            <Submit>Tải lên</Submit>
          </form>
          <p>Đặt CV mới sẽ ẩn CV trước đó và thu hồi link của CV cũ.</p>
          {versions.length > 0 && (
            <section className="panel">
              <h2>Phiên bản CV</h2>
              <p>
                Lần kích hoạt gần nhất của từng PDF. Khôi phục sẽ công khai bản
                đã chọn.
              </p>
              {versions.map((f) => (
                <div className="version" key={f.id}>
                  <div>
                    <strong>{f.name}</strong>
                    <br />
                    <small>
                      {f.activated?.toLocaleString("vi-VN", {
                        timeZone: "Asia/Ho_Chi_Minh",
                      })}
                    </small>
                  </div>
                  {f.cv ? (
                    <strong>Đang dùng</strong>
                  ) : (
                    <form action={restoreCV}>
                      <input type="hidden" name="id" value={f.id} />
                      <Submit>Khôi phục CV</Submit>
                    </form>
                  )}
                </div>
              ))}
            </section>
          )}
          {uploads.map((f) => (
            <article className="panel" key={f.id}>
              <a href={"/admin/download/" + f.id}>{f.name} ↓</a> ·{" "}
              {f.cv ? "CV" : f.listed ? "Công khai" : "Riêng tư"}
              {f.activated && (
                <p>
                  {f.cv ? "Kích hoạt" : "CV trước đây"} ·{" "}
                  {f.activated.toLocaleString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                  })}
                </p>
              )}
              <details><summary>Sửa thông tin tệp</summary><form action={saveFileMetadata}>
                <input type="hidden" name="id" value={f.id}/>
                <label>Tiêu đề<input name="title" maxLength={160} defaultValue={f.title}/></label>
                <label>Nhóm tài liệu<input name="category" maxLength={80} defaultValue={f.category}/></label>
                <label>Mô tả<textarea name="description" maxLength={1000} defaultValue={f.description}/></label>
                <Submit>Lưu thông tin</Submit>
              </form></details>
              <FileActions
                id={f.id}
                listed={f.listed}
                shared={!!f.expires && f.expires > new Date()}
                pdf={/\.pdf$/i.test(f.name)}
              />
              <Remove tab="files" id={f.id} />
            </article>
          ))}
        </>
      )}
      {tab === "messages" && <Inbox />}
    </section>
  );
}
async function Inbox() {
  const rows = await db.select().from(messages).orderBy(desc(messages.created));
  return (
    <>
      {!rows.length && <p>Chưa có tin nhắn.</p>}
      {rows.map((m) => (
        <article key={m.id} className="panel">
          <strong>{m.name}</strong> ·{" "}
          {m.created.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}
          <p className="prose">{m.body}</p>
          <a href={"mailto:" + m.email}>{m.email}</a>
          <p>
            Thông báo email ·{" "}
            {m.delivery === "sent"
              ? "Đã gửi"
              : m.delivery === "failed"
                ? "Gửi lỗi"
                : m.delivery === "pending"
                  ? "Đang gửi"
                  : "Chưa gửi"}
          </p>
          {process.env.SMTP_HOST && ["off", "failed"].includes(m.delivery) && (
            <form action={retryNotification}>
              <input type="hidden" name="id" value={m.id} />
              <Submit>Gửi thông báo</Submit>
            </form>
          )}
          <Remove tab="messages" id={m.id} />
        </article>
      ))}
    </>
  );
}
