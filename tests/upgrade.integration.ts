import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile, mkdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { pool } from "../lib/db";
import { importLegacy } from "../lib/legacy";
import { notify } from "../lib/notifications";
if (process.env.E2E_DISPOSABLE !== "true" || !process.env.DATABASE_URL)
  throw Error("Disposable database required");
after(() => pool.end());
test("upgrade v1 tables, dry run, rollback on error, import and repeat without duplicates", async () => {
  const client = await pool.connect();
  const schema = "upgrade_test_" + Date.now();
  const dir = await mkdtemp(join(tmpdir(), "platform-test-"));
  try {
    await client.query("CREATE SCHEMA " + schema);
    await client.query("SET search_path TO " + schema);
    await client.query(await readFile("db/001.sql", "utf8"));
    await client.query(
      "INSERT INTO assets(name,bytes,size,cv,listed) VALUES('old.pdf','%PDF-',5,true,true)",
    );
    await client.query(await readFile("db/002.sql", "utf8"));
    assert.ok(
      (await client.query("SELECT activated FROM assets WHERE cv")).rows[0]
        .activated,
    );
    await mkdir(join(dir, "uploads"));
    const img = await sharp({
      create: { width: 12, height: 12, channels: 3, background: "white" },
    })
      .png()
      .toBuffer();
    await writeFile(join(dir, "uploads", "a.png"), img);
    await writeFile(join(dir, "uploads", "v.pdf"), "%PDF-");
    const save = (file: string, value: unknown) =>
      writeFile(join(dir, file + ".json"), JSON.stringify([value]));
    await save("users", {
      nickname: "Test",
      avatar: "/uploads/a.png",
      cvs: [{ filename: "v.pdf" }],
    });
    await save("projects", {
      _id: { $oid: "1".repeat(24) },
      name: "Sample",
      images: { image1: "/uploads/a.png" },
    });
    await save("experiences", { title: "Demo" });
    const contact = { _id: "2".repeat(24), name: "Test", message: "Sample" };
    await save("messages", { ...contact, email: "invalid" });
    const run = (apply: boolean) =>
      importLegacy(client, dir, { apply, profile: true });
    const count = async () =>
      Number(
        (await client.query("SELECT count(*) FROM legacy_imports")).rows[0]
          .count,
      );
    await assert.rejects(run(true));
    assert.equal(await count(), 0);
    await save("messages", { ...contact, email: "demo@example.org" });
    const report = await run(false);
    assert.equal(await count(), 0);
    assert.equal(report.images, 1);
    assert.deepEqual(await run(true), report);
    assert.equal((await run(true)).skipped, 4);
    assert.equal(
      (
        await client.query(
          "SELECT * FROM entries WHERE NOT published AND cover IS NOT NULL",
        )
      ).rowCount,
      1,
    );
    assert.equal(
      (await client.query("SELECT * FROM assets WHERE NOT listed")).rowCount,
      1,
    );
    assert.equal(
      (
        await client.query(
          "SELECT * FROM profile WHERE experience='Demo' AND avatar IS NOT NULL",
        )
      ).rowCount,
      1,
    );
  } finally {
    await client.query("RESET search_path");
    await client.query("DROP SCHEMA " + schema + " CASCADE");
    client.release();
    await rm(dir, { recursive: true, force: true });
  }
});
test("SMTP failure leaves the inbox message intact and retryable", async () => {
  const row = await pool.query(
    "INSERT INTO messages(name,email,body) VALUES('Test','a@example.org','Sample') RETURNING id",
  );
  const id = row.rows[0].id;
  try {
    process.env.SMTP_HOST = "127.0.0.1";
    process.env.SMTP_PORT = "1";
    process.env.OWNER_EMAIL = "owner@example.org";
    await notify(id);
    assert.equal(
      (
        await pool.query(
          "SELECT body FROM messages WHERE id=$1 AND delivery='failed'",
          [id],
        )
      ).rows[0].body,
      "Sample",
    );
  } finally {
    await pool.query("DELETE FROM messages WHERE id=$1", [id]);
  }
});
