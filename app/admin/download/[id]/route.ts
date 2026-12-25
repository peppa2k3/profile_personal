import { download } from "@/lib/download";
export async function GET(
  _: Request,
  context: { params: Promise<{ id: string }> },
) {
  return download("owner", (await context.params).id);
}
