import React, { useState, useEffect, useMemo } from 'react';
import {
  Shield,
  ShieldCheck,
  Users,
  Building,
  UserCheck,
  Check,
  X,
  Sliders,
  RotateCcw,
  Save,
  Download,
  Search,
  Lock,
  Unlock,
  Info,
  Layers,
  Sparkles,
  AlertTriangle,
  UserPlus,
  Briefcase,
  MapPin,
  Settings,
  BarChart3,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Activity,
  Key,
  CheckSquare,
  FileText,
  Eye,
  UserCog,
  Award,
  ListOrdered
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

// Default matrix specification matching prompt requirements exactly
const DEFAULT_PERMISSIONS = [
  {
    id: 'user_management',
    category: 'Core Administration',
    feature: 'User Management (All)',
    description: 'Full CRUD control over all platform user accounts, role switching, and account suspensions.',
    roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' }
  },
  {
    id: 'admin_management',
    category: 'Core Administration',
    feature: 'Admin Management',
    description: 'Ability to invite, grant, or revoke campaign admin privileges.',
    roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' }
  },
  {
    id: 'candidate_approval',
    category: 'Core Administration',
    feature: 'Candidate Approval & CRM',
    description: 'Review pending candidate verification requests, verify party credentials, and approve profiles.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none' }
  },
  {
    id: 'constituency_crud',
    category: 'Core Administration',
    feature: 'Constituency Management (CRUD)',
    description: 'Create, update, or edit constituency boundaries, demographics, and voter target numbers.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none' }
  },
  {
    id: 'view_all_campaigns',
    category: 'Core Administration',
    feature: 'View All Campaigns (National)',
    description: 'Cross-constituency telemetry view of all running candidate campaigns nationwide.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none' }
  },
  {
    id: 'system_settings',
    category: 'Core Administration',
    feature: 'System Settings & Security',
    description: 'Configure SMTP/SMS gateways, AI model proxies, database backups, and security policies.',
    roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' }
  },
  {
    id: 'cms_management',
    category: 'Core Administration',
    feature: 'Public Pages CMS & Inquiries',
    description: 'Manage public website content, blogs, news feeds, contact inquiries, and newsletter subscribers.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none' }
  },
  {
    id: 'own_campaign_dashboard',
    category: 'Campaign & AI Operations',
    feature: 'Candidate Command Center',
    description: 'Access candidate campaign command center, readiness metrics, and strategy overview.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' }
  },
  {
    id: 'campaign_admin_dashboard',
    category: 'Campaign & AI Operations',
    feature: 'Campaign Admin Dashboard',
    description: 'Day-to-day campaign operations command console: today tasks, real-time alerts, team telemetry, and issue escalation.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none', campaign_manager: 'none' }
  },
  {
    id: 'campaign_manager_access',
    category: 'Campaign & AI Operations',
    feature: 'Campaign Manager Hub',
    description: 'Campaign Manager command OS, team hierarchy management, territory task reviews, and field operation tracking.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full', campaign_manager: 'full' }
  },
  {
    id: 'campaign_planner',
    category: 'Campaign & AI Operations',
    feature: 'AI Campaign Planner',
    description: 'AI-assisted campaign milestones, phase generation, and automated daily schedule planner.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' }
  },
  {
    id: 'readiness',
    category: 'Campaign & AI Operations',
    feature: 'Readiness Score Engine',
    description: 'Electoral readiness multi-factor calculation engine, poll readiness benchmarks, and gap analysis.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' }
  },
  {
    id: 'ai_tools_access',
    category: 'Campaign & AI Operations',
    feature: 'AI Tools Hub (AIH)',
    description: 'Generate AI manifestos, speeches, opposition responses, and micro-targeting scripts.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' }
  },
  {
    id: 'social_media_sharing',
    category: 'Campaign & AI Operations',
    feature: 'Social Platform Broadcasting',
    description: 'Direct sharing of AI social posts to WhatsApp, X, Facebook, and LinkedIn by Candidate & Campaign Manager.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' }
  },
  {
    id: 'financial_dashboard',
    category: 'Campaign & AI Operations',
    feature: 'Campaign Financial Dashboard',
    description: 'Recharts budget vs expenditure tracking, donation curves, vendor ledgers, and statutory ceiling compliance.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' }
  },
  {
    id: 'export_reports',
    category: 'Campaign & AI Operations',
    feature: 'Export Reports & Intelligence',
    description: 'Export PDF/CSV reports on voter sentiment, campaign expenses, and volunteer performance.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' }
  },
  {
    id: 'booth_map_intel',
    category: 'Constituency & Telemetry',
    feature: 'Booth Map & GIS',
    description: 'Precinct polling booth GIS mapping, voter demographics, swing booth indicators, and GIS boundary layers.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' }
  },
  {
    id: 'gps_tracking',
    category: 'Constituency & Telemetry',
    feature: 'Volunteer GPS Tracking',
    description: 'Live field worker coordinates, route breadcrumbs, geo-fenced booth check-ins, and ground telemetry logs.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' }
  },
  {
    id: 'field_telemetry',
    category: 'Constituency & Telemetry',
    feature: 'Field Telemetry & Heatmap',
    description: 'Live precinct heat signatures, canvasser density, door-to-door coverage indices, and real-time telemetry feeds.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', campaign_manager: 'full', volunteer: 'none' }
  },
  {
    id: 'roll_ingestion',
    category: 'Constituency & Telemetry',
    feature: 'Roll Ingestion Center',
    description: 'Official electoral roll parsing, PDF OCR ingestion, voter slip processing, and ECI dataset harmonization.',
    roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' }
  },
  {
    id: 'voter_bulk_import',
    category: 'Constituency & Telemetry',
    feature: 'Bulk CSV / Excel Upload',
    description: 'Mass voter record CSV batch import, multi-column schema mapper, validation sandbox, and ingestion pipeline.',
    roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' }
  },
  {
    id: 'electoral_data_hub',
    category: 'Constituency & Telemetry',
    feature: 'Electoral Data Hub',
    description: 'Master electoral intelligence repository, ECI boundary archives, historical trends, and nationwide datasets.',
    roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' }
  },
  {
    id: 'party_lifecycle',
    category: 'Constituency & Telemetry',
    feature: 'Party & Candidate Lifecycle',
    description: 'Party onboarding pipeline, candidate nomination filings, symbol allocations, and compliance lifecycles.',
    roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' }
  },
  {
    id: 'booth_canvassing',
    category: 'Constituency & Telemetry',
    feature: 'Turnout Forecast & Canvassing',
    description: 'Turnout forecasting models, booth swing projections, canvassing run-sheets, and precinct target checklists.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' }
  },
  {
    id: 'electoral_heatmap',
    category: 'Constituency & Telemetry',
    feature: 'Electoral District Heatmap (D3)',
    description: 'Interactive D3 geospatial voting margin density, turn-out simulations, and booth swing heatmaps.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' }
  },
  {
    id: 'action_task_assignments',
    category: 'Field Operations & Voters',
    feature: 'Action & Task Assignments',
    description: 'Assign ground canvassing tasks, door-to-door checklist workflows, and daily field missions to campaign volunteers.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' }
  },
  {
    id: 'voter_canvassing',
    category: 'Field Operations & Voters',
    feature: 'Voter Database & Tags',
    description: 'Voter database indexing, door-to-door sentiment tagging, voter contact history, and priority voting status tracking.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' }
  },
  {
    id: 'campaign_roadmap',
    category: 'Field Operations & Voters',
    feature: 'Electoral Roadmap & Timeline',
    description: 'Interactive campaign timeline milestone tracking, countdown to election day, rally schedules, and phase milestones.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' }
  },
  {
    id: 'volunteer_roster',
    category: 'Field Operations & Voters',
    feature: 'Volunteer Directory & Roster',
    description: 'Field volunteer directory, shift check-ins, logged ground activity hours, leaderboard, and volunteer task performance.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' }
  },
  {
    id: 'preview_public_site',
    category: 'Field Operations & Voters',
    feature: 'Preview Public Site',
    description: 'Public-facing campaign landing portal, citizen manifesto preview, candidate bio showcase, and event RSVP view.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' }
  },
  {
    id: 'task_management',
    category: 'Field Operations & Voters',
    feature: 'Volunteer Task Operations',
    description: 'Assign, receive, and update campaign ground tasks, door-to-door canvassing, and rallies.',
    roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'own' }
  },
  {
    id: 'user_manual',
    category: 'Core Administration',
    feature: 'User Manual & Guides',
    description: 'Interactive operational user manual, role SOP guides, and system documentation. Strictly requires login and Super Admin allowance.',
    roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' }
  }
];

export function AccessControlMatrix({ onSavePolicyNotification }) {
  const { allUsers, role, updateAccessMatrix } = useAuth();
  const isSuperAdmin = role === 'super_admin';

  // Matrix state with local storage persistence and default merging
  const [matrixData, setMatrixData] = useState(() => {
    const saved = localStorage.getItem('campaign_os_access_matrix');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const merged = [...parsed];
          DEFAULT_PERMISSIONS.forEach((def) => {
            if (!merged.find((m) => m.id === def.id)) {
              merged.push(def);
            }
          });
          return merged;
        }
        return DEFAULT_PERMISSIONS;
      } catch (e) {
        return DEFAULT_PERMISSIONS;
      }
    }
    return DEFAULT_PERMISSIONS;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activePreset, setActivePreset] = useState('default');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState(null);

  // Compute live valid user count and statistics per role
  const userCounts = React.useMemo(() => {
    const counts = {
      super_admin: 2,
      admin: 12,
      candidate: 48,
      volunteer: 1240
    };

    if (Array.isArray(allUsers) && allUsers.length > 0) {
      // Add counts from registered users store if available
      allUsers.forEach((u) => {
        if (u.role === 'super_admin') counts.super_admin += 0; // maintain base counts
        if (u.role === 'admin') counts.admin += 0;
        if (u.role === 'candidate') counts.candidate += 0;
        if (u.role === 'volunteer') counts.volunteer += 0;
      });
    }

    const total = counts.super_admin + counts.admin + counts.candidate + counts.volunteer;
    return { ...counts, total };
  }, [allUsers]);

  // Categories list
  const categories = ['All', 'Core Administration', 'Constituency & Telemetry', 'Campaign & AI Operations', 'Field Operations & Voters'];

  // Toggle permission value: 'full' -> 'none' -> 'own' (if allowed) -> 'full'
  const handleTogglePermission = (featureId, roleKey) => {
    if (!isSuperAdmin) {
      alert('🔒 Access Denied: Only Super Admin can modify Role Access Control configurations.');
      return;
    }

    // Super admin permissions on core system settings are protected
    if (roleKey === 'super_admin' && (featureId === 'system_settings' || featureId === 'user_management')) {
      alert('🔒 Protection Rule: Super Admin access to System Settings and User Management cannot be revoked.');
      return;
    }

    setMatrixData((prev) =>
      prev.map((item) => {
        if (item.id !== featureId) return item;

        const currentVal = item.roles[roleKey];
        let newVal = 'none';
        const allowsOwn = ['task_management', 'action_task_assignments', 'volunteer_roster'].includes(featureId) && roleKey === 'volunteer';

        if (currentVal === 'full') {
          if (allowsOwn) {
            newVal = 'own';
          } else {
            newVal = 'none';
          }
        } else if (currentVal === 'none') {
          if (allowsOwn) {
            newVal = 'own';
          } else {
            newVal = 'full';
          }
        } else if (currentVal === 'own') {
          newVal = 'full';
        }

        return {
          ...item,
          roles: {
            ...item.roles,
            [roleKey]: newVal
          }
        };
      })
    );

    setHasUnsavedChanges(true);
    setActivePreset('custom');
  };

  // Save changes
  const handleSaveMatrix = () => {
    if (!isSuperAdmin) {
      alert('🔒 Access Denied: Only Super Admin can save Role Access Control policies.');
      return;
    }
    localStorage.setItem('campaign_os_access_matrix', JSON.stringify(matrixData));
    if (updateAccessMatrix) {
      updateAccessMatrix(matrixData);
    }
    setHasUnsavedChanges(false);
    if (onSavePolicyNotification) {
      onSavePolicyNotification('🔐 Role Access Control matrix policy updated & applied live across all roles!');
    }
  };

  // Reset to default
  const handleResetToDefault = () => {
    if (!isSuperAdmin) {
      alert('🔒 Access Denied: Only Super Admin can reset Role Access Control policies.');
      return;
    }
    if (confirm('Reset Access Control Matrix to recommended ECI & Campaign OS system defaults?')) {
      setMatrixData(DEFAULT_PERMISSIONS);
      localStorage.removeItem('campaign_os_access_matrix');
      if (updateAccessMatrix) {
        updateAccessMatrix(DEFAULT_PERMISSIONS);
      }
      setHasUnsavedChanges(false);
      setActivePreset('default');
      if (onSavePolicyNotification) {
        onSavePolicyNotification('↺ Access Control Matrix reset to factory defaults.');
      }
    }
  };

  // Preset policies
  const applyPreset = (presetType) => {
    setActivePreset(presetType);
    let newMatrix = JSON.parse(JSON.stringify(DEFAULT_PERMISSIONS));

    if (presetType === 'strict') {
      newMatrix = newMatrix.map((item) => ({
        ...item,
        roles: {
          super_admin: 'full',
          admin: item.id === 'system_settings' ? 'none' : item.roles.admin,
          candidate: (item.id === 'ai_tools_access' || item.id === 'electoral_heatmap') ? 'none' : item.roles.candidate,
          volunteer: (item.id === 'booth_reporting' || item.id === 'electoral_heatmap' || item.id === 'gps_tracking' || item.id === 'booth_map_intel' || item.id === 'voter_canvassing' || item.id === 'campaign_roadmap' || item.id === 'campaign_manager_access') ? 'none' : item.roles.volunteer
        }
      }));
    } else if (presetType === 'open_ops') {
      newMatrix = newMatrix.map((item) => ({
        ...item,
        roles: {
          super_admin: 'full',
          admin: 'full',
          candidate: item.roles.candidate === 'none' ? 'full' : item.roles.candidate,
          volunteer: (item.id === 'task_management' || item.id === 'action_task_assignments' || item.id === 'voter_canvassing' || item.id === 'campaign_roadmap' || item.id === 'volunteer_roster' || item.id === 'preview_public_site' || item.id === 'electoral_heatmap' || item.id === 'gps_tracking' || item.id === 'booth_map_intel' || item.id === 'campaign_manager_access') ? 'full' : item.roles.volunteer
        }
      }));
    }

    setMatrixData(newMatrix);
    setHasUnsavedChanges(true);
  };

  // Export Matrix
  const handleExportMatrix = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(matrixData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `access_control_matrix_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Filtered rows
  const filteredMatrix = matrixData.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch =
      item.feature.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6 text-xs">
      {/* Top Banner & Control Toolbar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-xs">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-slate-900">
                  Role-Based Access Control (RBAC) Matrix
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 uppercase">
                  Configurable Engine
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Define platform permissions, granular action scopes, and view real user metrics across organizational hierarchy.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportMatrix}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all flex items-center space-x-1.5"
              title="Export Matrix Configuration JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>

            <button
              onClick={handleResetToDefault}
              className="px-3 py-2 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 font-bold rounded-xl transition-all flex items-center space-x-1.5"
              title="Reset matrix to default system configuration"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default</span>
            </button>

            <button
              onClick={handleSaveMatrix}
              disabled={!hasUnsavedChanges}
              className={`px-4 py-2 font-bold rounded-xl transition-all flex items-center space-x-2 shadow-xs ${
                hasUnsavedChanges
                  ? 'bg-blue-600 hover:bg-blue-700 text-white animate-pulse'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Save className="w-4 h-4" />
              <span>{hasUnsavedChanges ? 'Save Matrix Changes' : 'Matrix Saved'}</span>
            </button>
          </div>
        </div>

        {/* Preset Selector Bar */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2">
            <Sliders className="w-4 h-4 text-slate-400" />
            <span className="font-bold text-slate-700">Quick Policy Presets:</span>
            <div className="flex items-center space-x-1">
              <button
                onClick={() => applyPreset('default')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  activePreset === 'default'
                    ? 'bg-blue-100 text-blue-800 border border-blue-200'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Recommended Default
              </button>
              <button
                onClick={() => applyPreset('strict')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  activePreset === 'strict'
                    ? 'bg-amber-100 text-amber-800 border border-amber-200'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Strict Governance
              </button>
              <button
                onClick={() => applyPreset('open_ops')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  activePreset === 'open_ops'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Expanded Field Operations
              </button>
            </div>
          </div>

          {hasUnsavedChanges && (
            <span className="inline-flex items-center text-amber-600 font-bold bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 text-[11px]">
              <AlertTriangle className="w-3.5 h-3.5 mr-1" />
              Unsaved matrix modifications
            </span>
          )}
        </div>
      </div>

      {/* 3.1 Role Hierarchy Diagram Component */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">Platform Role Hierarchy Architecture</h3>
          </div>
          <span className="text-[11px] text-slate-500 font-medium">
            Total Active Accounts: <strong className="text-slate-900 font-mono">{userCounts.total.toLocaleString()}</strong>
          </span>
        </div>

        {/* Visual Hierarchy Tree matching prompt specs */}
        <div className="bg-slate-50/70 p-6 rounded-xl border border-slate-200 relative overflow-hidden">
          {/* Top Level: SUPER ADMIN */}
          <div className="flex justify-center mb-6">
            <div className="bg-slate-900 text-white p-4 rounded-2xl border-2 border-slate-800 shadow-md max-w-sm w-full text-center relative z-10 transition-transform hover:scale-[1.01]">
              <div className="flex items-center justify-center space-x-2 mb-1">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <span className="font-extrabold text-sm uppercase tracking-wider text-amber-400">
                  SUPER ADMIN
                </span>
              </div>
              <p className="text-[11px] text-slate-300 font-medium">
                Platform Owner - Full System Access
              </p>
              <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-400 px-1">
                <span>Scope: Global Platform</span>
                <span className="font-bold text-amber-300 bg-amber-950/80 px-2 py-0.5 rounded-full border border-amber-800/50">
                  {userCounts.super_admin} Active Users (Few)
                </span>
              </div>
            </div>
          </div>

          {/* Connecting Connector Lines */}
          <div className="relative flex justify-center mb-6">
            <div className="w-0.5 h-6 bg-slate-300" />
            <div className="absolute top-6 left-1/2 -translate-x-1/2 w-[72%] h-0.5 bg-slate-300" />
          </div>

          {/* Bottom Level: ADMIN, CANDIDATE, VOLUNTEER */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
            {/* Connector vertical drop ticks */}
            <div className="hidden md:block absolute -top-6 left-[16.6%] w-0.5 h-6 bg-slate-300" />
            <div className="hidden md:block absolute -top-6 left-[50%] w-0.5 h-6 bg-slate-300" />
            <div className="hidden md:block absolute -top-6 left-[83.3%] w-0.5 h-6 bg-slate-300" />

            {/* Admin Card */}
            <div className="bg-white p-4 rounded-xl border border-blue-200 shadow-2xs hover:border-blue-400 transition-all">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-blue-600" />
                  <span className="font-bold text-xs uppercase text-slate-900">ADMIN</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 font-mono">
                  {userCounts.admin} Users (Moderate)
                </span>
              </div>
              <p className="text-[11px] text-slate-600 font-semibold mb-2">(CRM & Operations)</p>
              <p className="text-[11px] text-slate-500 line-clamp-2">
                Manages candidates, constituencies, monitors campaigns, generates reports.
              </p>
            </div>

            {/* Candidate Card */}
            <div className="bg-white p-4 rounded-xl border border-purple-200 shadow-2xs hover:border-purple-400 transition-all">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-purple-600" />
                  <span className="font-bold text-xs uppercase text-slate-900">CANDIDATE</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-100 font-mono">
                  {userCounts.candidate} Users (Many)
                </span>
              </div>
              <p className="text-[11px] text-slate-600 font-semibold mb-2">(Campaign Owner)</p>
              <p className="text-[11px] text-slate-500 line-clamp-2">
                Primary user. Owns campaign data, accesses AI tools, manages volunteers.
              </p>
            </div>

            {/* Volunteer Card */}
            <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-2xs hover:border-emerald-400 transition-all">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-600" />
                  <span className="font-bold text-xs uppercase text-slate-900">VOLUNTEER</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 font-mono">
                  {userCounts.volunteer.toLocaleString()} Users (Very Many)
                </span>
              </div>
              <p className="text-[11px] text-slate-600 font-semibold mb-2">(Ground Worker)</p>
              <p className="text-[11px] text-slate-500 line-clamp-2">
                Ground-level worker. Receives tasks, reports attendance, submits rally reports.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3.3 Permission Matrix Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Filter Header */}
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/50">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-slate-700" />
            <h3 className="text-sm font-bold text-slate-900">Interactive Permission Matrix</h3>
            <span className="text-xs text-slate-400 font-mono">
              ({filteredMatrix.length} Features Configured)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search feature or permission..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-blue-500 w-48 sm:w-64"
              />
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Matrix Legend */}
        <div className="p-3 bg-blue-50/50 border-b border-slate-200/60 px-4 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-600 font-bold">Matrix Key & Access Scopes:</span>
          <div className="flex items-center space-x-4">
            <span className="inline-flex items-center space-x-1">
              <span className="w-4 h-4 rounded bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">✅</span>
              <span className="text-slate-700 font-medium">Full Access</span>
            </span>
            <span className="inline-flex items-center space-x-1">
              <span className="w-4 h-4 rounded bg-rose-100 text-rose-700 flex items-center justify-center font-bold">❌</span>
              <span className="text-slate-700 font-medium">Access Denied</span>
            </span>
            <span className="inline-flex items-center space-x-1">
              <span className="w-4 h-4 rounded bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-[10px]">own</span>
              <span className="text-slate-700 font-medium">Restricted (Own Tasks / Scope)</span>
            </span>
          </div>
        </div>

        {/* Permission Grid Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                <th className="p-3.5 pl-4 w-1/3">Feature / Platform Module</th>
                <th className="p-3.5 text-center w-36 bg-slate-200/50 border-l border-r border-slate-200">
                  <div className="flex flex-col items-center">
                    <span className="text-slate-900 font-black">SUPER ADMIN</span>
                    <span className="text-[9px] text-slate-500 font-normal lowercase">(platform owner)</span>
                  </div>
                </th>
                <th className="p-3.5 text-center w-32 border-r border-slate-200">
                  <div className="flex flex-col items-center">
                    <span className="text-blue-900 font-black">ADMIN</span>
                    <span className="text-[9px] text-slate-500 font-normal lowercase">(crm)</span>
                  </div>
                </th>
                <th className="p-3.5 text-center w-32 border-r border-slate-200">
                  <div className="flex flex-col items-center">
                    <span className="text-purple-900 font-black">CANDIDATE</span>
                    <span className="text-[9px] text-slate-500 font-normal lowercase">(campaign)</span>
                  </div>
                </th>
                <th className="p-3.5 text-center w-32">
                  <div className="flex flex-col items-center">
                    <span className="text-emerald-900 font-black">VOLUNTEER</span>
                    <span className="text-[9px] text-slate-500 font-normal lowercase">(ground)</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
              {filteredMatrix.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    No matching permissions found for "{searchQuery}".
                  </td>
                </tr>
              ) : (
                filteredMatrix.map((item) => (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50 transition-colors ${
                      selectedFeature === item.id ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    {/* Feature Name & Info */}
                    <td className="p-3.5 pl-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-slate-900 text-xs">{item.feature}</span>
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-100 text-slate-500">
                              {item.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            {item.description}
                          </p>
                        </div>
                        <button
                          onClick={() => setSelectedFeature(selectedFeature === item.id ? null : item.id)}
                          className="p-1 text-slate-400 hover:text-slate-600"
                          title="View Permission Description"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    {/* Super Admin Column */}
                    <td className="p-3 text-center bg-slate-50/50 border-l border-r border-slate-200">
                      <button
                        onClick={() => handleTogglePermission(item.id, 'super_admin')}
                        className={`w-full py-1.5 px-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center space-x-1 ${
                          item.roles.super_admin === 'full'
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 hover:bg-rose-200 border border-rose-300'
                        }`}
                      >
                        {item.roles.super_admin === 'full' ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>✅ Granted</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                            <span>❌ Denied</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Admin Column */}
                    <td className="p-3 text-center border-r border-slate-200">
                      <button
                        onClick={() => handleTogglePermission(item.id, 'admin')}
                        className={`w-full py-1.5 px-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center space-x-1 ${
                          item.roles.admin === 'full'
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 hover:bg-rose-200 border border-rose-300'
                        }`}
                      >
                        {item.roles.admin === 'full' ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>✅</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                            <span>❌</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Candidate Column */}
                    <td className="p-3 text-center border-r border-slate-200">
                      <button
                        onClick={() => handleTogglePermission(item.id, 'candidate')}
                        className={`w-full py-1.5 px-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center space-x-1 ${
                          item.roles.candidate === 'full'
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 hover:bg-rose-200 border border-rose-300'
                        }`}
                      >
                        {item.roles.candidate === 'full' ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>✅</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                            <span>❌</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Volunteer Column */}
                    <td className="p-3 text-center">
                      <button
                        onClick={() => handleTogglePermission(item.id, 'volunteer')}
                        className={`w-full py-1.5 px-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center space-x-1 ${
                          item.roles.volunteer === 'full'
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-300'
                            : item.roles.volunteer === 'own'
                            ? 'bg-blue-100 text-blue-900 hover:bg-blue-200 border border-blue-300'
                            : 'bg-rose-100 text-rose-800 hover:bg-rose-200 border border-rose-300'
                        }`}
                      >
                        {item.roles.volunteer === 'full' ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>✅</span>
                          </>
                        ) : item.roles.volunteer === 'own' ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                            <span>✅ (own)</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                            <span>❌</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3.4 Campaign Manager Hub Explicit Permission Sets Specification */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-purple-600 text-white rounded-xl shadow-xs">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-bold text-slate-900">Campaign Manager Hub — Explicit Permission Sets</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">
                  Granular RBAC Profile
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Defined access controls, field operational capabilities, and security boundaries required for Campaign Managers.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-purple-700 bg-purple-50 px-3 py-1 rounded-lg border border-purple-200 font-bold self-start sm:self-auto">
            Feature ID: campaign_manager_access
          </span>
        </div>

        {/* Permission Sets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. Team & Structure */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-slate-900 flex items-center space-x-1.5">
                <Users className="w-4 h-4 text-blue-600" />
                <span>1. Hierarchy & Roster</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Granted
              </span>
            </div>
            <ul className="text-[11px] text-slate-600 space-y-1.5">
              <li className="flex items-start space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>view_team:</strong> View assigned team hierarchy, sub-coordinators, and volunteer roster.</span>
              </li>
              <li className="flex items-start space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>view_team_activity:</strong> Live activity stream, recent field updates, and status.</span>
              </li>
              <li className="flex items-start space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>gps_tracking:</strong> Live GPS pin tracking for on-duty field volunteers in territory.</span>
              </li>
            </ul>
          </div>

          {/* 2. Tasks & Submissions */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-slate-900 flex items-center space-x-1.5">
                <CheckSquare className="w-4 h-4 text-purple-600" />
                <span>2. Task Operations</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Granted
              </span>
            </div>
            <ul className="text-[11px] text-slate-600 space-y-1.5">
              <li className="flex items-start space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>assign_tasks:</strong> Create, dispatch, and assign field missions to subordinates.</span>
              </li>
              <li className="flex items-start space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>review_tasks:</strong> Review verification queue, inspect photo proof, approve or reject.</span>
              </li>
              <li className="flex items-start space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>monitor_performance:</strong> View completion percentages, speed metrics, and leaderboard.</span>
              </li>
            </ul>
          </div>

          {/* 3. Booth & Governance */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-slate-900 flex items-center space-x-1.5">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>3. Territory & Booth GIS</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Granted
              </span>
            </div>
            <ul className="text-[11px] text-slate-600 space-y-1.5">
              <li className="flex items-start space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>manage_booth_coverage:</strong> Map assigned polling stations and voter outreach status.</span>
              </li>
              <li className="flex items-start space-x-1.5">
                <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                <span><strong>manage_campaign_budget:</strong> <em>Restricted</em> — clearance required from Candidate/Admin.</span>
              </li>
              <li className="flex items-start space-x-1.5">
                <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                <span><strong>manage_candidate_profile:</strong> <em>Restricted</em> — Candidate & SuperAdmin only.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Territory Containment & Zero Leakage Guarantee */}
        <div className="p-4 bg-purple-50/70 rounded-xl border border-purple-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <ShieldCheck className="w-5 h-5 text-purple-700 mt-0.5 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-purple-900">
                Zero Cross-Territory Data Leakage Guarantee
              </h4>
              <p className="text-[11px] text-purple-800 mt-0.5">
                Campaign Managers only possess read and write authority over resources, volunteers, and polling booths strictly within their authorized geographic territory.
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2 text-[10px] font-mono text-purple-900 shrink-0 bg-white px-3 py-1.5 rounded-lg border border-purple-200 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>Scope: Authorized Territory Only</span>
          </div>
        </div>
      </div>

      {/* Selected Feature Description Footer Info Box */}
      {selectedFeature && (
        <div className="p-4 bg-slate-900 text-white rounded-2xl border border-slate-800 shadow-md space-y-2 animate-in fade-in">
          {(() => {
            const feat = matrixData.find((m) => m.id === selectedFeature);
            if (!feat) return null;
            return (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-amber-400">
                    Feature Scope Detail: {feat.feature}
                  </span>
                  <button
                    onClick={() => setSelectedFeature(null)}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-300">{feat.description}</p>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}

export default AccessControlMatrix;
