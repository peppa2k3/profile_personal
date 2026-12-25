import { requireOwner } from "@/lib/owner";
import { db, entries, getProfile, files, messages } from "@/lib/db";
import { desc } from "drizzle-orm";
import { saveEntry, saveProfile, upload, logout } from "@/app/actions";
import { Remove, FileActions, Submit, FileInput } from "@/components/controls";
import Link from "next/link";
const tabs = {
  profile: "Hồ sơ",
  entries: "Nội dung",
  files: "Tệp & CV",
  messages: "Hộp thư",
};
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; status?: string }>;
}) {
  await requireOwner();
  const { tab = "profile", status } = await searchParams;
  const p = await getProfile();
  return (
    <section className="admin">
      <div className="split">
        <h1>Quản trị</h1>
        <form action={logout}>
          <button>Đăng xuất</button>
        </form>
      </div>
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
          {status === "saved"
            ? "Đã cập nhật."
            : status === "duplicate"
              ? "Đường dẫn đã tồn tại."
              : "Dữ liệu không hợp lệ. Kiểm tra định dạng và giới hạn."}
        </p>
      )}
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
          <Submit>Lưu hồ sơ</Submit>
        </form>
      )}
      {tab === "entries" && (
        <>
          <details className="panel">
            <summary>+ Tạo nội dung</summary>
            <Editor />
          </details>
          {(await db.select().from(entries).orderBy(desc(entries.updated))).map(
            (item) => (
              <details
                className="panel"
                key={item.id + item.updated.toISOString()}
              >
                <summary>
                  {item.title} · {item.published ? "Công khai" : "Nháp"}
                </summary>
                <Editor item={item} />
                <Remove tab="entries" id={item.id} />
              </details>
            ),
          )}
        </>
      )}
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
          {(await files(false)).map((f) => (
            <article className="panel" key={f.id}>
              <a href={"/admin/download/" + f.id}>{f.name} ↓</a> ·{" "}
              {f.cv ? "CV" : f.listed ? "Công khai" : "Riêng tư"}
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
          <Remove tab="messages" id={m.id} />
        </article>
      ))}
    </>
  );
}
function Editor({ item }: { item?: typeof entries.$inferSelect }) {
  return (
    <form action={saveEntry}>
      <input type="hidden" name="id" value={item?.id ?? ""} />
      <label>
        Loại
        <select name="section" defaultValue={item?.section}>
          <option value="projects">Dự án</option>
          <option value="blog">Bài viết</option>
        </select>
      </label>
      <label>
        Tiêu đề
        <input
          name="title"
          required
          maxLength={140}
          defaultValue={item?.title}
        />
      </label>
      <label>
        Đường dẫn
        <input
          name="slug"
          required
          maxLength={96}
          placeholder="du-an-moi"
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          defaultValue={item?.slug}
        />
      </label>
      <label>
        Chủ đề
        <input name="tag" required maxLength={32} defaultValue={item?.tag} />
      </label>
      <label>
        Tóm tắt
        <textarea
          name="summary"
          required
          maxLength={300}
          defaultValue={item?.summary}
        />
      </label>
      <label>
        Nội dung
        <textarea
          rows={10}
          name="body"
          required
          maxLength={50000}
          defaultValue={item?.body}
        />
      </label>
      <label>
        Liên kết (HTTPS)
        <input
          type="url"
          pattern="https://.*"
          name="url"
          defaultValue={item?.url}
        />
      </label>
      <label>
        <input
          type="checkbox"
          name="published"
          defaultChecked={item?.published}
        />{" "}
        Công khai
      </label>
      <Submit>Lưu nội dung</Submit>
    </form>
  );
}
