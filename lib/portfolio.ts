import { pool } from "./db";
import { requireOwner } from "./owner";
import type { kinds, projectStatuses } from "./portfolio-validation";
export type Kind = typeof kinds[number];
export type PortfolioItem = {
  id:string; kind:Kind; title:string; subtitle:string; description:string; period:string; url:string;
  image:string|null; attachment:string|null; published:boolean; position:number;
  attachment_name?:string|null;
};
export type ProjectMeta = {
  entry_id:string; role:string; status:typeof projectStatuses[number]; challenge:string; solution:string;
  outcome:string; repo:string; demo:string; featured:boolean;
};
export type GalleryImage = {id:string; label:string};
export type Attachment = {id:string; name:string; title:string; description:string; size:number; listed:boolean; category:string};
export async function publicItems(kind?:Kind) {
  return (await pool.query<PortfolioItem>(`
    SELECT p.*, CASE WHEN a.listed THEN a.name ELSE NULL END AS attachment_name,
    CASE WHEN a.listed THEN p.attachment ELSE NULL END AS attachment
    FROM portfolio_items p LEFT JOIN assets a ON a.id=p.attachment
    WHERE p.published AND ($1::text IS NULL OR p.kind=$1)
    ORDER BY p.position,p.title,p.id`, [kind ?? null])).rows;
}
export async function ownerItems(kind:Kind) {
  await requireOwner();
  return (await pool.query<PortfolioItem>("SELECT * FROM portfolio_items WHERE kind=$1 ORDER BY position,title,id",[kind])).rows;
}
export async function projectShowcase(entryId:string, admin=false) {
  if(admin) await requireOwner();
  const visibility=admin ? "true" : "entry_visible(e.published,e.publish_at)";
  const [details,gallery,attachments] = await Promise.all([
    pool.query<ProjectMeta>(`SELECT d.* FROM project_details d JOIN entries e ON e.id=d.entry_id WHERE e.id=$1 AND e.section='projects' AND ${visibility}`,[entryId]),
    pool.query<GalleryImage>(`SELECT m.id,m.label FROM project_gallery g JOIN media m ON m.id=g.media_id JOIN entries e ON e.id=g.entry_id WHERE e.id=$1 AND e.section='projects' AND ${visibility} ORDER BY g.position`,[entryId]),
    pool.query<Attachment>(`SELECT a.id,a.name,a.title,a.description,a.size,a.listed,a.category FROM project_attachments p JOIN assets a ON a.id=p.asset_id JOIN entries e ON e.id=p.entry_id WHERE e.id=$1 AND e.section='projects' AND ${visibility} AND (${admin ? "true" : "a.listed"}) ORDER BY p.position`,[entryId]),
  ]);
  return {meta:details.rows[0],gallery:gallery.rows,attachments:attachments.rows};
}
export async function portfolioCounts() {
  const {rows:[r]}=await pool.query(`SELECT
    (SELECT count(*) FROM entries WHERE section='projects' AND entry_visible(published,publish_at)) AS projects,
    (SELECT count(*) FROM portfolio_items WHERE kind='skill' AND published) AS skills,
    (SELECT count(*) FROM portfolio_items WHERE kind='certificate' AND published) AS certificates,
    (SELECT count(*) FROM assets WHERE listed) AS files`);
  return {projects:Number(r.projects),skills:Number(r.skills),certificates:Number(r.certificates),files:Number(r.files)};
}
