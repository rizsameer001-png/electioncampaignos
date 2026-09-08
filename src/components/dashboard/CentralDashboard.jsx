import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  BarChart3,
  Users,
  Footprints,
  Calendar,
  Layers,
  Sparkles,
  Download,
  Filter,
  RefreshCw,
  Clock,
  MapPin,
  CheckCircle2,
  TrendingUp,
  Radio,
  FileText,
  Plus,
  Target,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { KpiMetricCards } from './kpi/KpiMetricCards.jsx';
import { VolunteerSignupsSection } from './kpi/VolunteerSignupsSection.jsx';
import { VoterOutreachSection } from './kpi/VoterOutreachSection.jsx';
import { CampaignEventsSection } from './kpi/CampaignEventsSection.jsx';
import {
  LogOutreachModal,
  RegisterVolunteerModal,
  ScheduleEventModal,
  ExportKpiModal
} from './kpi/KpiActionModals.jsx';
import { INITIAL_KPI_SUMMARY } from '../../data/campaignKpiData.js';

export const CentralDashboard = ({
  candidate: propCandidate,
  constituency: propConstituency,
  onNavigateTab
}) => {
  const { currentUser } = useAuth();
  const { addToast } = useToast ? useToast() : { addToast: () => {} };

  // Candidate identity fallback
  const candidate = propCandidate || {
    name: currentUser?.name || 'Dr. Ananya Verma',
    party: currentUser?.party || 'Aam Aadmi Party (AAP)',
    partyShort: 'AAP',
    constituencyName: currentUser?.constituencyName || 'Varanasi',
    state: currentUser?.state || 'Uttar Pradesh',
    electionType: 'lok_sabha',
    profilePhotoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80'
  };

  const constituency = propConstituency || {
    name: candidate.constituencyName || 'Varanasi',
    state: candidate.state || 'Uttar Pradesh',
    totalBooths: 384,
    voterCount: 284000
  };

  // State
  const [kpiSummary, setKpiSummary] = useState(INITIAL_KPI_SUMMARY);
  const [activeSection, setActiveSection] = useState('all'); // 'all', 'volunteers', 'outreach', 'events'
  const [timeHorizon, setTimeHorizon] = useState('7d'); // 'today', '7d', '30d', 'all'
  const [selectedZone, setSelectedZone] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState('Just now');

  // Modals
  const [isLogOutreachOpen, setIsLogOutreachOpen] = useState(false);
  const [isRegisterVolunteerOpen, setIsRegisterVolunteerOpen] = useState(false);
  const [isScheduleEventOpen, setIsScheduleEventOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Manual refresh action
  const handleRefreshData = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setLastRefreshedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      if (addToast) {
        addToast('High-level campaign KPIs synchronized with latest ground telemetry.', 'success');
      }
    }, 600);
  };

  // Handle Save New Volunteer
  const handleSaveVolunteer = (newVol) => {
    setKpiSummary((prev) => {
      const updatedTotal = prev.volunteers.totalRegistered + 1;
      const updatedWeek = prev.volunteers.newThisWeek + 1;
      return {
        ...prev,
        volunteers: {
          ...prev.volunteers,
          totalRegistered: updatedTotal,
          newThisWeek: updatedWeek,
          boothAssignedCount: prev.volunteers.boothAssignedCount + 1
        }
      };
    });
    if (addToast) {
      addToast(`Volunteer ${newVol.name} registered and assigned to ${newVol.ward}.`, 'success');
    }
  };

  // Handle Save Voter Outreach
  const handleSaveOutreach = (data) => {
    setKpiSummary((prev) => {
      const newContacted = prev.voterOutreach.totalContacted + data.contactedCount;
      const newPct = Math.min(100, Math.round((newContacted / prev.voterOutreach.targetGoal) * 100));
      return {
        ...prev,
        voterOutreach: {
          ...prev.voterOutreach,
          totalContacted: newContacted,
          contactedThisWeek: prev.voterOutreach.contactedThisWeek + data.contactedCount,
          percentCompleted: newPct
        }
      };
    });
    if (addToast) {
      addToast(`Logged ${data.contactedCount} voter contacts for ${data.ward}.`, 'success');
    }
  };

  // Handle Schedule Event
  const handleSaveEvent = (newEvent) => {
    setKpiSummary((prev) => {
      return {
        ...prev,
        events: {
          ...prev.events,
          totalScheduled: prev.events.totalScheduled + 1,
          upcomingCount: prev.events.upcomingCount + 1
        }
      };
    });
    if (addToast) {
      addToast(`Campaign program "${newEvent.title}" scheduled for ${newEvent.date}.`, 'success');
    }
  };

  return (
    <div className="space-y-6 pb-12" id="central-campaign-dashboard-root">
      {/* 1. Executive Title & Live Telemetry Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Central Campaign KPI Dashboard
              </h1>
              <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Live Ground Telemetry</span>
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-500">
              High-level strategic metrics: volunteer recruitment velocity, voter outreach saturation, and event execution timeline for{' '}
              <strong className="text-slate-800">{candidate.name}</strong> ({candidate.constituencyName})
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsExportModalOpen(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs cursor-pointer"
              id="btn-export-kpi-brief"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Export KPI Brief</span>
            </button>

            <button
              onClick={() => setIsLogOutreachOpen(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              id="btn-header-log-outreach"
            >
              <Footprints className="w-3.5 h-3.5" />
              <span>Log Outreach</span>
            </button>

            <button
              onClick={() => setIsRegisterVolunteerOpen(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              id="btn-header-add-volunteer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>New Volunteer</span>
            </button>

            <button
              onClick={() => setIsScheduleEventOpen(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              id="btn-header-schedule-event"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Schedule Event</span>
            </button>
          </div>
        </div>

        {/* Sub-bar: Filter Horizon & Geographical Scope */}
        <div className="pt-4 border-t border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px]">
              Time Horizon:
            </span>
            <div className="flex items-center bg-slate-100 p-1 rounded-xl font-semibold">
              {[
                { id: 'today', label: 'Today' },
                { id: '7d', label: 'Last 7 Days' },
                { id: '30d', label: 'Last 30 Days' },
                { id: 'all', label: 'Full Campaign' }
              ].map((h) => (
                <button
                  key={h.id}
                  onClick={() => setTimeHorizon(h.id)}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                    timeHorizon === h.id
                      ? 'bg-white text-blue-700 shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>

            <span className="text-slate-300 mx-1 hidden sm:inline">|</span>

            <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px]">
              Zone:
            </span>
            <select
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              className="px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="all">All Assembly Segments ({constituency.totalBooths} Booths)</option>
              <option value="urban_core">Urban Core & Heritage Wards (142 Booths)</option>
              <option value="commercial">Commercial Market Cluster (98 Booths)</option>
              <option value="rural_industrial">Rural & Artisan Belt (144 Booths)</option>
            </select>
          </div>

          <div className="flex items-center space-x-3 text-slate-500">
            <span className="text-[11px]">
              Updated: <strong className="text-slate-700">{lastRefreshedAt}</strong>
            </span>
            <button
              onClick={handleRefreshData}
              disabled={isRefreshing}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 transition-all text-slate-600 cursor-pointer"
              title="Refresh Telemetry Sync"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Top-Level Executive KPI Summary Metric Cards */}
      <KpiMetricCards
        kpiSummary={kpiSummary}
        activeSection={activeSection}
        onSelectSection={(secId) => {
          setActiveSection((prev) => (prev === secId ? 'all' : secId));
        }}
      />

      {/* 3. Section Navigation Tabs */}
      <div className="flex items-center space-x-2 bg-slate-200/70 p-1.5 rounded-2xl w-full sm:w-auto overflow-x-auto text-xs font-bold">
        <button
          onClick={() => setActiveSection('all')}
          className={`px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center space-x-2 ${
            activeSection === 'all'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Complete Overview (All KPIs)</span>
        </button>

        <button
          onClick={() => setActiveSection('volunteers')}
          className={`px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center space-x-2 ${
            activeSection === 'volunteers'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Volunteer Sign-Ups ({kpiSummary.volunteers.totalRegistered.toLocaleString()})</span>
        </button>

        <button
          onClick={() => setActiveSection('outreach')}
          className={`px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center space-x-2 ${
            activeSection === 'outreach'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Footprints className="w-4 h-4" />
          <span>Voter Outreach ({kpiSummary.voterOutreach.percentCompleted}%)</span>
        </button>

        <button
          onClick={() => setActiveSection('events')}
          className={`px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center space-x-2 ${
            activeSection === 'events'
              ? 'bg-purple-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Campaign Events ({kpiSummary.events.completedCount}/{kpiSummary.events.totalScheduled})</span>
        </button>
      </div>

      {/* 4. Deep-Dive KPI Modules Rendering */}
      {(activeSection === 'all' || activeSection === 'volunteers') && (
        <VolunteerSignupsSection
          timeRange={timeHorizon === '30d' ? '30d' : timeHorizon === 'all' ? '30d' : '7d'}
          onOpenRegisterModal={() => setIsRegisterVolunteerOpen(true)}
        />
      )}

      {(activeSection === 'all' || activeSection === 'outreach') && (
        <VoterOutreachSection
          onOpenLogOutreachModal={() => setIsLogOutreachOpen(true)}
        />
      )}

      {(activeSection === 'all' || activeSection === 'events') && (
        <CampaignEventsSection
          onOpenScheduleEventModal={() => setIsScheduleEventOpen(true)}
        />
      )}

      {/* Action Modals */}
      <LogOutreachModal
        isOpen={isLogOutreachOpen}
        onClose={() => setIsLogOutreachOpen(false)}
        onSave={handleSaveOutreach}
      />

      <RegisterVolunteerModal
        isOpen={isRegisterVolunteerOpen}
        onClose={() => setIsRegisterVolunteerOpen(false)}
        onSave={handleSaveVolunteer}
      />

      <ScheduleEventModal
        isOpen={isScheduleEventOpen}
        onClose={() => setIsScheduleEventOpen(false)}
        onSave={handleSaveEvent}
      />

      <ExportKpiModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        kpiSummary={kpiSummary}
        candidate={candidate}
      />
    </div>
  );
};

export default CentralDashboard;
