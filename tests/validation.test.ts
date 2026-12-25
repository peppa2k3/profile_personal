import test from "node:test";
import assert from "node:assert/strict";
import {
  entrySchema,
  validFile,
  hashToken,
  contactSchema,
} from "../lib/validation";
const data = {
  title: "Bài",
  section: "blog",
  slug: "bai-1",
  tag: "IT",
  body: "Nội dung",
  summary: "Tóm tắt",
  url: "",
};
test("draft by default and explicit publish", () => {
  assert.equal(entrySchema.parse(data).published, false);
  assert.equal(entrySchema.parse({ ...data, published: "on" }).published, true);
});
test("reject malformed slug, unsafe link and unsupported type", () => {
  for (const changes of [
    { slug: "../" },
    { url: "javascript:alert(1)" },
    { section: "admin" },
  ])
    assert.equal(entrySchema.safeParse({ ...data, ...changes }).success, false);
});
test("file constraints", () => {
  assert.ok(validFile("hồ sơ.PDF", 10485760));
  for (const name of ["../a.pdf", "bad.html", "a.pdf.exe", "b\n.zip"])
    assert.ok(!validFile(name, 10));
  for (const size of [0, 10485761]) assert.ok(!validFile("a.pdf", size));
});
test("different links store distinct digests", () => {
  assert.notEqual(hashToken("first"), hashToken("second"));
});
test("contact constraints", () => {
  const msg = { name: "A", email: "a@example.com", body: "Hi" };
  assert.ok(contactSchema.safeParse(msg).success);
  for (const changes of [
    { body: " " },
    { email: "abc" },
    { body: "a".repeat(3001) },
  ])
    assert.ok(!contactSchema.safeParse({ ...msg, ...changes }).success);
});
