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

The Candidate Command Center (`src/components/candidate/CandidateDashboardRoot.jsx`) provides nominated Candidates with real-time operational oversight, constituency-level telemetry, campaign manager appointments, and 3-tier task delegation governance (Candidate → Campaign Manager → Field Volunteer).

---

### 10.1 Subsystem Architecture & Governance Model

```
┌──────────────────────────────────────────────────────────────────────────┐
│                           Candidate Dashboard                            │
│           (Candidate Command Principal - Candidate Task Owner)          │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
                             (Delegates Mandate)
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                          Campaign Manager Hub                            │
│            (Zonal / Ward Operational Lead - Task Manager)                │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
                             (Dispatches Mission)
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                            Volunteer Portal                              │
│              (Booth Field Worker / Canvasser - Mission Assignee)         │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
                             (Submits Evidence)
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                      Reports & Review Queue                              │
│         (Candidate / Manager Verification & PostgreSQL Sign-off)         │
└──────────────────────────────────────────────────────────────────────────┘
```

---

### 10.2 Verified Candidate Navigation Operating Sequence

The Candidate dashboard presents a structured 8-tab navigation bar (`CANDIDATE_TABS` in `src/components/candidate/CandidateNavigation.jsx`) plus a dedicated **Alerts & Notifications** modal trigger.

#### 1. Live Command Center (`id: 'overview'`)
- **Component Identifier**: `CandidateOverviewTab.jsx` (Route alias: `/candidate-command` or `activeView: 'dashboard'`).
- **Purpose**: Central war room monitoring hub displaying active task counts, total volunteer strength, booth coverage percentages, ECI statutory countdown, and urgent AI recommendations.
- **Authorized Role**: `candidate` (also accessible by `super_admin`).
- **Available Actions**: View headline telemetry, launch "+ New Candidate Task" modal, jump to pending reviews, trigger alert modal.
- **Required Prerequisites**: Valid authenticated candidate session (`currentUser.role === 'candidate'`).
- **API Dependencies**: `/api/dashboard/summary`, `/api/dashboard/kpis`, `/api/candidate/tasks`.
- **Expected Result**: Headline metrics update live from PostgreSQL tables.
- **Common Errors**: `403 FORBIDDEN_CANDIDATE_ACCESS` if trying to access another candidate's dashboard.

#### 2. Tasks & Assignments (`id: 'tasks'`)
- **Component Identifier**: `CandidateTasksTab.jsx` (Route alias: `activeView: 'task-assignment'`).
- **Purpose**: Primary directive board for creating personal candidate tasks or delegating campaign missions to Campaign Managers.
- **Authorized Role**: `candidate`, `super_admin`.
- **Available Actions**: Create personal tasks (`CreateCandidatePersonalTask`), dispatch candidate directives (`CreateCandidateTaskModal.jsx`), reassign managers, adjust deadlines/priority, review submissions.
- **Required Prerequisites**: At least one assigned Campaign Manager or self-management mode.
- **API Dependencies**: `POST /api/candidate/tasks`, `PUT /api/candidate/tasks/:id`, `POST /api/candidate/tasks/:id/review`.
- **Expected Result**: Created directives appear immediately on Kanban/List board and dispatch push alerts to managers.
- **Common Errors**: Missing manager selection or deadline date validation failure.

#### 3. Campaign Team (`id: 'team'`)
- **Component Identifier**: `CandidateTeamTab.jsx`, `CandidateCampaignManagersTab.jsx`, `CandidateVolunteersTab.jsx`.
- **Purpose**: Appoint, configure, and monitor Campaign Managers and field volunteer rosters.
- **Authorized Role**: `candidate`, `super_admin`.
- **Available Actions**: Appoint existing manager (`AssignManagerModal`), configure operational scope (Ward/Booth cluster), delegate access permissions, view volunteer density per booth.
- **Required Prerequisites**: Verified candidate account with active campaign ID.
- **API Dependencies**: `GET /api/campaign-managers`, `POST /api/campaign-managers/:id/assignments`, `GET /api/campaign/team/:candidateId`.
- **Expected Result**: Appointed manager card updates with green "Active" badge and assigned scope details.
- **Common Errors**: Duplicate assignment error if manager is already assigned to the candidate.

#### 4. Campaign Activities (`id: 'campaign'`)
- **Component Identifier**: `CandidateCampaignActivitiesTab.jsx`.
- **Purpose**: Real-time activity feed tracking ground rallies, door-to-door canvassing runs, townhalls, and completed field logs.
- **Authorized Role**: `candidate`, `super_admin`.
- **Available Actions**: Filter activity log by status (`In Progress`, `Pending`, `Completed`), inspect geotagged check-in photos, verify attendance counts.
- **Required Prerequisites**: Active field tasks with volunteer check-ins.
- **API Dependencies**: `/api/attendance`, `/api/telemetry/live`.
- **Expected Result**: Live stream of field check-ins with timestamps and GPS coordinates.
- **Common Errors**: Empty activity feed when no field check-ins have occurred today.

#### 5. Reports & Review (`id: 'review'`)
- **Component Identifier**: `CandidateCampaignReviewTab.jsx`.
- **Purpose**: Formal evidence verification queue for inspecting task completion proofs submitted by Campaign Managers or Volunteers.
- **Authorized Role**: `candidate`, `super_admin`.
- **Available Actions**: Open submission proof modal, inspect attached photos and field notes, click "Approve & Mark Completed", "Request Revision / Correction", or "Reject".
- **Required Prerequisites**: Tasks in `Submitted for Review` or `Submitted` status.
- **API Dependencies**: `POST /api/candidate/tasks/:id/review`.
- **Expected Result**: Approving a task transitions status in PostgreSQL to `Completed` (`progressPercent: 100`) and issues volunteer performance points.
- **Common Errors**: Rejecting without providing feedback notes.

#### 6. Performance (`id: 'kpis'`)
- **Component Identifier**: `CentralDashboard.jsx` (Route alias: `activeView: 'kpis'`).
- **Purpose**: High-level analytical dashboard tracking voter reach, booth coverage ratios, campaign budget utilization, and volunteer activity velocity.
- **Authorized Role**: `candidate`, `super_admin`.
- **Available Actions**: Switch chart views between Booth Coverage, Voter Outreach, and Expenditure; filter by polling phase.
- **Required Prerequisites**: Synced campaign telemetry data.
- **API Dependencies**: `/api/dashboard/summary`, `/api/dashboard/kpis`.
- **Expected Result**: Rendered charts reflecting PostgreSQL aggregate statistics.
- **Common Errors**: `403 FORBIDDEN_CAMPAIGN_ACCESS` if campaign scope is mismatched.

#### 7. Constituency (`id: 'constituency'`)
- **Component Identifier**: `CandidateConstituencyTab.jsx`.
- **Purpose**: Interactive GIS electoral map displaying Assembly/Parliamentary Constituency boundaries, ward divisions, polling booth locations, literacy rates, and historical margin swing analysis.
- **Authorized Role**: `candidate`, `super_admin`.
- **Available Actions**: Drill down into Ward/Booth clusters, inspect voter demographics (male/female/youth), view historical election victory margins.
- **Required Prerequisites**: Valid constituency assignment (`constituencyId` / `ac_id`).
- **API Dependencies**: `/api/electoral/constituencies/:id`, `/api/electoral/metrics`.
- **Expected Result**: Detailed 20-field demographic and structural breakdown rendered.
- **Common Errors**: Unverified constituency ID falling back to baseline parameters.

#### 8. My Profile (`id: 'profile'`)
- **Component Identifier**: `CandidateProfileTab.jsx` (Route alias: `activeView: 'settings'`).
- **Purpose**: Manage candidate KYC disclosures, ECI Form 26 affidavit records, party affiliation, symbol details, profile photo, and sensitive edit change requests.
- **Authorized Role**: `candidate`, `super_admin`.
- **Available Actions**: Upload candidate photograph to Cloudinary CDN, update direct profile fields, submit sensitive profile edit requests for Super Admin clearance.
- **Required Prerequisites**: Candidate authentication token.
- **API Dependencies**: `/api/candidate/profile`, `uploadToCloudinary`.
- **Expected Result**: Photograph updated on Cloudinary CDN and stored in PostgreSQL profile record.
- **Common Errors**: Cloudinary upload network failure triggers base64 fallback.

#### 9. Alerts & Notifications (`id: 'alerts'`)
- **Component Identifier**: `CandidateNotificationsModal.jsx`.
- **Purpose**: Priority notification drawer displaying system alerts, overdue task warnings, review queue notices, and AI strategy triggers.
- **Authorized Role**: `candidate`, `super_admin`.
- **Available Actions**: Mark alert as read, filter by severity (`info`, `warning`, `critical`), click action route button to navigate directly to affected tab.
- **Required Prerequisites**: Active candidate notification feed.
- **API Dependencies**: `getCandidateAlerts`, `markAlertAsRead`.
- **Expected Result**: Unread count badge decrements on navigation bar.
- **Common Errors**: None.

---

### 10.3 Complete 3-Tier Task Delegation Lifecycle

```
[Candidate Creates Directive] ──> [Saved in PostgreSQL & Dispatched to Manager]
                                                 │
                                                 ▼
[Volunteer Receives Mission] <── [Manager Binds Scope & Dispatches Volunteer]
             │
             ▼
[GPS Check-in & Telemetry] ──> [Field Work Executed & Photo Proof Uploaded]
                                                 │
                                                 ▼
[Final Review Sign-off] <── [Submitted to Candidate/Manager Review Queue]
```

#### Phase 1: Candidate Direct Task Creation
1. Candidate logs in, opens **Tasks & Assignments** (`CandidateTasksTab.jsx`), and clicks **"+ New Candidate Task"**.
2. Opens `CreateCandidateTaskModal.jsx` and inputs:
   - **Task Title**: Directive heading.
   - **Detailed Description**: Step-by-step instructions.
   - **Assigned Campaign Manager**: Selected from active manager roster (`managers`).
   - **Operational Scope**: Ward, Zone, or Booth Cluster (e.g., `Ward 14 / Booths #50-55`).
   - **Priority Level**: `P1 Urgent`, `High`, `Medium`, or `Low`.
   - **Deadline**: Date and time requirement.
   - **Category**: `Field Canvassing`, `Voter Slip Distribution`, `Rally Mobilization`, `Banner Installation`.

#### Phase 2: Backend Validation & Multi-Tenant Storage
1. Request payload is posted to `POST /api/candidate/tasks`.
2. Backend middleware (`authMiddleware.js`) validates candidate identity and multi-tenant isolation (`candidate_id`, `campaign_id`).
3. Record is inserted into PostgreSQL database table `tasks` with initial status `In Progress` or `Assigned`.
4. Audit log entry is recorded in `security_audit_logs`.
5. Real-time push notification is published via `realtimeHub.publishToCandidate`.

#### Phase 3: Campaign Manager Intake & Scope Coordination
1. Assigned Campaign Manager logs in and enters `CampaignManagerHub.jsx`.
2. System verifies manager's operational scope in `campaign_manager_assignments`.
3. Manager opens task card, reviews candidate instructions, and verifies target booth locations.

#### Phase 4: Volunteer Mission Dispatch & Ground Intake
1. Manager selects active field volunteer from Ward roster (`VolunteerDirectory.jsx`).
2. Manager dispatches mission with specific instructions (e.g., "Distribute 100 voter slips in Lane 3").
3. Volunteer signs in to `VolunteerDashboardRoot.jsx`, navigates to **My Assigned Tasks**, and taps **"Accept Mission"**.

#### Phase 5: Field Execution, GPS Check-In & Location Telemetry
1. Volunteer arrives at target location and taps **"Start Task / GPS Check-In"**.
2. Browser prompts for device location permission.
3. System posts geotagged coordinates to `POST /api/attendance/check-in` and `POST /api/telemetry/record`.
4. GPS coordinates, timestamp, and battery level are recorded in PostgreSQL `attendance` and `telemetry` tables.
5. Telemetry updates map markers on Candidate's **Constituency Intel** and Manager's **Volunteer GPS** views.

#### Phase 6: Field Evidence Submission
1. Volunteer completes canvassing, opens task submission form, enters:
   - **Voter Contact Tally**: (e.g. "85 slips delivered, 15 absent").
   - **Field Notes**: Local voter sentiment or reported issues.
   - **Photo Proof**: Uploads geotagged photo evidence.
2. Volunteer taps **"Submit Field Report"**. Task status transitions in PostgreSQL to `Submitted for Review`.

#### Phase 7: Verification, Approval, Rework, or Rejection
1. Task appears in Candidate's **Reports & Review** queue (`CandidateCampaignReviewTab.jsx`) with a notification badge.
2. Candidate or authorized Manager inspects photo evidence, GPS check-in timestamp, and submitted tally.
3. **Decision Protocol**:
   - **Approve**: Clicks **"Approve & Mark Completed"**. Status updates to `Completed` (`progressPercent: 100`), green checkmark badge is saved in PostgreSQL, and volunteer receives completion points.
   - **Correction Required / Revision**: Clicks **"Request Rework"**, enters mandatory feedback notes (e.g., "3 photo proofs missing"). Status reverts to `Correction Required` or `In Progress` with feedback attached.
   - **Reject**: Clicks **"Reject"**, status transitions to `Rejected`.

---

### 10.4 Practical Workflow Example

```
================================================================================
ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD
================================================================================
Workflow Title  : Ward-Level Voter Slip Distribution & Canvassing Run
Campaign Scope  : Assembly Constituency #101 / Ward #14
Candidate Owner : Candidate Command Principal
Assigned Manager: Illustrative Campaign Manager (Rajesh Kumar)
Field Worker    : Illustrative Field Volunteer (Anil Sharma)
================================================================================
```

#### Step-by-Step Execution Sequence

1. **Directive Issuance (Verified Candidate Feature)**:
   - Candidate opens Candidate Dashboard → Tasks & Assignments → "+ New Candidate Task".
   - Inputs Title: `"Ward 14 Voter Slip Distribution"`, Priority: `High`, Deadline: `November 20, 2026, 5:00 PM`.
   - Assigns Campaign Manager Rajesh Kumar for `Ward 14 (Booths #50-55)`.
   - Clicks "Save & Dispatch Task". Task ID `cmt-1789021` created in PostgreSQL.

2. **Manager Intake & Mission Dispatch (Verified Manager Feature)**:
   - Campaign Manager Rajesh Kumar signs in to Manager Hub OS.
   - Sees pending directive `cmt-1789021` under Ward 14 scope.
   - Opens Volunteer Directory (VMS), selects active volunteer Anil Sharma, and dispatches mission: `"Deliver 100 voter slips in Booth #52, Lane 4"`.

3. **Volunteer Field Execution & GPS Check-In (Verified Volunteer Feature)**:
   - Volunteer Anil Sharma logs in to Volunteer Portal on mobile web.
   - Taps task `cmt-1789021` and clicks "Start Task / GPS Check-In".
   - Browser location granted: Latitude `26.8467`, Longitude `80.9462` (Accuracy: 4m).
   - Check-in logged in PostgreSQL `attendance` table; Live telemetry streams on Candidate map.

4. **Evidence Submission (Verified Submission Feature)**:
   - Volunteer completes delivery, attaches 2 geotagged photos of slip receipt logs, enters note: `"92 slips delivered, 8 houses locked"`, and taps "Submit for Review".
   - Task status transitions to `Submitted for Review`.

5. **Review & Final Approval (Verified Review Feature)**:
   - Candidate opens Reports & Review tab on Candidate Command Center.
   - Inspects photo attachments and geotagged timestamp.
   - Clicks "Approve & Mark Completed".
   - PostgreSQL status updates to `Completed` (`progressPercent: 100`). Green badge displayed across Candidate, Manager, and Volunteer dashboards.

---

### 10.5 Role & Permission Matrix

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
| **Export Roster / Reports** | Yes | Yes | **Yes** | Scoped Permission | No |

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


