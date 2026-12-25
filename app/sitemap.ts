import { db, entries } from "@/lib/db";
import { eq } from "drizzle-orm";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const base = process.env.SITE_URL;
  const rows = await db
    .select({
      section: entries.section,
      slug: entries.slug,
      updated: entries.updated,
    })
    .from(entries)
    .where(eq(entries.published, true));
  return [
    ...["", "/projects", "/blog", "/files", "/contact"].map((path) => ({
      url: base + path,
    })),
    ...rows.map((r) => ({
      url: base + "/" + r.section + "/" + r.slug,
      lastModified: r.updated,
    })),
  ];
}
