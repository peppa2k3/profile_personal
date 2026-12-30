"use server";
import { requireOwner } from "@/lib/owner";
import { pool } from "@/lib/db";
import { itemSchema, projectSchema, assetMetaSchema, kindSchema } from "@/lib/portfolio-validation";
import { redirect } from "next/navigation";
import { z } from "zod";
function back(tab:string,status="saved"):never { redirect("/admin?tab="+tab+"&status="+status); }
export async function savePortfolio(data:FormData) {
  await requireOwner();
  const result=itemSchema.safeParse(Object.fromEntries(data));
  const id=z.union([z.literal(""), z.uuid()]).safeParse(String(data.get("id")||""));
  if(!result.success || !id.success) back("portfolio","invalid");
  const v=result.data;
  try {
    if(id.data) {
      await pool.query(`UPDATE portfolio_items SET title=$2,subtitle=$3,description=$4,period=$5,url=$6,image=$7,attachment=$8,published=$9,position=$10,updated=now() WHERE id=$1 AND kind=$11`,
        [id.data,v.title,v.subtitle,v.description,v.period,v.url,v.image,v.attachment,v.published,v.position,v.kind]);
    } else {
      await pool.query(`INSERT INTO portfolio_items(kind,title,subtitle,description,period,url,image,attachment,published,position) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [v.kind,v.title,v.subtitle,v.description,v.period,v.url,v.image,v.attachment,v.published,v.position]);
    }
  } catch(e) { if((e as {code?:string}).code==="23503") back("portfolio","invalid"); throw e; }
  back("portfolio");
}
export async function deletePortfolio(data:FormData) {
  await requireOwner();
  const id=z.uuid().safeParse(data.get("id")),kind=kindSchema.safeParse(data.get("kind"));
  if(!id.success||!kind.success)back("portfolio","invalid");
  await pool.query("DELETE FROM portfolio_items WHERE id=$1 AND kind=$2",[id.data,kind.data]);
  back("portfolio");
}
export async function saveProjectShowcase(data:FormData) {
  await requireOwner();
  const r=projectSchema.safeParse({...Object.fromEntries(data),gallery:data.getAll("gallery"),attachments:data.getAll("attachments")});
  if(!r.success)back("showcase","invalid");
  const v=r.data, c=await pool.connect();
  let invalid=false;
  try {
    await c.query("BEGIN");
    const e=await c.query("SELECT id FROM entries WHERE id=$1 AND section='projects' FOR UPDATE",[v.entry]);
    if(!e.rowCount){invalid=true;await c.query("ROLLBACK");}
    else {
      await c.query(`INSERT INTO project_details(entry_id,role,status,challenge,solution,outcome,repo,demo,featured) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)
        ON CONFLICT(entry_id) DO UPDATE SET role=excluded.role,status=excluded.status,challenge=excluded.challenge,solution=excluded.solution,outcome=excluded.outcome,repo=excluded.repo,demo=excluded.demo,featured=excluded.featured,updated=now()`,
        [v.entry,v.role,v.status,v.challenge,v.solution,v.outcome,v.repo,v.demo,v.featured]);
      await c.query("DELETE FROM project_gallery WHERE entry_id=$1",[v.entry]);
      await c.query("DELETE FROM project_attachments WHERE entry_id=$1",[v.entry]);
      for(const [i,id] of v.gallery.entries()) await c.query("INSERT INTO project_gallery(entry_id,media_id,position) VALUES($1,$2,$3)",[v.entry,id,i]);
      for(const [i,id] of v.attachments.entries()) await c.query("INSERT INTO project_attachments(entry_id,asset_id,position) VALUES($1,$2,$3)",[v.entry,id,i]);
      await c.query("COMMIT");
    }
  } catch(e) { await c.query("ROLLBACK"); if((e as {code?:string}).code==="23503") invalid=true; else throw e; }
  finally { c.release(); }
  if(invalid)back("showcase","invalid");
  back("showcase");
}
export async function saveFileMetadata(data:FormData) {
  await requireOwner();
  const result=assetMetaSchema.safeParse(Object.fromEntries(data));
  if(!result.success)back("files","invalid");
  const v=result.data;
  await pool.query("UPDATE assets SET title=$2,description=$3,category=$4 WHERE id=$1",[v.id,v.title,v.description,v.category]);
  back("files");
}
