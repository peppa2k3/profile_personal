import { readFile, readdir } from "node:fs/promises";
import { getMigrations } from "better-auth/db/migration";
import { twoFactor } from "better-auth/plugins/two-factor";
import pg from "pg";
if (!process.env.DATABASE_URL) throw Error("Missing DATABASE_URL");
const database = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const client = await database.connect();
try {
  await client.query("SELECT pg_advisory_lock(99187)");
  if (process.argv.includes("--demo")) {
    await client.query(await readFile("db/demo.sql", "utf8"));
  } else {
    const plan = await getMigrations({ database, plugins: [twoFactor()] });
    await plan.runMigrations();
    await client.query("BEGIN");
    await client.query(
      "CREATE TABLE IF NOT EXISTS migrations (file text primary key)",
    );
    for (const file of (await readdir("db"))
      .filter((f) => /^\d+.*\.sql$/.test(f))
      .sort()) {
      if (
        (
          await client.query(
            "INSERT INTO migrations VALUES ($1) ON CONFLICT DO NOTHING",
            [file],
          )
        ).rowCount
      ) {
        await client.query(await readFile("db/" + file, "utf8"));
        console.log("Applied", file);
      }
    }
    await client.query("COMMIT");
  }
} finally {
  client.release(true);
  await database.end();
}
