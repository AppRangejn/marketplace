import { config } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '../../generated/prisma/client.js';

config({ path: ['.env', '../.env'], quiet: true });

const MIN_PASSWORD_LENGTH = 8;

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log(
      '[seed] SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set — skipping',
    );
    return;
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `SEED_ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters`,
    );
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      console.log(`[seed] admin ${email} already exists — nothing to do`);
      return;
    }
    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
    await prisma.user.create({
      data: {
        email,
        name: 'Administrator',
        role: Role.ADMIN,
        passwordHash: await bcrypt.hash(password, saltRounds),
      },
    });
    console.log(`[seed] admin ${email} created`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[seed] failed', err);
  process.exit(1);
});
