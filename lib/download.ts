import { assets, db } from "./db";
import { and, eq, gt, type SQL } from "drizzle-orm";
import { hashToken } from "./validation";
import { z } from "zod";
import { requireOwner } from "./owner";
export async function download(mode: "public" | "link" | "owner", key: string) {
  let filter: SQL | undefined;
  if (mode === "link") {
    if (!/^[a-f0-9]{64}$/.test(key)) return missing();
    filter = and(
      eq(assets.digest, hashToken(key)),
      gt(assets.expires, new Date()),
    );
  } else {
    if (!z.uuid().safeParse(key).success) return missing();
    if (mode === "owner") await requireOwner();
    filter = and(
      eq(assets.id, key),
      mode === "public" ? eq(assets.listed, true) : undefined,
    );
  }
  const [file] = await db
    .select({ bytes: assets.bytes, name: assets.name })
    .from(assets)
    .where(filter);
  if (!file) return missing();
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "application/octet-stream",
      "X-Robots-Tag": "noindex",
      "Content-Disposition":
        "attachment; filename*=UTF-8''" +
        encodeURIComponent(file.name).replace(
          /['()*]/g,
          (c) => "%" + c.charCodeAt(0).toString(16),
        ),
    },
  });
}
function missing() {
  return new Response("Không tìm thấy tệp", {
    status: 404,
    headers: { "Cache-Control": "no-store" },
  });
}
