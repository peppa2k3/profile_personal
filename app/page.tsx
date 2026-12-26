import { ArrowRight, Download, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { db, getProfile, list, assets } from "@/lib/db";
import { eq } from "drizzle-orm";
import Cards from "@/components/cards";
export const metadata = { alternates: { canonical: "/" } };
export default async function Home() {
  const [p, projects, blog, [cv]] = await Promise.all([
    getProfile(),
    list("projects", 3),
    list("blog", 3),
    db.select({ id: assets.id }).from(assets).where(eq(assets.cv, true)),
  ]);
  return (
    <>
      <section className="hero">
        <div>
          <div className="eyebrow">
            <i /> Xin chào, mình là
          </div>
          <h1>
            {p.name}
            <b>.</b>
          </h1>
          <h2>{p.role}</h2>
          <p>{p.bio}</p>
          <div className="row">
            <Link className="btn" href="/projects">
              Xem dự án <ArrowRight size={19} />
            </Link>
            {cv ? (
              <a className="btn outline" href={"/download/" + cv.id}>
                <Download size={18} />
                Tải CV
              </a>
            ) : (
              p.github && (
                <a className="btn outline" href={p.github}>
                  GitHub <ArrowUpRight size={18} />
                </a>
              )
            )}
          </div>
        </div>
        {p.avatar ? (
          <Image
            priority
            unoptimized
            width={410}
            height={410}
            className="avatar"
            src={"/media/" + p.avatar}
            alt={p.name}
          />
        ) : (
          <Image
            priority
            width={520}
            height={410}
            className="art"
            src="/desk.svg"
            alt="Góc làm việc với máy tính cổ điển và cây xanh"
          />
        )}
      </section>
      {projects.length > 0 && (
        <section className="block">
          <div className="split">
            <h2>Dự án gần đây</h2>
            <Link href="/projects">
              Tất cả dự án <ArrowRight size={18} />
            </Link>
          </div>
          <Cards rows={projects} />
        </section>
      )}
      {p.experience && (
        <section className="block">
          <h2>Kinh nghiệm</h2>
          <p className="prose">{p.experience}</p>
        </section>
      )}
      {blog.length > 0 && (
        <section className="block">
          <div className="split">
            <h2>Bài viết mới</h2>
            <Link href="/blog">
              Tất cả bài viết <ArrowRight size={18} />
            </Link>
          </div>
          <Cards rows={blog} />
        </section>
      )}
    </>
  );
}
