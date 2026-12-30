// Explicit, idempotent setup of the owner's public portfolio; not a migration/automatic seed.
import { readFile } from "node:fs/promises";
import { pool } from "../lib/db";
import sharp from "sharp";
import { z } from "zod";
import { projectSchema } from "../lib/portfolio-validation";
async function main() {
const content = JSON.parse(await readFile("data/hai-portfolio.json","utf8")) as {
  name:string; role:string; bio:string; github:string;
  skills:{group:string;items:string[]}[];
  projects:{slug:string;title:string;category:string;summary:string;tags:string[];repo:string;demo:string;status:"active"|"completed"|"prototype"|"archived";featured:boolean;role:string;challenge:string;solution:string;outcome:string;accent:string}[];
};
const apply = process.argv.includes("--apply");
const expected = process.argv[process.argv.indexOf("--name")+1];
if(!process.argv.includes("--name")||!expected||(expected!==content.name && process.env.E2E_DISPOSABLE!=="true")) throw Error("Set --name to the current owner name");
const tones:Record<string,string>={cyan:"#58c6dc",blue:"#63a5e5",indigo:"#a4a5f8",mint:"#5cc9ab"};
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]??""));
async function cover(p:typeof content.projects[number],index:number) {
  // Original project architecture illustration, explicitly NOT a screenshot.
  const a=tones[p.accent]??tones.blue;
  const glyph=p.category==="IoT"?'<rect x="671" y="126" width="142" height="123" rx="16" fill="none" stroke="ACCENT" stroke-width="5"/><path d="M696 151h91v72h-91zM656 148h15m-15 23h15m-15 23h15m-15 23h15m142-69h15m-15 23h15m-15 23h15m-15 23h15" stroke="ACCENT" fill="none" stroke-width="4"/>':p.category==="Automation"?'<rect x="660" y="132" width="75" height="64" rx="10" fill="none" stroke="ACCENT" stroke-width="4"/><rect x="775" y="200" width="75" height="64" rx="10" fill="none" stroke="ACCENT" stroke-width="4"/><path d="M735 164h77v36M812 200l-9-13m9 13 9-13" stroke="ACCENT" fill="none" stroke-width="4"/>':'<rect x="652" y="115" width="190" height="143" rx="15" stroke="ACCENT" stroke-width="4" fill="none"/><path d="M652 146h190M670 133h8m10 0h8m10 0h8M677 171h78m-78 23h142m-142 23h113" stroke="ACCENT" stroke-width="5" fill="none"/>';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540"><defs><linearGradient id="bg"><stop stop-color="#101f36"/><stop offset="1" stop-color="#25445f"/></linearGradient><pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" stroke="#52758a" opacity=".22" fill="none"/></pattern></defs><rect width="960" height="540" fill="url(#bg)"/><rect width="960" height="540" fill="url(#grid)"/><circle cx="752" cy="195" r="170" fill="none" stroke="${a}" opacity=".2" stroke-width="2"/><circle cx="752" cy="195" r="126" fill="none" stroke="${a}" opacity=".28" stroke-dasharray="8 14"/>${glyph.replaceAll("ACCENT",a)}<rect x="58" y="59" width="52" height="6" rx="3" fill="${a}"/><text x="58" y="110" font-family="sans-serif" font-size="26" fill="${a}">HAI DANG / PROJECT ${String(index+1).padStart(2,"0")}</text><text x="58" y="191" font-size="37" font-family="sans-serif" font-weight="bold" fill="#eff8ff">${esc(p.title.split(" · ")[0].slice(0,30))}</text><text x="58" y="236" font-size="27" font-family="sans-serif" fill="#a8c4d6">${esc(p.category.toUpperCase())}</text><rect x="58" y="383" width="844" height="1" fill="#7294ad"/><text x="58" y="432" font-size="20" font-family="sans-serif" fill="#b3cddd">${esc(p.tags.slice(0,5).join("   /   "))}</text><text x="58" y="480" font-size="15" font-family="sans-serif" fill="#8eabc2">PROJECT ILLUSTRATION / NOT A SCREENSHOT</text></svg>`;
  return sharp(Buffer.from(svg)).webp({quality:82}).toBuffer();
}
const c=await pool.connect();
try {
  // Exact, bounded profile identity; no credentials, certificates or private content are touched.
  const result=await c.query<{name:string}>("SELECT name FROM profile WHERE id=1");
  if(result.rows[0]?.name!==expected)throw Error("Owner identity differs; no changes");
  for(const p of content.projects){
    if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug)||p.summary.length>300||p.tags.some(t=>t.length>32))throw Error("Invalid curated entry");
    projectSchema.parse({...p,entry:"00000000-0000-4000-8000-000000000001",featured:p.featured?"on":undefined,gallery:[],attachments:[]});
    for(const url of [p.repo,p.demo].filter(Boolean))z.url({protocol:/^https$/}).parse(url);
  }
  console.log(JSON.stringify({profile:content.name,projects:content.projects.length,skills:content.skills.reduce((n,g)=>n+g.items.length,0),mode:apply?"apply":"preview"}));
  if(apply){
    await c.query("BEGIN");
    await c.query("SELECT pg_advisory_xact_lock(99190)");
    await c.query("UPDATE profile SET name=$1,role=$2,bio=$3,github=$4 WHERE id=1",[content.name,content.role,content.bio,content.github]);
    let position=0;
    for(const g of content.skills)for(const title of g.items){
      const found=await c.query("SELECT id FROM portfolio_items WHERE kind='skill' AND lower(title)=lower($1) AND lower(subtitle)=lower($2)",[title,g.group]);
      if(!found.rowCount)await c.query("INSERT INTO portfolio_items(kind,title,subtitle,position,published) VALUES('skill',$1,$2,$3,true)",[title,g.group,position]);
      position++;
    }
    for(const [i,p] of content.projects.entries()){
      const existing=await c.query<{id:string;cover:string|null}>("SELECT id,cover FROM entries WHERE section='projects' AND slug=$1 FOR UPDATE",[p.slug]);
      let coverId=existing.rows[0]?.cover;
      if(!coverId){const label="Minh họa dự án: "+p.title; const m=await c.query<{id:string}>("SELECT id FROM media WHERE label=$1 ORDER BY created LIMIT 1",[label]);
        coverId=m.rows[0]?.id;
        if(!coverId)coverId=(await c.query<{id:string}>("INSERT INTO media(label,bytes) VALUES($1,$2) RETURNING id",[label,await cover(p,i)])).rows[0].id;
      }
      const body=[p.challenge,p.solution,p.outcome].join("\n\n");
      let id=existing.rows[0]?.id;
      if(id){
        // Enrich requested known existing slugs, keep IDs, original cover and revision history.
        await c.query("UPDATE entries SET title=$2,summary=$3,body=$4,url=$5,tag=$6,tags=$7,cover=$8,markdown=false,published=true,publish_at=NULL WHERE id=$1",[id,p.title,p.summary,body,p.demo||p.repo,p.category,p.tags,coverId]);
      }else{
        id=(await c.query<{id:string}>("INSERT INTO entries(section,slug,title,summary,body,url,tag,tags,cover,published,markdown) VALUES('projects',$1,$2,$3,$4,$5,$6,$7,$8,true,false) RETURNING id",[p.slug,p.title,p.summary,body,p.demo||p.repo,p.category,p.tags,coverId])).rows[0].id;
      }
      await c.query(`INSERT INTO project_details(entry_id,role,status,challenge,solution,outcome,repo,demo,featured) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)
      ON CONFLICT(entry_id) DO UPDATE SET role=excluded.role,status=excluded.status,challenge=excluded.challenge,solution=excluded.solution,outcome=excluded.outcome,repo=excluded.repo,demo=excluded.demo,featured=excluded.featured,updated=now()`,
      [id,p.role,p.status,p.challenge,p.solution,p.outcome,p.repo,p.demo,p.featured]);
    }
    const doc=Buffer.from([content.name+" | HỒ SƠ DỰ ÁN CÔNG KHAI",content.role,content.bio,"",...content.projects.map(p=>[p.title,p.summary,p.repo,p.demo].filter(Boolean).join("\n"))].join("\n\n"),"utf8");
    const fname="hai-dang-ho-so-du-an.txt";
    if(!(await c.query("SELECT id FROM assets WHERE name=$1",[fname])).rowCount)await c.query("INSERT INTO assets(name,title,description,category,bytes,size,listed) VALUES($1,$2,$3,$4,$5,$6,true)",[fname,"Hồ sơ dự án kỹ thuật","Tổng hợp dự án, mô tả và liên kết GitHub / demo công khai. Không phải CV chứng nhận.","Portfolio",doc,doc.length]);
    await c.query("COMMIT");
    console.log("PORTFOLIO SETUP PASS");
  }
} catch(e){if(apply)await c.query("ROLLBACK");throw e;} finally {c.release();await pool.end();}

}
main().catch((error:unknown)=>{ console.error('Portfolio setup failed:',error instanceof Error?error.message:'unknown'); process.exitCode=1; });
