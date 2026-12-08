import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  currentUser,
  endSession,
  hashPassword,
  requireUser,
  startSession,
  verifyPassword,
  type SessionUser,
} from "@/server/auth.server";
import { db, pgCode } from "@/server/db.server";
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
    const sql = db();
    const rows = await sql`
      select id, password_hash from users where lower(email) = ${data.email}`;
    const row = rows[0] as { id: string; password_hash: string } | undefined;
    // Same message for an unknown email and a wrong password, so the form
    // cannot be used to discover which emails have accounts.
    if (!row || !(await verifyPassword(data.password, row.password_hash))) {
      throw new Error("Invalid email or password.");
    }
    await startSession(row.id);
    const roles = await sql`
      select 1 from user_roles where user_id = ${row.id} and role = 'admin'`;
    return { id: row.id, email: data.email, isAdmin: roles.length > 0 };
  });

export const signUp = createServerFn({ method: "POST" })
  .validator(validate(registration))
  .handler(async ({ data }): Promise<SessionUser> => {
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
        throw new Error("An account with this email already exists. Try signing in.");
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

/** Bootstrap: the first signed-in user can claim admin while no admin exists. */
export const claimAdmin = createServerFn({ method: "POST" }).handler(async (): Promise<boolean> => {
  const user = await requireUser();
  const sql = db();
  const inserted = await sql`
    insert into user_roles (user_id, role)
    select ${user.id}, 'admin'
    where not exists (select 1 from user_roles where role = 'admin')
    on conflict do nothing
    returning id`;
  return inserted.length > 0;
});
