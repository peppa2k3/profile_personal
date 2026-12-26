import { parseArgs } from "node:util";
import { Pool } from "pg";
import { importLegacy } from "../lib/legacy";
async function run() {
  const { values } = parseArgs({
    options: {
      dir: { type: "string" },
      apply: { type: "boolean" },
      "replace-profile": { type: "boolean" },
    },
  });
  if (!values.dir || !process.env.DATABASE_URL)
    throw Error("Missing --dir or DATABASE_URL");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    const counts = await importLegacy(client, values.dir, {
      apply: !!values.apply,
      profile: !!values["replace-profile"],
    });
    console.log(values.apply ? "Committed" : "Dry run · rolled back", counts);
  } finally {
    client.release();
    await pool.end();
  }
}
run().catch((e) => {
  console.error(
    "Import failed. Check the source files, field lengths, paths and migrations.",
    e.code ?? e.name,
  );
  process.exitCode = 1;
});
