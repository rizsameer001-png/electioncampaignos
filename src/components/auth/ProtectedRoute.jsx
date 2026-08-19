import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  checkPermission,
  DEFAULT_ROLE_VIEWS,
  ROLE_PERMISSIONS
} from '../../config/permissions.js';
import {
  ShieldAlert,
  ArrowRight,
  Lock,
  ShieldCheck,
  UserCheck,
  Zap,
  RefreshCw
} from 'lucide-react';

/**
 * ProtectedRoute Component
 * Wraps routes or dashboard view sections to ensure strict role-based access control.
 * Evaluates user's role against allowed roles, required views, or feature keys.
 * Redirects or displays access-denied UI when unauthorized.
 */
export const ProtectedRoute = ({
  children,
  allowedRoles,
  requiredView,
  requiredFeature,
  fallbackView,
  activeView,
  setActiveView,
  autoRedirect = true
}) => {
  const { role, currentUser, switchRole } = useAuth();
  const [redirecting, setRedirecting] = useState(false);

  const viewToCheck = requiredView || activeView;

  const isAccessGranted = checkPermission({
    role,
    requiredView: viewToCheck,
    requiredFeature,
    allowedRoles
  });

  const targetFallback = fallbackView || DEFAULT_ROLE_VIEWS[role] || 'public-landing';

  // Handle automatic redirection if configured
  useEffect(() => {
    if (!isAccessGranted && autoRedirect && setActiveView) {
      setRedirecting(true);
      const timer = setTimeout(() => {
        setActiveView(targetFallback);
        setRedirecting(false);
      }, 2500); // Allow user to see the permission check notice briefly

      return () => clearTimeout(timer);
    }
  }, [isAccessGranted, autoRedirect, role, viewToCheck, targetFallback, setActiveView]);

  if (isAccessGranted) {
    return <>{children}</>;
  }

  return (
    <div className="max-w-3xl mx-auto my-8 p-6 sm:p-8 bg-white rounded-3xl border border-rose-200 shadow-xl shadow-rose-900/5 space-y-6">
      {/* Header Badge */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl border border-rose-100">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
              <span>Access Restricted</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 uppercase tracking-wider">
                Protected Route
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Role Permission Matrix Verification Failed
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center space-x-2 bg-slate-100 px-3 py-1.5 rounded-full text-xs font-mono font-bold text-slate-700">
          <Lock className="w-3.5 h-3.5 text-rose-500" />
          <span>Role: {role.toUpperCase()}</span>
        </div>
      </div>

      {/* Alert Content */}
      <div className="p-5 bg-rose-50/70 rounded-2xl border border-rose-100 space-y-3">
        <div className="flex items-start space-x-3">
          <Lock className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-rose-900">
            <p className="font-bold text-sm">
              You do not have permission to access "{viewToCheck || 'this section'}".
            </p>
            <p className="text-rose-700">
              Your active role <strong className="underline">{role}</strong> does not possess the required privilege level
              {requiredFeature ? ` for feature '${requiredFeature}'` : ''}.
              {allowedRoles && allowedRoles.length > 0 && (
                <span> Required roles: {allowedRoles.join(', ')}.</span>
              )}
            </p>
          </div>
        </div>

        {autoRedirect && redirecting && (
          <div className="flex items-center space-x-2 pt-2 text-xs font-bold text-rose-800 animate-pulse">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            <span>Redirecting to authorized section '{targetFallback}' in 2 seconds...</span>
          </div>
        )}
      </div>

      {/* Role Switcher & Action Controls */}
      <div className="space-y-3 pt-2">
        <span className="text-xs font-bold text-slate-700 block">Switch Role or Navigate to Allowed View:</span>

        <div className="flex flex-wrap gap-2">
          {setActiveView && (
            <button
              onClick={() => setActiveView(targetFallback)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-2"
            >
              <span>Go to Allowed Home ({targetFallback.toUpperCase()})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={() => switchRole('super_admin')}
            className="px-3 py-2 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-xl transition-all flex items-center space-x-1.5"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Switch to Super Admin</span>
          </button>

          <button
            onClick={() => switchRole('admin')}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all border border-slate-200"
          >
            <span>Switch to Campaign Admin</span>
          </button>

          <button
            onClick={() => switchRole('candidate')}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all border border-slate-200"
          >
            <span>Switch to Candidate</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProtectedRoute;
