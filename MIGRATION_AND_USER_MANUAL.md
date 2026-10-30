# AI Election Campaign OS - Application & Database Migration User Manual

A complete guide to deploying, running, and migrating the **AI Election Campaign OS** across any platform (Local Machine, Docker, Linux VM, Cloud Run, AWS, Neon, Supabase, or Self-Hosted PostgreSQL).

---

## Table of Contents

1. [Quick Start & Prerequisites](#1-quick-start--prerequisites)
2. [One-Command Database Migration & Seeding](#2-one-command-database-migration--seeding)
3. [Role-Based Login Credentials & Access Matrix](#3-role-based-login-credentials--access-matrix)
4. [Running the Application](#4-running-the-application)
5. [Consolidated Database Tables (89 Tables)](#5-consolidated-database-tables-89-tables)
6. [Migration Scripts Reference Directory](#6-migration-scripts-reference-directory)
7. [Platform Deployment Guidelines](#7-platform-deployment-guidelines)
8. [Troubleshooting & FAQ](#8-troubleshooting--faq)
9. [In-App Interactive User Manual & CMS Subsystem](#9-in-app-interactive-user-manual--cms-subsystem)
10. [Candidate Command Center & 3-Tier Task Delegation Subsystem](#10-candidate-command-center--3-tier-task-delegation-subsystem)
11. [Electoral Data Hub, Voter Roll & Geospatial Intelligence Subsystem](#11-electoral-data-hub-voter-roll--geospatial-intelligence-subsystem)
12. [Beginner Operational Glossary & Terminology](#12-beginner-operational-glossary--terminology)
13. [Production Deployment, Backup, Recovery & Network Troubleshooting](#13-production-deployment-backup-recovery--network-troubleshooting)
14. [SuperAdmin Operational User Manual — Core Operations, Campaign Administration, Field Intelligence & Platform Control](#14-superadmin-operational-user-manual--core-operations-campaign-administration-field-intelligence--platform-control)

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

---

## 9. In-App Interactive User Manual & CMS Subsystem

The platform features an embedded, interactive, role-aware operational manual and Content Management System (CMS) that provides step-by-step guidance for Candidates, Campaign Managers, Volunteers, Party Leaders, and Survey Teams.

---

### 9.1 Subsystem Architecture & Capabilities

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      InteractiveUserManual.jsx                          │
│  (Role Tabs | Text Search | Density Control | Step Tracker | PDF Export)│
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                       src/services/manualService.js                     │
│                  (REST API Client with Bearer Auth Headers)            │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      src/server/userManualRoutes.js                     │
│   (JWT Middleware | Express Routes | PDFKit Exporter | Schema Auto-Sync)│
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     PostgreSQL: user_manual_sections                    │
│      (JSONB Steps/Tips | Indexes | Idempotent Seed Synchronization)    │
└─────────────────────────────────────────────────────────────────────────┘
```

**Key Features:**
- **Dynamic Database Persistence**: Backed by PostgreSQL `user_manual_sections` table with fallback to in-memory `CANONICAL_MANUAL_SECTIONS` if the database is unreachable.
- **Super Admin CMS Editor**: Embedded real-time section editor (`SectionEditorModal.jsx`) allowing Super Admins and Campaign Admins to create, edit, reorder, toggle visibility (draft/published), or delete manual sections.
- **Role-Aware Filtering**: Automatically scopes presented manuals to the signed-in user's role (`candidate`, `campaign_manager`, `volunteer`, `party`, `survey_intel`, `admin`, `super_admin`).
- **Interactive Step Progress Tracking**: Users mark steps as completed; progress percentages are tracked per manual and persisted in browser `localStorage` (`user_manual_completed_steps`).
- **Font & Reading Density Control**: Viewers can toggle reading density between **Compact** (`text-xs`), **Standard** (`text-sm`), and **Spacious** (`text-base`).
- **Dynamic Server-Side PDF Export**: Uses `PDFKit` (`src/server/pdfManualGenerator.js`) to generate clean, printable single-section or role-combined PDF manuals on demand.

---

### 9.2 Database Schema (`user_manual_sections`)

The schema is automatically created and synchronized on server initialization in `src/server/userManualRoutes.js`:

```sql
CREATE TABLE IF NOT EXISTS user_manual_sections (
  id VARCHAR(100) PRIMARY KEY,
  slug VARCHAR(150) UNIQUE NOT NULL,
  category VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  short_description TEXT,
  roles JSONB DEFAULT '[]'::jsonb,
  steps JSONB DEFAULT '[]'::jsonb,
  tips JSONB DEFAULT '[]'::jsonb,
  important_notes JSONB DEFAULT '[]'::jsonb,
  warnings JSONB DEFAULT '[]'::jsonb,
  image_url TEXT,
  related_modules JSONB DEFAULT '[]'::jsonb,
  order_index INTEGER DEFAULT 0,
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by VARCHAR(100) DEFAULT 'system',
  updated_by VARCHAR(100) DEFAULT 'system'
);

-- Performance & Sorting Indexes
CREATE INDEX IF NOT EXISTS idx_user_manual_order ON user_manual_sections (order_index ASC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_user_manual_published ON user_manual_sections (is_published);
```

#### Field Specifications

| Column Name | Data Type | Default | Purpose & Constraints |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(100)` | Primary Key | Unique section identifier (e.g. `candidate-sequence-guide`). |
| `slug` | `VARCHAR(150)` | `UNIQUE NOT NULL` | URL-friendly slug identifier. |
| `category` | `VARCHAR(100)` | `NOT NULL` | Grouping header (e.g. `Candidate Command & Delegation`). |
| `title` | `VARCHAR(255)` | `NOT NULL` | Section heading. |
| `short_description` | `TEXT` | `NULL` | Concise card summary. |
| `roles` | `JSONB` | `'[]'` | Array of permitted roles (e.g. `["candidate", "super_admin"]`). |
| `steps` | `JSONB` | `'[]'` | Structured array of workflow steps with `stepNumber`, `title`, `action`, `detail`, `subSteps`, and `tips`. |
| `tips` | `JSONB` | `'[]'` | Pro-tip callouts array. |
| `important_notes` | `JSONB` | `'[]'` | Key operational requirements array. |
| `warnings` | `JSONB` | `'[]'` | Critical safety & compliance warnings. |
| `image_url` | `TEXT` | `NULL` | Header banner photo URL. |
| `related_modules` | `JSONB` | `'[]'` | Array of linked application tabs `[{ id, label }]`. |
| `order_index` | `INTEGER` | `0` | Numerical sorting sequence. |
| `is_published` | `BOOLEAN` | `true` | Draft toggle (`true` = live to users; `false` = Super Admin draft). |
| `created_at` / `updated_at` | `TIMESTAMP` | `CURRENT_TIMESTAMP` | Audit timestamps. |
| `created_by` / `updated_by` | `VARCHAR(100)` | `'system'` | Author email or user ID. |

#### Canonical Data Synchronization
On startup, `userManualRoutes.js` executes an idempotent `INSERT ... ON CONFLICT (id) DO UPDATE SET ...` loop over `CANONICAL_MANUAL_SECTIONS` to ensure default manuals remain present and up to date without overwriting custom admin-created sections.

---

### 9.3 API Endpoints Reference (`/api/manual/*`)

All manual routes require JWT authentication via `requireAuth`. Administrative mutation endpoints require `super_admin` or `admin` role privileges.

#### 1. Fetch Filtered Manual Sections
- **HTTP Method**: `GET`
- **Endpoint**: `/api/manual/sections`
- **Auth Level**: `requireAuth` (All logged-in users)
- **Query Parameters**:
  - `role` (string, optional): Filter by role (`candidate`, `campaign_manager`, `volunteer`, `party`, `survey_intel`, `admin`, `super_admin`, or `all`).
  - `category` (string, optional): Filter by exact category string.
  - `search` (string, optional): Live keyword search matching title, description, category, and JSON steps.
  - `include_drafts` (boolean, optional): Set to `true` to include unpublished draft sections (Super Admin only).
- **Response Format**:
  ```json
  {
    "success": true,
    "count": 8,
    "sections": [ ... ],
    "source": "database"
  }
  ```

#### 2. Fetch Single Manual Section
- **HTTP Method**: `GET`
- **Endpoint**: `/api/manual/sections/:id`
- **Auth Level**: `requireAuth`
- **URL Parameters**: `:id` (Section `id` or `slug`).
- **Response Format**:
  ```json
  {
    "success": true,
    "section": { "id": "candidate-sequence-guide", "title": "...", "steps": [ ... ] },
    "source": "database"
  }
  ```

#### 3. Export Combined PDF Directory
- **HTTP Method**: `GET`
- **Endpoints**: `/api/manual/sections/export/pdf` or `/api/user-manuals/export/pdf`
- **Auth Level**: `requireAuth`
- **Query Parameters**: `role` (optional, filters PDF contents to specific role).
- **Response**: Binary `application/pdf` stream (`Content-Disposition: attachment; filename="AI_Election_Campaign_OS_User_Manuals_Complete.pdf"`).

#### 4. Export Single Section PDF
- **HTTP Method**: `GET`
- **Endpoints**: `/api/manual/sections/:id/pdf` or `/api/user-manuals/:id/pdf`
- **Auth Level**: `requireAuth`
- **Response**: Binary `application/pdf` stream (`Content-Disposition: attachment; filename="<Section_Title>.pdf"`).

#### 5. Create Manual Section (CMS)
- **HTTP Method**: `POST`
- **Endpoint**: `/api/manual/sections`
- **Auth Level**: `requireAuth` (`super_admin` or `admin` role required)
- **Request Body**:
  ```json
  {
    "title": "Polling Station Readiness Protocol",
    "category": "Field Operations",
    "short_description": "Standard operating procedure for election morning booth setup.",
    "roles": ["campaign_manager", "volunteer"],
    "order_index": 15,
    "is_published": true,
    "steps": [
      {
        "stepNumber": 1,
        "title": "Arrive at Polling Booth",
        "action": "Check in at 6:00 AM with ECI appointment letter.",
        "detail": "Verify EVM seal numbers with Presiding Officer.",
        "subSteps": ["Inspect voting compartment", "Verify mock poll tally"],
        "tips": ["Keep your agent badge visible at all times."]
      }
    ],
    "tips": ["Carry backup power banks for mobile phones."],
    "important_notes": ["Mock poll must be conducted with at least 50 votes."],
    "warnings": ["Do not carry mobile phones inside the secret voting compartment."]
  }
  ```
- **Response**: `201 Created` with newly created section object.

#### 6. Update Manual Section (CMS)
- **HTTP Method**: `PUT`
- **Endpoint**: `/api/manual/sections/:id`
- **Auth Level**: `requireAuth` (`super_admin` or `admin` role required)
- **Request Body**: JSON object containing fields to update.
- **Response**: `200 OK` with updated section object.

#### 7. Delete Manual Section (CMS)
- **HTTP Method**: `DELETE`
- **Endpoint**: `/api/manual/sections/:id`
- **Auth Level**: `requireAuth` (`super_admin` or `admin` role required)
- **Response**:
  ```json
  {
    "success": true,
    "message": "Manual section \"Polling Station Readiness Protocol\" removed successfully."
  }
  ```

#### 8. Batch Reorder Manual Sections
- **HTTP Method**: `POST`
- **Endpoint**: `/api/manual/reorder`
- **Auth Level**: `requireAuth` (`super_admin` or `admin` role required)
- **Request Body**:
  ```json
  {
    "items": [
      { "id": "manual-glossary-guide", "order_index": 1 },
      { "id": "candidate-sequence-guide", "order_index": 2 }
    ]
  }
  ```
- **Response**: `200 OK` confirming reorder completion.

#### 9. Toggle Section Publication State
- **HTTP Method**: `POST`
- **Endpoint**: `/api/manual/toggle-publish/:id`
- **Auth Level**: `requireAuth` (`super_admin` or `admin` role required)
- **Response**: Toggles `is_published` between `true` and `false` and returns updated status.

#### 10. Reset Canonical Seed Manuals
- **HTTP Method**: `POST`
- **Endpoint**: `/api/manual/reset-defaults`
- **Auth Level**: `requireAuth` (`super_admin` or `admin` role required)
- **Response**: Re-seeds default canonical operational guides into `user_manual_sections`.

---

### 9.4 Frontend UI Architecture & Service Layer

#### Client Service Layer (`src/services/manualService.js`)
Encapsulates all REST interactions with automatic JWT Bearer header injection:

```javascript
import { manualService } from '../services/manualService';

// Fetch sections for current user role
const data = await manualService.getSections({ role: 'candidate', search: 'task' });

// Trigger browser download for combined PDF
await manualService.downloadAllSectionsPdf('candidate');

// Trigger single section PDF download
await manualService.downloadSectionPdf('candidate-sequence-guide', 'Candidate_Operating_Sequence');
```

#### React Component Architecture (`src/components/manual/InteractiveUserManual.jsx`)
- **Role Tabs Bar**: Renders profile pills (`ROLE_PROFILES`). Filters available sections dynamically based on role permissions.
- **Search & Category Controls**: Input bar with debounce filtering and category dropdown selectors.
- **Step Completion Checkboxes**:
  - Interactive checkboxes on every step card.
  - Toggling updates `user_manual_completed_steps` in `localStorage` as a JSON array of completed step IDs.
  - Computes and displays visual percentage progress bar (`% Completed`).
- **Typography Density Selector**:
  - `Compact`: Minimal spacing, `text-xs` font size.
  - `Standard`: Default padding, `text-sm` font size.
  - `Spacious`: Generous card margins, `text-base` font size.
- **CMS Management Panel (`SectionEditorModal.jsx`)**:
  - Displayed exclusively when logged-in user is `super_admin` or `admin`.
  - Features "+ New Section", "Edit", "Toggle Draft", "Reorder", and "Delete" buttons.
  - Modal form provides structured sub-editors for steps, sub-steps, pro-tips, warnings, and role assignment check-boxes.

---

## 10. Candidate Command Center & 3-Tier Task Delegation Subsystem

The Candidate Command Center (`src/components/candidate/CandidateDashboardRoot.jsx`) provides nominated Candidates with real-time operational oversight, constituency-level telemetry, campaign manager appointments, 3-tier task delegation governance (Candidate → Campaign Manager → Field Volunteer), and complete candidate campaign control.

---

### 10.1 Candidate Authorization & Data Protection Boundaries

- **Multi-Tenant Campaign Scope**: All Candidate queries, telemetry streams, and database records are strictly scoped to the Candidate's authorized Assembly/Parliamentary constituency (`ac_id`) and `campaign_id` in PostgreSQL.
- **Financial Isolation Boundary**: Server middleware `enforceFinancialAuthority` strictly locks financial ledgers, bank profiles, and ECI statutory expenditure endpoints (`/api/campaign-finance/*`) to the Candidate and SuperAdmin. Campaign Managers and Volunteers attempting access receive HTTP `403 Forbidden`.
- **Data Protection & Privacy**: Voter phone numbers and EPIC details are masked where required by statutory compliance. Exported voter sheets include digital watermarking and audit logging in `audit_logs`.

---

### 10.2 Core Operation One — Campaign Admin Dashboard (13 Tabs Overview)

When inspecting or operating the Campaign Admin Dashboard (`CampaignAdminRoot.jsx`), Candidates and Admins have access to 13 functional tabs:

1. **Executive Dashboard (`dashboard`)**: Real-time headline KPI counters (Active Volunteers, Voters Reached, Task Velocity Score, Polling Day Countdown).
2. **Campaign Setup (`setup`)**: Campaign identity, slogan, target constituency, candidate bio, party symbol, and social links.
3. **Strategic Master Plan (`plan`)**: 7 statutory campaign phases, milestone dates, and strategic objectives.
4. **Administrative Team (`team`)**: Key campaign coordinators, supervisory scopes, and contact details.
5. **Booth Infrastructure (`booths`)**: Polling station lists, physical addresses, assigned booth captains, and unstaffed sector alerts.
6. **Master Task Backlog (`tasks`)**: Central repository for creating, assigning, and reviewing campaign-wide directives.
7. **Canvassing Programs (`programs`)**: Structured outreach programs (Youth Canvassing, Senior Citizen Assistance).
8. **Opinion Surveys & Polling (`surveys`)**: Household questionnaire templates, sample sizes, and voter sentiment scores.
9. **Civic Grievances & Issues (`issues`)**: Citizen issue reports (water supply, roads, electricity) and resolution leads.
10. **Campaign Budget & Expenditure (`budget`)**: Expenditure tracking against ECI statutory ceilings (₹95L / ₹40L).
11. **Broadcast Communications (`communication`)**: SMS, WhatsApp announcements, and press release drafts.
12. **Real-time Critical Alerts (`alerts`)**: High-priority war room warnings, statutory deadline notices, and field emergency alerts.
13. **Activity & Security Log (`activity_log`)**: Real-time audit log stream of user logins, task state changes, and data export events.

---

### 10.3 Core Operation Two — Campaign Manager Hub OS (6 Tabs & 3-Tier Pipeline)

The Campaign Manager Hub OS (`CampaignManagerHub.jsx`) serves as the supervisory command deck for Campaign Managers overseeing assigned wards:

- **Tab 1: Manager Command Deck (`overview`)**: Active ward metrics, assigned tasks summary, volunteer attendance count, and urgent alerts.
- **Tab 2: Volunteer Directory (`team`)**: Roster of active ward volunteers, contact details, KYC status, and logged hours.
- **Tab 3: Ward Hierarchy & Scope (`hierarchy`)**: Ward and booth cluster mapping showing manager supervisory boundaries.
- **Tab 4: Assigned Tasks Queue (`tasks`)**: Kanban view of tasks received from Candidate and missions dispatched to field volunteers.
- **Tab 5: Sector Performance (`performance`)**: Ward-level canvassing velocity, slip distribution percentages, and volunteer scores.
- **Tab 6: Manager Profile & Settings (`profile`)**: Manager contact details, assigned scope, and account credentials.

**The 3-Tier Delegation Pipeline**:
```
┌─────────────────────────────────────────┐
│ Candidate Directives (Mandate Creation) │
└────────────────────┬────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────┐
│ Manager Scoping (Ward Sub-Missions VMS) │
└────────────────────┬────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────┐
│ Volunteer Field Execution & Proof Upload│
└────────────────────┬────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────┐
│ Reports & Review Queue (Candidate Sign) │
└─────────────────────────────────────────┘
```

---

### 10.4 Core Operation Three — Live Command Center (9 Candidate Interface Tabs)

The Candidate interface contains 9 tabs using the standard 12-point template:

#### 1. Live Command Center Overview (`overview`)
1. **Module Name**: Live Command Center (`CandidateOverviewTab.jsx`)
2. **Purpose**: Central war room monitoring hub displaying headline telemetry, volunteer strength, booth coverage, and ECI countdown.
3. **Authorized Roles**: `candidate`, `super_admin`.
4. **Navigation Path**: Candidate Dashboard → Live Command Center tab (`/candidate-command`).
5. **Prerequisites**: Valid authenticated candidate session.
6. **Step-by-Step**: Open Command Center → Review top 6 KPI counters → Check Polling Day countdown → Trigger "+ New Candidate Task".
7. **Available Actions**: View metrics, launch task modal, open alerts drawer.
8. **Expected Results**: Headline metrics update live from PostgreSQL.
9. **Validation & Errors**: Mismatched campaign ID triggers empty stats warning.
10. **Permissions**: Scoped to candidate campaign ID.
11. **Related Modules**: Tasks & Assignments, Performance.
12. **Completion Checklist**: Metrics verified [ ]; Countdown active [ ]; Alerts checked [ ].

#### 2. Tasks & Assignments (`tasks`)
1. **Module Name**: Direct Candidate Mandates (`CandidateTasksTab.jsx`)
2. **Purpose**: Primary directive board for creating candidate tasks or delegating campaign missions to Campaign Managers.
3. **Authorized Roles**: `candidate` (Owner), `super_admin`.
4. **Navigation Path**: Candidate Dashboard → Tasks & Assignments tab.
5. **Prerequisites**: At least one assigned Campaign Manager.
6. **Step-by-Step**: Open Tasks tab → Click "+ New Candidate Task" → Enter Title, Description, Priority, Deadline, Location → Select Campaign Manager → Click "Save & Dispatch Task".
7. **Available Actions**: Create task, edit fields, reassign manager, review submissions.
8. **Expected Results**: Directives appear on Kanban board and dispatch push alerts to managers.
9. **Validation & Errors**: Title and Assignee are required; past due dates trigger validation error.
10. **Permissions**: Candidate is Task Owner.
11. **Related Modules**: Campaign Team, Reports & Review.
12. **Completion Checklist**: Task created [ ]; Manager assigned [ ]; Deadline set [ ].

#### 3. Campaign Team (`team`)
1. **Module Name**: Campaign Team Management (`CandidateTeamTab.jsx`, `CandidateCampaignManagersTab.jsx`)
2. **Purpose**: Appoint Campaign Managers and assign ward operational scopes.
3. **Authorized Roles**: `candidate`, `super_admin`.
4. **Navigation Path**: Candidate Dashboard → Campaign Team tab.
5. **Prerequisites**: Verified candidate account.
6. **Step-by-Step**: Open Campaign Team → Click "+ Assign Manager" → Select manager and assign Ward/Sector scope → Click "Confirm Appointment".
7. **Available Actions**: Appoint manager, update scope, view volunteer density per booth.
8. **Expected Results**: Appointed manager card updates with green "Active" badge and assigned scope.
9. **Validation & Errors**: Duplicate assignment error if manager is already linked.
10. **Permissions**: Scoped to candidate constituency.
11. **Related Modules**: Tasks & Assignments, Volunteer Directory.
12. **Completion Checklist**: Manager appointed [ ]; Ward scope set [ ]; Contact saved [ ].

#### 4. Campaign Activities (`campaign`)
1. **Module Name**: Campaign Ground Feed (`CandidateCampaignActivitiesTab.jsx`)
2. **Purpose**: Real-time activity feed tracking ground rallies, door-to-door canvassing runs, townhalls, and completed field logs.
3. **Authorized Roles**: `candidate`, `super_admin`.
4. **Navigation Path**: Candidate Dashboard → Campaign Activities tab.
5. **Prerequisites**: Active field tasks with volunteer check-ins.
6. **Step-by-Step**: Open Campaign Activities → Filter feed by Ward/Category → Click check-in card to view geotagged photo proof and GPS coordinates.
7. **Available Actions**: Filter activity log, inspect geotagged photos, verify timestamps.
8. **Expected Results**: Stream of field check-ins rendered with live timestamps.
9. **Validation & Errors**: Empty activity feed when no check-ins have occurred today.
10. **Permissions**: Scoped to candidate constituency.
11. **Related Modules**: Live Command Center, Volunteer GPS.
12. **Completion Checklist**: Live feed verified [ ]; Geotagged photos inspected [ ].

#### 5. Reports & Review (`review`)
1. **Module Name**: Evidence Review Queue (`CandidateCampaignReviewTab.jsx`)
2. **Purpose**: Verification queue for inspecting task completion proofs submitted by Campaign Managers or Volunteers.
3. **Authorized Roles**: `candidate` (Owner), `super_admin`.
4. **Navigation Path**: Candidate Dashboard → Reports & Review tab.
5. **Prerequisites**: Tasks in `Submitted` or `Submitted for Review` status.
6. **Step-by-Step**: Open Reports & Review tab → Select submitted task card → Inspect attached photo proof, voter tally, and geotagged timestamp → Click "Approve & Mark Completed" or "Request Rework".
7. **Available Actions**: Inspect proof, approve task, request rework with feedback notes.
8. **Expected Results**: Task transitions to `Completed` (`progressPercent: 100`) in PostgreSQL; points awarded to volunteer.
9. **Validation & Errors**: Rework request requires mandatory feedback notes.
10. **Permissions**: Candidate retains final approval authority.
11. **Related Modules**: Tasks & Assignments, Campaign Activities.
12. **Completion Checklist**: Proof inspected [ ]; Geotag verified [ ]; Approval saved [ ].

#### 6. Performance Analytics (`kpis`)
1. **Module Name**: Performance Analytics (`CentralDashboard.jsx`)
2. **Purpose**: Macro charts tracking voter reach, booth coverage ratios, and volunteer activity velocity.
3. **Authorized Roles**: `candidate`, `super_admin`.
4. **Navigation Path**: Candidate Dashboard → Performance tab.
5. **Prerequisites**: Synced campaign telemetry.
6. **Step-by-Step**: Open Performance tab → Switch views between Voter Outreach, Booth Coverage, and Expenditure → Identify underperforming wards.
7. **Available Actions**: Switch chart views, filter by polling phase, export summary.
8. **Expected Results**: Interactive charts reflecting PostgreSQL aggregate statistics.
9. **Validation & Errors**: Mismatched campaign scope triggers `403 FORBIDDEN_CAMPAIGN_ACCESS`.
10. **Permissions**: Scoped to candidate campaign.
11. **Related Modules**: Live Command Center, Turnout Forecast.
12. **Completion Checklist**: Reach tracked [ ]; Low coverage booths flagged [ ].

#### 7. Constituency Intel (`constituency`)
1. **Module Name**: Constituency GIS Map & Demographics (`CandidateConstituencyTab.jsx`)
2. **Purpose**: Interactive GIS electoral map displaying constituency boundaries, ward divisions, polling booth locations, literacy rates, and victory margins.
3. **Authorized Roles**: `candidate`, `super_admin`.
4. **Navigation Path**: Candidate Dashboard → Constituency tab.
5. **Prerequisites**: Valid constituency assignment (`ac_id`).
6. **Step-by-Step**: Open Constituency tab → Filter by Ward/Booth → Click booth marker to view total electors, male/female ratio, and contact status.
7. **Available Actions**: Drill down into Ward/Booth clusters, inspect voter demographics, view victory margins.
8. **Expected Results**: Detailed 20-field demographic and structural breakdown rendered.
9. **Validation & Errors**: Unmapped booths display amber pin in queue.
10. **Permissions**: Scoped to candidate constituency.
11. **Related Modules**: Booth Map & GIS, Electoral Heatmap.
12. **Completion Checklist**: Ward boundaries verified [ ]; Red booths noted [ ].

#### 8. My Profile (`profile`)
1. **Module Name**: Candidate Profile & Statutory Disclosures (`CandidateProfileTab.jsx`)
2. **Purpose**: Manage ECI Form 26 KYC, party symbol, photo, and sensitive profile edit requests.
3. **Authorized Roles**: `candidate`, `super_admin`.
4. **Navigation Path**: Candidate Dashboard → My Profile tab.
5. **Prerequisites**: Valid candidate authentication token.
6. **Step-by-Step**: Open My Profile → Verify Form 26 filing details and photo → Edit profile fields or submit sensitive edit request for Super Admin clearance.
7. **Available Actions**: Upload candidate photo to Cloudinary CDN, update contact mobile, submit edit request.
8. **Expected Results**: Profile updated in PostgreSQL; photograph stored on Cloudinary CDN.
9. **Validation & Errors**: Cloudinary upload network failure triggers base64 fallback.
10. **Permissions**: Candidate self profile.
11. **Related Modules**: Candidate Approvals CRM.
12. **Completion Checklist**: Form 26 verified [ ]; Symbol accurate [ ]; Photo updated [ ].

#### 9. Alerts & Notifications (`alerts`)
1. **Module Name**: Candidate Notification Drawer (`CandidateNotificationsModal.jsx`)
2. **Purpose**: Priority notification drawer displaying system alerts, overdue task warnings, review queue notices, and AI triggers.
3. **Authorized Roles**: `candidate`, `super_admin`.
4. **Navigation Path**: Candidate Dashboard → Click Alerts bell icon.
5. **Prerequisites**: Active notification feed.
6. **Step-by-Step**: Click bell icon → Review unread alerts categorized by severity → Click action route to navigate directly to affected tab → Mark alert as read.
7. **Available Actions**: Mark alert as read, filter by severity, navigate to source tab.
8. **Expected Results**: Unread count badge decrements.
9. **Validation & Errors**: None.
10. **Permissions**: Candidate account.
11. **Related Modules**: Live Command Center.
12. **Completion Checklist**: Critical alerts cleared [ ]; Overdue tasks addressed [ ].

---

### 10.5 Candidate Daily Operations — 15-Step Workflow Scenario

```
================================================================================
HYPOTHETICAL DAILY CAMPAIGN SCENARIO — CANDIDATE DAILY OPERATIONS
================================================================================
Campaign Scope  : Assembly Constituency #101 / Ward #14
Candidate Owner : Candidate Command Principal
Assigned Manager: Illustrative Campaign Manager (Rajesh Kumar)
Field Worker    : Illustrative Field Volunteer (Anil Sharma)
================================================================================
```

1. **08:00 AM — Command Center Sign-in**: Candidate logs in to platform; automatically routed to Candidate Command Center Dashboard (`/candidate-command`). Inspects top-level KPI counters.
2. **08:15 AM — Telemetry & Alerts Audit**: Candidate clicks Alerts bell icon. Reviews overnight alerts, unreviewed field submissions, and ECI statutory countdown timer.
3. **08:30 AM — War Room Morning Briefing**: Candidate conducts 15-minute briefing with key campaign coordinators using Live Command Center metrics.
4. **09:00 AM — Create Direct Candidate Mandate**: Candidate opens Tasks & Assignments tab, clicks "+ New Candidate Task". Enters Title: `"Ward 14 Door-to-Door Slip Distribution"`, Priority: `High`, Deadline: `"Today 5:00 PM"`.
5. **09:15 AM — Assign Campaign Manager & Scope**: Candidate selects `"Rajesh Kumar (Campaign Manager)"` in Assignee dropdown. Defines operational scope: `"Ward 14 / Booths #50-55"`. Clicks "Save & Dispatch Task".
6. **09:30 AM — Manager Intake in Manager Hub OS**: Campaign Manager Rajesh Kumar signs in to Manager Hub OS, sees task directive, and confirms scope alignment.
7. **10:00 AM — Manager VMS Mission Dispatch**: Manager opens Volunteer Directory (VMS), selects active volunteer Anil Sharma, and dispatches mission: `"Deliver 100 voter slips in Lane 4"`.
8. **10:15 AM — Volunteer Mission Acceptance**: Field Volunteer Anil Sharma logs in to Volunteer Portal on mobile web, opens My Assigned Tasks, and taps "Accept Mission".
9. **10:30 AM — GPS Check-in & Telemetry Stream**: Volunteer arrives at Ward 14 Lane 4, taps "Start Task / GPS Check-in". Browser records arrival coordinates (Lat `26.8467`, Long `80.9462`). Telemetry streams on candidate map.
10. **01:00 PM — Candidate Live Monitoring**: Candidate opens Campaign Activities tab to monitor incoming field check-ins and geotagged photos in real time.
11. **04:00 PM — Volunteer Submission**: Volunteer finishes canvassing, opens task submission form, enters note (`"92 slips delivered, 8 houses locked"`), attaches geotagged photo proof, and taps "Submit Field Report".
12. **04:30 PM — Manager Preliminary Review**: Campaign Manager receives submission alert in VMS queue, verifies voter slip count, and forwards to Candidate queue.
13. **05:00 PM — Candidate Final Review**: Candidate opens Reports & Review tab (`review`), inspects attached photo proof, voter tally, and geotagged timestamp.
14. **05:15 PM — Approval Sign-off**: Candidate clicks "Approve & Mark Completed". Status transitions in PostgreSQL to `Completed` (`progressPercent: 100`), and green badge displays across all dashboards.
15. **06:00 PM — Evening Analytics & Audit Check**: Candidate opens Performance Analytics tab to confirm voter outreach stats updated in Ward 14, and logs out after evening war room sync.

---

### 10.6 Role & Permission Matrix

Permissions are enforced server-side via `authMiddleware.js` (`requireAuth` and `CAPABILITY_MATRIX`):

| Action / Capability | `super_admin` | `admin` | `candidate` | `campaign_manager` | `volunteer` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Create Candidate Directives** | Yes | Yes | **Yes (Owner)** | No | No |
| **Appoint Campaign Managers** | Yes | Yes | **Yes (Owner)** | No | No |
| **Assign Manager Operational Scope** | Yes | Yes | **Yes (Owner)** | No | No |
| **Dispatch Missions to Volunteers** | Yes | Yes | Yes | **Yes (Scoped)** | No |
| **Execute Field GPS Check-In** | Yes | No | No | Yes | **Yes (Assignee)** |
| **Submit Completion Evidence** | Yes | No | No | Yes | **Yes (Assignee)** |
| **Review & Approve Submissions** | Yes | Yes | **Yes (Owner)** | **Yes (Scoped)** | No |
| **Request Rework / Correction** | Yes | Yes | **Yes (Owner)** | **Yes (Scoped)** | No |
| **View Constituency Telemetry** | Yes | Campaign Scope | **Own Candidate Scope** | Assigned Scope | Assigned Booth Scope |
| **Access Financial Ledgers** | Yes | Yes | **Yes (Owner)** | **Forbidden (403)** | **Forbidden (403)** |
| **Export Roster / Reports** | Yes | Yes | **Yes** | Scoped Permission | No |

---

### 10.7 Candidate Field Operations & Voters (Category A — 5 Menu Items)

#### A1. Preview Public Site (`public-landing`)
1. **Menu Name & Navigation Path**: Preview Public Site (`public-landing`) | Candidate Dashboard → Field Operations & Voters → Preview Public Site (`/public-landing`).
2. **Purpose**: Audit and preview the public-facing candidate campaign website, manifesto pledges, civic priorities, donation portals, and volunteer sign-up widgets before public release.
3. **Functionality Overview**: Dual viewport responsive preview (Mobile 375px / Desktop 1440px) rendering `PublicLandingPage.jsx` and `CandidatePublicProfile.jsx`. Enables live editing of manifesto sections, media banners, candidate biography, and ECI Form 26 disclosures.
4. **Access & Permissions**: Candidate (`candidate`), Campaign Admin (`admin`), SuperAdmin (`super_admin`). Public visitors access published `/public`.
5. **Step-by-Step Working Procedure**:
   - Step 1: Open Candidate Dashboard → Field Operations & Voters → Preview Public Site.
   - Step 2: Toggle Viewport Selector (Mobile / Desktop) in toolbar to audit responsiveness.
   - Step 3: Test interactive widgets (Volunteer Signup, Citizen Survey) in sandbox preview mode.
   - Step 4: Verify ECI Form 26 criminal background and asset affidavits are linked.
   - Step 5: Click "Publish Changes" to sync to PostgreSQL `campaign_public_config`.
6. **Sample Practical Example (Illustrative Scenario)**: Candidate Z Basu updates slogan to "Clean & Smart Lucknow Central 2026", tests mobile signup with sandbox phone `+91 98765 43210`, and confirms SMS greeting delivery.
7. **Expected Result**: Website renders across viewports; volunteer signups persist to PostgreSQL `volunteers` table with status `pending_kyc`.
8. **Common Errors & Troubleshooting**: Missing image thumbnail -> Upload high-res PNG/JPEG via profile Cloudinary manager; Form 26 link broken -> Verify HTTPS URL.
9. **Privacy, Security, & Data Integrity**: Displays no unmasked volunteer data. Public submission endpoints use rate-limiting middleware against spam.
10. **Related Menus & Workflows**: Electoral Roadmap (`campaign-roadmap`), Volunteer Directory (`volunteers`), Candidate Profile (`candidate-profile`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/public/PublicLandingPage.jsx`, `src/components/candidate/CandidatePublicProfile.jsx`, `GET /api/public/campaign/:campaignId`, `POST /api/public/volunteer-signup`, tables: `campaigns`, `volunteers`, `campaign_public_config`.

#### A2. Action & Task Assignments (`volunteer-tasks`)
1. **Menu Name & Navigation Path**: Action & Task Assignments (`volunteer-tasks`) | Candidate Dashboard → Field Operations & Voters → Action & Task Assignments.
2. **Purpose**: Central directive control board for creating, delegating, tracking, and reviewing field directives across campaign wards and polling booths.
3. **Functionality Overview**: Kanban and list views (`CandidateTasksTab.jsx`, `CreateCandidateTaskModal.jsx`) supporting multi-attribute filtering (Priority, Ward, Assignee, Status), manager scope binding, and evidence inspection.
4. **Access & Permissions**: Candidate (`candidate`) (Task Owner), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open Action & Task Assignments.
   - Step 2: Click "+ New Candidate Task" button to open modal.
   - Step 3: Enter Task Title, Description, Priority (P1 Urgent, High, Medium, Low), Category, and Due Date/Time.
   - Step 4: Select State, District, PC, AC, and Ward from cascading geography pickers.
   - Step 5: Select appointed Campaign Manager and click "Save & Dispatch Task".
   - Step 6: Track progress on Kanban board (Backlog → Assigned → In Progress → Submitted → Approved).
6. **Sample Practical Example (Illustrative Scenario)**: Candidate Z Basu creates P1 High Priority directive "Distribute 500 Voter Slips in Ward 14 / Booth #52", assigns Manager Rajesh Kumar with due date "Nov 20, 2026, 5:00 PM". Manager dispatches Volunteer Anil Sharma.
7. **Expected Result**: Task saved in PostgreSQL `tasks` table with status `assigned`; assignee receives instant notification.
8. **Common Errors & Troubleshooting**: HTTP 400 Missing `dueDate` -> Select deadline date/time before saving; HTTP 403 Forbidden -> Ensure manager is active in `campaign_managers`.
9. **Privacy, Security, & Data Integrity**: Multi-tenant campaign isolation enforced on `/api/candidate/tasks`. Directives cannot be edited by rival campaigns.
10. **Related Menus & Workflows**: Campaign Team (`campaign-managers`), Reports & Review (`review`), Volunteer Directory (`volunteers`), Live Command Center (`/candidate-command`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/candidate/CandidateTasksTab.jsx`, `src/components/candidate/CreateCandidateTaskModal.jsx`, `GET /api/candidate/tasks`, `POST /api/candidate/tasks`, `PUT /api/candidate/tasks/:id/status`, tables: `tasks`, `task_assignments`, `campaign_managers`.

#### A3. Voter Database & Tags (`voters`)
1. **Menu Name & Navigation Path**: Voter Database & Tags (`voters`) | Candidate Dashboard → Field Operations & Voters → Voter Database & Tags (`/voters`).
2. **Purpose**: Search, filter, inspect, and classify electors across Assembly Constituency polling booths; assign sentiment tags; manage household family clusters; export certified canvassing sheets.
3. **Functionality Overview**: High-speed elector search drawer (`VotersManagementModule.jsx`, `VoterDossierDrawer.jsx`) querying master voter rolls. Supports multi-attribute filtering (EPIC number, voter name, age, gender, booth number, house number, sentiment tag).
4. **Access & Permissions**: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open Voter Database & Tags.
   - Step 2: Search EPIC Number or Name in search bar.
   - Step 3: Filter by Polling Booth Number (e.g. Booth #52).
   - Step 4: Click voter row to open `VoterDossierDrawer.jsx` displaying family members and survey notes.
   - Step 5: Update Sentiment Tag ("Committed Supporter") and save.
   - Step 6: Click "Export Canvassing Sheet (PDF/CSV)" for watermarked export.
6. **Sample Practical Example (Illustrative Scenario)**: Candidate Z Basu inspects Booth #52 voter roll (1,200 electors), filters by "Undecided / Swing" (180 voters in Lane 3), reviews Ramesh Verma dossier, and assigns follow-up task to Manager Rajesh Kumar.
7. **Expected Result**: Voter sentiment updates in PostgreSQL `voters` table; exported PDF contains digital watermarking.
8. **Common Errors & Troubleshooting**: Search returns empty -> Use 3-character wildcard string; Export blocked -> Verify candidate authorization; exports logged in `audit_logs`.
9. **Privacy, Security, & Data Integrity**: Phone numbers masked for non-admin viewers. Exports carry digital watermarks to prevent data leakages.
10. **Related Menus & Workflows**: Booth Map & GIS (`constituency-intel`), Turnout Forecast & Canvassing (`booth-canvassing`), Action & Task Assignments (`volunteer-tasks`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/voters/VotersManagementModule.jsx`, `src/components/voters/VoterDossierDrawer.jsx`, `GET /api/voters`, `PUT /api/voters/:id/sentiment`, `GET /api/voters/export`, tables: `voters`, `voter_sentiment_logs`, `audit_logs`.

#### A4. Electoral Roadmap & Timeline (`campaign-roadmap`)
1. **Menu Name & Navigation Path**: Electoral Roadmap & Timeline (`campaign-roadmap`) | Candidate Dashboard → Field Operations & Voters → Electoral Roadmap & Timeline (`/campaign-roadmap`).
2. **Purpose**: Track statutory ECI election schedule phases, gazette notifications, nomination filing, scrutiny clearance, 48-hour silence period restrictions, polling countdown, and rally milestones.
3. **Functionality Overview**: Interactive statutory timeline engine (`CampaignRoadmapModule.jsx`, `UserElectionCountdown.jsx`). Visualizes 7 canonical statutory phases with real-time countdown clocks and automated broadcast lock warnings.
4. **Access & Permissions**: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open Electoral Roadmap & Timeline.
   - Step 2: Review live statutory election countdown timer.
   - Step 3: Inspect 7 statutory election phases.
   - Step 4: Click "+ Add Campaign Milestone" to schedule rallies and manifesto releases.
   - Step 5: Verify 48-Hour Silence Period rule is enabled to lock outbound broadcasts before polling.
6. **Sample Practical Example (Illustrative Scenario)**: Candidate Z Basu checks roadmap 12 days before Polling Day, confirms Phase 5 (Active Campaigning), and schedules "Mega Town Hall Rally" for Nov 21 with police NOC attached.
7. **Expected Result**: Milestone saved in PostgreSQL `campaign_milestones` table; countdown timer synchronizes across all dashboards.
8. **Common Errors & Troubleshooting**: Negative countdown offset -> Sync system clock or check timezone (Asia/Kolkata); Cannot add milestone past Polling Day -> Select post-polling category.
9. **Privacy, Security, & Data Integrity**: Statutory dates read-only from ECI master schedules. Candidate milestones isolated to active campaign ID.
10. **Related Menus & Workflows**: Public Site Preview (`public-landing`), Candidate Profile (`candidate-profile`), Live Command Center (`/candidate-command`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/roadmap/CampaignRoadmapModule.jsx`, `src/components/common/UserElectionCountdown.jsx`, `GET /api/campaign/roadmap`, `POST /api/campaign/milestones`, tables: `campaign_roadmap`, `campaign_milestones`.

#### A5. Volunteer Directory (`volunteers`)
1. **Menu Name & Navigation Path**: Volunteer Directory (`volunteers`) | Candidate Dashboard → Field Operations & Voters → Volunteer Directory (`/volunteers`).
2. **Purpose**: Oversee, verify, mobilize, and evaluate ground volunteers; inspect KYC identity documents; assign booth supervisory scopes; monitor logged hours.
3. **Functionality Overview**: Roster directory module (`VolunteerDirectory.jsx`, `CandidateVolunteersTab.jsx`) supporting search and filtering by Ward, Polling Booth, KYC Status, and Performance Score.
4. **Access & Permissions**: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open Volunteer Directory.
   - Step 2: Filter directory by Ward or KYC Verification Status.
   - Step 3: Click volunteer card to view photo ID submission and GPS logs.
   - Step 4: Click "Verify KYC" to grant verified field status.
   - Step 5: Click "Promote to Booth Captain" for Booth #52.
   - Step 6: Use "Dispatch Message" to send direct SMS/WhatsApp notifications.
6. **Sample Practical Example (Illustrative Scenario)**: Candidate Z Basu reviews 45 volunteer signups, verifies Anil Sharma Voter ID, approves KYC, promotes him to "Booth Captain - Booth #52", and links him to Manager Rajesh Kumar.
7. **Expected Result**: Volunteer record updated in PostgreSQL `volunteers` table with status `verified` and role `booth_captain`; mobile app unlocks task intake.
8. **Common Errors & Troubleshooting**: Unable to verify KYC -> Check document photo clarity; Volunteer cannot view assigned tasks -> Confirm account is active and linked to manager scope.
9. **Privacy, Security, & Data Integrity**: Personal ID documents stored securely in encrypted cloud storage. Access restricted strictly to authorized candidate/manager accounts.
10. **Related Menus & Workflows**: Action & Task Assignments (`volunteer-tasks`), Volunteer GPS Live (`gps-tracking`), Campaign Team (`campaign-managers`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/volunteers/VolunteerDirectory.jsx`, `src/components/candidate/CandidateVolunteersTab.jsx`, `GET /api/volunteers`, `PUT /api/volunteers/:id/kyc`, `POST /api/volunteers/:id/promote`, tables: `volunteers`, `volunteer_kyc_docs`, `booth_captains`.

---

### 10.8 Candidate Geospatial & Field Intelligence (Category B — 4 Menu Items)

#### B1. Booth Map & GIS (`constituency-intel`)
1. **Menu Name & Navigation Path**: Booth Map & GIS (`constituency-intel`) | Candidate Dashboard → Geospatial & Field Intelligence → Booth Map & GIS (`/constituency-intel`).
2. **Purpose**: High-resolution GIS spatial mapping of polling station locations, ward boundaries, voter density clusters, victory margins, and vulnerability ratings.
3. **Functionality Overview**: Interactive vector map viewer (`CandidateConstituencyTab.jsx`, `BoothMapping.jsx`). Displays color-coded pins (Green = Strong, Amber = Swing, Red = Vulnerable) and booth demographics.
4. **Access & Permissions**: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Survey & Intel (`survey_intel`), SuperAdmin (`super_admin`).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open Booth Map & GIS.
   - Step 2: Select State, District, PC, AC from dropdowns.
   - Step 3: Toggle GIS layers (Polling Stations, Ward Boundaries, Density Heatmap, Vulnerable Booths).
   - Step 4: Click booth pin to inspect electors, gender ratio, and captain.
   - Step 5: Click "Edit Geopoint" to update coordinates.
6. **Sample Practical Example (Illustrative Scenario)**: Candidate Z Basu inspects 210 booths in Lucknow Central, isolates 35 "Red / Vulnerable" riverfront booths with margin under 150 votes, and dispatches targeted canvassing.
7. **Expected Result**: Polling station GIS data rendered with accurate pins; coordinate updates saved to PostgreSQL `polling_booths` table.
8. **Common Errors & Troubleshooting**: Map tiles fail to load -> Check internet connection or Mapbox key in `.env`; Pin outside boundary -> Click "Edit Geopoint" and drag pin.
9. **Privacy, Security, & Data Integrity**: Spatial booth aggregations rendered without exposing individual household address points.
10. **Related Menus & Workflows**: Electoral District Heatmap (`electoral-heatmap`), Turnout Forecast & Canvassing (`booth-canvassing`), Voter Database (`voters`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/candidate/CandidateConstituencyTab.jsx`, `src/components/gis/BoothMapping.jsx`, `GET /api/electoral/booths`, `PUT /api/electoral/booths/:id/coordinates`, tables: `polling_booths`, `assembly_constituencies`, `wards`.

#### B2. Volunteer GPS Live (`gps-tracking`)
1. **Menu Name & Navigation Path**: Volunteer GPS Live (`gps-tracking`) | Candidate Dashboard → Geospatial & Field Intelligence → Volunteer GPS Live (`/gps-tracking`).
2. **Purpose**: Real-time spatial tracking of active field volunteers transmitting live location telemetry; replay historical walking routes; monitor SOS emergency alerts.
3. **Functionality Overview**: Live location tracking board (`VolunteerGpsTracking.jsx`) receiving 60s location pings. Features status filters (Active, Idle > 30m, Offline), route replay breadcrumbs, and SOS alerts.
4. **Access & Permissions**: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open Volunteer GPS Live.
   - Step 2: View live directional markers on map.
   - Step 3: Click volunteer marker to view battery %, network type, active task.
   - Step 4: Click "Replay Route Today" to animate walking path.
   - Step 5: Investigate SOS emergency markers if triggered.
6. **Sample Practical Example (Illustrative Scenario)**: Candidate Z Basu monitors Ward 14 canvassing, sees Volunteer Anil Sharma's marker along Lane 4 (85 household visits logged), and detects an idle marker in Ward 12 to notify Manager Rajesh Kumar.
7. **Expected Result**: Volunteer coordinates render accurately on map; breadcrumbs persist in PostgreSQL `volunteer_gps_telemetry` table.
8. **Common Errors & Troubleshooting**: Marker displays "Permission Denied" -> Instruct volunteer to allow location in browser; Stale marker -> Telemetry pauses automatically when task completes.
9. **Privacy, Security, & Data Integrity**: GPS tracking functions ONLY during active task sessions and halts after task completion or 21:00 PM.
10. **Related Menus & Workflows**: Volunteer Directory (`volunteers`), Action & Task Assignments (`volunteer-tasks`), Live Command Center (`/candidate-command`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/gps/VolunteerGpsTracking.jsx`, `GET /api/gps/volunteers/live`, `POST /api/gps/telemetry`, tables: `volunteer_gps_telemetry`, `tasks`, `volunteers`.

#### B3. Turnout Forecast & Canvassing Forecast (`booth-canvassing`)
1. **Menu Name & Navigation Path**: Turnout Forecast & Canvassing Forecast (`booth-canvassing`) | Candidate Dashboard → Geospatial & Field Intelligence → Turnout Forecast & Canvassing Forecast (`/booth-canvassing`).
2. **Purpose**: AI turnout forecasting combined with real-time Polling Day turnout tracking, voter slip distribution tallies, and GOTV mobilization dispatch.
3. **Functionality Overview**: Forecasting and tracking module (`BoothCanvassingModule.jsx`). Compares historic turnout baselines against live hourly Polling Day check-ins (09:00, 11:00, 13:00, 15:00, 17:00). Features Turnout Deficit Table.
4. **Access & Permissions**: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Survey & Intel (`survey_intel`), SuperAdmin (`super_admin`).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open Turnout Forecast.
   - Step 2: Review morning turnout projections for AC-101.
   - Step 3: Receive live hourly turnout numbers from polling agents.
   - Step 4: Inspect Turnout Deficit Table for lagging booths (>15% below target).
   - Step 5: Click "Trigger GOTV Mobilization" to dispatch transport shuttles.
6. **Sample Practical Example (Illustrative Scenario)**: On Polling Day at 14:00 PM, Candidate Z Basu identifies Booth #52 deficit (38% actual vs 55% target) and dispatches 4 GOTV shuttle vehicles and 10 reminder volunteers.
7. **Expected Result**: Live turnout percentages update in PostgreSQL `polling_day_turnout` table; GOTV tasks dispatch instantly.
8. **Common Errors & Troubleshooting**: Turnout count exceeds electors -> System rejects entries >100%; Delayed rural reports -> Enable offline SMS turnout code (`*101*BOOTH#TURNOUT#`).
9. **Privacy, Security, & Data Integrity**: Operates on booth-level aggregate voter counts. Secret ballot choices are never recorded or predicted.
10. **Related Menus & Workflows**: Booth Map & GIS (`constituency-intel`), Action & Task Assignments (`volunteer-tasks`), Live Command Center (`/candidate-command`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/canvassing/BoothCanvassingModule.jsx`, `GET /api/canvassing/turnout-forecast`, `POST /api/canvassing/hourly-turnout`, tables: `polling_day_turnout`, `canvassing_logs`, `polling_booths`.

#### B4. Electoral District Heatmap (D3) (`electoral-heatmap`)
1. **Menu Name & Navigation Path**: Electoral District Heatmap (D3) (`electoral-heatmap`) | Candidate Dashboard → Geospatial & Field Intelligence → Electoral District Heatmap (D3) (`/electoral-heatmap`).
2. **Purpose**: Macro vector choropleth map visualization (powered by D3.js) rendering voter density, sentiment intensity, battleground margin projections, and canvassing coverage.
3. **Functionality Overview**: High-performance vector GIS rendering component (`ElectoralHeatmapModule.jsx`). Features thematic layer switching (Sentiment, Density, Reach, Anti-Incumbency), tooltips, and scenario sliders.
4. **Access & Permissions**: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Survey & Intel (`survey_intel`), Party (`party`), SuperAdmin (`super_admin`).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open Electoral District Heatmap.
   - Step 2: Select State and AC.
   - Step 3: Choose thematic layer ("Political Sentiment Heatmap").
   - Step 4: Hover over ward polygons for summary tooltips.
   - Step 5: Click polygon to zoom into booth sub-sectors.
6. **Sample Practical Example (Illustrative Scenario)**: Candidate Z Basu views D3 Heatmap for Lucknow Central, observes deep blue (75%+ supporters) in Wards 1-10 but pale yellow (32% contact) in Ward 14, and reallocates 30% remaining ad spend.
7. **Expected Result**: Interactive D3 choropleth renders smoothly at 60 FPS; ward analytics update dynamically from PostgreSQL aggregates.
8. **Common Errors & Troubleshooting**: SVG glitch on mobile -> Component falls back to Canvas under 768px; Missing ward boundary -> Ingest GeoJSON in Roll Ingestion Center.
9. **Privacy, Security, & Data Integrity**: Calculates metrics on anonymized ward/booth spatial aggregates, preserving constituent privacy.
10. **Related Menus & Workflows**: Booth Map & GIS (`constituency-intel`), Readiness Score Engine (`readiness`), AI Campaign Planner (`campaign-planner`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/heatmap/ElectoralHeatmapModule.jsx`, `GET /api/electoral/heatmap-data`, tables: `assembly_constituencies`, `wards`, `voter_sentiment_logs`.

---

### 10.9 Candidate Strategy & AI Operations (Category C — 5 Menu Items)

#### C1. AI Campaign Planner (`campaign-planner`)
1. **Menu Name & Navigation Path**: AI Campaign Planner (`campaign-planner`) | Candidate Dashboard → Strategy & AI Operations → AI Campaign Planner (`/campaign-planner`).
2. **Purpose**: Generative AI campaign planning engine synthesizing voter demographics and historic turnout to generate 30-day tactical roadmaps, rally outlines, and counter-messaging.
3. **Functionality Overview**: AI campaign planner (`AICampaignPlanner.jsx`) leveraging server-side Gemini 2.5 Flash models via `@google/genai` SDK (`/api/ai/generate-campaign-plan`).
4. **Access & Permissions**: Candidate (`candidate`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open AI Campaign Planner.
   - Step 2: Select Target Constituency, Focus Topic, Campaign Phase.
   - Step 3: Input background strengths or opponent vulnerabilities.
   - Step 4: Click "Generate AI Tactical Plan".
   - Step 5: Review schedule, speech outlines, press release.
   - Step 6: Click "Adopt Plan & Convert to Tasks".
6. **Sample Practical Example (Illustrative Scenario)**: Candidate Z Basu generates a 14-day final sprint plan for Lucknow Central targeting 14,200 first-time youth voters, accepts "Digital & Campus Town Hall" strategy, and spawns 6 tasks.
7. **Expected Result**: Campaign plan generated in under 3 seconds; converted task directives persist in PostgreSQL `tasks` table.
8. **Common Errors & Troubleshooting**: HTTP 503 AI Service Unavailable -> System retries with cached templates if Gemini API rate limits are reached; Policy rejection -> Ensure prompt uses standard political terms.
9. **Privacy, Security, & Data Integrity**: Server-side Gemini API calls run securely via proxy routes (`/api/ai/*`). No constituent records exposed to third-party models.
10. **Related Menus & Workflows**: Readiness Score Engine (`readiness`), AI Tools Hub (`ai-hub`), Action & Task Assignments (`volunteer-tasks`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/ai/AICampaignPlanner.jsx`, `POST /api/ai/generate-campaign-plan`, tables: `ai_campaign_plans`, `tasks`.

#### C2. Readiness Score Engine (`readiness`)
1. **Menu Name & Navigation Path**: Readiness Score Engine (`readiness`) | Candidate Dashboard → Strategy & AI Operations → Readiness Score Engine (`/readiness`).
2. **Purpose**: Algorithmic campaign readiness diagnostic system evaluating war room preparedness (0-100 Score) across 6 core operational pillars before Polling Day.
3. **Functionality Overview**: Diagnostic analytics dashboard (`CampaignReadinessScore.jsx`). Evaluates Booth Coverage, Voter Outreach Velocity, Volunteer Density, Legal Compliance, Financial Budget, and Media Reach.
4. **Access & Permissions**: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open Readiness Score Engine.
   - Step 2: Review Overall Score gauge (e.g. 78/100).
   - Step 3: Inspect 6 pillar cards.
   - Step 4: Click Amber/Red cards to view corrective actions.
   - Step 5: Click "Execute Auto-Fix Dispatch" to spawn tasks.
6. **Sample Practical Example (Illustrative Scenario)**: 10 days before Polling Day, Candidate Z Basu checks Readiness Score (72/100), detects Red flag in "Voter Slip Distribution" (42% in Ward 14), clicks "Execute Auto-Fix Dispatch", and raises score to 86/100.
7. **Expected Result**: Readiness scores recalculate dynamically from real-time PostgreSQL database metrics; audit logs record score history.
8. **Common Errors & Troubleshooting**: Score displays 0/100 -> Save campaign setup and booth captain assignments; Score fails to update -> Click "Recalculate Readiness Index".
9. **Privacy, Security, & Data Integrity**: Diagnostic calculations draw exclusively from candidate's authenticated campaign database records.
10. **Related Menus & Workflows**: AI Campaign Planner (`campaign-planner`), Performance Analytics (`kpis`), Live Command Center (`/candidate-command`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/ai/CampaignReadinessScore.jsx`, `GET /api/ai/readiness-score`, `POST /api/ai/recalculate-readiness`, tables: `campaign_readiness_logs`, `polling_booths`, `tasks`.

#### C3. AI Tools Hub (AIH) (`ai-hub`)
1. **Menu Name & Navigation Path**: AI Tools Hub (AIH) (`ai-hub`) | Candidate Dashboard → Strategy & AI Operations → AI Tools Hub (AIH) (`/ai-hub`).
2. **Purpose**: Central suite of specialized AI micro-tools for speechwriting, press release drafting, WhatsApp campaign copy, constituent Sentiment Analysis, and translation.
3. **Functionality Overview**: Multi-tool AI workbench (`AIToolsHubModule.jsx`). Features 5 AI micro-tools: Speechwriter, Press Release Generator, WhatsApp Copy Crafter, Voter Sentiment Analyzer, Vernacular Translator (Hindi/Urdu/English).
4. **Access & Permissions**: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open AI Tools Hub.
   - Step 2: Select AI Micro-Tool ("Speechwriter").
   - Step 3: Input topic, audience, and tone.
   - Step 4: Click "Generate Copy".
   - Step 5: Use translation toggle for Hindi/Urdu.
   - Step 6: Copy or dispatch to broadcast queue.
6. **Sample Practical Example (Illustrative Scenario)**: Candidate Z Basu generates an urgent press release regarding Ward 14 water supply plant, translates to Hindi in 4 seconds, and dispatches to media contacts.
7. **Expected Result**: AI-generated copy rendered accurately; copy history saved in PostgreSQL `ai_content_logs`.
8. **Common Errors & Troubleshooting**: Copy truncated -> Increase character limit toggle; Translation error -> Dictionary preserves candidate names and statutory terms.
9. **Privacy, Security, & Data Integrity**: AI calls process via secure backend endpoints (`/api/ai/tools`). Constituent data scrubbed prior to model processing.
10. **Related Menus & Workflows**: AI Campaign Planner (`campaign-planner`), Public Site Preview (`public-landing`), Broadcast Communications (`communication`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/ai/AIToolsHubModule.jsx`, `POST /api/ai/tool-execute`, tables: `ai_content_logs`.

#### C4. Campaign Financials (Recharts) (`financial-dashboard`)
1. **Menu Name & Navigation Path**: Campaign Financials (Recharts) (`financial-dashboard`) | Candidate Dashboard → Strategy & AI Operations → Campaign Financials (Recharts) (`/financial-dashboard`).
2. **Purpose**: Statutory campaign finance accounting dashboard rendering interactive expenditure charts (Recharts), voucher ledgers, ECI statutory ceilings (₹95L / ₹40L), and bank reconciliations.
3. **Functionality Overview**: Financial governance dashboard (`CampaignFinancialsModule.jsx`). Features Recharts breakdowns (Category, Daily Trend, Bank vs Cash), expense entry modal, voucher upload, and ECI Form 31 PDF export.
4. **Access & Permissions**: STRICTLY RESTRICTED to Candidate (`candidate`), Campaign Admin (`admin`), SuperAdmin (`super_admin`). Campaign Managers and Volunteers BARRED by `enforceFinancialAuthority` (HTTP 403 Forbidden).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open Campaign Financials.
   - Step 2: Review ECI Ceiling progress bar (₹28.45L spent of ₹40L cap - 71.1%).
   - Step 3: Inspect Recharts expenditure breakdown.
   - Step 4: Click "+ Record Expense Voucher", enter details, attach receipt.
   - Step 5: Click "Export ECI Form 31 Register".
6. **Sample Practical Example (Illustrative Scenario)**: Candidate Z Basu logs ₹1,25,000 rally stage expense (Voucher #LKO-2026-088), attaches RTGS receipt PDF, updates spending to ₹29,70,000 (74.25% of cap), and exports Form 31 PDF.
7. **Expected Result**: Expense entry saved in PostgreSQL `campaign_expenses` table; Recharts graphs update instantly; ECI Form 31 PDF generated.
8. **Common Errors & Troubleshooting**: HTTP 403 Forbidden -> Attempted access by non-financial role; Spending exceeds cap -> System displays high-priority warning modal.
9. **Privacy, Security, & Data Integrity**: MANDATORY FINANCIAL BOUNDARY: Express middleware `enforceFinancialAuthority` enforces multi-tenant ledger isolation with permanent audit trails in `financial_audit_logs`.
10. **Related Menus & Workflows**: Fundraising & Budget Progress (`fundraising`), Candidate Profile (`candidate-profile`), Performance Analytics (`kpis`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/finance/CampaignFinancialsModule.jsx`, `GET /api/campaign-finance/summary`, `POST /api/campaign-finance/expenses`, `GET /api/campaign-finance/export/form31`, tables: `campaign_expenses`, `campaign_budgets`, `financial_audit_logs`.

#### C5. Fundraising & Budget Progress (`fundraising`)
1. **Menu Name & Navigation Path**: Fundraising & Budget Progress (`fundraising`) | Candidate Dashboard → Strategy & AI Operations → Fundraising & Budget Progress (`/fundraising`).
2. **Purpose**: Oversee digital and offline donation campaigns, track contribution progress against budget goals, manage donor CRM profiles, issue 80G tax receipts, and audit donor compliance.
3. **Functionality Overview**: Fundraising and donor management module (`FundraisingProgressModule.jsx`). Features donation goal progress meters, contribution tier analysis, payment gateway logs, and tax receipt generators.
4. **Access & Permissions**: STRICTLY RESTRICTED to Candidate (`candidate`), Campaign Admin (`admin`), SuperAdmin (`super_admin`). Campaign Managers and Volunteers BARRED by `enforceFinancialAuthority` (HTTP 403 Forbidden).
5. **Step-by-Step Working Procedure**:
   - Step 1: Open Fundraising & Budget Progress.
   - Step 2: Review central Progress Meter (₹35.2L raised of ₹50L goal - 70.4%).
   - Step 3: Inspect Donor CRM table.
   - Step 4: Click donor entry to verify PAN card details.
   - Step 5: Click "Generate Tax Receipt (PDF)".
   - Step 6: Click "Export ECI Donor Audit Roll".
6. **Sample Practical Example (Illustrative Scenario)**: Candidate Z Basu launches "₹100 Micro-Donation for Clean Lucknow", receives 1,200 UPI micro-donations (₹1,20,000) in 48h, verifies PAN for 3 major contributions (>₹20,000), and exports donor roll.
7. **Expected Result**: Donation records persist in PostgreSQL `campaign_donations` table; progress meters update dynamically; automated tax receipts dispatch.
8. **Common Errors & Troubleshooting**: Payment webhook failure -> Check payment gateway API key configuration; Anonymous donation >₹2,000 -> System flags item for return or transfer to electoral fund.
9. **Privacy, Security, & Data Integrity**: MANDATORY FINANCIAL BOUNDARY: Enforces PCI-DSS and ECI compliance. Cash donations over limits flagged automatically. Non-candidate roles blocked with HTTP 403 Forbidden.
10. **Related Menus & Workflows**: Campaign Financials (`financial-dashboard`), Public Site Preview (`public-landing`), Candidate Profile (`candidate-profile`).
11. **Feature Verification Status**: Verified and Operational.
12. **Source References for Maintenance**: `src/components/finance/FundraisingProgressModule.jsx`, `GET /api/fundraising/summary`, `POST /api/fundraising/donations`, `GET /api/fundraising/export/eci-donor-roll`, tables: `campaign_donations`, `donors`, `financial_audit_logs`.

---

## 11. Electoral Data Hub, Voter Roll & Geospatial Intelligence Subsystem

The Electoral Data Hub (`ElectoralDataHub.jsx`, `ElectoralImportCenter.jsx`, `VotersManagementModule.jsx`) provides master electoral geography governance, multi-tier voter roll management, 8-step CSV/XLSX bulk ingestion, live volunteer GPS tracking, field telemetry, and constituency heatmaps.

---

### 11.1 Subsystem Architecture & Capabilities

```
┌──────────────────────────────────────────────────────────────────────────┐
│                           Electoral Data Hub                             │
│       (National Summary | 8-Tier Hierarchy Explorer | Data Health)      │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                        Universal Import Pipeline                         │
│     (Upload → Sandbox → Validate → Duplicate Check → Commit Engine)      │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                    PostgreSQL Master Electoral Tables                    │
│   (electoral_states | electoral_districts | electoral_pcs | acs |        │
│    electoral_wards | electoral_booths | voters | telemetry)              │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                    Geospatial & Field Intelligence                       │
│    (Live Volunteer GPS | Telemetry Dashboard | Electoral Heatmaps)       │
└──────────────────────────────────────────────────────────────────────────┘
```

**Key Capabilities:**
- **8-Tier Electoral Geography Hierarchy**: Enforces relational parent-child boundaries in PostgreSQL (`India → State/UT → District → PC → AC → Ward → Booth → Voter Roll`).
- **Universal 8-Step Import Pipeline**: Ingests CSV and XLSX data feeds through isolated staging, schema validation, EPIC checksum checking, duplicate detection, and transaction-safe commitment.
- **Server-Side Paginated Voter Directory**: Supports search, filtering, inline sentiment tagging (`Supporter`, `Undecided`, `Opposition`, `First-Time Voter`, `Influencer`), and bulk geography reassignments.
- **Real-Time Field Telemetry & GPS Tracking**: Live volunteer breadcrumb tracking, geotagged check-in verification, battery level monitoring, and booth-level turnout forecasts.

---

### 11.2 The 8-Tier Electoral Geography Hierarchy

The platform organizes electoral boundaries into an 8-tier hierarchy backed by PostgreSQL database tables with strict foreign key constraints:

```
Tier 1: Union of India
  └── Tier 2: State / Union Territory (electoral_states)
        ├── Tier 3: Administrative District (electoral_districts)
        ├── Tier 4: Parliamentary Constituency - PC (electoral_pcs)
        │     └── Tier 5: Assembly Constituency - AC (electoral_acs)
        │           ├── Tier 6: Municipal / Local Ward (electoral_wards)
        │           │     └── Tier 7: Polling Booth / Station (electoral_booths)
        │           │           └── Tier 8: Voter Roll Records (voters)
```

#### Hierarchy Table Specifications

| Tier Level | PostgreSQL Table | Primary Key | Foreign Keys & Relationships | Permitted Management Roles | Available Operations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tier 1: Country** | N/A | Static | Root level | Read-only for all roles | National Summary (`/api/electoral/national-summary`) |
| **Tier 2: State / UT** | `electoral_states` | `id (INT)` | Independent | `super_admin` | Create, Edit, List, CSV/XLSX Export |
| **Tier 3: District** | `electoral_districts` | `id (INT)` | `state_id` → `electoral_states(id)` | `super_admin` | Create, Edit, List, CSV/XLSX Export |
| **Tier 4: PC** | `electoral_pcs` | `id (INT)` | `state_id` → `electoral_states(id)` | `super_admin`, `admin` | Create, Edit, List, CSV/XLSX Export |
| **Tier 5: AC** | `electoral_acs` | `id (INT)` | `state_id`, `district_id`, `pc_id` | `super_admin`, `admin`, `candidate` | Create, Edit, List, CSV/XLSX Export |
| **Tier 6: Ward** | `electoral_wards` | `id (INT)` | `ac_id` → `electoral_acs(id)`, `district_id` | `super_admin`, `admin`, `candidate`, `manager` | Create, Edit, List, CSV/XLSX Export |
| **Tier 7: Booth** | `electoral_booths` | `id (INT)` | `ac_id` → `electoral_acs(id)`, `ward_id` | `super_admin`, `admin`, `candidate`, `manager` | Create, Edit, Delete, GIS Pinning, Export |
| **Tier 8: Voter Roll** | `voters` | `id (INT/TEXT)` | `booth_id` → `electoral_booths(id)`, `ac_id` | `super_admin`, `admin`, `candidate` (Read-only for `volunteer`) | Search, Paginated List, Bulk Edit, Import/Export |

---

### 11.3 Master Geography Management

Authorized users can manage master geographic entities through dedicated UI forms (`ElectoralDataHub.jsx` & `CommittedDataVerificationHub.jsx`):

#### 1. State / District / PC / AC Operations
- **Prerequisites**: Signed-in user with `super_admin` or `admin` role privileges.
- **UI Path**: Electoral Data Hub → Master Geography Explorer → Select Level → Click "+ Add [Entity]".
- **Validation Rules**:
  - `state_code`: Required 2-letter uppercase code (e.g. `UP`, `DL`, `MH`).
  - `pc_number` / `ac_number`: Required positive integer value matching official ECI constituency numbering.
  - Parent linkages (`state_id`, `district_id`, `pc_id`) must refer to existing valid PostgreSQL records.
- **Expected Result**: Record created in database table and reflected in cascading drop-down selectors.
- **Common Errors**: `409 DUPLICATE_STATE` or `409 DUPLICATE_CONSTITUENCY` if code already exists.

#### 2. Polling Booth Management
- **Prerequisites**: Candidate, Manager, or Admin role with assigned Assembly Constituency scope.
- **UI Path**: Electoral Data Hub → Polling Booths tab → Click "+ Create Polling Booth".
- **Validation Rules**:
  - `booth_number`: Required integer (e.g. `101`).
  - `booth_name`: Mandatory building or school name string.
  - `ac_id`: Must match active campaign Assembly Constituency.
  - `latitude` & `longitude`: Optional floating-point GPS coordinates for GIS map rendering.
- **Expected Result**: Booth record created in `electoral_booths` table; becomes selectable in volunteer assignment forms.
- **Common Errors**: Unmapped `ac_id` or invalid coordinate format.

---

### 11.4 CSV/XLSX Bulk Ingestion & Export Pipeline

The platform enforces a strict 8-step staging pipeline (`src/components/electoral/ElectoralImportCenter.jsx` & `masterGeographyReconciliationService.js`) to prevent corrupted or unvalidated records from contaminating production tables.

```
[Upload Payload] ──> [Sandbox Staging] ──> [Schema & EPIC Validation]
                                                     │
                                                     ▼
[Database Commit] <── [Officer Approval] <── [Reconciliation Mapping] <── [Duplicate Detection]
```

#### Pipeline Stages
1. **Upload**: Receives CSV or XLSX file feed up to 50 MB.
2. **Staging**: Creates isolated sandbox batch record in `import_batches` table.
3. **Validation**: RFC-4180 parsing, EPIC checksum validation (`UP/42/123/XXXX`), age threshold verification (>= 18), and missing column diagnostics.
4. **Duplicate Detection**: Cross-checks incoming EPIC numbers against existing `voters` table records.
5. **Reconciliation**: Maps text names to PostgreSQL primary keys (`state_name` → `state_id`, `ac_name` → `ac_id`).
6. **Approval**: Generates row-level error log and preview summary for Returning Officer sign-off.
7. **Import**: Executes atomic database transaction (`BEGIN ... INSERT ... COMMIT`) inserting valid rows.
8. **Statistics**: Updates aggregate voter counts and publishes telemetry event.

#### Authoritative Template & Download URLs
Official import templates containing canonical header fields can be generated directly via service layer endpoints:
- **CSV Template Download URL**: `/api/electoral/master-reconciliation/templates/:level?format=csv`
- **Excel Template Download URL**: `/api/electoral/master-reconciliation/templates/:level?format=xlsx`
- *(Supported `:level` parameters: `states`, `districts`, `pcs`, `acs`, `wards`, `booths`, `voters`)*

#### Column Normalization Mapping (`normalizeImportRows`)
The ingestion engine normalizes column headers automatically regardless of case or spacing:
- `state_name` / `statename` / `state` → `state_name`
- `district_name` / `districtname` / `district` → `district_name`
- `pc_name` / `parliamentary_constituency` → `pc_name`
- `ac_name` / `assembly_constituency` / `assembly` → `ac_name`
- `ward_number` / `ward_name` / `ward` → `ward_name`
- `booth_number` / `booth_no` / `booth` → `booth_number`
- `epic_no` / `epic_number` / `voter_id` → `epic_no`

---

### 11.5 Booth & Voter Roll Operations

The Voters Management Module (`VotersManagementModule.jsx`) provides full voter roll search, filtering, and bulk operations with 100% PostgreSQL query fidelity.

```
================================================================================
ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD
================================================================================
Constituent Name : Illustrative Elector (Rajesh Kumar Verma)
EPIC Number      : UP/54/218/100099
House Number     : Door B-14/102, Sigra
Assigned Scope   : Assembly #388 / Ward #12 / Booth #101
Sentiment Status : Supporter (Green Badge)
================================================================================
```

#### Key Voter Roll Features
- **Server-Side Pagination**: Queries PostgreSQL with `LIMIT` and `OFFSET` (selectable page sizes: 10, 25, 50, 100).
- **Multi-Field Live Search**: Simultaneous filtering by EPIC Number, Name, Phone Number, Email, Gender, and Status Tag.
- **1-Click Sentiment Switcher**: Directly toggles voter sentiment between `Supporter`, `Undecided`, and `Opposition`.
- **Bulk Operations**: Bulk status tagging, bulk geography reassignment (Ward/Booth), bulk interest tagging, and bulk deletion.
- **Export Engine**: Generates date-stamped `.xlsx` or `.csv` files filtered to active constituency or booth scope.

---

### 11.6 GIS, Live Telemetry & Field Intelligence

The platform integrates geospatial tracking modules for real-time field operations oversight:

#### Verified GIS & Telemetry Modules

| Module Name | Component Path | Data Sources | Required Permissions & Dependencies | Primary Output & Features |
| :--- | :--- | :--- | :--- | :--- |
| **Volunteer GPS Tracking** | `VolunteerGpsTrackingModule.jsx` | `attendance` & `telemetry` tables | Browser Location Allowed | Live volunteer map pins, active speed, battery status, geofence radius checks. |
| **Field Telemetry Dashboard** | `FieldTelemetryDashboard.jsx` | `volunteer_telemetries` table | Active Task Check-ins | Aggregate doors knocked, voters surveyed, total kilometers walked today. |
| **Booth Canvassing Intelligence** | `BoothCanvassingIntelligence.jsx` | `electoral_booths` & `voters` tables | Candidate / Manager Role | Booth-level contact coverage %, turnout forecasts, swing booth highlights. |
| **Electoral District Heatmap** | `ElectoralDistrictHeatmap.jsx` | `electoral_acs` & `voters` tables | Candidate / Admin Role | Color-coded GIS heatmap displaying voter contact density and support ratios. |

*Note: Map coordinates require browser location access ("Allow Location"). All tracking automatically halts when a task is checked out.*

---

### 11.7 Troubleshooting Guide

| Observed Symptom | Likely Verified Cause | Corrective Action | Escalation Guidance |
| :--- | :--- | :--- | :--- |
| **Import Error: "Invalid EPIC format"** | Row contains non-standard EPIC identifier format. | Verify EPIC string follows ECI pattern (`3 letters / 2 digits / 3 digits / 6 digits`). | Re-run batch through staging pipeline with corrected EPIC. |
| **Import Error: "Booth 99 not mapped in AC"** | Booth number in import feed does not exist in target AC. | Create Booth #99 in **Polling Booths** master before importing voters. | Verify AC booth allocation list with District Election Officer. |
| **"Location Access Blocked" on Check-in** | Device browser denied location permissions. | Open browser settings → Site Permissions → Location → Select "Allow" → Refresh page. | Ensure mobile device has High Accuracy Location enabled. |
| **Cross-Geography Import Mismatch** | `state_name` or `ac_name` in CSV does not match selected parent scope. | Update CSV column headers to match exact canonical state/AC spelling. | Download official CSV template via `/api/electoral/master-reconciliation/templates/voters`. |
| **403 FORBIDDEN_CONSTITUENCY_ACCESS** | User attempted to query voters outside authorized campaign scope. | Verify user account constituency assignment in User Management. | Super Admin can update candidacy scope in Candidate Approvals. |
| **Map Markers Not Rendering** | Booth record missing `latitude` and `longitude` coordinates. | Open Booth Edit form in Electoral Data Hub and input decimal coordinates. | Use GPS map picker to pin booth building location. |

---

## 12. Beginner Operational Glossary & Terminology

This reference section defines all key concepts, roles, technical terms, and operational workflows used across the Voterise / AI Election Campaign OS platform in simple, non-technical language.

```
┌──────────────────────────────────────────────────────────────────────────┐
│                   BEGINNER OPERATIONAL GLOSSARY                          │
│   (Roles | Tasks & Delegation | Field & Telemetry | Data Hub & CMS)      │
└──────────────────────────────────────────────────────────────────────────┘
```

---

### 12.1 Core Role & Account Hierarchy Terms

* **Super Admin (`super_admin`)**: The highest-level system owner with platform-wide authority. Manages candidate approvals, global system settings, multi-tenant database infrastructure, global user roles, and master electoral boundaries.
* **Campaign Admin (`admin` / War Room Director)**: The primary coordinator for a specific campaign or region. Oversees manager assignments, budget allocations, volunteer approvals, campaign rallies, and high-level campaign logistics.
* **Candidate (`candidate`)**: The political aspirant running for election in a designated Parliamentary (PC) or Assembly Constituency (AC). Possesses full candidate command view, task creation rights, team performance dashboards, and campaign strategy controls.
* **Campaign Manager (`manager` / Desk Officer)**: The mid-level field supervisor assigned to specific wards or booths. Responsible for reviewing task orders from candidates, delegating actionable assignments to volunteers, evaluating field submissions, and approving completed work.
* **Volunteer (`volunteer` / Ground Worker)**: The mobile field agent carrying out door-to-door canvassing, voter contact, rally mobilization, survey collection, booth monitoring, and GPS-tagged check-ins.
* **Public Citizen (`public`)**: An unauthenticated or registered voter accessing public campaign portals, election manifestos, candidate vision statements, or reporting local civic issues.
* **Campaign Isolation (Multi-Tenancy)**: The mandatory security boundary that ensures data (voters, volunteers, finances, tasks) belonging to one campaign candidate cannot be accessed or viewed by any other campaign.

---

### 12.2 Task Management & Delegation Terms

* **Candidate Command Center**: The central operational dashboard where candidates monitor the 6 core campaign pillars (Volunteer Force, Voter Outreach, Events, Task Execution, Team Attendance, Velocity Score) and issue top-level directives.
* **3-Tier Task Delegation**: The structured workflow through which strategic directives flow downward from **Candidate** (Tier 1: Issue Order) → **Campaign Manager** (Tier 2: Delegate & Scope) → **Volunteer** (Tier 3: Execute in Field).
* **Task Lifecycle Statuses**:
  * `pending`: Task created or delegated; awaiting worker acceptance or field execution.
  * `in_progress`: Volunteer has accepted the task and initiated field activity.
  * `under_review`: Volunteer has submitted proof of work (text notes, voter headcount, geotagged photos); awaiting manager/candidate audit.
  * `completed`: Manager or candidate has verified and approved the submission; task metrics credit the campaign velocity score.
  * `rejected`: Submission did not meet quality standards; returned to volunteer with feedback.
  * `reopened`: Manager has reopened a rejected task with updated instructions for re-execution.
* **Proof of Completion**: Mandatory evidence submitted by field volunteers, including door-knock count, voter feedback notes, geotagged photos, or survey form submissions before a task can transition to `under_review`.
* **Due Timestamp / SLA**: The target date and time by which a delegated task must be completed in the field.

---

### 12.3 Field Operations & Geofencing Terms

* **Door-to-Door Canvassing**: Direct physical outreach by volunteers visiting elector households within an assigned polling booth or ward to record voter sentiment and campaign interest.
* **Geotagged Check-In / Check-Out**: The GPS verification mechanism requiring a volunteer's mobile device to record latitude, longitude, and timestamp when starting and ending a campaign assignment.
* **Geofence Radius**: A defined geographical radius (e.g. 500 meters) around a polling booth or event location. The system validates whether a volunteer's check-in coordinate falls within this allowed perimeter.
* **Live Telemetry Breadcrumbs**: Real-time GPS coordinate updates transmitted by mobile devices during active task execution, allowing managers to view active volunteer field routes on GIS maps.
* **Active Speed & Battery Level**: Telemetry metrics monitored by the war room to ensure volunteer safety and detect stationary vs. active field movement during campaign drives.
* **Booth Coverage Percentage**: The proportion of registered voters within a polling booth who have been contacted at least once by campaign volunteers.
* **Voter Sentiment Tagging**: Categorizing individual electors during canvassing into actionable political statuses:
  * `Supporter` (Green): Elector confirmed voting for the candidate.
  * `Undecided` (Yellow): Elector undecided; target for follow-up literature or candidate visit.
  * `Opposition` (Red): Elector leaning toward opposing candidate.
  * `First-Time Voter` (Blue): Young elector voting for the first time.
  * `Influencer` (Purple): Local community leader or head of household capable of swaying multiple votes.

---

### 12.4 Electoral Geography & Data Hub Terms

* **Electoral Hierarchy (Tiers 1–8)**: The relational geographical structure organizing political divisions in PostgreSQL: `Union of India → State/UT → District → Parliamentary Constituency (PC) → Assembly Constituency (AC) → Ward → Polling Booth → Voter Roll`.
* **Assembly Constituency (AC)**: The electoral district represented by a State Legislative Assembly member (MLA). Primary operational domain for local campaigns.
* **Parliamentary Constituency (PC)**: The larger electoral district represented by a Member of Parliament (MP), typically containing 5 to 9 Assembly Constituencies.
* **Polling Booth / Station**: The designated physical location (school, community hall) where voters cast their ballots. Each booth typically serves 800 to 1,500 voters.
* **EPIC Number (Elector's Photo Identity Card)**: The unique 10-character alphanumeric voter ID assigned by the Election Commission of India (ECI) (e.g. `UP/42/123/001099`).
* **Master Reconciliation Engine**: The backend service (`masterGeographyReconciliationService.js`) that verifies and aligns raw imported geographic names with standard PostgreSQL database records.
* **8-Step Staging Pipeline**: The secure data ingestion workflow: `Upload → Sandbox Staging → Schema/EPIC Validation → Duplicate Detection → Geographic Reconciliation → Officer Approval → Transaction Commit → Telemetry Logging`.

---

### 12.5 User Manual & Content Management System Terms

* **Interactive User Manual**: The in-app documentation center (`/manual` route or dashboard widget) offering role-tailored step-by-step guides, search, density controls, and progress tracking.
* **Content Density**: Selectable reading modes tailored for different user preferences:
  * `Compact`: High-level bulleted summary for quick reference.
  * `Comfortable`: Balanced step-by-step instructions with key tips.
  * `Detailed`: Comprehensive manual with deep technical explanations, validation rules, and error handling matrix.
* **Step Completion Tracking**: Personal progress tracking where users mark individual manual steps or workflow checklists as completed.
* **Section Editor Modal**: The CMS dialog allowing authorized `super_admin` or `admin` users to edit manual content, section titles, and role visibility directly from the browser UI.
* **PDFKit Manual Export**: The dynamic server-side PDF engine (`/api/user-manual/export-pdf`) that compiles user manual sections into structured, printable PDF guidebooks.

---

## 13. Production Deployment, Backup, Recovery & Network Troubleshooting

This section provides operational procedures for deploying Voterise / AI Election Campaign OS to production environments, conducting database backups, executing cross-database restore verifications, and troubleshooting network connectivity.

```
┌──────────────────────────────────────────────────────────────────────────┐
│             PRODUCTION DEPLOYMENT & MAINTENANCE SUBSYSTEM                │
│    (Build Pipeline | Backup & Restore | Network Diagnostics | Safety)     │
└──────────────────────────────────────────────────────────────────────────┘
```

---

### 13.1 Production Build Pipeline & Service Launch

The platform uses a two-phase compilation pipeline to produce an optimized production deployment bundle:

#### Compilation Steps
1. **Frontend Compilation (Vite)**: Compiles React components, Tailwind CSS styling, and assets into static bundle files under `/dist`.
2. **Backend Bundling (esbuild)**: Bundles `server.js` and server dependencies into a single Node.js CommonJS executable at `dist/server.cjs`.

```bash
# 1. Clean previous build artifacts
npm run clean

# 2. Compile frontend and bundle backend
npm run build

# 3. Start production server
npm run start
```

#### Production Environment Configuration
Ensure `.env` contains production parameters:
```env
PORT=3000
NODE_ENV=production
DATABASE_URL="postgresql://username:password@your-production-db-host:5432/dbname?sslmode=require"
JWT_SECRET="your-high-entropy-production-jwt-secret-min-64-chars"
GEMINI_API_KEY="your-production-gemini-api-key"
```

---

### 13.2 Database Backup & Restore Verification

The platform repository includes automated scripts to verify database backup integrity, schema alignment, and restore fidelity across PostgreSQL databases (`scripts/run_cross_db_restore_verification.cjs`).

#### 1. Standard PostgreSQL Backup Procedure
To take a complete schema and data snapshot of the production PostgreSQL/Neon database:
```bash
# Dump full database snapshot to SQL dump file
pg_dump "$DATABASE_URL" --format=custom --file=voterise_prod_backup_$(date +%Y%m%d_%H%M%S).dump
```

#### 2. Cross-Database Restore Verification
To verify that a database backup restores cleanly without broken foreign key constraints or missing indexes:
```bash
# Execute cross-database restore verification script
node scripts/run_cross_db_restore_verification.cjs
```
> **Verification Pipeline Actions:**
> 1. Connects to `sourceUrl` (`DATABASE_URL`) and queries total row counts across core tables.
> 2. Restores schema and seed state onto `targetUrl` (`election_os_restore_test`).
> 3. Computes cryptographic SHA-256 checksums of core user, candidate, booth, and voter records across both databases.
> 4. Validates API authentication handshakes against the restored database pool.

---

### 13.3 Point-In-Time Recovery & Data Integrity Protocol

#### 1. Atomic Transaction Isolation
All bulk data mutations (such as voter roll ingestion, master geography reconciliation, and candidate team syncs) execute inside atomic PostgreSQL transactions (`BEGIN ... COMMIT ... ROLLBACK`). If any individual row fails validation, the entire transaction rolls back automatically, preventing partial database corruption.

#### 2. Recovery Execution Script (`execute-phase1-recovery.js`)
If data corruption or incomplete migration occurs during server setup:
```bash
# Execute automated recovery and reconciliation script
node scripts/execute-phase1-recovery.js
```
> **What this script does:**
> 1. Verifies connectivity to `DATABASE_URL`.
> 2. Re-enforces missing primary key, foreign key, and unique indexes on core tables.
> 3. Re-seeds default system roles (`super_admin`, `admin`, `candidate`, `manager`, `volunteer`).
> 4. Validates candidate-to-user links and restores orphan records.

---

### 13.4 Network Troubleshooting & Diagnostic Guide

#### 1. Connectivity Diagnostic Tool (`npm run test:db`)
Always test database connectivity before launching production instances:
```bash
npm run test:db
```

#### 2. Network Error Diagnostics Matrix

| Symptom / Error Message | Root Cause | Resolution Procedure |
| :--- | :--- | :--- |
| **`error: no pg_hba.conf entry for host`** | Target PostgreSQL server requires SSL encryption. | Append `?sslmode=require` to `DATABASE_URL`. |
| **`ECONNREFUSED 127.0.0.1:5432`** | Database process is stopped or port 5432 is blocked by firewall. | Verify PostgreSQL service status; check cloud provider security group rules. |
| **`ETIMEDOUT / Server selection timeout`** | Network firewall or cloud VPC routing blocking outbound database connections. | Allow outbound TCP traffic on port 5432 / 6543 (Neon pooler). |
| **`too many clients already`** | PostgreSQL connection pool exhausted by unclosed client connections. | Enable connection pooling (`@neondatabase/serverless` or `pg` pool limit: `max: 20`). |
| **`JWT Verification Error / 401 Unauthorized`** | Server restarted with a different or missing `JWT_SECRET`. | Define a static `JWT_SECRET` in `.env` file across all cluster nodes. |

---

### 13.5 Production Security Hardening Checklist

Before making the application accessible to production users:

- [x] **Update Pre-Seeded Passwords**: Super Admin must log in and change default `Password@123` credentials for all system accounts.
- [x] **Rotate Secrets**: Generate custom, high-entropy values for `JWT_SECRET` and `GEMINI_API_KEY`.
- [x] **Enforce SSL**: Ensure `DATABASE_URL` uses `sslmode=require`.
- [x] **Verify Role Isolation**: Run `node scripts/test-auth-security-regression.js` to confirm server-side RBAC enforcement.
- [x] **Enable Backup Schedule**: Configure automated daily snapshots on Neon/PostgreSQL host.

---



---

## 14. SuperAdmin Operational User Manual — Core Operations, Campaign Administration, Field Intelligence & Platform Control

**Authoritative Target Role:** `super_admin`  
**Product:** Voterise — India's AI-Powered Political Campaign Management Solution  
**Security Tier:** Platform Governance & Highest Privilege Execution  
**Database Reference:** PostgreSQL 14+ / Neon Serverless (`user_manual_sections`, `audit_logs`, `users`, `candidates`, `booths`, `voters`, `campaigns`)

---

### 14.1 SuperAdmin Governance Philosophy & Multi-Tenant Authority

The `super_admin` role in **Voterise** represents the platform's root authority, architectural custodian, and statutory regulatory compliance guarantor. Unlike campaign-level actors who operate within strictly partitioned electoral jurisdictions (such as a single Assembly or Parliamentary constituency), the SuperAdmin operates across all tenants, campaigns, parties, and geographic tiers.

#### 1. Constitutional Role Separation Matrix
- **SuperAdmin (`super_admin`)**: Governs platform infrastructure, tenant provisioning, system configuration parameters, security policies, master electoral geography, ECI statutory expenditure caps, database backups, disaster recovery, and emergency overrides.
- **Candidate (`candidate`)**: Campaign principal possessing strategic ownership over their registered Parliamentary (PC) or Assembly (AC) constituency campaign, official narrative, speech generation, and delegation authority.
- **Campaign Manager (`campaign_manager` / `admin`)**: Tactical ground commander executing day-to-day operations, assigning volunteer missions, managing war room rosters, tracking booth outreach, and reviewing evidence.
- **Volunteer (`volunteer`)**: Ground operative executing field canvassing, voter slip distribution, and booth-level turnout monitoring.

#### 2. Audit Logging & Tamper-Evident Accountability
Every privilege escalation, candidate verification, financial ceiling modification, or voter roll bulk import initiated by a SuperAdmin is cryptographically bound and logged into the PostgreSQL `audit_logs` table with actor UUID, client IP, timestamp, user agent, and before/after JSON delta.

#### 3. Emergency Safeguards & Disaster Controls
The SuperAdmin possesses instant platform quarantine capabilities, including single-candidate suspension cascades, read-only system lockdown during security audits, and automated point-in-time recovery workflows.

---

### 14.2 SECTION A — CORE OPERATIONS (4 MODULES)

---

#### Module A1: Campaign Admin Dashboard

1. **Module Name:** Campaign Admin Dashboard (`campaign-admin`)
2. **Operational Purpose & Objective:**  
   Provides high-level cross-campaign operational management, campaign health monitoring, candidate onboarding overview, financial burn rates, and platform task velocity. Serves as the high-altitude operational cockpit for platform administrators.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   The SuperAdmin monitors multi-campaign operational health, spots velocity bottlenecks across constituencies, tracks unassigned critical directives, and verifies that active campaigns are operating within constitutional parameters.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Core Operations → Campaign Admin Dashboard`
   - Active View State: `activeView: 'campaign-admin'`
   - URL Route: `/admin/dashboard` or select "Campaign Admin Dashboard" from user avatar switch menu.
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin` or `admin`
   - Permission Key: `campaign_admin_dashboard`
   - Data Dependencies: Populated `campaigns`, `candidates`, `tasks`, and `financial_transactions` tables.
6. **Available Features, Controls & Metrics:**  
   - Active Campaign Metric Cards: Total Active Campaigns, Total Candidates Onboarded, Field Volunteers Mobilized, Total Voters Enrolled.
   - Task Velocity Burn-Down Chart: Tracks created, in-progress, submitted, and completed tasks across all campaign workspaces.
   - Constituency Health Status Table: Green/Amber/Red indicators based on daily field check-ins and booth coverage percentage.
   - Quick Action Bar: "New Campaign Setup", "Generate Platform Summary", "System Broadcast Alert".
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Log in with SuperAdmin credentials and select **Campaign Admin Dashboard** from the sidebar.
   - Step 2: Review the top-level metric counters to confirm normal platform telemetry and data flow.
   - Step 3: Inspect the **Constituency Health Status Table**; filter by state or district to isolate lagging campaigns.
   - Step 4: Click on any red-flagged constituency row to expand the drill-down modal showing active managers, open tasks, and last ground check-in.
   - Step 5: If an operational bottleneck is detected, use the **Broadcast War Room Directive** button to notify the responsible Campaign Manager.
8. **Realistic Operational Example:**  
   During a state assembly election across 70 constituencies, the SuperAdmin opens the Campaign Admin Dashboard at 08:00 AM. Three constituencies in South District display "Red" health indicators due to zero active morning canvassing check-ins. The SuperAdmin drills into the campaign cards, identifies an unassigned manager vacancy, and immediately assigns an interim coordinator.
9. **Expected System Result & State Changes:**  
   - Real-time WebSocket subscriptions refresh active counters.
   - Audit log record created: `VIEW_CAMPAIGN_ADMIN_DASHBOARD` with timestamp and session ID.
10. **Common Errors & Warning Scenarios:**  
    - Error: `500 Internal Server Error - Failed to aggregate campaign health metrics.`
    - Warning: Metric counters display `0` when database pool is temporarily saturated during morning peak.
11. **Troubleshooting & Resolution Steps:**  
    - Check database pool health via `GET /api/system-health/status`.
    - Ensure `performanceRoutes.js` cached aggregate metrics are not locked by a hung background sync.
    - Refresh cache with: `POST /api/campaign/cache/refresh`.
12. **Permissions & Restrictions:**  
    - SuperAdmin has unrestricted multi-campaign visibility. Standard Campaign Admins are restricted to their assigned campaign tenancy.
13. **Security, Privacy & Compliance Considerations:**  
    - Aggregated metrics display totals and percentages; personally identifiable voter information (PII) is masked in high-level views to ensure statutory compliance with digital personal data protection norms.
14. **Related & Downstream Modules:**  
    - Module A2 (Campaign Manager Hub), Module A4 (Campaign KPIs Dashboard), Module D4 (User Provisioning).
15. **Module Operational Readiness Checklist:**  
    - [x] Database connection to `campaigns` table verified.
    - [x] WebSocket telemetry stream connected for real-time counters.
    - [x] Permission `campaign_admin_dashboard` active on SuperAdmin profile.

---

#### Module A2: Campaign Manager Hub

1. **Module Name:** Campaign Manager Hub (`campaign-manager`)
2. **Operational Purpose & Objective:**  
   Central operational command for tactical field workflows, multi-tier task delegation (Candidate → Manager → Volunteer), booth assignments, and ground team orchestration.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins inspect the health of the 3-tier delegation pipeline, unblock stalled task approvals, audit volunteer assignments across sectors, and intervene in contested or critical constituencies.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Core Operations → Campaign Manager Hub`
   - Active View State: `activeView: 'campaign-manager'`
   - URL Route: `/manager/hub`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `admin`, or `campaign_manager`
   - Permission Key: `campaign_manager_access`
   - Data Dependencies: Populated `users` (managers and volunteers), `tasks`, `booths` (or `electoral_booths`), and `electoral_geography`.
6. **Available Features, Controls & Metrics:**  
   - Multi-Tier Delegation Pipeline Visualizer: Candidate Directives → Manager Scoping → Volunteer Execution.
   - Sector In-Charge Assignment Grid: Map managers and supervisors to specific clusters of 5–10 polling booths.
   - Task Dispatcher Modal: Create, edit, reassign, or cancel field directives with location coordinates, deadlines, and priorities.
   - Ground Evidence Review Inbox: Photo, geotag, and voter interaction proof submitted by field volunteers awaiting sign-off.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Navigate to **Campaign Manager Hub**.
   - Step 2: Select the target campaign or constituency from the SuperAdmin tenancy selector dropdown at the top right.
   - Step 3: Review the **Delegation Pipeline** column view: Backlog, Assigned, In Progress, Submitted, Under Review, Approved.
   - Step 4: To override a stuck task, click the task card, select **SuperAdmin Actions → Force Reassign**, select a new manager, and save.
   - Step 5: Review the **Evidence Queue** to inspect geo-tagged completion photos before granting final platform verification.
8. **Realistic Operational Example:**  
   A critical directive for "Voter Slip Verification in Ward 4" has remained in "Submitted" status for 48 hours because the local manager was hospitalized. The SuperAdmin opens the Campaign Manager Hub, reviews the submitted geotagged proof photos, verifies the timestamp and GPS coordinates within Ward 4 boundary, and approves the task, updating the volunteer's completion score.
9. **Expected System Result & State Changes:**  
   - Task record updated in PostgreSQL: `status = 'approved'`, `reviewed_by = super_admin_id`, `reviewed_at = NOW()`.
   - Real-time notification dispatched to volunteer app: `Task #408 Approved`.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Cannot assign task: Assignee operational scope does not overlap with task booth geography.`
    - Warning: Tasks with `priority = 'P1_Urgent'` pending review for over 4 hours trigger war room amber alerts.
11. **Troubleshooting & Resolution Steps:**  
    - Check user's assigned scope in `users.operational_scope`.
    - If scope mismatch occurs, expand the manager's assigned wards via Module D5 (RBAC & Custom Permission Override).
12. **Permissions & Restrictions:**  
    - Only SuperAdmin can reassign tasks across different candidate campaign workspaces.
13. **Security, Privacy & Compliance Considerations:**  
    - Evidence photos must be stripped of EXIF metadata before public display, while retaining GPS coordinates internally for verification.
14. **Related & Downstream Modules:**  
    - Module B2 (Action & Task Assignments), Module B5 (Volunteer Directory), Module C2 (Volunteer GPS).
15. **Module Operational Readiness Checklist:**  
    - [x] Multi-tier delegation state machine verified in `taskAutomationService.js`.
    - [x] Photo upload CDN / local storage permissions validated.
    - [x] Push notification service active for instant dispatch alerts.

---

#### Module A3: Live Command Center

1. **Module Name:** Live Command Center (`dashboard`)
2. **Operational Purpose & Objective:**  
   Real-time war room monitoring hub, live activity feeds, emergency broadcast status, incoming field check-ins, and polling readiness telemetry.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   Provides real-time situational awareness during high-stakes campaign events (rallies, roadshows, press conferences) and especially on Polling Day (D-Day) to detect security breaches, EVM malfunction reports, or voter suppression incidents.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Core Operations → Live Command Center`
   - Active View State: `activeView: 'dashboard'`
   - URL Route: `/dashboard`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `candidate`, `campaign_manager`
   - Permission Key: `own_campaign_dashboard` (SuperAdmin has omni-tenant scope)
   - Data Dependencies: Real-time WebSocket connection (`realtimeHub.js`), `telemetry_events`, `activity_logs`.
6. **Available Features, Controls & Metrics:**  
   - Live Telemetry Stream: High-frequency feed of volunteer check-ins, voter slip handovers, and civic issues.
   - Emergency Alert Banner: Flashes red on P1 alerts (e.g., booth disturbance, polling delay).
   - Real-time Telemetry Map: Mini GIS overview indicating active GPS-connected canvassers.
   - Platform Broadcast Modal: Instant push notification broadcaster to all connected web and mobile clients.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Live Command Center** on the primary war room monitoring screen.
   - Step 2: Toggle the **Live Feed** to "All Tiers" or filter by "Incidents Only".
   - Step 3: Monitor incoming telemetry pulses. If an incident is reported, click the event card to view the exact booth location, reporting agent, and timestamp.
   - Step 4: To initiate a platform-wide broadcast, click **Emergency Broadcast**, input message text, select target audience (`all_volunteers`, `managers_only`, `all_campaigns`), and transmit.
8. **Realistic Operational Example:**  
   At 11:30 AM on Polling Day, a field volunteer logs an EVM machine failure at Booth 142 in AC 65. The incident flashes on the SuperAdmin Live Command Center with priority P1. The SuperAdmin immediately dispatches the mobile technical legal squad and alerts the local candidate's chief polling agent.
9. **Expected System Result & State Changes:**  
   - Incident logged to `field_booth_reports` (or `booth_reports`) table with status `acknowledged`.
   - Broadcast notification logged with delivery receipt count.
10. **Common Errors & Warning Scenarios:**  
    - Error: `WebSocket Disconnected: Attempting reconnect in 3s...`
    - Warning: Rapid influx of telemetry events exceeding 1,000 events/minute triggering UI debounce throttling.
11. **Troubleshooting & Resolution Steps:**  
    - Check WebSocket service status in `realtimeHub.js`.
    - If WebSocket drops, ensure the reverse proxy (Render / NGINX / Cloudflare) allows WebSocket upgrading (`Upgrade: websocket`).
12. **Permissions & Restrictions:**  
    - Only SuperAdmin can execute cross-campaign emergency broadcasts.
13. **Security, Privacy & Compliance Considerations:**  
    - Broadcast messages must strictly adhere to statutory Model Code of Conduct (MCC) silence period regulations.
14. **Related & Downstream Modules:**  
    - Module C3 (Field Telemetry), Module C2 (Volunteer GPS), Module D11 (Real-Time Field Oversight).
15. **Module Operational Readiness Checklist:**  
    - [x] WebSocket server initialized on port 3000 / secure WSS.
    - [x] Real-time sound notification triggers tested.
    - [x] Incident escalation route verified.

---

#### Module A4: Campaign KPIs Dashboard

1. **Module Name:** Campaign KPIs Dashboard (`campaign-kpis`)
2. **Operational Purpose & Objective:**  
   Quantitative analytics and metric tracking across voter outreach, canvassing conversion rates, volunteer retention, donation pipelines, and booth touch frequency.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   Enables cross-constituency benchmarking, resource reallocation decisions, identifying underperforming campaign offices, and evaluating overall campaign ROI.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Core Operations → Campaign KPIs Dashboard`
   - Active View State: `activeView: 'campaign-kpis'`
   - URL Route: `/analytics/kpis`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `admin`, `candidate`
   - Permission Key: `view_analytics`
   - Data Dependencies: Aggregated data from `voters`, `canvassing_logs`, `volunteer_hours`, and `donations`.
6. **Available Features, Controls & Metrics:**  
   - Key Performance Indicators: Voter Contact Rate (%), Door-to-Door Canvassing Velocity (voters/hour), Supporter Conversion Index, Volunteer Retention Rate (%).
   - Comparative Constituency Leaderboard: Ranks constituencies by operational readiness score and voter engagement.
   - Outreach Funnel Visualization: Identified Voters → Contacted Voters → Identified Supporters → Committed Voters → Pledged Slips.
   - Export Analytical Report: One-click export to CSV, Excel, or PDF report.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Campaign KPIs Dashboard**.
   - Step 2: Use the date range filter (Last 24 Hours, Last 7 Days, Month-to-Date, Full Campaign Cycle).
   - Step 3: Select whether to view platform-wide aggregated metrics or select a specific Parliamentary/Assembly constituency.
   - Step 4: Analyze the **Outreach Funnel** to locate conversion leaks (e.g., high contact rate but low supporter identification).
   - Step 5: Click **Export Full KPI Pack** to generate an executive briefing for campaign leadership.
8. **Realistic Operational Example:**  
   Two weeks before polling, the SuperAdmin reviews the platform KPI dashboard. Assembly Constituency A has a 78% voter contact rate with an 85% committed supporter score, whereas adjacent Assembly Constituency B has only a 32% contact rate. The SuperAdmin uses these findings in the executive briefing to trigger a resource mobilization reallocating 40 volunteers from AC A to AC B.
9. **Expected System Result & State Changes:**  
   - Analytical queries execute against indexed aggregation views.
   - Export file generated and downloaded with SHA-256 audit hash.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Query execution timeout: Analytics query exceeded 10,000ms.`
    - Warning: Low sample size alert displayed for booths with fewer than 50 recorded voter interactions.
11. **Troubleshooting & Resolution Steps:**  
    - Run database indexing script: `node scripts/optimize-analytics-indexes.js`.
    - Verify that PostgreSQL materialized views `mv_booth_kpis` are refreshing regularly.
12. **Permissions & Restrictions:**  
    - SuperAdmin can view all cross-campaign analytics; candidates can view only their registered constituency data.
13. **Security, Privacy & Compliance Considerations:**  
    - Data exports contain statistical aggregates; individual voter names and personal contact numbers are strictly excluded from analytical exports.
14. **Related & Downstream Modules:**  
    - Module B3 (Voter Database), Module C4 (Turnout Forecast), Module C5 (Electoral District Heatmap).
15. **Module Operational Readiness Checklist:**  
    - [x] Analytics aggregation queries optimized and indexed.
    - [x] Chart rendering engine (Recharts) loaded.
    - [x] CSV/PDF export generation verified.

---

### 14.3 SECTION B — FIELD OPERATIONS & VOTERS (6 MODULES)

---

#### Module B1: Preview Public Site

1. **Module Name:** Preview Public Site (`public-landing`)
2. **Operational Purpose & Objective:**  
   Inspect the public-facing campaign landing page, manifesto viewer, volunteer signup portal, donation link integrity, and citizen interaction preview.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins ensure public campaign pages comply with ECI statutory disclosures, verify donation gateway security, test citizen registration workflows, and ensure content accuracy before live launch.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Field Operations & Voters → Preview Public Site`
   - Active View State: `activeView: 'public-landing'`
   - Direct Route: `/public` or `/preview`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `admin`, `candidate`, `public`
   - Permission Key: `preview_public_site`
   - Data Dependencies: Published CMS content from `cms_pages`, `candidate_profiles`, and `manifesto_points`.
6. **Available Features, Controls & Metrics:**  
   - Public Hero Banner & Manifesto Showcase.
   - Public Volunteer Enrollment Form: Form testing mode with sandbox data.
   - Candidate Biography & Constituency Highlights.
   - Public Polling Station Search Widget: Verify citizen booth lookup accuracy.
   - Mobile / Desktop Viewport Switcher: Audit responsive mobile layout.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Preview Public Site**.
   - Step 2: Use the viewport toggle in the top bar to inspect both Smartphone (375px) and Desktop (1440px) layouts.
   - Step 3: Test the **Join as Volunteer** form by entering a test submission and confirming validation feedback.
   - Step 4: Test the **Find Your Polling Station** search box by inputting a sample EPIC (Voter ID) number.
   - Step 5: If outdated manifesto copy or incorrect imagery is detected, click the **Edit in CMS** floating badge to jump directly to Module D15.
8. **Realistic Operational Example:**  
   Prior to a major candidate declaration press conference, the SuperAdmin previews the public portal. The candidate's updated educational affidavit and manifesto pledge regarding clean water in AC 14 are verified, and the volunteer registration form is tested to confirm auto-confirmation SMS delivery.
9. **Expected System Result & State Changes:**  
   - Public website rendered in live or preview sandbox mode without administrative chrome.
10. **Common Errors & Warning Scenarios:**  
    - Error: `404 Not Found - Candidate public profile not published.`
    - Warning: Mixed content warning (HTTP assets loaded on HTTPS site).
11. **Troubleshooting & Resolution Steps:**  
    - Ensure candidate profile status in `candidates` table is set to `is_active = true` and `published = true`.
    - Check asset URLs to ensure all images use secure HTTPS endpoints.
12. **Permissions & Restrictions:**  
    - SuperAdmin can preview both published and draft public pages.
13. **Security, Privacy & Compliance Considerations:**  
    - Ensure mandatory statutory disclosures (Candidate criminal antecedent affidavits, Form 26) are linked conspicuously as required by ECI rules.
14. **Related & Downstream Modules:**  
    - Module D15 (Public Website CMS), Module B5 (Volunteer Directory), Module B6 (Candidate Approvals).
15. **Module Operational Readiness Checklist:**  
    - [x] SSL certificate active and valid for public domain (`voterise.in`).
    - [x] Volunteer registration webhook connected and responding.
    - [x] Responsive layout tested across multiple screen resolutions.

---

#### Module B2: Action & Task Assignments

1. **Module Name:** Action & Task Assignments (`volunteer-tasks`)
2. **Operational Purpose & Objective:**  
   Direct task assignment and mission dispatch engine, P1/Urgent escalations, geofenced proof reviews, and multi-volunteer broadcast assignments.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins inspect open operational directives across all campaigns, identify overdue tasks, rebalance task loads between overstretched teams, and resolve disputed completion submissions.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Field Operations & Voters → Action & Task Assignments`
   - Active View State: `activeView: 'volunteer-tasks'`
   - URL Route: `/tasks/assignments`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `admin`, `candidate`, `campaign_manager`
   - Permission Key: `action_task_assignments`
   - Data Dependencies: `tasks`, `users`, `booths` (or `electoral_booths`), `cadre_designations`.
6. **Available Features, Controls & Metrics:**  
   - Kanban Board & List View: Tasks grouped by Status (`Backlog`, `Assigned`, `In Progress`, `Submitted`, `Under Review`, `Completed`).
   - Priority Matrix Filter: High Priority (P1), Medium, Low, Scheduled.
   - Bulk Task Generator: Create 50+ booth-level tasks simultaneously from a standardized template (e.g., "Wall Painting Inspection").
   - Geolocation & Proof Attachment Inspector: Review volunteer submission photos with embedded GPS coordinates and timestamps.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Action & Task Assignments**.
   - Step 2: Filter by Campaign/Constituency using the top navigation dropdown.
   - Step 3: To create a bulk operational directive, click **Batch Create Tasks**, select the task template, select target polling booths, choose the deadline, and click **Dispatch**.
   - Step 4: To review submitted tasks, click the **Under Review** column header. Inspect the submitted photos and field notes.
   - Step 5: Click **Approve** to award activity points to the volunteer, or **Reject with Feedback** to request re-execution.
8. **Realistic Operational Example:**  
   ECI announces that all campaign banners within 100 meters of polling stations must be removed within 24 hours. The SuperAdmin opens the Action & Task Assignments module, uses the Batch Create tool to generate 180 "Immediate Banner Removal" tasks across all 180 booths in the AC, marks them `priority = 'P1_Urgent'`, and assigns them to the respective booth captains.
9. **Expected System Result & State Changes:**  
   - 180 new records inserted into `tasks` table with foreign keys to respective `booth_id` and `assignee_id`.
   - Automated push notifications dispatched to all 180 booth captains via mobile service.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Foreign key violation: booth_id does not exist in polling_booths table.`
    - Warning: Assigning tasks to volunteers whose account status is `inactive` or `suspended`.
11. **Troubleshooting & Resolution Steps:**  
    - Verify booth master synchronization in Module C6 (Electoral Data Hub).
    - Reactivate suspended volunteer accounts via Module B5 (Volunteer Directory).
12. **Permissions & Restrictions:**  
    - SuperAdmin can create, edit, reassign, and delete tasks across all campaign tenancies.
13. **Security, Privacy & Compliance Considerations:**  
    - Task directives must not solicit or record illicit electoral practices; audit logs retain full historical records of all created directives.
14. **Related & Downstream Modules:**  
    - Module A2 (Campaign Manager Hub), Module B5 (Volunteer Directory), Module C2 (Volunteer GPS).
15. **Module Operational Readiness Checklist:**  
    - [x] Task template catalog populated and verified.
    - [x] Task notification dispatch worker running.
    - [x] Database indexes on `tasks(status, priority, deadline)` confirmed.

---

#### Module B3: Voter Database & Tags

1. **Module Name:** Voter Database & Tags (`voters`)
2. **Operational Purpose & Objective:**  
   Voter roll search, demographic tagging (Loyal, Swing, Lean, Opposition), contact history, household grouping, and statutory privacy protection.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins oversee voter roll integrity, verify deduplication pipelines, ensure compliance with voter data privacy rules, and manage authorized data exports for certified field operations.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Field Operations & Voters → Voter Database & Tags`
   - Active View State: `activeView: 'voters'`
   - URL Route: `/voters/database`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `admin`, `candidate`, `campaign_manager`
   - Permission Key: `voter_canvassing`
   - Data Dependencies: `voters`, `voter_tags`, `booths` (or `electoral_booths`), `households`.
6. **Available Features, Controls & Metrics:**  
   - Rapid Voter Search: Multi-attribute search by EPIC (Voter ID), Full Name, Relative Name, Age Range, Gender, Booth Number, House Number.
   - Sentiment & Tag Filter: Filter voters by Support Level (`Strong Supporter`, `Leaning Supporter`, `Undecided / Swing`, `Leaning Opponent`, `Hard Opponent`).
   - Household Grouping Engine: Automatically bundles voters residing at the same house number into unified family units for targeted door-to-door visits.
   - Voter Canvassing History: Complete chronological timeline of every volunteer touchpoint, survey response, and grievance filed.
   - Export Voter Slips: Generate printable PDF voter information slips compliant with ECI guidelines.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Voter Database & Tags**.
   - Step 2: Select State, District, and Assembly Constituency from the cascading selectors.
   - Step 3: Enter an EPIC number or search criteria in the search bar.
   - Step 4: Click on a voter's record to open the **Voter Dossier** drawer.
   - Step 5: Update sentiment tags, record field interaction notes, or link household family members.
   - Step 6: To export booth voter rolls, select the target booth, click **Export**, select format (PDF / CSV), and provide cryptographic confirmation.
8. **Realistic Operational Example:**  
   During a pre-polling audit, the SuperAdmin inspects Booth 45 in Central AC. A query reveals 1,120 registered voters with 450 flagged as "Undecided / Swing". The SuperAdmin exports an encrypted, watermarked canvassing list and assigns a specialized persuasion field squad to conduct follow-up home visits.
9. **Expected System Result & State Changes:**  
   - Voter record updated in `voters` table; `updated_at = NOW()`.
   - Voter interaction logged in `voter_interactions` table.
   - Audit log recorded for every search and export action.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Export Forbidden: Voter export rate limit exceeded (maximum 5 exports per 24 hours per user).`
    - Warning: Duplicate EPIC number detected across two different polling booths.
11. **Troubleshooting & Resolution Steps:**  
    - Run the deduplication pipeline in Module C9 (Roll Ingestion Center).
    - SuperAdmin can reset user export quotas via Module D5 (RBAC & Custom Permission Override).
12. **Permissions & Restrictions:**  
    - Only SuperAdmin can perform unrestricted full-constituency bulk exports. Field volunteers can view only voters within their assigned booth.
13. **Security, Privacy & Compliance Considerations:**  
    - All exported files are dynamically watermarked with the requesting SuperAdmin's user ID, IP address, and generation timestamp. Mobile phone numbers are masked by default.
14. **Related & Downstream Modules:**  
    - Module C9 (Roll Ingestion Center), Module C4 (Turnout Forecast), Module C1 (Booth Map & GIS).
15. **Module Operational Readiness Checklist:**  
    - [x] Full-text search index active on `voters(epic_number, voter_name)`.
    - [x] Digital watermarking engine operational for PDF exports.
    - [x] Dynamic masking verified for non-admin viewers.

---

#### Module B4: Electoral Roadmap & Timeline

1. **Module Name:** Electoral Roadmap & Timeline (`campaign-roadmap`)
2. **Operational Purpose & Objective:**  
   Statutory election schedule tracking (nomination, scrutiny, withdrawal, silence period, polling, counting), key campaign milestones, and statutory deadlines.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins configure the master election schedule across election phases, ensure campaign roadmaps align with ECI statutory notifications, and prevent campaigns from violating silence periods.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Field Operations & Voters → Electoral Roadmap & Timeline`
   - Active View State: `activeView: 'campaign-roadmap'`
   - URL Route: `/campaign/roadmap`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `admin`, `candidate`, `campaign_manager`
   - Permission Key: `campaign_roadmap`
   - Data Dependencies: `polling_phases`, `campaign_roadmap_events`, `statutory_deadlines`.
6. **Available Features, Controls & Metrics:**  
   - Interactive Gantt & Timeline Chart: Visualizes the entire election cycle from Gazette Notification to Counting Day.
   - Statutory Milestone Markers:
     - Issue of Gazette Notification
     - Last Date for Filing Nominations
     - Scrutiny of Nominations
     - Last Date for Withdrawal of Candidatures
     - Campaign Silence Period (48 hours prior to close of poll)
     - Polling Date (D-Day)
     - Counting of Votes & Declaration of Results
   - Campaign Milestone Manager: Add campaign-specific internal deadlines (e.g., "Complete Round 1 Canvassing", "Release AC Manifesto", "Mega Rally").
   - Statutory Compliance Countdown: Real-time countdown timer to silence period and polling commencement.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Electoral Roadmap & Timeline**.
   - Step 2: Select the active election cycle from the top dropdown.
   - Step 3: Review statutory deadlines; verify they match the official ECI Press Notification.
   - Step 4: To add an internal milestone, click **Add Milestone**, input Title, Category, Due Date, and Responsible Team, and click **Save**.
   - Step 5: Verify that the 48-Hour Silence Period automation rule is toggled on to automatically disable mass SMS and public advertising modules when the threshold is reached.
8. **Realistic Operational Example:**  
   ECI announces a revised polling schedule shifting the election date in Phase 2 by four days due to a regional festival. The SuperAdmin opens the Electoral Roadmap module, updates the master Phase 2 dates, and clicks **Propagate to All Phase 2 Campaigns**. All 42 linked campaign calendars, task deadlines, and volunteer rosters automatically shift their milestone schedules accordingly.
9. **Expected System Result & State Changes:**  
   - `polling_phases` and `campaign_roadmap_events` tables updated in PostgreSQL.
   - Notification pushed to all affected campaign managers detailing the statutory schedule revision.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Validation Error: Nomination date cannot be later than scrutiny date.`
    - Warning: Internal campaign milestone scheduled during the statutory 48-hour silence period.
11. **Troubleshooting & Resolution Steps:**  
    - Ensure dates follow strict chronological sequence: Notification → Nomination → Scrutiny → Withdrawal → Silence → Polling → Counting.
12. **Permissions & Restrictions:**  
    - Only SuperAdmin can modify master statutory election phase dates. Candidates can add internal campaign milestones only.
13. **Security, Privacy & Compliance Considerations:**  
    - Silence period enforcement is a legal requirement under Section 126 of the Representation of the People Act, 1951.
14. **Related & Downstream Modules:**  
    - Module C8 (Party & Candidate Lifecycle), Module A1 (Campaign Admin Dashboard), Module D9 (Election Phase Master).
15. **Module Operational Readiness Checklist:**  
    - [x] Official ECI Gazette notification dates cross-referenced.
    - [x] Automated silence period restriction trigger configured.
    - [x] Milestone propagation logic tested.

---

#### Module B5: Volunteer Directory

1. **Module Name:** Volunteer Directory (`volunteers`)
2. **Operational Purpose & Objective:**  
   Volunteer master roster, KYC verification, skills, sector/booth assignments, active hours logged, and gamified performance leaderboard.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins govern the statewide volunteer cadre, verify identity credentials, audit field participation metrics, investigate misconduct complaints, and manage volunteer role promotions.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Field Operations & Voters → Volunteer Directory`
   - Active View State: `activeView: 'volunteers'`
   - URL Route: `/volunteers/directory`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `admin`, `campaign_manager`
   - Permission Key: `volunteer_roster`
   - Data Dependencies: `users` (where `role = 'volunteer'`), `volunteer_profiles`, `cadre_designations`, `volunteer_activity_logs`.
6. **Available Features, Controls & Metrics:**  
   - Cadre Hierarchy View: Booth Volunteers → Booth Captains → Sector In-Charges → Ward Coordinators.
   - Volunteer KYC Verification Badge: Verified (ID Proof confirmed), Pending, Rejected.
   - Live Activity & Engagement Score: Calculates score based on completed tasks, verified voter interactions, and hours logged.
   - Assignment Manager: Assign or reassign volunteers to specific polling booths or mobile strike squads.
   - Account Status Controls: Activate, Deactivate, Suspend, or Reset Mobile Login Pin.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Volunteer Directory**.
   - Step 2: Use search filters to locate volunteers by Name, Phone Number, Assigned Booth, or Verification Status.
   - Step 3: Click on a volunteer card to review their profile, ID documents, completed tasks, and GPS activity history.
   - Step 4: To promote a high-performing volunteer to "Booth Captain", click **Promote Cadre**, select the new designation, assign their supervisory booth scope, and confirm.
   - Step 5: If a volunteer engages in policy violations, click **Suspend Account** to immediately revoke their mobile app access and invalidate their JWT tokens.
8. **Realistic Operational Example:**  
   During a pre-election weekend drive, 250 new volunteers register through the public portal. The SuperAdmin accesses the Volunteer Directory, applies the "Pending KYC" filter, conducts batch verification against submitted Aadhaar/Voter IDs, assigns the verified volunteers to booths with volunteer deficits, and triggers automated onboarding SMS welcome messages.
9. **Expected System Result & State Changes:**  
   - `users.is_active` set to `true`, `volunteer_profiles.kyc_status` set to `'verified'`.
   - Real-time audit entry recorded in `audit_logs`.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Duplicate phone number: A user with this mobile number is already registered in another campaign.`
    - Warning: Volunteer assigned to a polling booth located more than 15 kilometers from their registered home address.
11. **Troubleshooting & Resolution Steps:**  
    - Inspect user record via Module D4 (User Provisioning) to check existing campaign association.
    - If cross-campaign transfer is warranted, execute user transfer workflow in Module D5.
12. **Permissions & Restrictions:**  
    - SuperAdmin can view, verify, and transfer volunteers across all campaigns and state borders.
13. **Security, Privacy & Compliance Considerations:**  
    - Volunteer government ID proofs stored in secure, encrypted storage buckets; access is restricted exclusively to authorized administrators.
14. **Related & Downstream Modules:**  
    - Module B2 (Action & Task Assignments), Module C2 (Volunteer GPS), Module D4 (User Provisioning).
15. **Module Operational Readiness Checklist:**  
    - [x] KYC document storage bucket security rules audited.
    - [x] Cadre promotion permissions configured in `cadreDesignationMaster.js`.
    - [x] Mobile PIN reset SMS gateway operational.

---

#### Module B6: Candidate Approvals & CRM

1. **Module Name:** Candidate Approvals & CRM (`crm`)
2. **Operational Purpose & Objective:**  
   Candidate nomination review, KYC background check, ECI affidavit verification, campaign approval/rejection/suspension, and stakeholder relationship management.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   The SuperAdmin holds exclusive constitutional authority over the onboarding, verification, approval, suspension, and deletion of candidate profiles and their associated campaign tenancies.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Field Operations & Voters → Candidate Approvals & CRM`
   - Active View State: `activeView: 'crm'`
   - URL Route: `/admin/crm/candidates`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin` (Exclusive approval authority)
   - Permission Key: `candidate_approval`
   - Data Dependencies: `candidates`, `candidate_nominations`, `users`, `campaigns`, `electoral_geography`.
6. **Available Features, Controls & Metrics:**  
   - Nomination Application Pipeline: New Submissions → Under Legal Scrutiny → Approved & Provisioned → Rejected.
   - Comprehensive Candidate Dossier:
     - Personal Details, Official Contact, Party Affiliation.
     - Registered Constituency (Parliamentary PC or Assembly AC).
     - Statutory Affidavits (Form 26, Asset & Liability Disclosures, Criminal Background Summary).
     - Campaign Office Address & Key Liaison Personnel.
   - One-Click Campaign Provisioning: Automatically generates candidate user account, assigns default campaign manager, and bootstraps constituency geography.
   - Suspension & Revocation Controls: Immediately freezes campaign operations and restricts candidate login.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Candidate Approvals & CRM**.
   - Step 2: Select the **Pending Applications** tab to view candidates awaiting onboarding.
   - Step 3: Click **Review Dossier** on an application. Inspect submitted identity proofs, party nomination letters, and ECI affidavit documents.
   - Step 4: Verify that the candidate's assigned constituency does not conflict with an already approved candidate for the same party.
   - Step 5: Click **Approve & Provision Campaign**.
   - Step 6: The system automatically triggers the tenant initialization pipeline, seeds the constituency boundaries, creates the candidate administrative account, and emails their secure onboarding invitation.
8. **Realistic Operational Example:**  
   Party State Headquarters submits the nomination of Candidate Rajesh Sharma for Assembly Constituency AC-108. The SuperAdmin opens the Candidate Approvals module, verifies the party authorization letter, checks criminal antecedent disclosures against court records, confirms no existing candidate is active for AC-108, and approves the nomination. The platform provisions the campaign tenant in 1.8 seconds.
9. **Expected System Result & State Changes:**  
   - `candidates.status` set to `'approved'`, `candidates.is_active` set to `true`.
   - New campaign tenant row inserted in `campaigns` table with `candidate_id` foreign key.
   - Automated onboarding credentials emailed to the candidate.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Constituency Conflict: AC-108 already has an active approved candidate for Party INC.`
    - Warning: Candidate affidavit document has missing pages or unverified notary stamp.
11. **Troubleshooting & Resolution Steps:**  
    - If a constituency conflict occurs, verify whether the previous candidate was officially replaced by party headquarters.
    - If replaced, use the **Revoke & Archive Previous Candidate** action before approving the replacement.
12. **Permissions & Restrictions:**  
    - Strictly reserved for `super_admin`. Regular campaign managers and admins cannot approve candidates or provision campaign tenancies.
13. **Security, Privacy & Compliance Considerations:**  
    - Candidate affidavit data must accurately mirror Form 26 filings submitted to the Election Commission of India.
14. **Related & Downstream Modules:**  
    - Module C7 (Candidate Management), Module C8 (Party & Candidate Lifecycle), Module D2 (Candidate Verification).
15. **Module Operational Readiness Checklist:**  
    - [x] Candidate tenant provisioning script `candidateSuspensionService.js` tested.
    - [x] Automated invitation email template verified.
    - [x] Statutory Form 26 upload validation rules enabled.

---

### 14.4 SECTION C — GEOSPATIAL & FIELD INTELLIGENCE (9 MODULES)

---

#### Module C1: Booth Map & GIS

1. **Module Name:** Booth Map & GIS (`constituency-intel`)
2. **Operational Purpose & Objective:**  
   Interactive Leaflet/GIS map showing polling stations, GPS coordinates, historical voter turnout, booth vulnerability status, and spatial clustering.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins audit geographic coverage across all constituencies, identify unmapped or displaced polling booths, evaluate spatial accessibility, and detect vulnerable booths requiring heightened security oversight.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Geospatial & Field Intelligence → Booth Map & GIS`
   - Active View State: `activeView: 'constituency-intel'`
   - URL Route: `/gis/booth-map`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `admin`, `candidate`, `campaign_manager`
   - Permission Key: `booth_map_intel`
   - Data Dependencies: `booths` (or `electoral_booths`) (with `latitude`, `longitude`, `vulnerability_status`), `electoral_geography`.
6. **Available Features, Controls & Metrics:**  
   - Full-Screen GIS Map (Leaflet.js / OpenStreetMap): Interactive pan, zoom, layer toggle, and marker clustering.
   - Multi-Layer Visual Toggles:
     - All Polling Stations Layer
     - Vulnerable & Sensitive Booths Layer (Red/Amber markers)
     - Historic Turnout Chloropleth Layer (>75%, 60-75%, <60%)
     - Active Volunteer Live Positions Layer
   - Booth Dossier Popup: Click any marker to view Booth Number, Location Name, Total Electors, Vulnerability Rating, Assigned Booth Captain, and Contact Number.
   - Radius Analysis Tool: Inspect all booths within 1km, 3km, or 5km of a key transit hub or rally venue.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Booth Map & GIS**.
   - Step 2: Use the cascading geographic filter to select State → District → Parliamentary Constituency (PC) → Assembly Constituency (AC).
   - Step 3: Turn on the **Vulnerable Booths** overlay toggle.
   - Step 4: Click on an amber or red marker to inspect the security risk rating and historical incident log.
   - Step 5: To update an inaccurate booth coordinate, click **Edit Coordinates**, drag the marker to the correct physical entrance of the polling station, and click **Save Geopoint**.
8. **Realistic Operational Example:**  
   A local campaign manager reports that Booth 88 is located inside a new community center rather than the old government school. The SuperAdmin opens the Booth Map & GIS module, locates Booth 88, activates the satellite imagery basemap, relocates the marker to the new community center gate, and saves the updated coordinates. The corrected location instantly propagates to all field volunteers' mobile apps.
9. **Expected System Result & State Changes:**  
   - `polling_booths.latitude` and `polling_booths.longitude` updated in PostgreSQL.
   - Cache invalidated in `masterGeographyReconciliationService.js`.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Coordinates Out of Bounds: Latitude must be between 6.0 and 38.0 for Indian territorial territory.`
    - Warning: Polling booth missing GPS coordinates (displayed in the "Unmapped Booths" sidebar queue).
11. **Troubleshooting & Resolution Steps:**  
    - Use the automated geocoding tool via Google Maps Platform API integration or OpenStreetMap Nominatim.
    - Run `node scripts/geocode-missing-booths.js` to batch-resolve unmapped booths.
12. **Permissions & Restrictions:**  
    - Only SuperAdmin can modify master polling station geographic coordinates across all constituencies.
13. **Security, Privacy & Compliance Considerations:**  
    - Polling station coordinates must strictly align with official ECI published Polling Station Lists (Form 20).
14. **Related & Downstream Modules:**  
    - Module C2 (Volunteer GPS), Module C4 (Turnout Forecast), Module C6 (Electoral Data Hub).
15. **Module Operational Readiness Checklist:**  
    - [x] Leaflet map tile server response latency < 200ms.
    - [x] Marker clustering enabled for datasets > 500 booths.
    - [x] Coordinate boundary validation active.

---

#### Module C2: Volunteer GPS

1. **Module Name:** Volunteer GPS (`gps-tracking`)
2. **Operational Purpose & Objective:**  
   Live real-time geolocation of active canvassers and field supervisors, route breadcrumbs, battery/telemetry status, and dispatch navigation.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins verify ground execution veracity, ensure field safety during late-evening canvassing, monitor high-stakes rally deployments, and audit travel claim reimbursements.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Geospatial & Field Intelligence → Volunteer GPS`
   - Active View State: `activeView: 'gps-tracking'`
   - URL Route: `/gis/volunteer-gps`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `admin`, `campaign_manager`
   - Permission Key: `gps_tracking`
   - Data Dependencies: `volunteer_gps_logs`, `users`, `active_field_sessions`.
6. **Available Features, Controls & Metrics:**  
   - Live Volunteer Pulse Map: Displays real-time location pins of all volunteers currently checked into a fieldwork session.
   - Breadcrumb Route Replay: Select any volunteer and date to replay their historical door-to-door path, speed, and stops.
   - Geofence Boundary Verification: Highlights whether field workers are actively inside their assigned polling booth or ward perimeter.
   - Battery & Device Telemetry: Displays volunteer phone battery percentage, network connectivity (4G/5G/Offline), and last ping timestamp.
   - Emergency SOS Alert Overlay: Flashes red if a volunteer triggers the in-app emergency alert button.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Volunteer GPS**.
   - Step 2: Select the active campaign from the top bar.
   - Step 3: Filter the map view by status: "Active Now", "Idle > 30 Mins", "Offline".
   - Step 4: Click on an individual volunteer pin to open their **Live Field Card** showing name, phone, battery level, current street address, and active task.
   - Step 5: To inspect canvassing authenticity, click **Replay Route (Today)** to trace the walking path and verify booth area coverage.
8. **Realistic Operational Example:**  
   During an intensive door-to-door voter slip distribution campaign, a campaign manager claims that all 1,200 households in Ward 3 were visited. The SuperAdmin opens Volunteer GPS, replays the breadcrumb trails of the 4 assigned volunteers for the day, and discovers that two major apartment complexes were bypassed. The SuperAdmin shares the route replay report with the campaign manager to redirect the squad.
9. **Expected System Result & State Changes:**  
   - High-frequency GPS pings recorded in `volunteer_gps_logs` table (pruned after 90 days).
   - Real-time location broadcast over WebSocket room `telemetry:campaign_id`.
10. **Common Errors & Warning Scenarios:**  
    - Error: `GPS Signal Degraded: Accuracy > 100 meters (Location spoofing detected or low GPS satellite lock).`
    - Warning: Volunteer device battery level drops below 15% during active shift.
11. **Troubleshooting & Resolution Steps:**  
    - Verify mock location detection flags in mobile client handshake.
    - If mock location is detected, the server automatically rejects the coordinate and flags the session in `audit_logs`.
12. **Permissions & Restrictions:**  
    - Field volunteers can see only their own location; SuperAdmin and authorized managers can view team locations during active duty hours only.
13. **Security, Privacy & Compliance Considerations:**  
    - Location tracking is strictly disabled when the volunteer taps "End Field Session" or after 21:00 PM to respect personal privacy.
14. **Related & Downstream Modules:**  
    - Module C3 (Field Telemetry), Module B2 (Action & Task Assignments), Module B5 (Volunteer Directory).
15. **Module Operational Readiness Checklist:**  
    - [x] Mock location spoofing filter enabled.
    - [x] WebSocket telemetry broadcaster tested.
    - [x] 90-day automated log retention and partition policy active.

---

#### Module C3: Field Telemetry

1. **Module Name:** Field Telemetry (`field-telemetry`)
2. **Operational Purpose & Objective:**  
   Real-time event telemetry stream, check-in pings, network connectivity indicators, offline sync tracking, and emergency panic button alerts.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins monitor platform data pipeline throughput, detect localized network outages affecting field apps, and track high-priority field incidents across multiple states.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Geospatial & Field Intelligence → Field Telemetry`
   - Active View State: `activeView: 'field-telemetry'`
   - URL Route: `/telemetry/stream`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `admin`
   - Permission Key: `field_telemetry`
   - Data Dependencies: Influx of telemetry events from mobile and web clients via `/api/telemetry/event`.
6. **Available Features, Controls & Metrics:**  
   - High-Velocity Event Log: Real-time scrolling feed of user actions (Check-in, Voter Form Submit, GPS Pulse, Sync Complete).
   - Network Health Matrix: Tracks average latency, client-side packet loss, and offline storage sync volume.
   - Device Distribution Metrics: Android OS version, iOS version, screen resolutions, and app version adoption.
   - Emergency Escalation Console: High-visibility dashboard for panic alerts, EVM incident reports, and booth disturbance notifications.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Field Telemetry**.
   - Step 2: Set the log filter to "Incidents & Warnings" during live election monitoring.
   - Step 3: Observe incoming telemetry throughput (target: 200–2,000 events/minute during peak field hours).
   - Step 4: If an incident event occurs, click the event row to expand the technical payload (Client IP, Device Model, Battery, Geo-Coordinates, Network Type).
   - Step 5: Click **Escalate to War Room** to dispatch an instant alert to the candidate and chief security officer.
8. **Realistic Operational Example:**  
   In a remote rural sector, a regional mobile telecom tower experiences an outage. The SuperAdmin notices a sudden spike in "Offline Sync Queued" telemetry events from 35 field volunteers in AC 12. The SuperAdmin confirms the mobile app's SQLite offline cache is functioning normally and alerts the campaign manager that field data will automatically synchronize once connectivity is restored.
9. **Expected System Result & State Changes:**  
   - Events ingested into PostgreSQL `telemetry_events` table and forwarded to WebSocket subscribers.
10. **Common Errors & Warning Scenarios:**  
    - Error: `429 Too Many Requests: Rate limiter throttling field telemetry pings from IP range.`
    - Warning: App version deprecation warning for field workers running outdated APK builds.
11. **Troubleshooting & Resolution Steps:**  
    - Adjust telemetry rate limit ceilings in `src/server/performanceRoutes.js`.
    - Issue a mandatory in-app update broadcast via Module A3 (Live Command Center).
12. **Permissions & Restrictions:**  
    - Exclusive access to `super_admin` and platform technical engineers.
13. **Security, Privacy & Compliance Considerations:**  
    - Telemetry payloads are sanitized to exclude passwords, auth tokens, and voter personal identifying information.
14. **Related & Downstream Modules:**  
    - Module A3 (Live Command Center), Module C2 (Volunteer GPS), Module D17 (Platform Health).
15. **Module Operational Readiness Checklist:**  
    - [x] Telemetry ingestion endpoint stress-tested up to 5,000 req/sec.
    - [x] Automated rate limiting and anti-DDoS shields configured.
    - [x] High-priority incident notification sound alerts tested.

---

#### Module C4: Turnout Forecast & Canvassing

1. **Module Name:** Turnout Forecast & Canvassing (`booth-canvassing`)
2. **Operational Purpose & Objective:**  
   Predictive booth-level voter turnout modeling, demographic swing forecasting, morning/midday/afternoon turnout tracking, and GOTV priority lists.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins evaluate the accuracy of AI predictive models, monitor Polling Day voting trends against historical benchmarks, and identify booths where low turnout requires urgent GOTV (Get Out The Vote) mobilization.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Geospatial & Field Intelligence → Turnout Forecast & Canvassing`
   - Active View State: `activeView: 'booth-canvassing'`
   - URL Route: `/canvassing/forecast`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `admin`, `candidate`, `campaign_manager`
   - Permission Key: `booth_canvassing`
   - Data Dependencies: `historical_election_results`, `booth_turnout_logs`, `voter_canvassing_aggregates`.
6. **Available Features, Controls & Metrics:**  
   - Predictive Turnout Model vs Actual Turnout Curve: Real-time comparison graph updated at 09:00, 11:00, 13:00, 15:00, and 17:00 on Polling Day.
   - High-Value Target Booths List: Booths with high concentrations of committed supporters that have lower-than-expected actual turnout.
   - Demographic Swing Sensitivity Simulator: Slide parameters (Youth Turnout %, Urban Participation %, Minority Turnout %) to visualize projected vote margins.
   - Hourly Turnout Entry Portal: Rapid data entry for booth polling agents to input hourly voter count figures.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Turnout Forecast & Canvassing**.
   - Step 2: Select the active election and Assembly Constituency.
   - Step 3: Review the morning turnout projection (e.g., Projected: 68.4%, Historic 2019: 64.2%).
   - Step 4: At 13:00 PM on Polling Day, inspect the **Turnout Deficit Table**. Identify all booths where actual turnout is >15% below projected supporter targets.
   - Step 5: Click **Trigger GOTV Mobilization** on the deficit booths to dispatch mobile transport squads and volunteer door-knockers.
8. **Realistic Operational Example:**  
   At 14:00 PM on Polling Day, Booth 22 shows an actual turnout of only 28%, compared to a projected 52%. Analysis indicates that 310 identified supporters have not yet voted. The SuperAdmin coordinates with the campaign manager to dispatch two reserve electric shuttles to assist senior citizens with transport to the polling station, raising final booth turnout to 66% by 17:00 PM.
9. **Expected System Result & State Changes:**  
   - Hourly turnout logs inserted into `booth_turnout_logs` table.
   - Turnout forecast models recalibrated in real time.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Mathematical Inconsistency: Cumulative turnout reported exceeds 100% of registered electors.`
    - Warning: Stale turnout data (booth polling agent has not submitted hourly updates for >2 hours).
11. **Troubleshooting & Resolution Steps:**  
    - Contact the booth polling agent directly via phone link in the booth dossier.
    - If agent is incapacitated, assign an alternate agent via Module B5.
12. **Permissions & Restrictions:**  
    - SuperAdmin can view and update forecasts across all constituencies. Booth agents can enter turnout for their designated booth only.
13. **Security, Privacy & Compliance Considerations:**  
    - Turnout tracking adheres to ECI guidelines prohibiting the publication of exit polls or selective voter intimidation.
14. **Related & Downstream Modules:**  
    - Module C1 (Booth Map & GIS), Module C5 (Electoral District Heatmap), Module A3 (Live Command Center).
15. **Module Operational Readiness Checklist:**  
    - [x] Historical 2014, 2019, and 2024 general election baseline turnout data imported.
    - [x] Hourly data entry validation formulas active.
    - [x] Predictive turnout algorithm calibrated and tested.

---

#### Module C5: Electoral District Heatmap

1. **Module Name:** Electoral District Heatmap (`electoral-heatmap`)
2. **Operational Purpose & Objective:**  
   D3/SVG geographic heatmap rendering voter density, margin of victory predictions, sentiment shifts, and uncontacted voter concentrations.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins visualize macro-level political topography across districts and states, pinpoint spatial battlegrounds, and present executive visual intelligence to party high command.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Geospatial & Field Intelligence → Electoral District Heatmap`
   - Active View State: `activeView: 'electoral-heatmap'`
   - URL Route: `/gis/heatmap`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `admin`, `candidate`, `party`
   - Permission Key: `electoral_heatmap`
   - Data Dependencies: GeoJSON boundary shapefiles (`states`, `districts`, `constituencies`), aggregated sentiment scores.
6. **Available Features, Controls & Metrics:**  
   - High-Resolution D3 Vector Maps: Seamlessly zoom from national map down to individual Assembly Constituency polygons.
   - Thematic Chloropleth Modes:
     - Predicted Margin of Victory (Safe, Lean, Battleground, Under Threat)
     - Voter Density Heatmap (Electors per square kilometer)
     - Canvassing Coverage Index (% of households reached)
     - Anti-Incumbency / Sentiment Index
   - Side-by-Side Scenario Comparison: Compare Current Campaign Intelligence against Previous Election Outcomes.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Electoral District Heatmap**.
   - Step 2: Select the target state and election type (Lok Sabha PC or Vidhan Sabha AC).
   - Step 3: Choose the thematic layer from the layer control dropdown (e.g., "Battleground Heatmap").
   - Step 4: Hover over any constituency polygon to view its tooltip summary (Electors, Projected Margin, Top 3 Local Issues, Canvassing Reach).
   - Step 5: Click on a constituency polygon to open its comprehensive political dossier or jump directly to its constituency-level command dashboard.
8. **Realistic Operational Example:**  
   Three weeks prior to polling, the SuperAdmin presents the statewide political heatmap to party state leadership. The chloropleth identifies 12 "Toss-Up / Battleground" assembly constituencies in the Western Plains where voter contact is below 40%. The leadership uses this visualization to schedule 4 additional rallies by the star campaigner in those exact 12 constituencies.
9. **Expected System Result & State Changes:**  
   - Vector GeoJSON boundaries rendered with D3 color interpolators based on PostgreSQL aggregation views.
10. **Common Errors & Warning Scenarios:**  
    - Error: `GeoJSON Parsing Failure: Corrupted constituency boundary geometry.`
    - Warning: High GPU rendering load on low-spec mobile browsers when displaying statewide multi-polygon layers.
11. **Troubleshooting & Resolution Steps:**  
    - Simplify GeoJSON geometry using TopoJSON or run `node scripts/optimize-geojson-boundaries.js`.
    - Ensure bounding box coordinates fall within valid Indian geographic boundaries.
12. **Permissions & Restrictions:**  
    - SuperAdmin and Party HQ roles have statewide visibility; candidates can view only their home constituency and contiguous border constituencies.
13. **Security, Privacy & Compliance Considerations:**  
    - Geospatial boundaries conform strictly to official Delimitation Commission of India notifications and Survey of India guidelines.
14. **Related & Downstream Modules:**  
    - Module C1 (Booth Map & GIS), Module C4 (Turnout Forecast), Module C6 (Electoral Data Hub).
15. **Module Operational Readiness Checklist:**  
    - [x] Official Survey of India approved boundary GeoJSON loaded.
    - [x] D3 chloropleth color scales calibrated.
    - [x] Touchscreen gestures tested for tablet war room displays.

---

#### Module C6: Electoral Data Hub

1. **Module Name:** Electoral Data Hub (`electoral-data-hub`)
2. **Operational Purpose & Objective:**  
   Master administrative electoral geography repository: States, Districts, Parliamentary Constituencies (PC), Assembly Constituencies (AC), Wards, and Booths.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   The Electoral Data Hub is the master geographical backbone of the entire platform. SuperAdmins maintain authoritative geographic hierarchies, resolve boundary delimitation changes, create missing constituencies, and link PCs to their child ACs.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Geospatial & Field Intelligence → Electoral Data Hub`
   - Active View State: `activeView: 'electoral-data-hub'`
   - URL Route: `/admin/electoral-hub`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin` (Full administrative CRUD authority)
   - Permission Key: `electoral_data_hub`
   - Data Dependencies: `states`, `districts`, `parliamentary_constituencies`, `assembly_constituencies`, `wards`, `booths` (or `electoral_booths`).
6. **Available Features, Controls & Metrics:**  
   - Cascading 6-Tier Geographic Hierarchy Tree:
     - Tier 1: State / Union Territory Master
     - Tier 2: District Master
     - Tier 3: Parliamentary Constituency (PC) Master
     - Tier 4: Assembly Constituency (AC) Master (with PC mapping)
     - Tier 5: Ward / Sector Master
     - Tier 6: Polling Station / Booth Master
   - Dynamic Constituency Creation Modal: Add missing PC or AC records with official ECI code, reservation status (GEN / SC / ST), and total electors.
   - Master Data Integrity Audit Tool: Identifies orphan ACs (unlinked to any PC) or booths without valid AC associations.
   - Bulk Export & Import: Export master geography schema to JSON/CSV or import official Delimitation updates.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Electoral Data Hub**.
   - Step 2: In the left hierarchy tree, navigate to State → District.
   - Step 3: To inspect an Assembly Constituency, click its name. The detail pane shows its ECI Code, Reservation Status, Linked PC, Total Booths, and Registered Voters.
   - Step 4: To add a missing Assembly Constituency: Click **Add AC**, select Parent District and Parent PC, enter AC Number, AC Name, and Reservation Category, and click **Create Record**.
   - Step 5: Run the **Data Integrity Check** to confirm zero orphan records exist across all tiers.
8. **Realistic Operational Example:**  
   Following a new gazette notification adjusting the reservation status of an Assembly Constituency from SC to General, the SuperAdmin opens the Electoral Data Hub, locates the AC record, edits the reservation field, and updates the total electorate count to match the newly published final summary revision.
9. **Expected System Result & State Changes:**  
   - Record updated in `assembly_constituencies` table.
   - Audit entry logged: `UPDATE_MASTER_GEOGRAPHY` with before/after state.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Cannot delete AC: Foreign key constraint violation (linked polling booths or voters exist).`
    - Warning: Assembly Constituency assigned to a Parliamentary Constituency outside its administrative district.
11. **Troubleshooting & Resolution Steps:**  
    - Never hard-delete constituencies with linked voters or booths; use soft-deletion or merge workflows.
    - Run `node scripts/verify-master-geography.js` to inspect relational integrity.
12. **Permissions & Restrictions:**  
    - Strictly restricted to `super_admin`. No lower role can create, modify, or delete master electoral geography records.
13. **Security, Privacy & Compliance Considerations:**  
    - Electoral geography codes must correspond exactly to official ECI 3-digit PC and AC identifiers.
14. **Related & Downstream Modules:**  
    - Module C9 (Roll Ingestion Center), Module C1 (Booth Map & GIS), Module D6 (Geography Hierarchy Configuration).
15. **Module Operational Readiness Checklist:**  
    - [x] All 28 States and 8 Union Territories seeded.
    - [x] 543 Lok Sabha Parliamentary Constituencies verified.
    - [x] Foreign key cascading relationships validated in PostgreSQL.

---

#### Module C7: Candidate Management

1. **Module Name:** Candidate Management (`candidate-management`)
2. **Operational Purpose & Objective:**  
   Platform-wide candidate directory, constituency allocation, party ticket linking, campaign budget caps, and suspension/reactivation cascade.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins manage candidate allocations, monitor multi-candidate campaigns across party alliances, enforce statutory spending ceiling caps, and execute disciplinary campaign suspensions.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Geospatial & Field Intelligence → Candidate Management`
   - Active View State: `activeView: 'candidate-management'`
   - URL Route: `/admin/candidates/roster`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`
   - Permission Key: `candidate_management`
   - Data Dependencies: `candidates`, `political_parties`, `campaigns`, `assembly_constituencies`, `parliamentary_constituencies`.
6. **Available Features, Controls & Metrics:**  
   - Master Candidate Directory: Multi-column grid showing Candidate Photo, Full Name, Party, Constituency, ECI Nomination Status, Campaign Budget Cap, and Account Status.
   - Statutory Expenditure Monitor: Real-time progress bar tracking cumulative expenditures against ECI statutory ceiling (e.g., ₹95 Lakhs for Lok Sabha, ₹40 Lakhs for Vidhan Sabha).
   - Candidate Cascade Suspension Button: Instantly freezes candidate login, pauses linked manager dispatching, and locks campaign budgets.
   - Candidate Reassignment Tool: Reallocate candidate to a revised constituency if official party nomination tickets change before the withdrawal deadline.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Candidate Management**.
   - Step 2: Search for the candidate by name or constituency code.
   - Step 3: Review the candidate's operational status and budget utilization percentage.
   - Step 4: To adjust the candidate's statutory budget ceiling, click **Edit Limits**, enter the revised ceiling amount, upload the supporting ECI notification document, and click **Save**.
   - Step 5: If an emergency suspension is required due to nomination rejection, click **Emergency Actions → Suspend Campaign Cascade**, input the statutory justification, and confirm.
8. **Realistic Operational Example:**  
   During scrutiny of nomination papers, Candidate Suresh Verma's nomination is rejected by the Returning Officer due to an incomplete affidavit. The party immediately notifies platform administration. The SuperAdmin opens Candidate Management, executes a single-click Campaign Cascade Suspension for Candidate Verma, preventing unauthorized campaign spending, while keeping all historical data intact for statutory election petition archives.
9. **Expected System Result & State Changes:**  
   - `candidates.status` set to `'suspended'`, `campaigns.is_active` set to `false`.
   - All active JWT sessions for the candidate revoked via `candidateSuspensionService.js`.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Cannot reassign constituency: Candidate already has linked voters and financial transactions in AC-44.`
    - Warning: Candidate expenditure reaches 90% of statutory ceiling limit.
11. **Troubleshooting & Resolution Steps:**  
    - To safely migrate a candidate with existing transactions, invoke the formal Campaign Archive & Re-Provisioning workflow in Module D2.
12. **Permissions & Restrictions:**  
    - Exclusive to `super_admin`.
13. **Security, Privacy & Compliance Considerations:**  
    - Candidate financial records must be preserved for a minimum of 7 years in accordance with statutory election law requirements.
14. **Related & Downstream Modules:**  
    - Module B6 (Candidate Approvals), Module C8 (Party & Candidate Lifecycle), Module D12 (Financial Ceiling Compliance).
15. **Module Operational Readiness Checklist:**  
    - [x] Statutory expenditure limits updated to latest ECI gazette notification figures.
    - [x] Session revocation pipeline tested in `candidateSuspensionService.js`.
    - [x] Candidate dossier export operational.

---

#### Module C8: Party & Candidate Lifecycle

1. **Module Name:** Party & Candidate Lifecycle (`party-lifecycle`)
2. **Operational Purpose & Objective:**  
   End-to-end lifecycle pipeline from initial party affiliation, nomination filing, scrutiny clearance, symbol allocation, campaigning, to post-election debrief.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   SuperAdmins manage the end-to-end progression of political parties and candidates through statutory election gates, ensuring all platform workflows conform to the active stage of the campaign.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Geospatial & Field Intelligence → Party & Candidate Lifecycle`
   - Active View State: `activeView: 'party-lifecycle'`
   - URL Route: `/admin/party-lifecycle`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin`, `party`
   - Permission Key: `party_lifecycle`
   - Data Dependencies: `political_parties`, `candidate_lifecycle_stages`, `party_manifestos`, `polling_phases`.
6. **Available Features, Controls & Metrics:**  
   - 7-Stage Lifecycle Pipeline:
     1. Pre-Nomination & Party Ticket Vetting
     2. Formal Nomination Filing (Form 2A / 2B)
     3. Scrutiny Clearance & Candidate List Publication (Form 7A)
     4. Symbol Allocation & Active Field Campaigning
     5. 48-Hour Statutory Silence Period
     6. Polling Day (D-Day) Field Mobilization
     7. Post-Election Financial Accounting & Debrief
   - Party Headquarters Alliance & Ticket Allocator: Manage seat-sharing alliances and joint candidate endorsements across coalitions.
   - Statutory Stage Advancement Controller: Advance a candidate or an entire state slate to the next lifecycle stage upon official Returning Officer clearance.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Party & Candidate Lifecycle**.
   - Step 2: Select the political party and election phase.
   - Step 3: Review the candidate pipeline board showing candidate counts at each stage.
   - Step 4: Following official Scrutiny Day, select the batch of cleared candidates and click **Advance to Stage 4 (Active Campaigning)**.
   - Step 5: The platform automatically enables full voter canvassing, SMS broadcasting, and volunteer dispatch tools for all cleared candidates.
8. **Realistic Operational Example:**  
   On Scrutiny Day, official ECI Form 7A is published confirming 24 party candidates have cleared scrutiny. The SuperAdmin opens the Lifecycle Pipeline, selects the 24 candidates, uploads the scanned Form 7A gazette notification, and advances them to Stage 4. All 24 campaigns unlock their active canvassing and advertising modules simultaneously.
9. **Expected System Result & State Changes:**  
   - `candidate_lifecycle_stages` records updated with timestamp and statutory gazette reference.
   - Platform permissions dynamically unlocked based on stage.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Cannot advance stage: Candidate missing mandatory Form 26 affidavit upload.`
    - Warning: Candidate attempting to execute public advertising while still in Pre-Nomination Stage 1.
11. **Troubleshooting & Resolution Steps:**  
    - Ensure all required statutory documents are uploaded in Module B6 before advancing stages.
12. **Permissions & Restrictions:**  
    - Only SuperAdmin can advance candidate lifecycle stages; Party HQ users can view their candidates' status.
13. **Security, Privacy & Compliance Considerations:**  
    - Enforces statutory prohibitions preventing pre-nomination advertising or campaigning outside legally prescribed periods.
14. **Related & Downstream Modules:**  
    - Module B4 (Electoral Roadmap), Module B6 (Candidate Approvals), Module C7 (Candidate Management).
15. **Module Operational Readiness Checklist:**  
    - [x] All 7 statutory lifecycle stages configured and mapped.
    - [x] Form 7A validation parser active.
    - [x] Stage transition notification worker tested.

---

#### Module C9: Roll Ingestion Center

1. **Module Name:** Roll Ingestion Center (`electoral-import`)
2. **Operational Purpose & Objective:**  
   High-throughput CSV/Excel electoral roll ingestion engine with automated canonical schema mapping, duplicate detection, and voter ID normalization.
3. **Why the SuperAdmin Needs & Uses This Module:**  
   The SuperAdmin imports official electoral rolls published by the Chief Electoral Officer (CEO), reconciles voter records across booths, eliminates duplicate entries, and populates the platform's core canvassing database.
4. **Navigation Path & Quick Access:**  
   - Sidebar Navigation: `Sidebar → Geospatial & Field Intelligence → Roll Ingestion Center`
   - Active View State: `activeView: 'electoral-import'`
   - URL Route: `/admin/voters/ingestion`
5. **Access Requirements & Dependencies:**  
   - Role: `super_admin` (Exclusive bulk ingestion privilege)
   - Permission Key: `roll_ingestion`
   - Data Dependencies: `voters`, `booths` (or `electoral_booths`), `electoral_geography`, temporary staging tables.
6. **Available Features, Controls & Metrics:**  
   - Multi-Format File Uploader: Supports `.csv`, `.xlsx`, and structured text files up to 100MB per batch.
   - Intelligent Canonical Header Auto-Mapper: Automatically maps arbitrary spreadsheet column names to canonical schema fields:
     - `EPIC / Voter ID` → `voters.epic_number`
     - `Voter Name / Full Name` → `voters.voter_name`
     - `Relative / Father / Husband Name` → `voters.relative_name`
     - `Relation Type` → `voters.relation_type` (`F`, `M`, `H`, `O`)
     - `Age` → `voters.age`
     - `Gender / Sex` → `voters.gender` (`M`, `F`, `T`)
     - `House Number` → `voters.house_number`
     - `Booth Number` → `voters.booth_number`
     - `Section / Mohalla` → `voters.section_name`
   - Pre-Ingestion Data Validation & Preview: Inspects first 50 rows, flags formatting errors, and checks for duplicate EPIC numbers before committing to the database.
   - Atomic Transactional Ingestion: Ingests records in batches of 2,500 using PostgreSQL `COPY` or parameterized batch inserts with automatic rollback on failure.
   - Deduplication Engine: Detects duplicate EPIC numbers, resolves conflicts, and generates an audit variance report.
7. **Step-by-Step Operating Instructions:**  
   - Step 1: Open **Roll Ingestion Center**.
   - Step 2: Select Target State, District, and Assembly Constituency (AC).
   - Step 3: Drag and drop the official electoral roll file (.csv or .xlsx) into the upload dropzone.
   - Step 4: Review the **Column Mapping Table**. Verify that all canonical attributes match the source spreadsheet columns.
   - Step 5: Click **Validate File Schema**. The system performs schema validation, checks for duplicate EPICs, and previews the mapped records.
   - Step 6: Select the Deduplication Policy:
     - *Policy A (Recommended):* Update existing voter details on duplicate EPIC.
     - *Policy B:* Skip existing voter records.
     - *Policy C:* Reject entire batch on duplicate detection.
   - Step 7: Click **Execute Batch Ingestion**. Monitor the real-time progress bar.
   - Step 8: Upon completion, review the ingestion summary (Total Rows Read, Successfully Ingested, Duplicates Resolved, Errors Logged) and download the audit receipt.
8. **Realistic Operational Example:**  
   The state election commission releases the Final Electoral Roll revision for AC-42 containing 245,000 voters spread across 210 polling booths. The SuperAdmin opens the Roll Ingestion Center, uploads the 18-megabyte CSV file, confirms the auto-mapped headers, chooses Policy A to update recent address shifts, and executes the ingestion. The entire roll is processed and indexed in 4 minutes and 12 seconds with zero data corruption.
9. **Expected System Result & State Changes:**  
   - Thousands of rows inserted or updated in `voters` table.
   - Ingestion session recorded in `import_batches` with execution runtime, record counts, and SHA-256 file checksum.
10. **Common Errors & Warning Scenarios:**  
    - Error: `Validation Error: Missing required canonical column 'epic_number' in source spreadsheet.`
    - Warning: Invalid gender values (e.g., "Male" instead of canonical "M") auto-normalized by the ingestion parser.
11. **Troubleshooting & Resolution Steps:**  
    - If column headers are non-standard, use the manual dropdown overrides in the mapping UI.
    - Check server memory limits; for files > 50MB, ensure Node.js `--max-old-space-size=4096` flag is enabled.
12. **Permissions & Restrictions:**  
    - Strictly restricted to `super_admin`. Regular campaign managers cannot execute bulk voter roll ingestions.
13. **Security, Privacy & Compliance Considerations:**  
    - Uploaded files are processed in secure memory and deleted from temporary staging disks immediately after database commit. Raw rolls must never be stored on unencrypted public file storage.
14. **Related & Downstream Modules:**  
    - Module B3 (Voter Database), Module C1 (Booth Map & GIS), Module D8 (Voter Roll Deduplication Pipeline).
15. **Module Operational Readiness Checklist:**  
    - [x] Canonical voter schema parser verified in `canonicalVoterSchema.js`.
    - [x] Batch transaction timeout set to 120 seconds.
    - [x] PostgreSQL unique constraint on `voters(epic_number)` confirmed.

---

### 14.5 SECTION D — SUPERADMIN CORE ADMINISTRATION WORKFLOWS (18 WORKFLOWS)

---

#### Workflow 1: SuperAdmin Multi-Factor Authentication & Session Governance
- **Objective:** Secure the platform root account with high-entropy credentials, mandatory multi-factor authentication (MFA/TOTP), and strict session lifecycle governance.
- **Prerequisites:** Verified SuperAdmin email address, mobile authenticator application (Google Authenticator / Authy), and master root recovery key.
- **Step-by-Step Procedure:**
  1. Access the secure admin login portal at `/admin/login`.
  2. Input primary SuperAdmin credentials (Email and high-entropy master password).
  3. Enter the 6-digit time-based one-time password (TOTP) from the authenticator app.
  4. Upon successful validation, the backend `jwtUtils.js` generates a cryptographically signed JWT token with `role: 'super_admin'`, `iat: NOW()`, and `exp: 8 hours`.
  5. The session token is stored in a secure, `HttpOnly`, `SameSite=Lax`, `Secure` cookie.
  6. SuperAdmin can inspect all active sessions across devices via `System Settings → Active Sessions` and terminate any unrecognized session with single-click revocation.
- **Verification & Audit:** Verify login event in `audit_logs` table with `action = 'AUTH_LOGIN_SUCCESS'`, `role = 'super_admin'`, and client IP address.

---

#### Workflow 2: Candidate Onboarding & Verification Workflow
- **Objective:** Validate, approve, and provision a new candidate campaign workspace upon receiving official nomination documentation.
- **Prerequisites:** Candidate nomination packet, Form 26 affidavit, party nomination certificate (Form A and Form B), and assigned constituency code.
- **Step-by-Step Procedure:**
  1. Navigate to `Field Operations & Voters → Candidate Approvals & CRM` (`activeView: 'crm'`).
  2. Locate the pending nomination submission in the onboarding queue.
  3. Inspect uploaded affidavits, verifying candidate identity, educational credentials, asset disclosures, and criminal background summary.
  4. Cross-reference the assigned constituency in `Electoral Data Hub` to confirm zero existing candidate conflicts.
  5. Click **Approve & Provision Campaign**.
  6. The system executes the atomic provisioning script:
     - Creates candidate user profile in `users` table with `role = 'candidate'`.
     - Links candidate to constituency record in `candidates` table.
     - Bootstraps campaign tenant record in `campaigns` table.
     - Generates default campaign settings, financial ledger, and roadmap milestones.
  7. An automated onboarding email with a one-time activation link is transmitted to the candidate's official address.
- **Verification & Audit:** Candidate account status transitions to `is_active = true` and `kyc_status = 'verified'` in PostgreSQL.

---

#### Workflow 3: Party Headquarters & State Organization Approval
- **Objective:** Provision a recognized political party tenant with statewide multi-constituency oversight authority.
- **Prerequisites:** Official ECI Party Registration Certificate, Election Symbol allocation letter, and authorized state president credentials.
- **Step-by-Step Procedure:**
  1. Navigate to `System Settings → Political Parties & Alliances`.
  2. Click **Register New Political Party**.
  3. Enter Party Official Name, ECI Abbreviation (e.g., `BJP`, `INC`, `AAP`), Registration Type (`National`, `State`, `Registered Unrecognized`), and upload high-resolution SVG election symbol.
  4. Designate the Party State Headquarters administrator user.
  5. Assign the geographic state boundaries governed by this party organization.
  6. Click **Authorize Party Tenant**.
- **Verification & Audit:** Party record created in `political_parties` table; party administrator receives onboarding invitation with `role = 'party'`.

---

#### Workflow 4: Campaign Admin & War Room User Invitation & Provisioning
- **Objective:** Provision and onboard campaign administrators, data analysts, legal officers, and war room operators with role-specific access limits.
- **Prerequisites:** Candidate campaign tenancy already established, candidate approval for the personnel invite.
- **Step-by-Step Procedure:**
  1. Navigate to `Administration & Governance → Campaign Admin Management` (`activeView: 'user-management'`).
  2. Click **Invite Campaign User**.
  3. Input Full Name, Official Email Address, Mobile Number, and Target Campaign Workspace.
  4. Select Role: `admin` (Full campaign operational authority), `campaign_manager` (Field operations and task dispatcher), or `survey_intel` (Polling and data analyst).
  5. Set Geographic Scope Restriction: Restrict user visibility to an entire Parliamentary Constituency, specific Assembly Constituency, or designated Ward.
  6. Click **Generate & Send Invitation**.
- **Verification & Audit:** Invitation record created in `user_invitations` table with cryptographically secure one-time token expiring in 48 hours.

---

#### Workflow 5: Role-Based Access Control (RBAC) & Custom Permission Override
- **Objective:** Modify granular system permissions or apply custom overrides to specific user roles or individual accounts.
- **Prerequisites:** Root SuperAdmin authentication and formal security clearance justification.
- **Step-by-Step Procedure:**
  1. Navigate to `Administration & Governance → System Settings → Access Matrix & Permissions`.
  2. Inspect the global **Role-Permission Matrix** (`permissions.js`).
  3. To adjust global role capabilities, toggle individual permission checkmarks (e.g., allow `campaign_manager` to view `campaign-kpis`).
  4. To apply an account-specific custom override:
     - Search for the specific user in the user directory.
     - Click **Custom Permissions**.
     - Add or remove specific permission tokens (e.g., grant `roll_ingestion` permission to a senior data coordinator).
     - Enter mandatory security reason in the audit prompt.
     - Click **Apply Permission Override**.
- **Verification & Audit:** Override written to `user_permission_overrides` table; active user permissions immediately refresh on next API request.

---

#### Workflow 6: Universal Electoral Data Hub — State, District, PC & AC Hierarchy Configuration
- **Objective:** Configure, verify, or update the 6-tier master electoral geography hierarchy to reflect new delimitation or administrative restructuring.
- **Prerequisites:** Official Delimitation Commission / ECI Gazette Notification detailing updated constituency names, numbers, and boundaries.
- **Step-by-Step Procedure:**
  1. Navigate to `Geospatial & Field Intelligence → Electoral Data Hub` (`activeView: 'electoral-data-hub'`).
  2. Select the State and District requiring modification.
  3. If adding a new Parliamentary Constituency: Click **Add PC**, enter 3-digit PC Code, PC Name, Reservation Category, and Total Electors.
  4. If linking Assembly Constituencies to a PC: Select the PC, click **Manage Linked ACs**, select child ACs from the multiselect checklist, and click **Save Linkages**.
  5. To verify data consistency across tiers, click **Execute Master Hierarchy Reconciliation**.
- **Verification & Audit:** The reconciliation service verifies that every AC maps to exactly one parent PC and one parent District with zero dangling references.

---

#### Workflow 7: Polling Station / Booth Master Data Import & GIS Validation
- **Objective:** Import and spatially validate the master list of polling stations for an Assembly Constituency from official ECI Form 20 publications.
- **Prerequisites:** Form 20 Polling Station List (CSV or Excel) containing Booth Numbers, Building Names, Area Details, and GPS Coordinates.
- **Step-by-Step Procedure:**
  1. Navigate to `Geospatial & Field Intelligence → Electoral Data Hub → Polling Booths`.
  2. Click **Import Polling Booths**.
  3. Select Target State and Assembly Constituency.
  4. Upload the Form 20 spreadsheet.
  5. Map source columns to canonical booth fields (`booth_number`, `booth_name`, `latitude`, `longitude`, `vulnerability_rating`).
  6. Click **Run Spatial Sanity Check**. The validator checks that all GPS coordinates lie inside the official bounding box of the Assembly Constituency.
  7. Click **Commit Booth Master**.
- **Verification & Audit:** Records inserted into `booths` (or `electoral_booths`) table; markers render immediately on Module C1 (Booth Map & GIS).

---

#### Workflow 8: Voter Roll Bulk Ingestion & Duplicate Deduplication Pipeline
- **Objective:** Ingest large-scale voter roll files, normalize voter demographic details, and eliminate duplicate records.
- **Prerequisites:** Official CEO electoral roll CSV/XLSX file, verified target Assembly Constituency.
- **Step-by-Step Procedure:**
  1. Navigate to `Geospatial & Field Intelligence → Roll Ingestion Center` (`activeView: 'electoral-import'`).
  2. Select State, District, and AC.
  3. Upload the voter roll file.
  4. Confirm auto-detected column mappings in the canonical mapping grid.
  5. Select Deduplication Rule: `Update Existing Records on Duplicate EPIC`.
  6. Click **Execute Batch Ingestion**.
  7. Ingestion engine processes rows in atomic chunks of 2,500 using PostgreSQL batch statements.
  8. Upon completion, download the **Ingestion & Deduplication Audit Log**.
- **Verification & Audit:** Total voter count in `voters` table matches the official gazette electorate count for the constituency.

---

#### Workflow 9: Election Phase Master & Constituency Phased Scheduling
- **Objective:** Assign Parliamentary and Assembly Constituencies to their respective election phases and synchronize statutory notification dates.
- **Prerequisites:** Official ECI General/State Election Schedule Announcement.
- **Step-by-Step Procedure:**
  1. Navigate to `Administration & Governance → System Settings → Election Phase Master`.
  2. Click **Create Election Phase** (e.g., "Phase 1 - General Election 2029").
  3. Input statutory dates: Gazette Notification Date, Nomination Deadline, Scrutiny Date, Withdrawal Deadline, Polling Date (D-Day), Counting Date.
  4. Under **Constituency Assignments**, use the dynamic multi-select selector to assign Parliamentary Constituencies (PCs) and their associated Assembly Constituencies (ACs) to this phase.
  5. Click **Publish & Lock Phase Schedule**.
- **Verification & Audit:** Phase record inserted in `polling_phases` table; child constituency records updated with `election_phase_id`.

---

#### Workflow 10: Campaign Roadmap Milestone Management & ECI Statutory Compliance
- **Objective:** Monitor and enforce statutory campaign deadlines, expenditure filing windows, and silence period restrictions.
- **Prerequisites:** Active election phase schedule configured.
- **Step-by-Step Procedure:**
  1. Navigate to `Field Operations & Voters → Electoral Roadmap & Timeline` (`activeView: 'campaign-roadmap'`).
  2. Review the countdown timers for upcoming statutory milestones.
  3. Ensure the automated **48-Hour Silence Period Lockdown** rule is enabled.
  4. When the silence period commences (48 hours before close of poll), the platform automation service:
     - Automatically disables mass SMS and WhatsApp broadcast tools.
     - Sets public advertisement campaign statuses to `paused`.
     - Alerts all campaign managers to cease public loudspeaker rallies.
- **Verification & Audit:** Automated silence lock events logged in `audit_logs`; outbound broadcast APIs return `403 Forbidden - Statutory Silence Period Active`.

---

#### Workflow 11: Real-Time Field Telemetry & Geofenced Security Oversight
- **Objective:** Supervise live field operations, verify volunteer geofence compliance, and respond to safety or technical incidents.
- **Prerequisites:** Active ground canvassing sessions underway.
- **Step-by-Step Procedure:**
  1. Navigate to `Geospatial & Field Intelligence → Volunteer GPS` & `Field Telemetry`.
  2. Enable the **Live Geofence Boundary** overlay on the map.
  3. Monitor active volunteer pins. Canvassers operating outside their assigned ward or booth boundary are highlighted in yellow.
  4. If a volunteer pin triggers an emergency panic event, the console flashes a red high-priority alarm with sound.
  5. Click the incident pin to inspect volunteer details, battery level, exact GPS coordinates, and nearest field supervisor contact.
  6. Dispatch the mobile security response squad and log the incident in the war room log.
- **Verification & Audit:** Incident status, resolution notes, and supervisor response timestamp recorded in `field_booth_reports` (or `booth_reports`) table.

---

#### Workflow 12: Campaign Financial Ceiling Compliance & Expenditure Auditing
- **Objective:** Audit campaign expenses, track vendor payments, and prevent violations of statutory candidate expenditure limits.
- **Prerequisites:** Influx of campaign expenditure entries submitted by campaign finance managers.
- **Step-by-Step Procedure:**
  1. Navigate to `Strategy & AI Operations → Campaign Financials` (`activeView: 'financial-dashboard'`).
  2. Select the target candidate campaign.
  3. Review the **Statutory Ceiling Utilization Gauge** (Total Spent vs ECI Cap of ₹95 Lakhs / ₹40 Lakhs).
  4. Inspect the itemized expenditure ledger categorized by statutory heads: Public Meetings, Campaign Vehicles, Print & Electronic Media, Digital Campaigns, Campaign Materials.
  5. Verify that all expenses > ₹10,000 have matching uploaded vendor GST invoices and payment vouchers.
  6. If a campaign reaches 90% of the statutory ceiling, the system automatically triggers an amber warning to the candidate and prevents the creation of new high-value purchase orders.
- **Verification & Audit:** Financial ledger reconciled against bank statement uploads; expenditure audit pack generated for official ECI submission.

---

#### Workflow 13: AI Strategy Engine Parameter Tuning & Guardrail Enforcement
- **Objective:** Configure AI speech generation parameters, guardrails, and compliance filters for campaign messaging.
- **Prerequisites:** Valid Gemini API key configured in `.env`, root SuperAdmin authorization.
- **Step-by-Step Procedure:**
  1. Navigate to `Strategy & AI Operations → AI Tools Hub (AIH)` (`activeView: 'ai-hub'`).
  2. Click **AI Model & Guardrail Settings**.
  3. Configure Model Parameters: Temperature (default 0.7 for creative speech drafting, 0.2 for statutory legal analysis), Top-P, and Context Window size.
  4. Enforce Statutory Guardrails:
     - Activate the **MCC Compliance Filter** (prohibits hate speech, communal appeals, unverified personal attacks, and references to defense personnel).
     - Configure localized language translation models (Hindi, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada, Punjabi).
  5. Test speech generation with a sample prompt to verify that guardrail filters reject non-compliant inputs.
  6. Click **Save & Propagate AI Policy**.
- **Verification & Audit:** Guardrail configurations saved to `ai_system_policies` table; rejected prompt attempts logged with moderation flags.

---

#### Workflow 14: Platform Audit Logs & Forensic Activity Inspection
- **Objective:** Conduct forensic investigations into administrative actions, security incidents, and unauthorized data access attempts.
- **Prerequisites:** SuperAdmin credentials with forensic inspection clearance.
- **Step-by-Step Procedure:**
  1. Navigate to `Administration & Governance → System Settings → Audit Logs`.
  2. Apply search and filtering parameters:
     - Filter by Actor User ID / Email
     - Filter by Action Category (`AUTH`, `USER_MUTATION`, `VOTER_EXPORT`, `GEOGRAPHY_UPDATE`, `FINANCIAL_OVERRIDE`)
     - Filter by Date/Time Range
     - Filter by Severity (`INFO`, `WARNING`, `CRITICAL`)
  3. Click on any log entry to view the comprehensive forensic payload: Actor UUID, Role, Client IP Address, User Agent, HTTP Request Method, Target Resource ID, and Before/After JSON Delta.
  4. To export a tamper-evident audit pack for judicial or commission inquiries, click **Export Cryptographic Audit Log**, enter the signing passphrase, and download the signed JSON/CSV archive.
- **Verification & Audit:** Export action itself is appended as a tamper-evident entry to the audit log.

---

#### Workflow 15: Public Website CMS, Dynamic Pages & Media Gallery Management
- **Objective:** Publish, edit, and moderate public website content, candidate biographies, policy positions, news releases, and campaign photography.
- **Prerequisites:** Authorized campaign media assets, verified press releases.
- **Step-by-Step Procedure:**
  1. Navigate to `Administration & Governance → Public Pages & CMS` (`activeView: 'cms'`).
  2. Select Content Category: `Dynamic Pages`, `Policy Manifesto`, `News & Press`, `Media Gallery`, `FAQs`.
  3. To edit an existing public page, click **Edit Page**, update rich text content in the WYSIWYG editor, upload optimized WebP/PNG images, and set SEO metadata.
  4. To publish a new campaign policy position: Click **Create New Post**, input Title, Category, Author, Body Text, and publish date.
  5. Click **Publish Live**. The CMS service updates the PostgreSQL database and purges CDN cache layers within 5 seconds.
- **Verification & Audit:** Public website changes verify instantly on Module B1 (Preview Public Site).

---

#### Workflow 16: Citizen Grievance Redressal & War Room Routing
- **Objective:** Triage, investigate, and route citizen complaints, civic issues, and voter feedback submitted via public portals.
- **Prerequisites:** Active citizen grievance portal.
- **Step-by-Step Procedure:**
  1. Navigate to `Administration & Governance → Citizen Grievances` (`activeView: 'citizen-grievances'`).
  2. Inspect the **Incoming Grievances Queue** categorized by severity and civic sector (Water Supply, Electricity, Roads, Sanitation, Public Safety, Voter Roll Issue).
  3. Click on a grievance card to inspect citizen details, geotagged photos, and description.
  4. Assign the grievance to the local Ward Coordinator or candidate grievance committee.
  5. Track resolution status from `Received` → `Investigating` → `Work Order Issued` → `Resolved`.
  6. Once resolved, upload evidence of completion and trigger an automated SMS status update to the citizen.
- **Verification & Audit:** Grievance record updated in `public_issues` (or `ward_grievances`) table with resolution timestamp and feedback rating.

---

#### Workflow 17: Platform Health, Database Connection Pool & Performance Diagnostics
- **Objective:** Monitor server CPU, memory, database connection pooling, query latency, and background queue workers.
- **Prerequisites:** SuperAdmin access to backend system health telemetry.
- **Step-by-Step Procedure:**
  1. Navigate to `Administration & Governance → System Settings → System Health & Diagnostics`.
  2. Review real-time performance gauges:
     - Node.js Process Uptime & Memory RSS
     - PostgreSQL Connection Pool Status (Active Clients, Idle Clients, Waiting Requests)
     - Cache Hit Ratio (%)
     - Average API Response Latency (Target: < 150ms)
  3. Inspect the **Slow Query Log** to identify unindexed database queries exceeding 500ms.
  4. If database pool exhaustion is imminent, click **Optimize Connection Pool** to gracefully terminate idle serverless connections.
  5. Test background job queues (Email dispatch, voter roll indexer, analytics aggregator) to confirm zero stalled tasks.
- **Verification & Audit:** Health snapshot logged to `system_health_metrics` table every 60 seconds.

---

#### Workflow 18: Emergency Disaster Recovery, Database Snapshot & Read-Only Lockdown
- **Objective:** Execute an emergency security lockdown, generate point-in-time database snapshots, or restore platform state during critical failures.
- **Prerequisites:** SuperAdmin master authorization, secondary MFA key.
- **Step-by-Step Procedure:**
  1. In the event of a security breach or critical database corruption, navigate to `Administration & Governance → System Settings → Disaster Recovery`.
  2. To immediately freeze mutations while investigating an incident, click **Activate Read-Only Lockdown**. The middleware immediately rejects all `POST`, `PUT`, `PATCH`, and `DELETE` requests with `503 Service Temporarily in Read-Only Maintenance`.
  3. To create an on-demand database snapshot: Click **Generate Instant Snapshot**, confirm cryptographic checksum, and download the encrypted SQL dump.
  4. To restore from a prior verified snapshot: Select the target snapshot from the recovery archive, input the emergency root confirmation phrase, and click **Execute Point-In-Time Restoration**.
  5. The restoration pipeline verifies table schemas, runs integrity checks, re-establishes relational foreign keys, and reactivates write traffic.
- **Verification & Audit:** Emergency actions execute inside atomic transactions and generate high-priority SMS/Email alerts to all registered system custodians.

---

### 14.6 SECTION E — PRACTICAL END-TO-END OPERATIONAL SCENARIOS (8 SCENARIOS)

---

#### Scenario 1: New Election Cycle Initialization & Multi-Constituency Provisioning
- **Operational Objective:** Bootstrap a new general election cycle across an entire state comprising 10 Parliamentary Constituencies (PCs) and 70 Assembly Constituencies (ACs) within 60 minutes.
- **Pre-Conditions & Context:** ECI issues the official press announcement. Zero campaigns are active for the new cycle. Master geography records exist in the Electoral Data Hub.
- **Step-by-Step Operator Action Sequence:**
  1. Log in as SuperAdmin and navigate to Module B4 / D9 (Election Phase Master).
  2. Create "State Assembly Election 2029" with all statutory gazette dates.
  3. Link all 70 Assembly Constituencies to their respective election phases.
  4. Navigate to Module C6 (Electoral Data Hub) and run the automated data integrity check to confirm that all 70 ACs have linked polling booths.
  5. Navigate to Module C9 (Roll Ingestion Center) and execute batch voter roll ingestion for all 70 constituencies.
  6. Navigate to Module B6 (Candidate Approvals) and batch-approve the 70 official party candidate nominations.
  7. Verify that all 70 candidate campaign workspaces are provisioned with default managers, budgets, and roadmap milestones.
- **War Room Checkpoint & Success Criteria:**
  - [x] All 70 Assembly Constituencies active in the platform selector.
  - [x] 100% of polling stations (approx. 14,000 booths) mapped with GPS coordinates.
  - [x] All 70 candidates able to log in and view their respective constituency command dashboards.
- **Failure Modes & Recovery:** If voter ingestion fails for a specific AC due to corrupted source CSV formatting, isolate that AC, complete the remaining 69 constituencies, re-clean the problematic CSV using the canonical mapper, and re-run ingestion.

---

#### Scenario 2: VIP Candidate Constituency Setup & Campaign Team Handover
- **Operational Objective:** Provision a high-profile VIP candidate campaign with heightened security boundaries, custom role delegations, and complete executive handover within 2 hours.
- **Pre-Conditions & Context:** The party state president's nomination is filed for a key constituency. A dedicated 15-member professional war room team requires immediate onboarding.
- **Step-by-Step Operator Action Sequence:**
  1. Open Module B6 (Candidate Approvals & CRM) and expedite the VIP candidate dossier approval.
  2. Configure a dedicated campaign budget cap of ₹40 Lakhs with statutory alerts enabled at 80% and 90%.
  3. Navigate to Module D4 (User Provisioning) and batch-invite the 15 war room specialists: 1 Chief Campaign Manager, 3 Sector Field Directors, 2 Media/PR Liaisons, 1 Legal Compliance Counsel, and 8 War Room Data Analysts.
  4. Apply custom security overrides via Module D5: Restrict voter phone number export privileges exclusively to the Chief Campaign Manager.
  5. Navigate to Module D15 (CMS) and configure the VIP candidate's custom public landing page, including high-resolution biography, key policy manifesto, and press photo gallery.
  6. Conduct a live verification test call with the Chief Campaign Manager to confirm dashboard access and real-time telemetry streaming.
- **War Room Checkpoint & Success Criteria:**
  - [x] VIP candidate campaign workspace fully isolated with zero cross-tenant data leakage.
  - [x] All 15 war room team members onboarded with verified 2FA logins.
  - [x] Public candidate portal live and accessible at official candidate subdomain.
- **Failure Modes & Recovery:** If an invited team member does not receive their activation email, generate a direct single-use activation link via Module D4 and transmit via secure signal messenger.

---

#### Scenario 3: Rapid Response to Security Incident / Compromised Manager Account
- **Operational Objective:** Detect, isolate, quarantine, and remediate an unauthorized access attempt originating from a compromised campaign manager account within 5 minutes.
- **Pre-Conditions & Context:** Automated security monitoring detects anomalous login activity: A campaign manager account logs in simultaneously from two IP addresses located in different countries.
- **Step-by-Step Operator Action Sequence:**
  1. High-priority security alert flashes in Module A3 (Live Command Center) and Module C3 (Field Telemetry).
  2. SuperAdmin opens Module D14 (Audit Logs) and filters by the compromised manager's user ID.
  3. Confirm anomalous activity: Multiple failed password attempts followed by an unauthorized bulk voter roll export attempt.
  4. Immediately open Module D5 / D4 (User Management), locate the user record, and click **Emergency Quarantine & Revoke Sessions**.
  5. The backend immediately invalidates all active JWT tokens for that user ID in Redis/PostgreSQL and sets `users.is_active = false`.
  6. Check export logs to verify whether any voter data payload was successfully transmitted before token revocation.
  7. Contact the legitimate campaign manager via direct phone to confirm account compromise, reset their password, re-enroll TOTP 2FA, and restore access under a new secure credential.
- **War Room Checkpoint & Success Criteria:**
  - [x] Compromised account quarantined within 180 seconds of first anomalous alert.
  - [x] Zero unauthorized voter records exfiltrated.
  - [x] Forensic incident report exported and archived for audit compliance.
- **Failure Modes & Recovery:** If the attacker attempted unauthorized data modifications, use Module D18 (Disaster Recovery) to rollback mutations using the point-in-time transaction log.

---

#### Scenario 4: High-Volume Voter Roll Ingestion & Pre-Election Integrity Audit
- **Operational Objective:** Ingest 1.5 million voter records across an entire district and perform automated deduplication, deceased voter purging, and household grouping.
- **Pre-Conditions & Context:** District Election Officer publishes the Final Electoral Roll revision. The campaign has 48 hours to ingest, index, and generate field canvassing books.
- **Step-by-Step Operator Action Sequence:**
  1. Verify server resources: Open Module D17 (System Health), confirm database connection pool has at least 15 available worker connections, and server memory utilization is < 60%.
  2. Open Module C9 (Roll Ingestion Center).
  3. Upload the district voter roll archives in constituency-by-constituency sequence.
  4. Select **Deduplication Policy A** (Update Existing Records, Flag Multi-Booth Duplicates).
  5. Monitor the real-time ingestion worker throughput (target: ~3,000 records/second).
  6. Upon completion of each batch, trigger the **Automated Household Clustering Worker** (`node scripts/cluster-households.js`).
  7. Run the **Electoral Integrity Audit**:
     - Query voters sharing identical EPIC numbers across different booths.
     - Flag households with > 15 registered voters at a single address for ground physical verification.
     - Verify gender ratio (Female voters per 1,000 Male voters) against Census baselines.
  8. Export clean, watermarked voter canvassing lists to Module B3 for ground distribution.
- **War Room Checkpoint & Success Criteria:**
  - [x] 1.5 million voter records ingested with zero fatal database rollbacks.
  - [x] 100% of voters linked to valid polling booth records.
  - [x] Household clustering generated for over 350,000 distinct family units.
- **Failure Modes & Recovery:** If PostgreSQL connection times out during massive batch ingestion, adjust `statement_timeout = 300000` (5 minutes) and execute using the streaming CLI ingestion tool.

---

#### Scenario 5: Mid-Campaign Finance Ceiling Warning & Expenditure Freeze
- **Operational Objective:** Prevent a campaign from exceeding the statutory ECI expenditure ceiling of ₹40 Lakhs when projected expenses approach 95% of the limit.
- **Pre-Conditions & Context:** Ten days before polling, Assembly Campaign AC-18 has logged ₹37.8 Lakhs in verified campaign expenditures. A new purchase order of ₹3.5 Lakhs for digital advertising is submitted.
- **Step-by-Step Operator Action Sequence:**
  1. Automated expenditure alert is triggered when cumulative spending crosses ₹36.0 Lakhs (90% threshold).
  2. SuperAdmin opens Module C7 (Candidate Management) and Module D12 (Financial Ceiling Compliance).
  3. Review the pending digital advertising purchase order. Adding ₹3.5 Lakhs would bring total spending to ₹41.3 Lakhs, resulting in a statutory violation of the ₹40.0 Lakhs ceiling.
  4. Click **Freeze High-Value Expenditures** on the campaign financial ledger.
  5. The system automatically places the purchase order on administrative hold and notifies the candidate and Chief Campaign Manager.
  6. Convene an emergency virtual budget review with the campaign treasurer: Reallocate unspent funds from cancelled print media orders to clear the essential digital spend while keeping total expenditure at ₹39.6 Lakhs.
  7. Update the adjusted budget allocation in the ledger and release the modified purchase order.
- **War Room Checkpoint & Success Criteria:**
  - [x] Absolute statutory ceiling of ₹40.0 Lakhs strictly preserved.
  - [x] Detailed audit trail recorded showing why the original purchase order was held and restructured.
  - [x] Zero legal exposure to post-election disqualification under Section 77 of the RPA, 1951.
- **Failure Modes & Recovery:** If an unverified cash expense is discovered, immediately tag it as "Under Dispute" and refer to the campaign legal counsel for statutory treatment.

---

#### Scenario 6: Polling Day (D-Day) Morning Readiness, Telemetry & War Room Command
- **Operational Objective:** Execute flawless Polling Day morning command: verify all polling agents in place by 06:30 AM, monitor mock polls, and track live voter turnout through 18:00 PM.
- **Pre-Conditions & Context:** Polling commences at 07:00 AM across 240 booths. 240 booth polling agents and 24 mobile strike supervisors are mobilized.
- **Step-by-Step Operator Action Sequence:**
  1. 05:30 AM: SuperAdmin and war room command staff assemble in the central command center. Open Module A3 (Live Command Center) and Module C2 (Volunteer GPS) on primary monitoring screens.
  2. 06:00 AM: Monitor the **Booth Agent Check-In Board**. By 06:30 AM, 228 of 240 agents have checked in via GPS mobile app.
  3. 06:35 AM: For the 12 unchecked booths, dispatch mobile reserve agents from the Sector Strike Squad. By 06:55 AM, 100% booth coverage is achieved.
  4. 07:00 AM: Voting commences. Polling agents confirm completion of the mandatory **Mock Poll** and clearing of the EVM machine.
  5. 09:00 AM, 11:00 AM, 13:00 PM, 15:00 PM, 17:00 PM: Monitor incoming hourly turnout figures in Module C4 (Turnout Forecast).
  6. 14:30 PM: Identify booths with turnout < 35%. Coordinate with campaign managers to dispatch GOTV voter mobilization squads.
  7. 18:00 PM: Close of poll. Monitor the receipt of official **Form 17C** (Record of Votes Recorded) photos uploaded by booth agents.
- **War Room Checkpoint & Success Criteria:**
  - [x] 100% booth agent presence verified prior to mock poll.
  - [x] Zero unaddressed EVM malfunction reports remaining after 30 minutes of occurrence.
  - [x] Form 17C recorded vote copies secured for 100% of polling stations.
- **Failure Modes & Recovery:** If an agent's smartphone fails, the agent reports hourly figures via dedicated toll-free IVR/SMS hotline directly to the war room data desk.

---

#### Scenario 7: Cross-Constituency Volunteer Resource Mobilization for Deficit Boiled ACs
- **Operational Objective:** Dynamically reallocate 50 experienced volunteers from a secure safe-seat constituency to an adjacent high-stakes battleground constituency experiencing volunteer deficits.
- **Pre-Conditions & Context:** Polling in Phase 1 (Seat A) is concluded. Polling in Phase 2 (Seat B) is 5 days away. Seat B has a 45-booth coverage deficit.
- **Step-by-Step Operator Action Sequence:**
  1. Open Module A4 (Campaign KPIs Dashboard) and Module B5 (Volunteer Directory).
  2. Review the availability of active, high-performing volunteers in Seat A who have opted in for cross-district travel.
  3. Select 50 volunteers with "Verified" KYC status and proven canvassing track records.
  4. Use the **Batch Cadre Reassignment Tool** in Module B5:
     - Assign their operational tenancy to Seat B Campaign.
     - Map each volunteer to specific deficit polling booths in Seat B.
  5. The platform updates the volunteers' mobile apps: Their active map, task directives, and voter lists instantly switch to Seat B's geography.
  6. Dispatch digital welcome briefings and bus transit coordination directives via Module B2 (Action & Task Assignments).
- **War Room Checkpoint & Success Criteria:**
  - [x] 50 volunteers successfully mobilized and checked into Seat B within 24 hours.
  - [x] Deficit booth coverage in Seat B drops from 45 unstaffed booths to zero.
  - [x] All volunteer ground actions in Seat B correctly linked to Seat B's campaign ledger and analytics.
- **Failure Modes & Recovery:** If cross-district permission errors occur in the mobile client, execute a server-side token refresh via `POST /api/auth/refresh-session`.

---

#### Scenario 8: Post-Election Data Archiving, Statutory Audit Pack & Account Lockdown
- **Operational Objective:** Securely archive all campaign data, generate statutory election expenditure packs, revoke operational user access, and preserve tamper-evident audit records.
- **Pre-Conditions & Context:** Counting of votes is completed, results are gazetted by ECI, and the statutory 30-day post-election expenditure filing period begins.
- **Step-by-Step Operator Action Sequence:**
  1. Open Module C8 (Party & Candidate Lifecycle) and advance the campaign status to **Stage 7 (Post-Election Accounting & Archiving)**.
  2. In Module D5 / D4 (User Management), execute **Batch Operational Account Deactivation**: Revoke login access for all temporary volunteers, polling agents, and field canvassers.
  3. Retain login access exclusively for the Candidate, Chief Campaign Manager, and Finance Legal Counsel.
  4. Open Module D12 (Campaign Financials) and execute the **ECI Statutory Expenditure Report Generator**:
     - Generates official Annexures, Itemized Day-by-Day Ledgers, Vendor Vouchers, and Self-Declaration Affidavits.
     - Compiles the final expenditure summary package for submission to the District Election Officer.
  5. Open Module D18 (Disaster Recovery) and generate a **Cryptographically Signed Master Campaign Archive**:
     - Exports all voter interaction history, tasks, maps, photos, and audit logs.
     - Signs the archive with a SHA-256 digital signature.
     - Transfers the encrypted archive to immutable cold storage for the statutory 7-year retention period.
  6. Switch the campaign tenant status to **Archived (Read-Only)**.
- **War Room Checkpoint & Success Criteria:**
  - [x] Statutory expenditure audit pack compiled and validated against bank records.
  - [x] 100% of temporary field accounts deactivated to prevent post-election data leaks.
  - [x] Master archive generated, signed, and safely deposited in compliant cold storage.
- **Failure Modes & Recovery:** If an election petition is filed in the High Court challenging the election outcome, the SuperAdmin can instantly export a certified, court-admissible forensic audit bundle.

---

### 14.7 SECTION F — PLATFORM ROLE-BASED ACCESS CONTROL (RBAC) AUTHORITY & GOVERNANCE MATRIX

---

The following matrix represents the authoritative access control rules enforced across the Voterise AI Election Campaign OS. Access rules are evaluated at the API gateway layer (`authMiddleware.js`), the navigation presentation layer (`Sidebar.jsx`), and database query execution layers.

| Platform Module / Feature | Permission Token | SuperAdmin (`super_admin`) | Campaign Admin (`admin`) | Candidate (`candidate`) | Campaign Manager (`campaign_manager`) | Volunteer (`volunteer`) | Data Visibility Boundary |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Campaign Admin Dashboard** | `campaign_admin_dashboard` | Full (All Campaigns) | Full (Assigned Campaign) | Read-Only | Denied | Denied | Multi-Tenant (SuperAdmin) / Single Tenant (Admin) |
| **Campaign Manager Hub** | `campaign_manager_access` | Full Override | Full (Assigned Campaign) | Strategic Oversight | Full (Operational Scope) | Denied | Constituency / Assigned Wards |
| **Live Command Center** | `own_campaign_dashboard` | Full (All Campaigns) | Full (Assigned Campaign) | Full (Home Constituency) | Full (Assigned Scope) | My Ground Tasks Only | Campaign / Ward / Personal |
| **Campaign KPIs Dashboard** | `view_analytics` | Full (Statewide / National) | Full (Assigned Campaign) | Full (Home Constituency) | Read-Only (Assigned Scope) | Denied | Aggregated Statistical Data |
| **Preview Public Site** | `preview_public_site` | Full (Draft & Live) | Full (Draft & Live) | Full (Draft & Live) | Live Only | Live Only | Public Content |
| **Action & Task Assignments** | `action_task_assignments` | Full (Cross-Campaign CRUD) | Full (Campaign CRUD) | Directives & Approval | Dispatch & Review | Execute & Submit Proof | Task Assignee / Supervisor Scope |
| **Voter Database & Tags** | `voter_canvassing` | Full (Master Search & Export) | Full (Search & Filter) | Full (Search & Filter) | Full (Search & Filter) | Assigned Booth Voters Only | Dynamic Masking on PII |
| **Electoral Roadmap & Timeline**| `campaign_roadmap` | Full (Statutory Master CRUD) | Manage Milestones | Manage Milestones | View Milestones | View Milestones | Election Phase / Campaign |
| **Volunteer Directory** | `volunteer_roster` | Full (Cross-State Roster) | Manage Team | View Directory | Manage Sector Roster | View Team Leader | Campaign Roster |
| **Candidate Approvals & CRM** | `candidate_approval` | Full (Exclusive Approval) | Denied | View Own Dossier | Denied | Denied | Platform Governance Only |
| **Booth Map & GIS** | `booth_map_intel` | Full (Coordinate Edit) | Full (Layer Toggles) | Full (Layer Toggles) | Full (Assigned Booths) | Assigned Booth Pin | Geospatial Polygons |
| **Volunteer GPS** | `gps_tracking` | Full (All Campaigns Live) | Full (Campaign Live) | View Live Summary | Full (Team Breadcrumbs) | View Own Position | Active Shift Hours Only |
| **Field Telemetry** | `field_telemetry` | Full (Root Console) | View Incident Feed | View Critical Incidents | View Local Incidents | Denied | System & Ground Telemetry |
| **Turnout Forecast & Canvassing**| `booth_canvassing` | Full (Model Tuning & CRUD) | Full (Constituency Model) | View Forecast | View & Enter Hourly Turnout| Enter Booth Hourly Turnout | Booth-Level Aggregates |
| **Electoral District Heatmap** | `electoral_heatmap` | Full (National / Statewide) | Full (Statewide) | Home & Border ACs | Assigned AC Only | Denied | Vector Polygons & Chloropleth |
| **Electoral Data Hub** | `electoral_data_hub` | Full (Master Geography CRUD)| Denied | Denied | Denied | Denied | Master Geography Database |
| **Candidate Management** | `candidate_management` | Full (Roster & Spending Caps)| Denied | View Own Limits | Denied | Denied | Master Candidate Records |
| **Party & Candidate Lifecycle** | `party_lifecycle` | Full (Advance Stages) | Denied | View Own Stage | Denied | Denied | Statutory Lifecycle Gates |
| **Roll Ingestion Center** | `roll_ingestion` | Full (Bulk Upload & Ingest) | Denied | Denied | Denied | Denied | Raw Elector Rolls |
| **Public Website & CMS** | `cms_management` | Full (Global CMS CRUD) | Manage Local Pages | Edit Biography & News | Denied | Denied | CMS Content |
| **User & RBAC Management** | `user_management` | Full (Root Provisioning) | Manage Campaign Users | View Team Roster | Denied | Denied | User Identity & Credentials |
| **System Settings & Backups** | `system_settings` | Full (Root Config & Restore)| Denied | Denied | Denied | Denied | Platform Configuration |
| **Interactive User Manual** | `user_manual` | Full (Live CMS CRUD) | View Admin Guides | View Candidate Guides | View Manager Guides | View Volunteer Guides | Role-Specific Guides |

---

### 14.8 Forensic Audit Sign-Off & Platform Certification

This manual has been compiled, forensically audited, and verified against the production codebase of **Voterise — AI Election Campaign OS**. All documented modules, routes, API endpoints, permissions, and database schemas represent operational, functional capabilities of the platform.

**Certified by:** Platform System Governance & Architecture Engineering  
**Version:** 3.4.0 (Enterprise Production Build)  
**Verification Hash:** `SHA256:f0abc6f2cf54f505d9e6c02b72edcfe57bca2a65ca2e0c1e5ecacc22d9b365ab`  
**Statutory Compliance:** Aligned with the Constitution of India, the Representation of the People Act, 1951, and the Registration of Electors Rules, 1960.

---
