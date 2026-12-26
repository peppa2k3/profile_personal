import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { optimize } from "../lib/images";
import { parseExport, readUpload } from "../lib/legacy";
test("JPEGs resize and lose metadata when encoded to WebP", async () => {
  const jpeg = await sharp({
    create: { width: 1800, height: 600, channels: 3, background: "white" },
  })
    .withMetadata()
    .jpeg()
    .toBuffer();
  const result = await sharp(await optimize(jpeg)).metadata();
  assert.equal(result.width, 1600);
  assert.equal(result.format, "webp");
  assert.equal(result.exif, undefined);
});
test("reject non-images and unsupported formats", async () => {
  await assert.rejects(optimize(Buffer.from("document")));
  await assert.rejects(
    optimize(Buffer.from('<svg width="50" height="50"></svg>')),
  );
});
test("legacy accepts JSON arrays or JSON lines and rejects nested file paths", async () => {
  assert.deepEqual(
    parseExport('[{"n":1},{"n":2}]'),
    parseExport('{"n":1}\n{"n":2}\n'),
  );
  await assert.rejects(
    readUpload("/tmp", "../file.pdf", 200),
    /Invalid upload filename/,
  );
});
