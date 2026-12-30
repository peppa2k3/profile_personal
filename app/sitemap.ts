import { db, entries, visible } from "@/lib/db";
import { sql } from "drizzle-orm";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const base = process.env.SITE_URL;
  const rows = await db
    .select({
      section: entries.section,
      slug: entries.slug,
      updated:
        sql<Date>`coalesce(${entries.publishAt},${entries.updated})`.mapWith(
          entries.updated,
        ),
    })
    .from(entries)
    .where(visible);
  return [
    ...["", "/projects", "/blog", "/files", "/skills", "/certificates", "/about", "/contact"].map((path) => ({
      url: base + path,
    })),
    ...rows.map((r) => ({
      url: base + "/" + r.section + "/" + r.slug,
      lastModified: r.updated,
    })),
  ];
}
