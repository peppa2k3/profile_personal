import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, ownerEmail } from "./auth";
export async function requireOwner() {
  const session = await auth().api.getSession({ headers: await headers() });
  if (!session || session.user.email !== ownerEmail()) redirect("/admin/login");
  return session.user;
}
