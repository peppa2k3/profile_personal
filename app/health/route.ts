import { pool } from "@/lib/db";
export async function GET() {
  try {
    const result = await pool.query("SELECT 1 FROM profile WHERE id=1");
    if (result.rowCount === 1) return Response.json({ ok: true });
  } catch {}
  return Response.json({ ok: false }, { status: 503 });
}
