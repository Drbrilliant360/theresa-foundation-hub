// Gives an existing account the admin role. The account must already be
// registered on the site. Run with: npm run admin:grant -- person@example.org
import { neon } from "@neondatabase/serverless";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: npm run admin:grant -- person@example.org");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Put it in .env.local (see .env.example).");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
const users = await sql`select id from users where lower(email) = ${email}`;
if (!users.length) {
  console.error(`No account found for ${email}. Register on the site first, then run this again.`);
  process.exit(1);
}
await sql`
  insert into user_roles (user_id, role) values (${users[0].id}, 'admin')
  on conflict do nothing`;
console.log(`${email} is now an administrator.`);
