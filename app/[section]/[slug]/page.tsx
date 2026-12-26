import ArticleBody from "@/components/markdown";
import { getEntry } from "@/lib/db";
import { notFound } from "next/navigation";
import Image from "next/image";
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
      images: item.cover ? ["/media/" + item.cover] : undefined,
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
        {(item.publishAt ?? item.updated).toLocaleDateString("vi-VN", {
          timeZone: "Asia/Ho_Chi_Minh",
        })}
      </small>
      {item.cover && (
        <Image
          priority
          unoptimized
          className="story-image"
          width={790}
          height={440}
          src={"/media/" + item.cover}
          alt=""
        />
      )}
      <h3>{item.summary}</h3>
      <ArticleBody body={item.body} markdown={item.markdown} />
      <div className="row chips">
        {item.tags.map((tag) => (
          <Link
            key={tag}
            href={"/" + section + "?tag=" + encodeURIComponent(tag)}
          >
            #{tag}
          </Link>
        ))}
      </div>
      {item.github && section === "projects" && (
        <aside className="panel">
          <a href={"https://github.com/" + item.github.fullName}>
            {item.github.fullName} ↗
          </a>
          <p>
            {item.github.language} · ★ {item.github.stars} · {item.github.forks}{" "}
            fork
          </p>
        </aside>
      )}
      {item.url && (
        <a href={item.url} className="btn">
          Mở liên kết ↗
        </a>
      )}
    </article>
  );
}
