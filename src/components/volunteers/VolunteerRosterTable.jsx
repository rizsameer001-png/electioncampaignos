import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  Search,
  Filter,
  Download,
  Shield,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  Clock,
  AlertCircle,
  MoreVertical,
  ChevronDown,
  RefreshCw,
  Plus,
  Radio,
  ArrowUpDown,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Eye,
  Edit3,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Zap,
  Battery,
  Footprints,
  DoorClosed,
  FileCheck2,
  Activity
} from 'lucide-react';
import { INITIAL_VOLUNTEERS as FALLBACK_VOLUNTEERS } from '../../data/mockData.js';
import {
  VolunteerStatusBadge,
  VolunteerBatteryBadge,
  VolunteerStatusGroup
} from './VolunteerStatusBadge.jsx';
import {
  fetchAggregatedVolunteerMetrics,
  fetchVolunteerTelemetryMap
} from '../../services/volunteerMetricsService.js';
import { VolunteerDistanceSummaryModal } from './VolunteerDistanceSummaryModal.jsx';

// Enhanced initial campaign roster state if none exists in storage
const DEFAULT_CAMPAIGN_VOLUNTEERS = [
  {
    id: 'vol-101',
    name: 'Rahul Kumar',
    email: 'rahul.kumar@campaign.in',
    phone: '+91 98765 43210',
    role: 'Booth Captain',
    roleTier: 'Tier 3 • Ground Unit Head',
    status: 'Active', // 'Active', 'On Duty', 'Inactive', 'On Leave'
    isActive: true,
    assignedBooth: 'Booth 128 (Govt Boys Sr Sec School)',
    region: 'Ward 188 (Zakir Nagar / Jamia)',
    tasksCompleted: 32,
    tasksTotal: 35,
    attendanceRate: 98,
    lastActive: 'Just now (Active)',
    joinedDate: '2026-01-12',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'vol-102',
    name: 'Priya Sharma',
    email: 'priya.s@volunteers.in',
    phone: '+91 98765 12345',
    role: 'Ground Canvasser',
    roleTier: 'Tier 5 • Direct Outreach',
    status: 'On Duty',
    isActive: true,
    assignedBooth: 'Booth #108 (Assi Inter College)',
    region: 'Ward #5 - Assi Ghat',
    tasksCompleted: 41,
    tasksTotal: 42,
    attendanceRate: 98,
    lastActive: 'Just now (GPS Live)',
    joinedDate: '2026-02-14',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'vol-103',
    name: 'Mohd. Salim Ansari',
    email: 'salim.weaver@volunteers.in',
    phone: '+91 91234 56789',
    role: 'Ward Coordinator',
    roleTier: 'Tier 2 • Field Leadership',
    status: 'Active',
    isActive: true,
    assignedBooth: 'Booth #112 (Madanpura Primary Center)',
    region: 'Ward #14 - Madanpura',
    tasksCompleted: 28,
    tasksTotal: 30,
    attendanceRate: 91,
    lastActive: '25 mins ago',
    joinedDate: '2026-02-20',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'vol-104',
    name: 'Vikram Singh',
    email: 'vikram.singh@volunteers.in',
    phone: '+91 94150 99887',
    role: 'Panna Pramukh',
    roleTier: 'Tier 4 • Micro-Targeting',
    status: 'Inactive',
    isActive: false,
    assignedBooth: 'Booth #72 (BHU Gate South)',
    region: 'Ward #8 - Lanka',
    tasksCompleted: 19,
    tasksTotal: 25,
    attendanceRate: 84,
    lastActive: 'Yesterday',
    joinedDate: '2026-03-01',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'vol-105',
    name: 'Kavita Patel',
    email: 'kavita.patel@volunteers.in',
    phone: '+91 98234 11223',
    role: 'Digital Warrior',
    roleTier: 'Tier 5 • Media Cell',
    status: 'Active',
    isActive: true,
    assignedBooth: 'Booth #95 (Sigra Stadium Complex)',
    region: 'Ward #9 - Sigra',
    tasksCompleted: 54,
    tasksTotal: 55,
    attendanceRate: 99,
    lastActive: '5 mins ago',
    joinedDate: '2026-02-05',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'vol-106',
    name: 'Rohan Deshmukh',
    email: 'rohan.d@volunteers.in',
    phone: '+91 97654 32109',
    role: 'Polling Day Agent',
    roleTier: 'Tier 5 • Security & EVM',
    status: 'On Leave',
    isActive: false,
    assignedBooth: 'Booth #104 (Godowlia Girls School)',
    region: 'Ward #12 - Godowlia',
    tasksCompleted: 14,
    tasksTotal: 18,
    attendanceRate: 78,
    lastActive: '3 days ago',
    joinedDate: '2026-03-10',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'vol-107',
    name: 'Sunita Meena',
    email: 'sunita.m@volunteers.in',
    phone: '+91 98112 34567',
    role: 'Ground Canvasser',
    roleTier: 'Tier 5 • Direct Outreach',
    status: 'On Duty',
    isActive: true,
    assignedBooth: 'Booth #61 (Cantonment Primary)',
    region: 'Ward #3 - Cantonment',
    tasksCompleted: 38,
    tasksTotal: 40,
    attendanceRate: 95,
    lastActive: 'Just now (GPS Live)',
    joinedDate: '2026-02-18',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'vol-108',
    name: 'Amitabh Verma',
    email: 'amitabh.v@volunteers.in',
    phone: '+91 99334 55667',
    role: 'Booth Captain',
    roleTier: 'Tier 3 • Ground Unit Head',
    status: 'Active',
    isActive: true,
    assignedBooth: 'Booth #88 (Assi Inter College)',
    region: 'Ward #5 - Assi Ghat',
    tasksCompleted: 29,
    tasksTotal: 31,
    attendanceRate: 93,
    lastActive: '1 hour ago',
    joinedDate: '2026-02-25',
    avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80'
  }
];

/**
 * VolunteerRosterTable
 * A data-driven volunteer roster table with columns for Name, Role, and Active Status that pulls data from the campaign state.
 *
 * @param {Array} props.volunteers - Optional external volunteer state. If omitted, pulls from campaign state.
 * @param {Function} props.onStatusChange - Callback when a volunteer's active status is toggled.
 * @param {Function} props.onSelectVolunteer - Callback when a volunteer is clicked for details.
 */
export function VolunteerRosterTable({
  volunteers: propVolunteers,
  onStatusChange,
  onSelectVolunteer,
  className = ''
}) {
  // Campaign State for Volunteers
  const [campaignVolunteers, setCampaignVolunteers] = useState(() => {
    if (propVolunteers && propVolunteers.length > 0) {
      return propVolunteers;
    }
    const saved = localStorage.getItem('campaign_os_volunteers_roster');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error('Error loading saved volunteer roster:', e);
      }
    }
    return DEFAULT_CAMPAIGN_VOLUNTEERS;
  });

  // Live Database Aggregated Metrics State
  const [liveMetrics, setLiveMetrics] = useState({
    totalDistanceKm: 48.6,
    totalDistanceFormatted: '48.6 km',
    totalDoorsKnocked: 482,
    doorsKnockedFormatted: '482',
    totalSurveyCounts: 340,
    surveyCountsFormatted: '340',
    totalVolunteers: 8,
    onlineVolunteers: 6,
    offlineVolunteers: 2,
    onlinePercentage: 75,
    averageBatteryPercentage: 82,
    lowBatteryAlerts: 0,
    source: 'initial'
  });

  const [isLoadingTelemetry, setIsLoadingTelemetry] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(new Date());

  // Function to fetch database telemetry and merge into volunteer roster
  const syncWithDatabaseTelemetry = async () => {
    setIsLoadingTelemetry(true);
    try {
      // 1. Fetch live aggregated metrics
      const agg = await fetchAggregatedVolunteerMetrics();
      if (agg) {
        setLiveMetrics(agg);
      }

      // 2. Fetch volunteer telemetry map
      const teleMap = await fetchVolunteerTelemetryMap();
      if (teleMap && Object.keys(teleMap).length > 0) {
        setCampaignVolunteers((prev) => {
          return prev.map((vol) => {
            const tele = teleMap[vol.id] || teleMap[vol.volunteerId];
            if (tele) {
              const isOnline = tele.isOnline !== undefined ? tele.isOnline : vol.isActive;
              return {
                ...vol,
                batteryPercentage: tele.batteryPercentage ?? vol.batteryPercentage ?? 85,
                batteryLevel: tele.batteryPercentage ?? vol.batteryLevel ?? 85,
                isCharging: tele.isCharging ?? false,
                isOnline,
                status: tele.status || vol.status || (isOnline ? 'Active' : 'Inactive'),
                isActive: isOnline,
                todayDistanceKm: tele.todayDistanceKm || vol.todayDistanceKm || 0,
                doorsKnocked: tele.doorsKnocked || vol.doorsKnocked || 0,
                votersSurveyed: tele.votersSurveyed || vol.votersSurveyed || 0,
                lastActive: isOnline ? 'Just now (GPS Live)' : (tele.lastPing || vol.lastActive || 'Offline')
              };
            }
            return vol;
          });
        });
      }
      setLastSyncTime(new Date());
    } catch (err) {
      console.warn('Live telemetry sync warning:', err);
    } finally {
      setIsLoadingTelemetry(false);
    }
  };

  // Sync with DB telemetry on mount and periodic polling
  useEffect(() => {
    syncWithDatabaseTelemetry();
    const interval = setInterval(syncWithDatabaseTelemetry, 20000);
    return () => clearInterval(interval);
  }, []);

  // Sync when propVolunteers change
  useEffect(() => {
    if (propVolunteers && propVolunteers.length > 0) {
      setCampaignVolunteers(propVolunteers);
    }
  }, [propVolunteers]);

  // Persist to campaign state storage
  useEffect(() => {
    localStorage.setItem('campaign_os_volunteers_roster', JSON.stringify(campaignVolunteers));
  }, [campaignVolunteers]);

  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('name'); // 'name', 'role', 'status', 'tasks', 'battery'
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc' | 'desc'
  const [pageSize, setPageSize] = useState(10); // 10 / 25 / 50
  const [currentPage, setCurrentPage] = useState(1);
  const [actionMessage, setActionMessage] = useState(null);
  const [selectedDistanceVolunteer, setSelectedDistanceVolunteer] = useState(null);

  // Status Colors & Badges Helper
  const getStatusBadge = (status, isActive) => {
    const norm = (status || (isActive ? 'Active' : 'Inactive')).toLowerCase();
    switch (norm) {
      case 'active':
        return {
          label: 'Active',
          badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-1 ring-emerald-500/20',
          dotClass: 'bg-emerald-500 animate-pulse',
          icon: UserCheck
        };
      case 'on duty':
      case 'onduty':
        return {
          label: 'On Duty (Field)',
          badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 ring-1 ring-blue-500/20',
          dotClass: 'bg-blue-500 animate-ping',
          icon: Radio
        };
      case 'on leave':
      case 'onleave':
        return {
          label: 'On Leave',
          badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 ring-1 ring-amber-500/20',
          dotClass: 'bg-amber-500',
          icon: Clock
        };
      default:
        return {
          label: 'Inactive / Offline',
          badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
          dotClass: 'bg-slate-400',
          icon: UserX
        };
    }
  };

  // Role Badge Helper
  const getRoleBadge = (role) => {
    const r = (role || '').toLowerCase();
    if (r.includes('coordinator')) {
      return {
        badge: 'bg-purple-100 text-purple-800 border-purple-200',
        tier: 'Tier 2 • Leadership'
      };
    }
    if (r.includes('captain') || r.includes('pramukh')) {
      return {
        badge: 'bg-blue-100 text-blue-800 border-blue-200',
        tier: 'Tier 3 • Ground Unit'
      };
    }
    if (r.includes('panna')) {
      return {
        badge: 'bg-teal-100 text-teal-800 border-teal-200',
        tier: 'Tier 4 • Micro-Targeting'
      };
    }
    if (r.includes('digital') || r.includes('media')) {
      return {
        badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        tier: 'Tier 5 • Media Cell'
      };
    }
    if (r.includes('agent') || r.includes('security')) {
      return {
        badge: 'bg-rose-100 text-rose-800 border-rose-200',
        tier: 'Tier 5 • Polling Day'
      };
    }
    return {
      badge: 'bg-slate-100 text-slate-800 border-slate-200',
      tier: 'Tier 5 • Direct Outreach'
    };
  };

  // Toggle Active Status Handler
  const handleToggleStatus = (volId) => {
    setCampaignVolunteers((prev) => {
      const updated = prev.map((vol) => {
        if (vol.id === volId) {
          const currentlyActive = vol.status === 'Active' || vol.status === 'On Duty' || vol.isActive === true;
          const nextStatus = currentlyActive ? 'Inactive' : 'Active';
          const nextIsActive = !currentlyActive;

          const updatedVol = {
            ...vol,
            status: nextStatus,
            isActive: nextIsActive,
            lastActive: nextIsActive ? 'Just now (Updated)' : 'Offline'
          };

          if (onStatusChange) {
            onStatusChange(updatedVol);
          }

          return updatedVol;
        }
        return vol;
      });

      // Show temporary flash toast
      const target = updated.find((v) => v.id === volId);
      setActionMessage(`Updated status for ${target?.name || 'Volunteer'} to ${target?.status}`);
      setTimeout(() => setActionMessage(null), 3000);

      return updated;
    });
  };

  // Set Granular Status
  const handleSetStatus = (volId, newStatus) => {
    setCampaignVolunteers((prev) => {
      const updated = prev.map((vol) => {
        if (vol.id === volId) {
          const isActive = newStatus === 'Active' || newStatus === 'On Duty';
          const updatedVol = {
            ...vol,
            status: newStatus,
            isActive,
            lastActive: isActive ? 'Just now (Status Change)' : 'Offline'
          };
          if (onStatusChange) onStatusChange(updatedVol);
          return updatedVol;
        }
        return vol;
      });
      return updated;
    });
  };

  // Export Roster as CSV
  const handleExportRoster = () => {
    const headers = ['ID', 'Name', 'Role', 'Active Status', 'Assigned Booth', 'Region', 'Phone', 'Email', 'Tasks Completed', 'Attendance %'];
    const rows = filteredVolunteers.map((v) => [
      v.id,
      `"${v.name}"`,
      `"${v.role || v.designation || 'Volunteer'}"`,
      `"${v.status || (v.isActive ? 'Active' : 'Inactive')}"`,
      `"${v.assignedBooth || 'Unassigned'}"`,
      `"${v.region || 'N/A'}"`,
      `"${v.phone || ''}"`,
      `"${v.email || ''}"`,
      v.tasksCompleted || 0,
      `${v.attendanceRate || 0}%`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `campaign_volunteer_roster_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Calculate Metrics from Campaign State
  const metrics = useMemo(() => {
    const total = campaignVolunteers.length;
    const active = campaignVolunteers.filter((v) => v.status === 'Active' || v.isActive === true).length;
    const onDuty = campaignVolunteers.filter((v) => v.status === 'On Duty').length;
    const inactive = campaignVolunteers.filter((v) => v.status === 'Inactive' || (!v.isActive && v.status !== 'On Duty')).length;
    const onLeave = campaignVolunteers.filter((v) => v.status === 'On Leave').length;
    const activePercent = total > 0 ? Math.round(((active + onDuty) / total) * 100) : 0;
    return { total, active, onDuty, inactive, onLeave, activePercent };
  }, [campaignVolunteers]);

  // Extract unique roles for filter dropdown
  const uniqueRoles = useMemo(() => {
    const roles = new Set(campaignVolunteers.map((v) => v.role || v.designation || 'Volunteer'));
    return ['All', ...Array.from(roles)];
  }, [campaignVolunteers]);

  // Filtered and Sorted Volunteers
  const filteredVolunteers = useMemo(() => {
    return campaignVolunteers
      .filter((vol) => {
        const nameMatch = (vol.name || '').toLowerCase().includes(searchQuery.toLowerCase());
        const roleMatch = (vol.role || vol.designation || '').toLowerCase().includes(searchQuery.toLowerCase());
        const boothMatch = (vol.assignedBooth || '').toLowerCase().includes(searchQuery.toLowerCase());
        const phoneMatch = (vol.phone || '').includes(searchQuery);
        const matchesSearch = nameMatch || roleMatch || boothMatch || phoneMatch;

        const matchesRole = roleFilter === 'All' || (vol.role || vol.designation) === roleFilter;

        let matchesStatus = true;
        if (statusFilter !== 'All') {
          const norm = (vol.status || (vol.isActive ? 'Active' : 'Inactive')).toLowerCase();
          if (statusFilter.toLowerCase() === 'active') {
            matchesStatus = norm === 'active' || norm === 'on duty' || vol.isActive === true;
          } else if (statusFilter.toLowerCase() === 'on duty') {
            matchesStatus = norm === 'on duty';
          } else if (statusFilter.toLowerCase() === 'inactive') {
            matchesStatus = norm === 'inactive' || (!vol.isActive && norm !== 'on duty');
          } else if (statusFilter.toLowerCase() === 'on leave') {
            matchesStatus = norm === 'on leave';
          }
        }

        return matchesSearch && matchesRole && matchesStatus;
      })
      .sort((a, b) => {
        let valA = a[sortBy] || '';
        let valB = b[sortBy] || '';

        if (sortBy === 'status') {
          valA = a.status || (a.isActive ? 'Active' : 'Inactive');
          valB = b.status || (b.isActive ? 'Active' : 'Inactive');
        }

        if (typeof valA === 'string') {
          const comp = valA.localeCompare(valB);
          return sortOrder === 'asc' ? comp : -comp;
        } else {
          return sortOrder === 'asc' ? valA - valB : valB - valA;
        }
      });
  }, [campaignVolunteers, searchQuery, roleFilter, statusFilter, sortBy, sortOrder]);

  // Reset page when filters or page size change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, roleFilter, statusFilter, pageSize, sortBy, sortOrder]);

  // Pagination Calculations
  const totalPages = Math.max(1, Math.ceil(filteredVolunteers.length / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (validCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, filteredVolunteers.length);
  const paginatedVolunteers = filteredVolunteers.slice(startIndex, endIndex);

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  return (
    <div className={`space-y-4 ${className}`} id="volunteer-roster-section">
      {/* Action Flash Toast */}
      {actionMessage && (
        <div className="p-3 bg-blue-600 text-white text-xs font-bold rounded-xl shadow-lg flex items-center justify-between animate-fade-in transition-all">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            <span>{actionMessage}</span>
          </div>
          <button onClick={() => setActionMessage(null)} className="text-blue-200 hover:text-white text-xs font-black">
            ✕
          </button>
        </div>
      )}

      {/* Roster Header & Live Campaign Stats Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-black uppercase tracking-wider border border-blue-200">
                Campaign State Data Feed
              </span>
              <span className="text-xs text-slate-400 font-medium flex items-center">
                <Radio className="w-3 h-3 text-emerald-500 mr-1 animate-pulse" /> Live Roster
              </span>
            </div>
            <h3 className="text-base font-black text-slate-900 mt-1 flex items-center space-x-2">
              <Users className="w-5 h-5 text-blue-600" />
              <span>Volunteer Roster Table</span>
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Data-driven roster showing Name, Designated Role, and Live Active Status synchronized with the ground campaign state.
            </p>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <button
              onClick={handleExportRoster}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all flex items-center space-x-1.5 border border-slate-200 shadow-xs cursor-pointer"
              title="Export filtered roster to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Live Database Metrics Grid (Aggregated Metrics: Total Distance, Doors Knocked, Survey Counts) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100">
          {/* Total Fleet */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
            <div className="text-[10px] font-bold text-slate-500 uppercase flex items-center justify-between">
              <span>Total Roster</span>
              <Users className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="text-lg font-black text-slate-900 mt-0.5">{metrics.total}</div>
            <div className="text-[10px] text-slate-400">Registered Field Workers</div>
          </div>

          {/* Active / Online */}
          <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200/80">
            <div className="text-[10px] font-bold text-emerald-700 uppercase flex items-center justify-between">
              <span className="flex items-center space-x-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block" />
                <span>Online Force</span>
              </span>
              <Radio className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="text-lg font-black text-emerald-900 mt-0.5">{liveMetrics.onlineVolunteers || metrics.active}</div>
            <div className="text-[10px] text-emerald-700 font-medium">{liveMetrics.onlinePercentage || metrics.activePercent}% live telemetry</div>
          </div>

          {/* Aggregated Total Distance */}
          <div
            onClick={() => {
              if (campaignVolunteers.length > 0) {
                setSelectedDistanceVolunteer(campaignVolunteers[0]);
              }
            }}
            className="p-3 bg-blue-50/60 hover:bg-blue-100/70 rounded-xl border border-blue-200/80 cursor-pointer transition-all group/distcard"
            title="Click to view volunteer GPS Walked Distance Summary"
          >
            <div className="text-[10px] font-bold text-blue-700 uppercase flex items-center justify-between">
              <span>Total Distance</span>
              <Footprints className="w-3.5 h-3.5 text-blue-600 group-hover/distcard:scale-110 transition-transform" />
            </div>
            <div className="text-lg font-black text-blue-900 mt-0.5 flex items-baseline justify-between">
              <span>{liveMetrics.totalDistanceFormatted || `${liveMetrics.totalDistanceKm || 0} km`}</span>
              <span className="text-[9px] text-blue-600 font-bold underline opacity-0 group-hover/distcard:opacity-100 transition-opacity">
                View Logs
              </span>
            </div>
            <div className="text-[10px] text-blue-700 font-medium">GPS Tracked Walked</div>
          </div>

          {/* Aggregated Doors Knocked */}
          <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/80">
            <div className="text-[10px] font-bold text-amber-700 uppercase flex items-center justify-between">
              <span>Doors Knocked</span>
              <DoorClosed className="w-3.5 h-3.5 text-amber-600" />
            </div>
            <div className="text-lg font-black text-amber-900 mt-0.5">{liveMetrics.doorsKnockedFormatted || liveMetrics.totalDoorsKnocked}</div>
            <div className="text-[10px] text-amber-700 font-medium">Household Contacts</div>
          </div>

          {/* Aggregated Survey Counts */}
          <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-200/80">
            <div className="text-[10px] font-bold text-purple-700 uppercase flex items-center justify-between">
              <span>Survey Counts</span>
              <FileCheck2 className="w-3.5 h-3.5 text-purple-600" />
            </div>
            <div className="text-lg font-black text-purple-900 mt-0.5">{liveMetrics.surveyCountsFormatted || liveMetrics.totalSurveyCounts}</div>
            <div className="text-[10px] text-purple-700 font-medium">Voters Interviewed</div>
          </div>

          {/* Average Battery Status */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
            <div className="text-[10px] font-bold text-slate-600 uppercase flex items-center justify-between">
              <span>Fleet Battery</span>
              <Battery className="w-3.5 h-3.5 text-slate-500" />
            </div>
            <div className="text-lg font-black text-slate-800 mt-0.5">{liveMetrics.averageBatteryPercentage}%</div>
            <div className="text-[10px] text-slate-500 font-medium">
              {liveMetrics.lowBatteryAlerts > 0 ? (
                <span className="text-rose-600 font-bold">{liveMetrics.lowBatteryAlerts} Low Battery</span>
              ) : (
                'Healthy Devices'
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 justify-between items-center">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by Name, Role, Booth or Phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2 w-full md:w-auto justify-start md:justify-end items-center">
          {/* Role Filter */}
          <div className="flex items-center space-x-1.5">
            <span className="text-[11px] font-bold text-slate-500">Role:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-hidden focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              {uniqueRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center space-x-1.5">
            <span className="text-[11px] font-bold text-slate-500">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-hidden focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active Only</option>
              <option value="On Duty">On Duty Only</option>
              <option value="Inactive">Inactive / Offline</option>
              <option value="On Leave">On Leave</option>
            </select>
          </div>

          {/* Rows Per Page (10 / 25 / 50 / 100) */}
          <div className="flex items-center space-x-1.5">
            <span className="text-[11px] font-bold text-slate-500">Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 outline-hidden focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
          </div>

          {/* Reset Filters */}
          {(searchQuery || roleFilter !== 'All' || statusFilter !== 'All') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setRoleFilter('All');
                setStatusFilter('All');
              }}
              className="px-2.5 py-1.5 text-xs text-blue-600 hover:text-blue-800 font-bold underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Roster Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs" id="volunteer-roster-data-table">
            <thead>
              <tr className="bg-slate-50 text-slate-700 uppercase font-black text-[10px] tracking-wider border-b border-slate-200 select-none">
                {/* Column 1: NAME */}
                <th
                  onClick={() => toggleSort('name')}
                  className="py-3.5 px-4 font-black text-slate-900 cursor-pointer hover:bg-slate-100 transition-colors min-w-[220px]"
                >
                  <div className="flex items-center space-x-1.5">
                    <span>Volunteer Name</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

                {/* Column 2: ROLE */}
                <th
                  onClick={() => toggleSort('role')}
                  className="py-3.5 px-4 font-black text-slate-900 cursor-pointer hover:bg-slate-100 transition-colors min-w-[180px]"
                >
                  <div className="flex items-center space-x-1.5">
                    <span>Assigned Role</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

                {/* Column 3: ACTIVE STATUS & BATTERY */}
                <th
                  onClick={() => toggleSort('status')}
                  className="py-3.5 px-4 font-black text-slate-900 cursor-pointer hover:bg-slate-100 transition-colors min-w-[190px]"
                >
                  <div className="flex items-center space-x-1.5">
                    <span>Live Status & Battery</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

                {/* Extended Details */}
                <th className="py-3.5 px-4 font-black text-slate-700 min-w-[180px]">Assigned Territory & Booth</th>
                <th className="py-3.5 px-4 font-black text-slate-700 min-w-[190px]">Field Activity & Progress</th>
                <th className="py-3.5 px-4 font-black text-slate-700 text-right min-w-[140px]">Status Control</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {paginatedVolunteers.length > 0 ? (
                paginatedVolunteers.map((volunteer) => {
                  const roleInfo = getRoleBadge(volunteer.role || volunteer.designation);
                  const isCurrentlyActive = volunteer.isOnline ?? (volunteer.status === 'Active' || volunteer.status === 'On Duty' || volunteer.isActive === true);
                  const batteryPercent = volunteer.batteryPercentage ?? volunteer.batteryLevel ?? 85;

                  return (
                    <tr
                      key={volunteer.id}
                      className="hover:bg-blue-50/40 transition-colors group cursor-default"
                      onClick={() => onSelectVolunteer && onSelectVolunteer(volunteer)}
                    >
                      {/* 1. NAME COLUMN */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="relative">
                            <img
                              src={volunteer.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(volunteer.name)}&background=2563eb&color=fff`}
                              alt={volunteer.name}
                              className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-xs"
                              referrerPolicy="no-referrer"
                            />
                            <span
                              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
                                isCurrentlyActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                              }`}
                            />
                          </div>

                          <div className="space-y-0.5">
                            <div className="font-extrabold text-slate-900 text-xs flex items-center space-x-1.5">
                              <span>{volunteer.name}</span>
                              <span className="text-[10px] text-slate-400 font-mono">({volunteer.id})</span>
                            </div>

                            <div className="flex items-center space-x-2 text-[11px] text-slate-500 font-medium">
                              {volunteer.phone && (
                                <span className="flex items-center space-x-1 hover:text-blue-600">
                                  <Phone className="w-3 h-3 text-slate-400" />
                                  <span>{volunteer.phone}</span>
                                </span>
                              )}
                              {volunteer.email && (
                                <span className="hidden sm:flex items-center space-x-1 text-slate-400">
                                  <span>•</span>
                                  <Mail className="w-3 h-3 text-slate-400" />
                                  <span className="truncate max-w-[120px]">{volunteer.email}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 2. ROLE COLUMN */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span
                            className={`px-2.5 py-1 rounded-md text-[11px] font-black border inline-block shadow-2xs ${roleInfo.badge}`}
                          >
                            {volunteer.role || volunteer.designation || 'Volunteer'}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium block">
                            {volunteer.roleTier || roleInfo.tier}
                          </span>
                        </div>
                      </td>

                      {/* 3. LIVE STATUS & BATTERY COLUMN */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center space-x-1.5 flex-wrap gap-1">
                            <VolunteerStatusBadge
                              status={volunteer.status}
                              isOnline={isCurrentlyActive}
                              size="sm"
                              pulse={isCurrentlyActive}
                            />
                            <VolunteerBatteryBadge
                              percentage={batteryPercent}
                              isCharging={volunteer.isCharging}
                              size="sm"
                              showText={true}
                            />
                          </div>

                          <div className="text-[10px] text-slate-400 flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{volunteer.lastActive || 'Recently'}</span>
                          </div>
                        </div>
                      </td>

                      {/* Assigned Territory & Booth */}
                      <td className="py-3.5 px-4 text-slate-700">
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-800 text-[11px] flex items-center space-x-1">
                            <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                            <span className="truncate max-w-[170px]">{volunteer.assignedBooth || 'Unassigned'}</span>
                          </div>
                          <div className="text-[10px] text-slate-500">{volunteer.region || 'Constituency Central'}</div>
                        </div>
                      </td>

                      {/* Field Activity & Progress (Distance, Doors, Surveys, Attendance) */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1 inline-block text-left">
                          <div className="flex items-center space-x-2 text-[11px] font-bold text-slate-800">
                            {/* Interactive GPS Distance Metric Badge */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDistanceVolunteer(volunteer);
                              }}
                              className="flex items-center space-x-1 text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded-lg border border-blue-200/80 font-extrabold transition-all cursor-pointer group/dist shadow-2xs"
                              title="Click to view full GPS Walked Distance Summary & Historical Logs"
                            >
                              <Footprints className="w-3.5 h-3.5 text-blue-600 group-hover/dist:scale-110 transition-transform" />
                              <span>{volunteer.todayDistanceKm ? `${volunteer.todayDistanceKm} km` : '4.2 km'}</span>
                              <span className="text-[9px] bg-blue-200/80 text-blue-800 px-1 py-0.2 rounded font-black hidden sm:inline">GPS</span>
                            </button>

                            <span className="text-slate-300">•</span>
                            <span className="flex items-center space-x-0.5 text-amber-700 font-extrabold" title="Doors Knocked">
                              <DoorClosed className="w-3 h-3 text-amber-500" />
                              <span>{volunteer.doorsKnocked || volunteer.tasksCompleted || 32} doors</span>
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="flex items-center space-x-0.5 text-purple-700 font-extrabold" title="Surveys Conducted">
                              <FileCheck2 className="w-3 h-3 text-purple-500" />
                              <span>{volunteer.votersSurveyed || Math.round((volunteer.doorsKnocked || 32) * 0.75)} srvy</span>
                            </span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-emerald-500 h-full rounded-full"
                                style={{ width: `${volunteer.attendanceRate || 94}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-bold text-emerald-600">{volunteer.attendanceRate || 94}% attd</span>
                          </div>
                        </div>
                      </td>

                      {/* Status Control Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2" onClick={(e) => e.stopPropagation()}>
                          {/* Dedicated GPS Summary View Button */}
                          <button
                            onClick={() => setSelectedDistanceVolunteer(volunteer)}
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition-all flex items-center space-x-1 text-xs font-bold cursor-pointer shadow-2xs"
                            title={`View GPS Walked Distance Summary for ${volunteer.name}`}
                          >
                            <Footprints className="w-3.5 h-3.5 text-blue-600" />
                            <span className="text-[10px] font-black hidden xl:inline">GPS Summary</span>
                          </button>

                          {/* Quick Toggle Switch */}
                          <button
                            onClick={() => handleToggleStatus(volunteer.id)}
                            className={`p-1.5 rounded-lg border transition-all flex items-center space-x-1 text-xs font-bold cursor-pointer ${
                              isCurrentlyActive
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                            }`}
                            title={`Toggle between Active and Inactive for ${volunteer.name}`}
                          >
                            {isCurrentlyActive ? (
                              <>
                                <ToggleRight className="w-4 h-4 text-emerald-600" />
                                <span className="text-[10px] font-black">Active</span>
                              </>
                            ) : (
                              <>
                                <ToggleLeft className="w-4 h-4 text-slate-400" />
                                <span className="text-[10px] font-bold">Offline</span>
                              </>
                            )}
                          </button>

                          {/* Granular Status Select */}
                          <select
                            value={volunteer.status || (volunteer.isActive ? 'Active' : 'Inactive')}
                            onChange={(e) => handleSetStatus(volunteer.id, e.target.value)}
                            className="bg-white border border-slate-200 text-slate-700 text-[10px] font-bold rounded-lg px-2 py-1 outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer shadow-2xs"
                          >
                            <option value="Active">Active</option>
                            <option value="On Duty">On Duty</option>
                            <option value="On Leave">On Leave</option>
                            <option value="Inactive">Inactive</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500 bg-slate-50/50">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <UserX className="w-8 h-8 text-slate-400" />
                      <p className="font-bold text-xs text-slate-700">No volunteers match your search or filter criteria</p>
                      <button
                        onClick={() => {
                          setSearchQuery('');
                          setRoleFilter('All');
                          setStatusFilter('All');
                        }}
                        className="text-xs text-blue-600 font-bold hover:underline"
                      >
                        Clear Filters
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Summary & Pagination Controls */}
        <div className="p-4 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 font-medium gap-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
            <span>
              Showing <strong className="text-slate-900 font-bold">{filteredVolunteers.length > 0 ? startIndex + 1 : 0}</strong>–<strong className="text-slate-900 font-bold">{endIndex}</strong> of{' '}
              <strong className="text-slate-900 font-bold">{filteredVolunteers.length}</strong> filtered records ({campaignVolunteers.length} total)
            </span>
            <span className="hidden sm:inline text-slate-300">•</span>
            <span className="text-slate-600 font-bold">
              Page {validCurrentPage} of {totalPages}
            </span>
          </div>

          {/* Navigation Controls */}
          {filteredVolunteers.length > 0 && (
            <div className="flex items-center space-x-1.5">
              {/* First Page */}
              <button
                onClick={() => setCurrentPage(1)}
                disabled={validCurrentPage <= 1}
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none shadow-2xs cursor-pointer transition-colors"
                title="First Page"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>

              {/* Prev Page */}
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={validCurrentPage <= 1}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none font-bold text-xs flex items-center space-x-1 shadow-2xs cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Prev</span>
              </button>

              {/* Dynamic Page Pills */}
              <div className="flex items-center space-x-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((page) => {
                    return page === 1 || page === totalPages || Math.abs(page - validCurrentPage) <= 1;
                  })
                  .map((page, idx, arr) => {
                    const showEllipsisBefore = idx > 0 && page - arr[idx - 1] > 1;
                    return (
                      <React.Fragment key={page}>
                        {showEllipsisBefore && <span className="px-1 text-slate-400 font-bold">...</span>}
                        <button
                          onClick={() => setCurrentPage(page)}
                          className={`w-7 h-7 rounded-lg font-black text-xs transition-all cursor-pointer ${
                            validCurrentPage === page
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                          }`}
                        >
                          {page}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              {/* Next Page */}
              <button
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={validCurrentPage >= totalPages}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none font-bold text-xs flex items-center space-x-1 shadow-2xs cursor-pointer transition-colors"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              {/* Last Page */}
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={validCurrentPage >= totalPages}
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none shadow-2xs cursor-pointer transition-colors"
                title="Last Page"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Volunteer GPS Distance Walked Summary Modal */}
      {selectedDistanceVolunteer && (
        <VolunteerDistanceSummaryModal
          volunteer={selectedDistanceVolunteer}
          allVolunteers={campaignVolunteers}
          onClose={() => setSelectedDistanceVolunteer(null)}
          onSelectVolunteer={(vol) => setSelectedDistanceVolunteer(vol)}
          onNavigateToLiveMap={onSelectVolunteer}
        />
      )}
    </div>
  );
}

export default VolunteerRosterTable;
