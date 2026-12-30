import { publicItems } from "@/lib/portfolio";
import { Certificates } from "@/components/portfolio-view";
export const metadata={title:"Chứng chỉ",description:"Chứng chỉ, đào tạo và các tài liệu minh chứng."};
export default async function Credentials(){return <section className="section-page"><div className="page-intro"><span className="kicker">03 / CREDENTIALS</span><h1>Chứng chỉ &amp; minh chứng</h1><p>Thông tin chứng chỉ, đơn vị cấp, tài liệu và liên kết xác minh được chủ sở hữu cập nhật.</p></div><Certificates items={await publicItems("certificate")}/></section>;}
