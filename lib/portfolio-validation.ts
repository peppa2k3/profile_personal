import { z } from "zod";
const text = (max: number) => z.string().trim().max(max).default("");
const link = z.union([z.literal(""), z.url({protocol: /^https$/}).max(1024)]).default("");
const optionalId = z.union([z.literal(""), z.uuid()]).default("").transform(id => id || null);
export const kinds = ["skill", "experience", "certificate"] as const;
export const kindSchema = z.enum(kinds);
export const itemSchema = z.object({
  kind: kindSchema, title: z.string().trim().min(1).max(120),
  subtitle: text(120), description: text(2000), period: text(100), url: link,
  image: optionalId, attachment: optionalId,
  published: z.literal("on").optional().transform(Boolean),
  position: z.coerce.number().int().min(0).max(9999).default(0),
});
export const projectStatuses = ["active","completed","prototype","archived"] as const;
export const projectSchema = z.object({
  entry: z.uuid(), role: text(120), status: z.enum(projectStatuses),
  challenge: text(2000), solution: text(4000), outcome: text(2000),
  repo: link, demo: link, featured: z.literal("on").optional().transform(Boolean),
  gallery: z.array(z.uuid()).max(12).transform(items => [...new Set(items)]),
  attachments: z.array(z.uuid()).max(12).transform(items => [...new Set(items)]),
});
export const assetMetaSchema = z.object({
  id: z.uuid(), title: text(160), description: text(1000), category: text(80),
});
export const statusNames: Record<typeof projectStatuses[number], string> = {
  active:"Đang phát triển", completed:"Hoàn thành", prototype:"Nguyên mẫu", archived:"Lưu trữ",
};
