import { download } from "@/lib/download";
export async function GET(
  _: Request,
  context: { params: Promise<{ id: string }> },
) {
  return download("link", (await context.params).id);
}
