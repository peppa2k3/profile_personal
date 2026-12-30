import { publicItems } from "@/lib/portfolio";
import { SkillGroups } from "@/components/portfolio-view";
export const metadata={title:"Kỹ năng",description:"Các nhóm chuyên môn và công nghệ được chia sẻ trong hồ sơ."};
export default async function Skills(){return <section className="section-page"><div className="page-intro"><span className="kicker">01 / EXPERTISE</span><h1>Kỹ năng &amp; công nghệ</h1><p>Những công nghệ và năng lực thực hành, được tổ chức theo nhóm và gắn minh chứng khi có.</p></div><SkillGroups items={await publicItems("skill")}/></section>;}
