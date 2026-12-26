import { z } from "zod";
export const tagsSchema = z
  .string()
  .max(400)
  .default("")
  .transform((text) => [
    ...new Set(
      text
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    ),
  ])
  .pipe(z.array(z.string().max(32)).max(10));

// Datetime-local values always represent the editorial calendar in Vietnam.
export function localTime(date: Date | null) {
  return date
    ? new Date(date.getTime() + 7 * 3600000).toISOString().slice(0, 16)
    : "";
}
export const dateSchema = z
  .string()
  .default("")
  .transform((value, ctx) => {
    if (!value) return null;
    const date = new Date(value + ":00+07:00");
    if (!Number.isFinite(date.getTime()) || localTime(date) !== value) {
      ctx.addIssue({ code: "custom", message: "Ngày giờ không hợp lệ" });
      return z.NEVER;
    }
    return date;
  });
export const draftFields = z.object({
  section: z.enum(["projects", "blog"]),
  slug: z.string().max(96),
  title: z.string().max(140),
  tag: z.string().max(32),
  tags: z.string().max(400),
  summary: z.string().max(300),
  body: z.string().max(50000),
  url: z.string().max(1024),
  cover: z.union([z.uuid(), z.literal("")]),
  format: z.enum(["markdown", "plain"]),
  publishAt: z.string().max(20),
  published: z.literal("on").optional(),
});
export type Draft = z.infer<typeof draftFields>;
export type Repository = {
  id: number;
  fullName: string;
  language: string | null;
  stars: number;
  forks: number;
  refreshed: string;
};
