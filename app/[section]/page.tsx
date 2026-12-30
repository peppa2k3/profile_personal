import Cards from "@/components/cards";
import { list, pool } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const heading = (s: string) =>
  s === "blog" ? "Bài viết" : s === "projects" ? "Dự án" : notFound();
export async function generateMetadata({ params }: Props) {
  return { title: heading((await params).section) };
}
export default async function Index({ params, searchParams }: Props) {
  const { section } = await params;
  const title = heading(section);
  const query = await searchParams;
  function value(key: string, max = 32) {
    const raw = query[key];
    return typeof raw === "string" ? raw.trim().slice(0, max) : "";
  }
  const page = Number(value("page", 12) || 1);
  if (!Number.isInteger(page) || page < 1 || page > 100000) notFound();
  const filters = {
    q: value("q", 100),
    tag: value("tag"),
    category: value("category"),
  };
  const [rows, facets] = await Promise.all([
    list(section, 13, (page - 1) * 12, filters),
    pool.query<{ category: string; tags: string[] }>(
      "SELECT tag AS category,tags FROM entries WHERE section=$1 AND entry_visible(published,publish_at)",
      [section],
    ),
  ]);
  if (!rows.length && page > 1) notFound();
  const choices = (field: "category" | "tags") =>
    [...new Set(facets.rows.flatMap((r) => r[field]))].sort((a, b) =>
      a.localeCompare(b, "vi"),
    );
  const link = (n: number) =>
    "/" + section + "?" + new URLSearchParams({ ...filters, page: String(n) });
  return (
    <section>
      <div className="page-intro"><span className="kicker">{section==="projects"?"02 / PROJECTS":"06 / ARTICLES"}</span><h1>{title}</h1><p>{section==="projects"?"Khám phá các dự án, công cụ, hệ thống và công nghệ thực tế.":"Ghi chép, chia sẻ kiến thức và quá trình học hỏi."}</p></div>
      <form className="filters" key={JSON.stringify(filters)}>
        <label>
          Tìm kiếm
          <input
            name="q"
            type="search"
            placeholder="Tiêu đề, nội dung…"
            defaultValue={filters.q}
            maxLength={100}
          />
        </label>
        <label>
          Danh mục
          <select name="category" defaultValue={filters.category}>
            <option value="">Tất cả</option>
            {choices("category").map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Thẻ
          <select name="tag" defaultValue={filters.tag}>
            <option value="">Tất cả</option>
            {choices("tags").map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <button>Tìm</button>
        <Link href={"/" + section}>Xóa lọc</Link>
      </form>
      {rows.length ? (
        <Cards rows={rows.slice(0, 12)} />
      ) : (
        <p>Không có nội dung phù hợp.</p>
      )}
      <div className="row">
        {page > 1 && <Link href={link(page - 1)}>← Trang trước</Link>}
        {rows.length > 12 && <Link href={link(page + 1)}>Trang sau →</Link>}
      </div>
    </section>
  );
}
