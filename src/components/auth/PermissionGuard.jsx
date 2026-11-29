import React, { createContext, useContext } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Lock,
  Eye,
  AlertTriangle,
  AlertCircle,
  Info,
  ArrowRight,
  Zap,
  Ban,
  Database,
  RefreshCw
} from 'lucide-react';

/**
 * Permission Context for descendant components to know read-only / write capabilities
 */
export const PermissionContext = createContext({
  isReadOnly: false,
  canWrite: true,
  canDelete: true,
  canExport: true,
  canImport: false,
  role: 'public',
  module: null,
  isRestrictedRole: false
});

export const usePermissionContext = () => useContext(PermissionContext);

/**
 * Master List of Modules & Operational Rules
 */
export const RESTRICTED_MODULE_POLICIES = {
  // Modules strictly prohibited for Candidate, Campaign Manager, Volunteer & Public (Super Admin / Admin only)
  universal_data_importer: {
    label: 'Universal Electoral Data Importer',
    description: 'Master electoral schema ingestion, bulk voter roll uploads, and automated database seeding.',
    allowedRoles: ['super_admin'],
    readRoles: ['super_admin'],
    writeRoles: ['super_admin'],
    prohibitedRoles: ['candidate', 'campaign_manager', 'volunteer', 'public'],
    prohibitMessage: 'Candidate, Campaign Manager, and Volunteer accounts are strictly prohibited from adding, modifying, or uploading records into the Universal Electoral Data Importer. Master electoral schema ingestion and voter roll bulk mutations are restricted exclusively to Super Admin.'
  },
  roll_ingestion: {
    label: 'Roll Ingestion Center',
    description: 'ECI statutory roll version uploads, constituency boundary mapping, and master database mutations.',
    allowedRoles: ['super_admin', 'admin'],
    readRoles: ['super_admin', 'admin'],
    writeRoles: ['super_admin'],
    prohibitedRoles: ['candidate', 'campaign_manager', 'volunteer', 'public'],
    prohibitMessage: 'Roll Ingestion and raw electoral roll data processing is restricted to authorized central data administrators.'
  },
  electoral_import: {
    label: 'Universal Electoral Importer',
    description: 'Raw polling station roll uploads and state-level voter ingestion pipelines.',
    allowedRoles: ['super_admin'],
    readRoles: ['super_admin'],
    writeRoles: ['super_admin'],
    prohibitedRoles: ['candidate', 'campaign_manager', 'volunteer', 'public'],
    prohibitMessage: 'Electoral import pipelines are locked exclusively to central Super Administrators.'
  },
  voter_bulk_import: {
    label: 'Bulk Voter Import & Mutation',
    description: 'Bulk CSV / Excel voter ingestion and batch record deletion.',
    allowedRoles: ['super_admin', 'admin'],
    readRoles: ['super_admin', 'admin'],
    writeRoles: ['super_admin'],
    prohibitedRoles: ['candidate', 'campaign_manager', 'volunteer', 'public'],
    prohibitMessage: 'Bulk voter import and batch record mutations require Super Admin authorization.'
  },
  user_management: {
    label: 'User & Security Management',
    description: 'Account provisioning, RBAC role assignment, and security audit log administration.',
    allowedRoles: ['super_admin'],
    readRoles: ['super_admin'],
    writeRoles: ['super_admin'],
    prohibitedRoles: ['candidate', 'campaign_manager', 'volunteer', 'public'],
    prohibitMessage: 'System-wide user administration and role management is restricted to Super Admin.'
  },
  system_settings: {
    label: 'Core System Settings',
    description: 'Branding, database connections, and platform infrastructure configurations.',
    allowedRoles: ['super_admin'],
    readRoles: ['super_admin'],
    writeRoles: ['super_admin'],
    prohibitedRoles: ['candidate', 'campaign_manager', 'volunteer', 'public'],
    prohibitMessage: 'System settings configuration is restricted exclusively to Super Admin.'
  },
  field_telemetry: {
    label: 'Field Telemetry Hub',
    description: 'Role-scoped field telemetry, D3 geospatial heatmap, and sector analytics.',
    allowedRoles: ['super_admin', 'admin', 'candidate', 'campaign_manager'],
    readRoles: ['super_admin', 'admin', 'candidate', 'campaign_manager'],
    writeRoles: ['super_admin', 'admin', 'candidate', 'campaign_manager'],
    prohibitedRoles: ['volunteer', 'public'],
    prohibitMessage: 'Field telemetry is reserved for SuperAdmin, Campaign Admin, Candidate, and Campaign Manager roles.'
  },
  campaign_admin_dashboard: {
    label: 'Campaign Admin Dashboard',
    description: 'Day-to-day campaign operations command console: today tasks, real-time alerts, team telemetry, and issue escalation.',
    allowedRoles: ['super_admin', 'admin', 'candidate'],
    readRoles: ['super_admin', 'admin', 'candidate'],
    writeRoles: ['super_admin', 'admin'],
    prohibitedRoles: ['campaign_manager', 'volunteer', 'public'],
    prohibitMessage: 'Campaign Managers and Volunteers are strictly prohibited from accessing the Campaign Admin Dashboard. Please use the Campaign Manager Hub.'
  },
  campaign_admin: {
    label: 'Campaign Admin Dashboard',
    description: 'Day-to-day campaign operations command console: today tasks, real-time alerts, team telemetry, and issue escalation.',
    allowedRoles: ['super_admin', 'admin', 'candidate'],
    readRoles: ['super_admin', 'admin', 'candidate'],
    writeRoles: ['super_admin', 'admin'],
    prohibitedRoles: ['campaign_manager', 'volunteer', 'public'],
    prohibitMessage: 'Campaign Managers and Volunteers are strictly prohibited from accessing the Campaign Admin Dashboard. Please use the Campaign Manager Hub.'
  },

  // Modules with Enforced Read-Only for Candidates & Campaign Managers
  voters: {
    label: 'Voter Database & Canvassing',
    description: 'Constituency voter roll records, sentiment tracking, and outreach history.',
    allowedRoles: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
    readRoles: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
    writeRoles: ['super_admin', 'admin'],
    readOnlyRoles: ['candidate', 'campaign_manager', 'volunteer'],
    readOnlyNotice: 'Candidate and Campaign Manager access is operating in Protected Read-Only mode. Adding, editing, deleting, or bulk uploading master voter roll records is restricted.'
  },
  voter_canvassing: {
    label: 'Voter Canvassing & Electorate Roll',
    description: 'Electorate records and polling booth status tracking.',
    allowedRoles: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
    readRoles: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
    writeRoles: ['super_admin', 'admin'],
    readOnlyRoles: ['candidate', 'campaign_manager', 'volunteer'],
    readOnlyNotice: 'Voter records are governed under strict read-only clearance for Candidate and Field roles.'
  },
  constituency_intel: {
    label: 'Constituency & Polling Booth Intel',
    description: 'Assembly and Parliamentary constituency demographics, boundary maps, and booth layouts.',
    allowedRoles: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
    readRoles: ['super_admin', 'admin', 'candidate', 'campaign_manager', 'volunteer'],
    writeRoles: ['super_admin', 'admin'],
    readOnlyRoles: ['candidate', 'campaign_manager', 'volunteer'],
    readOnlyNotice: 'Constituency master structure modification is managed by central data officers. View mode active.'
  },
  electoral_data_hub: {
    label: 'Universal Electoral Data Hub',
    description: 'Master electoral intelligence, state summaries, and historical election archives.',
    allowedRoles: ['super_admin', 'admin'],
    readRoles: ['super_admin', 'admin'],
    writeRoles: ['super_admin'],
    prohibitedRoles: ['candidate', 'campaign_manager', 'volunteer', 'public'],
    prohibitMessage: 'Electoral Data Hub administration is restricted to central data officers.'
  }
};

/**
 * Evaluates access rules for a given role, module, and action
 */
export function evaluatePermission({
  role = 'public',
  module,
  action = 'read',
  allowedRoles,
  requiredRoles,
  minRole,
  isCandidateRestricted = false,
  hasPermissionFn = null
}) {
  const normRole = (role || 'public').toLowerCase();
  const isSuperAdmin = normRole === 'super_admin';
  const isAdmin = normRole === 'admin' || isSuperAdmin;
  const isCandidateOrManager = normRole === 'candidate' || normRole === 'campaign_manager';
  const isVolunteer = normRole === 'volunteer';

  if (isSuperAdmin) {
    return {
      isAllowed: true,
      isReadOnly: false,
      isBlocked: false,
      canWrite: true,
      canDelete: true,
      canExport: true,
      canImport: true,
      reason: 'Super Admin holds unrestricted clearance.'
    };
  }

  // 1. Min Role Level Check
  if (minRole) {
    const roleHierarchy = { super_admin: 4, admin: 3, candidate: 2, campaign_manager: 2, volunteer: 1, public: 0 };
    const userLevel = roleHierarchy[normRole] || 0;
    const requiredLevel = roleHierarchy[minRole.toLowerCase()] || 0;
    if (userLevel < requiredLevel) {
      return {
        isAllowed: false,
        isReadOnly: false,
        isBlocked: true,
        canWrite: false,
        canDelete: false,
        canExport: false,
        canImport: false,
        reason: `Requires minimum role clearance of '${minRole}'. Current role is '${normRole}'.`
      };
    }
  }

  // 2. Explicit Allowed Roles List Check
  const effectiveAllowedRoles = allowedRoles || requiredRoles;
  if (effectiveAllowedRoles && Array.isArray(effectiveAllowedRoles) && effectiveAllowedRoles.length > 0) {
    const roleMatch = effectiveAllowedRoles.some((r) => r.toLowerCase() === normRole);
    if (!roleMatch) {
      return {
        isAllowed: false,
        isReadOnly: false,
        isBlocked: true,
        canWrite: false,
        canDelete: false,
        canExport: false,
        canImport: false,
        reason: `Access restricted. Allowed roles: ${effectiveAllowedRoles.join(', ')}.`
      };
    }
  }

  // 3. Normalized Module Policy Lookup
  const normalizedModKey = module ? String(module).trim().toLowerCase().replace(/-/g, '_') : null;
  const policy = normalizedModKey ? RESTRICTED_MODULE_POLICIES[normalizedModKey] : null;

  if (policy) {
    // Check if role is strictly prohibited from the module
    if (policy.prohibitedRoles && policy.prohibitedRoles.includes(normRole)) {
      return {
        isAllowed: false,
        isReadOnly: false,
        isBlocked: true,
        canWrite: false,
        canDelete: false,
        canExport: false,
        canImport: false,
        reason: policy.prohibitMessage || `Role '${normRole}' is strictly prohibited from accessing ${policy.label || module}.`
      };
    }

    // Check write / mutation actions for read-only roles
    const isWriteAction = ['write', 'mutate', 'create', 'edit', 'delete', 'import', 'bulk'].includes(action.toLowerCase());
    const isReadOnlyForRole =
      (policy.readOnlyRoles && policy.readOnlyRoles.includes(normRole)) ||
      (isCandidateOrManager && (policy.writeRoles ? !policy.writeRoles.includes(normRole) : true));

    if (isWriteAction && isReadOnlyForRole) {
      return {
        isAllowed: false,
        isReadOnly: true,
        isBlocked: false, // Not blocked from reading, but blocked from writing
        canWrite: false,
        canDelete: false,
        canExport: true,
        canImport: false,
        reason: policy.readOnlyNotice || `Role '${normRole}' has strictly read-only access to this module.`
      };
    }

    // Check read clearance
    if (policy.readRoles && !policy.readRoles.includes(normRole)) {
      return {
        isAllowed: false,
        isReadOnly: false,
        isBlocked: true,
        canWrite: false,
        canDelete: false,
        canExport: false,
        canImport: false,
        reason: `Role '${normRole}' does not possess read authorization for this module.`
      };
    }

    return {
      isAllowed: true,
      isReadOnly: isReadOnlyForRole,
      isBlocked: false,
      canWrite: !isReadOnlyForRole && (policy.writeRoles ? policy.writeRoles.includes(normRole) : isAdmin),
      canDelete: !isReadOnlyForRole && isAdmin,
      canExport: true,
      canImport: isSuperAdmin,
      reason: isReadOnlyForRole ? policy.readOnlyNotice : 'Access granted.'
    };
  }

  // 4. Fallback Auth Context hasPermission Check
  if (hasPermissionFn && module) {
    const permGranted = hasPermissionFn(module);
    if (!permGranted) {
      return {
        isAllowed: false,
        isReadOnly: false,
        isBlocked: true,
        canWrite: false,
        canDelete: false,
        canExport: false,
        canImport: false,
        reason: `Session role '${normRole}' failed permission matrix check for module '${module}'.`
      };
    }
  }

  // Default candidate/manager read-only enforcement for generic mutation actions
  const isGenericWriteAction = ['write', 'mutate', 'create', 'edit', 'delete', 'import'].includes(action.toLowerCase());
  const isReadOnly = (isCandidateOrManager || isVolunteer || isCandidateRestricted) && !isAdmin;

  if (isGenericWriteAction && isReadOnly) {
    return {
      isAllowed: false,
      isReadOnly: true,
      isBlocked: false,
      canWrite: false,
      canDelete: false,
      canExport: true,
      canImport: false,
      reason: 'Mutations and deletions are restricted to administrative officers. Read-only mode enforced.'
    };
  }

  return {
    isAllowed: true,
    isReadOnly,
    isBlocked: false,
    canWrite: !isReadOnly,
    canDelete: isAdmin,
    canExport: true,
    canImport: isSuperAdmin,
    reason: 'Access granted.'
  };
}

/**
 * Custom Hook: usePermissionGuard
 */
export function usePermissionGuard({
  module,
  action = 'read',
  allowedRoles,
  requiredRoles,
  minRole
} = {}) {
  const { role, isCandidateRestricted, hasPermission, switchRole, currentUser } = useAuth();

  const evaluation = evaluatePermission({
    role,
    module,
    action,
    allowedRoles: allowedRoles || requiredRoles,
    minRole,
    isCandidateRestricted,
    hasPermissionFn: hasPermission
  });

  return {
    ...evaluation,
    role,
    currentUser,
    switchRole
  };
}

/**
 * Standard Fallback / Blocked View Component
 */
export const PermissionBlockedCard = ({
  moduleLabel = 'Module',
  reason,
  role = 'public',
  onSwitchRole,
  onClose
}) => {
  return (
    <div className="max-w-2xl mx-auto my-8 p-6 sm:p-8 bg-slate-900 border border-rose-500/30 rounded-3xl shadow-2xl text-center space-y-5 animate-fade-in text-white">
      <div className="w-16 h-16 bg-rose-500/20 text-rose-400 border border-rose-500/40 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
        <ShieldX className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-rose-500/20 text-rose-300 rounded-full text-xs font-black uppercase tracking-wider border border-rose-500/30">
          <Ban className="w-3 h-3" />
          <span>Access Strictly Prohibited</span>
        </span>
        <h2 className="text-xl font-black text-white">{moduleLabel} Access Restricted</h2>
        <p className="text-xs text-slate-300 max-w-lg mx-auto leading-relaxed">
          {reason || 'Your current session role does not have authorization to view or execute operations in this module.'}
        </p>
      </div>

      <div className="p-4 bg-slate-950/70 rounded-2xl border border-slate-800 text-xs text-slate-400 max-w-md mx-auto text-left space-y-2 font-mono">
        <div className="flex justify-between items-center">
          <span>Active Role:</span>
          <strong className="text-amber-400 capitalize px-2 py-0.5 bg-amber-400/10 rounded-md border border-amber-400/20">
            {role}
          </strong>
        </div>
        <div className="flex justify-between items-center">
          <span>Security Clearance:</span>
          <strong className="text-rose-400">Restricted / Blocked</strong>
        </div>
        <div className="flex justify-between items-center">
          <span>Policy Rule:</span>
          <strong className="text-slate-300">RBAC Enforcement V2</strong>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        {onSwitchRole && (
          <button
            onClick={() => onSwitchRole('super_admin')}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center space-x-2 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-amber-300" />
            <span>Switch to Super Admin</span>
          </button>
        )}
        {onClose && (
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 transition-all cursor-pointer"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
};

/**
 * Standard Read-Only Banner Component
 */
export const ReadOnlyNoticeBanner = ({
  message,
  moduleLabel,
  role = 'Candidate'
}) => {
  return (
    <div className="mb-4 p-3.5 bg-amber-950/40 border border-amber-500/30 rounded-2xl text-amber-200 text-xs flex items-start sm:items-center justify-between gap-3 backdrop-blur-xs">
      <div className="flex items-center space-x-3">
        <div className="p-2 bg-amber-500/20 rounded-xl text-amber-400 shrink-0 border border-amber-500/30">
          <Eye className="w-4 h-4" />
        </div>
        <div>
          <span className="font-bold text-amber-300 block">
            Protected Read-Only View ({role.toUpperCase()})
          </span>
          <span className="text-[11px] text-amber-200/80 leading-tight">
            {message || `You are viewing ${moduleLabel || 'this module'} in read-only mode. Adding, editing, deleting, and bulk uploading records is restricted.`}
          </span>
        </div>
      </div>
      <span className="px-2.5 py-1 bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold rounded-full uppercase shrink-0 border border-amber-500/30">
        Read-Only
      </span>
    </div>
  );
};

/**
 * High-Order PermissionGuard Wrapper Component
 *
 * @param {React.ReactNode} children - Child elements to render if authorized
 * @param {string} module - Module identifier (e.g. 'universal_data_importer', 'voters', 'roll_ingestion')
 * @param {string} action - 'read' | 'write' | 'mutate' | 'delete' | 'import' | 'export' | 'admin'
 * @param {Array<string>} allowedRoles - Optional explicit whitelist of roles
 * @param {string} minRole - Minimum role required
 * @param {boolean} enforceReadOnly - If true, wraps children in read-only context even if write is attempted
 * @param {boolean} showReadOnlyBanner - If true, displays advisory read-only notice above children
 * @param {boolean} hideIfUnauthorized - If true, returns null instead of blocked card
 * @param {React.ReactNode} fallback - Custom fallback when completely blocked
 * @param {React.ReactNode} readOnlyFallback - Custom fallback when write action is denied
 * @param {Function} onUnauthorized - Callback fired when access is denied
 */
export const PermissionGuard = ({
  children,
  module,
  permission,
  requiredFeature,
  action = 'read',
  allowedRoles,
  requiredRoles,
  minRole,
  enforceReadOnly = false,
  showReadOnlyBanner = false,
  hideIfUnauthorized = false,
  fallback = null,
  readOnlyFallback = null,
  onUnauthorized,
  onClose
}) => {
  const targetModule = module || permission || requiredFeature;
  const { role, isCandidateRestricted, hasPermission, switchRole } = useAuth();

  const evaluation = evaluatePermission({
    role,
    module: targetModule,
    action,
    allowedRoles: allowedRoles || requiredRoles,
    minRole,
    isCandidateRestricted,
    hasPermissionFn: hasPermission
  });

  const { isAllowed, isReadOnly, isBlocked, canWrite, canDelete, canExport, canImport, reason } = evaluation;

  // Handle completely blocked access (e.g. Universal Electoral Importer for Candidate)
  if (isBlocked || (!isAllowed && !isReadOnly)) {
    if (onUnauthorized) onUnauthorized(evaluation);
    if (hideIfUnauthorized) return null;
    if (fallback) return <>{fallback}</>;

    const policy = targetModule ? RESTRICTED_MODULE_POLICIES[String(targetModule).toLowerCase().replace(/-/g, '_')] : null;
    return (
      <PermissionBlockedCard
        moduleLabel={policy?.label || targetModule || 'Protected Module'}
        reason={reason}
        role={role}
        onSwitchRole={switchRole}
        onClose={onClose}
      />
    );
  }

  // Handle write action attempted by read-only user
  const isWriteAttempt = ['write', 'mutate', 'create', 'edit', 'delete', 'import', 'bulk'].includes(action.toLowerCase());
  if (isWriteAttempt && isReadOnly && !enforceReadOnly) {
    if (onUnauthorized) onUnauthorized(evaluation);
    if (hideIfUnauthorized) return null;
    if (readOnlyFallback) return <>{readOnlyFallback}</>;

    return (
      <div className="p-4 bg-amber-900/30 border border-amber-500/40 rounded-2xl text-amber-200 text-xs flex items-center justify-between gap-3">
        <div className="flex items-center space-x-2.5">
          <Lock className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong className="text-white">Action Restricted:</strong> {reason || 'You do not have write or mutation clearance in this section.'}
          </span>
        </div>
        <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 font-mono text-[10px] rounded uppercase font-bold">
          Read-Only Role
        </span>
      </div>
    );
  }

  // Context value for children
  const contextValue = {
    isReadOnly: isReadOnly || enforceReadOnly,
    canWrite: canWrite && !enforceReadOnly,
    canDelete: canDelete && !enforceReadOnly,
    canExport,
    canImport: canImport && !enforceReadOnly,
    role,
    module: targetModule,
    isRestrictedRole: role === 'candidate' || role === 'campaign_manager' || role === 'volunteer'
  };

  const policy = targetModule ? RESTRICTED_MODULE_POLICIES[String(targetModule).toLowerCase().replace(/-/g, '_')] : null;

  return (
    <PermissionContext.Provider value={contextValue}>
      {showReadOnlyBanner && isReadOnly && (
        <ReadOnlyNoticeBanner
          message={reason}
          moduleLabel={policy?.label || targetModule}
          role={role}
        />
      )}
      {typeof children === 'function' ? children(contextValue) : children}
    </PermissionContext.Provider>
  );
};

/**
 * Specialized Compound Components for Clean Declarative Usage
 */
PermissionGuard.ReadOnly = (props) => <PermissionGuard action="read" enforceReadOnly={true} showReadOnlyBanner={true} {...props} />;
PermissionGuard.WriteOnly = (props) => <PermissionGuard action="write" hideIfUnauthorized={true} {...props} />;
PermissionGuard.AdminOnly = (props) => <PermissionGuard allowedRoles={['super_admin', 'admin']} {...props} />;
PermissionGuard.SuperAdminOnly = (props) => <PermissionGuard allowedRoles={['super_admin']} {...props} />;

/**
 * Higher-Order Component: withPermissionGuard
 */
export function withPermissionGuard(WrappedComponent, guardOptions = {}) {
  return function PermissionGuardedComponent(props) {
    return (
      <PermissionGuard {...guardOptions} {...(props.permissionGuardProps || {})}>
        <WrappedComponent {...props} />
      </PermissionGuard>
    );
  };
}

export default PermissionGuard;
