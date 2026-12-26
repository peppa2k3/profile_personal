import { picture } from "@/lib/media";
export async function GET(
  _: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  return picture((await ctx.params).id, false);
}
