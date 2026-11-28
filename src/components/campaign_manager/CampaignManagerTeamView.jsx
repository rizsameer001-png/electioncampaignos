import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Filter,
  CheckCircle,
  Clock,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  Phone,
  Mail,
  MapPin,
  Building,
  UserCheck,
  Briefcase,
  TrendingUp,
  Activity,
  Navigation,
  ShieldCheck,
  X,
  Plus,
  Send,
  DoorOpen,
  ClipboardList,
  RotateCcw,
  PauseCircle,
  Calendar
} from 'lucide-react';

export const CampaignManagerTeamView = ({
  team = [],
  activeAssignment,
  onAssignTaskToMember
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [scopeFilter, setScopeFilter] = useState('ALL');
  const [selectedMember, setSelectedMember] = useState(null);
  const [activeDrawerTab, setActiveDrawerTab] = useState('profile'); // 'profile', 'work', 'performance'
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Safe counter normalization helper (Requirements 1-7)
  const getSafeCounters = (m) => {
    if (!m) return { assigned: 0, completed: 0, pending: 0, rejected: 0, rate: 0 };
    const assigned = Math.max(0, Number(m.assignedTasksCount ?? 0));
    const completed = Math.min(assigned, Math.max(0, Number(m.completedTasksCount ?? 0)));
    const pending = Math.max(0, Number(m.pendingTasksCount ?? Math.max(0, assigned - completed)));
    const rejected = Math.max(0, Number(m.rejectedTasksCount ?? 0));
    const rate = assigned > 0 ? Math.min(100, Math.max(0, Math.round((completed / assigned) * 100))) : 0;
    return { assigned, completed, pending, rejected, rate };
  };

  const selectedSafeCounters = getSafeCounters(selectedMember);

  // Filter team members based on search, independent role, and field scope
  const totalEnrolled = team.length;
  const activeMembersCount = useMemo(() => {
    return team.filter((m) => (m.status || '').toLowerCase() === 'active' || m.isActive === true).length;
  }, [team]);

  // Extract available field scopes dynamically from roster assignment data
  const availableScopes = useMemo(() => {
    const scopesSet = new Set();
    team.forEach((m) => {
      if (m.ward) scopesSet.add(m.ward);
      if (m.assigned_scope) scopesSet.add(m.assigned_scope);
      if (m.booth) scopesSet.add(m.booth);
    });
    return Array.from(scopesSet).filter(Boolean).sort();
  }, [team]);

  // Normalize case, whitespace, underscores, hyphens, and slashes for exact cadre matching
  const normalizeCadre = (str) => {
    if (!str) return '';
    return String(str).toLowerCase().trim().replace(/[-_\s/]+/g, ' ');
  };

  const filteredTeam = useMemo(() => {
    return team.filter((member) => {
      const q = (searchQuery || '').trim().toLowerCase();
      const matchesSearch = !q ||
        (member.name && member.name.toLowerCase().includes(q)) ||
        (member.designation && member.designation.toLowerCase().includes(q)) ||
        (member.booth && String(member.booth).toLowerCase().includes(q)) ||
        (member.ward && String(member.ward).toLowerCase().includes(q)) ||
        (member.phone && String(member.phone).includes(q));

      const rf = normalizeCadre(roleFilter);
      const mRole = normalizeCadre(member.role);
      const mDes = normalizeCadre(member.designation);

      let matchesRole = !rf || rf === 'all';
      if (!matchesRole) {
        if (rf === 'campaign managers') {
          matchesRole = (
            mRole === 'campaign manager' ||
            mDes.includes('campaign manager') ||
            mDes.includes('manager')
          );
        } else if (rf === 'booth captain') {
          if (mRole === 'volunteer' || mDes.includes('volunteer')) {
            matchesRole = false;
          } else {
            matchesRole = (
              mRole === 'booth incharge' ||
              mRole === 'booth captain' ||
              mRole === 'booth pramukh' ||
              mRole === 'booth adhyaksh' ||
              mDes === 'booth pramukh captain' ||
              mDes === 'booth captain' ||
              mDes === 'booth pramukh' ||
              mDes === 'booth incharge' ||
              mDes === 'booth adhyaksh' ||
              (mDes.includes('booth') && (mDes.includes('captain') || mDes.includes('pramukh') || mDes.includes('adhyaksh') || mDes.includes('incharge')))
            );
          }
        } else if (rf === 'volunteer' || rf === 'field volunteers') {
          if (mRole === 'booth incharge' || mRole === 'booth captain' || mRole === 'campaign manager' || mRole === 'coordinator') {
            matchesRole = false;
          } else {
            matchesRole = (
              mRole === 'volunteer' ||
              mDes.includes('volunteer') ||
              mDes.includes('canvasser') ||
              mDes.includes('karyakarta')
            );
          }
        } else if (rf === 'coordinator') {
          if (mRole === 'campaign manager' || mRole === 'booth incharge') {
            matchesRole = false;
          } else {
            matchesRole = (
              mRole === 'coordinator' ||
              mDes.includes('coordinator') ||
              mDes.includes('lead')
            );
          }
        } else {
          matchesRole = mRole === rf || mDes === rf || mDes.includes(rf);
        }
      }

      const matchesScope = !scopeFilter || scopeFilter === 'ALL' ||
        member.ward === scopeFilter ||
        member.assigned_scope === scopeFilter ||
        member.booth === scopeFilter;

      return matchesSearch && matchesRole && matchesScope;
    });
  }, [team, searchQuery, roleFilter, scopeFilter]);

  // Pagination calculations
  const totalItems = filteredTeam.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = totalItems > 0 ? (validCurrentPage - 1) * pageSize : 0;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedTeam = filteredTeam.slice(startIndex, endIndex);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleRoleFilterChange = (rf) => {
    setRoleFilter(rf);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(Number(newSize));
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setRoleFilter('ALL');
    setCurrentPage(1);
  };

  const getStatusBadge = (status) => {
    const s = (status || '').toLowerCase().trim();
    switch (s) {
      case 'active':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Active</span>
          </span>
        );
      case 'inactive':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300">
            <PauseCircle className="w-3 h-3 text-slate-500" />
            <span>Inactive</span>
          </span>
        );
      case 'on-leave':
      case 'on leave':
      case 'onleave':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
            <Calendar className="w-3 h-3 text-amber-600" />
            <span>On-Leave</span>
          </span>
        );
      case 'away':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>Away</span>
          </span>
        );
      case 'field':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Navigation className="w-3 h-3 text-blue-600" />
            <span>On Field</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
            <span>{status || 'Unknown'}</span>
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden space-y-4">
      {/* Top Filter & Search Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>My Authorized Hierarchy Team — Active: <strong className="text-slate-900">{activeMembersCount}</strong> (Total Enrolled: <strong className="text-slate-900">{totalEnrolled}</strong>)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Scoped to: <strong className="text-slate-800">{activeAssignment?.operationalScopeLabel}</strong> — Zero cross-ward leakage
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Search Box */}
          <div className="relative min-w-[200px] sm:min-w-[240px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, booth, ward..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
            {searchQuery && (
              <button
                onClick={() => { setSearchQuery(''); setCurrentPage(1); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Field Scope Dropdown */}
          <div className="flex items-center space-x-1.5">
            <span className="text-[11px] text-slate-500 font-bold hidden sm:inline">Scope:</span>
            <select
              value={scopeFilter}
              onChange={(e) => { setScopeFilter(e.target.value); setCurrentPage(1); }}
              className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Field Scopes</option>
              {availableScopes.map((scope) => (
                <option key={scope} value={scope}>{scope}</option>
              ))}
            </select>
          </div>

          {/* Role Filter Tabs */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            {['ALL', 'Campaign Managers', 'Coordinator', 'Booth Captain', 'Volunteer'].map((rf) => (
              <button
                key={rf}
                onClick={() => handleRoleFilterChange(rf)}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  roleFilter === rf
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {rf}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Team Roster Table */}
      <div className="overflow-x-auto">
        <table className="min-w-[1050px] w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-black text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-4">Member Name & Contact</th>
              <th className="py-3 px-4 whitespace-nowrap">Role</th>
              <th className="py-3 px-4 whitespace-nowrap">Designation</th>
              <th className="py-3 px-4 whitespace-nowrap">Reporting Line</th>
              <th className="py-3 px-4 text-center whitespace-nowrap">Tasks</th>
              <th className="py-3 px-4 text-center whitespace-nowrap">Completed</th>
              <th className="py-3 px-4 text-center whitespace-nowrap">Completion Rate</th>
              <th className="py-3 px-4 text-center whitespace-nowrap">Status</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedTeam.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 px-4 text-center">
                  <div className="flex flex-col items-center justify-center space-y-2.5">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                      <Users className="w-5 h-5" />
                    </div>
                    <div className="font-bold text-slate-700">No hierarchy team members found</div>
                    <p className="text-xs text-slate-500 max-w-sm">
                      {searchQuery || roleFilter !== 'ALL'
                        ? 'No members match your search or filter criteria in this authorized territory.'
                        : 'No authorized team members have been assigned to this operational zone yet.'}
                    </p>
                    {(searchQuery || roleFilter !== 'ALL') && (
                      <button
                        onClick={handleResetFilters}
                        className="mt-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl font-bold flex items-center space-x-1.5 transition-colors cursor-pointer text-xs"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Clear Filters</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              paginatedTeam.map((member) => {
                const { assigned, completed, pending, rejected, rate } = getSafeCounters(member);

                return (
                  <tr
                    key={member.id}
                    onClick={() => setSelectedMember(member)}
                    className="hover:bg-blue-50/40 transition-colors cursor-pointer group"
                  >
                    {/* Name & Avatar */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        <img
                          src={member.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(member.name || member.id || 'M')}`}
                          alt={member.name}
                          className="w-9 h-9 rounded-xl object-cover border border-slate-200"
                        />
                        <div>
                          <div className="font-black text-slate-900 text-sm group-hover:text-blue-600 transition-colors flex items-center space-x-1.5">
                            <span>{member.name}</span>
                            <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-blue-500" />
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center space-x-2">
                            <span>{member.phone}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded inline-block">
                        {member.role}
                      </span>
                    </td>

                    {/* Designation */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-extrabold text-blue-800 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-100 inline-block">
                        {member.designation}
                      </span>
                    </td>

                    {/* Reporting To */}
                    <td className="py-3.5 px-4 text-slate-600 font-medium whitespace-nowrap">
                      <div className="truncate max-w-[180px]" title={member.reportingTo}>
                        {member.reportingTo}
                      </div>
                    </td>

                    {/* Tasks */}
                    <td className="py-3.5 px-4 text-center font-bold text-slate-800 whitespace-nowrap">
                      {assigned}
                    </td>

                    {/* Completed */}
                    <td className="py-3.5 px-4 text-center font-black text-emerald-700 whitespace-nowrap">
                      {completed}
                    </td>

                    {/* Completion Rate Bar */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex flex-col items-center space-y-1">
                        <span className="font-black text-xs text-slate-900">{rate}%</span>
                        <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-1.5 rounded-full ${
                              rate >= 85 ? 'bg-emerald-500' : rate >= 60 ? 'bg-blue-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      {getStatusBadge(member.status)}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setSelectedMember(member)}
                        className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        View Profile
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalItems > 0 && (
        <div className="p-4 bg-slate-50/70 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          {/* Left: Summary Counter */}
          <div className="text-slate-600 font-medium text-center sm:text-left">
            Showing <strong className="text-slate-900 font-bold">{startIndex + 1}</strong> to{' '}
            <strong className="text-slate-900 font-bold">{endIndex}</strong> of{' '}
            <strong className="text-slate-900 font-bold">{totalItems}</strong> team members
            {totalItems < team.length && (
              <span className="text-slate-400 ml-1">
                (filtered from {team.length} total)
              </span>
            )}
          </div>

          {/* Center/Right: Controls */}
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 sm:gap-3">
            {/* Page Size Selector */}
            <div className="flex items-center space-x-1.5 text-slate-600">
              <span className="text-[11px] text-slate-500 font-medium">Show:</span>
              <select
                value={pageSize}
                onChange={(e) => handlePageSizeChange(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-800 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
              >
                <option value={10}>10 / page</option>
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>
            </div>

            {/* Page Navigation Buttons */}
            <div className="flex items-center space-x-1">
              {/* First Page */}
              <button
                onClick={() => setCurrentPage(1)}
                disabled={validCurrentPage === 1}
                title="First Page"
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>

              {/* Prev Page */}
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={validCurrentPage === 1}
                title="Previous Page"
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {/* Page Numbers */}
              <div className="flex items-center space-x-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => {
                    // Show first, last, and pages around current page
                    return (
                      p === 1 ||
                      p === totalPages ||
                      Math.abs(p - validCurrentPage) <= 1
                    );
                  })
                  .map((p, idx, arr) => {
                    const prevPage = arr[idx - 1];
                    const showEllipsis = prevPage && p - prevPage > 1;

                    return (
                      <React.Fragment key={p}>
                        {showEllipsis && (
                          <span className="px-1 text-slate-400 font-bold select-none">
                            ...
                          </span>
                        )}
                        <button
                          onClick={() => setCurrentPage(p)}
                          className={`min-w-[28px] h-7 px-2 rounded-lg font-bold transition-all text-xs cursor-pointer ${
                            validCurrentPage === p
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {p}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              {/* Next Page */}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={validCurrentPage === totalPages}
                title="Next Page"
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              {/* Last Page */}
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={validCurrentPage === totalPages}
                title="Last Page"
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Member Details Drawer / Modal (Section 7 Specification) */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3.5">
                <img
                  src={selectedMember.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(selectedMember.name || selectedMember.id || 'M')}`}
                  alt={selectedMember.name}
                  className="w-12 h-12 rounded-xl object-cover border-2 border-white/20"
                />
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-black text-white">{selectedMember.name}</h3>
                    {getStatusBadge(selectedMember.status)}
                  </div>
                  <div className="text-xs text-slate-300 font-medium flex items-center space-x-2 mt-0.5">
                    <span>{selectedMember.role}</span>
                    <span>•</span>
                    <span className="text-blue-300 font-bold">{selectedMember.designation}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedMember(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs Navigation */}
            <div className="flex border-b border-slate-200 bg-slate-50 px-5 pt-2 text-xs font-bold">
              <button
                onClick={() => setActiveDrawerTab('profile')}
                className={`pb-2.5 px-3 border-b-2 cursor-pointer transition-all ${
                  activeDrawerTab === 'profile'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                1. Profile & Jurisdiction
              </button>
              <button
                onClick={() => setActiveDrawerTab('work')}
                className={`pb-2.5 px-3 border-b-2 cursor-pointer transition-all ${
                  activeDrawerTab === 'work'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                2. Work & Tasks ({selectedSafeCounters.assigned})
              </button>
              <button
                onClick={() => setActiveDrawerTab('performance')}
                className={`pb-2.5 px-3 border-b-2 cursor-pointer transition-all ${
                  activeDrawerTab === 'performance'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                3. Performance & Activity
              </button>
            </div>

            {/* Tab 1: Profile & Hierarchy Info */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {activeDrawerTab === 'profile' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-slate-400 text-[10px] font-bold uppercase block">Phone Number</span>
                      <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                        <Phone className="w-3.5 h-3.5 text-blue-600" />
                        <span>{selectedMember.phone}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-slate-400 text-[10px] font-bold uppercase block">Email Address</span>
                      <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                        <Mail className="w-3.5 h-3.5 text-blue-600" />
                        <span>{selectedMember.email}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-slate-400 text-[10px] font-bold uppercase block">Role & Designation</span>
                      <div className="font-bold text-slate-900">
                        {selectedMember.role} — <span className="text-blue-700">{selectedMember.designation}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-slate-400 text-[10px] font-bold uppercase block">Direct Reporting Line</span>
                      <div className="font-bold text-slate-900">
                        {selectedMember.reportingTo}
                      </div>
                    </div>
                  </div>

                  {/* Territorial Jurisdiction */}
                  <div className="p-4 bg-blue-50/70 rounded-xl border border-blue-200 space-y-2">
                    <h4 className="font-black text-blue-900 flex items-center space-x-1.5">
                      <MapPin className="w-4 h-4 text-blue-600" />
                      <span>Territorial Jurisdiction</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <div>
                        <strong className="text-slate-600 block text-[10px] uppercase">Constituency:</strong>
                        <span className="text-slate-900 font-bold">{selectedMember.constituency}</span>
                      </div>
                      <div>
                        <strong className="text-slate-600 block text-[10px] uppercase">Ward / Sector:</strong>
                        <span className="text-slate-900 font-bold">{selectedMember.ward}</span>
                      </div>
                      <div>
                        <strong className="text-slate-600 block text-[10px] uppercase">Booth / Station:</strong>
                        <span className="text-slate-900 font-bold">{selectedMember.booth}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Work & Task Breakdown */}
              {activeDrawerTab === 'work' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-3 bg-slate-100 rounded-xl">
                      <span className="text-[10px] text-slate-500 font-bold block">Assigned</span>
                      <span className="text-lg font-black text-slate-900">{selectedSafeCounters.assigned}</span>
                    </div>
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                      <span className="text-[10px] text-emerald-700 font-bold block">Completed</span>
                      <span className="text-lg font-black text-emerald-700">{selectedSafeCounters.completed}</span>
                    </div>
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                      <span className="text-[10px] text-amber-700 font-bold block">Pending</span>
                      <span className="text-lg font-black text-amber-700">{selectedSafeCounters.pending}</span>
                    </div>
                    <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
                      <span className="text-[10px] text-rose-700 font-bold block">Rejected</span>
                      <span className="text-lg font-black text-rose-700">{selectedSafeCounters.rejected}</span>
                    </div>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>Task Completion Rate</span>
                      <span className="text-emerald-700 font-black">
                        {selectedSafeCounters.rate}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-2 rounded-full"
                        style={{
                          width: `${selectedSafeCounters.rate}%`
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Performance & Activity */}
              {activeDrawerTab === 'performance' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3 bg-white border border-slate-200 rounded-xl">
                      <span className="text-[10px] text-slate-500 font-bold block">Attendance Rate</span>
                      <div className="text-lg font-black text-slate-900 mt-1">
                        {selectedMember.performance?.attendanceRate !== undefined ? `${selectedMember.performance.attendanceRate}%` : 'Not Yet Available'}
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl">
                      <span className="text-[10px] text-slate-500 font-bold block">Door Visits</span>
                      <div className="text-lg font-black text-amber-800 mt-1 flex items-center space-x-1">
                        <DoorOpen className="w-4 h-4 text-amber-500" />
                        <span>{selectedMember.performance?.doorVisits ?? 0}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl">
                      <span className="text-[10px] text-slate-500 font-bold block">Surveys Done</span>
                      <div className="text-lg font-black text-indigo-800 mt-1 flex items-center space-x-1">
                        <ClipboardList className="w-4 h-4 text-indigo-500" />
                        <span>{selectedMember.performance?.surveysCount ?? 0}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl">
                      <span className="text-[10px] text-slate-500 font-bold block">Booth Coverage</span>
                      <div className="text-lg font-black text-emerald-800 mt-1">
                        {selectedMember.performance?.boothCoverage !== undefined ? `${selectedMember.performance.boothCoverage}%` : '0%'}
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl sm:col-span-2">
                      <span className="text-[10px] text-slate-500 font-bold block">Field Activity Level</span>
                      <div className="text-sm font-black text-slate-900 mt-1 flex items-center space-x-2">
                        <Activity className="w-4 h-4 text-blue-600" />
                        <span>{selectedMember.performance?.fieldActivityLevel || 'Standard'} Active Status</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Last Active: {selectedMember.performance?.lastActivity || 'No recent activity'}
                      </div>
                    </div>
                  </div>

                  {/* Privacy & Legal Compliance Notice */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500 flex items-start space-x-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      GPS and live telemetry tracking is authorized under Campaign Governance Rules with full consent. Data is encrypted and restricted to the campaign operational boundary.
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Controls */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                onClick={() => setSelectedMember(null)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl border border-slate-300 text-xs transition-colors cursor-pointer"
              >
                Close Profile
              </button>

              <button
                onClick={() => {
                  onAssignTaskToMember(selectedMember);
                  setSelectedMember(null);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Assign Scoped Task</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
