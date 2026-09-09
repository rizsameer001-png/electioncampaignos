// prisma/seed.js
/**
 * Prisma Seed Script
 * Invoked via `npx prisma db seed` or `npm run prisma:seed`
 */

import pkgPrisma from '@prisma/client';
const { PrismaClient } = pkgPrisma;
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

const connectionString = process.env.DATABASE_URL;
const pool = new pg.Pool({
  connectionString,
  ssl: connectionString?.includes('sslmode=disable') ? false : { rejectUnauthorized: false }
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 [Prisma Seed] Seeding database via Prisma Client...');

  const defaultPassword = 'Password@123';
  const passwordHash = bcrypt.hashSync(defaultPassword, 10);

  // 1. Upsert Roles
  const roles = [
    { id: 1, code: 'super_admin', name: 'Super Admin HQ', description: 'Full system control across all campaigns', permissions: ['all', 'manage_system', 'manage_candidates', 'view_audit_logs'] },
    { id: 2, code: 'admin', name: 'Campaign Admin', description: 'Manages candidate campaign operations, volunteers, and budget', permissions: ['manage_campaign', 'manage_volunteers', 'manage_booths', 'view_financials'] },
    { id: 3, code: 'candidate', name: 'Candidate', description: 'Views analytics, speeches, strategy insights, and public sentiment', permissions: ['view_analytics', 'generate_speech', 'view_strategy', 'readiness_score'] },
    { id: 4, code: 'volunteer', name: 'Ground Volunteer', description: 'Ground booth worker updating voter responses and tasks', permissions: ['update_voters', 'complete_tasks', 'check_in_gps'] },
    { id: 5, code: 'public', name: 'Public Citizen / Supporter', description: 'Access to candidate manifesto, public updates, and feedback', permissions: ['view_public', 'submit_lead'] }
  ];

  for (const r of roles) {
    await prisma.role.upsert({
      where: { id: r.id },
      update: { name: r.name, description: r.description, permissions: r.permissions },
      create: { id: r.id, code: r.code, name: r.name, description: r.description, permissions: r.permissions }
    });
  }
  console.log('✅ Roles synchronized.');

  // 2. Upsert Users
  const users = [
    {
      name: 'Super Admin HQ',
      email: 'superadmin@aielection.in',
      phone: '+919876543210',
      role: 'super_admin',
      roleId: 1,
      constituencyName: 'National HQ',
      partyAffiliation: 'Non-Partisan System Admin',
      userCode: 'SA-001'
    },
    {
      name: 'Rajesh Sharma (Admin)',
      email: 'admin@aielection.in',
      phone: '+919876543211',
      role: 'admin',
      roleId: 2,
      constituencyName: 'Varanasi',
      partyAffiliation: 'Independent / Progressive Front',
      userCode: 'ADM-001'
    },
    {
      name: 'Amit Verma (Admin)',
      email: 'amit.v@election.in',
      phone: '+919876543212',
      role: 'admin',
      roleId: 2,
      constituencyName: 'Varanasi',
      partyAffiliation: 'Independent / Progressive Front',
      userCode: 'ADM-002'
    },
    {
      name: 'Vikram Malhotra (General Admin)',
      email: 'vikram.m@election.in',
      phone: '+919876543213',
      role: 'admin',
      roleId: 2,
      constituencyName: 'Varanasi',
      partyAffiliation: 'Independent / Progressive Front',
      userCode: 'ADM-003'
    },
    {
      name: 'Dr. Ananya Verma',
      email: 'ananya.verma@campaign.in',
      phone: '+919811223344',
      role: 'candidate',
      roleId: 3,
      constituencyName: 'Varanasi',
      partyAffiliation: 'Independent / Progressive Front',
      userCode: 'CAND-001'
    },
    {
      name: 'Aarav Kumar',
      email: 'aarav.vns@volunteers.in',
      phone: '+919988776655',
      role: 'volunteer',
      roleId: 4,
      constituencyName: 'Varanasi',
      partyAffiliation: 'Independent / Progressive Front',
      userCode: 'VOL-001'
    },
    {
      name: 'Priya Sharma',
      email: 'priya.s@volunteers.in',
      phone: '+919876512345',
      role: 'volunteer',
      roleId: 4,
      constituencyName: 'Varanasi',
      partyAffiliation: 'Independent / Progressive Front',
      userCode: 'VOL-002'
    },
    {
      name: 'Mohd. Salim Ansari',
      email: 'salim.weaver@volunteers.in',
      phone: '+919123456789',
      role: 'volunteer',
      roleId: 4,
      constituencyName: 'Varanasi',
      partyAffiliation: 'Independent / Progressive Front',
      userCode: 'VOL-003'
    },
    {
      name: 'Vikram Singh',
      email: 'vikram.singh@volunteers.in',
      phone: '+919415099887',
      role: 'volunteer',
      roleId: 4,
      constituencyName: 'Varanasi',
      partyAffiliation: 'Independent / Progressive Front',
      userCode: 'VOL-004'
    },
    {
      name: 'Sunita Meena',
      email: 'sunita.m@volunteers.in',
      phone: '+919811234567',
      role: 'volunteer',
      roleId: 4,
      constituencyName: 'Varanasi',
      partyAffiliation: 'Independent / Progressive Front',
      userCode: 'VOL-005'
    },
    {
      name: 'Citizen Demo User',
      email: 'public@aielection.in',
      phone: '+919900112233',
      role: 'public',
      roleId: 5,
      constituencyName: 'Varanasi',
      partyAffiliation: 'None',
      userCode: 'PUB-001'
    }
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        phone: u.phone,
        role: u.role,
        roleId: u.roleId,
        constituencyName: u.constituencyName,
        partyAffiliation: u.partyAffiliation,
        status: 'active',
        userCode: u.userCode,
        passwordHash: passwordHash
      },
      create: {
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        roleId: u.roleId,
        constituencyName: u.constituencyName,
        partyAffiliation: u.partyAffiliation,
        status: 'active',
        userCode: u.userCode,
        passwordHash: passwordHash
      }
    });
  }

  const count = await prisma.user.count();
  console.log(`✅ [Prisma Seed] Users seeded/verified successfully. Total user count: ${count}`);
}

main()
  .catch((e) => {
    console.error('❌ Prisma Seed Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
