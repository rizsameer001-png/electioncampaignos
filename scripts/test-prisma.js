import pkgPrisma from '@prisma/client';
const { PrismaClient } = pkgPrisma;
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL;
const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Testing Prisma connection to Neon PostgreSQL via @prisma/adapter-pg...');

  // Test User
  const usersCount = await prisma.user.count();
  console.log(`Current Users count in Neon DB: ${usersCount}`);

  // Test Constituency
  const constituenciesCount = await prisma.constituency.count();
  console.log(`Current Constituencies count in Neon DB: ${constituenciesCount}`);

  // Test Project
  const projectsCount = await prisma.project.count();
  console.log(`Current Projects count in Neon DB: ${projectsCount}`);

  // Upsert a test project to verify write operation
  const testProject = await prisma.project.upsert({
    where: { id: 1 },
    update: { title: 'Election Campaign Master Project 2026' },
    create: {
      id: 1,
      title: 'Election Campaign Master Project 2026',
      description: 'Central campaign management project stored in Neon PostgreSQL',
      status: 'Active',
      category: 'Electoral Campaign',
      budget: 500000.00
    }
  });

  console.log('Successfully upserted Project record via Prisma Client:', testProject);
}

main()
  .catch((e) => {
    console.error('Prisma Test Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
