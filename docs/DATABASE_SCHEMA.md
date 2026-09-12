# Chunav360 Enterprise Neon PostgreSQL Database Foundation

## Core Domain Architecture & Schema Specification

Chunav360 is built on a high-concurrency, multi-tenant Neon PostgreSQL architecture designed for Indian electoral campaigns, war rooms, and civic monitoring at scale.

---

## 1. Domain Map & Relationship Diagram (Mermaid)

```mermaid
erDiagram
    organizations ||--o{ organization_memberships : has
    organizations ||--o{ roles : owns
    organizations ||--o{ campaigns : runs
    organizations ||--o{ elections : participates
    users ||--o{ organization_memberships : belongs_to
    users ||--o{ user_roles : assigned
    users ||--o{ candidates : profile
    users ||--o{ campaign_assignments : deployed_as
    
    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : granted_by
    roles ||--o{ user_roles : assigns

    countries ||--o{ states : contains
    states ||--o{ districts : contains
    districts ||--o{ blocks : contains
    blocks ||--o{ panchayats : contains
    districts ||--o{ wards : contains
    
    states ||--o{ parliamentary_constituencies : contains
    states ||--o{ assembly_constituencies : contains
    parliamentary_constituencies ||--o{ assembly_constituencies : contains
    assembly_constituencies ||--o{ polling_stations : contains
    polling_stations ||--o{ booths : contains
    
    constituencies ||--o{ constituency_versions : versions
    
    boundary_crosswalks }o--|| parliamentary_constituencies : maps_from
    boundary_crosswalks }o--|| assembly_constituencies : maps_to
    boundary_crosswalks }o--|| wards : maps_to
    
    elections ||--o{ election_phases : scheduled_in
    elections ||--o{ candidacies : contests
    elections ||--o{ campaigns : launches
    
    parties ||--o{ candidacies : endorses
    candidates ||--o{ candidacies : enters
    candidacies ||--o{ nominations : files
    candidacies ||--o{ campaigns : executes
    campaigns ||--o{ campaign_assignments : assigns
```

---

## 2. Distinct Geographic Hierarchies & Crosswalks

A core architectural principle of Chunav360 is **strict separation between Administrative and Electoral geographic hierarchies**:

### A. Administrative Hierarchy (Governance / Local Body)
$$\text{Country} \longrightarrow \text{State} \longrightarrow \text{District} \longrightarrow \text{Block (Tehsil)} \longrightarrow \text{Panchayat (Rural)} \longrightarrow \text{Ward (Urban / Gram)}$$

### B. Electoral Hierarchy (Election Commission of India)
$$\text{Country} \longrightarrow \text{State} \longrightarrow \text{Parliamentary Constituency (PC)} \longrightarrow \text{Assembly Constituency (AC)} \longrightarrow \text{Polling Station} \longrightarrow \text{Booth}$$

### C. Boundary Crosswalks (`boundary_crosswalks`)
Because delimitation lines cut across administrative district and block borders, explicit crosswalks with electoral weight percentages map relationships:
- **`PC_TO_AC`**: Connects a Parliamentary Constituency (e.g. PC-35 Lucknow) to its constituent Assembly Constituencies (AC-173, AC-174, AC-175, etc.).
- **`AC_TO_DISTRICT`**: Links Assembly Constituencies to their administrative district(s) with weight allocations.
- **`BOOTH_TO_WARD`**: Associates electoral booths with municipal corporation / nagar nigam wards for localized municipal campaign mobilization.
- **`BOOTH_TO_PANCHAYAT`**: Connects rural polling booths to Gram Panchayats.

---

## 3. The 12 Core Domains & Table Specifications

| Domain # | Domain Name | Core Tables | Primary Keys | Key Features |
|---|---|---|---|---|
| **1** | **Identity** | `users` | UUID (`gen_random_uuid()`) | Soft deletion (`deleted_at`), email verification, phone verification, status checks |
| **2** | **Organization** | `organizations`, `organization_memberships` | UUID | Multi-tenant isolation, self-referencing hierarchy, subscription tiers |
| **3** | **RBAC** | `roles`, `permissions`, `role_permissions`, `user_roles` | UUID | 10-tier campaign personas, scoped roles (Global, Org, Election, Constituency, Booth), temporal validity |
| **4** | **Administrative Geo** | `countries`, `states`, `districts`, `blocks`, `panchayats`, `wards` | UUID | LGD codes, census codes, municipal and rural body types |
| **5** | **Electoral Geo** | `parliamentary_constituencies`, `assembly_constituencies`, `polling_stations`, `booths` | UUID | Reservation types (GEN/SC/ST), station coordinates (lat/lng), elector demographics (male/female/third gender) |
| **6** | **Delimitation & Versions** | `constituencies`, `constituency_versions` | UUID | Delimitation order tracking, GeoJSON boundaries, temporal validity (`valid_from`, `valid_to`) |
| **7** | **Crosswalks** | `boundary_crosswalks` | UUID | Weight percentages (0-100%), cross-hierarchy resolution, temporal validity |
| **8** | **Elections** | `elections`, `election_phases`, `election_constituency_assignments` | UUID | Election types (Lok Sabha, Vidhan Sabha, etc.), phased notification and polling schedules |
| **9** | **Parties** | `parties` | UUID | ECI registration status, party symbols, national/state recognition |
| **10** | **Candidates** | `candidates` | UUID | Educational qualifications, profession, affidavits, asset & liability disclosures, criminal background tracking |
| **11** | **Candidacies & Nominations** | `candidacies`, `nominations` | UUID | ECI Form A/B tracking, security deposit receipts, proposer counts, returning officer scrutiny |
| **12** | **Campaigns & Field Teams** | `campaigns`, `campaign_assignments` | UUID | War room coordination, budget tracking, Panna Pramukh & Booth Prabhari volunteer assignments |
| **13** | **Audit Trail** | `audit_logs` | UUID | Tamper-evident logging, actor attribution, structured JSONB before/after state diffs |

---

## 4. Temporal Validity & Versioning Constraints

All versioned records (`constituency_versions`, `boundary_crosswalks`, `user_roles`, `organization_memberships`, `campaign_assignments`) enforce:

1. **Temporal Range Constraint**:
   ```sql
   CONSTRAINT chk_temporal_validity CHECK (valid_to IS NULL OR valid_to >= valid_from)
   ```
2. **Deterministic Version Ordering**:
   ```sql
   CONSTRAINT uq_constituency_version_num UNIQUE (constituency_id, version_number)
   ```
3. **Optimized Temporal B-Tree Indexes**:
   ```sql
   CREATE INDEX idx_temporal_lookup ON constituency_versions(valid_from, valid_to);
   ```

---

## 5. Indexing & Optimization Strategy

- **B-Tree Indexes**: Applied to all Foreign Key columns, lookup codes, and search filters.
- **Partial Indexes**: Applied for soft-delete filtering (`WHERE deleted_at IS NULL`).
- **GIN Indexes**: Applied on JSONB columns (`boundary_geojson`, `details`, `settings`).
- **Composite Indexes**:
  - `(ac_id, booth_number)` for high-frequency booth voter slip lookups.
  - `(organization_id, status)` for tenant dashboard queries.
  - `(year, type)` for election discovery.
