import { cpSync } from "node:fs";
for (const path of ["public", ".next/static"]) {
  cpSync(path, ".next/standalone/" + path, { recursive: true, force: true });
}
process.env.HOSTNAME = process.env.BIND_HOST || "127.0.0.1";
await import("../.next/standalone/server.js");
