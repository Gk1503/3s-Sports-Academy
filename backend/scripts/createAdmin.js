/**
 * Creates the first administrator account.
 *   ADMIN_USERNAME=... ADMIN_NAME=... [ADMIN_EMAIL=...] [ADMIN_PASSWORD=...] npm run create-admin
 * Without ADMIN_PASSWORD a temporary password is generated and must be changed at first login.
 * Refuses to run if an active admin already exists (pass --force to add another).
 */
import readline from 'node:readline/promises';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/index.js';
import { createAccount } from '../controllers/users.controller.js';
import { password as passwordSchema, username as usernameSchema } from '../validators/auth.validators.js';

async function ask(rl, q, fallback) {
  if (fallback) return fallback;
  return (await rl.question(q)).trim();
}

async function main() {
  await connectDB();
  if (!process.argv.includes('--force') && (await User.exists({ role: 'admin', isActive: true }))) {
    console.error('An active administrator already exists. Use the portal to add users, or pass --force.');
    process.exitCode = 1;
    return;
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const name = await ask(rl, 'Full name: ', process.env.ADMIN_NAME);
  const username = usernameSchema.parse(await ask(rl, 'Username: ', process.env.ADMIN_USERNAME));
  const email = (await ask(rl, 'Email (optional): ', process.env.ADMIN_EMAIL ?? ' ')).trim() || undefined;
  rl.close();
  const pw = process.env.ADMIN_PASSWORD ? passwordSchema.parse(process.env.ADMIN_PASSWORD) : undefined;
  const { user, tempPassword } = await createAccount({ name, username, email, role: 'admin', password: pw });
  console.log(`\nAdministrator "${user.username}" created.`);
  if (tempPassword) console.log(`Temporary password: ${tempPassword}\nYou will be asked to change it after signing in.`);
}

main()
  .catch((err) => {
    console.error(err.issues ? err.issues.map((e) => e.message).join('\n') : err.message);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
