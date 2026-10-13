// src/components/volunteers/VolunteerHeader.jsx

import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  MapPin,
  CheckCircle2,
  Phone,
  MessageSquare,
  Shield,
  ChevronDown,
  LogOut,
  User,
  Sparkles,
  Navigation
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export const VolunteerHeader = ({
  profile = {},
  notifications = [],
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onOpenReportIssue,
  onNavigateTab
}) => {
  const safeProfile = profile || {};
  const safeNotifications = notifications || [];
  const { switchRole, logout, currentUser } = useAuth();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Authoritative field resolution
  const accountRole = (
    currentUser?.role ||
    (safeProfile.role === 'booth_incharge' ? 'volunteer' : safeProfile.role) ||
    'volunteer'
  ).toLowerCase();

  const designation = safeProfile.designation || 'Ground Volunteer';
  const constituency = safeProfile.constituency || safeProfile.constituencyName || null;
  const ward = safeProfile.ward || (safeProfile.wardNumber ? `Ward #${safeProfile.wardNumber}` : null);

  const formatBooth = (val) => {
    if (!val) return null;
    const str = String(val).trim();
    if (/^booth\s*#?/i.test(str)) {
      return str;
    }
    return `Booth #${str}`;
  };
  const boothDisplay = formatBooth(safeProfile.booth || safeProfile.boothNumber);

  const unreadCount = safeNotifications.filter((n) => !n.isRead).length;

  // Close popovers on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left Side: Welcome Identity */}
        <div className="flex items-center space-x-3.5">
          <div className="relative">
            <img
              src={safeProfile.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(safeProfile.name || 'Volunteer')}`}
              alt={safeProfile.name || 'Volunteer'}
              className="w-11 h-11 rounded-2xl object-cover ring-2 ring-blue-500/20 border border-slate-200 shadow-2xs"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" />
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                Welcome, {safeProfile.name || 'Volunteer'} 👋
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse mr-1" />
                Active
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5">
              <span className="font-bold text-blue-700">{accountRole}</span>
              {designation && (
                <>
                  <span>•</span>
                  <span className="font-semibold text-slate-700">{designation}</span>
                </>
              )}
              {constituency && (
                <>
                  <span>•</span>
                  <span className="font-semibold text-slate-700">{constituency}</span>
                </>
              )}
              {ward && (
                <>
                  <span>•</span>
                  <span className="font-semibold text-slate-700">{ward}</span>
                </>
              )}
              {boothDisplay && (
                <>
                  <span>•</span>
                  <span className="font-semibold text-blue-700">{boothDisplay}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Right Side: Quick Action, Location Status, Notifications, Profile Menu */}
        <div className="flex items-center space-x-2 sm:space-x-3 self-end md:self-auto">
          {/* Prominent Report Issue Header CTA */}
          <button
            onClick={onOpenReportIssue}
            className="px-3.5 py-2 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white font-extrabold text-xs rounded-xl shadow-xs hover:shadow-md transition-all flex items-center space-x-1.5"
          >
            <span className="text-sm leading-none">⚠️</span>
            <span>Report Issue</span>
          </button>

          {/* Location / Status Badge */}
          <div className="hidden lg:flex items-center space-x-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <MapPin className="w-3.5 h-3.5 text-slate-500" />
            <span className="font-semibold text-slate-700">{safeProfile.currentLocation || (ward && boothDisplay ? `${ward}, ${boothDisplay}` : (ward || constituency || 'Ground Territory'))}</span>
          </div>

          {/* Notifications Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors border border-slate-200"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white text-[10px] font-black rounded-full flex items-center justify-center animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {isNotifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 p-4 space-y-3 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center space-x-2">
                    <Bell className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-bold text-slate-900">Volunteer Notifications</span>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={onMarkAllNotificationsRead}
                      className="text-[11px] font-bold text-blue-600 hover:text-blue-800"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No notifications</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => onMarkNotificationRead(n.id)}
                        className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                          n.isRead
                            ? 'bg-slate-50 border-slate-100 text-slate-600'
                            : 'bg-blue-50/70 border-blue-200 text-slate-900 font-semibold'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold flex items-center space-x-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                            <span>{n.title}</span>
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal">{n.time}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-1 font-normal">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Menu Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center space-x-2 p-1.5 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors"
            >
              <img
                src={safeProfile.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(safeProfile.name || 'Volunteer')}`}
                alt={safeProfile.name || 'Volunteer'}
                className="w-7 h-7 rounded-lg object-cover"
              />
              <span className="text-xs font-bold text-slate-800 hidden sm:inline">{safeProfile.name || 'Volunteer'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 p-3 space-y-2 animate-in fade-in zoom-in-95 duration-150">
                <div className="p-2 border-b border-slate-100">
                  <strong className="text-xs font-bold text-slate-900 block">{safeProfile.name || 'Volunteer'}</strong>
                  <span className="text-[11px] text-slate-500">{safeProfile.phone || 'Not assigned'}</span>
                  <span className="text-[10px] font-semibold text-blue-600 block mt-0.5">
                    {designation}
                  </span>
                </div>

                <div className="space-y-1 text-xs">
                  <button
                    onClick={() => {
                      onNavigateTab?.('profile');
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full text-left p-2 hover:bg-slate-50 rounded-lg text-slate-700 flex items-center space-x-2 font-medium"
                  >
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>My Profile & Assignment</span>
                  </button>

                  <button
                    onClick={() => {
                      onNavigateTab?.('booth');
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full text-left p-2 hover:bg-slate-50 rounded-lg text-slate-700 flex items-center space-x-2 font-medium"
                  >
                    <MapPin className="w-3.5 h-3.5 text-slate-500" />
                    <span>My Booth ({boothDisplay || 'Not assigned'})</span>
                  </button>

                  <div className="border-t border-slate-100 pt-1">
                    <button
                      onClick={() => switchRole('public')}
                      className="w-full text-left p-2 hover:bg-slate-50 rounded-lg text-slate-600 flex items-center space-x-2 font-medium"
                    >
                      <LogOut className="w-3.5 h-3.5 text-slate-400" />
                      <span>Switch to Public View</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
