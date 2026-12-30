import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Award, BriefcaseBusiness, CodeXml, Download, FileText, Layers3, ChevronRight } from "lucide-react";
import type { PortfolioItem, Attachment } from "@/lib/portfolio";
import { statusNames, type projectStatuses } from "@/lib/portfolio-validation";
export function SectionHeading({eyebrow,title,description,href,link}:{eyebrow:string;title:string;description?:string;href?:string;link?:string}) {
  return <div className="section-heading"><div><span className="kicker">{eyebrow}</span><h2>{title}</h2>{description&&<p>{description}</p>}</div>{href&&<Link className="text-link" href={href}>{link??"Xem tất cả"} <ChevronRight size={18}/></Link>}</div>;
}
export function ProjectStatus({status}:{status:string|null|undefined}) {
  if(!status||!(status in statusNames))return null;
  return <span className={"status-tag status-"+status}><span className="status-dot"/>{statusNames[status as typeof projectStatuses[number]]}</span>;
}
export function SkillGroups({items}:{items:PortfolioItem[]}){
  const groups:Record<string,PortfolioItem[]> = Object.create(null);
  for(const item of items)(groups[item.subtitle||"Chuyên môn"]??=[]).push(item);
  if(!items.length)return <div className="empty-state"><CodeXml size={26}/><h3>Danh mục kỹ năng đang được bổ sung</h3><p>Các kỹ năng sẽ xuất hiện khi được công khai từ trang quản trị.</p></div>;
  return <div className="skill-grid">{Object.entries(groups).map(([group,rows],i)=><article className="skill-group" key={group}>
    <div className="skill-group-top"><span className="icon-tile"><Layers3 size={23}/></span><small>{String(i+1).padStart(2,"0")}</small></div>
    <h3>{group}</h3><div className="tech-tags">{rows.map(item=><span key={item.id}>{item.title}</span>)}</div>
    {rows.some(x=>x.description||x.period||x.url)&&<ul className="skill-detail">{rows.filter(x=>x.description||x.period||x.url).map(x=><li key={x.id}><div><strong>{x.title}</strong>{x.period&&<small>{x.period}</small>}</div>{x.description&&<p>{x.description}</p>}{x.url&&<a href={x.url}>Xem minh chứng <ArrowUpRight size={15}/></a>}</li>)}</ul>}
  </article>)}</div>;
}
export function Certificates({items}:{items:PortfolioItem[]}){
  if(!items.length)return <div className="empty-state"><Award size={28}/><h3>Chứng chỉ &amp; minh chứng</h3><p>Chứng chỉ thực tế sẽ được cập nhật tại đây.</p></div>;
  return <div className="credential-grid">{items.map(c=><article className="credential-card" key={c.id}>
    {c.image?<Image src={"/media/"+c.image} width={460} height={260} unoptimized className="credential-image" alt={"Hình ảnh chứng chỉ "+c.title}/>:<div className="certificate-art"><Award size={44}/><span>CREDENTIAL</span></div>}
    <div><span className="kicker">{c.subtitle||"Chứng chỉ"}</span><h3>{c.title}</h3>{c.period&&<p className="credential-period">{c.period}</p>}{c.description&&<p>{c.description}</p>}
    <div className="row">{c.url&&<a className="text-link" href={c.url}>Minh chứng <ArrowUpRight size={16}/></a>}{c.attachment&&c.attachment_name&&<a className="text-link" href={"/download/"+c.attachment}>Tải tài liệu <Download size={16}/></a>}</div></div>
  </article>)}</div>;
}
export function Timeline({items}:{items:PortfolioItem[]}){
  return <div className="timeline">{items.map(x=><article key={x.id}><div className="time-dot"><BriefcaseBusiness size={18}/></div><div><span className="kicker">{x.period||"Kinh nghiệm"}</span><h3>{x.title}</h3>{x.subtitle&&<p className="timeline-org">{x.subtitle}</p>}{x.description&&<p className="prose">{x.description}</p>}{x.url&&<a className="text-link" href={x.url}>Chi tiết <ArrowUpRight size={16}/></a>}</div></article>)}</div>;
}
export function DownloadCards({items}:{items:Attachment[]}){
  if(!items.length)return <div className="empty-state"><FileText size={27}/><p>Chưa có tài liệu công khai.</p></div>;
  return <div className="file-grid">{items.map(f=><a className="file-card" key={f.id} href={"/download/"+f.id}>
    <span className="icon-tile"><FileText size={23}/></span><div>{f.category&&<span className="kicker">{f.category}</span>}<h3>{f.title||f.name}</h3><p>{f.description||f.name}</p><small>{Math.max(1,Math.ceil(f.size/1024))} KB · {f.name.split(".").pop()?.toUpperCase()}</small></div><Download size={20}/>
  </a>)}</div>;
}
