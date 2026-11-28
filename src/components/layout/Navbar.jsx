import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSearch } from '../../context/SearchContext.jsx';
import { DynamicLogo } from '../common/DynamicLogo.jsx';
import { SyncStatusIndicator } from '../diagnostics/SyncStatusIndicator.jsx';
import {
  Bell,
  LogOut,
  Menu,
  X,
  UserCheck,
  CheckCircle2,
  Clock,
  ChevronRight,
  ShieldCheck,
  Trash2,
  Search,
  Sparkles,
  Command,
  BookOpen
} from 'lucide-react';

export const Navbar = ({
  onOpenAuthModal: propOnOpenAuthModal,
  onOpenManual,
  activeView,
  setActiveView,
  toggleMobileMenu,
  isMobileMenuOpen
}) => {
  const {
    currentUser,
    role,
    logout,
    platformBranding,
    openAuthModal: contextOpenAuthModal,
    systemNotifications = [],
    markNotificationRead,
    clearAllNotifications,
    allUsers,
    hasPermission
  } = useAuth();
  const { openSearch } = useSearch();
  const openAuthModal = propOnOpenAuthModal || contextOpenAuthModal;
  const [showNotifications, setShowNotifications] = useState(false);

  const isUserManualAllowed = Boolean(
    currentUser &&
    role !== 'public' &&
    (role === 'super_admin' || (hasPermission && hasPermission('user_manual')))
  );

  const isAdminRole = role === 'super_admin' || role === 'admin';
  const filteredSystemNotifications = isAdminRole
    ? systemNotifications
    : systemNotifications.filter((n) => n.type !== 'candidate_signup' && n.type !== 'candidate_approved' && n.type !== 'candidate_onboarding');
  const pendingApprovalsCount = isAdminRole
    ? (allUsers?.filter((u) => u.role === 'candidate' && u.status === 'pending_approval')?.length || 0)
    : 0;
  const unreadCount = (filteredSystemNotifications?.filter((n) => n.unread)?.length || 0) + (isAdminRole ? pendingApprovalsCount : 0);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between min-h-[4.5rem] py-2 sm:py-2.5 gap-2 sm:gap-4">
          {/* Brand & Dynamic Logo (Left Side) */}
          <div className="flex items-center space-x-3 shrink-0">
            <button
              onClick={toggleMobileMenu}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              aria-label="Toggle Navigation"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <div
              onClick={() => setActiveView(role === 'public' ? 'public-landing' : 'dashboard')}
              className="cursor-pointer group hover:opacity-95 transition-opacity"
            >
              <DynamicLogo
                logoIcon={platformBranding?.logoIcon}
                logoUrl={platformBranding?.logoUrl}
                navbarLogoUrl={platformBranding?.navbarLogoUrl}
                brandName={platformBranding?.brandName}
                tagline={platformBranding?.tagline}
                showBrandName={platformBranding?.showNavBrandName !== false}
                showTagline={platformBranding?.showNavTagline !== false}
                size="nav"
              />
            </div>
          </div>

          {/* Center: Global Command & Search Trigger Bar */}
          <div className="flex-1 max-w-md mx-2 hidden sm:block">
            <button
              onClick={() => openSearch()}
              className="w-full flex items-center justify-between px-3.5 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-blue-300 rounded-xl text-xs text-slate-500 hover:text-slate-900 transition-all shadow-2xs group cursor-pointer"
            >
              <div className="flex items-center space-x-2 truncate">
                <Search className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
                <span className="font-semibold truncate">Search modules, managers, data...</span>
              </div>
              <div className="flex items-center space-x-1 pl-2 shrink-0">
                <span className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-[10px] text-slate-500 font-bold shadow-2xs">
                  ⌘K
                </span>
              </div>
            </button>
          </div>

          {/* Right Action Menu */}
          <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0">
            {/* User Manual Trigger Button - strictly requires login and Super Admin allowance */}
            {isUserManualAllowed && (
              <button
                onClick={() => {
                  if (onOpenManual) {
                    onOpenManual();
                  } else {
                    setActiveView('user-manual');
                  }
                }}
                className="flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-extrabold transition-colors cursor-pointer shadow-2xs"
                title="Interactive User Manual & Role Guides"
              >
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span className="hidden sm:inline">User Manual</span>
                <span className="px-1.5 py-0.2 bg-blue-600 text-white rounded text-[9px] font-black uppercase tracking-wider">
                  Guide
                </span>
              </button>
            )}

            {/* Global Sync Status Indicator */}
            <SyncStatusIndicator />

            {/* Mobile Search Button */}
            <button
              onClick={() => openSearch()}
              className="sm:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              title="Global Search (⌘K)"
            >
              <Search className="w-5 h-5" />
            </button>
            {/* Notification Bell for logged in users */}
            {currentUser && (
              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors relative cursor-pointer"
                  title="Notifications & Candidate Approvals"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-amber-500 text-white text-[10px] font-black rounded-full flex items-center justify-center animate-pulse">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 p-4 space-y-3 animate-in fade-in zoom-in-95 duration-150">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div className="flex items-center space-x-2">
                        <Bell className="w-4 h-4 text-blue-600" />
                        <span className="font-bold text-xs text-slate-900">System Notifications</span>
                        {unreadCount > 0 && (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-black rounded-full">
                            {unreadCount} New
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={clearAllNotifications}
                          className="text-[10px] text-slate-400 hover:text-slate-600 font-bold flex items-center space-x-1"
                        >
                          <span>Mark all read</span>
                        </button>
                        <button
                          onClick={() => setShowNotifications(false)}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Pending Candidate Approval Notice for Admins */}
                    {(role === 'super_admin' || role === 'admin') && pendingApprovalsCount > 0 && (
                      <div
                        onClick={() => {
                          setShowNotifications(false);
                          if (setActiveView) setActiveView('admin-panel');
                        }}
                        className="p-3 bg-amber-50 border border-amber-300 rounded-xl cursor-pointer hover:bg-amber-100 transition-colors flex items-start space-x-2.5"
                      >
                        <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div className="space-y-0.5 flex-1">
                          <p className="text-xs font-black text-amber-900">
                            {pendingApprovalsCount} Candidate Registration{pendingApprovalsCount > 1 ? 's' : ''} Pending
                          </p>
                          <p className="text-[11px] text-amber-800">
                            Awaiting SuperAdmin review & approval. Click to open Approvals Queue.
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-amber-600 shrink-0 mt-1" />
                      </div>
                    )}

                    {/* Notifications List */}
                    <div className="max-h-60 overflow-y-auto space-y-2 divide-y divide-slate-50">
                      {filteredSystemNotifications.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-4">No recent notifications</p>
                      ) : (
                        filteredSystemNotifications.map((notif) => (
                          <div
                            key={notif.id}
                            onClick={() => {
                              markNotificationRead(notif.id);
                              if (notif.actionRoute === 'approvals' && setActiveView) {
                                setShowNotifications(false);
                                setActiveView('admin-panel');
                              }
                            }}
                            className={`p-2.5 rounded-xl transition-colors cursor-pointer text-xs space-y-1 ${
                              notif.unread ? 'bg-blue-50/50 hover:bg-blue-50' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900 flex items-center space-x-1.5">
                                {notif.type === 'candidate_signup' ? (
                                  <UserCheck className="w-3.5 h-3.5 text-amber-600" />
                                ) : notif.type === 'candidate_approved' ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                                )}
                                <span>{notif.title}</span>
                              </span>
                              <span className="text-[10px] text-slate-400">{notif.time || 'Just now'}</span>
                            </div>
                            <p className="text-[11px] text-slate-600 leading-snug">{notif.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!currentUser ? (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => openAuthModal && openAuthModal('candidate-signin')}
                  className="px-3 py-1.5 text-xs font-black text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors flex items-center space-x-1 cursor-pointer"
                  style={{ fontWeight: 800 }}
                >
                  <span>SignIn / SignUp</span>
                </button>
                <button
                  onClick={() => openAuthModal && openAuthModal('system')}
                  className="hidden md:inline-flex px-2.5 py-1.5 text-[11px] font-black text-slate-900 hover:text-purple-700 border border-slate-300 hover:border-purple-300 rounded-lg transition-colors cursor-pointer"
                  style={{ fontWeight: 800 }}
                >
                  System Login
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
                <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden border border-slate-300">
                  {currentUser.profilePhotoUrl ? (
                    <img src={currentUser.profilePhotoUrl} alt={currentUser.name || 'User'} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-xs">
                      {(currentUser.name || currentUser.email || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="hidden lg:block text-left">
                  <p className="text-xs font-semibold text-slate-900 truncate max-w-[120px]">
                    {currentUser.name || currentUser.email || 'User'}
                  </p>
                  <p
                    className="text-[10px] text-slate-500 truncate max-w-[120px]"
                    title={currentUser.constituencyName ? `${currentUser.role} • ${currentUser.constituencyName}` : (currentUser.role || 'user')}
                  >
                    {currentUser.role || 'user'}
                  </p>
                </div>
                <button
                  onClick={logout}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
