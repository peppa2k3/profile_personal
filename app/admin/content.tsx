import { db, pool, entries } from "@/lib/db";
import { requireOwner } from "@/lib/owner";
import { desc } from "drizzle-orm";
import type { Photo } from "@/lib/media";
import { localTime, type Draft } from "@/lib/content";
import Editor from "@/components/editor";
import { Remove, Submit } from "@/components/controls";
import { syncRepo } from "./editor-actions";

const empty: Draft = {
  section: "projects",
  cover: "",
  title: "",
  slug: "",
  tag: "",
  tags: "",
  summary: "",
  body: "",
  format: "markdown",
  url: "",
  publishAt: "",
};

export async function Content({ images }: { images: Photo[] }) {
  await requireOwner();
  const [rows, history, copies] = await Promise.all([
    db.select().from(entries).orderBy(desc(entries.updated)),
    pool.query<{ entry_id: string; revision: number; saved: Date }>(
      "SELECT entry_id,revision,saved FROM entry_history ORDER BY revision DESC",
    ),
    pool.query<{ slot: string; payload: Draft }>(
      "SELECT slot,payload FROM working_copies",
    ),
  ]);
  const drafts = new Map(copies.rows.map((row) => [row.slot, row.payload]));
  return (
    <>
      <details className="panel" key={"new-" + rows.length}>
        <summary>+ Tạo nội dung</summary>
        <Editor
          id=""
          revision={0}
          initial={empty}
          images={images}
          history={[]}
          copy={drafts.get("new")}
        />
      </details>
      <details className="panel">
        <summary>Đồng bộ GitHub</summary>
        <form action={syncRepo}>
          <p>
            Nhập repo công khai để tạo dự án nháp. Đồng bộ lại chỉ cập nhật số
            sao, fork và ngôn ngữ.
          </p>
          <label>
            Chủ sở hữu / tên repo
            <input
              name="repo"
              required
              maxLength={200}
              placeholder="owner/repo"
            />
          </label>
          <Submit>Nhập dự án</Submit>
        </form>
      </details>
      {rows.map((item) => {
        const live =
          item.published || (item.publishAt && item.publishAt <= new Date());
        const initial: Draft = {
          ...empty,
          section: item.section === "blog" ? "blog" : "projects",
          title: item.title,
          slug: item.slug,
          tag: item.tag,
          summary: item.summary,
          body: item.body,
          url: item.url,
          format: item.markdown ? "markdown" : "plain",
          tags: item.tags.join(", "),
          cover: item.cover ?? "",
          publishAt: localTime(item.publishAt),
          published: item.published || item.publishAt ? "on" : undefined,
        };
        return (
          <details key={item.id + ":" + item.revision} className="panel">
            <summary>
              {item.title} ·{" "}
              {live
                ? "Công khai"
                : item.publishAt
                  ? "Hẹn đăng " + localTime(item.publishAt).replace("T", " ")
                  : "Nháp"}
            </summary>
            <Editor
              id={item.id}
              revision={item.revision}
              initial={initial}
              images={images}
              copy={drafts.get(item.id)}
              history={history.rows
                .filter((r) => r.entry_id === item.id)
                .map((r) => ({
                  revision: r.revision,
                  label: r.saved.toLocaleString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                  }),
                }))}
            />
            {item.github && (
              <form action={syncRepo}>
                <input name="repo" type="hidden" value={item.github.fullName} />
                <p>
                  {item.github.fullName} · ★ {item.github.stars} ·{" "}
                  {item.github.forks} fork
                </p>
                <Submit>Làm mới GitHub</Submit>
              </form>
            )}
            <Remove tab="entries" id={item.id} />
          </details>
        );
      })}
    </>
  );
}
export async function Dashboard() {
  await requireOwner();
  const counts = await pool.query(`SELECT
 count(*) FILTER(WHERE entry_visible(published,publish_at)) AS live,
 count(*) FILTER(WHERE NOT published AND publish_at IS NULL) AS drafts,
 count(*) FILTER(WHERE publish_at>now()) AS scheduled,
 (SELECT count(*) FROM messages) AS inbox,
 (SELECT count(*) FROM assets) AS files
 FROM entries`);
  const labels = {
    live: "Công khai",
    drafts: "Bản nháp",
    scheduled: "Hẹn đăng",
    inbox: "Tin nhắn",
    files: "Tệp",
  };
  return (
    <div className="metrics">
      {Object.entries(labels).map(([key, label]) => (
        <div key={key}>
          <strong>{counts.rows[0][key]}</strong>
          {label}
        </div>
      ))}
    </div>
  );
}
