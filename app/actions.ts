"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, ownerEmail } from "@/lib/auth";
import { requireOwner } from "@/lib/owner";
import { notify } from "@/lib/notifications";
import { after } from "next/server";
import { db, media, entries, profile, assets, messages, allow } from "@/lib/db";
import {
  profileSchema,
  entrySchema,
  contactSchema,
  validFile,
  hashToken,
} from "@/lib/validation";
import { and, eq, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { z } from "zod";

export async function login(data: FormData) {
  if (!(await allow("login", 10))) redirect("/admin/login?error=limit");
  const password = String(data.get("password"));
  const email = String(data.get("email")).trim().toLowerCase();
  if (email !== ownerEmail() || password.length > 128)
    redirect("/admin/login?error=login");
  let challenge = false;
  try {
    const response = await auth().api.signInEmail({
      body: { email, password },
      headers: await headers(),
    });
    challenge =
      "twoFactorRedirect" in response && Boolean(response.twoFactorRedirect);
  } catch {
    redirect("/admin/login?error=login");
  }
  redirect(challenge ? "/admin/verify" : "/admin");
}
export async function logout() {
  await auth().api.signOut({ headers: await headers() });
  redirect("/admin/login");
}
export async function contact(data: FormData) {
  const result = contactSchema.safeParse(Object.fromEntries(data));
  if (!result.success || data.get("website"))
    redirect("/contact?status=invalid");
  if (!(await allow("contact", 5))) redirect("/contact?status=limit");
  const [message] = await db
    .insert(messages)
    .values(result.data)
    .returning({ id: messages.id });
  if (process.env.SMTP_HOST) after(() => notify(message.id));
  redirect("/contact?status=sent");
}
function back(tab: string, status = "saved"): never {
  redirect("/admin?tab=" + tab + "&status=" + status);
}
export async function saveProfile(data: FormData) {
  await requireOwner();
  const result = profileSchema.safeParse(Object.fromEntries(data));
  if (!result.success) back("profile", "invalid");
  await db.update(profile).set(result.data).where(eq(profile.id, 1));
  back("profile");
}
export async function saveEntry(data: FormData) {
  await requireOwner();
  const result = entrySchema.safeParse(Object.fromEntries(data));
  if (!result.success) back("entries", "invalid");
  const id = data.get("id");
  try {
    const ok = await db.transaction(async (tx) => {
      if (id) {
        const saved = await tx
          .update(entries)
          .set({ ...result.data, updated: new Date() })
          .where(
            and(
              eq(entries.id, z.uuid().parse(id)),
              eq(entries.revision, Number(data.get("revision"))),
            ),
          )
          .returning({ id: entries.id });
        if (!saved.length) return false;
      } else await tx.insert(entries).values(result.data);
      await tx.execute(
        sql`DELETE FROM working_copies WHERE slot=${id || "new"}`,
      );
      return true;
    });
    if (!ok) back("entries", "conflict");
  } catch (error) {
    if (
      error instanceof Error &&
      (error.cause as { code?: string })?.code === "23505"
    )
      back("entries", "duplicate");
    throw error;
  }
  back("entries");
}
export async function remove(data: FormData) {
  await requireOwner();
  const tab = z
    .enum(["entries", "files", "messages", "media"])
    .parse(data.get("tab"));
  const table = { entries, files: assets, messages, media }[tab];
  await db.delete(table).where(eq(table.id, z.uuid().parse(data.get("id"))));
  back(tab);
}
export async function upload(data: FormData) {
  await requireOwner();
  const file = data.get("file");
  if (!(file instanceof File) || !validFile(file.name, file.size))
    back("files", "invalid");
  await db.insert(assets).values({
    name: file.name,
    size: file.size,
    bytes: Buffer.from(await file.arrayBuffer()),
  });
  back("files");
}
export async function manage(data: FormData) {
  await requireOwner();
  const id = z.uuid().parse(data.get("id"));
  const op = z
    .enum(["private", "public", "cv", "share", "revoke"])
    .parse(data.get("op"));
  const match = eq(assets.id, id);
  if (op === "share") {
    const token = randomBytes(32).toString("hex");
    await db
      .update(assets)
      .set({
        digest: hashToken(token),
        expires: sql`now()+interval '24 hours'`,
      })
      .where(match);
    return { url: process.env.SITE_URL + "/s/" + token };
  }
  if (op === "cv") {
    await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(99189)`);
      const [file] = await tx
        .select({
          name: assets.name,
          pdf: sql<boolean>`substring(${assets.bytes} from 1 for 5)=convert_to('%PDF-','UTF8')`,
        })
        .from(assets)
        .where(match)
        .for("update");
      if (!file?.pdf || !file.name.toLowerCase().endsWith(".pdf"))
        back("files", "invalid");
      await tx
        .update(assets)
        .set({ cv: false, listed: false, digest: null, expires: null })
        .where(eq(assets.cv, true));
      await tx
        .update(assets)
        .set({ cv: true, listed: true, activated: new Date() })
        .where(match);
    });
  } else {
    const values =
      op === "public"
        ? { listed: true }
        : op === "private"
          ? { listed: false, cv: false, digest: null, expires: null }
          : { digest: null, expires: null };
    await db.update(assets).set(values).where(match);
  }
  back("files");
}

export async function retryNotification(data: FormData) {
  await requireOwner();
  const id = z.uuid().parse(data.get("id"));
  await notify(id);
  back("messages");
}

export async function restoreCV(data: FormData) {
  data.set("op", "cv");
  await manage(data);
}
