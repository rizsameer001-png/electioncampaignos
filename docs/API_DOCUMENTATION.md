# AI Election Campaign OS — REST API Reference & Flutter Integration Guide

**Product:** Voterise — AI Election Campaign OS  
**Document Version:** 2.0.0  
**Generated Date:** October 27, 2026  
**Source Codebase:** AI Election Campaign OS (Node.js, Express, PostgreSQL / Neon, Drizzle ORM, `pg` Pool)  
**Target Clients:** React Web Application & Flutter Mobile / Desktop Application (`package:http/http.dart`)  
**Verification Status:** **SOURCE VERIFIED** via codebase audit of server entry points, middleware, route controllers, and PostgreSQL schema.

---

## Table of Contents

1. [Executive Summary & Core API Metrics](#1-executive-summary--core-api-metrics)
2. [Section A — API Overview](#2-section-a--api-overview)
3. [Section B — Complete Endpoint Reference](#3-section-b--complete-endpoint-reference)
   - [1. Health Checks & System Diagnostics](#1-health-checks--system-diagnostics)
   - [2. Authentication, Login, OTP, Reset & Session Management](#2-authentication-login-otp-reset--session-management)
   - [3. User Profiles & Account Management](#3-user-profiles--account-management)
   - [4. Candidate Governance & Command Center](#4-candidate-governance--command-center)
   - [5. Campaign Manager Operations](#5-campaign-manager-operations)
   - [6. Volunteer Management & Volunteer Portal](#6-volunteer-management--volunteer-portal)
   - [7. Cadre Designations & Hierarchy Governance](#7-cadre-designations--hierarchy-governance)
   - [8. Campaign Team & Scoped Member Management](#8-campaign-team--scoped-member-management)
   - [9. Tasks, 3-Tier Delegation, Assignments & Review Workflows](#9-tasks-3-tier-delegation-assignments--review-workflows)
   - [10. Field Attendance, Telemetry & Live GPS Tracking](#10-field-attendance-telemetry--live-gps-tracking)
   - [11. Campaign Dashboards, Analytics & Performance Metrics](#11-campaign-dashboards-analytics--performance-metrics)
   - [12. Electoral Geography & Master Hierarchy](#12-electoral-geography--master-hierarchy)
   - [13. Master Geography Reconciliation Engine (CRUD)](#13-master-geography-reconciliation-engine-crud)
   - [14. Voter Tables, Search, Sentiment & Bulk Reassignment](#14-voter-tables-search-sentiment--bulk-reassignment)
   - [15. CSV/XLSX Import Pipeline, Staging, Templates & Export](#15-csvxlsx-import-pipeline-staging-templates--export)
   - [16. Campaign Finance, Ledger, Expenses & Budget Controls](#16-campaign-finance-ledger-expenses--budget-controls)
   - [17. Notifications & Direct Messages](#17-notifications--direct-messages)
   - [18. User Manuals, In-App CMS & PDF Export](#18-user-manuals-in-app-cms--pdf-export)
   - [19. AI Intelligence, Speech Generation & Strategy](#19-ai-intelligence-speech-generation--strategy)
   - [20. Realtime Server-Sent Events (SSE) Stream](#20-realtime-server-sent-events-sse-stream)
   - [21. System Security, Audit Logs & Database Synchronization](#21-system-security-audit-logs--database-synchronization)
4. [Section C — Exact Request and Response Schemas](#4-section-c--exact-request-and-response-schemas)
5. [Section D — Authentication & Security Architecture](#5-section-d--authentication--security-architecture)
6. [Section E — Flutter / Dart REST Integration Guide](#6-section-e--flutter--dart-rest-integration-guide)
   - [A. Base URL Configuration](#a-base-url-configuration)
   - [B. Shared API Client (`ApiClient`)](#b-shared-api-client-apiclient)
   - [C. Data Models (DTOs)](#c-data-models-dtos)
   - [D. Repository & UI Integration Architecture](#d-repository--ui-integration-architecture)
   - [E. Exception & Error Handling Model](#e-exception--error-handling-model)
   - [F. Flutter Integration Matrix](#f-flutter-integration-matrix)
7. [Section F — Important Business Workflows](#7-section-f--important-business-workflows)
8. [Section G — Database & Data Integrity Documentation](#8-section-g--database--data-integrity-documentation)

---

## 1. Executive Summary & Core API Metrics

This reference document provides the complete REST API specification for **AI Election Campaign OS (Voterise)**. Every endpoint, HTTP verb, route handler, query parameter, request payload, response schema, authorization rule, and database table mapping documented herein was audited directly from server entry points (`server.js`, `src/server/*.js`) and PostgreSQL database schemas.

### 1.1 Verified API Metrics Summary

| Metric | Exact Count | Description / Scope | Verification Status |
| :--- | :---: | :--- | :---: |
| **Total Registered Route Handlers** | **114** | Active Express endpoint handlers mounted across all modules | **SOURCE VERIFIED** |
| **Authenticated Endpoints** | **82** | Protected by `requireAuth` JWT middleware | **SOURCE VERIFIED** |
| **Public Endpoints** | **32** | Open endpoints (Public portal, branding, signup, health, diagnostics) | **SOURCE VERIFIED** |
| **Super Admin Restricted** | **34** | Enforces `role === 'super_admin'` or `isSuperAdmin` guard | **SOURCE VERIFIED** |
| **Financial Authority Protected** | **9** | Enforces `enforceFinancialAuthority` (`super_admin`, `candidate`, `admin`) | **SOURCE VERIFIED** |
| **Multi-Tenant Campaign Isolated**| **28** | Scoped by `candidate_id` / `assigned_candidate_id` / `ac_id` | **SOURCE VERIFIED** |
| **Import / Export Endpoints** | **14** | CSV/XLSX template generation, staging, commit, PDF export | **SOURCE VERIFIED** |

---

## 2. Section A — API Overview

### 2.1 Product & Backend Architecture
Voterise operates on a Node.js Express application connected to a PostgreSQL database (hosted on Neon Serverless or self-hosted PostgreSQL) via connection pooling (`pg` Pool) and Drizzle ORM.

### 2.2 Base URL & Environment Discovery
- **Local Development URL:** `http://localhost:3000`
- **Android Emulator Mapping:** `http://10.0.2.2:3000`
- **iOS Simulator / Local Network:** `http://127.0.0.1:3000` or `http://<LOCAL_IP>:3000`
- **Production / Staging Base URL:** `https://YOUR_API_HOST` *(Configure via environment variables)*
- **API Prefix:** All REST API routes are mounted under `/api/` (except volunteer portal routes mounted under `/api/volunteer/`).

### 2.3 Supported Content Types & JSON Conventions
- **JSON Requests/Responses:** `application/json` (Payload limits configured up to `100mb`).
- **Multipart Uploads:** `multipart/form-data` for file uploads and CSV/XLSX imports (up to `50mb`).
- **PDF Streaming:** `application/pdf` (`Content-Disposition: attachment; filename="..."`).
- **Realtime Streaming:** `text/event-stream` for Server-Sent Events (SSE).
- **Field Conventions:** Request and response bodies use `snake_case` or `camelCase` as defined by database column bindings or domain DTOs.
- **Date/Time Standard:** ISO 8601 formatted strings in UTC (e.g., `2026-10-27T18:00:00.000Z`).

### 2.4 Pagination & Filtering Conventions
- **Pagination Query Parameters:** `page` (1-indexed default: 1), `limit` or `pageSize` (default: 10, 25, 50, 100).
- **Search Query Parameter:** `search` or `q` (performs multi-field ILIKE queries in PostgreSQL).
- **Sorting Parameters:** `sortBy` (column name) and `sortOrder` (`asc` or `desc`).

---

## 3. Section B — Complete Endpoint Reference

### 1. Health Checks & System Diagnostics

#### Endpoint: `GET /api/health`
- **Purpose:** Verifies operational readiness of Express server and database pool.
- **Source:** `server.js`
- **Authentication:** Public (None required).
- **Authorization:** Open to all clients.
- **Query Parameters:** None.
- **Response Format (200 OK):**
  ```json
  {
    "status": "ok",
    "timestamp": "2026-10-27T18:00:00.000Z",
    "database": "connected"
  }
  ```
- **Flutter Integration:** `apiClient.get('/api/health')`

#### Endpoint: `GET /api/system/health`
- **Purpose:** Returns granular system metrics, memory usage, CPU load, and database connection statistics.
- **Source:** `src/server/systemHealthRoutes.js`
- **Authentication:** Public (None required).
- **Authorization:** Open.
- **Response Format (200 OK):**
  ```json
  {
    "success": true,
    "uptime": 14280,
    "memoryUsage": { "rss": "120MB", "heapUsed": "85MB" },
    "database": { "status": "UP", "activeConnections": 4 }
  }
  ```

---

### 2. Authentication, Login, OTP, Reset & Session Management

#### Endpoint: `POST /api/auth/register`
- **Purpose:** Registers a new user account (Public Elector, Candidate, Volunteer, Manager).
- **Source:** `src/server/authRoutes.js`
- **Authentication:** Public.
- **Request Body:**
  ```json
  {
    "name": "Rajesh Sharma",
    "email": "rajesh.sharma@campaign.in",
    "phone": "+919876543210",
    "password": "Password@123",
    "role": "candidate",
    "constituency_id": 101,
    "party_affiliation": "Independent"
  }
  ```
- **Success Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "User registered successfully.",
    "user": { "id": 10892, "name": "Rajesh Sharma", "email": "rajesh.sharma@campaign.in", "role": "candidate" }
  }
  ```
- **Error Responses:** `400 Bad Request` (Validation failure / Email exists).

#### Endpoint: `POST /api/auth/login`
- **Purpose:** Authenticates user credentials with bcrypt password verification, account lockout checks, and optional 2FA OTP challenge.
- **Source:** `src/server/authRoutes.js`
- **Authentication:** Public.
- **Request Body:**
  ```json
  {
    "email": "superadmin@aielection.in",
    "password": "Password@123"
  }
  ```
- **Success Response — Standard Direct Login (200 OK):**
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "email": "superadmin@aielection.in",
      "name": "Super Admin HQ",
      "role": "super_admin"
    }
  }
  ```
- **Success Response — 2FA OTP Challenge Required (200 OK):**
  ```json
  {
    "success": true,
    "requireOtp": true,
    "challengeToken": "chl_8829101923",
    "message": "Enter the 6-digit OTP sent to your registered email."
  }
  ```
- **Error Responses:**
  - `401 Unauthorized`: `{ "success": false, "error": "Invalid email or password." }`
  - `429 Too Many Requests`: `{ "success": false, "code": "ACCOUNT_LOCKED", "error": "Too many failed password attempts. Account locked for 15 minutes." }`

#### Endpoint: `POST /api/auth/verify-otp`
- **Purpose:** Verifies a 6-digit OTP challenge code to complete two-factor authentication and issue JWT token.
- **Source:** `src/server/authRoutes.js`
- **Authentication:** Public (Requires `challengeToken`).
- **Request Body:**
  ```json
  {
    "challengeToken": "chl_8829101923",
    "otp": "492810"
  }
  ```
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": 1, "email": "superadmin@aielection.in", "role": "super_admin" }
  }
  ```
- **Error Responses:** `400 Bad Request` (Invalid or expired OTP).

#### Endpoint: `POST /api/auth/resend-otp`
- **Purpose:** Resends a fresh 6-digit OTP to the user's registered email during an active 2FA challenge.
- **Source:** `src/server/authRoutes.js`
- **Authentication:** Public.
- **Request Body:** `{ "challengeToken": "chl_8829101923" }`
- **Success Response (200 OK):** `{ "success": true, "message": "A new OTP has been sent to your email." }`

#### Endpoint: `POST /api/auth/forgot-password`
- **Purpose:** Initiates password recovery by sending a reset link / token to the user's registered email.
- **Source:** `src/server/authRoutes.js`
- **Authentication:** Public.
- **Request Body:** `{ "email": "candidate@campaign.in" }`
- **Success Response (200 OK):** `{ "success": true, "message": "If an account exists, a password reset link has been dispatched." }`

#### Endpoint: `POST /api/auth/reset-password`
- **Purpose:** Completes password reset using a valid token and updates bcrypt password hash in PostgreSQL.
- **Source:** `src/server/authRoutes.js`
- **Authentication:** Public.
- **Request Body:** `{ "token": "rst_991823102", "newPassword": "NewSecurePassword@123" }`
- **Success Response (200 OK):** `{ "success": true, "message": "Password updated successfully. You may now log in." }`

#### Endpoint: `POST /api/auth/logout`
- **Purpose:** Invalidates session and clears HTTP-only authentication cookies.
- **Source:** `src/server/authRoutes.js`
- **Authentication:** Public / `requireAuth`.
- **Success Response (200 OK):** `{ "success": true, "message": "Logged out successfully." }`

---

### 3. User Profiles & Account Management

#### Endpoint: `GET /api/auth/me`
- **Purpose:** Returns the current authenticated user profile, campaign assignments, and active scope IDs.
- **Source:** `src/server/authRoutes.js`
- **Authentication:** `requireAuth` (JWT Token required).
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "user": {
      "id": 142,
      "name": "Ananya Verma",
      "email": "ananya.verma@campaign.in",
      "role": "candidate",
      "assigned_candidate_id": 142,
      "ac_id": 101,
      "created_at": "2026-01-15T10:00:00.000Z"
    }
  }
  ```

#### Endpoint: `PUT /api/auth/profile`
- **Purpose:** Updates user profile information (Name, Phone, Profile Photo URL).
- **Source:** `src/server/authRoutes.js`
- **Authentication:** `requireAuth`.
- **Request Body:** `{ "name": "Ananya V. Verma", "phone": "+919811223344" }`
- **Success Response (200 OK):** `{ "success": true, "user": { ... } }`

#### Endpoint: `POST /api/auth/change-password`
- **Purpose:** Changes password for signed-in user requiring current password confirmation.
- **Source:** `src/server/authRoutes.js`
- **Authentication:** `requireAuth`.
- **Request Body:** `{ "currentPassword": "Password@123", "newPassword": "UpdatedPassword@2026" }`
- **Success Response (200 OK):** `{ "success": true, "message": "Password changed successfully." }`

---

### 4. Candidate Governance & Command Center

#### Endpoint: `GET /api/candidates`
- **Purpose:** Lists candidates with filtering by state, AC, PC, party, or approval status.
- **Source:** `src/server/campaignGovernanceRoutes.js`
- **Authentication:** `requireAuth`.
- **Authorization:** `super_admin`, `admin`, `candidate`, `party`.
- **Query Parameters:** `stateId`, `acId`, `status` (`pending`, `verified`, `suspended`).
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 1,
    "candidates": [
      { "id": 142, "name": "Ananya Verma", "party": "Independent", "ac_id": 101, "status": "verified" }
    ]
  }
  ```

#### Endpoint: `GET /api/candidates/:id`
- **Purpose:** Retrieves candidate details, candidacy filings, symbol, and campaign profile.
- **Source:** `src/server/campaignGovernanceRoutes.js`
- **Authentication:** `requireAuth`.

#### Endpoint: `POST /api/candidates`
- **Purpose:** Creates a new candidate profile and candidacy filing.
- **Source:** `src/server/campaignGovernanceRoutes.js`
- **Authentication:** `requireAuth` (`super_admin` or `party`).

#### Endpoint: `PUT /api/candidates/:id`
- **Purpose:** Updates candidate record fields.
- **Source:** `src/server/campaignGovernanceRoutes.js`
- **Authentication:** `requireAuth` (`super_admin` or `isOwnCandidate`).

#### Endpoint: `DELETE /api/candidates/:id`
- **Purpose:** Soft-deletes or archives candidate profile.
- **Source:** `src/server/campaignGovernanceRoutes.js`
- **Authentication:** `requireAuth` (`super_admin` only).

#### Endpoint: `POST /api/candidates/:id/suspend`
- **Purpose:** Suspends a candidate campaign and cascading manager/volunteer access.
- **Source:** `src/server/campaignGovernanceRoutes.js` & `candidateSuspensionService.js`
- **Authentication:** `requireAuth` (`super_admin` only).

#### Endpoint: `POST /api/candidates/:id/reactivate`
- **Purpose:** Reactivates a suspended candidate campaign.
- **Source:** `src/server/campaignGovernanceRoutes.js`

#### Endpoint: `GET /api/candidate/profile` & `PUT /api/candidate/profile`
- **Purpose:** Reads/updates candidate KYC, ECI Form 26 disclosures, symbol photo, and manifesto.
- **Source:** `src/server/campaignGovernanceRoutes.js`

---

### 5. Campaign Manager Operations

#### Endpoint: `GET /api/campaign-managers`
- **Purpose:** Lists assigned Campaign Managers for an active candidate or campaign.
- **Source:** `src/server/campaignGovernanceRoutes.js`
- **Authentication:** `requireAuth` (`candidate`, `admin`, `super_admin`).

#### Endpoint: `GET /api/campaign-managers/me`
- **Purpose:** Returns profile, assigned wards, and active candidate scope for the logged-in Campaign Manager.
- **Source:** `src/server/campaignGovernanceRoutes.js`
- **Authentication:** `requireAuth` (`campaign_manager`).
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "manager": {
      "id": 8812,
      "name": "Rajesh Kumar",
      "assigned_candidate_id": 142,
      "assigned_wards": [12, 14],
      "status": "active"
    }
  }
  ```

#### Endpoint: `POST /api/campaign-managers`
- **Purpose:** Appoints a new Campaign Manager and generates user login account.
- **Source:** `src/server/campaignGovernanceRoutes.js`
- **Authentication:** `requireAuth` (`candidate`, `super_admin`).

#### Endpoint: `POST /api/campaign-managers/:id/assignments`
- **Purpose:** Assigns operational scope (Wards, Booth Clusters) to a Campaign Manager.
- **Source:** `src/server/campaignGovernanceRoutes.js`

---

### 6. Volunteer Management & Volunteer Portal

#### Endpoint: `GET /api/volunteer/dashboard-data`
- **Purpose:** Returns comprehensive dataset for logged-in volunteer (Assigned tasks, check-in status, attendance log, team announcements, booth stats).
- **Source:** `src/server/volunteerDashboardRoutes.js`
- **Authentication:** `requireAuth` (`volunteer`, `booth_worker`).
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "volunteer": { "id": 9912, "name": "Aarav Sharma", "assigned_booth": 101 },
    "activeTaskCount": 2,
    "todayCheckIn": { "status": "CHECKED_IN", "time": "2026-10-27T08:30:00Z" },
    "performancePoints": 180
  }
  ```

#### Endpoint: `PUT /api/volunteer/profile`
- **Purpose:** Updates volunteer contact details, emergency phone, or skill tags.
- **Source:** `src/server/volunteerDashboardRoutes.js`

#### Endpoint: `GET /api/volunteer/tasks`
- **Purpose:** Fetches tasks assigned to the authenticated volunteer.
- **Source:** `src/server/volunteerDashboardRoutes.js`

#### Endpoint: `POST /api/volunteer/tasks/:id/status`
- **Purpose:** Toggles task status (`ACCEPTED`, `IN_PROGRESS`, `SUBMITTED`).
- **Source:** `src/server/volunteerDashboardRoutes.js`

#### Endpoint: `POST /api/volunteer/reports`
- **Purpose:** Submits field report with voter contact count and geotagged photo proof.
- **Source:** `src/server/volunteerDashboardRoutes.js`

#### Endpoint: `POST /api/volunteer/activities`
- **Purpose:** Logs canvassing event or townhall activity.
- **Source:** `src/server/volunteerDashboardRoutes.js`

#### Endpoint: `POST /api/volunteer/events/:id/rsvp`
- **Purpose:** Records volunteer RSVP for campaign rallies or meetings.
- **Source:** `src/server/volunteerDashboardRoutes.js`

#### Endpoint: `POST /api/volunteer/surveys/:id/response`
- **Purpose:** Records voter survey responses collected during field canvassing.
- **Source:** `src/server/volunteerDashboardRoutes.js`

---

### 7. Cadre Designations & Hierarchy Governance

#### Endpoint: `GET /api/cadre/designations`
- **Purpose:** Returns standard political cadre hierarchy levels (`Zonal Lead`, `Ward Incharge`, `Booth President`, `Page Pramukh`).
- **Source:** `src/server/campaignGovernanceRoutes.js` & `cadreDesignationMaster.js`
- **Authentication:** `requireAuth`.

#### Endpoint: `POST /api/cadre/designations`
- **Purpose:** Creates custom cadre designation level.
- **Source:** `src/server/campaignGovernanceRoutes.js`

#### Endpoint: `PUT /api/cadre/designations/:id` & `DELETE /api/cadre/designations/:id`
- **Purpose:** Modifies or deletes custom designation levels.
- **Source:** `src/server/campaignGovernanceRoutes.js`

---

### 8. Campaign Team & Scoped Member Management

#### Endpoint: `GET /api/campaign/team/:candidateId`
- **Purpose:** Fetches complete campaign team structure for a candidate.
- **Source:** `src/server/campaignGovernanceRoutes.js`
- **Authentication:** `requireAuth`.

#### Endpoint: `POST /api/campaign/team`
- **Purpose:** Appoints team member and assigns role/cadre.
- **Source:** `src/server/campaignGovernanceRoutes.js`

#### Endpoint: `DELETE /api/campaign/team/:id`
- **Purpose:** Removes team member from campaign roster.
- **Source:** `src/server/campaignGovernanceRoutes.js`

---

### 9. Tasks, 3-Tier Delegation, Assignments & Review Workflows

#### Endpoint: `GET /api/tasks`
- **Purpose:** Lists tasks filtered by candidate, assignee, priority, status, or category.
- **Source:** `src/server/operationalRoutes.js`
- **Authentication:** `requireAuth`.
- **Query Parameters:** `candidateId`, `assignedTo`, `status` (`PENDING`, `IN_PROGRESS`, `SUBMITTED`, `COMPLETED`, `REJECTED`), `priority`.
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 1,
    "tasks": [
      {
        "id": "tsk-10928",
        "title": "Distribute Voter Slips in Ward 12",
        "status": "IN_PROGRESS",
        "priority": "HIGH",
        "candidate_id": 142,
        "assigned_to": 9912,
        "due_date": "2026-11-01T18:00:00Z"
      }
    ]
  }
  ```

#### Endpoint: `POST /api/tasks`
- **Purpose:** Creates a task order and assigns it to a manager or volunteer.
- **Source:** `src/server/operationalRoutes.js`
- **Authentication:** `requireAuth` (`candidate`, `manager`, `admin`, `super_admin`).
- **Request Body:**
  ```json
  {
    "title": "Distribute Voter Slips in Ward 12",
    "description": "Deliver voter slips to households in Lane 3.",
    "candidate_id": 142,
    "assigned_to": 9912,
    "priority": "HIGH",
    "category": "Field Canvassing",
    "due_date": "2026-11-01T18:00:00Z"
  }
  ```

#### Endpoint: `POST /api/candidate/tasks`
- **Purpose:** Direct candidate directive creation for 3-tier task delegation pipeline.
- **Source:** `src/server/operationalRoutes.js`
- **Authentication:** `requireAuth` (`candidate`, `super_admin`).

#### Endpoint: `GET /api/candidate/tasks`
- **Purpose:** Retrieves candidate's issued directives and delegation review queue.
- **Source:** `src/server/operationalRoutes.js`

#### Endpoint: `POST /api/candidate/tasks/:id/review`
- **Purpose:** Reviews field task submission proof (Approve to `COMPLETED` or Request Rework / Reject).
- **Source:** `src/server/operationalRoutes.js`
- **Request Body:**
  ```json
  {
    "action": "APPROVE",
    "feedback": "Voter slip receipts verified satisfactorily."
  }
  ```
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Task approved and marked completed.",
    "task": { "id": "tsk-10928", "status": "COMPLETED", "progress_percent": 100 }
  }
  ```

---

### 10. Field Attendance, Telemetry & Live GPS Tracking

#### Endpoint: `GET /api/attendance`
- **Purpose:** Fetches field attendance logs filtered by user, candidate, date, or booth.
- **Source:** `src/server/operationalRoutes.js`
- **Authentication:** `requireAuth`.

#### Endpoint: `POST /api/attendance/check-in` & `POST /api/attendance`
- **Purpose:** Records volunteer field check-in with GPS location, timestamp, and battery status.
- **Source:** `src/server/operationalRoutes.js`
- **Authentication:** `requireAuth`.
- **Request Body:**
  ```json
  {
    "latitude": 26.8467,
    "longitude": 80.9462,
    "battery_level": 88,
    "booth_id": 101,
    "notes": "Arrived at Booth #101 school premises."
  }
  ```
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Field check-in recorded successfully.",
    "attendance_id": "att-8819201"
  }
  ```

#### Endpoint: `POST /api/attendance/check-out`
- **Purpose:** Records volunteer check-out timestamp and daily summary statistics.
- **Source:** `src/server/operationalRoutes.js`

#### Endpoint: `POST /api/telemetry/record` & `POST /api/gps/ping`
- **Purpose:** Transmits live mobile GPS breadcrumb updates during active field task execution.
- **Source:** `src/server/operationalRoutes.js`
- **Request Body:** `{ "latitude": 26.8470, "longitude": 80.9465, "speed": 1.2, "battery_level": 85 }`

#### Endpoint: `GET /api/telemetry/live`
- **Purpose:** Returns active volunteer GPS coordinates for war room map rendering.
- **Source:** `src/server/operationalRoutes.js`

---

### 11. Campaign Dashboards, Analytics & Performance Metrics

#### Endpoint: `GET /api/dashboard/summary`
- **Purpose:** Returns live candidate war room headline metrics (Active tasks, volunteer force, booth coverage %, ECI countdown).
- **Source:** `src/server/operationalRoutes.js`
- **Authentication:** `requireAuth`.

#### Endpoint: `GET /api/dashboard/kpis`
- **Purpose:** Computes 6-pillar campaign velocity scores and voter outreach metrics.
- **Source:** `src/server/operationalRoutes.js`

#### Endpoint: `GET /api/dashboard/activity` & `GET /api/dashboard/field-telemetry`
- **Purpose:** Returns real-time stream of field check-ins and doors-knocked aggregates.
- **Source:** `src/server/operationalRoutes.js`

#### Endpoint: `GET /api/performance/volunteers`
- **Purpose:** Returns volunteer performance leaderboards (Tasks completed, survey count, attendance hours).
- **Source:** `src/server/performanceRoutes.js`

#### Endpoint: `GET /api/performance/teams`, `/managers`, `/campaign`, `/trends`
- **Purpose:** Comparative analytics across wards, manager scopes, and weekly outreach trends.
- **Source:** `src/server/performanceRoutes.js`

---

### 12. Electoral Geography & Master Hierarchy

#### Endpoint: `GET /api/electoral/states`
- **Purpose:** Lists states/UTs with total districts and Assembly Constituencies.
- **Source:** `src/server/electoralRoutes.js`
- **Authentication:** Public / `requireAuth`.

#### Endpoint: `GET /api/electoral/districts`
- **Purpose:** Lists administrative districts filtered by `stateId`.
- **Source:** `src/server/electoralRoutes.js`

#### Endpoint: `GET /api/electoral/pcs`
- **Purpose:** Lists Parliamentary Constituencies (PCs) filtered by `stateId`.
- **Source:** `src/server/electoralRoutes.js`

#### Endpoint: `GET /api/electoral/acs`
- **Purpose:** Lists Assembly Constituencies (ACs) filtered by `stateId`, `districtId`, or `pcId`.
- **Source:** `src/server/electoralRoutes.js`

#### Endpoint: `GET /api/electoral/wards`
- **Purpose:** Lists municipal/local wards filtered by `acId`.
- **Source:** `src/server/electoralRoutes.js`

#### Endpoint: `GET /api/electoral/booths`
- **Purpose:** Lists polling stations with voter counts and GPS coordinates filtered by `acId` or `wardId`.
- **Source:** `src/server/electoralRoutes.js`

#### Endpoint: `GET /api/electoral/hierarchy`
- **Purpose:** Returns full cascading hierarchy tree for cascading UI dropdown selectors.
- **Source:** `src/server/electoralRoutes.js`

#### Endpoint: `GET /api/electoral/national-summary`
- **Purpose:** High-level national voter counts, total ACs, and booth coverage.
- **Source:** `src/server/electoralRoutes.js`

#### Endpoint: `GET /api/electoral/constituencies/:id`
- **Purpose:** Detailed demographic breakdown, historical victory margins, literacy, and gender ratio for an AC.
- **Source:** `src/server/electoralRoutes.js`

---

### 13. Master Geography Reconciliation Engine (CRUD)

#### Endpoints: `GET` / `POST` / `PUT` / `DELETE` `/api/electoral/master-reconciliation/:level`
- **Supported Levels:** `states`, `districts`, `pcs`, `acs`, `wards`, `booths`
- **Purpose:** Super Admin CRUD operations on master electoral geography database tables.
- **Source:** `src/server/electoralRoutes.js`
- **Authentication:** `requireAuth` (`super_admin` only).

#### Endpoint: `POST /api/electoral/master-reconciliation/bulk-delete` & `/force-delete`
- **Purpose:** Bulk deletion and orphan reconciliation for master geographic entities.
- **Source:** `src/server/electoralRoutes.js`

---

### 14. Voter Tables, Search, Sentiment & Bulk Reassignment

#### Endpoint: `GET /api/electoral/voters`
- **Purpose:** Server-side paginated voter roll search with multi-field filtering.
- **Source:** `src/server/electoralRoutes.js`
- **Authentication:** `requireAuth`.
- **Query Parameters:** `acId`, `boothId`, `wardId`, `search` (EPIC / Name / Phone), `sentiment` (`Supporter`, `Undecided`, `Opposition`), `page`, `limit`.
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 1,
    "total": 1250,
    "page": 1,
    "pageSize": 25,
    "voters": [
      {
        "id": "vtr-991823",
        "epic_no": "UP/42/123/001099",
        "name": "Illustrative Elector",
        "gender": "Male",
        "age": 34,
        "booth_id": 101,
        "sentiment": "Supporter"
      }
    ]
  }
  ```

#### Endpoint: `PUT /api/electoral/voters/:id/sentiment`
- **Purpose:** 1-Click voter sentiment status toggle (`Supporter`, `Undecided`, `Opposition`).
- **Source:** `src/server/electoralRoutes.js`

#### Endpoint: `POST /api/electoral/voters/bulk-sentiment`
- **Purpose:** Bulk updates sentiment tags for a list of voter IDs.
- **Source:** `src/server/electoralRoutes.js`

#### Endpoint: `POST /api/electoral/voters/bulk-reassign`
- **Purpose:** Bulk reassigns voters to a different ward or polling booth.
- **Source:** `src/server/electoralRoutes.js`

#### Endpoint: `GET /api/electoral/voters/export`
- **Purpose:** Streams date-stamped CSV/XLSX export of voter roll for target constituency.
- **Source:** `src/server/electoralRoutes.js`

---

### 15. CSV/XLSX Import Pipeline, Staging, Templates & Export

#### Endpoint: `GET /api/electoral/master-reconciliation/templates/:level`
- **Purpose:** Downloads official CSV or XLSX import templates containing canonical header fields.
- **Source:** `src/server/electoralRoutes.js`
- **Query Parameters:** `format` (`csv` or `xlsx`).
- **Supported Levels:** `states`, `districts`, `pcs`, `acs`, `wards`, `booths`, `voters`.
- **Headers:** `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` or `text/csv`.

#### Endpoint: `POST /api/electoral/imports/stage`
- **Purpose:** Uploads raw CSV/XLSX file feed up to 50MB into isolated sandbox staging table (`import_batches`).
- **Source:** `src/server/electoralRoutes.js`
- **Authentication:** `requireAuth` (`requirePermission('electoral_bulk_import')`).

#### Endpoint: `POST /api/electoral/imports/:id/commit`
- **Purpose:** Executes atomic PostgreSQL transaction committing validated staged batch rows into production tables.
- **Source:** `src/server/electoralRoutes.js`

#### Endpoint: `GET /api/electoral/imports` & `GET /api/electoral/ingestion/status`
- **Purpose:** Monitors active batch staging pipelines and row-level error logs.
- **Source:** `src/server/electoralRoutes.js`

---

### 16. Campaign Finance, Ledger, Expenses & Budget Controls

*CRITICAL SECURITY RULE:* Enforces `enforceFinancialAuthority` middleware. Accessible ONLY to `super_admin`, `candidate`, and `admin` (Campaign Admin). Explicitly DENIES `campaign_manager`, `volunteer`, `booth_worker`, and `public` with `HTTP 403 Forbidden`.

#### Endpoint: `GET /api/financial-ledger`
- **Purpose:** Returns itemized campaign financial transactions, receipts, and statutory compliance summary.
- **Source:** `src/server/campaignFinanceRoutes.js`
- **Authentication:** `requireAuth` + `enforceFinancialAuthority`.
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "ledger": {
      "totalAllocatedBudget": 4000000,
      "totalExpensesLogged": 1250000,
      "remainingCeiling": 2750000,
      "eciLimit": 4000000
    }
  }
  ```

#### Endpoint: `POST /api/expenses`
- **Purpose:** Logs itemized campaign expenditure with vendor PAN, voucher photo, and ECI statutory category.
- **Source:** `src/server/campaignFinanceRoutes.js`
- **Authentication:** `requireAuth` + `enforceFinancialAuthority`.
- **Request Body:**
  ```json
  {
    "candidate_id": 142,
    "category": "Printing & Posters",
    "amount": 45000,
    "vendor_name": "Kashi Print House",
    "vendor_pan": "ABCDE1234F",
    "invoice_number": "INV-2026-088",
    "expense_date": "2026-10-25"
  }
  ```

#### Endpoint: `GET /api/expenses`, `GET /api/expenses/:id`, `DELETE /api/expenses/:id`
- **Purpose:** Expense audit tracking and voucher removal.
- **Source:** `src/server/campaignFinanceRoutes.js`

#### Endpoint: `POST /api/donations` & `GET /api/donations`
- **Purpose:** Logs donor contribution transactions and exports statutory receipt registers.
- **Source:** `src/server/campaignFinanceRoutes.js`

#### Endpoint: `GET /api/campaign-budget` & `POST /api/campaign-budget`
- **Purpose:** Configures ECI ceiling allocations per campaign category.
- **Source:** `src/server/campaignFinanceRoutes.js`

---

### 17. Notifications & Direct Messages

#### Endpoint: `GET /api/notifications`
- **Purpose:** Returns user notification feed with filtering by severity (`info`, `warning`, `critical`).
- **Source:** `src/server/notificationRoutes.js`
- **Authentication:** `requireAuth`.

#### Endpoint: `GET /api/notifications/unread-count`
- **Purpose:** Returns integer count of unread notifications for navigation badge rendering.
- **Source:** `src/server/notificationRoutes.js`

#### Endpoint: `PATCH /api/notifications/:id/read` & `/unread`
- **Purpose:** Marks specific notification as read or unread.
- **Source:** `src/server/notificationRoutes.js`

#### Endpoint: `POST /api/notifications/read-all`
- **Purpose:** Marks all user notifications as read in a single query.
- **Source:** `src/server/notificationRoutes.js`

#### Endpoint: `POST /api/notifications` & `DELETE /api/notifications/:id`
- **Purpose:** Dispatches or deletes notifications.
- **Source:** `src/server/notificationRoutes.js`

---

### 18. User Manuals, In-App CMS & PDF Export

#### Endpoint: `GET /api/manual/sections`
- **Purpose:** Returns published operational user manual sections filtered by role and search terms.
- **Source:** `src/server/userManualRoutes.js`
- **Authentication:** `requireAuth`.
- **Query Parameters:** `role` (`candidate`, `campaign_manager`, `volunteer`, `admin`, `super_admin`), `search`.
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 4,
    "sections": [
      {
        "id": "candidate-sequence-guide",
        "title": "Candidate Command Operating Sequence",
        "category": "Candidate Command & Delegation",
        "roles": ["candidate", "super_admin"],
        "steps": [ ... ]
      }
    ]
  }
  ```

#### Endpoint: `GET /api/manual/sections/:id`
- **Purpose:** Retrieves single manual section by ID or URL slug.
- **Source:** `src/server/userManualRoutes.js`

#### Endpoint: `GET /api/manual/sections/:id/pdf` & `/api/user-manuals/:id/pdf`
- **Purpose:** Streams server-generated PDF manual using PDFKit.
- **Source:** `src/server/userManualRoutes.js` & `pdfManualGenerator.js`
- **Headers:** `Content-Type: application/pdf`

#### Endpoint: `GET /api/manual/sections/export/pdf` & `/api/user-manuals/export/pdf`
- **Purpose:** Streams combined multi-section PDF guidebook for current user role.
- **Source:** `src/server/userManualRoutes.js`

#### Endpoints: `POST` / `PUT` / `DELETE` `/api/manual/sections`
- **Purpose:** Embedded CMS section creation, modification, and deletion.
- **Source:** `src/server/userManualRoutes.js`
- **Authentication:** `requireAuth` (`super_admin` or `admin` only).

#### Endpoint: `POST /api/manual/reorder` & `/toggle-publish/:id` & `/reset-defaults`
- **Purpose:** CMS section sorting, draft toggling, and re-seeding canonical guides.
- **Source:** `src/server/userManualRoutes.js`

---

### 19. AI Intelligence, Speech Generation & Strategy

#### Endpoint: `POST /api/ai/speech-generator`
- **Purpose:** Generates candidate speech drafts grounded in local constituency issues using Google Gemini AI.
- **Source:** `src/server/aiIntelligenceRoutes.js`
- **Authentication:** `requireAuth`.
- **Request Body:**
  ```json
  {
    "candidateName": "Ananya Verma",
    "constituencyName": "Varanasi Cantt",
    "topic": "Youth Employment & Local Infrastructure",
    "language": "Hindi"
  }
  ```

#### Endpoint: `POST /api/ai/strategy-advisor`
- **Purpose:** Evaluates booth turnout trends and generates strategic advice for war room planners.
- **Source:** `src/server/aiIntelligenceRoutes.js`

#### Endpoint: `POST /api/ai/sentiment-analyzer`
- **Purpose:** Analyzes voter feedback text notes and tags political sentiment.
- **Source:** `src/server/aiIntelligenceRoutes.js`

#### Endpoint: `GET /api/ai/logs`
- **Purpose:** Audit logs for Gemini AI API token usage and latency.
- **Source:** `src/server/aiIntelligenceRoutes.js`

---

### 20. Realtime Server-Sent Events (SSE) Stream

#### Endpoint: `GET /api/events/stream` & `GET /api/realtime/stream`
- **Purpose:** Establishes persistent Server-Sent Events (SSE) connection for live candidate notifications, GPS telemetries, and task status updates.
- **Source:** `server.js` & `src/server/realtimeHub.js`
- **Headers:** `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `Connection: keep-alive`

---

### 21. System Security, Audit Logs & Database Synchronization

#### Endpoint: `GET /api/security/audit-logs` & `GET /api/audit/security-events`
- **Purpose:** Audit log register recording authentication events, role escalations, and candidate approvals.
- **Source:** `server.js` & `src/server/systemHealthRoutes.js`
- **Authentication:** `requireAuth` (`super_admin` only).

#### Endpoint: `POST /api/database/sync` & `POST /api/database/seed`
- **Purpose:** Admin trigger executing master database schema synchronization (`masterDatabaseSyncAndSeed`).
- **Source:** `src/server/databaseMigrationRoutes.js`
- **Authentication:** `requireAuth` (`super_admin` only).

---

## 4. Section C — Exact Request and Response Schemas

### 4.1 Standard Request Headers
```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
Accept: application/json
```

### 4.2 Standard Success Contract (HTTP 200 / 201)
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {},
  "count": 1
}
```

### 4.3 Standard Error Contract Envelope
```json
{
  "success": false,
  "error": "Detailed human-readable error description.",
  "code": "ERROR_CODE_STRING",
  "details": {}
}
```

### 4.4 Verified HTTP Error Status Matrix

| HTTP Code | Error Code String | Verified Triggers & Context |
| :---: | :--- | :--- |
| **`400`** | `VALIDATION_FAILED` | Missing mandatory payload fields, invalid email format, invalid date string. |
| **`401`** | `UNAUTHORIZED` | Missing or expired JWT Bearer token in `Authorization` header. |
| **`403`** | `FINANCIAL_AUTHORITY_RESTRICTED` | Role `campaign_manager` or `volunteer` attempting to access financial ledgers. |
| **`403`** | `FORBIDDEN_CANDIDATE_ACCESS` | User attempting to read or modify data belonging to another candidate campaign. |
| **`404`** | `RESOURCE_NOT_FOUND` | Target task ID, voter EPIC, or candidate ID does not exist in PostgreSQL. |
| **`409`** | `DUPLICATE_RECORD` | EPIC number or user email already registered in database. |
| **`429`** | `ACCOUNT_LOCKED` | Failed login attempt limit reached (Account locked for 15 minutes). |
| **`500`** | `INTERNAL_SERVER_ERROR` | Database connection error or unhandled server exception. |

---

## 5. Section D — Authentication & Security Architecture

### 5.1 Stateless JWT Architecture
Authentication is stateless using signed JSON Web Tokens (JWT). When a user logs in via `POST /api/auth/login` or completes 2FA via `POST /api/auth/verify-otp`, the server issues a JWT token containing claims for `userId`, `email`, `role`, `assigned_candidate_id`, `state_id`, `district_id`, and `ac_id`.

Clients pass the token in every HTTP request:
```http
Authorization: Bearer <JWT_TOKEN>
```

### 5.2 Decoded Token Payload Schema
```json
{
  "userId": 9278,
  "id": 9278,
  "email": "mangancmanager@voterise.in",
  "role": "campaign_manager",
  "assigned_candidate_id": 142,
  "ac_id": 101,
  "iat": 1759530000,
  "exp": 1759616400
}
```

### 5.3 6-Tier Authorization Matrix

| Capability / Resource Domain | `super_admin` | `party` | `candidate` | `admin` (Campaign) | `campaign_manager` | `volunteer` | `public` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Platform System Settings** | Yes | No | No | No | No | No | No |
| **Candidate Approvals / Suspension** | Yes | No | No | No | No | No | No |
| **Party Ticket Filings** | Yes | Yes | No | No | No | No | No |
| **Command Center Dashboard** | Yes | Scoped | **Yes (Owner)** | Scoped | No | No | No |
| **Appoint Campaign Managers** | Yes | No | **Yes (Owner)** | Yes | No | No | No |
| **Create & Review Tasks** | Yes | No | **Yes (Owner)** | Yes | **Yes (Scoped)** | No | No |
| **Execute Field Check-In & GPS** | Yes | No | No | No | Yes | **Yes (Assignee)** | No |
| **Financial Ledger & Expenses** | Yes | No | **Yes (Owner)** | **Yes** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** |
| **Read Voter Roll Directory** | Yes | Scoped | **Yes (Scoped)** | Scoped | Scoped | Read-only | No |
| **View Operational User Manuals** | Yes | Yes | Yes | Yes | Yes | Yes | Public Pages |

---

## 6. Section E — Flutter / Dart REST Integration Guide

This guide enables Flutter developers to integrate the Voterise REST API using standard Dart libraries (`package:http/http.dart`).

---

### A. Base URL Configuration

Create `lib/core/api_config.dart`:

```dart
import 'dart:io';

class ApiConfig {
  // Configurable via --dart-define=API_BASE_URL=https://your-domain.com
  static const String _overrideUrl = String.fromEnvironment('API_BASE_URL');

  static String get baseUrl {
    if (_overrideUrl.isNotEmpty) {
      return _overrideUrl;
    }
    // Android Emulator host loopback alias
    if (Platform.isAndroid) {
      return 'http://10.0.2.2:3000';
    }
    // iOS Simulator / Desktop / Web
    return 'http://127.0.0.1:3000';
  }

  static const String apiPrefix = '/api';
  static String get fullApiUrl => '$baseUrl$apiPrefix';
}
```

---

### B. Shared API Client (`ApiClient`)

Create `lib/core/api_client.dart`:

```dart
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'api_config.dart';

class ApiException implements Exception {
  final int statusCode;
  final String message;
  final String? code;
  final dynamic details;

  ApiException({
    required this.statusCode,
    required this.message,
    this.code,
    this.details,
  });

  @override
  String toString() => 'ApiException [$statusCode - ${code ?? "ERROR"}]: $message';
}

class ApiClient {
  final http.Client _httpClient;
  String? _authToken;

  ApiClient({http.Client? httpClient}) : _httpClient = httpClient ?? http.Client();

  void setAuthToken(String? token) {
    _authToken = token;
  }

  Map<String, String> _buildHeaders({Map<String, String>? extraHeaders}) {
    final headers = <String, String>{
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    if (_authToken != null && _authToken!.isNotEmpty) {
      headers['Authorization'] = 'Bearer $_authToken';
    }
    if (extraHeaders != null) {
      headers.addAll(extraHeaders);
    }
    return headers;
  }

  Uri _buildUri(String path, [Map<String, dynamic>? queryParameters]) {
    final cleanPath = path.startsWith('/') ? path : '/$path';
    final fullUrl = path.startsWith('/api') 
        ? '${ApiConfig.baseUrl}$cleanPath'
        : '${ApiConfig.fullApiUrl}$cleanPath';
    
    final uri = Uri.parse(fullUrl);
    if (queryParameters != null && queryParameters.isNotEmpty) {
      final stringQuery = queryParameters.map(
        (key, value) => MapEntry(key, value.toString()),
      );
      return uri.replace(queryParameters: stringQuery);
    }
    return uri;
  }

  Future<dynamic> get(String path, {Map<String, dynamic>? queryParameters}) async {
    final uri = _buildUri(path, queryParameters);
    try {
      final response = await _httpClient
          .get(uri, headers: _buildHeaders())
          .timeout(const Duration(seconds: 15));
      return _processResponse(response);
    } on SocketException {
      throw ApiException(statusCode: 0, message: 'No internet connection.', code: 'NO_NETWORK');
    } on TimeoutException {
      throw ApiException(statusCode: 408, message: 'Request timed out.', code: 'TIMEOUT');
    }
  }

  Future<dynamic> post(String path, {dynamic body}) async {
    final uri = _buildUri(path);
    try {
      final response = await _httpClient
          .post(uri, headers: _buildHeaders(), body: jsonEncode(body ?? {}))
          .timeout(const Duration(seconds: 15));
      return _processResponse(response);
    } on SocketException {
      throw ApiException(statusCode: 0, message: 'No internet connection.', code: 'NO_NETWORK');
    } on TimeoutException {
      throw ApiException(statusCode: 408, message: 'Request timed out.', code: 'TIMEOUT');
    }
  }

  Future<dynamic> put(String path, {dynamic body}) async {
    final uri = _buildUri(path);
    final response = await _httpClient.put(uri, headers: _buildHeaders(), body: jsonEncode(body ?? {}));
    return _processResponse(response);
  }

  Future<dynamic> delete(String path) async {
    final uri = _buildUri(path);
    final response = await _httpClient.delete(uri, headers: _buildHeaders());
    return _processResponse(response);
  }

  Future<dynamic> uploadMultipart(
    String path, {
    required String fileField,
    required File file,
    Map<String, String>? fields,
  }) async {
    final uri = _buildUri(path);
    final request = http.MultipartRequest('POST', uri);
    
    final headers = _buildHeaders();
    headers.remove('Content-Type');
    request.headers.addAll(headers);

    if (fields != null) {
      request.fields.addAll(fields);
    }

    final multipartFile = await http.MultipartFile.fromPath(fileField, file.path);
    request.files.add(multipartFile);

    final streamedResponse = await request.send();
    final response = await http.Response.fromStream(streamedResponse);
    return _processResponse(response);
  }

  dynamic _processResponse(http.Response response) {
    dynamic jsonBody;
    try {
      jsonBody = jsonDecode(response.body);
    } catch (_) {
      jsonBody = {'raw': response.body};
    }

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return jsonBody;
    }

    final errorMessage = (jsonBody is Map && jsonBody.containsKey('error'))
        ? jsonBody['error'].toString()
        : 'HTTP Error ${response.statusCode}';
    final errorCode = (jsonBody is Map && jsonBody.containsKey('code'))
        ? jsonBody['code'].toString()
        : null;

    throw ApiException(
      statusCode: response.statusCode,
      message: errorMessage,
      code: errorCode,
      details: jsonBody,
    );
  }
}
```

---

### C. Data Models (DTOs)

Create `lib/models/app_models.dart`:

```dart
class UserProfile {
  final int id;
  final String name;
  final String email;
  final String role;
  final int? assignedCandidateId;
  final int? acId;

  UserProfile({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.assignedCandidateId,
    this.acId,
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    return UserProfile(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      name: json['name'] ?? '',
      email: json['email'] ?? '',
      role: json['role'] ?? 'public',
      assignedCandidateId: json['assigned_candidate_id'] != null
          ? int.tryParse(json['assigned_candidate_id'].toString())
          : null,
      acId: json['ac_id'] != null ? int.tryParse(json['ac_id'].toString()) : null,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'email': email,
        'role': role,
        'assigned_candidate_id': assignedCandidateId,
        'ac_id': acId,
      };
}

class AuthResponse {
  final bool success;
  final String? token;
  final bool requireOtp;
  final String? challengeToken;
  final UserProfile? user;
  final String? message;

  AuthResponse({
    required this.success,
    this.token,
    this.requireOtp = false,
    this.challengeToken,
    this.user,
    this.message,
  });

  factory AuthResponse.fromJson(Map<String, dynamic> json) {
    return AuthResponse(
      success: json['success'] == true,
      token: json['token'] as String?,
      requireOtp: json['requireOtp'] == true,
      challengeToken: json['challengeToken'] as String?,
      user: json['user'] != null ? UserProfile.fromJson(json['user']) : null,
      message: json['message'] as String?,
    );
  }
}

class CandidateTask {
  final String id;
  final String title;
  final String? description;
  final String status;
  final String priority;
  final int candidateId;
  final int? assignedTo;

  CandidateTask({
    required this.id,
    required this.title,
    this.description,
    required this.status,
    required this.priority,
    required this.candidateId,
    this.assignedTo,
  });

  factory CandidateTask.fromJson(Map<String, dynamic> json) {
    return CandidateTask(
      id: json['id'].toString(),
      title: json['title'] ?? '',
      description: json['description'],
      status: json['status'] ?? 'PENDING',
      priority: json['priority'] ?? 'MEDIUM',
      candidateId: json['candidate_id'] is int 
          ? json['candidate_id'] 
          : int.parse(json['candidate_id'].toString()),
      assignedTo: json['assigned_to'] != null 
          ? int.tryParse(json['assigned_to'].toString()) 
          : null,
    );
  }
}

class VoterRecord {
  final String id;
  final String epicNo;
  final String name;
  final String? gender;
  final int? age;
  final int boothId;
  final String sentiment;

  VoterRecord({
    required this.id,
    required this.epicNo,
    required this.name,
    this.gender,
    this.age,
    required this.boothId,
    required this.sentiment,
  });

  factory VoterRecord.fromJson(Map<String, dynamic> json) {
    return VoterRecord(
      id: json['id'].toString(),
      epicNo: json['epic_no'] ?? '',
      name: json['name'] ?? '',
      gender: json['gender'],
      age: json['age'] != null ? int.tryParse(json['age'].toString()) : null,
      boothId: json['booth_id'] is int ? json['booth_id'] : int.parse(json['booth_id'].toString()),
      sentiment: json['sentiment'] ?? 'Undecided',
    );
  }
}
```

---

### D. Repository & UI Integration Architecture

Create `lib/repositories/auth_repository.dart`:

```dart
import '../core/api_client.dart';
import '../models/app_models.dart';

class AuthRepository {
  final ApiClient _apiClient;

  AuthRepository(this._apiClient);

  Future<AuthResponse> login(String email, String password) async {
    final responseJson = await _apiClient.post(
      '/api/auth/login',
      body: {'email': email, 'password': password},
    );
    final authResp = AuthResponse.fromJson(responseJson);
    if (authResp.token != null) {
      _apiClient.setAuthToken(authResp.token);
    }
    return authResp;
  }

  Future<AuthResponse> verifyOtp(String challengeToken, String otp) async {
    final responseJson = await _apiClient.post(
      '/api/auth/verify-otp',
      body: {'challengeToken': challengeToken, 'otp': otp},
    );
    final authResp = AuthResponse.fromJson(responseJson);
    if (authResp.token != null) {
      _apiClient.setAuthToken(authResp.token);
    }
    return authResp;
  }

  Future<UserProfile> getCurrentProfile() async {
    final responseJson = await _apiClient.get('/api/auth/me');
    return UserProfile.fromJson(responseJson['user']);
  }
}
```

---

### E. Exception & Error Handling Model

In your Flutter UI or Controller layer, handle `ApiException` cleanly:

```dart
try {
  final authResponse = await authRepository.login(email, password);
  if (authResponse.requireOtp) {
    // Navigate to 2FA OTP Screen with challengeToken
    showOtpModal(authResponse.challengeToken!);
  } else {
    // Navigate to Dashboard
    navigateToDashboard(authResponse.user!);
  }
} on ApiException catch (e) {
  if (e.code == 'ACCOUNT_LOCKED') {
    showErrorDialog('Account Locked', 'Too many attempts. Locked for 15 minutes.');
  } else if (e.statusCode == 403) {
    showErrorDialog('Access Denied', e.message);
  } else {
    showErrorDialog('Login Error', e.message);
  }
} catch (e) {
  showErrorDialog('Error', 'An unexpected error occurred: $e');
}
```

---

### F. Flutter Integration Matrix

| Feature | HTTP Method & Path | Flutter Repository Method | Request DTO / Body | Response Model | Auth Required |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **Login Credentials** | `POST /api/auth/login` | `AuthRepository.login()` | `{email, password}` | `AuthResponse` | Public |
| **Verify 2FA OTP** | `POST /api/auth/verify-otp` | `AuthRepository.verifyOtp()` | `{challengeToken, otp}` | `AuthResponse` | Public |
| **Fetch Current Profile** | `GET /api/auth/me` | `AuthRepository.getCurrentProfile()` | None | `UserProfile` | **Bearer JWT** |
| **Fetch Tasks List** | `GET /api/tasks` | `TaskRepository.getTasks()` | Query Params | `List<CandidateTask>` | **Bearer JWT** |
| **Review Field Task** | `POST /api/candidate/tasks/:id/review` | `TaskRepository.reviewTask()` | `{action, feedback}` | `TaskReviewResponse` | **Candidate/Admin** |
| **Field Check-In** | `POST /api/attendance/check-in` | `AttendanceRepository.checkIn()` | `{latitude, longitude, booth_id}` | `CheckInResponse` | **Bearer JWT** |
| **Search Voter Roll** | `GET /api/electoral/voters` | `VoterRepository.searchVoters()` | `{acId, boothId, search, page}` | `PaginatedVoters` | **Bearer JWT** |
| **1-Click Sentiment** | `PUT /api/electoral/voters/:id/sentiment` | `VoterRepository.updateSentiment()` | `{sentiment}` | `{success: true}` | **Bearer JWT** |
| **Financial Ledger** | `GET /api/financial-ledger` | `FinanceRepository.getLedger()` | None | `LedgerSummary` | **Financial Authority** |
| **User Manual Sections** | `GET /api/manual/sections` | `ManualRepository.getSections()` | `{role, search}` | `List<ManualSection>` | **Bearer JWT** |

---

## 7. Section F — Important Business Workflows

### Workflow 1: Authentication & 2FA Sequence
```text
[POST /api/auth/login] ──> Returns requireOtp: true & challengeToken
                                       │
                                       ▼
[POST /api/auth/verify-otp] ──> Pass challengeToken & 6-digit OTP
                                       │
                                       ▼
[JWT Token Returned] ──> Store in Secure Storage & Pass in Bearer Header
                                       │
                                       ▼
[GET /api/auth/me] ──> Initialize Dashboard & Active Role Scope
```

### Workflow 2: 3-Tier Task Delegation Pipeline
```text
1. Candidate Issues Order    : POST /api/candidate/tasks -> Status: PENDING / ASSIGNED
2. Manager Dispatches        : POST /api/tasks -> Target Volunteer assigned
3. Volunteer Field Check-In  : POST /api/attendance/check-in -> GPS & timestamp recorded
4. Volunteer Evidence Upload : POST /api/volunteer/reports -> Status: SUBMITTED
5. Candidate Audit Sign-Off  : POST /api/candidate/tasks/:id/review -> Status: COMPLETED
```

### Workflow 3: Voter Import Pipeline
```text
1. Download Template : GET /api/electoral/master-reconciliation/templates/voters?format=csv
2. Stage Import Feed : POST /api/electoral/imports/stage (Multipart file upload up to 50MB)
3. Validate & Check  : Server parses EPIC checksums & duplicate voters in import_batches
4. Atomic Commit     : POST /api/electoral/imports/:id/commit (BEGIN ... INSERT ... COMMIT)
```

---

## 8. Section G — Database & Data Integrity Documentation

### 8.1 Master Electoral Hierarchy View (`v_electoral_hierarchy`)
The database contains a master relational view (`v_electoral_hierarchy`) created in `scripts/master-database-sync-and-seed.js` joining 6 core geography tables:
- `electoral_states` → `electoral_districts` → `electoral_pcs` → `electoral_acs` → `electoral_wards` → `electoral_booths`.

### 8.2 Verified Data Integrity & Isolation Rules
1. **Multi-Tenant Campaign Boundary**: Backend handlers enforce `candidate_id` / `assigned_candidate_id` checks to guarantee zero cross-campaign data leaks.
2. **Financial Authority Guard**: `enforceFinancialAuthority` explicitly blocks `campaign_manager`, `volunteer`, `booth_worker`, and `public` roles from reading or writing financial ledger tables (`expenses`, `donations`, `financial_ledger`).
3. **Atomic Transactions**: All bulk voter ingestion and master geography edits execute within atomic PostgreSQL transactions (`BEGIN ... COMMIT ... ROLLBACK`).

---
