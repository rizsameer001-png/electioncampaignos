/**
 * Central Permission Matrix & Role Configurations for Campaign OS
 */

export const DEFAULT_ROLE_VIEWS = {
  super_admin: 'dashboard',
  admin: 'dashboard',
  candidate: 'dashboard',
  volunteer: 'dashboard',
  public: 'public-landing'
};

export const ROLE_PERMISSIONS = {
  super_admin: [
    'dashboard',
    'campaign-planner',
    'readiness',
    'ai-hub',
    'fundraising',
    'volunteers',
    'constituency-intel',
    'constituencies',
    'crm',
    'user-management',
    'users',
    'admin-management',
    'system-settings',
    'settings',
    'analytics',
    'public-services',
    'public-landing'
  ],
  admin: [
    'dashboard',
    'campaign-planner',
    'readiness',
    'ai-hub',
    'fundraising',
    'volunteers',
    'constituency-intel',
    'constituencies',
    'crm',
    'user-management',
    'users',
    'admin-management',
    'system-settings',
    'settings',
    'analytics',
    'public-services',
    'public-landing'
  ],
  candidate: [
    'dashboard',
    'readiness',
    'ai-hub',
    'fundraising',
    'volunteers',
    'constituency-intel',
    'analytics',
    'public-services',
    'public-landing'
  ],
  volunteer: [
    'dashboard',
    'volunteers',
    'constituency-intel',
    'ai-hub',
    'public-services',
    'public-landing'
  ],
  public: [
    'public-landing',
    'public-services',
    'constituency-intel',
    'ai-hub'
  ]
};

export const FEATURE_PERMISSIONS = {
  user_management_all: ['super_admin'],
  admin_management: ['super_admin'],
  candidate_approval: ['super_admin', 'admin'],
  constituency_crud: ['super_admin', 'admin'],
  view_all_campaigns: ['super_admin', 'admin'],
  own_campaign_dashboard: ['super_admin', 'admin', 'candidate'],
  ai_tools_access: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
  volunteer_assignment: ['super_admin', 'admin', 'candidate'],
  task_management: ['super_admin', 'admin', 'candidate', 'volunteer'],
  booth_reporting: ['super_admin', 'admin', 'candidate', 'volunteer'],
  public_interface_view: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
  system_settings: ['super_admin', 'admin'],
  db_connection_config: ['super_admin'],
  ai_usage_monitoring: ['super_admin', 'admin'],
  export_reports: ['super_admin', 'admin', 'candidate']
};

/**
 * Utility to check if a role is permitted for a specific view or feature
 */
export function checkPermission({ role = 'public', requiredView, requiredFeature, allowedRoles }) {
  if (allowedRoles && Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    if (!allowedRoles.includes(role)) return false;
  }

  if (requiredView) {
    const permittedViews = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.public;
    if (!permittedViews.includes(requiredView)) return false;
  }

  if (requiredFeature) {
    const permittedRoles = FEATURE_PERMISSIONS[requiredFeature] || [];
    if (!permittedRoles.includes(role)) return false;
  }

  return true;
}
