import { twoFactor } from "better-auth/plugins/two-factor";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { pool } from "./db";
import { z } from "zod";

export function ownerEmail() {
  return z.email().parse(process.env.OWNER_EMAIL).toLowerCase();
}
export function makeAuth(bootstrap = false) {
  const baseURL = z.url().parse(process.env.SITE_URL);
  return betterAuth({
    baseURL,
    secret: z.string().min(32).parse(process.env.BETTER_AUTH_SECRET),
    database: pool,
    emailAndPassword: {
      enabled: true,
      disableSignUp: !bootstrap,
      minPasswordLength: 14,
    },
    session: { expiresIn: 60 * 60 * 12, disableSessionRefresh: true },
    plugins: [
      twoFactor({ issuer: "Personal Platform" }),
      ...(bootstrap ? [] : [nextCookies()]),
    ],
  });
}
let instance: ReturnType<typeof makeAuth> | undefined;
export function auth() {
  return (instance ??= makeAuth());
}
