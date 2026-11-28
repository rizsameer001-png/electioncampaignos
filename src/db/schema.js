import {
  pgTable,
  serial,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  numeric,
  jsonb,
  pgEnum,
  uniqueIndex
} from 'drizzle-orm/pg-core';

// User role enum definition
export const userRoleEnum = pgEnum('user_role', [
  'super_admin',
  'admin',
  'candidate',
  'volunteer',
  'public'
]);

// 1. Roles Table (System & Custom Roles with Permissions)
export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 50 }).notNull().unique(), // 'super_admin', 'admin', 'candidate', 'volunteer', 'public'
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  permissions: jsonb('permissions').default([]), // array of permission strings e.g. ['all', 'manage_volunteers']
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// 2. Campaigns Table
export const campaigns = pgTable('campaigns', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  candidateName: varchar('candidate_name', { length: 255 }).notNull(),
  partyName: varchar('party_name', { length: 150 }),
  constituencyName: varchar('constituency_name', { length: 150 }).notNull(),
  stateName: varchar('state_name', { length: 150 }).default('Uttar Pradesh'),
  electionYear: integer('election_year').default(2026),
  targetVoters: integer('target_voters').default(50000),
  budgetAllocated: numeric('budget_allocated', { precision: 12, scale: 2 }).default('500000.00'),
  startDate: timestamp('start_date'),
  endDate: timestamp('end_date'),
  status: varchar('status', { length: 50 }).default('active').notNull(), // 'active', 'draft', 'archived', 'completed'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// 3. Users Table (Super Admin, Campaign Admin, Candidate, Volunteer, Public)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  userCode: varchar('user_code', { length: 100 }),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  phone: varchar('phone', { length: 50 }),
  avatarUrl: text('avatar_url'),
  bio: text('bio'),
  role: varchar('role', { length: 50 }).default('volunteer').notNull(), // 'super_admin', 'admin', 'candidate', 'volunteer', 'public'
  roleId: integer('role_id').references(() => roles.id),
  campaignId: integer('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  constituencyName: varchar('constituency_name', { length: 150 }),
  state: varchar('state', { length: 150 }),
  assignedCandidateId: varchar('assigned_candidate_id', { length: 100 }),
  assignedCandidateName: varchar('assigned_candidate_name', { length: 255 }),
  partyAffiliation: varchar('party_affiliation', { length: 150 }),
  aiTokensUsed: integer('ai_tokens_used').default(0),
  loginHistory: jsonb('login_history').default([]),
  passwordHash: text('password_hash'),
  symbolName: varchar('symbol_name', { length: 255 }),
  symbolUrl: text('symbol_url'),
  isIndependent: boolean('is_independent').default(false),
  submittedDocuments: jsonb('submitted_documents').default([]),
  dossierData: jsonb('dossier_data').default({}),
  electionType: varchar('election_type', { length: 100 }),
  socialMediaLinks: jsonb('social_media_links').default({}),
  boothNumber: integer('booth_number'),
  status: varchar('status', { length: 50 }).default('active').notNull(), // 'active', 'inactive', 'pending'
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// 3.5. Universal Electoral Data Hub Tables
export const electoralStates = pgTable('electoral_states', {
  id: serial('id').primaryKey(),
  stateCode: varchar('state_code', { length: 10 }).notNull().unique(),
  name: varchar('name', { length: 150 }).notNull(),
  type: varchar('type', { length: 50 }),
  capital: varchar('capital', { length: 150 }),
  officialLanguage: varchar('official_language', { length: 100 }),
  totalPcs: integer('total_pcs'),
  totalAcs: integer('total_acs'),
  totalElectors: numeric('total_electors'),
  createdAt: timestamp('created_at').defaultNow()
});

export const electoralDistricts = pgTable('electoral_districts', {
  id: serial('id').primaryKey(),
  stateId: integer('state_id').references(() => electoralStates.id),
  districtCode: varchar('district_code', { length: 50 }),
  name: varchar('name', { length: 150 }).notNull(),
  headquarters: varchar('headquarters', { length: 150 }),
  totalPcs: integer('total_pcs'),
  totalAcs: integer('total_acs'),
  createdAt: timestamp('created_at').defaultNow()
});

export const electoralPcs = pgTable('electoral_pcs', {
  id: serial('id').primaryKey(),
  stateId: integer('state_id').references(() => electoralStates.id),
  pcNumber: integer('pc_number'),
  pcCode: varchar('pc_code', { length: 50 }).notNull(),
  name: varchar('name', { length: 150 }).notNull(),
  reservationType: varchar('reservation_type', { length: 20 }),
  totalElectors: numeric('total_electors'),
  createdAt: timestamp('created_at').defaultNow()
});

export const electoralAcs = pgTable('electoral_acs', {
  id: serial('id').primaryKey(),
  stateId: integer('state_id').references(() => electoralStates.id),
  districtId: integer('district_id').references(() => electoralDistricts.id),
  pcId: integer('pc_id').references(() => electoralPcs.id),
  acNumber: integer('ac_number'),
  acCode: varchar('ac_code', { length: 50 }).notNull(),
  name: varchar('name', { length: 150 }).notNull(),
  reservationType: varchar('reservation_type', { length: 20 }),
  totalElectors: numeric('total_electors'),
  totalBooths: integer('total_booths'),
  urbanPct: integer('urban_pct'),
  ruralPct: integer('rural_pct'),
  createdAt: timestamp('created_at').defaultNow()
});

// 4. Constituency Management Table (CI-D-001 to CI-D-008)
export const constituencies = pgTable(
  'constituencies',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    state: varchar('state', { length: 150 }).notNull(),
    stateId: integer('state_id').references(() => electoralStates.id),
    districtId: integer('district_id').references(() => electoralDistricts.id),
    pcId: integer('pc_id').references(() => electoralPcs.id),
    acId: integer('ac_id').references(() => electoralAcs.id),
    electionType: varchar('election_type', { length: 100 }),
    constituencyMP: varchar('constituency_mp', { length: 255 }),
    constituencyMLA: varchar('constituency_mla', { length: 255 }),
    population: integer('population').default(100000),
    electoralVoters: integer('electoral_voters').default(80000),
    totalBooths: integer('total_booths').default(100),
    genderRatio: integer('gender_ratio').default(950), // per 1000 males
    literacyRate: numeric('literacy_rate', { precision: 5, scale: 2 }).default('78.50'),
    urbanPct: integer('urban_pct').default(50),
    ruralPct: integer('rural_pct').default(50),
    youthPct: integer('youth_pct').default(35),
    agriculturePct: integer('agriculture_pct').default(25),
    workingClassPct: integer('working_class_pct').default(40),
    urbanRuralMix: jsonb('urban_rural_mix').default({ urbanPct: 65, ruralPct: 35 }),
    pastWinnerName: varchar('past_winner_name', { length: 255 }),
    pastWinnerParty: varchar('past_winner_party', { length: 150 }),
    victoryMarginVotes: integer('victory_margin_votes').default(12500),
    victoryMarginPct: numeric('victory_margin_pct', { precision: 5, scale: 2 }).default('8.50'),
    topKeyLocalIssues: jsonb('top_key_local_issues').default([]),
    demographicsData: jsonb('demographics_data').default({}),
    electionHistory: jsonb('election_history').default([]), // last 3 elections
    dataSource: varchar('data_source', { length: 255 }),
    sourceYear: varchar('source_year', { length: 50 }),
    methodologyNote: text('methodology_note'),
    importBatchId: varchar('import_batch_id', { length: 100 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull()
  },
  (table) => [
    uniqueIndex('constituency_name_state_idx').on(table.name, table.state)
  ]
);

// 5. Campaign Settings Table
export const campaignSettings = pgTable('campaign_settings', {
  id: serial('id').primaryKey(),
  campaignId: integer('campaign_id')
    .references(() => campaigns.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  branding: jsonb('branding').default({
    brandName: 'AI Election Campaign OS',
    tagline: 'Empowering Democratic Leadership with Intelligence',
    logoIcon: 'Flag',
    logoUrl: '',
    primaryColor: '#2563eb',
    accentColor: '#059669',
    theme: 'dark'
  }),
  notificationsEnabled: boolean('notifications_enabled').default(true).notNull(),
  targetVoterGoal: integer('target_voter_goal').default(100000),
  boothCount: integer('booth_count').default(150),
  aiFeaturesEnabled: boolean('ai_features_enabled').default(true).notNull(),
  fieldTrackingEnabled: boolean('field_tracking_enabled').default(true).notNull(),
  currency: varchar('currency', { length: 10 }).default('INR').notNull(),
  meta: jsonb('meta').default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// 6. Election Readiness Inputs Table
export const readinessInputs = pgTable('readiness_inputs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  state: varchar('state', { length: 150 }).notNull(),
  constituency: varchar('constituency', { length: 150 }).notNull(),
  electionType: varchar('election_type', { length: 100 }).notNull(),
  budget: numeric('budget', { precision: 14, scale: 2 }).notNull(),
  partyAffiliation: varchar('party_affiliation', { length: 150 }).notNull(),
  socialMediaPresenceScore: integer('social_media_presence_score').default(5),
  volunteerCount: integer('volunteer_count').default(50),
  pastVictory: boolean('past_victory').default(false),
  pastVictoryDetails: text('past_victory_details'),
  version: integer('version').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// 7. Readiness Reports Table
export const readinessReports = pgTable('readiness_reports', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  readinessInputId: integer('readiness_input_id').references(() => readinessInputs.id),
  overallScore: integer('overall_score').notNull(),
  pillarScores: jsonb('pillar_scores').notNull(),
  strengths: jsonb('strengths').default([]),
  weaknesses: jsonb('weaknesses').default([]),
  recommendations: jsonb('recommendations').default([]),
  shareToken: varchar('share_token', { length: 100 }),
  shareExpiresAt: timestamp('share_expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

// 8. AI Campaign Plans Table
export const campaignPlans = pgTable('campaign_plans', {
  id: serial('id').primaryKey(),
  campaignId: integer('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  budgetInr: numeric('budget_inr', { precision: 14, scale: 2 }).notNull(),
  electionType: varchar('election_type', { length: 100 }).notNull(),
  daysUntilElection: integer('days_until_election').notNull(),
  weeklyRoadmap: jsonb('weekly_roadmap').notNull(),
  budgetAllocation: jsonb('budget_allocation').notNull(),
  progressPct: integer('progress_pct').default(0).notNull(),
  version: integer('version').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// 9. Live Campaign Metrics Table
export const campaignMetrics = pgTable('campaign_metrics', {
  id: serial('id').primaryKey(),
  campaignId: integer('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  totalVolunteers: integer('total_volunteers').default(0).notNull(),
  activeVolunteers24h: integer('active_volunteers_24h').default(0).notNull(),
  boothCoveragePct: numeric('booth_coverage_pct', { precision: 5, scale: 2 }).default('0.00').notNull(),
  sentimentScore: integer('sentiment_score').default(0).notNull(),
  surveyResponsesCount: integer('survey_responses_count').default(0).notNull(),
  socialMediaReach: integer('social_media_reach').default(0).notNull(),
  fundsUtilizationPct: numeric('funds_utilization_pct', { precision: 5, scale: 2 }).default('0.00').notNull(),
  recordedAt: timestamp('recorded_at').defaultNow().notNull()
});

// 10. Booths Table
export const booths = pgTable('booths', {
  id: serial('id').primaryKey(),
  constituencyId: integer('constituency_id').references(() => constituencies.id),
  boothNumber: integer('booth_number').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  totalVoters: integer('total_voters').default(1000),
  volunteerCount: integer('volunteer_count').default(0),
  coverageStatus: varchar('coverage_status', { length: 50 }).default('Red').notNull(),
  isCriticalSwingBooth: boolean('is_critical_swing_booth').default(false).notNull(),
  lastCheckInAt: timestamp('last_check_in_at'),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

// 11. Tasks Table
export const tasks = pgTable('tasks', {
  id: serial('id').primaryKey(),
  campaignId: integer('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  assignedBoothNumber: integer('assigned_booth_number'),
  assignedUserId: integer('assigned_user_id').references(() => users.id),
  priority: varchar('priority', { length: 50 }).default('Medium').notNull(),
  status: varchar('status', { length: 50 }).default('Pending').notNull(),
  deadline: timestamp('deadline'),
  completionNotes: text('completion_notes'),
  completionPhotos: jsonb('completion_photos').default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// 12. Volunteer Daily Attendance Table
export const volunteerAttendance = pgTable('volunteer_attendance', {
  id: serial('id').primaryKey(),
  volunteerId: integer('volunteer_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  candidateId: integer('candidate_id').references(() => users.id),
  boothNumber: integer('booth_number'),
  status: varchar('status', { length: 50 }).default('Present').notNull(),
  latitude: numeric('latitude', { precision: 10, scale: 7 }),
  longitude: numeric('longitude', { precision: 10, scale: 7 }),
  locationName: text('location_name'),
  checkInTime: timestamp('check_in_time').defaultNow().notNull(),
  isImmutable: boolean('is_immutable').default(false).notNull()
});

// 13. Rally Reports Table
export const rallyReports = pgTable('rally_reports', {
  id: serial('id').primaryKey(),
  submittedByUserId: integer('submitted_by_user_id').references(() => users.id).notNull(),
  campaignId: integer('campaign_id').references(() => campaigns.id),
  rallyName: varchar('rally_name', { length: 255 }).notNull(),
  location: text('location').notNull(),
  estimatedCrowd: integer('estimated_crowd').notNull(),
  issuesFaced: text('issues_faced'),
  photos: jsonb('photos').default([]),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

// 14. AI Usage Logs Table
export const aiUsageLogs = pgTable('ai_usage_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  toolType: varchar('tool_type', { length: 100 }).notNull(),
  inputTokens: integer('input_tokens').default(0).notNull(),
  outputTokens: integer('output_tokens').default(0).notNull(),
  estimatedCostUsd: numeric('estimated_cost_usd', { precision: 8, scale: 6 }).default('0.000000').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

// 15. Voters Table
export const voters = pgTable('voters', {
  id: serial('id').primaryKey(),
  campaignId: integer('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  voterCode: varchar('voter_code', { length: 100 }),
  epicNo: varchar('epic_no', { length: 100 }),
  epicCardNo: varchar('epic_card_no', { length: 100 }),
  name: varchar('name', { length: 255 }).notNull(),
  ward: varchar('ward', { length: 100 }),
  boothNumber: integer('booth_number'),
  phone: varchar('phone', { length: 50 }),
  supportStatus: varchar('support_status', { length: 50 }).default('Undecided').notNull(),
  issuesConcerned: jsonb('issues_concerned').default([]),
  address: text('address'),
  notes: text('notes'),
  assignedVolunteerId: integer('assigned_volunteer_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// 16. Booth Tasks Table
export const boothTasks = pgTable('booth_tasks', {
  id: serial('id').primaryKey(),
  campaignId: integer('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  boothNumber: integer('booth_number').notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  priority: varchar('priority', { length: 50 }).default('medium').notNull(),
  status: varchar('status', { length: 50 }).default('Pending').notNull(),
  assignedToUserId: integer('assigned_to_user_id').references(() => users.id),
  dueDate: timestamp('due_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// 17. Candidate Candidacies Table
export const candidateCandidacies = pgTable('candidate_candidacies', {
  id: serial('id').primaryKey(),
  candidateId: varchar('candidate_id', { length: 100 }).notNull(),
  candidateEmail: varchar('candidate_email', { length: 255 }),
  candidateName: varchar('candidate_name', { length: 255 }),
  electionType: varchar('election_type', { length: 50 }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  state: varchar('state', { length: 150 }).default('Delhi (NCT)').notNull(),
  districtName: varchar('district_name', { length: 150 }),
  pcId: varchar('pc_id', { length: 100 }),
  pcName: varchar('pc_name', { length: 150 }),
  acId: varchar('ac_id', { length: 100 }),
  acName: varchar('ac_name', { length: 150 }),
  municipalBodyId: varchar('municipal_body_id', { length: 100 }),
  municipalBodyName: varchar('municipal_body_name', { length: 150 }),
  wardId: varchar('ward_id', { length: 100 }),
  wardName: varchar('ward_name', { length: 150 }),
  blockName: varchar('block_name', { length: 150 }),
  gramPanchayatName: varchar('gram_panchayat_name', { length: 150 }),
  panchayatWard: varchar('panchayat_ward', { length: 150 }),
  partyName: varchar('party_name', { length: 150 }).default('Independent'),
  symbolName: varchar('symbol_name', { length: 150 }),
  symbolUrl: text('symbol_url'),
  status: varchar('status', { length: 50 }).default('active').notNull(),
  isPrimary: boolean('is_primary').default(false).notNull(),
  meta: jsonb('meta').default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});


