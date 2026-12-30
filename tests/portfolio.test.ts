import { test } from "node:test";
import assert from "node:assert/strict";
import { assetMetaSchema, itemSchema, projectSchema } from "../lib/portfolio-validation";
const uuid="1d91cf7b-f216-44d9-9ba7-49f5eaf16a41";
test("portfolio is private by default and forbids unsafe URLs",()=>{
  const item=itemSchema.parse({kind:"certificate",title:"Example"});
  assert.equal(item.published,false);
  assert.equal(item.image,null);
  assert.equal(item.attachment,null);
  for(const url of ["javascript:alert(1)","http://example.org","data:text/html,unsafe"])assert.equal(itemSchema.safeParse({kind:"skill",title:"Demo",url}).success,false);
  assert.equal(itemSchema.safeParse({kind:"certificate",title:"",published:"on"}).success,false);
});
test("project gallery and resources have bounded valid unique identifiers",()=>{
  const item={entry:uuid,status:"active",gallery:[uuid,uuid],attachments:[]};
  assert.deepEqual(projectSchema.parse(item).gallery,[uuid]);
  assert.equal(projectSchema.safeParse({...item,gallery:Array(13).fill(uuid)}).success,false);
  assert.equal(projectSchema.safeParse({...item,attachments:["not-a-uuid"]}).success,false);
  assert.equal(projectSchema.safeParse({...item,demo:"http://example.com"}).success,false);
});
test("file metadata length is bounded",()=>{
  assert.equal(assetMetaSchema.safeParse({id:uuid,title:"a".repeat(161)}).success,false);
});
