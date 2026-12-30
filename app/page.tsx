import { ArrowRight, Download, ArrowUpRight, Terminal, GitBranch, Cpu, Braces, Sparkles, Award, FileText } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { db, getProfile, list, assets, files } from "@/lib/db";
import { eq } from "drizzle-orm";
import { portfolioCounts, publicItems } from "@/lib/portfolio";
import Cards from "@/components/cards";
import { Certificates, DownloadCards, SectionHeading, SkillGroups, Timeline } from "@/components/portfolio-view";
export const metadata = { alternates: { canonical: "/" } };
export default async function Home() {
  const [p, projects, blog, [cv], skills, certs, experience, resources, count] = await Promise.all([
    getProfile(),list("projects",6),list("blog",3),db.select({id:assets.id}).from(assets).where(eq(assets.cv,true)),
    publicItems("skill"),publicItems("certificate"),publicItems("experience"),files(),portfolioCounts(),
  ]);
  const totals=[{name:"Dự án",n:count.projects,href:"/projects"},{name:"Kỹ năng",n:count.skills,href:"/skills"},{name:"Chứng chỉ",n:count.certificates,href:"/certificates"},{name:"Tài liệu",n:count.files,href:"/files"}];
  return <>
    <section className="portfolio-hero">
      <div className="hero-copy"><div className="hero-eyebrow"><span className="live-dot"/> PORTFOLIO / IT &amp; TECHNOLOGY</div>
        <div className="hero-greeting">Xin chào, mình là</div><h1>{p.name}<span>.</span></h1><h2>{p.role}</h2><p>{p.bio}</p>
        <div className="row hero-actions"><Link className="btn primary" href="/projects">Khám phá dự án <ArrowRight size={20}/></Link>
          {cv?<a className="btn glass" href={"/download/"+cv.id}><Download size={19}/> Tải CV</a>:p.github&&<a className="btn glass" href={p.github}><GitBranch size={18}/> GitHub <ArrowUpRight size={15}/></a>}
        </div>
        <div className="hero-caption"><Terminal size={16}/> Xây dựng · Học hỏi · Chia sẻ</div>
      </div>
      <div className="hero-terminal">
        <div className="terminal-bar"><div className="terminal-dots"><span/><span/><span/></div><span>portfolio.workspace</span><Braces size={17}/></div>
        {p.avatar?<div className="hero-avatar-wrap"><Image priority unoptimized width={320} height={320} src={"/media/"+p.avatar} alt={p.name} className="hero-avatar"/></div>:<div className="terminal-visual">
          <div className="terminal-orbit ring-one"/><div className="terminal-orbit ring-two"/><div className="terminal-orbit ring-three"/>
          <div className="terminal-symbol"><Terminal size={56} strokeWidth={1.8}/></div><div className="terminal-node node-a"><Cpu size={23}/></div><div className="terminal-node node-b"><Braces size={21}/></div><div className="terminal-node node-c"><Sparkles size={20}/></div>
          <span className="terminal-code code-one">&lt;build /&gt;</span><span className="terminal-code code-two">const curiosity = true;</span>
        </div>}
        <div className="terminal-footer"><span><i/> PUBLIC WORKSPACE</span><span>{count.projects} dự án</span></div>
      </div>
      <div className="hero-metrics">{totals.map(x=><Link key={x.name} href={x.href}><strong>{String(x.n).padStart(2,"0")}</strong><span>{x.name} <ArrowUpRight size={13}/></span></Link>)}</div>
    </section>
    {projects.length>0&&<section className="block"><SectionHeading eyebrow="01 / SELECTED WORK" title="Dự án nổi bật" description="Các sản phẩm, công cụ và hệ thống mình đang phát triển." href="/projects" link="Tất cả dự án"/><Cards rows={projects}/></section>}
    <section className="block"><SectionHeading eyebrow="02 / TECH STACK" title="Kỹ năng &amp; chuyên môn" description="Công nghệ được tổ chức theo lĩnh vực và minh chứng thực tế." href="/skills"/><SkillGroups items={skills.slice(0,18)}/></section>
    {(experience.length>0||p.experience)&&<section className="block"><SectionHeading eyebrow="03 / EXPERIENCE" title="Hành trình &amp; kinh nghiệm" href="/about"/>{experience.length?<Timeline items={experience.slice(0,4)}/>:<p className="prose">{p.experience}</p>}</section>}
    <section className="block"><SectionHeading eyebrow="04 / CREDENTIALS" title="Chứng chỉ &amp; tài liệu" href="/certificates" link="Xem chứng chỉ"/>
      {certs.length>0?<Certificates items={certs.slice(0,3)}/>:<div className="resource-banner"><Award size={32}/><div><h3>Chứng chỉ &amp; minh chứng</h3><p>Không gian lưu các chứng chỉ, tài liệu và liên kết xác minh.</p></div><Link href="/certificates" className="text-link">Xem danh mục <ArrowRight size={17}/></Link></div>}
      {resources.length>0&&<><div className="section-subhead"><h3><FileText size={20}/> Tài liệu được chia sẻ</h3><Link className="text-link" href="/files">Kho tệp <ArrowRight size={17}/></Link></div><DownloadCards items={resources.slice(0,3)}/></>}
    </section>
    {blog.length>0&&<section className="block"><SectionHeading eyebrow="05 / NOTES" title="Ghi chép kỹ thuật" href="/blog" link="Tất cả bài viết"/><Cards rows={blog}/></section>}
    <section className="contact-band"><div><span className="kicker">LET&apos;S CONNECT</span><h2>Cùng trao đổi ý tưởng.</h2><p>Muốn tìm hiểu thêm về dự án hoặc hợp tác phát triển công nghệ?</p></div><Link className="btn primary" href="/contact">Gửi tin nhắn <ArrowRight size={19}/></Link></section>
  </>;
}
