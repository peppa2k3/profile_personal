import { getEntry } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
type Props = { params: Promise<{ section: string; slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { section, slug } = await params;
  const item = await getEntry(section, slug);
  if (!item) notFound();
  return {
    title: item.title,
    description: item.summary,
    alternates: { canonical: "/" + section + "/" + slug },
    openGraph: {
      title: item.title,
      description: item.summary,
      type: "article",
    },
  };
}
export default async function Detail({ params }: Props) {
  const { section, slug } = await params;
  const item = await getEntry(section, slug);
  if (!item) notFound();
  return (
    <article className="story">
      <Link href={"/" + section}>
        ← {section === "blog" ? "Bài viết" : "Dự án"}
      </Link>
      <h1>{item.title}</h1>
      <small>
        {item.tag} ·{" "}
        {item.updated.toLocaleDateString("vi-VN", {
          timeZone: "Asia/Ho_Chi_Minh",
        })}
      </small>
      <h3>{item.summary}</h3>
      <p className="prose">{item.body}</p>
      {item.url && (
        <a href={item.url} className="btn">
          Mở liên kết ↗
        </a>
      )}
    </article>
  );
}
