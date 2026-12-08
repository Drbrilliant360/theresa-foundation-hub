import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  currentUser,
  endSession,
  hashPassword,
  startSession,
  verifyDummyPassword,
  verifyPassword,
  type SessionUser,
} from "@/server/auth.server";
import { db, pgCode } from "@/server/db.server";
import { clientIp, rateLimit } from "@/server/rate-limit.server";
import { PublicError } from "@/lib/errors";
import { validate } from "./validate";

export type { SessionUser };

const credentials = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  password: z.string().min(1, "Enter your password").max(200),
});

const registration = credentials.extend({
  password: z.string().min(8, "Use at least 8 characters").max(200),
  full_name: z.string().trim().min(1, "Enter your name").max(120),
});

export const getSession = createServerFn({ method: "GET" }).handler(
  async (): Promise<SessionUser | null> => currentUser(),
);

export const signIn = createServerFn({ method: "POST" })
  .validator(validate(credentials))
  .handler(async ({ data }): Promise<SessionUser> => {
    // Slow down password guessing: per account and per network address.
    await rateLimit("sign-in-email", data.email, 10, 15 * 60);
    await rateLimit("sign-in-ip", clientIp(), 40, 15 * 60);
    const sql = db();
    const rows = await sql`
      select id, password_hash from users where lower(email) = ${data.email}`;
    const row = rows[0] as { id: string; password_hash: string } | undefined;
    // Same message and same work for an unknown email and a wrong password,
    // so the form cannot be used to discover which emails have accounts.
    const valid = row
      ? await verifyPassword(data.password, row.password_hash)
      : (await verifyDummyPassword(data.password), false);
    if (!row || !valid) {
      throw new PublicError("Invalid email or password.");
    }
    await startSession(row.id);
    const roles = await sql`
      select 1 from user_roles where user_id = ${row.id} and role = 'admin'`;
    return { id: row.id, email: data.email, isAdmin: roles.length > 0 };
  });

export const signUp = createServerFn({ method: "POST" })
  .validator(validate(registration))
  .handler(async ({ data }): Promise<SessionUser> => {
    await rateLimit("sign-up-ip", clientIp(), 5, 60 * 60);
    const sql = db();
    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(data.password);
    try {
      await sql.transaction([
        sql`insert into users (id, email, password_hash) values (${id}, ${data.email}, ${passwordHash})`,
        sql`insert into profiles (id, full_name, email) values (${id}, ${data.full_name}, ${data.email})`,
        sql`insert into user_roles (user_id, role) values (${id}, 'donor')`,
      ]);
    } catch (error) {
      if (pgCode(error) === "23505") {
        throw new PublicError("An account with this email already exists. Try signing in.");
      }
      throw error;
    }
    await startSession(id);
    return { id, email: data.email, isAdmin: false };
  });

export const signOutSession = createServerFn({ method: "POST" }).handler(async () => {
  await endSession();
  return { ok: true };
});
