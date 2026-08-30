import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Flag,
  UserCheck,
  MapPin,
  Users,
  Layers,
  HeartHandshake,
  Target,
  DollarSign,
  Calendar,
  Megaphone,
  Save,
  Check,
  AlertCircle,
  HelpCircle
} from 'lucide-react';
import { CAMPAIGN_SETUP_WIZARD_STEPS } from '../../data/campaignAdminData.js';

export const CampaignSetupWizard = ({ campaign, onUpdateCampaign, onNavigateTab }) => {
  const [activeStepId, setActiveStepId] = useState(9); // Default to first incomplete step (e.g., Step 9 Programs / Step 10 Communication)
  const [formData, setFormData] = useState({
    campaignName: campaign.campaignName || '2026 Assembly Election',
    electionYear: campaign.electionYear || '2026',
    electionType: campaign.electionType || 'Vidhan Sabha (Assembly Election)',
    candidateName: campaign.candidate?.name || 'Aftab Ahmad',
    candidateParty: campaign.candidate?.party || 'Janata Democratic Alliance',
    constituencyName: campaign.constituency?.name || 'Okhla',
    totalBooths: campaign.constituency?.totalBooths || 180,
    registeredVoters: campaign.constituency?.registeredVoters || 278500,
    targetVotes: campaign.constituency?.targetVotes || 145000,
    volunteersCount: campaign.metrics?.volunteersCount || 324,
    budgetTotal: campaign.metrics?.budgetTotal || 5000000,
    whatsappChannelActive: true,
    smsGatewayConfigured: false,
    selectedManagerZone: 'South Zone'
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  // Map step icon strings to components
  const getStepIcon = (iconName) => {
    switch (iconName) {
      case 'Flag': return <Flag className="w-4 h-4" />;
      case 'UserCheck': return <UserCheck className="w-4 h-4" />;
      case 'MapPin': return <MapPin className="w-4 h-4" />;
      case 'Users': return <Users className="w-4 h-4" />;
      case 'Layers': return <Layers className="w-4 h-4" />;
      case 'HeartHandshake': return <HeartHandshake className="w-4 h-4" />;
      case 'Target': return <Target className="w-4 h-4" />;
      case 'DollarSign': return <DollarSign className="w-4 h-4" />;
      case 'Calendar': return <Calendar className="w-4 h-4" />;
      case 'Megaphone': return <Megaphone className="w-4 h-4" />;
      default: return <Sparkles className="w-4 h-4" />;
    }
  };

  // Steps status lookup
  const getStepStatus = (id) => {
    const found = campaign.setupSteps?.find((s) => s.id === id);
    return found?.status || (id <= 8 ? 'completed' : id === 9 ? 'in_progress' : 'pending');
  };

  // Calculate dynamic progress
  const completedCount = campaign.setupSteps?.filter((s) => s.status === 'completed')?.length || 8;
  const progressPercent = Math.round((completedCount / CAMPAIGN_SETUP_WIZARD_STEPS.length) * 100);

  const handleNextStep = () => {
    if (activeStepId < 10) {
      setActiveStepId((prev) => prev + 1);
    }
  };

  const handlePrevStep = () => {
    if (activeStepId > 1) {
      setActiveStepId((prev) => prev - 1);
    }
  };

  const handleSaveStep = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header with Setup Progress Gauge */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Campaign Preparation Engine</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">Zero Data Duplication</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Setup Wizard</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure essential campaign building blocks. The system auto-links candidate, constituency, team, and booth data.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/80 shrink-0">
            <div className="text-right">
              <div className="text-[11px] font-bold text-slate-500">Setup Status</div>
              <div className="text-lg font-black text-blue-600">Setup Complete: {progressPercent}%</div>
            </div>
            <button
              onClick={() => setActiveStepId(9)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
            >
              <span>Continue Setup</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Global Progress Bar */}
        <div className="space-y-1.5">
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-400 font-medium">
            <span>{completedCount} of 10 steps completed</span>
            <span>2 remaining configuration tasks</span>
          </div>
        </div>
      </div>

      {/* 10-Step Interactive Stepper Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {CAMPAIGN_SETUP_WIZARD_STEPS.map((step) => {
          const status = getStepStatus(step.id);
          const isSelected = activeStepId === step.id;

          return (
            <button
              key={step.id}
              onClick={() => setActiveStepId(step.id)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                  : status === 'completed'
                  ? 'bg-white border-slate-200 hover:border-emerald-300'
                  : 'bg-slate-50/70 border-slate-200 opacity-80 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`p-1.5 rounded-lg ${
                    status === 'completed'
                      ? 'bg-emerald-100 text-emerald-700'
                      : isSelected
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {getStepIcon(step.icon)}
                </span>

                {status === 'completed' ? (
                  <span className="text-[11px] font-bold text-emerald-600 flex items-center space-x-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Done</span>
                  </span>
                ) : status === 'in_progress' ? (
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded">
                    Active
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400 font-bold">Pending</span>
                )}
              </div>

              <div className="mt-2">
                <div className={`text-xs font-black ${isSelected ? 'text-blue-900' : 'text-slate-800'}`}>
                  {step.label}
                </div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5" title={step.description}>
                  {step.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Step Workspace Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-black text-sm">
              {activeStepId}
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-base sm:text-lg">
                {CAMPAIGN_SETUP_WIZARD_STEPS.find((s) => s.id === activeStepId)?.label}
              </h3>
              <p className="text-xs text-slate-500">
                {CAMPAIGN_SETUP_WIZARD_STEPS.find((s) => s.id === activeStepId)?.description}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleSaveStep}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
            >
              {savedSuccess ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
              <span>{savedSuccess ? 'Saved!' : 'Save Step'}</span>
            </button>
          </div>
        </div>

        {/* Step-specific Form Content */}
        {activeStepId === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Campaign Name</label>
              <input
                type="text"
                value={formData.campaignName}
                onChange={(e) => setFormData({ ...formData, campaignName: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Election Type</label>
              <input
                type="text"
                disabled
                value={formData.electionType}
                className="w-full bg-slate-100 border border-slate-200 rounded-xl p-2.5 text-slate-600 font-bold cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Election Year</label>
              <input
                type="text"
                value={formData.electionYear}
                onChange={(e) => setFormData({ ...formData, electionYear: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Target Winning Votes</label>
              <input
                type="number"
                value={formData.targetVotes}
                onChange={(e) => setFormData({ ...formData, targetVotes: Number(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
              />
            </div>
          </div>
        )}

        {activeStepId === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 col-span-1 sm:col-span-2 flex items-center space-x-3">
              <img
                src={campaign.candidate?.avatar}
                alt={campaign.candidate?.name}
                className="w-12 h-12 rounded-xl object-cover border border-slate-300"
              />
              <div>
                <div className="font-black text-slate-900 text-sm">{campaign.candidate?.name}</div>
                <div className="text-slate-500">{campaign.candidate?.party} • {campaign.candidate?.designation}</div>
              </div>
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Candidate Official Phone</label>
              <input
                type="text"
                value={campaign.candidate?.phone}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                readOnly
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Nomination Status</label>
              <div className="p-2.5 bg-emerald-50 text-emerald-800 font-bold rounded-xl border border-emerald-200">
                ✓ Verified Form 2A on file
              </div>
            </div>
          </div>
        )}

        {activeStepId === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 col-span-1 sm:col-span-3">
              <div className="font-black text-slate-900 text-sm">{campaign.constituency?.fullName}</div>
              <div className="text-slate-500 mt-0.5">{campaign.constituency?.state} • 6 Wards • 4 Zonal Clusters</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-bold">Total Booths</div>
              <div className="text-lg font-black text-slate-900 mt-1">{campaign.constituency?.totalBooths}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-bold">Covered Booths</div>
              <div className="text-lg font-black text-emerald-600 mt-1">{campaign.constituency?.coveredBooths}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-bold">Registered Electors</div>
              <div className="text-lg font-black text-blue-600 mt-1">{campaign.constituency?.registeredVoters?.toLocaleString()}</div>
            </div>
          </div>
        )}

        {activeStepId === 4 && (
          <div className="space-y-3 text-xs">
            <div className="font-bold text-slate-800">8 Campaign Managers Mapped to Operational Zones:</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {campaign.managersList?.map((mgr) => (
                <div key={mgr.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900">{mgr.name}</div>
                    <div className="text-[11px] text-slate-500">{mgr.role} • {mgr.zone}</div>
                  </div>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]">
                    {mgr.booths} Booths
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeStepId === 5 && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <div className="font-bold text-emerald-800">Active Booths</div>
                <div className="text-xl font-black text-emerald-700 mt-1">120</div>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                <div className="font-bold text-amber-800">Weak Booths</div>
                <div className="text-xl font-black text-amber-700 mt-1">25</div>
              </div>
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
                <div className="font-bold text-rose-800">Inactive Booths</div>
                <div className="text-xl font-black text-rose-700 mt-1">35</div>
              </div>
            </div>
            <p className="text-slate-500 text-[11px]">
              Admin action: 35 inactive booths in Madanpur Khadar need assigned booth captains before polling phase.
            </p>
          </div>
        )}

        {activeStepId === 6 && (
          <div className="space-y-3 text-xs">
            <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-xl flex items-center justify-between">
              <div>
                <div className="text-sm font-black text-indigo-900">324 Active Volunteers Verified</div>
                <div className="text-slate-600 mt-0.5">All volunteers authenticated with OTP phone validation.</div>
              </div>
              <button
                onClick={() => onNavigateTab('team')}
                className="px-3 py-1.5 bg-indigo-600 text-white font-bold rounded-lg cursor-pointer"
              >
                View Roster
              </button>
            </div>
          </div>
        )}

        {activeStepId === 7 && (
          <div className="space-y-3 text-xs">
            <div className="font-bold text-slate-800">Active Strategic Targets:</div>
            <div className="space-y-2">
              {campaign.objectives?.map((obj) => (
                <div key={obj.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900">{obj.title}</span>
                    <span className="text-slate-500 ml-2">Target: {obj.target} (Current: {obj.current})</span>
                  </div>
                  <span className="font-black text-blue-600">{obj.progress}%</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeStepId === 8 && (
          <div className="space-y-3 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
              <div>
                <div className="text-sm font-black text-slate-900">ECI Statutory Expenditure Limit: ₹50,00,000</div>
                <div className="text-slate-500 mt-0.5">Current spend: ₹36,00,000 (72% utilized) • Form 26 compliant</div>
              </div>
              <span className="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-lg font-bold">
                72% Cap
              </span>
            </div>
          </div>
        )}

        {activeStepId === 9 && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-800">Configure Campaign Programs & Activities</div>
              <span className="text-blue-600 font-bold">15 of 23 Events Completed</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {campaign.programs?.slice(0, 4).map((prog) => (
                <div key={prog.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="font-bold text-slate-900">{prog.name}</div>
                  <div className="text-slate-500 mt-0.5">{prog.type} • {prog.date} at {prog.time}</div>
                  <div className="text-[11px] text-blue-600 font-semibold mt-1">Expected: {prog.expectedParticipants} attendees</div>
                </div>
              ))}
            </div>
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 font-medium">
              Upcoming: Mega Public Rally & Manifesto Launch at DDA Ground, Jasola.
            </div>
          </div>
        )}

        {activeStepId === 10 && (
          <div className="space-y-4 text-xs">
            <div className="font-bold text-slate-800">Voter Communication & Broadcast Setup</div>
            <div className="space-y-2.5">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">WhatsApp Voter Connect Channel</div>
                  <div className="text-slate-500 text-[11px]">Official candidate verified green badge broadcast number</div>
                </div>
                <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-lg">Connected</span>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">SMS Gateway / IVR Broadcast</div>
                  <div className="text-slate-500 text-[11px]">DLT registered campaign sender ID (OKHLA-JDA)</div>
                </div>
                <button
                  onClick={() => setFormData({ ...formData, smsGatewayConfigured: true })}
                  className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  {formData.smsGatewayConfigured ? '✓ Configured' : 'Activate Gateway'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step Navigation Bottom Bar */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <button
            onClick={handlePrevStep}
            disabled={activeStepId === 1}
            className="px-4 py-2 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors flex items-center space-x-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Previous Step</span>
          </button>

          <div className="text-xs text-slate-400 font-medium">
            Step {activeStepId} of 10
          </div>

          <button
            onClick={handleNextStep}
            disabled={activeStepId === 10}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors flex items-center space-x-1.5 shadow-xs"
          >
            <span>Next Step</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
