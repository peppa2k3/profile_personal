import { getProfile } from "@/lib/db";
import { publicItems } from "@/lib/portfolio";
import { Timeline } from "@/components/portfolio-view";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
export const metadata={title:"Giới thiệu"};
export default async function About(){const [p,items]=await Promise.all([getProfile(),publicItems("experience")]);return <section className="section-page">
  <div className="page-intro"><span className="kicker">04 / ABOUT</span><h1>Về {p.name}</h1><p>{p.role}</p></div>
  <div className="about-panel">{p.avatar&&<Image src={"/media/"+p.avatar} alt={p.name} width={250} height={250} unoptimized className="about-avatar"/>}<div><h2>{p.name}</h2><p className="prose">{p.bio}</p><div className="row">{p.github&&<a className="btn outline" href={p.github}>GitHub <ArrowUpRight size={16}/></a>}<Link className="btn" href="/contact">Liên hệ</Link></div></div></div>
  <section className="block"><div className="section-heading"><div><span className="kicker">EXPERIENCE</span><h2>Hành trình nghề nghiệp</h2></div></div>{p.experience&&<p className="prose">{p.experience}</p>}{items.length?<Timeline items={items}/>:!p.experience&&<p>Thông tin kinh nghiệm sẽ được cập nhật.</p>}</section>
</section>;}
