import 'dotenv/config';
import { PrismaNeon } from '@prisma/adapter-neon';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// ... rest of your seed code stays the same

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL || 'superadmin@stockmaster.local';
  const password = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin123!';

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Super admin already exists: ${email}`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const superAdmin = await prisma.user.create({
    data: {
      fullName: 'Super Administrator',
      email,
      passwordHash,
      role: 'SUPER_ADMIN',
      businessId: null,
      branchId: null,
    },
  });

  console.log(`✅ Super admin created: ${superAdmin.email}`);
  console.log(`   Password: ${password}`);
  console.log(`   Change this immediately after first login.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());