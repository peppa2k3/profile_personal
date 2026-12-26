import nodemailer from "nodemailer";
import { pool } from "./db";
import { ownerEmail } from "./auth";

export async function notify(id: string) {
  if (!process.env.SMTP_HOST) return;
  const claim = await pool.query(
    "UPDATE messages SET delivery='pending' WHERE id=$1 AND delivery IN ('off','failed') RETURNING id",
    [id],
  );
  if (!claim.rowCount) return;
  let sent = false;
  try {
    const port = Number(process.env.SMTP_PORT || 587);
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: true,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
        : undefined,
    });
    const owner = ownerEmail();
    await transport.sendMail({
      from: process.env.SMTP_FROM || owner,
      to: owner,
      subject: "Personal Platform · Tin nhắn mới",
      text:
        "Có tin nhắn mới trong hộp thư quản trị.\n" +
        process.env.SITE_URL +
        "/admin?tab=messages",
    });
    sent = true;
  } catch {
    console.warn("Contact notification failed");
  }
  await pool.query("UPDATE messages SET delivery=$2 WHERE id=$1", [
    id,
    sent ? "sent" : "failed",
  ]);
}
