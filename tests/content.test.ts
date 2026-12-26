import { test } from "node:test";
import assert from "node:assert/strict";
import { readRepository, repositoryName } from "../lib/github";
import { dateSchema, tagsSchema, localTime } from "../lib/content";
import { entrySchema } from "../lib/validation";
test("Schedules are parsed as UTC+7 independent of server timezone", () => {
  const time = dateSchema.parse("2030-06-30T08:15");
  assert.equal(time?.toISOString(), "2030-06-30T01:15:00.000Z");
  assert.equal(localTime(time), "2030-06-30T08:15");
  assert.equal(dateSchema.safeParse("2030-02-30T08:15").success, false);
});
test("Draft cancels schedule and scheduled posts are not published immediately", () => {
  const row = {
    title: "Demo",
    summary: "Demo",
    tag: "Helpdesk",
    url: "",
    body: "Hello",
    slug: "demo",
    section: "blog",
    publishAt: "2030-06-30T08:15",
  };
  assert.equal(entrySchema.parse(row).publishAt, null);
  const scheduled = entrySchema.parse({ ...row, published: "on" });
  assert.ok(scheduled.publishAt);
  assert.equal(scheduled.published, false);
});
test("Tags are normalized, deduplicated and capped", () => {
  assert.deepEqual(tagsSchema.parse(" Web, WEB, css,, "), ["web", "css"]);
  assert.equal(tagsSchema.safeParse("x".repeat(33)).success, false);
  assert.equal(tagsSchema.safeParse("a,b,c,d,e,f,g,h,i,j,k").success, false);
});
test("Only public GitHub repositories at the fixed API host can be imported", async () => {
  for (const name of [
    "https://example.org/x/y",
    "user/..",
    "owner/repo?token=123",
    "user/a/b",
  ])
    assert.equal(repositoryName.safeParse(name).success, false);
  const data = {
    id: 12,
    full_name: "owner/demo",
    name: "demo",
    description: null,
    language: "TypeScript",
    private: false,
    stargazers_count: 4,
    forks_count: 1,
  };
  const item = await readRepository(
    "https://github.com/owner/demo.git",
    async (url, opts) => {
      assert.equal(url, "https://api.github.com/repos/owner/demo");
      assert.equal(opts?.redirect, "error");
      return Response.json(data);
    },
  );
  assert.equal(item.published, false);
  assert.equal(item.github.stars, 4);
  await assert.rejects(
    readRepository("owner/demo", async () =>
      Response.json({ ...data, private: true }),
    ),
  );
  await assert.rejects(
    readRepository(
      "owner/demo",
      async () => new Response(null, { status: 403 }),
    ),
  );
});
