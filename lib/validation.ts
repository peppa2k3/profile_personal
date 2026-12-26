import { tagsSchema, dateSchema } from "./content";
import { z } from "zod";
import { createHash } from "node:crypto";
const field = (max: number) => z.string().trim().min(1).max(max);
const link = z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(1024)]);
const image = z
  .union([z.uuid(), z.literal("")])
  .optional()
  .transform((id) => id || null);
export const profileSchema = z.object({
  name: field(64),
  role: field(90),
  bio: field(800),
  experience: z.string().trim().max(4000),
  github: link,
  avatar: image,
});
export const entrySchema = z
  .object({
    section: z.enum(["projects", "blog"]),
    slug: field(96).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: field(140),
    tag: field(32),
    summary: field(300),
    body: field(50000),
    url: link,
    cover: image,
    tags: tagsSchema,
    publishAt: dateSchema,
    format: z.enum(["plain", "markdown"]).default("plain"),
    published: z.literal("on").optional().transform(Boolean),
  })
  .transform(({ format, published, publishAt, ...entry }) => ({
    ...entry,
    markdown: format === "markdown",
    publishAt: published ? publishAt : null,
    published: published && !publishAt,
  }));
export const contactSchema = z.object({
  name: field(80),
  email: z.email().max(254),
  body: field(3000),
});
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export function validFile(name: string, size: number) {
  return (
    size > 0 &&
    size <= 10 * 1024 * 1024 &&
    name.length <= 160 &&
    !/[/\\\x00-\x1f]/.test(name) &&
    /\.(pdf|zip|txt|png|jpe?g|webp|docx|xlsx|pptx)$/i.test(name)
  );
}
