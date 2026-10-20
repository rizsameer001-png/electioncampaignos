/**
 * Central Permission Matrix & Role Configurations for Campaign OS
 */

export const DEFAULT_ROLE_VIEWS = {
  super_admin: 'dashboard',
  admin: 'campaign-admin',
  candidate: 'dashboard',
  campaign_manager: 'campaign-manager',
  volunteer: 'dashboard',
  public: 'public-landing'
};

export const ROLE_PERMISSIONS = {
  super_admin: [
    'dashboard',
    'campaign-admin',
    'campaign_admin',
    'campaign-manager',
    'campaign_manager',
    'campaign-manager-hub',
    'campaign-manager-os',
    'gps-tracking',
    'volunteer-gps',
    'field-tracking',
    'live-gps',
    'electoral-heatmap',
    'heatmap',
    'district-heatmap',
    'financial-dashboard',
    'campaign-finance',
    'budget-finance',
    'campaign-budget',
    'field-telemetry',
    'telemetry',
    'field-map',
    'volunteer-tasks',
    'tasks',
    'task-assignment',
    'campaign-actions',
    'voters',
    'voter-database',
    'campaign-roadmap',
    'roadmap',
    'campaign-planner',
    'readiness',
    'ai-hub',
    'fundraising',
    'volunteers',
    'constituency-intel',
    'constituencies',
    'booth-map-intel',
    'booth-canvassing',
    'electoral-data-hub',
    'party-lifecycle',
    'electoral-import',
    'roll-ingestion',
    'crm',
    'cms',
    'public-pages-cms',
    'cms-blogs',
    'cms-policies',
    'cms-faqs',
    'user-management',
    'users',
    'admin-management',
    'system-settings',
    'settings',
    'analytics',
    'public-services',
    'public-landing',
    'user-manual',
    'manual',
    'guide',
    'user_manual'
  ],
  admin: [
    'dashboard',
    'campaign-admin',
    'campaign_admin',
    'campaign-manager',
    'campaign_manager',
    'campaign-manager-hub',
    'campaign-manager-os',
    'campaign-kpis',
    'gps-tracking',
    'volunteer-gps',
    'field-tracking',
    'live-gps',
    'electoral-heatmap',
    'heatmap',
    'district-heatmap',
    'financial-dashboard',
    'campaign-finance',
    'budget-finance',
    'campaign-budget',
    'field-telemetry',
    'telemetry',
    'field-map',
    'volunteer-tasks',
    'tasks',
    'task-assignment',
    'campaign-actions',
    'voters',
    'voter-database',
    'campaign-roadmap',
    'roadmap',
    'campaign-planner',
    'readiness',
    'ai-hub',
    'fundraising',
    'volunteers',
    'constituency-intel',
    'constituencies',
    'booth-map-intel',
    'booth-canvassing',
    'analytics',
    'user-manual',
    'manual',
    'guide',
    'user_manual',
    'public-services',
    'public-landing'
  ],
  candidate: [
    'dashboard',
    'campaign-admin',
    'campaign_admin',
    'campaign-manager',
    'campaign_manager',
    'campaign-manager-hub',
    'campaign-manager-os',
    'gps-tracking',
    'volunteer-gps',
    'field-tracking',
    'live-gps',
    'electoral-heatmap',
    'heatmap',
    'district-heatmap',
    'financial-dashboard',
    'campaign-finance',
    'budget-finance',
    'campaign-budget',
    'field-telemetry',
    'telemetry',
    'field-map',
    'volunteer-tasks',
    'tasks',
    'task-assignment',
    'campaign-actions',
    'voters',
    'voter-database',
    'campaign-roadmap',
    'roadmap',
    'campaign-planner',
    'readiness',
    'ai-hub',
    'fundraising',
    'volunteers',
    'constituency-intel',
    'constituencies',
    'booth-map-intel',
    'booth-canvassing',
    'electoral-data-hub',
    'party-lifecycle',
    'electoral-import',
    'roll-ingestion',
    'analytics',
    'public-services',
    'public-landing'
  ],
  campaign_manager: [
    'dashboard',
    'campaign-manager',
    'campaign_manager',
    'campaign-manager-hub',
    'campaign-manager-os',
    'campaign-planner',
    'readiness',
    'campaign-roadmap',
    'roadmap',
    'field-telemetry',
    'telemetry',
    'field-map',
    'gps-tracking',
    'volunteer-gps',
    'field-tracking',
    'live-gps',
    'electoral-heatmap',
    'heatmap',
    'district-heatmap',
    'volunteer-tasks',
    'tasks',
    'task-assignment',
    'campaign-actions',
    'voters',
    'voter-database',
    'volunteers',
    'volunteer-roster',
    'volunteer-surveys',
    'surveys',
    'volunteer-events',
    'events',
    'volunteer-booth',
    'my-booth',
    'volunteer-activity',
    'field-activity',
    'constituency-intel',
    'constituencies',
    'booth-map-intel',
    'booth-canvassing',
    'electoral-data-hub',
    'electoral-import',
    'roll-ingestion',
    'ai-hub',
    'reports',
    'public-services',
    'public-landing',
    'user-manual',
    'manual',
    'guide',
    'user_manual'
  ],
  volunteer: [
    'dashboard',
    'volunteer-dashboard',
    'volunteer-tasks',
    'tasks',
    'volunteer-surveys',
    'surveys',
    'volunteer-events',
    'events',
    'volunteer-booth',
    'my-booth',
    'volunteer-activity',
    'field-activity',
    'volunteer-reports',
    'reports',
    'volunteer-profile',
    'profile',
    'gps-tracking',
    'volunteer-gps',
    'field-tracking',
    'live-gps',
    'field-telemetry',
    'telemetry',
    'field-map',
    'task-assignment',
    'campaign-actions',
    'voters',
    'voter-database',
    'campaign-roadmap',
    'roadmap',
    'volunteers',
    'constituency-intel',
    'constituencies',
    'booth-map-intel',
    'booth-canvassing',
    'ai-hub',
    'public-services',
    'public-landing'
  ],
  public: [
    'public-landing',
    'public-services',
    'privacy-policy',
    'cookies-policy',
    'terms-and-conditions',
    'campaign-admin',
    'campaign_admin',
    'campaign-manager',
    'campaign_manager',
    'campaign-manager-hub',
    'campaign-manager-os',
    'gps-tracking',
    'volunteer-gps',
    'field-tracking',
    'live-gps',
    'electoral-heatmap',
    'heatmap',
    'district-heatmap',
    'financial-dashboard',
    'campaign-finance',
    'budget-finance',
    'campaign-budget',
    'field-telemetry',
    'telemetry',
    'field-map',
    'constituency-intel',
    'constituencies',
    'booth-map-intel',
    'booth-canvassing',
    'ai-hub'
  ]
};

export const FEATURE_PERMISSIONS = {
  campaign_manager_access: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  'campaign-manager': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  'campaign_manager': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  'campaign-manager-hub': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  'campaign_manager_os': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  'campaign-admin': ['super_admin', 'admin', 'candidate'],
  'campaign_admin': ['super_admin', 'admin', 'candidate'],
  'campaign_admin_dashboard': ['super_admin', 'admin', 'candidate'],
  // Campaign Manager Granular Permissions
  cm_view_team: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  cm_assign_tasks: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  cm_review_tasks: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  cm_monitor_performance: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  cm_view_team_activity: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  cm_manage_booth_coverage: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  cm_manage_campaign_budget: ['super_admin', 'admin'],
  cm_manage_candidate_profile: ['super_admin', 'admin', 'candidate'],
  cm_manage_candidate_approvals: ['super_admin', 'admin'],
  user_management_all: ['super_admin'],
  user_management: ['super_admin'],
  admin_management: ['super_admin'],
  candidate_approval: ['super_admin', 'admin'],
  constituency_crud: ['super_admin', 'admin'],
  view_all_campaigns: ['super_admin', 'admin'],
  dashboard: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  own_campaign_dashboard: ['super_admin', 'admin', 'candidate', 'campaign_manager'],
  campaign_planner: ['super_admin', 'admin', 'candidate'],
  readiness: ['super_admin', 'admin', 'candidate'],
  social_media_sharing: ['super_admin', 'admin', 'candidate'],
  volunteer_import_export: ['super_admin', 'admin', 'candidate'],
  'volunteer-import-export': ['super_admin', 'admin', 'candidate'],
  grievance_management: ['super_admin', 'admin'],
  'grievance-management': ['super_admin', 'admin'],
  citizen_grievances: ['super_admin', 'admin'],
  'citizen-grievances': ['super_admin', 'admin'],
  ai_tools_access: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  volunteer_assignment: ['super_admin', 'admin', 'candidate', 'campaign_manager'],
  action_task_assignments: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  'action-task-assignments': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  volunteer_tasks: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  'volunteer-tasks': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  voter_canvassing: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  'voter-canvassing': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  voters: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  campaign_roadmap: ['super_admin', 'admin', 'candidate', 'volunteer'],
  'campaign-roadmap': ['super_admin', 'admin', 'candidate', 'volunteer'],
  volunteer_roster: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  'volunteer-roster': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  volunteers: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  preview_public_site: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
  'preview-public-site': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
  public_landing: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
  'public-landing': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
  task_management: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  electoral_heatmap: ['super_admin', 'admin', 'candidate'],
  'electoral-heatmap': ['super_admin', 'admin', 'candidate'],
  booth_map_intel: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  'booth-map-intel': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  booth_mapping: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  'booth-mapping': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  booth_canvassing: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  'booth-canvassing': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  turnout_forecast: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  'turnout-forecast': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  constituency_intel: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  'constituency-intel': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  gps_tracking: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  'gps-tracking': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer', 'public'],
  financial_dashboard: ['super_admin', 'admin', 'candidate'],
  'financial-dashboard': ['super_admin', 'admin', 'candidate'],
  fundraising: ['super_admin', 'admin', 'candidate'],
  field_telemetry: ['super_admin', 'admin', 'candidate', 'campaign_manager'],
  'field-telemetry': ['super_admin', 'admin', 'candidate', 'campaign_manager'],
  electoral_data_hub: ['super_admin', 'admin', 'campaign_manager'],
  'electoral-data-hub': ['super_admin', 'admin', 'campaign_manager'],
  party_lifecycle: ['super_admin', 'admin'],
  'party-lifecycle': ['super_admin', 'admin'],
  candidate_management: ['super_admin', 'admin', 'candidate'],
  'candidate-management': ['super_admin', 'admin', 'candidate'],
  candidates: ['super_admin', 'admin', 'candidate'],
  roll_ingestion: ['super_admin', 'admin', 'campaign_manager'],
  'roll-ingestion': ['super_admin', 'admin', 'campaign_manager'],
  electoral_import: ['super_admin', 'admin', 'campaign_manager'],
  'electoral-import': ['super_admin', 'admin', 'campaign_manager'],
  voter_bulk_import: ['super_admin', 'admin', 'campaign_manager'],
  'voter-bulk-import': ['super_admin', 'admin', 'campaign_manager'],
  bulk_csv_upload: ['super_admin', 'admin', 'campaign_manager'],
  'bulk-csv-upload': ['super_admin', 'admin', 'campaign_manager'],
  booth_reporting: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
  public_interface_view: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
  system_settings: ['super_admin', 'admin'],
  polling_booth_locator: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'public'],
  'polling-booth-locator': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'public'],
  citizen_booth_search: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'public'],
  'citizen-booth-search': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'public'],
  public_citizen_booth_finder: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'public'],
  'public-citizen-booth-finder': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'public'],
  cms_management: ['super_admin', 'admin'],
  'cms-management': ['super_admin', 'admin'],
  cms: ['super_admin', 'admin'],
  'public-pages-cms': ['super_admin', 'admin'],
  'cms-blogs': ['super_admin', 'admin'],
  'cms-policies': ['super_admin', 'admin'],
  'cms-faqs': ['super_admin', 'admin'],
  contact_messages: ['super_admin', 'admin'],
  subscribers: ['super_admin', 'admin'],
  db_connection_config: ['super_admin'],
  ai_usage_monitoring: ['super_admin', 'admin'],
  export_reports: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'public'],
  volunteer_dashboard: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  'volunteer-dashboard': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  volunteer_surveys: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  'volunteer-surveys': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  surveys: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  volunteer_events: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  'volunteer-events': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  events: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  volunteer_booth: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  'volunteer-booth': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  booth: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  'my-booth': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  volunteer_activity: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  'volunteer-activity': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  activity: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  'field-activity': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  volunteer_reports: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  'volunteer-reports': ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  reports: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
  volunteer_profile: ['super_admin', 'admin', 'candidate', 'volunteer'],
  'volunteer-profile': ['super_admin', 'admin', 'candidate', 'volunteer'],
  profile: ['super_admin', 'admin', 'candidate', 'volunteer'],
  user_manual: ['super_admin', 'candidate', 'campaign_manager'],
  'user-manual': ['super_admin', 'candidate', 'campaign_manager'],
  manual: ['super_admin', 'candidate', 'campaign_manager'],
  guide: ['super_admin', 'candidate', 'campaign_manager']
};

/**
 * Utility to check if a role is permitted for a specific view or feature
 */
export function checkPermission({ role = 'public', requiredView, requiredFeature, allowedRoles }) {
  const normRole = (role || 'public').toLowerCase();
  if (normRole === 'super_admin') return true;

  if (allowedRoles && Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    if (!allowedRoles.includes(normRole)) return false;
  }

  // Check dynamic access matrix from localStorage if configured
  try {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('campaign_os_access_matrix') : null;
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const featureToCheck = requiredFeature || (requiredView ? requiredView.replace(/-/g, '_') : null);
        if (featureToCheck) {
          const normKey = featureToCheck.toLowerCase();
          let canonicalId = null;
          if (['campaign_manager', 'campaign-manager', 'campaign_manager_access', 'campaign-manager-hub', 'campaign_manager_os'].includes(normKey)) {
            canonicalId = 'campaign_manager_access';
          } else if (['campaign_admin', 'campaign-admin', 'campaign_admin_dashboard'].includes(normKey)) {
            canonicalId = 'campaign_admin_dashboard';
          } else if (['booth_map_intel', 'booth-map-intel', 'constituency-intel', 'constituency_intel', 'constituencies', 'booth-mapping', 'booth_mapping', 'booth-intel', 'booths', 'constituency'].includes(normKey)) {
            canonicalId = 'booth_map_intel';
          } else if (['field_telemetry', 'field-telemetry', 'telemetry', 'field-map'].includes(normKey)) {
            canonicalId = 'field_telemetry';
          } else if (['electoral_data_hub', 'electoral-data-hub', 'electoral-hub', 'electoral_data_admin'].includes(normKey)) {
            canonicalId = 'electoral_data_hub';
          } else if (['party_lifecycle', 'party-lifecycle', 'candidate-lifecycle', 'nominations', 'candidate_management', 'candidate-management', 'candidates', 'candidate-roster'].includes(normKey)) {
            canonicalId = 'party_lifecycle';
          } else if (['roll_ingestion', 'roll-ingestion', 'electoral_import', 'electoral-import', 'electoral_bulk_import'].includes(normKey)) {
            canonicalId = 'roll_ingestion';
          } else if (['voter_bulk_import', 'voter-bulk-import', 'bulk_csv_upload', 'bulk-csv-upload'].includes(normKey)) {
            canonicalId = 'voter_bulk_import';
          } else if (['booth_canvassing', 'booth-canvassing', 'turnout_forecast', 'turnout-forecast', 'booth-forecast'].includes(normKey)) {
            canonicalId = 'booth_canvassing';
          } else if (['gps_tracking', 'gps-tracking', 'volunteer-gps', 'field-tracking', 'live-gps'].includes(normKey)) {
            canonicalId = 'gps_tracking';
          } else if (['electoral_heatmap', 'electoral-heatmap', 'heatmap', 'district-heatmap'].includes(normKey)) {
            canonicalId = 'electoral_heatmap';
          } else if (['action_task_assignments', 'action-task-assignments', 'volunteer-tasks', 'volunteer_tasks', 'campaign_actions', 'campaign-actions'].includes(normKey)) {
            canonicalId = 'action_task_assignments';
          } else if (['voter_canvassing', 'voter-canvassing', 'voters', 'voter_database', 'voter-database', 'voter_status', 'voter-status', 'voter_canvassing_status'].includes(normKey)) {
            canonicalId = 'voter_canvassing';
          } else if (['campaign_roadmap', 'campaign-roadmap', 'electoral_roadmap', 'electoral-roadmap', 'electoral_roadmap_timeline', 'roadmap'].includes(normKey)) {
            canonicalId = 'campaign_roadmap';
          } else if (['volunteer_roster', 'volunteer-roster', 'volunteers', 'volunteer_directory', 'log_activity_hours_roster', 'volunteer_hours'].includes(normKey)) {
            canonicalId = 'volunteer_roster';
          } else if (['preview_public_site', 'preview-public-site', 'public_landing', 'public-landing', 'public_interface_view', 'public-services', 'public_services'].includes(normKey)) {
            canonicalId = 'preview_public_site';
          } else if (['task_management', 'tasks'].includes(normKey)) {
            canonicalId = 'task_management';
          } else if (['dashboard', 'main-dashboard', 'home'].includes(normKey)) {
            canonicalId = normRole === 'volunteer' ? 'task_management' : 'own_campaign_dashboard';
          } else if (['user_manual', 'user-manual', 'manual', 'guide', 'documentation', 'user_manual_access'].includes(normKey)) {
            if (normRole === 'public') return false;
            canonicalId = 'user_manual';
          }

          const keys = canonicalId
            ? [canonicalId, normKey.replace(/-/g, '_'), normKey.replace(/_/g, '-'), normKey]
            : [normKey.replace(/-/g, '_'), normKey.replace(/_/g, '-'), normKey, normKey.replace('_all', '')];

          for (const key of keys) {
            const item = parsed.find((i) => i.id === key);
            if (item && item.roles && item.roles[normRole] !== undefined) {
              const perm = item.roles[normRole];
              return perm === 'full' || perm === 'own';
            }
          }
        }
      }
    }
  } catch (e) {}

  if (requiredFeature) {
    const permittedRoles = FEATURE_PERMISSIONS[requiredFeature] || [];
    return permittedRoles.includes(normRole);
  }

  if (requiredView) {
    const permittedViews = ROLE_PERMISSIONS[normRole] || ROLE_PERMISSIONS.public;
    return permittedViews.includes(requiredView);
  }

  return true;
}

