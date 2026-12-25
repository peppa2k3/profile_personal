import Cards from "@/components/cards";
import { list } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
type Props = {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ page?: string }>;
};
const title = (s: string) =>
  s === "blog" ? "Bài viết" : s === "projects" ? "Dự án" : notFound();
export async function generateMetadata({ params }: Props) {
  return { title: title((await params).section) };
}
export default async function Index({ params, searchParams }: Props) {
  const { section } = await params;
  const heading = title(section);
  const page = Number((await searchParams).page ?? 1);
  if (!Number.isInteger(page) || page < 1 || page > 100000) notFound();
  const rows = await list(section, 13, (page - 1) * 12);
  if (!rows.length && page > 1) notFound();
  return (
    <section>
      <h1>{heading}</h1>
      <Cards rows={rows.slice(0, 12)} />
      <div className="row">
        {page > 1 && (
          <Link href={"/" + section + "?page=" + (page - 1)}>
            ← Trang trước
          </Link>
        )}
        {rows.length > 12 && (
          <Link href={"/" + section + "?page=" + (page + 1)}>Trang sau →</Link>
        )}
      </div>
    </section>
  );
}
