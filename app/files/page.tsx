import { files } from "@/lib/db";
import { DownloadCards } from "@/components/portfolio-view";
export const metadata = { title: "Kho tệp",description:"Tài liệu, CV và bản tải xuống được chia sẻ công khai." };
export default async function Files() {
  const rows = await files();
  return <section className="section-page"><div className="page-intro"><span className="kicker">05 / RESOURCES</span><h1>Kho tài liệu &amp; tệp</h1><p>Tài liệu công khai, CV và tài nguyên kỹ thuật tải trực tiếp.</p></div>
  <DownloadCards items={rows}/></section>;
}
