import { readFile, lstat } from "node:fs/promises";
import { join, basename } from "node:path";
import { z } from "zod";
import type { PoolClient } from "pg";
import {
  profileSchema,
  entrySchema,
  contactSchema,
  validFile,
} from "./validation";
import { optimize } from "./images";

const str = z
  .string()
  .nullish()
  .transform((s) => s?.trim() || "");
const id = z
  .union([z.string(), z.object({ $oid: z.string() }).transform((x) => x.$oid)])
  .pipe(z.string().regex(/^[a-f0-9]{24}$/i));
const user = z.object({
  firstname: str,
  lastname: str,
  nickname: str,
  jobs: str,
  another: str,
  avatar: str,
  contact: z.object({ github: str }).nullish(),
  cvs: z.array(z.object({ filename: z.string() })).default([]),
});
const exp = z.object({
  title: str,
  company: str,
  duration: str,
  description: str,
  achievements: z.array(z.string()).default([]),
});
const project = z.object({
  _id: id,
  name: str,
  type: str,
  source: str,
  deployed: str,
  maindesc: str,
  another: str,
  subdesc: z.array(z.object({ desc: str, content: str })).default([]),
  images: z.record(z.string(), str).nullish(),
});
const message = z.object({
  _id: id,
  name: str,
  email: str,
  subject: str,
  message: str,
  createdAt: z
    .union([
      z.string(),
      z.object({ $date: z.string() }).transform((x) => x.$date),
    ])
    .optional(),
});
export function parseExport(text: string): unknown[] {
  const input = text.trim();
  if (!input) return [];
  return input.startsWith("[")
    ? z.array(z.unknown()).parse(JSON.parse(input))
    : input
        .split(/\r?\n/)
        .filter((line) => line.trim())
        .map((line) => JSON.parse(line));
}
async function collection<T>(
  folder: string,
  name: string,
  schema: z.ZodType<T>,
) {
  const data = await readFile(join(folder, name + ".json"), "utf8");
  return parseExport(data).map((row) => schema.parse(row));
}
export async function readUpload(folder: string, name: string, max: number) {
  if (!name || /[\\/]/.test(name) || name === ".." || name === ".")
    throw Error("Invalid upload filename");
  const root = join(folder, "uploads");
  if (!(await lstat(root)).isDirectory())
    throw Error("Invalid uploads directory");
  const path = join(root, name);
  const stat = await lstat(path);
  if (!stat.isFile() || stat.size > max) throw Error("Invalid upload file");
  return readFile(path);
}
function https(...values: string[]) {
  return (
    values.find(
      (value) => z.url({ protocol: /^https$/ }).safeParse(value).success,
    ) ?? ""
  );
}

export async function importLegacy(
  client: PoolClient,
  folder: string,
  options: { apply: boolean; profile: boolean },
) {
  const users = await collection(folder, "users", user);
  const jobs = await collection(folder, "experiences", exp);
  const projects = await collection(folder, "projects", project);
  const messages = await collection(folder, "messages", message);
  if (users.length !== 1) throw Error("Expected exactly one profile");
  const u = users[0];
  const report = {
    profile: 0,
    projects: 0,
    messages: 0,
    cvs: 0,
    images: 0,
    skipped: 0,
  };
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(99190)");
    async function claim(source: string) {
      const result = await client.query(
        "INSERT INTO legacy_imports(source) VALUES($1) ON CONFLICT DO NOTHING",
        [source],
      );
      if (!result.rowCount) report.skipped++;
      return !!result.rowCount;
    }
    const media = new Map<string, string>();
    async function image(url: string) {
      if (!url) return null;
      const file = decodeURIComponent(
        basename(new URL(url, "https://legacy.invalid").pathname),
      );
      if (media.has(file)) return media.get(file);
      const key = "photo:" + file;
      const row = (
        await client.query(
          "SELECT target FROM legacy_imports WHERE source=$1",
          [key],
        )
      ).rows[0];
      if (row) return row.target as string;
      const bytes = await optimize(await readUpload(folder, file, 5242880));
      const target = (
        await client.query(
          "INSERT INTO media(label,bytes) VALUES ($1,$2) RETURNING id",
          [file.slice(0, 120), bytes],
        )
      ).rows[0].id as string;
      await client.query(
        "INSERT INTO legacy_imports(source,target) VALUES($1,$2)",
        [key, target],
      );
      report.images++;
      media.set(file, target);
      return target;
    }
    if (options.profile && (await claim("profile"))) {
      const avatar = await image(u.avatar);
      const info = profileSchema.parse({
        name: [u.firstname, u.lastname].filter(Boolean).join(" ") || u.nickname,
        role: u.jobs || "Developer",
        bio: u.another || u.nickname || u.firstname,
        github: https(u.contact?.github || ""),
        avatar,
        experience: jobs
          .map((j) =>
            [
              [j.title, j.company, j.duration].filter(Boolean).join(" · "),
              j.description,
              ...j.achievements,
            ]
              .filter(Boolean)
              .join("\n"),
          )
          .join("\n\n"),
      });
      await client.query(
        "UPDATE profile SET name=$1,role=$2,bio=$3,github=$4,experience=$5,avatar=$6 WHERE id=1",
        [
          info.name,
          info.role,
          info.bio,
          info.github,
          info.experience,
          info.avatar,
        ],
      );
      report.profile++;
    }
    for (const cv of u.cvs) {
      if (!(await claim("cv:" + cv.filename))) continue;
      const bytes = await readUpload(folder, cv.filename, 10485760);
      if (
        !validFile(cv.filename, bytes.length) ||
        !cv.filename.toLowerCase().endsWith(".pdf") ||
        bytes.subarray(0, 5).toString() !== "%PDF-"
      )
        throw Error("Invalid CV");
      await client.query(
        "INSERT INTO assets(name,bytes,size) VALUES ($1,$2,$3)",
        [cv.filename, bytes, bytes.length],
      );
      report.cvs++;
    }
    for (const p of projects) {
      if (!(await claim("project:" + p._id))) continue;
      const images = Object.values(p.images || {}).filter(Boolean);
      const cover = await image(images[0] || "");
      for (const url of images.slice(1)) await image(url);
      const entry = entrySchema.parse({
        section: "projects",
        slug: "legacy-" + p._id.toLowerCase(),
        title: p.name,
        tag: p.type || "Project",
        summary: p.maindesc || p.name,
        body:
          [
            p.maindesc,
            ...p.subdesc.flatMap((d) => [d.desc, d.content]),
            p.another,
          ]
            .filter(Boolean)
            .join("\n\n") || p.name,
        url: https(p.deployed, p.source),
        cover,
      });
      await client.query(
        "INSERT INTO entries(section,slug,title,tag,summary,body,url,cover) VALUES ('projects',$1,$2,$3,$4,$5,$6,$7)",
        [
          entry.slug,
          entry.title,
          entry.tag,
          entry.summary,
          entry.body,
          entry.url,
          entry.cover,
        ],
      );
      report.projects++;
    }
    for (const m of messages) {
      if (!(await claim("message:" + m._id))) continue;
      const msg = contactSchema.parse({
        name: m.name,
        email: m.email,
        body: [m.subject, m.message].filter(Boolean).join("\n"),
      });
      await client.query(
        "INSERT INTO messages(name,email,body,created) VALUES ($1,$2,$3,COALESCE($4::timestamptz,now()))",
        [msg.name, msg.email, msg.body, m.createdAt],
      );
      report.messages++;
    }
    await client.query(options.apply ? "COMMIT" : "ROLLBACK");
    return report;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}
