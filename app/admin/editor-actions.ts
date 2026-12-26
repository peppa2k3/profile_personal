"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { pool } from "@/lib/db";
import { requireOwner } from "@/lib/owner";
import { draftFields, type Draft } from "@/lib/content";
import { readRepository, storeRepository } from "@/lib/github";

export async function syncRepo(form: FormData) {
  await requireOwner();
  const data = await readRepository(String(form.get("repo"))).catch(() => null);
  if (!data) redirect("/admin?tab=entries&status=github");
  try {
    await storeRepository(pool, data);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "23505")
      redirect("/admin?tab=entries&status=duplicate");
    throw error;
  }
  redirect("/admin?tab=entries&status=synced");
}
export async function autosave(slot: string, revision: number, form: FormData) {
  await requireOwner();
  const payload = draftFields.safeParse(Object.fromEntries(form));
  if (!payload.success) return false;
  if (slot !== "new" && !z.uuid().safeParse(slot).success) return false;
  const result = await pool.query(
    `INSERT INTO working_copies(slot,payload)
 SELECT $1,$2::jsonb WHERE $1='new' OR EXISTS(SELECT 1 FROM entries WHERE id::text=$1 AND revision=$3)
 ON CONFLICT(slot) DO UPDATE SET payload=excluded.payload,saved=now()`,
    [slot, JSON.stringify(payload.data), revision],
  );
  return result.rowCount === 1;
}
export async function readRevision(
  id: string,
  revision: number,
): Promise<Draft | null> {
  await requireOwner();
  const result = await pool.query(
    "SELECT snapshot FROM entry_history WHERE entry_id=$1 AND revision=$2",
    [z.uuid().parse(id), revision],
  );
  const row = result.rows[0]?.snapshot;
  if (!row) return null;
  return draftFields.parse({
    ...row,
    tags: row.tags.join(", "),
    format: row.markdown ? "markdown" : "plain",
    cover: row.cover ?? "",
    published: undefined,
    publishAt: "",
  });
}
export async function discard(slot: string) {
  await requireOwner();
  await pool.query("DELETE FROM working_copies WHERE slot=$1", [slot]);
}
