import ArticleBody from "@/components/markdown";
import { getEntry } from "@/lib/db";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { projectShowcase } from "@/lib/portfolio";
import { DownloadCards, ProjectStatus } from "@/components/portfolio-view";
import { GitBranch, ExternalLink, Images } from "lucide-react";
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
  const showcase=section==="projects"?await projectShowcase(item.id):null;
  return (
    <article className="story portfolio-story">
      <Link href={"/" + section}>
        ← {section === "blog" ? "Bài viết" : "Dự án"}
      </Link>
      <div className="story-heading"><span className="kicker">{section==="projects"?"PROJECT / CASE STUDY":"TECH NOTES"}</span><h1>{item.title}</h1></div>
      {showcase?.meta&&<div className="row project-badges"><ProjectStatus status={showcase.meta.status}/>{showcase.meta.role&&<span>{showcase.meta.role}</span>}</div>}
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
      <p className="story-summary">{item.summary}</p>
      {showcase?.meta&&<div className="row project-links">{showcase.meta.demo&&<a className="btn" href={showcase.meta.demo}><ExternalLink size={17}/> Live demo</a>}{showcase.meta.repo&&<a className="btn outline" href={showcase.meta.repo}><GitBranch size={17}/> Source code</a>}</div>}
      {showcase?.meta&&(showcase.meta.challenge||showcase.meta.solution||showcase.meta.outcome)&&<section className="case-study">{[["Bài toán",showcase.meta.challenge],["Giải pháp & kiến trúc",showcase.meta.solution],["Kết quả & bài học",showcase.meta.outcome]].filter(([,v])=>v).map(([t,v])=><div key={t}><span className="kicker">CASE STUDY</span><h2>{t}</h2><p className="prose">{v}</p></div>)}</section>}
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
      {showcase?.gallery.length? <section className="story-section"><h2><Images size={23}/> Hình ảnh dự án</h2><div className="gallery-grid">{showcase.gallery.map(i=><figure key={i.id}><Image src={"/media/"+i.id} alt={i.label} width={720} height={405} unoptimized/><figcaption>{i.label}</figcaption></figure>)}</div></section>:null}
      {showcase?.attachments.length?<section className="story-section"><h2>Tài liệu liên quan</h2><DownloadCards items={showcase.attachments}/></section>:null}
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
