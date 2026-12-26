import { pool } from "./db";
import { requireOwner } from "./owner";
import { z } from "zod";
export type Photo = { id: string; label: string; visible: boolean };
const usage = `(EXISTS (SELECT 1 FROM profile WHERE avatar=m.id)
 OR EXISTS (SELECT 1 FROM entries WHERE cover=m.id AND entry_visible(published,publish_at)))`;
export async function photos() {
  await requireOwner();
  return (
    await pool.query<Photo>(
      `SELECT id,label,${usage} AS visible FROM media m ORDER BY created DESC`,
    )
  ).rows;
}
export async function picture(id: string, admin = false) {
  if (admin) await requireOwner();
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const result = await pool.query(
    `SELECT bytes FROM media m WHERE id=$1 AND ($2 OR ${usage})`,
    [id, admin],
  );
  if (!result.rowCount) return new Response(null, { status: 404 });
  return new Response(result.rows[0].bytes, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
