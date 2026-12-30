import type { Repository } from "./content";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import {
  pgTable,
  text,
  integer,
  boolean,
  uuid,
  timestamp,
  customType,
  jsonb,
} from "drizzle-orm/pg-core";
import { and, desc, eq, sql } from "drizzle-orm";
import { cache } from "react";

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 6,
  connectionTimeoutMillis: 4000,
});
export const db = drizzle(pool);
const str = (name: string) => text(name).notNull();
const id = () => uuid("id").primaryKey().defaultRandom();
export const profile = pgTable("profile", {
  id: integer("id").primaryKey(),
  name: str("name"),
  bio: str("bio"),
  role: str("role"),
  github: str("github"),
  avatar: uuid("avatar"),
  experience: str("experience"),
});
export const entries = pgTable("entries", {
  id: id(),
  section: str("section"),
  cover: uuid("cover"),
  slug: str("slug"),
  title: str("title"),
  summary: str("summary"),
  body: str("body"),
  tag: str("tag"),
  url: str("url"),
  markdown: boolean("markdown").notNull().default(false),
  tags: text("tags").array().notNull().default([]),
  publishAt: timestamp("publish_at", { withTimezone: true }),
  revision: integer("revision").notNull().default(1),
  github: jsonb("github").$type<Repository>(),
  published: boolean("published").notNull(),
  updated: timestamp("updated", { withTimezone: true }).defaultNow().notNull(),
});
const binary = customType<{ data: Buffer }>({ dataType: () => "bytea" });
export const assets = pgTable("assets", {
  id: id(),
  name: str("name"),
  title: str("title").default(""),
  description: str("description").default(""),
  category: str("category").default(""),
  size: integer("size").notNull(),
  bytes: binary("bytes").notNull(),
  activated: timestamp("activated", { withTimezone: true }),
  cv: boolean("cv").notNull().default(false),
  listed: boolean("listed").notNull().default(false),
  digest: text("digest"),
  expires: timestamp("expires", { withTimezone: true }),
  created: timestamp("created", { withTimezone: true }).defaultNow(),
});
export const projectDetails = pgTable("project_details", {
  entryId: uuid("entry_id").primaryKey(),
  role: str("role").default(""),
  status: str("status").default("active"),
  featured: boolean("featured").notNull().default(false),
});
export const messages = pgTable("messages", {
  id: id(),
  name: str("name"),
  delivery: str("delivery").default("off"),
  email: str("email"),
  body: str("body"),
  created: timestamp("created", { withTimezone: true }).notNull().defaultNow(),
});
export const getProfile = cache(
  async () => (await db.select().from(profile).where(eq(profile.id, 1)))[0],
);
export const visible = sql`entry_visible(${entries.published},${entries.publishAt})`;
export const getEntry = cache(
  async (section: string, slug: string) =>
    (
      await db
        .select()
        .from(entries)
        .where(
          and(visible, eq(entries.section, section), eq(entries.slug, slug)),
        )
    )[0],
);
export function list(
  section: string,
  limit = 100,
  offset = 0,
  filters: { q?: string; category?: string; tag?: string } = {},
) {
  return db
    .select({
      id: entries.id,
      title: entries.title,
      summary: entries.summary,
      tag: entries.tag,
      tags: entries.tags,
      section: entries.section,
      slug: entries.slug,
      cover: entries.cover,
      updated: entries.updated,
      projectStatus: projectDetails.status,
      projectRole: projectDetails.role,
      featured: projectDetails.featured,
    })
    .from(entries)
    .leftJoin(projectDetails,eq(projectDetails.entryId,entries.id))
    .where(
      and(
        eq(entries.section, section),
        visible,
        filters.q
          ? sql`strpos(lower(concat_ws(' ',title,summary,body,tag,array_to_string(tags,' '))),lower(${filters.q}))>0`
          : undefined,
        filters.category ? eq(entries.tag, filters.category) : undefined,
        filters.tag ? sql`${filters.tag}=ANY(${entries.tags})` : undefined,
      ),
    )
    .orderBy(
      desc(sql`coalesce(${projectDetails.featured},false)`),
      desc(sql`coalesce(${entries.publishAt},${entries.updated})`),
      entries.slug,
    )
    .limit(limit)
    .offset(offset);
}
export function files(publicOnly = true) {
  return db
    .select({
      id: assets.id,
      name: assets.name,
      title: assets.title,
      description: assets.description,
      category: assets.category,
      size: assets.size,
      cv: assets.cv,
      activated: assets.activated,
      listed: assets.listed,
      expires: assets.expires,
    })
    .from(assets)
    .where(publicOnly ? eq(assets.listed, true) : undefined)
    .orderBy(desc(assets.created));
}
// Shared across instances, with fixed keys. Never trust client-supplied IP headers.
export async function allow(key: "contact" | "login" | "otp", limit: number) {
  const result =
    await db.execute(sql`INSERT INTO quotas VALUES (${key},1,now()+interval '1 minute')
 ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN quotas.until_at<=now() THEN 1 ELSE quotas.hits+1 END,
 until_at=CASE WHEN quotas.until_at<=now() THEN excluded.until_at ELSE quotas.until_at END
 RETURNING hits`);
  return Number(result.rows[0].hits) <= limit;
}

export const media = pgTable("media", {
  id: id(),
  label: str("label"),
  bytes: binary("bytes").notNull(),
});
