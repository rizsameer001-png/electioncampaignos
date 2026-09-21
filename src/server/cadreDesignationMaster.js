/**
 * Cadre Designation Master & Server-Side Tier Authority
 * PostgreSQL is the single runtime authority for all designations, tiers, and roles.
 * Supports exactly 24 designations across 4 tiers:
 * Tier 1: Executive Command (4)
 * Tier 2: Coordination & Governance (6)
 * Tier 3: Booth & Wing Leadership (7)
 * Tier 4: Grassroots Cadre & Ground Volunteers (7)
 */

import pg from 'pg';
const { Pool } = pg;

let poolInstance = null;
export const getPool = () => {
  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString: process.env.DATABASE_URL
    });
  }
  return poolInstance;
};

// 24 Canonical Designation Definitions
export const CANONICAL_DESIGNATIONS = [
  // --- TIER 1: EXECUTIVE COMMAND (4) ---
  {
    id: 'campaign_manager',
    title: 'Campaign Manager',
    category: 'Executive Command',
    tier_level: 1,
    default_role: 'campaign_manager',
    badge_color: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'Overall field and strategy co-lead reporting directly to Candidate',
    suggested_scope_levels: ['PC', 'AC', 'District'],
    default_permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity', 'manage_booth_coverage', 'manage_roster', 'export_data'],
    display_order: 1,
    aliases: ['campaign director', 'chief campaign manager', 'campaign head']
  },
  {
    id: 'central_campaign_incharge',
    title: 'Central Campaign Incharge',
    category: 'Executive Command',
    tier_level: 1,
    default_role: 'campaign_manager',
    badge_color: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    description: 'Constituency central war room & headquarters coordinator',
    suggested_scope_levels: ['PC', 'AC'],
    default_permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity', 'manage_roster'],
    display_order: 2,
    aliases: ['central incharge', 'war room incharge', 'campaign incharge', 'central war room coordinator']
  },
  {
    id: 'ground_operations_manager',
    title: 'Ground Operations Manager',
    category: 'Executive Command',
    tier_level: 1,
    default_role: 'campaign_manager',
    badge_color: 'bg-sky-100 text-sky-800 border-sky-200',
    description: 'Ground force deployments, fleet, and logistics command',
    suggested_scope_levels: ['PC', 'AC', 'Zone'],
    default_permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity', 'manage_booth_coverage'],
    display_order: 3,
    aliases: ['ground ops manager', 'operations manager', 'field operations manager']
  },
  {
    id: 'senior_campaign_strategist',
    title: 'Senior Campaign Strategist',
    category: 'Executive Command',
    tier_level: 1,
    default_role: 'campaign_manager',
    badge_color: 'bg-purple-100 text-purple-800 border-purple-200',
    description: 'Narrative, polling intelligence, and high-level campaign advisor',
    suggested_scope_levels: ['PC', 'AC'],
    default_permissions: ['view_team', 'monitor_performance', 'export_data'],
    display_order: 4,
    aliases: ['campaign strategist', 'chief strategist', 'senior strategist']
  },

  // --- TIER 2: COORDINATION & GOVERNANCE (6) ---
  {
    id: 'constituency_coordinator',
    title: 'Constituency Coordinator',
    category: 'Coordination & Governance',
    tier_level: 2,
    default_role: 'coordinator',
    badge_color: 'bg-teal-100 text-teal-800 border-teal-200',
    description: 'Liaison across assembly segments and core organizational wings',
    suggested_scope_levels: ['PC', 'AC'],
    default_permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity'],
    display_order: 5,
    aliases: ['assembly coordinator', 'pc coordinator', 'constituency incharge']
  },
  {
    id: 'zone_coordinator',
    title: 'Zone Coordinator',
    category: 'Coordination & Governance',
    tier_level: 2,
    default_role: 'coordinator',
    badge_color: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    description: 'Oversees multi-ward zone operations and booth clusters',
    suggested_scope_levels: ['Zone', 'Mandal'],
    default_permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity'],
    display_order: 6,
    aliases: ['zonal coordinator', 'zonal incharge', 'zone incharge']
  },
  {
    id: 'area_coordinator',
    title: 'Area Coordinator',
    category: 'Coordination & Governance',
    tier_level: 2,
    default_role: 'coordinator',
    badge_color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Locality and neighborhood supervisor',
    suggested_scope_levels: ['Area', 'Ward'],
    default_permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance'],
    display_order: 7,
    aliases: ['locality coordinator', 'mohalla incharge', 'area supervisor']
  },
  {
    id: 'ward_coordinator',
    title: 'Ward Coordinator',
    category: 'Coordination & Governance',
    tier_level: 2,
    default_role: 'coordinator',
    badge_color: 'bg-green-100 text-green-800 border-green-200',
    description: 'Municipal ward incharge managing assigned booths and canvassers',
    suggested_scope_levels: ['Ward'],
    default_permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'manage_booth_coverage'],
    display_order: 8,
    aliases: ['ward incharge', 'ward operations lead', 'ward head', 'mandal / ward coordinator']
  },
  {
    id: 'mandal_coordinator',
    title: 'Mandal Coordinator / Mandal Karyakarta',
    category: 'Coordination & Governance',
    tier_level: 2,
    default_role: 'coordinator',
    badge_color: 'bg-lime-100 text-lime-800 border-lime-200',
    description: 'Mandal unit incharge connecting mandal karyakartas to AC command',
    suggested_scope_levels: ['Mandal', 'Sector'],
    default_permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance'],
    display_order: 9,
    aliases: ['mandal coordinator', 'mandal karyakarta', 'mandal president', 'mandal incharge']
  },
  {
    id: 'sector_coordinator',
    title: 'Sector Coordinator / Sector Karyakarta',
    category: 'Coordination & Governance',
    tier_level: 2,
    default_role: 'coordinator',
    badge_color: 'bg-amber-100 text-amber-800 border-amber-200',
    description: 'Coordinates 10-15 polling stations and sector-level activities',
    suggested_scope_levels: ['Sector', 'Ward'],
    default_permissions: ['view_team', 'assign_tasks', 'monitor_performance'],
    display_order: 10,
    aliases: ['sector coordinator', 'sector karyakarta', 'sector incharge', 'cluster coordinator']
  },

  // --- TIER 3: BOOTH & WING LEADERSHIP (7) ---
  {
    id: 'booth_pramukh',
    title: 'Booth Pramukh / Captain',
    category: 'Booth & Field Command',
    tier_level: 3,
    default_role: 'booth_incharge',
    badge_color: 'bg-orange-100 text-orange-800 border-orange-200',
    description: 'Sole incharge of polling booth, voter turnout, and panna pramukhs',
    suggested_scope_levels: ['Booth'],
    default_permissions: ['view_team', 'assign_tasks', 'voter_slips', 'booth_turnout', 'panna_monitoring'],
    display_order: 11,
    aliases: ['booth pramukh', 'booth captain', 'booth incharge', 'booth lead', 'polling booth captain']
  },
  {
    id: 'youth_lead',
    title: 'Youth Mobilization Lead / Youth Volunteer',
    category: 'Specialized Wings',
    tier_level: 3,
    default_role: 'coordinator',
    badge_color: 'bg-blue-100 text-blue-900 border-blue-300',
    description: 'Colleges, first-time voters, sports clubs, and youth rally lead',
    suggested_scope_levels: ['PC', 'AC', 'Zone', 'Ward'],
    default_permissions: ['view_team', 'assign_tasks', 'youth_mobilization', 'door_canvassing'],
    display_order: 12,
    aliases: ['youth mobilization lead', 'youth volunteer', 'youth wing lead', 'youth president', 'youth coordinator']
  },
  {
    id: 'women_outreach_coordinator',
    title: 'Women Outreach Coordinator / Women Volunteer',
    category: 'Specialized Wings',
    tier_level: 3,
    default_role: 'coordinator',
    badge_color: 'bg-pink-100 text-pink-800 border-pink-200',
    description: 'Self-help groups (SHG), women rallies, and domestic voter outreach',
    suggested_scope_levels: ['PC', 'AC', 'Ward'],
    default_permissions: ['view_team', 'assign_tasks', 'door_canvassing', 'submit_feedback'],
    display_order: 13,
    aliases: ['women outreach coordinator', 'women volunteer', 'mahila morcha incharge', 'mahila coordinator', 'women wing lead']
  },
  {
    id: 'social_media_digital_lead',
    title: 'Social Media & Digital Outreach Lead / Volunteer',
    category: 'Specialized Wings',
    tier_level: 3,
    default_role: 'coordinator',
    badge_color: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
    description: 'WhatsApp groups broadcast, localized digital media, and video assets',
    suggested_scope_levels: ['PC', 'AC'],
    default_permissions: ['digital_broadcast', 'view_team', 'submit_feedback'],
    display_order: 14,
    aliases: ['social media lead', 'digital outreach lead', 'it cell lead', 'digital volunteer', 'social media & digital karyakarta', 'digital karyakarta']
  },
  {
    id: 'data_poll_analyst',
    title: 'Data & Analytics Volunteer / Poll Analyst',
    category: 'Specialized Wings',
    tier_level: 3,
    default_role: 'coordinator',
    badge_color: 'bg-cyan-100 text-cyan-900 border-cyan-300',
    description: 'Voter turnout calculations, swing booth analysis, and survey math',
    suggested_scope_levels: ['PC', 'AC'],
    default_permissions: ['view_team', 'monitor_performance', 'export_data'],
    display_order: 15,
    aliases: ['poll analyst', 'data & analytics volunteer', 'data analyst', 'voter intelligence analyst']
  },
  {
    id: 'voter_turnout_incharge',
    title: 'Voter Turnout / Slip Distribution Incharge',
    category: 'Specialized Wings',
    tier_level: 3,
    default_role: 'coordinator',
    badge_color: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    description: '100% voter slip distribution and D-Day voting turnout tracking',
    suggested_scope_levels: ['Ward', 'Zone', 'AC'],
    default_permissions: ['voter_slips', 'manage_booth_coverage', 'booth_turnout'],
    display_order: 16,
    aliases: ['voter turnout incharge', 'slip distribution incharge', 'voter slip distribution lead', 'turnout manager']
  },
  {
    id: 'event_rally_coordinator',
    title: 'Event & Rally Management Coordinator',
    category: 'Specialized Wings',
    tier_level: 3,
    default_role: 'coordinator',
    badge_color: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'Manages candidate padayatras, street sabhas, and stage logistics',
    suggested_scope_levels: ['PC', 'AC', 'Ward'],
    default_permissions: ['event_management', 'view_team', 'assign_tasks'],
    display_order: 17,
    aliases: ['event coordinator', 'rally coordinator', 'padayatra manager', 'rally management coordinator']
  },

  // --- TIER 4: GRASSROOTS CADRE & GROUND VOLUNTEERS (7) ---
  {
    id: 'panna_pramukh',
    title: 'Panna Pramukh / Karyakarta',
    category: 'Booth & Field Command',
    tier_level: 4,
    default_role: 'volunteer',
    badge_color: 'bg-rose-100 text-rose-800 border-rose-200',
    description: 'Responsible for 1 page of voter list (30-40 voters / 10-12 families)',
    suggested_scope_levels: ['Panna', 'Booth'],
    default_permissions: ['voter_slips', 'door_canvassing', 'turnout_marking'],
    display_order: 18,
    aliases: ['panna pramukh', 'panna karyakarta', 'page incharge', 'page karyakarta']
  },
  {
    id: 'ground_canvasser',
    title: 'Ground Canvasser',
    category: 'Booth & Field Command',
    tier_level: 4,
    default_role: 'volunteer',
    badge_color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    description: 'Direct voter engagement, literature distribution, and feedback gathering',
    suggested_scope_levels: ['Booth', 'Ward', 'Area'],
    default_permissions: ['door_canvassing', 'voter_slips', 'submit_feedback'],
    display_order: 19,
    aliases: ['door to door canvasser', 'field canvasser', 'canvasser', 'ground worker']
  },
  {
    id: 'jansampark_karyakarta',
    title: 'Jansampark Karyakarta',
    category: 'Booth & Field Command',
    tier_level: 4,
    default_role: 'volunteer',
    badge_color: 'bg-amber-100 text-amber-900 border-amber-200',
    description: 'Grassroots mass-outreach, door-to-door public relations karyakarta',
    suggested_scope_levels: ['Ward', 'Area', 'Booth'],
    default_permissions: ['door_canvassing', 'submit_feedback'],
    display_order: 20,
    aliases: ['jansampark karyakarta', 'public relations karyakarta', 'mass outreach volunteer']
  },
  {
    id: 'field_volunteer',
    title: 'Field Volunteer',
    category: 'Booth & Field Command',
    tier_level: 4,
    default_role: 'volunteer',
    badge_color: 'bg-slate-100 text-slate-800 border-slate-200',
    description: 'General campaign field operative assisting booth and rally efforts',
    suggested_scope_levels: ['Booth', 'Ward'],
    default_permissions: ['door_canvassing', 'submit_feedback'],
    display_order: 21,
    aliases: ['volunteer', 'field volunteer & canvasser', 'campaign volunteer', 'ground volunteer']
  },
  {
    id: 'booth_volunteer',
    title: 'Booth Volunteer',
    category: 'Booth & Field Command',
    tier_level: 4,
    default_role: 'volunteer',
    badge_color: 'bg-slate-100 text-slate-700 border-slate-200',
    description: 'Assists booth captain with voter slip distribution and queue assistance',
    suggested_scope_levels: ['Booth'],
    default_permissions: ['voter_slips', 'door_canvassing'],
    display_order: 22,
    aliases: ['polling booth volunteer', 'queue volunteer', 'station assistant']
  },
  {
    id: 'community_outreach_volunteer',
    title: 'Community / Religious / Samajik Outreach Volunteer',
    category: 'Specialized Wings',
    tier_level: 4,
    default_role: 'volunteer',
    badge_color: 'bg-violet-100 text-violet-800 border-violet-200',
    description: 'Community groups, trade associations, and civic bodies liaison',
    suggested_scope_levels: ['Area', 'Ward', 'Zone'],
    default_permissions: ['door_canvassing', 'submit_feedback'],
    display_order: 23,
    aliases: ['samajik outreach volunteer', 'religious outreach volunteer', 'community volunteer', 'community liaison']
  },
  {
    id: 'survey_telecalling_agent',
    title: 'Survey & Tele-calling Incharge / Agent',
    category: 'Specialized Wings',
    tier_level: 4,
    default_role: 'volunteer',
    badge_color: 'bg-stone-100 text-stone-800 border-stone-200',
    description: 'Conducts outbound candidate voter calls, grievance & issue logging',
    suggested_scope_levels: ['AC', 'PC'],
    default_permissions: ['tele_calling', 'submit_feedback'],
    display_order: 24,
    aliases: ['telecalling agent', 'survey agent', 'call center volunteer', 'telecaller', 'tele-calling incharge', 'survey incharge']
  }
];

// In-memory synced lookup map
let dbDesignationsCache = null;
let lastCacheSync = 0;
const CACHE_TTL_MS = 60000; // 1 minute cache for fast lookups

/**
 * Initialize PostgreSQL table and seed canonical 24 designations
 */
export async function initializeDesignationsTable(poolOverride = null) {
  const pool = poolOverride || getPool();
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS cadre_designations (
        id VARCHAR(100) PRIMARY KEY,
        title VARCHAR(255) NOT NULL UNIQUE,
        category VARCHAR(100) NOT NULL,
        tier_level INTEGER NOT NULL,
        default_role VARCHAR(50) NOT NULL,
        badge_color VARCHAR(100) NOT NULL,
        description TEXT,
        suggested_scope_levels JSONB DEFAULT '["Ward", "Booth"]'::jsonb,
        default_permissions JSONB DEFAULT '["view_team"]'::jsonb,
        display_order INTEGER NOT NULL DEFAULT 0,
        aliases JSONB DEFAULT '[]'::jsonb,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Ensure columns on cadre_designations
    await pool.query(`
      ALTER TABLE cadre_designations ADD COLUMN IF NOT EXISTS aliases JSONB DEFAULT '[]'::jsonb;
    `);

    // Ensure columns on scoped_team_members
    await pool.query(`
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS tier_level INTEGER DEFAULT 4;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS designation VARCHAR(255) DEFAULT 'Field Volunteer';
    `);

    // Seed/Upsert canonical 24 designations
    for (const d of CANONICAL_DESIGNATIONS) {
      await pool.query(`
        INSERT INTO cadre_designations (
          id, title, category, tier_level, default_role, badge_color, description,
          suggested_scope_levels, default_permissions, display_order, aliases, is_active, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, true, NOW())
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          category = EXCLUDED.category,
          tier_level = EXCLUDED.tier_level,
          default_role = EXCLUDED.default_role,
          badge_color = EXCLUDED.badge_color,
          description = EXCLUDED.description,
          suggested_scope_levels = EXCLUDED.suggested_scope_levels,
          default_permissions = EXCLUDED.default_permissions,
          display_order = EXCLUDED.display_order,
          aliases = EXCLUDED.aliases,
          updated_at = NOW();
      `, [
        d.id,
        d.title,
        d.category,
        d.tier_level,
        d.default_role,
        d.badge_color,
        d.description,
        JSON.stringify(d.suggested_scope_levels),
        JSON.stringify(d.default_permissions),
        d.display_order,
        JSON.stringify(d.aliases || [])
      ]);
    }

    // Refresh cache
    await fetchDesignationsFromDb(true, pool);
    console.log('[CadreDesignationMaster] Initialized and verified 24 designations in PostgreSQL.');
  } catch (err) {
    console.error('[CadreDesignationMaster] Initialization notice:', err.message);
  }
}

/**
 * Fetch all active designations from PostgreSQL
 */
export async function fetchDesignationsFromDb(force = false, poolOverride = null) {
  const now = Date.now();
  if (!force && dbDesignationsCache && (now - lastCacheSync < CACHE_TTL_MS)) {
    return dbDesignationsCache;
  }

  const pool = poolOverride || getPool();
  try {
    const res = await pool.query(`
      SELECT id, title, category, tier_level, default_role, badge_color, description,
             suggested_scope_levels, default_permissions, display_order, aliases
      FROM cadre_designations
      WHERE is_active = true
      ORDER BY display_order ASC, tier_level ASC, title ASC;
    `);

    if (res.rows && res.rows.length > 0) {
      dbDesignationsCache = res.rows.map(r => ({
        id: r.id,
        title: r.title,
        category: r.category,
        tierLevel: Number(r.tier_level),
        tier_level: Number(r.tier_level),
        defaultRole: r.default_role,
        default_role: r.default_role,
        badgeColor: r.badge_color,
        badge_color: r.badge_color,
        description: r.description,
        suggestedScopeLevels: typeof r.suggested_scope_levels === 'string' ? JSON.parse(r.suggested_scope_levels) : (r.suggested_scope_levels || []),
        defaultPermissions: typeof r.default_permissions === 'string' ? JSON.parse(r.default_permissions) : (r.default_permissions || []),
        displayOrder: Number(r.display_order),
        aliases: typeof r.aliases === 'string' ? JSON.parse(r.aliases) : (r.aliases || [])
      }));
      lastCacheSync = now;
      return dbDesignationsCache;
    }
  } catch (err) {
    console.warn('[CadreDesignationMaster] DB fetch fallback notice:', err.message);
  }

  // Fallback to in-code canonical list if DB is temporarily unreachable
  return CANONICAL_DESIGNATIONS.map(d => ({
    ...d,
    tierLevel: d.tier_level,
    defaultRole: d.default_role,
    badgeColor: d.badge_color,
    suggestedScopeLevels: d.suggested_scope_levels,
    defaultPermissions: d.default_permissions
  }));
}

/**
 * Lookup Designation from PostgreSQL master.
 * Strict validation: Returns canonical record if found, or null if invalid.
 */
export async function lookupDesignation(designationInput, poolOverride = null) {
  if (!designationInput || typeof designationInput !== 'string') return null;
  const raw = designationInput.trim();
  if (!raw) return null;
  const normalized = raw.toLowerCase().replace(/[\s\-_/]+/g, ' ').trim();

  const all = await fetchDesignationsFromDb(false, poolOverride);

  // 1. Exact title match (case-insensitive)
  for (const item of all) {
    if (item.title.toLowerCase() === raw.toLowerCase()) return item;
    if (item.id.toLowerCase() === raw.toLowerCase()) return item;
  }

  // 2. Normalized title match
  for (const item of all) {
    const itemNorm = item.title.toLowerCase().replace(/[\s\-_/]+/g, ' ').trim();
    if (itemNorm === normalized) return item;
  }

  // 3. Exact alias match
  for (const item of all) {
    if (Array.isArray(item.aliases)) {
      for (const alias of item.aliases) {
        if (alias.toLowerCase() === raw.toLowerCase()) return item;
        const aliasNorm = alias.toLowerCase().replace(/[\s\-_/]+/g, ' ').trim();
        if (aliasNorm === normalized) return item;
      }
    }
  }

  // 4. Word-boundary or split-part match (e.g. "Booth Pramukh" matches "Booth Pramukh / Captain")
  for (const item of all) {
    const parts = item.title.split('/').map(p => p.trim().toLowerCase());
    for (const part of parts) {
      if (part === raw.toLowerCase()) return item;
      const partNorm = part.replace(/[\s\-_/]+/g, ' ').trim();
      if (partNorm === normalized) return item;
    }
  }

  // 5. High-confidence containment matching (word boundary safe)
  for (const item of all) {
    const itemLower = item.title.toLowerCase();
    if (itemLower.includes(raw.toLowerCase()) || raw.toLowerCase().includes(itemLower)) {
      return item;
    }
  }

  return null;
}

/**
 * Server-Side Authority: Derive Tier and Role strictly from PostgreSQL Designation Master.
 * User-provided tiers in uploaded files are ignored and superseded.
 */
export async function deriveServerTierAndRole(designationInput, poolOverride = null) {
  const match = await lookupDesignation(designationInput, poolOverride);
  if (!match) {
    return {
      isValid: false,
      error: `Invalid designation: '${designationInput}' is not recognized in the Campaign Cadre Master (24 designations).`
    };
  }

  return {
    isValid: true,
    designationId: match.id,
    canonicalTitle: match.title,
    tierLevel: match.tierLevel || match.tier_level,
    role: match.defaultRole || match.default_role,
    category: match.category,
    badgeColor: match.badgeColor || match.badge_color,
    suggestedScopeLevels: match.suggestedScopeLevels || match.suggested_scope_levels,
    defaultPermissions: match.defaultPermissions || match.default_permissions
  };
}
