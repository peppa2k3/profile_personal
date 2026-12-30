import { pool, files } from "@/lib/db";
import { photos, type Photo } from "@/lib/media";
import { ownerItems, projectShowcase, type PortfolioItem, type Kind } from "@/lib/portfolio";
import { requireOwner } from "@/lib/owner";
import { Submit } from "@/components/controls";
import { savePortfolio, saveProjectShowcase } from "./portfolio-actions";
import { DeletePortfolio } from "@/components/portfolio-controls";
import { statusNames, projectStatuses } from "@/lib/portfolio-validation";
type FileRow = Awaited<ReturnType<typeof files>>[number];
const labels: Record<Kind,string> = {skill:"Kỹ năng",experience:"Kinh nghiệm",certificate:"Chứng chỉ"};
function ItemForm({kind,item,images,uploads}:{kind:Kind;item?:PortfolioItem;images:Photo[];uploads:FileRow[]}) {
  return <form action={savePortfolio} className="editor">
    <input type="hidden" name="id" value={item?.id??""}/><input type="hidden" name="kind" value={kind}/>
    <div className="pair">
      <label>{labels[kind]} · Tên<input name="title" required maxLength={120} defaultValue={item?.title}/></label>
      <label>{kind==="skill"?"Nhóm kỹ năng":kind==="certificate"?"Đơn vị cấp":"Tổ chức / vai trò"}<input name="subtitle" maxLength={120} defaultValue={item?.subtitle}/></label>
    </div>
    <label>Mô tả<textarea name="description" maxLength={2000} defaultValue={item?.description}/></label>
    <div className="pair"><label>{kind==="certificate"?"Ngày cấp / thời hạn":kind==="experience"?"Thời gian":"Mức độ (tùy chọn, không cần phần trăm)"}<input name="period" maxLength={100} defaultValue={item?.period}/></label>
    <label>Thứ tự<input type="number" name="position" min={0} max={9999} defaultValue={item?.position??0}/></label></div>
    <label>Liên kết minh chứng (HTTPS)<input type="url" name="url" pattern="https://.*" maxLength={1024} defaultValue={item?.url}/></label>
    <div className="pair"><label>Ảnh minh họa<select name="image" defaultValue={item?.image??""}><option value="">Không chọn ảnh</option>{images.map(i=><option key={i.id} value={i.id}>{i.label}</option>)}</select></label>
    <label>Tài liệu đính kèm<select name="attachment" defaultValue={item?.attachment??""}><option value="">Không chọn tệp</option>{uploads.map(f=><option value={f.id} key={f.id}>{f.title||f.name} ({f.listed?"công khai":"riêng tư"})</option>)}</select></label></div>
    <p className="form-note">Ảnh sẽ hiển thị khi mục được công khai. Tệp chỉ tải được công khai nếu được bật riêng trong Tệp &amp; CV.</p>
    <label className="check"><input type="checkbox" name="published" defaultChecked={item?.published}/> Công khai mục này</label>
    <Submit>Lưu {labels[kind].toLowerCase()}</Submit>
  </form>;
}
export async function PortfolioAdmin(){
  await requireOwner();
  const [images,uploads,skills,experiences,certs]=await Promise.all([photos(),files(false),ownerItems("skill"),ownerItems("experience"),ownerItems("certificate")]);
  const by:Record<Kind,PortfolioItem[]>={skill:skills,experience:experiences,certificate:certs};
  return <div className="portfolio-admin">
    <p className="form-note">Tạo kỹ năng theo nhóm, mốc nghề nghiệp, chứng chỉ và bằng chứng. Mọi mục mới mặc định riêng tư cho đến khi bạn công khai.</p>
    {(["skill","experience","certificate"] as Kind[]).map(kind=><section key={kind} className="admin-group">
      <div className="split"><h2>{labels[kind]}</h2><small>{by[kind].length} mục</small></div>
      <details className="panel"><summary>+ Thêm {labels[kind].toLowerCase()}</summary><ItemForm kind={kind} images={images} uploads={uploads}/></details>
      {by[kind].map(item=><details className="panel" key={item.id}><summary>{item.title} · {item.published?"Công khai":"Nháp"}</summary>
        <ItemForm kind={kind} item={item} images={images} uploads={uploads}/>
        <DeletePortfolio id={item.id} kind={kind}/></details>)}
    </section>)}
  </div>;
}
export async function ShowcaseAdmin(){
  await requireOwner();
  const [rows,images,uploads]=await Promise.all([
    pool.query<{id:string;title:string;slug:string;live:boolean}>("SELECT id,title,slug,entry_visible(published,publish_at) AS live FROM entries WHERE section='projects' ORDER BY updated DESC"),
    photos(),files(false)
  ]);
  const details=await Promise.all(rows.rows.map(r=>projectShowcase(r.id,true)));
  return <div>
    <p className="form-note">Tạo dự án trong Nội dung trước. Tại đây thêm case study, liên kết GitHub, demo, ảnh và tài liệu. Dữ liệu kế thừa trạng thái công khai của dự án.</p>
    {!rows.rowCount && <p>Chưa có dự án.</p>}
    {rows.rows.map((r,index)=>{const d=details[index],m=d.meta;return <details className="panel" key={r.id}>
      <summary>{r.title} · {r.live?"Công khai":"Nháp"}</summary>
      <form action={saveProjectShowcase} className="editor">
        <input type="hidden" name="entry" value={r.id}/>
        <div className="pair"><label>Vai trò<input name="role" maxLength={120} defaultValue={m?.role}/></label><label>Trạng thái<select name="status" defaultValue={m?.status??"active"}>{projectStatuses.map(s=><option value={s} key={s}>{statusNames[s]}</option>)}</select></label></div>
        <label>Bài toán<textarea name="challenge" maxLength={2000} defaultValue={m?.challenge}/></label>
        <label>Giải pháp / Kiến trúc<textarea name="solution" maxLength={4000} defaultValue={m?.solution}/></label>
        <label>Kết quả / Bài học<textarea name="outcome" maxLength={2000} defaultValue={m?.outcome}/></label>
        <label>Source code (HTTPS)<input type="url" name="repo" pattern="https://.*" maxLength={1024} defaultValue={m?.repo}/></label>
        <label>Demo trực tiếp (HTTPS)<input type="url" name="demo" pattern="https://.*" maxLength={1024} defaultValue={m?.demo}/></label>
        <label>Thư viện ảnh (tối đa 12, Ctrl/⌘ chọn nhiều)<select name="gallery" multiple size={Math.min(6,Math.max(images.length,2))} defaultValue={d.gallery.map(x=>x.id)}>{images.map(i=><option key={i.id} value={i.id}>{i.label}</option>)}</select></label>
        <label>Tài liệu liên quan (tối đa 12, Ctrl/⌘ chọn nhiều)<select name="attachments" multiple size={Math.min(6,Math.max(uploads.length,2))} defaultValue={d.attachments.map(x=>x.id)}>{uploads.map(f=><option key={f.id} value={f.id}>{f.title||f.name} ({f.listed?"công khai":"riêng tư"})</option>)}</select></label>
        <p className="form-note">Ảnh xuất hiện khi bài dự án công khai. Tệp riêng tư vẫn không tải được từ trang dự án.</p>
        <label className="check"><input type="checkbox" name="featured" defaultChecked={m?.featured}/> Dự án nổi bật trên trang chủ</label><Submit>Lưu showcase</Submit>
      </form>
    </details>})}
  </div>;
}
