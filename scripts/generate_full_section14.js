// scripts/generate_full_section14.js
import fs from 'fs';

console.log('Generating comprehensive Section 14 for MIGRATION_AND_USER_MANUAL.md...');

let md = `
---

## 14. SuperAdmin Operational User Manual — Core Operations, Campaign Administration, Field Intelligence & Platform Control

**Authoritative Target Role:** \`super_admin\`  
**Product:** Voterise — India's AI-Powered Political Campaign Management Solution  
**Security Tier:** Platform Governance & Highest Privilege Execution  
**Database Reference:** PostgreSQL 14+ / Neon Serverless (\`user_manual_sections\`, \`audit_logs\`, \`users\`, \`candidates\`, \`booths\`, \`voters\`)

---

### 14.1 SuperAdmin Governance Philosophy & Multi-Tenant Authority

The \`super_admin\` role in **Voterise** represents the ultimate system authority, platform integrity custodian, and regulatory compliance guarantor. Unlike campaign-level actors who operate within bounded electoral jurisdictions, the SuperAdmin possesses cross-campaign, multi-tenant administrative oversight:

1. **Constitutional Role Separation**:
   - **SuperAdmin (\`super_admin\`)**: Governs platform infrastructure, tenant provisioning, system parameters, security policies, master electoral geography, ECI statutory caps, database backups, and emergency override controls.
   - **Candidate (\`candidate\`)**: Campaign principal possessing strategic ownership over their registered Parliamentary (PC) or Assembly (AC) constituency campaign, speech narrative, and delegation authority.
   - **Campaign Manager (\`campaign_manager\` / \`admin\`)**: Tactical operational commander executing fieldwork, assigning volunteer ground missions, managing war room rosters, and reviewing evidence.
   - **Volunteer (\`volunteer\`)**: Ground operative executing field canvassing, voter slip distribution, and booth-level turnout monitoring.
2. **Audit Logging & Tamper-Evident Accountability**:
   - Every mutation, privilege elevation, status override, or master data ingestion performed by a SuperAdmin is written directly to the immutable \`audit_logs\` table with actor UUID, IP address, timestamp, and before/after JSON delta.
3. **Emergency Safeguards**:
   - SuperAdmin accounts can invoke global or tenant-scoped read-only freezes, revoke compromised credentials in real-time, and trigger automated disaster recovery reconciliations.

---

### 14.2 SECTION A — CORE OPERATIONS (4 MODULES)

`;

fs.writeFileSync('scripts/section14.tmp', md, 'utf8');
console.log('Base header written.');
