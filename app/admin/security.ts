"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { requireOwner } from "@/lib/owner";
import { auth } from "@/lib/auth";
import { allow } from "@/lib/db";

export async function enroll(data: FormData) {
  const user = await requireOwner();
  if (user.twoFactorEnabled || !(await allow("otp", 8))) return null;
  try {
    const setup = await auth().api.enableTwoFactor({
      headers: await headers(),
      body: { password: String(data.get("password")) },
    });
    if (setup.method !== "totp") return null;
    await auth().api.revokeOtherSessions({ headers: await headers() });
    return {
      qr: await QRCode.toDataURL(setup.totpURI, { width: 240 }),
      codes: setup.backupCodes,
      secret: new URL(setup.totpURI).searchParams.get("secret")!,
    };
  } catch {
    return null;
  }
}
export async function confirmEnrollment(data: FormData) {
  const user = await requireOwner();
  if (user.twoFactorEnabled || !(await allow("otp", 8))) return false;

  try {
    await auth().api.verifyTOTP({
      headers: await headers(),
      body: { code: String(data.get("code")).trim() },
    });
  } catch {
    return false;
  }
  redirect("/admin?tab=security&status=saved");
}
export async function disable(data: FormData) {
  await requireOwner();
  if (!(await allow("otp", 8))) redirect("/admin?tab=security&status=invalid");
  try {
    await auth().api.disableTwoFactor({
      headers: await headers(),
      body: { password: String(data.get("password")) },
    });
  } catch {
    redirect("/admin?tab=security&status=invalid");
  }
  redirect("/admin?tab=security&status=saved");
}
export async function verify(data: FormData) {
  if (!(await allow("otp", 8))) redirect("/admin/verify?error=limit");
  const code = String(data.get("code")).trim();
  try {
    const input = { headers: await headers(), body: { code } };
    if (data.get("backup")) await auth().api.verifyBackupCode(input);
    else await auth().api.verifyTOTP(input);
  } catch {
    redirect("/admin/verify?error=invalid");
  }
  redirect("/admin");
}
