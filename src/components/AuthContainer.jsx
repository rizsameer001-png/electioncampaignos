import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Navbar } from './layout/Navbar.jsx';
import { Sidebar } from './layout/Sidebar.jsx';
import { AuthModal } from './auth/AuthModal.jsx';
import { ResetPasswordModal } from './auth/ResetPasswordModal.jsx';
import { ProtectedRoute } from './auth/ProtectedRoute.jsx';
import { UserManualModal } from './manual/UserManualModal.jsx';
import {
  DEFAULT_ROLE_VIEWS,
  ROLE_PERMISSIONS,
  checkPermission
} from '../config/permissions.js';
import {
  ShieldAlert,
  UserCheck,
  CheckCircle,
  AlertCircle,
  Sparkles,
  RefreshCw,
  LogOut,
  ChevronRight,
  Shield,
  Key,
  BookOpen
} from 'lucide-react';

export const AuthContainer = ({ children, activeView, setActiveView }) => {
  const {
    currentUser,
    role,
    token,
    logout,
    switchRole,
    isAuthModalOpen,
    authInitialTab,
    openAuthModal,
    closeAuthModal,
    hasPermission
  } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [redirectNotice, setRedirectNotice] = useState(null);
  const [sessionTime, setSessionTime] = useState(new Date().toLocaleTimeString());

  // Password reset via secure email link
  const [resetTokenFromUrl, setResetTokenFromUrl] = useState('');
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false);

  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.split('?')[1] || '');
      const token = urlParams.get('token') || hashParams.get('token') || '';
      const isResetPath = window.location.pathname.includes('/reset-password');
      if (token) {
        setResetTokenFromUrl(token);
        setIsResetPasswordModalOpen(true);
      } else if (isResetPath) {
        // Direct navigation to reset path without token
        setResetTokenFromUrl('');
        setIsResetPasswordModalOpen(true);
      }
    } catch (e) {
      console.warn('URL reset token detection error:', e);
    }
  }, []);

  const handleCloseResetModal = () => {
    setIsResetPasswordModalOpen(false);
    setResetTokenFromUrl('');
    try {
      const cleanPath = window.location.pathname.includes('/reset-password') ? '/' : window.location.pathname;
      window.history.replaceState({}, document.title, cleanPath);
    } catch (e) {}
  };

  const handleResetPasswordSuccess = (targetRole) => {
    handleCloseResetModal();
    openAuthModal(targetRole === 'candidate' ? 'candidate-signin' : 'system');
  };

  // Update clock ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setSessionTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const VIEW_PERMISSION_MAP = {
    'campaign-manager': 'campaign_manager_access',
    'campaign_manager': 'campaign_manager_access',
    'campaign-manager-hub': 'campaign_manager_access',
    'campaign-manager-os': 'campaign_manager_access',
    dashboard: (r) => (r === 'volunteer' ? 'task_management' : 'own_campaign_dashboard'),
    'volunteer-dashboard': 'task_management',
    'volunteer_dashboard': 'task_management',
    'volunteer-tasks': 'action_task_assignments',
    tasks: 'action_task_assignments',
    'volunteer-surveys': 'action_task_assignments',
    surveys: 'action_task_assignments',
    'volunteer-events': 'action_task_assignments',
    events: 'action_task_assignments',
    'volunteer-booth': 'booth_map_intel',
    'my-booth': 'booth_map_intel',
    'volunteer-activity': 'action_task_assignments',
    'field-activity': 'action_task_assignments',
    'volunteer-reports': 'action_task_assignments',
    reports: 'action_task_assignments',
    'volunteer-profile': 'action_task_assignments',
    profile: 'action_task_assignments',
    voters: 'voter_canvassing',
    'campaign-roadmap': 'campaign_roadmap',
    roadmap: 'campaign_roadmap',
    volunteers: 'volunteer_roster',
    'public-landing': 'preview_public_site',
    'constituency-intel': 'booth_map_intel',
    'booth-map-intel': 'booth_map_intel',
    constituency: 'booth_map_intel',
    constituencies: 'booth_map_intel',
    booths: 'booth_map_intel',
    'electoral-heatmap': 'electoral_heatmap',
    'gps-tracking': 'gps_tracking',
    'field-telemetry': 'field_telemetry',
    'ai-hub': 'ai_tools_access',
    'financial-dashboard': 'financial_dashboard',
    fundraising: 'financial_dashboard',
    'campaign-planner': 'own_campaign_dashboard',
    readiness: 'own_campaign_dashboard',
    crm: 'candidate_approval',
    'user-management': 'user_management',
    'system-settings': 'system_settings',
    settings: 'system_settings',
    'public-services': 'preview_public_site',
    'user-manual': 'user_manual',
    manual: 'user_manual',
    guide: 'user_manual',
    documentation: 'user_manual'
  };

  // User manual should not be visible without login, and only if Super Admin allowed it in Access Matrix
  const isUserManualAllowed = Boolean(
    currentUser &&
    role !== 'public' &&
    (role === 'super_admin' || hasPermission('user_manual'))
  );

  // Close manual modal automatically if user logs out or loses permission
  useEffect(() => {
    if (!isUserManualAllowed && isManualModalOpen) {
      setIsManualModalOpen(false);
    }
  }, [isUserManualAllowed, isManualModalOpen]);

  // Check if a view is allowed based on static role views and dynamic access matrix
  const isViewPermitted = (viewId) => {
    if (role === 'super_admin') return true;
    if (viewId === 'dashboard') return true;
    if (viewId === 'user-manual' || viewId === 'manual' || viewId === 'guide' || viewId === 'documentation') {
      return isUserManualAllowed;
    }
    if (viewId === 'public-landing' && role === 'public') return true;

    const allowed = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.public;
    if (!allowed.includes(viewId)) return false;

    // Specific mapped permission
    const permResolver = VIEW_PERMISSION_MAP[viewId];
    if (permResolver) {
      const requiredPerm = typeof permResolver === 'function' ? permResolver(role) : permResolver;
      if (requiredPerm) {
        return hasPermission(requiredPerm);
      }
    }

    const permKey = viewId.replace(/-/g, '_');
    if (!hasPermission(permKey) && !hasPermission(viewId)) {
      return false;
    }
    return true;
  };

  // Ensure logged-in user lands on their role dashboard on initial load if activeView is public-landing or unset
  useEffect(() => {
    if (currentUser && currentUser.role && currentUser.role !== 'public') {
      const storedView = sessionStorage.getItem('campaign_os_active_view');
      if (!storedView || storedView === 'public-landing') {
        const target = DEFAULT_ROLE_VIEWS[currentUser.role] || 'dashboard';
        setActiveView(target);
      }
    }
  }, [currentUser]);

  // Handle automatic redirection when activeView is not permitted for the user's role
  useEffect(() => {
    if (role === 'super_admin') return;
    if (!isViewPermitted(activeView)) {
      const targetView = DEFAULT_ROLE_VIEWS[role] || 'public-landing';
      setActiveView(targetView);
      setRedirectNotice({
        message: `Access denied to "${activeView}". Required permissions not met for role "${role}". Redirected to ${targetView.replace('_', ' ').toUpperCase()}.`,
        type: 'error'
      });
      const timeout = setTimeout(() => setRedirectNotice(null), 4000);
      return () => clearTimeout(timeout);
    }
  }, [role, activeView, hasPermission]);

  // Safe view switcher checking permissions
  const navigateToView = (viewId) => {
    if (!isViewPermitted(viewId)) {
      setRedirectNotice({
        message: `Access denied to "${viewId}". Required permissions not met for role "${role}".`,
        type: 'error'
      });
      const timeout = setTimeout(() => setRedirectNotice(null), 4000);
      return;
    }
    setActiveView(viewId);
  };

  const handleLoginSuccess = (loggedInRole, userObj) => {
    closeAuthModal();
    const targetRole = loggedInRole || userObj?.role || role;
    const target = DEFAULT_ROLE_VIEWS[targetRole] || 'dashboard';
    setActiveView(target);
    const userName = userObj?.name || currentUser?.name || 'User';
    const roleLabels = {
      super_admin: 'SuperAdmin HQ',
      admin: 'Campaign Admin',
      candidate: 'Candidate Command',
      volunteer: 'Ground Volunteer',
      public: 'Public'
    };
    const readableRole = roleLabels[targetRole] || targetRole;
    setRedirectNotice({
      message: `Login successful! Welcome back, ${userName} (${readableRole}). Navigated to Live Command Center.`,
      type: 'success'
    });
    setTimeout(() => setRedirectNotice(null), 5000);
  };

  const handleLogout = () => {
    logout();
    setActiveView('public-landing');
    setRedirectNotice({
      message: 'Session ended successfully. Signed out of portal and cleared session.',
      type: 'info'
    });
    setTimeout(() => setRedirectNotice(null), 4000);
  };

  const getRoleBadgeStyle = () => {
    switch (role) {
      case 'super_admin':
        return {
          bg: 'bg-purple-100 text-purple-800 border-purple-300',
          label: 'Super Admin HQ',
          icon: Shield
        };
      case 'admin':
        return {
          bg: 'bg-blue-100 text-blue-800 border-blue-300',
          label: 'Campaign Admin',
          icon: UserCheck
        };
      case 'candidate':
        return {
          bg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          label: 'Candidate / Nominee',
          icon: Sparkles
        };
      case 'volunteer':
        return {
          bg: 'bg-amber-100 text-amber-800 border-amber-300',
          label: 'Ground Volunteer',
          icon: Key
        };
      case 'public':
      default:
        return {
          bg: 'bg-slate-100 text-slate-700 border-slate-300',
          label: 'Public Visitor',
          icon: ShieldAlert
        };
    }
  };

  const badgeStyle = getRoleBadgeStyle();
  const BadgeIcon = badgeStyle.icon;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-900 antialiased">
      {/* Top Session & Role Bar */}
      <div className="bg-slate-900 text-slate-200 text-xs py-1.5 px-4 flex flex-wrap items-center justify-between border-b border-slate-800 z-50">
        <div className="flex items-center space-x-3">
          <span className="flex items-center space-x-1.5 text-slate-400 font-mono text-[11px]">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Session Active: {sessionTime}</span>
          </span>
          <span className="text-slate-600">|</span>
          <div className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${badgeStyle.bg}`}>
            <BadgeIcon className="w-3 h-3" />
            <span>{badgeStyle.label}</span>
          </div>
          {currentUser && (
            <span className="hidden sm:inline-block text-slate-300 font-medium">
              Signed in as: <strong className="text-white">{currentUser.name}</strong> ({currentUser.email})
            </span>
          )}
        </div>

        {/* Demo Quick Role Switcher */}
        <div className="flex items-center space-x-2 mt-1 sm:mt-0">
          <span className="text-[10px] text-slate-400 font-semibold hidden md:inline">Quick Role Switcher:</span>
          <select
            value={role}
            onChange={(e) => {
              const newRole = e.target.value;
              switchRole(newRole);
              if (newRole === 'public') {
                setActiveView('public-landing');
              } else {
                setActiveView(DEFAULT_ROLE_VIEWS[newRole] || 'dashboard');
              }
            }}
            className="bg-slate-800 text-slate-200 border border-slate-700 rounded-md px-2 py-0.5 text-[11px] font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="public">🌐 Public Visitor</option>
            <option value="candidate">🎯 Candidate</option>
            <option value="admin">💼 Campaign Admin</option>
            <option value="volunteer">🚩 Volunteer Worker</option>
            <option value="super_admin">👑 Super Admin</option>
          </select>

          {!currentUser ? (
            <button
              onClick={() => openAuthModal('candidate-signin')}
              className="px-2.5 py-0.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-md text-[11px] transition-colors"
            >
              Sign In
            </button>
          ) : (
            <button
              onClick={handleLogout}
              className="p-1 text-slate-400 hover:text-red-400 rounded-md transition-colors"
              title="Logout Session"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Redirect Notification Banner */}
      {redirectNotice && (
        <div
          className={`px-4 py-2 text-xs font-semibold flex items-center justify-between border-b ${
            redirectNotice.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : redirectNotice.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-blue-50 text-blue-800 border-blue-200'
          }`}
        >
          <div className="flex items-center space-x-2 max-w-7xl mx-auto w-full">
            {redirectNotice.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{redirectNotice.message}</span>
          </div>
          <button
            onClick={() => setRedirectNotice(null)}
            className="text-slate-400 hover:text-slate-700 text-sm font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* Main Container Layout */}
      {activeView === 'public-landing' ? (
        <div className="flex-1 flex flex-col">
          {React.Children.map(children, child =>
            React.isValidElement(child) && typeof child.type !== 'string'
              ? React.cloneElement(child, { openAuthModal })
              : child
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col">
          <Navbar
            onOpenAuthModal={(tab) => openAuthModal(tab || 'candidate-signin')}
            onOpenManual={() => setIsManualModalOpen(true)}
            activeView={activeView}
            setActiveView={navigateToView}
            toggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            isMobileMenuOpen={isMobileMenuOpen}
          />

          <div className="flex-1 flex max-w-7xl w-full mx-auto">
            <Sidebar
              activeView={activeView}
              setActiveView={navigateToView}
              isMobileMenuOpen={isMobileMenuOpen}
              closeMobileMenu={() => setIsMobileMenuOpen(false)}
            />

            <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
              <ProtectedRoute activeView={activeView} setActiveView={setActiveView}>
                {React.Children.map(children, child =>
                  React.isValidElement(child) && typeof child.type !== 'string'
                    ? React.cloneElement(child, { openAuthModal })
                    : child
                )}
              </ProtectedRoute>
            </main>
          </div>
        </div>
      )}

      {/* Floating Persistent User Manual Help Launcher - strictly requires login and Super Admin allowance */}
      {isUserManualAllowed && (
        <button
          onClick={() => setIsManualModalOpen(true)}
          className="fixed bottom-6 right-6 z-40 px-3.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-2xl shadow-xl flex items-center space-x-2 transition-all hover:scale-105 cursor-pointer border border-blue-400/40"
          title="Open Interactive User Manual & Guide"
        >
          <BookOpen className="w-4 h-4 text-blue-200" />
          <span className="hidden sm:inline">User Manual</span>
        </button>
      )}

      {/* Interactive User Manual Modal */}
      {isUserManualAllowed && (
        <UserManualModal
          isOpen={isManualModalOpen}
          onClose={() => setIsManualModalOpen(false)}
          currentView={activeView}
          onNavigateToModule={navigateToView}
        />
      )}

      {/* Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        initialTab={authInitialTab}
        onClose={closeAuthModal}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* Password Reset Modal - accessible exclusively via valid 15-minute token link sent to user email */}
      <ResetPasswordModal
        isOpen={isResetPasswordModalOpen}
        token={resetTokenFromUrl}
        onClose={handleCloseResetModal}
        onSuccessLoginRedirect={handleResetPasswordSuccess}
      />
    </div>
  );
};

export default AuthContainer;
