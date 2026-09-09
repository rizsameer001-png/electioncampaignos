# AI Election Campaign OS - Application & Database Migration User Manual

A complete guide to deploying, running, and migrating the **AI Election Campaign OS** across any platform (Local Machine, Docker, Linux VM, Cloud Run, AWS, Neon, Supabase, or Self-Hosted PostgreSQL).

---

## 1. Quick Start & Prerequisites

### 1.1 System Requirements
- **Node.js**: v18.x, v20.x, or v22.x (Recommended: v20 LTS or v22)
- **Database**: PostgreSQL 14+ (Compatible with Neon Serverless, AWS RDS, Supabase, Cloud SQL, or local PostgreSQL)
- **Package Manager**: `npm` (v9+) or `pnpm` / `bun`

### 1.2 Environment Variables Setup
Create a `.env` file in the root directory (based on `.env.example`):

```env
# Server Port (Default is 3000)
PORT=3000
NODE_ENV=development

# PostgreSQL Connection String (Supports SSL & Serverless Poolers)
DATABASE_URL="postgresql://username:password@your-postgres-host:5432/dbname?sslmode=require"

# Optional Gemini API Key for AI Speech & Intelligence Generation
GEMINI_API_KEY="your-gemini-api-key"

# JWT Secret for Session & API Token Signing
JWT_SECRET="electoral_campaign_super_secret_jwt_key_2026"
```

---

## 2. One-Command Database Migration & Seeding

The platform provides dual migration pathways: **Direct Idempotent PostgreSQL Scripts** and **Prisma ORM**.

### Option A: Complete Database Sync & Seed (Recommended)
This runs the master migration pipeline that guarantees all **89 relational tables** are created, indexes applied, and default seed records populated for all roles, constituencies, campaigns, and CMS data:

```bash
# Test DB connectivity first
npm run test:db

# Run full master sync, table creation & idempotent seeding
npm run db:sync
```

> **What `npm run db:sync` does:**
> 1. Connects to `DATABASE_URL` with SSL connection pooling.
> 2. Creates all 89 core tables if not already present.
> 3. Enforces multi-tenant foreign keys, unique constraints, and indexes.
> 4. Idempotently seeds Superadmin, Campaign Admins, Candidates, Volunteers, and Public users.
> 5. Populates Phase 2/3 operational tables (Voter rolls, booths, teams, telemetry, CMS pages, expense limits).

### Option B: Prisma ORM Workflow
The repository includes a typed Prisma schema in `prisma/schema.prisma` configured via `prisma.config.ts` and seeded via `prisma/seed.js`.

```bash
# 1. Generate Prisma Client bindings
npm run prisma:generate

# 2. Push schema definitions to PostgreSQL
npm run prisma:push

# 3. Seed users, roles & base models via Prisma
npx prisma db seed
# Or: npm run prisma:seed

# 4. Verify Prisma connection & write capability
node scripts/test-prisma.js
```

### Option C: Instant Users & Passwords Seed
If you only need to populate or reset users and ensure bcrypt passwords for all roles:
```bash
npm run db:seed:users
```

---

## 3. Role-Based Login Credentials & Access Matrix

All pre-seeded accounts have the standard default password: **`Password@123`**.  
Authentication uses bcrypt hashing with automatic legacy upgrade on first sign-in.

| Role | Email | Password | Primary Scope & Access |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `superadmin@aielection.in` | `Password@123` | **Full Platform HQ**: Multi-tenant candidate approvals, system settings, global analytics, electoral master database, role configuration. |
| **Campaign Admin** | `admin@aielection.in` | `Password@123` | **War Room Operations**: Team management, booth manager assignments, budget allocations, volunteer approvals, campaign rallies. |
| **Candidate** | `ananya.verma@campaign.in` | `Password@123` | **Candidate Command Center**: Live 6-pillar telemetry (Volunteer Force, Voter Outreach, Events, Task Execution, Team Attendance, Velocity Score). |
| **Volunteer (Worker)** | `aarav.vns@volunteers.in` | `Password@123` | **Mobile Field Operations**: Polling booth voter roll, door-to-door canvassing, attendance check-in, GPS telemetry, surveys. |
| **Alternate Admin** | `amit.v@election.in` | `Password@123` | Ground campaign coordinator account. |
| **Alternate Volunteer**| `priya.s@volunteers.in` | `Password@123` | Booth 143 field coordinator account. |
| **Public User** | `public@aielection.in` | `Password@123` | Citizen portal, manifestos, public issues reporting. |

---

## 4. Running the Application

### Development Mode
Boots the Express API server with integrated Vite middleware on `http://localhost:3000`:
```bash
npm run dev
```

### Production Build & Launch
Compiles the React frontend to `dist/` and bundles the Express server with `esbuild`:
```bash
# 1. Build frontend & backend bundle
npm run build

# 2. Start production server
npm run start
```

---

## 5. Consolidated Database Tables (89 Tables)

The database schema is divided into 7 distinct functional subsystems:

### 1. Identity & RBAC Subsystem
- `users` (Central user directory, authentication, role mapping, candidate linkage)
- `roles` (System roles: super_admin, admin, candidate, campaign_manager, volunteer, public)
- `password_reset_tokens` (Secure time-limited reset tokens)
- `permissions_audit_logs` (Security and privilege escalation tracking)
- `audit_logs` (System activity logging)
- `security_audit_logs` & `security_policies` (Platform compliance & access controls)

### 2. Electoral Geography & Constituencies
- `electoral_states` (State-level boundaries and EC codes)
- `electoral_pcs` (Parliamentary Constituencies)
- `electoral_acs` (Assembly Constituencies)
- `electoral_districts` (District administrative divisions)
- `electoral_wards` (Municipal & urban local body wards)
- `electoral_booths` & `booths` (Polling station registry, GPS coordinates, voter density)
- `constituencies` (Aggregated demographics, historical election margins, literacy rates)

### 3. Candidate & Campaign Governance
- `candidates` & `candidate_profiles` (Official candidate details, assets, manifesto)
- `candidate_nominations` (Form 2A/2B filings, affidavit links, deposit status, symbols)
- `campaigns` (Campaign title, start/end dates, allocated budget, vote targets)
- `campaign_settings` (War room contact, AI sentiment toggle, auto-assign rules)
- `campaign_managers` & `campaign_manager_assignments` (Assembly/ward segment delegation)
- `scoped_team_members` & `teams` (Ward/booth cluster team structures)
- `scoped_tasks` & `tasks` (Action items, deadlines, priority, review photo verification)
- `candidate_activities` & `candidate_tasks` (Public appearances, townhalls, walkabouts)
- `candidate_change_requests` (Profile amendment requests pending Superadmin approval)

### 4. Ground Operations & Volunteer Telemetry
- `volunteers` (Volunteer roster, KYC verification, status, assigned booths)
- `attendance` & `volunteer_attendance` (Check-in/out timestamps, GPS coordinates)
- `gps_tracking` & `gps_tracking_history` (Live field breadcrumb tracks)
- `volunteer_telemetries` (Real-time speed, battery, doors knocked, survey counters)
- `vms_booths`, `vms_attendance_logs`, `vms_rally_reports`, `vms_pending_applications`

### 5. Voter Roll & Canvassing Intelligence
- `voters` (Registered voters, Epic numbers, booth numbers, contact status, sentiment)
- `canvass_logs` (Door-to-door interaction logs, issues raised, voter leaning)
- `surveys` & `survey_responses` (Voter sentiment surveys, sample sizes, responses)
- `public_issues` (Citizen grievance registry, vote impact scoring, resolution tracking)
- `voter_backups` & `system_backups` (Data snapshot and archival records)

### 6. Statutory Compliance & ECI Expenditure
- `expense_categories` (ECI statutory ceiling limits: Printing, Rallies, Vehicles, Digital)
- `expenses` (Itemized campaign expenditure, vendor PAN, invoices, verification flags)
- `donations` & `financial_transactions` (Donor tracking, receipt generation, audit trail)

### 7. Content Management System (CMS) & AI
- `cms_blogs` (Campaign thought leadership, SEO articles, categories)
- `cms_faqs` (Categorized operational & citizen FAQs)
- `cms_policy_pages` (DPDP compliance, privacy policies, terms of service)
- `cms_public_pages_config` (Dynamic navigation and layout routes)
- `speeches_content` (Candidate speech drafts generated with localized grounding)
- `ai_models_config`, `ai_usage_logs`, `ai_generated_contents` (Gemini API telemetry)

---

## 6. Migration Scripts Reference Directory

All migration and synchronization scripts are located in `/scripts`:

| Script Path | Execution Command | Description |
| :--- | :--- | :--- |
| `scripts/master-database-sync-and-seed.js` | `npm run db:sync` | **Primary Script**: Initializes all 89 tables, runs DDL updates, seeds all roles and operational data. |
| `scripts/seed-users.js` | `npm run db:seed:users` | Seeds and verifies all roles and user accounts with bcrypt `Password@123`. |
| `prisma/seed.js` | `npx prisma db seed` | Seeds roles, candidates, admins, and volunteers via Prisma Client ORM. |
| `scripts/seed-all-neon-tables.js` | `node scripts/seed-all-neon-tables.js` | Comprehensive multi-table seed for Neon/PostgreSQL instances. |
| `scripts/sync-constituency-schema.js` | `npm run db:migrate` | Synchronizes Indian electoral hierarchy (States, PCs, ACs, Booths). |
| `scripts/migrate-and-seed-phase2.js` | `node scripts/migrate-and-seed-phase2.js` | Idempotently populates campaigns, managers, teams, and volunteers. |
| `scripts/migrate-phase3-operational-schema.cjs`| `node scripts/migrate-phase3-operational-schema.cjs` | Ensures telemetry, tasks, and attendance tables are synchronized. |
| `scripts/test-db-connection.js` | `npm run test:db` | Validates database handshake, active pool, and SSL settings. |
| `scripts/test-prisma.js` | `node scripts/test-prisma.js` | Validates Prisma Client ORM connectivity and model upserts. |

---

## 7. Platform Deployment Guidelines

### Deploying on Docker
Create a `Dockerfile` in the root:
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "start"]
```

Run container:
```bash
docker build -t aielection-app .
docker run -p 3000:3000 --env-file .env aielection-app
```

### Deploying on Cloud Run / Railway / Render
1. Set the root build command to: `npm run build`
2. Set start command to: `npm run start`
3. Add `DATABASE_URL` and `NODE_ENV=production` in the platform environment settings.
4. Run `npm run db:sync` once via platform CLI or one-off task.

---

## 8. Troubleshooting & FAQ

**Q: Database returns `column does not exist` or schema mismatch?**  
**A:** Run `npm run db:sync`. It runs `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` across all tables, ensuring safe non-destructive updates.

**Q: Login fails with "Invalid email or password"?**  
**A:** Ensure `npm run db:sync` has completed. Seeded accounts use `Password@123`.

**Q: How do I reset a candidate or volunteer password?**  
**A:** The Super Admin can reset user credentials directly from the Superadmin dashboard, or update `password_hash = NULL` in PostgreSQL to restore the default fallback.
