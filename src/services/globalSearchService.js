/**
 * Global Search & Unified Command Palette Service
 * Indexes and dynamically searches across:
 * 1. Modules & Tools (Navigation & Feature Centers)
 * 2. Campaign Managers, Zonal Leads & Volunteers (Personnel)
 * 3. Electoral Data & Constituencies (PCs, ACs, Wards, Polling Booths, Parties)
 * 4. Tasks, Operational Programs & Surveys (Campaign Operations)
 * 5. Financials, AI Generators & Telemetry (Specialized Subsystems)
 */

// Dynamic index lists populated from live session/API results (no hardcoded demo entities)

// Static System Modules Registry
export const SYSTEM_MODULES = [
  {
    id: 'mod-dashboard',
    type: 'module',
    viewId: 'dashboard',
    title: 'Main Campaign Dashboard & LCC',
    description: 'Real-time campaign metrics, readiness score, live telemetry, and active booth coverage.',
    category: 'Core Navigation',
    iconName: 'Activity',
    badge: 'Real-Time',
    tags: ['dashboard', 'lcc', 'command center', 'kpi', 'readiness', 'booths', 'overview']
  },
  {
    id: 'mod-candidate-dashboard',
    type: 'module',
    viewId: 'dashboard',
    title: 'Candidate Campaign Operating Dashboard',
    description: 'Candidate schedule, personal tasks, delegated manager queues, speeches, and AI recommendations.',
    category: 'Candidate Hub',
    iconName: 'UserCheck',
    badge: 'Candidate',
    tags: ['candidate', 'my campaign', 'candidate tasks', 'speeches', 'manifesto', 'profile']
  },
  {
    id: 'mod-campaign-manager',
    type: 'module',
    viewId: 'campaign-manager',
    title: 'Campaign Manager Hub & Delegation OS',
    description: 'Hierarchical campaign manager tree, team assignments, zone management, and task approvals.',
    category: 'Management',
    iconName: 'Users',
    badge: 'Managers',
    tags: ['campaign manager', 'cm hub', 'hierarchy', 'delegation', 'zonal incharge', 'teams', 'tasks']
  },
  {
    id: 'mod-campaign-admin',
    type: 'module',
    viewId: 'campaign-admin',
    title: 'Campaign SuperAdmin Command Dashboard',
    description: 'National overview, candidate approvals queue, AI limits monitor, and database backup controls.',
    category: 'Administration',
    iconName: 'ShieldCheck',
    badge: 'SuperAdmin',
    tags: ['admin', 'superadmin', 'approvals', 'system health', 'database', 'quotas']
  },
  {
    id: 'mod-voters',
    type: 'module',
    viewId: 'voters',
    title: 'Voters Management & Electoral Roll Database',
    description: 'Comprehensive voter search, EPIC number lookups, demographic filters, and CSV roll importer.',
    category: 'Data & Intelligence',
    iconName: 'Database',
    badge: 'Voters',
    tags: ['voters', 'electoral roll', 'voter database', 'epic', 'booth voter', 'demographics', 'canvassing']
  },
  {
    id: 'mod-electoral-hub',
    type: 'module',
    viewId: 'electoral-data-hub',
    title: 'Universal National Electoral Data Hub',
    description: 'Browse parliamentary & assembly constituencies, polling stations, registered electors, and live tables.',
    category: 'Data & Intelligence',
    iconName: 'Building2',
    badge: 'National Hub',
    tags: ['electoral hub', 'eci', 'parliamentary', 'assembly', 'constituency', 'polling stations', 'acs', 'pcs']
  },
  {
    id: 'mod-electoral-import',
    type: 'module',
    viewId: 'electoral-import',
    title: 'Universal Electoral Data & Roll Importer',
    description: 'Import CSV/Excel electoral records, validate voter schema, and execute batch database roll ingestion.',
    category: 'Data & Intelligence',
    iconName: 'FileSpreadsheet',
    badge: 'Importer',
    tags: ['import', 'bulk upload', 'excel', 'csv', 'electoral roll import', 'voter upload']
  },
  {
    id: 'mod-candidate-management',
    type: 'module',
    viewId: 'candidate-management',
    title: 'Candidate Management & Roster Grid',
    description: 'Comprehensive candidate roster data grid, pagination, search, status filtering, and ECI nomination lifecycle management.',
    category: 'Electoral Operations',
    iconName: 'Users',
    badge: 'Roster',
    tags: ['candidate', 'candidates', 'nomination', 'roster', 'data grid', 'search', 'pagination', 'eci', 'symbol', 'contesting']
  },
  {
    id: 'mod-party-lifecycle',
    type: 'module',
    viewId: 'party-lifecycle',
    title: 'Party Lifecycle & Candidate Nominations',
    description: 'Track candidate nomination stages, ECI affidavit clearances, party symbols, and compliance board.',
    category: 'Electoral Operations',
    iconName: 'Flag',
    badge: 'Nominations',
    tags: ['party', 'nomination', 'affidavit', 'eci clearance', 'symbol', 'lifecycle', 'compliance']
  },
  {
    id: 'mod-gps-tracking',
    type: 'module',
    viewId: 'gps-tracking',
    title: 'Live Volunteer GPS Field Tracker',
    description: 'Real-time interactive map of active field volunteers, canvassing paths, and ward breadcrumbs.',
    category: 'Field Operations',
    iconName: 'Navigation',
    badge: 'Live GPS',
    tags: ['gps', 'live tracking', 'field map', 'volunteers map', 'breadcrumbs', 'canvassing location']
  },
  {
    id: 'mod-field-telemetry',
    type: 'module',
    viewId: 'field-telemetry',
    title: 'Field Telemetry & Mobile Dispatch Center',
    description: 'Battery health alerts, mobile signal status, offline cache diagnostics, and power bank dispatch.',
    category: 'Field Operations',
    iconName: 'Zap',
    badge: 'Telemetry',
    tags: ['telemetry', 'battery alert', 'signal', 'dispatch', 'field units', 'hardware']
  },
  {
    id: 'mod-electoral-heatmap',
    type: 'module',
    viewId: 'electoral-heatmap',
    title: 'Electoral District & Ward Heatmaps',
    description: 'Color-coded geospatial analysis of voter density, historical margins, swing wards, and turnout.',
    category: 'Data & Intelligence',
    iconName: 'Map',
    badge: 'Heatmap',
    tags: ['heatmap', 'density', 'margin', 'swing ward', 'geospatial', 'turnout', 'analysis']
  },
  {
    id: 'mod-financial-dashboard',
    type: 'module',
    viewId: 'financial-dashboard',
    title: 'Campaign Finance & Expenditure Ledger',
    description: 'Budget monitoring, donation tracking, vendor payouts, and ECI statutory spending ceiling compliance.',
    category: 'Finance & Compliance',
    iconName: 'DollarSign',
    badge: 'Finance',
    tags: ['finance', 'budget', 'donations', 'expenditure', 'eci limits', 'treasury', 'money', 'ledger']
  },
  {
    id: 'mod-booth-canvassing',
    type: 'module',
    viewId: 'booth-canvassing',
    title: 'Booth Canvassing Intelligence & Run Sheets',
    description: 'Generate voter slip distributions, booth captain run-sheets, and door-to-door verification lists.',
    category: 'Field Operations',
    iconName: 'CheckSquare',
    badge: 'Canvassing',
    tags: ['booth canvassing', 'run sheets', 'voter slips', 'door to door', 'booth captain']
  },
  {
    id: 'mod-volunteers',
    type: 'module',
    viewId: 'volunteers',
    title: 'Volunteer Mobilization Directory & Roster',
    description: 'Manage registered ground workers, skills, ward assignments, attendance records, and badges.',
    category: 'Personnel',
    iconName: 'UserCheck',
    badge: 'Volunteers',
    tags: ['volunteers', 'roster', 'directory', 'field workers', 'recruitment', 'onboarding']
  },
  {
    id: 'mod-tasks',
    type: 'module',
    viewId: 'task-assignment',
    title: 'Campaign Task Delegation & Tracking',
    description: 'Assign and monitor priority tasks across campaign managers, booth agents, and volunteer squads.',
    category: 'Campaign Operations',
    iconName: 'ListTodo',
    badge: 'Tasks',
    tags: ['tasks', 'delegation', 'action items', 'todo', 'urgent', 'assignments', 'due dates']
  },
  {
    id: 'mod-ai-hub',
    type: 'module',
    viewId: 'ai-hub',
    title: 'AI Campaign Tools Suite (Gemini Engine)',
    description: 'Hinglish Speech Generator, Local Manifesto Writer, Social Media Post Creator, and Opposition Intel.',
    category: 'AI Tools',
    iconName: 'Sparkles',
    badge: 'AI Powered',
    tags: ['ai', 'gemini', 'speech generator', 'manifesto', 'social media', 'opposition intel', 'campaign planner']
  },
  {
    id: 'mod-campaign-roadmap',
    type: 'module',
    viewId: 'campaign-roadmap',
    title: 'Campaign Roadmap & Milestone Timeline',
    description: 'Gantt timeline of election milestones, rallies, ECI filing deadlines, and roadshows.',
    category: 'Campaign Operations',
    iconName: 'Calendar',
    badge: 'Timeline',
    tags: ['roadmap', 'timeline', 'milestones', 'calendar', 'election countdown', 'rallies']
  },
  {
    id: 'mod-cms',
    type: 'module',
    viewId: 'cms',
    title: 'Public Pages CMS & Policy Publisher',
    description: 'Publish candidate blog posts, policy manifestos, volunteer signup forms, and media releases.',
    category: 'Public Site',
    iconName: 'Globe',
    badge: 'CMS',
    tags: ['cms', 'public website', 'blogs', 'policies', 'press releases', 'faqs']
  },
  {
    id: 'mod-citizen-grievances',
    type: 'module',
    viewId: 'citizen-grievances',
    title: 'Citizen Grievances & Civic Redressal Console',
    description: 'Constituency ward complaints, public civic issues, SLA tracking, AI remediation plan, and redressal desk.',
    category: 'Administration',
    iconName: 'AlertTriangle',
    badge: 'Civic',
    tags: ['citizen grievances', 'grievances', 'ward issues', 'civic redressal', 'complaints', 'potholes', 'water supply', 'sla', 'tickets']
  },
  {
    id: 'mod-contact-messages',
    type: 'module',
    viewId: 'contact-messages',
    title: 'Citizen Grievances & Contact Inquiries',
    description: 'Public grievance portal, citizen feedback queue, WhatsApp inquiries, and voter response triage.',
    category: 'Public Site',
    iconName: 'MessageSquare',
    badge: 'Inbox',
    tags: ['contact', 'messages', 'grievances', 'inquiries', 'citizen feedback', 'inbox']
  },
  {
    id: 'mod-subscribers',
    type: 'module',
    viewId: 'subscribers',
    title: 'Newsletter Subscribers & Broadcast CRM',
    description: 'Manage email/WhatsApp broadcast subscribers, campaign supporters, and donor outreach list.',
    category: 'Public Site',
    iconName: 'Mail',
    badge: 'Supporters',
    tags: ['subscribers', 'newsletter', 'broadcast', 'supporters', 'email list', 'outreach']
  },
  {
    id: 'mod-user-mgmt',
    type: 'module',
    viewId: 'user-management',
    title: 'User Security & Role-Based Access Control',
    description: 'Manage system accounts, assign RBAC permissions (SuperAdmin, Admin, Manager, Candidate, Volunteer).',
    category: 'Administration',
    iconName: 'Shield',
    badge: 'Security',
    tags: ['users', 'roles', 'permissions', 'rbac', 'access control', 'security audit']
  },
  {
    id: 'mod-settings',
    type: 'module',
    viewId: 'system-settings',
    title: 'System Settings & Branding Configuration',
    description: 'Configure election portal logo, candidate theme colors, API integrations, and database connections.',
    category: 'Administration',
    iconName: 'Settings',
    badge: 'Config',
    tags: ['settings', 'branding', 'logo', 'theme', 'database setup', 'api keys', 'system configuration']
  }
];

// Personnel, electoral entities, and operational tasks are loaded dynamically from authenticated endpoints
export const MASTER_PERSONNEL = [];

export const MASTER_ELECTORAL_DATA = [];

export const MASTER_TASKS_DATA = [];

// Helper to highlight matching text in strings
export function highlightMatch(text, query) {
  if (!text || !query) return text;
  const parts = String(text).split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  return parts;
}

// Local Storage Key for Recent Queries
const RECENT_SEARCHES_KEY = 'campaign_os_recent_searches_v1';

export function getRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function saveRecentSearch(query) {
  if (!query || query.trim().length < 2) return;
  try {
    const current = getRecentSearches();
    const filtered = current.filter((q) => q.toLowerCase() !== query.trim().toLowerCase());
    const updated = [query.trim(), ...filtered].slice(0, 8);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Error saving recent search:', e);
  }
}

export function clearRecentSearches() {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch (e) {}
}

/**
 * Main Search Engine Function
 * @param {string} query - The search query
 * @param {Object} options - Search filters ({ category, limit, scope })
 */
export function searchGlobal(query = '', options = {}) {
  const trimmed = query.trim().toLowerCase();
  const activeCategory = options.category || 'all'; // 'all', 'modules', 'personnel', 'data', 'tasks', 'finance'

  // If query is empty, return suggested top items
  if (!trimmed) {
    return {
      totalMatches: SYSTEM_MODULES.length + MASTER_PERSONNEL.length,
      modules: SYSTEM_MODULES.slice(0, 6),
      personnel: MASTER_PERSONNEL.slice(0, 4),
      data: MASTER_ELECTORAL_DATA.slice(0, 4),
      tasks: MASTER_TASKS_DATA.slice(0, 4),
      allResults: [
        ...SYSTEM_MODULES.slice(0, 4),
        ...MASTER_PERSONNEL.slice(0, 3),
        ...MASTER_ELECTORAL_DATA.slice(0, 3),
        ...MASTER_TASKS_DATA.slice(0, 2)
      ]
    };
  }

  // Matching helper
  const matches = (item) => {
    const titleMatch = (item.title || item.name || '').toLowerCase().includes(trimmed);
    const descMatch = (item.description || item.subtitle || item.designation || '').toLowerCase().includes(trimmed);
    const roleMatch = (item.role || item.category || item.zone || '').toLowerCase().includes(trimmed);
    const tagMatch = Array.isArray(item.tags) && item.tags.some((t) => t.toLowerCase().includes(trimmed));
    const phoneMatch = item.phone ? item.phone.replace(/[^0-9]/g, '').includes(trimmed.replace(/[^0-9]/g, '')) : false;
    const emailMatch = (item.email || '').toLowerCase().includes(trimmed);
    const electorMatch = (item.electorate || item.wards || item.assignee || '').toLowerCase().includes(trimmed);

    return titleMatch || descMatch || roleMatch || tagMatch || phoneMatch || emailMatch || electorMatch;
  };

  const matchedModules = SYSTEM_MODULES.filter(matches);
  const matchedPersonnel = MASTER_PERSONNEL.filter(matches);
  const matchedData = MASTER_ELECTORAL_DATA.filter(matches);
  const matchedTasks = MASTER_TASKS_DATA.filter(matches);

  let combined = [];

  if (activeCategory === 'all') {
    combined = [...matchedModules, ...matchedPersonnel, ...matchedData, ...matchedTasks];
  } else if (activeCategory === 'modules') {
    combined = matchedModules;
  } else if (activeCategory === 'personnel' || activeCategory === 'managers') {
    combined = matchedPersonnel;
  } else if (activeCategory === 'data' || activeCategory === 'constituency') {
    combined = matchedData;
  } else if (activeCategory === 'tasks' || activeCategory === 'operations') {
    combined = matchedTasks;
  }

  return {
    query: trimmed,
    totalMatches: combined.length,
    modules: matchedModules,
    personnel: matchedPersonnel,
    data: matchedData,
    tasks: matchedTasks,
    allResults: combined
  };
}
