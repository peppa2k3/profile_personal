import { test, after } from "node:test";
import assert from "node:assert/strict";
import { pool } from "../lib/db";
import { publicItems, projectShowcase } from "../lib/portfolio";
import { picture } from "../lib/media";
if(process.env.E2E_DISPOSABLE!=="true"||!process.env.DATABASE_URL)throw Error("Disposable DB required");
after(()=>pool.end());
test("draft credentials and project media stay private; private attachments never appear",async()=>{
  const media=(await pool.query("INSERT INTO media(label,bytes) VALUES('Test fixture','x') RETURNING id")).rows[0].id;
  const file=(await pool.query("INSERT INTO assets(name,bytes,size) VALUES('portfolio-fixture.txt','x',1) RETURNING id")).rows[0].id;
  const item=(await pool.query("INSERT INTO portfolio_items(kind,title,image,attachment) VALUES('certificate','Test credential', $1,$2) RETURNING id",[media,file])).rows[0].id;
  const work=(await pool.query("INSERT INTO entries(section,slug,title,summary,body,tag) VALUES('projects','test-'||gen_random_uuid(),'Test','Demo','Demo','test') RETURNING id")).rows[0].id;
  try {
    await pool.query("INSERT INTO project_gallery(entry_id,media_id,position) VALUES($1,$2,0)",[work,media]);
    await pool.query("INSERT INTO project_attachments(entry_id,asset_id,position) VALUES($1,$2,0)",[work,file]);
    assert.equal((await picture(media)).status,404);
    assert.equal((await publicItems("certificate")).some(i=>i.id===item),false);
    assert.equal((await projectShowcase(work)).gallery.length,0);
    await pool.query("UPDATE portfolio_items SET published=true WHERE id=$1",[item]);
    const pub=(await publicItems("certificate")).find(i=>i.id===item)!;
    assert.ok(pub); assert.equal(pub.attachment,null);assert.equal((await picture(media)).status,200);
    await pool.query("UPDATE portfolio_items SET published=false WHERE id=$1",[item]);
    assert.equal((await picture(media)).status,404);
    await pool.query("UPDATE entries SET published=true WHERE id=$1",[work]);
    assert.equal((await picture(media)).status,200);
    assert.equal((await projectShowcase(work)).gallery.length,1);
    assert.equal((await projectShowcase(work)).attachments.length,0);
    await pool.query("UPDATE assets SET listed=true WHERE id=$1",[file]);
    assert.equal((await projectShowcase(work)).attachments.length,1);
    await pool.query("UPDATE assets SET listed=false WHERE id=$1",[file]);
    assert.equal((await projectShowcase(work)).attachments.length,0);
    await pool.query("UPDATE entries SET published=false WHERE id=$1",[work]);
    assert.equal((await picture(media)).status,404);
  } finally {
    await pool.query("DELETE FROM portfolio_items WHERE id=$1",[item]);
    await pool.query("DELETE FROM entries WHERE id=$1",[work]);
    await pool.query("DELETE FROM assets WHERE id=$1",[file]);
    await pool.query("DELETE FROM media WHERE id=$1",[media]);
  }
});
