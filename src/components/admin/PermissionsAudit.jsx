import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  UserCheck,
  User,
  Users,
  Eye,
  Key,
  FileSpreadsheet,
  Download,
  HelpCircle,
  RefreshCw,
  Layers,
  Sparkles,
  Lock,
  Unlock,
  Check,
  X,
  ChevronRight,
  Info
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  ROLE_PERMISSIONS,
  FEATURE_PERMISSIONS,
  DEFAULT_ROLE_VIEWS,
  checkPermission
} from '../../config/permissions.js';

// Default matrix specification matching system defaults
const DEFAULT_MATRIX = [
  {
    id: 'user_management',
    category: 'Core Administration',
    feature: 'User Management (All)',
    description: 'Full CRUD control over all platform user accounts, role switching, and account suspensions.',
    roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none', public: 'none' }
  },
  {
    id: 'admin_management',
    category: 'Core Administration',
    feature: 'Admin Management',
    description: 'Ability to invite, grant, or revoke campaign admin privileges.',
    roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none', public: 'none' }
  },
  {
    id: 'candidate_approval',
    category: 'Core Administration',
    feature: 'Candidate Approval',
    description: 'Review pending candidate verification requests, verify party credentials, and approve profiles.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none', public: 'none' }
  },
  {
    id: 'constituency_crud',
    category: 'Constituency & Telemetry',
    feature: 'Constituency CRUD',
    description: 'Create, update, or edit constituency boundaries, demographics, and voter target numbers.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none', public: 'none' }
  },
  {
    id: 'view_all_campaigns',
    category: 'Constituency & Telemetry',
    feature: 'View All Campaigns',
    description: 'Cross-constituency telemetry view of all running candidate campaigns nationwide.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none', public: 'none' }
  },
  {
    id: 'own_campaign_dashboard',
    category: 'Campaign & AI Operations',
    feature: 'Own Campaign Dashboard',
    description: 'Access candidate campaign command center, readiness metrics, and strategy overview.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none', public: 'none' }
  },
  {
    id: 'campaign_admin_dashboard',
    category: 'Campaign & AI Operations',
    feature: 'Campaign Admin Dashboard',
    description: 'Operational command console for day-to-day campaign administrators: today tasks, critical alerts, team telemetry, and issue escalation.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full', public: 'full' }
  },
  {
    id: 'campaign_manager_access',
    category: 'Campaign & AI Operations',
    feature: 'Campaign Manager Hub',
    description: 'Campaign Manager OS command hub, multi-tier team hierarchy management, territory task delegation, review queue, and performance tracking.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full', public: 'full' }
  },
  {
    id: 'ai_tools_access',
    category: 'Campaign & AI Operations',
    feature: 'AI Tools Access',
    description: 'Generate AI manifestos, speeches, opposition responses, and micro-targeting scripts.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none', public: 'none' }
  },
  {
    id: 'volunteer_assignment',
    category: 'Campaign & AI Operations',
    feature: 'Volunteer Assignment',
    description: 'Recruit, assign, and manage field volunteer rosters and booth duty assignments.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none', public: 'none' }
  },
  {
    id: 'task_management',
    category: 'Field Operations & Public',
    feature: 'Task Management',
    description: 'Assign, receive, and update campaign ground tasks, door-to-door canvassing, and rallies.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'own', public: 'none' }
  },
  {
    id: 'booth_reporting',
    category: 'Field Operations & Public',
    feature: 'Booth Reporting',
    description: 'Submit real-time polling booth sentiment, rally attendance, and turnout figures.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full', public: 'none' }
  },
  {
    id: 'public_interface_view',
    category: 'Field Operations & Public',
    feature: 'Public Interface View',
    description: 'Access public landing pages, services catalog, and candidate public profiles.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full', public: 'full' }
  },
  {
    id: 'system_settings',
    category: 'Core Administration',
    feature: 'System Settings',
    description: 'Configure SMTP/SMS gateways, AI model proxies, database backups, and security policies.',
    roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none', public: 'none' }
  },
  {
    id: 'ai_usage_monitoring',
    category: 'Constituency & Telemetry',
    feature: 'AI Usage Monitoring',
    description: 'Monitor token consumption, billing tier quotas, and AI model query logs.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none', public: 'none' }
  },
  {
    id: 'export_reports',
    category: 'Campaign & AI Operations',
    feature: 'Export Reports',
    description: 'Export PDF/CSV reports on voter sentiment, campaign expenses, and volunteer performance.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none', public: 'none' }
  },
  {
    id: 'user_manual',
    category: 'Core Administration',
    feature: 'User Manual & Guides',
    description: 'Interactive operational user manual, role SOP guides, and system documentation. Strictly requires login and Super Admin allowance.',
    roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none', public: 'none' }
  }
];

const ALL_ROLES = [
  { key: 'super_admin', name: 'Super Admin', badgeBg: 'bg-slate-900 text-amber-400', level: 'Platform Owner' },
  { key: 'admin', name: 'Campaign Admin', badgeBg: 'bg-blue-100 text-blue-800', level: 'Regional Command' },
  { key: 'candidate', name: 'Candidate', badgeBg: 'bg-purple-100 text-purple-800', level: 'Campaign Owner' },
  { key: 'volunteer', name: 'Field Volunteer', badgeBg: 'bg-emerald-100 text-emerald-800', level: 'Ground Worker' },
  { key: 'public', name: 'Public / Guest', badgeBg: 'bg-slate-100 text-slate-700', level: 'External Visitor' }
];

const ALL_VIEWS = [
  { id: 'dashboard', name: 'Command Dashboard', category: 'Core Views' },
  { id: 'campaign-admin', name: 'Campaign Admin Dashboard', category: 'Operations' },
  { id: 'campaign-manager', name: 'Campaign Manager Hub', category: 'Operations' },
  { id: 'volunteer-tasks', name: 'Action & Task Assignments', category: 'Field Operations' },
  { id: 'voters', name: 'Voter Database & Canvassing', category: 'Field Operations' },
  { id: 'campaign-roadmap', name: 'Electoral Roadmap & Timeline', category: 'Strategy' },
  { id: 'campaign-planner', name: 'Campaign Planner & Roadmaps', category: 'Strategy' },
  { id: 'readiness', name: 'Election Readiness Metrics', category: 'Strategy' },
  { id: 'ai-hub', name: 'AI Studio Hub', category: 'Intelligence' },
  { id: 'fundraising', name: 'Fundraising & Donations', category: 'Finance' },
  { id: 'volunteers', name: 'Volunteer Roster & Booth Duty', category: 'Field Operations' },
  { id: 'constituency-intel', name: 'Constituency Intelligence', category: 'Telemetry' },
  { id: 'constituencies', name: 'Constituencies Directory', category: 'Telemetry' },
  { id: 'crm', name: 'Voter CRM & Interactions', category: 'Constituents' },
  { id: 'user-management', name: 'User Management', category: 'Administration' },
  { id: 'system-settings', name: 'System Settings & Gateways', category: 'Administration' },
  { id: 'user-manual', name: 'User Manual & Guides', category: 'Administration' },
  { id: 'analytics', name: 'Analytics & Sentiment Reports', category: 'Intelligence' },
  { id: 'public-services', name: 'Public Services Catalog', category: 'Public' },
  { id: 'public-landing', name: 'Public Landing Page', category: 'Public' }
];

export function PermissionsAudit() {
  const { allUsers, currentUser } = useAuth();

  // Load live matrix from localStorage if modified by SuperAdmin
  const liveMatrix = useMemo(() => {
    const saved = localStorage.getItem('campaign_os_access_matrix');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const merged = [...parsed];
          DEFAULT_MATRIX.forEach((def) => {
            if (!merged.find((m) => m.id === def.id)) {
              merged.push(def);
            }
          });
          return merged;
        }
        return DEFAULT_MATRIX;
      } catch (e) {
        return DEFAULT_MATRIX;
      }
    }
    return DEFAULT_MATRIX;
  }, []);

  // UI States
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [auditMode, setAuditMode] = useState('matrix'); // 'matrix' | 'simulator' | 'views' | 'risks'

  // Troubleshooting Simulator State
  const [simRole, setSimRole] = useState('volunteer');
  const [simTargetType, setSimTargetType] = useState('feature'); // 'feature' | 'view'
  const [simTargetId, setSimTargetId] = useState('ai_tools_access');
  const [selectedSimUser, setSelectedSimUser] = useState('');

  // Diagnostic steps result
  const simulationResult = useMemo(() => {
    const targetRole = simRole;
    const isSuperAdmin = targetRole === 'super_admin';

    const steps = [];

    // Step 1: Role Verification
    steps.push({
      step: 1,
      title: 'Role Identity Check',
      status: 'passed',
      detail: `Evaluated User Role: "${targetRole.toUpperCase()}" (${ALL_ROLES.find(r => r.key === targetRole)?.level || 'Unknown'})`
    });

    if (simTargetType === 'view') {
      const allowedViews = ROLE_PERMISSIONS[targetRole] || ROLE_PERMISSIONS.public;
      const isAllowed = allowedViews.includes(simTargetId);

      steps.push({
        step: 2,
        title: 'Route View Permission Array Scan',
        status: isAllowed ? 'passed' : 'failed',
        detail: isAllowed
          ? `Route "${simTargetId}" is listed in permitted views for role "${targetRole}".`
          : `Route "${simTargetId}" is NOT in permitted views for role "${targetRole}".`
      });

      if (isSuperAdmin && !isAllowed) {
        steps.push({
          step: 3,
          title: 'Super Admin Fallback Policy',
          status: 'passed',
          detail: 'Super Admin bypass enabled for system maintenance views.'
        });
      }

      const finalAllowed = isAllowed || isSuperAdmin;
      return {
        allowed: finalAllowed,
        summary: finalAllowed
          ? `✅ ACCESS GRANTED: User with role "${targetRole}" can access view "${simTargetId}".`
          : `❌ ACCESS DENIED: User with role "${targetRole}" is prohibited from view "${simTargetId}".`,
        steps,
        targetName: ALL_VIEWS.find(v => v.id === simTargetId)?.name || simTargetId
      };
    } else {
      // Feature check
      const matrixItem = liveMatrix.find(m => m.id === simTargetId);
      const matrixVal = matrixItem?.roles?.[targetRole] || 'none';

      // Config check
      const featureAllowedRoles = FEATURE_PERMISSIONS[simTargetId] || [];
      const configAllowed = featureAllowedRoles.includes(targetRole);

      steps.push({
        step: 2,
        title: 'Access Control Matrix Inspection',
        status: matrixVal !== 'none' ? 'passed' : 'failed',
        detail: `Matrix policy status for "${simTargetId}": [${matrixVal.toUpperCase()}]`
      });

      steps.push({
        step: 3,
        title: 'System Security Config Check',
        status: configAllowed ? 'passed' : 'warning',
        detail: configAllowed
          ? `Feature "${simTargetId}" default allowed roles include "${targetRole}".`
          : `Feature "${simTargetId}" default allowed roles do NOT list "${targetRole}". (Matrix override applies)`
      });

      if (matrixVal === 'own') {
        steps.push({
          step: 4,
          title: 'Scope Constraint Evaluation',
          status: 'info',
          detail: 'Access restricted to user\'s assigned tasks, booth records, or constituent scope.'
        });
      }

      const isAllowed = matrixVal !== 'none';
      return {
        allowed: isAllowed,
        scope: matrixVal,
        summary: isAllowed
          ? `✅ ACCESS GRANTED (${matrixVal.toUpperCase()} SCOPE): Role "${targetRole}" has permission for feature "${simTargetId}".`
          : `❌ ACCESS DENIED: Role "${targetRole}" is blocked from feature "${simTargetId}".`,
        steps,
        targetName: matrixItem?.feature || simTargetId
      };
    }
  }, [simRole, simTargetType, simTargetId, liveMatrix]);

  // Risk Scanner Analysis
  const riskAnalysis = useMemo(() => {
    const risks = [];

    // Scan 1: Check if System Settings is given to non-superadmin
    liveMatrix.forEach(m => {
      if (m.id === 'system_settings') {
        ['admin', 'candidate', 'volunteer', 'public'].forEach(r => {
          if (m.roles[r] && m.roles[r] !== 'none') {
            risks.push({
              severity: 'CRITICAL',
              title: `System Settings Exposed to ${r.toUpperCase()}`,
              description: `Feature "${m.feature}" is marked as [${m.roles[r].toUpperCase()}] for non-superadmin role "${r}". High privilege escalation risk.`,
              recommendation: 'Revoke access in Access Control Matrix immediately.'
            });
          }
        });
      }

      if (m.id === 'user_management') {
        ['candidate', 'volunteer', 'public'].forEach(r => {
          if (m.roles[r] && m.roles[r] !== 'none') {
            risks.push({
              severity: 'HIGH',
              title: `User Management Granted to ${r.toUpperCase()}`,
              description: `User account CRUD features should be restricted to SuperAdmin / Admin roles.`,
              recommendation: 'Restrict user management to super_admin.'
            });
          }
        });
      }

      if (m.id === 'ai_tools_access' && m.roles.volunteer === 'full') {
        risks.push({
          severity: 'MEDIUM',
          title: 'Unrestricted AI Tools Access for Volunteers',
          description: 'Volunteers have full AI speech and manifesto generation access which may exceed token quotas.',
          recommendation: 'Restrict AI studio generation tools to Candidate and Admin roles.'
        });
      }
    });

    if (risks.length === 0) {
      risks.push({
        severity: 'LOW',
        title: 'No Critical Access Matrix Vulnerabilities Detected',
        description: 'All system settings, admin credentials, and AI tools are safely isolated according to ECI election governance guidelines.',
        recommendation: 'System policies are optimal.'
      });
    }

    return risks;
  }, [liveMatrix]);

  // Filtered Matrix List
  const filteredMatrix = useMemo(() => {
    return liveMatrix.filter(item => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        item.feature.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [liveMatrix, selectedCategory, searchQuery]);

  // Export Audit Summary CSV/JSON
  const handleExportAudit = (format = 'json') => {
    const auditPayload = {
      timestamp: new Date().toISOString(),
      auditor: currentUser?.name || 'SuperAdmin',
      effectiveMatrix: liveMatrix,
      rolePermissions: ROLE_PERMISSIONS,
      featurePermissions: FEATURE_PERMISSIONS,
      riskReport: riskAnalysis
    };

    if (format === 'json') {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(auditPayload, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `permissions_audit_report_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } else {
      // CSV format
      let csv = 'Category,Feature,SuperAdmin,Admin,Candidate,Volunteer,Public,Description\n';
      liveMatrix.forEach(row => {
        csv += `"${row.category}","${row.feature}","${row.roles.super_admin}","${row.roles.admin}","${row.roles.candidate}","${row.roles.volunteer}","${row.roles.public || 'none'}","${row.description.replace(/"/g, '""')}"\n`;
      });
      const dataStr = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `permissions_audit_${Date.now()}.csv`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="p-3 bg-purple-600 text-white rounded-2xl shadow-xs">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-slate-900">
                  Effective Permissions Audit & Access Diagnostic Center
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-100 text-purple-800 uppercase tracking-wider">
                  LIVE AUDIT
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Inspect effective permissions across user roles, simulate access checks, and troubleshoot permission issues in real-time.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => handleExportAudit('csv')}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all flex items-center space-x-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Export Audit CSV</span>
            </button>
            <button
              onClick={() => handleExportAudit('json')}
              className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs transition-all flex items-center space-x-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Audit JSON</span>
            </button>
          </div>
        </div>

        {/* View Switcher Sub-Tabs */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'matrix', label: 'Effective Matrix Audit', icon: Layers },
              { id: 'simulator', label: 'Access Troubleshooter & Simulator', icon: HelpCircle },
              { id: 'views', label: 'Route View Permissions', icon: Eye },
              { id: 'risks', label: 'Security Risk Scanner', icon: ShieldAlert }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = auditMode === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setAuditMode(tab.id)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center space-x-1.5 ${
                    isActive ? 'bg-white text-purple-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-purple-600' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="text-[11px] font-mono text-slate-500">
            Active RBAC Rules: <strong className="text-slate-900">{liveMatrix.length} Features</strong>
          </div>
        </div>
      </div>

      {/* Role Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {ALL_ROLES.map(r => {
          const permittedFeaturesCount = liveMatrix.filter(m => m.roles[r.key] && m.roles[r.key] !== 'none').length;
          const permittedViewsCount = (ROLE_PERMISSIONS[r.key] || []).length;
          const userListForRole = (allUsers || []).filter(u => u.role === r.key);

          return (
            <div key={r.key} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${r.badgeBg}`}>
                  {r.name}
                </span>
                <span className="text-[10px] text-slate-400 font-mono font-bold">
                  {userListForRole.length} Users
                </span>
              </div>
              <div className="text-[11px] font-semibold text-slate-600">{r.level}</div>

              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-1 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase">Allowed Features</span>
                  <strong className="text-purple-900 font-bold">{permittedFeaturesCount} / {liveMatrix.length}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase">Route Views</span>
                  <strong className="text-blue-900 font-bold">{permittedViewsCount} Views</strong>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* AUDIT MODE 1: EFFECTIVE MATRIX TABLE */}
      {auditMode === 'matrix' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-0">
          {/* Filter Bar */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center space-x-2">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Filter by feature name or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-purple-500 w-64"
              />
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-slate-500 font-bold">Category:</span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-purple-500"
              >
                {['All', 'Core Administration', 'Constituency & Telemetry', 'Campaign & AI Operations', 'Field Operations & Public'].map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              <span className="text-slate-500 font-bold ml-2">Filter Role:</span>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-purple-500"
              >
                <option value="all">All Roles</option>
                {ALL_ROLES.map(r => (
                  <option key={r.key} value={r.key}>{r.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Audit Matrix Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 font-bold uppercase text-[10px] text-slate-700 tracking-wider">
                  <th className="p-3.5 pl-4">Feature / Action Name</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5 text-center">SuperAdmin</th>
                  <th className="p-3.5 text-center">Admin</th>
                  <th className="p-3.5 text-center">Candidate</th>
                  <th className="p-3.5 text-center">Volunteer</th>
                  <th className="p-3.5 text-center">Public</th>
                  <th className="p-3.5 text-center">Troubleshoot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {filteredMatrix.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 pl-4">
                      <div className="font-bold text-slate-900">{item.feature}</div>
                      <div className="text-[11px] text-slate-500">{item.description}</div>
                    </td>

                    <td className="p-3.5 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                        {item.category}
                      </span>
                    </td>

                    {ALL_ROLES.map(r => {
                      const val = item.roles[r.key] || 'none';
                      const isHighlight = selectedRole === 'all' || selectedRole === r.key;
                      return (
                        <td key={r.key} className={`p-3 text-center whitespace-nowrap ${!isHighlight ? 'opacity-30' : ''}`}>
                          {val === 'full' ? (
                            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] inline-flex items-center space-x-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Granted</span>
                            </span>
                          ) : val === 'own' ? (
                            <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-900 font-bold text-[11px] inline-flex items-center space-x-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                              <span>Restricted (Own)</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-400 font-bold text-[11px] inline-flex items-center space-x-1">
                              <XCircle className="w-3.5 h-3.5 text-slate-400" />
                              <span>Denied</span>
                            </span>
                          )}
                        </td>
                      );
                    })}

                    <td className="p-3 text-center whitespace-nowrap">
                      <button
                        onClick={() => {
                          setSimTargetType('feature');
                          setSimTargetId(item.id);
                          setAuditMode('simulator');
                        }}
                        className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-[11px] rounded-lg border border-purple-200 transition-all flex items-center space-x-1 mx-auto"
                      >
                        <HelpCircle className="w-3 h-3" />
                        <span>Simulate</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AUDIT MODE 2: ACCESS TROUBLESHOOTER & SIMULATOR */}
      {auditMode === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Simulator Inputs Card */}
          <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
            <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
              <HelpCircle className="w-5 h-5 text-purple-600" />
              <h3 className="text-sm font-bold text-slate-900">Access Evaluator & Test Bench</h3>
            </div>

            {/* Test Subject Selection */}
            <div className="space-y-3">
              <label className="block font-bold text-slate-700 text-xs">
                1. Select User Role to Test
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ALL_ROLES.map(r => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => {
                      setSimRole(r.key);
                      setSelectedSimUser('');
                    }}
                    className={`p-2.5 text-left rounded-xl border transition-all ${
                      simRole === r.key && !selectedSimUser
                        ? 'border-purple-600 bg-purple-50 text-purple-900 font-bold ring-2 ring-purple-500/20'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="font-bold text-xs">{r.name}</div>
                    <div className="text-[10px] text-slate-500">{r.level}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Registered User Quick Pick */}
            {allUsers && allUsers.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block font-bold text-slate-700 text-xs">
                  Or Test Specific Registered Account:
                </label>
                <select
                  value={selectedSimUser}
                  onChange={(e) => {
                    const uId = e.target.value;
                    setSelectedSimUser(uId);
                    if (uId) {
                      const found = allUsers.find(u => u.id === uId || u.email === uId);
                      if (found) setSimRole(found.role || 'volunteer');
                    }
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  <option value="">-- Choose registered account --</option>
                  {allUsers.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email}) - {u.role?.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Target Type Selector */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <label className="block font-bold text-slate-700 text-xs">
                2. Target Permission Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSimTargetType('feature');
                    setSimTargetId('ai_tools_access');
                  }}
                  className={`p-2.5 text-center rounded-xl border font-bold text-xs transition-all ${
                    simTargetType === 'feature'
                      ? 'border-purple-600 bg-purple-50 text-purple-900'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  Platform Feature Action
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSimTargetType('view');
                    setSimTargetId('system-settings');
                  }}
                  className={`p-2.5 text-center rounded-xl border font-bold text-xs transition-all ${
                    simTargetType === 'view'
                      ? 'border-purple-600 bg-purple-50 text-purple-900'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  Navigation Route View
                </button>
              </div>
            </div>

            {/* Target Item Dropdown */}
            <div className="space-y-2">
              <label className="block font-bold text-slate-700 text-xs">
                3. Select Target Resource to Test
              </label>
              {simTargetType === 'feature' ? (
                <select
                  value={simTargetId}
                  onChange={(e) => setSimTargetId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  {liveMatrix.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.feature} [{m.category}]
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={simTargetId}
                  onChange={(e) => setSimTargetId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  {ALL_VIEWS.map(v => (
                    <option key={v.id} value={v.id}>
                      {v.name} (`{v.id}`)
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Diagnostic Trace Output Panel */}
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-5 h-5 text-purple-600" />
                  <h3 className="text-sm font-bold text-slate-900">Diagnostic Decision Trace</h3>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold uppercase">
                  EVALUATED AT {new Date().toLocaleTimeString()}
                </span>
              </div>

              {/* Simulation Result Header Card */}
              <div className={`p-4 rounded-xl border text-xs space-y-2 ${
                simulationResult.allowed
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}>
                <div className="font-bold text-sm flex items-center space-x-2">
                  {simulationResult.allowed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  )}
                  <span>{simulationResult.summary}</span>
                </div>
                <p className="text-[11px] opacity-80">
                  Tested role <strong className="uppercase">{simRole}</strong> against resource <strong>"{simulationResult.targetName}"</strong>.
                </p>
              </div>

              {/* Step-By-Step Audit Trail */}
              <div className="space-y-2 pt-2">
                <span className="font-bold text-slate-800 text-xs block">RBAC Evaluation Steps:</span>
                {simulationResult.steps.map((st) => (
                  <div
                    key={st.step}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start space-x-3 text-xs"
                  >
                    <div className={`p-1.5 rounded-lg shrink-0 ${
                      st.status === 'passed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : st.status === 'failed'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {st.status === 'passed' ? (
                        <Check className="w-4 h-4" />
                      ) : st.status === 'failed' ? (
                        <X className="w-4 h-4" />
                      ) : (
                        <Info className="w-4 h-4" />
                      )}
                    </div>

                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-900 flex items-center space-x-2">
                        <span>Step {st.step}: {st.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 font-mono">{st.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 bg-purple-50 rounded-xl border border-purple-100 text-[11px] text-purple-900 flex items-center justify-between">
              <span>Need to modify permissions for {simRole}?</span>
              <button
                onClick={() => setAuditMode('matrix')}
                className="font-bold text-purple-700 underline hover:text-purple-900"
              >
                Go to Access Control Matrix →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AUDIT MODE 3: ROUTE VIEW PERMISSIONS */}
      {auditMode === 'views' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Eye className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Application Route Views Access Breakdown</h3>
            </div>
            <span className="text-xs text-slate-500 font-mono font-bold">
              {ALL_VIEWS.length} System Views Registered
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 font-bold uppercase text-[10px] text-slate-700">
                  <th className="p-3.5 pl-4">Route ID & View Title</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5 text-center">SuperAdmin</th>
                  <th className="p-3.5 text-center">Admin</th>
                  <th className="p-3.5 text-center">Candidate</th>
                  <th className="p-3.5 text-center">Volunteer</th>
                  <th className="p-3.5 text-center">Public</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {ALL_VIEWS.map(view => (
                  <tr key={view.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 pl-4">
                      <div className="font-bold text-slate-900">{view.name}</div>
                      <div className="text-[11px] font-mono text-purple-700">viewId: "{view.id}"</div>
                    </td>

                    <td className="p-3.5 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                        {view.category}
                      </span>
                    </td>

                    {ALL_ROLES.map(r => {
                      const permittedViews = ROLE_PERMISSIONS[r.key] || ROLE_PERMISSIONS.public;
                      const isAllowed = permittedViews.includes(view.id);
                      return (
                        <td key={r.key} className="p-3 text-center whitespace-nowrap">
                          {isAllowed ? (
                            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] inline-flex items-center space-x-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Permitted</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-400 font-bold text-[11px] inline-flex items-center space-x-1">
                              <XCircle className="w-3.5 h-3.5 text-slate-400" />
                              <span>Blocked</span>
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AUDIT MODE 4: SECURITY RISK SCANNER */}
      {auditMode === 'risks' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-amber-600" />
              <h3 className="text-sm font-bold text-slate-900">Security & Privilege Vulnerability Scanner</h3>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
              {riskAnalysis.length} Audit Findings
            </span>
          </div>

          <div className="space-y-3">
            {riskAnalysis.map((risk, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-xl border space-y-2 text-xs ${
                  risk.severity === 'CRITICAL'
                    ? 'bg-rose-50 border-rose-200 text-rose-950'
                    : risk.severity === 'HIGH'
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="font-bold text-sm flex items-center space-x-2">
                    {risk.severity === 'CRITICAL' ? (
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                    ) : risk.severity === 'HIGH' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                    <span>{risk.title}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                    risk.severity === 'CRITICAL'
                      ? 'bg-rose-600 text-white'
                      : risk.severity === 'HIGH'
                      ? 'bg-amber-600 text-white'
                      : 'bg-emerald-600 text-white'
                  }`}>
                    {risk.severity} SEVERITY
                  </span>
                </div>

                <p className="text-slate-700">{risk.description}</p>

                <div className="pt-2 border-t border-slate-200/60 font-semibold text-[11px] flex items-center space-x-1 text-slate-800">
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  <span>Recommendation: {risk.recommendation}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default PermissionsAudit;
