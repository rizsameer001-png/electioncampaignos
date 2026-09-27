import React, { useState } from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Building,
  Activity,
  Sparkles,
  FileText,
  Settings,
  UserPlus,
  Lock,
  ArrowRight,
  Globe,
  MessageSquare,
  Mail,
  UserCheck,
  Clock
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { AdminDashboard } from './AdminDashboard.jsx';
import { UserManagement } from './UserManagement.jsx';
import { ConstituencyControl } from './ConstituencyControl.jsx';
import { CampaignMonitoring } from './CampaignMonitoring.jsx';
import { AiUsageMonitoring } from './AiUsageMonitoring.jsx';
import { ReportsAnalytics } from './ReportsAnalytics.jsx';
import { SystemSettings } from './SystemSettings.jsx';
import { LeadManagement } from './LeadManagement.jsx';
import { AuditLogs } from './AuditLogs.jsx';
import { PublicPagesCMS } from './cms/PublicPagesCMS.jsx';
import { ContactMessagesManagement } from './ContactMessagesManagement.jsx';
import { SubscribersManagement } from './SubscribersManagement.jsx';
import { CandidateApprovalsQueue } from './CandidateApprovalsQueue.jsx';
import { GrievanceManagement } from './GrievanceManagement.jsx';
import { DatabaseMigrationHub } from './DatabaseMigrationHub.jsx';
import { GpsAccessControl } from './GpsAccessControl.jsx';
import { AlertTriangle, Database, Compass } from 'lucide-react';

export function AdminPanel({ setActiveView }) {
  const { role, switchRole, approveCandidate, allUsers } = useAuth();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'grievances', 'approvals', 'contact_messages', 'subscribers', 'users', 'campaigns', 'ai_usage', 'cms', 'reports', 'leads', 'audit_logs'

  const pendingApprovalsCount = allUsers?.filter(
    (u) => u.role === 'candidate' && u.status === 'pending_approval'
  )?.length || 0;

  // Role Restriction Enforcement (AD-D-005)
  const isAuthorized = role === 'admin' || role === 'super_admin';

  if (!isAuthorized) {
    return (
      <div className="bg-white p-8 rounded-3xl border border-rose-200 shadow-sm max-w-2xl mx-auto text-center space-y-4 my-8">
        <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Restricted Admin Access Required</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Requirement AD-D-005: The Admin Panel & CRM suite is restricted exclusively to System Admin and Super Admin accounts. Your current role is <strong className="uppercase text-slate-800">{role}</strong>.
        </p>

        <div className="pt-2 flex justify-center space-x-3 text-xs">
          <button
            onClick={() => switchRole('admin')}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-all flex items-center space-x-1.5"
          >
            <span>Switch Role to System Admin</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => switchRole('super_admin')}
            className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs transition-all flex items-center space-x-1.5"
          >
            <span>Switch Role to Super Admin</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'grievances', label: 'Citizen Grievances', icon: AlertTriangle },
    { id: 'approvals', label: 'Candidate Approvals', icon: UserCheck, badge: pendingApprovalsCount },
    { id: 'contact_messages', label: 'Contact Messages', icon: MessageSquare },
    { id: 'subscribers', label: 'Subscribers', icon: Mail },
    { id: 'cms', label: 'Public Pages & CMS', icon: Globe },
    { id: 'users', label: 'User & Candidate Mgmt', icon: Users },
    { id: 'campaigns', label: 'Campaign Telemetry', icon: Activity },
    { id: 'ai_usage', label: 'AI Usage & Billing', icon: Sparkles },
    { id: 'leads', label: 'Lead CRM', icon: UserPlus },
    { id: 'reports', label: 'Reports & Analytics', icon: FileText },
    { id: 'audit_logs', label: 'Audit Logs', icon: ShieldCheck },
    ...(role === 'super_admin' ? [
      { id: 'gps_access', label: 'GPS Access Control', icon: Compass, isSuperAdminBadge: true },
      { id: 'schema_migrations', label: 'Schema Migration & DB Export', icon: Database, isSuperAdminBadge: true }
    ] : [])
  ];

  const handleNavigate = (tabId) => {
    if (tabId === 'constituencies' || tabId === 'constituency-intel') {
      if (setActiveView) setActiveView('constituencies');
    } else if (tabId === 'settings' || tabId === 'system-settings') {
      if (setActiveView) setActiveView('system-settings');
    } else if (tabId === 'schema_migrations' || tabId === 'db-export') {
      setActiveTab('schema_migrations');
    } else {
      setActiveTab(tabId);
    }
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'overview':
        return <AdminDashboard onNavigate={handleNavigate} onApproveCandidate={approveCandidate} />;
      case 'schema_migrations':
        return <DatabaseMigrationHub />;
      case 'grievances':
        return <GrievanceManagement onOpenPublicPortal={() => { if (setActiveView) setActiveView('public-landing'); }} />;
      case 'approvals':
        return <CandidateApprovalsQueue onNavigateUserMgmt={() => setActiveTab('users')} />;
      case 'contact_messages':
        return <ContactMessagesManagement onOpenPublicContact={() => { if (setActiveView) setActiveView('public-landing'); }} />;
      case 'subscribers':
        return <SubscribersManagement onOpenPublicNewsletter={() => { if (setActiveView) setActiveView('public-landing'); }} />;
      case 'cms':
        return <PublicPagesCMS onOpenPublicTab={(tabKey) => { if (setActiveView) setActiveView('public-landing'); }} />;
      case 'users':
        return <UserManagement />;
      case 'campaigns':
        return <CampaignMonitoring />;
      case 'ai_usage':
        return <AiUsageMonitoring />;
      case 'reports':
        return <ReportsAnalytics />;
      case 'audit_logs':
        return <AuditLogs />;
      case 'gps_access':
        return <GpsAccessControl />;
      case 'leads':
        return <LeadManagement />;
      default:
        return <AdminDashboard onNavigate={handleNavigate} onApproveCandidate={approveCandidate} />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Admin Navigation Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-1 overflow-x-auto scrollbar-none text-xs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl font-bold flex items-center space-x-2 shrink-0 transition-all cursor-pointer ${
                isActive
                  ? tab.isSuperAdminBadge
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'bg-blue-600 text-white shadow-xs'
                  : tab.isSuperAdminBadge
                    ? 'text-purple-700 bg-purple-50/80 hover:bg-purple-100 border border-purple-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.isSuperAdminBadge && (
                <span className={`px-1.5 py-0.2 text-[9px] font-black rounded-md uppercase tracking-wider ${
                  isActive ? 'bg-purple-800 text-purple-200' : 'bg-purple-200 text-purple-900'
                }`}>
                  SUPER
                </span>
              )}
              {Boolean(tab.badge && tab.badge > 0) && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                  isActive ? 'bg-amber-400 text-amber-950' : 'bg-amber-100 text-amber-800'
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Render Current Active Sub-View */}
      {renderActiveTab()}
    </div>
  );
}
