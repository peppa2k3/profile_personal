import { makeAuth, ownerEmail } from "../lib/auth";
import { pool } from "../lib/db";
async function run() {
  const email = ownerEmail();
  const password = process.env.OWNER_PASSWORD;
  if (!password || password.length < 14 || password.length > 128)
    throw Error(
      "Provide OWNER_PASSWORD (14–128 characters) for this command only",
    );
  if ((await pool.query('SELECT 1 FROM "user" LIMIT 1')).rowCount)
    throw Error("An account already exists. No changes made.");
  await makeAuth(true).api.signUpEmail({
    body: { name: "Owner", email, password },
  });
  console.log("Owner created");
}
run()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
