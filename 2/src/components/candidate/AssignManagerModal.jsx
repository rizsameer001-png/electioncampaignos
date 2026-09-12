import React, { useState } from 'react';
import {
  X,
  UserCheck,
  Shield,
  Building,
  MapPin,
  CheckSquare,
  Users,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  Search,
  Check,
  Lock,
  Vote,
  Sparkles,
  Info,
  Calendar,
  Layers,
  Award,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { getCampaignManagers } from '../../services/campaignManagerService.js';
import { MANAGER_DESIGNATIONS } from '../../data/campaignManagerData.js';

// Step 4 Delegatable vs Restricted Permissions Definition
const DELEGATABLE_PERMISSIONS = [
  {
    id: 'view_team',
    name: 'View Team',
    description: 'View field team roster, volunteer profiles, and organizational tree',
    category: 'Team Governance'
  },
  {
    id: 'assign_tasks',
    name: 'Assign Tasks',
    description: 'Create, schedule, and assign field operations & canvassing tasks to volunteers',
    category: 'Operations'
  },
  {
    id: 'review_tasks',
    name: 'Review Tasks',
    description: 'Audit task proofs, verify survey submissions, and approve completed fieldwork',
    category: 'Quality Control'
  },
  {
    id: 'monitor_performance',
    name: 'Monitor Performance',
    description: 'Access booth-level metrics, turnout tracking, and volunteer efficiency dashboards',
    category: 'Analytics'
  },
  {
    id: 'view_team_activity',
    name: 'View Team Activity',
    description: 'Track live operational status, telemetry, and ground activity logs',
    category: 'Surveillance'
  }
];

const RESTRICTED_PERMISSIONS = [
  {
    id: 'manage_campaign_budget',
    name: 'Manage Campaign Budget',
    reason: 'Restricted: Financial & expenditure governance requires Super Admin authorization'
  },
  {
    id: 'manage_candidate_profile',
    name: 'Manage Candidate Profile',
    reason: 'Restricted: Candidate manifesto, media assets & profile edits are candidate-exclusive'
  },
  {
    id: 'manage_candidate_approvals',
    name: 'Manage Platform Approvals',
    reason: 'Restricted: Core system credentials & administrative approvals require Super Admin clearance'
  }
];

const ELECTION_TYPES = [
  { id: 'assembly', name: 'Assembly Election (Vidhan Sabha)', code: 'AC', defaultScope: 'Assembly Constituency' },
  { id: 'parliamentary', name: 'Parliamentary Election (Lok Sabha)', code: 'PC', defaultScope: 'Parliamentary Segment' },
  { id: 'municipal', name: 'Municipal Corporation (Nagar Nigam)', code: 'MC', defaultScope: 'Municipal Ward Cluster' }
];

export const AssignManagerModal = ({
  isOpen,
  onClose,
  candidate,
  onAssignManager
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [searchManager, setSearchManager] = useState('');
  const [selectedManagerId, setSelectedManagerId] = useState('');
  
  // Step 2: Election & Campaign
  const [electionType, setElectionType] = useState(candidate?.electionType || 'assembly');
  const [campaignName, setCampaignName] = useState(candidate?.campaignName || `${candidate?.name || 'Candidate'} Official Campaign`);
  
  // Step 3: PC/AC & Scope
  const [constituencyName, setConstituencyName] = useState(candidate?.constituencyName || 'Okhla Assembly Constituency');
  const [scopeType, setScopeType] = useState('wards');
  const [wardSelection, setWardSelection] = useState('Ward 12');
  const [boothRange, setBoothRange] = useState('Booths 101–110');
  const [scopeLabel, setScopeLabel] = useState('Ward 12: Zakir Nagar & Batla House Cluster (Booths 101–110)');
  const [boothsCount, setBoothsCount] = useState(10);
  const [wardsCount, setWardsCount] = useState(1);
  
  // Step 4: Designation & Permissions
  const [designation, setDesignation] = useState('Ground Operations Manager');
  const [purpose, setPurpose] = useState('Field Mobilization, Voter Outreach & Booth Canvassing');
  const [selectedPermissions, setSelectedPermissions] = useState([
    'view_team',
    'assign_tasks',
    'review_tasks',
    'monitor_performance',
    'view_team_activity'
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const allManagers = getCampaignManagers();
  const filteredManagers = allManagers.filter((m) =>
    m.name.toLowerCase().includes(searchManager.toLowerCase()) ||
    m.primaryDesignation?.toLowerCase().includes(searchManager.toLowerCase()) ||
    m.email?.toLowerCase().includes(searchManager.toLowerCase())
  );

  const selectedManager = allManagers.find((m) => m.id === selectedManagerId);

  const handleTogglePermission = (permId) => {
    if (selectedPermissions.includes(permId)) {
      setSelectedPermissions(selectedPermissions.filter((p) => p !== permId));
    } else {
      setSelectedPermissions([...selectedPermissions, permId]);
    }
  };

  const handleScopePreset = (ward, booths, count, label) => {
    setWardSelection(ward);
    setBoothRange(booths);
    setBoothsCount(count);
    setScopeLabel(label);
  };

  const handleSubmitAssignment = async () => {
    if (!selectedManagerId) {
      setCurrentStep(1);
      return;
    }

    setIsSubmitting(true);
    try {
      await onAssignManager({
        managerId: selectedManagerId,
        managerName: selectedManager?.name || 'Campaign Manager',
        electionType,
        electionTypeName: ELECTION_TYPES.find((e) => e.id === electionType)?.name || 'Assembly Election',
        campaignName,
        constituencyName,
        operationalScope: scopeType,
        operationalScopeLabel: scopeLabel,
        operationalScopeDetails: `${wardSelection}, ${boothRange}`,
        boothsCount: Number(boothsCount) || 10,
        wardsCount: Number(wardsCount) || 1,
        designation,
        purpose,
        permissions: selectedPermissions
      });
      onClose();
    } catch (err) {
      console.error('Assignment error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white tracking-tight flex items-center space-x-2">
                <span>Campaign Manager Assignment</span>
                <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 rounded text-[10px] font-bold border border-blue-400/30">
                  Step {currentStep} of 5
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Authorized Candidate Command Workflow for {candidate?.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workflow Step Indicator */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <button
              onClick={() => setCurrentStep(1)}
              className={`flex items-center space-x-1.5 cursor-pointer ${
                currentStep === 1 ? 'text-blue-600 font-black' : currentStep > 1 ? 'text-emerald-700' : 'text-slate-400'
              }`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                currentStep === 1 ? 'bg-blue-600 text-white' : currentStep > 1 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                {currentStep > 1 ? <Check className="w-3 h-3" /> : '1'}
              </span>
              <span className="hidden sm:inline">Manager</span>
            </button>
            <ChevronRight className="w-3 h-3 text-slate-300" />

            <button
              onClick={() => selectedManagerId && setCurrentStep(2)}
              disabled={!selectedManagerId}
              className={`flex items-center space-x-1.5 ${
                !selectedManagerId ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
              } ${
                currentStep === 2 ? 'text-blue-600 font-black' : currentStep > 2 ? 'text-emerald-700' : 'text-slate-400'
              }`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                currentStep === 2 ? 'bg-blue-600 text-white' : currentStep > 2 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                {currentStep > 2 ? <Check className="w-3 h-3" /> : '2'}
              </span>
              <span className="hidden sm:inline">Election & Campaign</span>
            </button>
            <ChevronRight className="w-3 h-3 text-slate-300" />

            <button
              onClick={() => selectedManagerId && setCurrentStep(3)}
              disabled={!selectedManagerId}
              className={`flex items-center space-x-1.5 ${
                !selectedManagerId ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
              } ${
                currentStep === 3 ? 'text-blue-600 font-black' : currentStep > 3 ? 'text-emerald-700' : 'text-slate-400'
              }`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                currentStep === 3 ? 'bg-blue-600 text-white' : currentStep > 3 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                {currentStep > 3 ? <Check className="w-3 h-3" /> : '3'}
              </span>
              <span className="hidden sm:inline">PC / AC & Scope</span>
            </button>
            <ChevronRight className="w-3 h-3 text-slate-300" />

            <button
              onClick={() => selectedManagerId && setCurrentStep(4)}
              disabled={!selectedManagerId}
              className={`flex items-center space-x-1.5 ${
                !selectedManagerId ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
              } ${
                currentStep === 4 ? 'text-blue-600 font-black' : currentStep > 4 ? 'text-emerald-700' : 'text-slate-400'
              }`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                currentStep === 4 ? 'bg-blue-600 text-white' : currentStep > 4 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                {currentStep > 4 ? <Check className="w-3 h-3" /> : '4'}
              </span>
              <span className="hidden sm:inline">Designation & Permissions</span>
            </button>
            <ChevronRight className="w-3 h-3 text-slate-300" />

            <button
              onClick={() => selectedManagerId && setCurrentStep(5)}
              disabled={!selectedManagerId}
              className={`flex items-center space-x-1.5 ${
                !selectedManagerId ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
              } ${
                currentStep === 5 ? 'text-blue-600 font-black' : 'text-slate-400'
              }`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                currentStep === 5 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                5
              </span>
              <span className="hidden sm:inline">Review & Submit</span>
            </button>
          </div>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5 text-xs">
          {/* STEP 1: Select Campaign Manager */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-black text-slate-900">Step 1: Select Registered Campaign Manager</h4>
                  <p className="text-slate-500 text-[11px]">
                    Choose from qualified, verified platform managers without duplicate account creation.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchManager}
                    onChange={(e) => setSearchManager(e.target.value)}
                    placeholder="Search by name or role..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto p-1">
                {filteredManagers.map((mgr) => {
                  const isSelected = selectedManagerId === mgr.id;
                  return (
                    <div
                      key={mgr.id}
                      onClick={() => setSelectedManagerId(mgr.id)}
                      className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-start space-x-3 text-left ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/70 shadow-xs ring-2 ring-blue-500/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/60'
                      }`}
                    >
                      <img
                        src={mgr.avatar}
                        alt={mgr.name}
                        className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <h5 className="font-black text-slate-900 text-xs truncate">{mgr.name}</h5>
                          {isSelected && (
                            <span className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-bold text-blue-600 truncate">{mgr.primaryDesignation}</p>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">{mgr.email}</p>
                        <div className="flex items-center space-x-2 mt-2">
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[9px] font-black uppercase">
                            {mgr.status || 'Active'}
                          </span>
                          <span className="text-[10px] font-bold text-slate-500">
                            {mgr.assignments?.length || 0} active deployments
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: Select Election & Candidate Campaign */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div>
                <h4 className="text-sm font-black text-slate-900">Step 2: Select Election & Candidate Campaign</h4>
                <p className="text-slate-500 text-[11px]">
                  Bind this manager deployment to the authorized election tier and candidate campaign.
                </p>
              </div>

              {/* Candidate Context Card */}
              <div className="p-4 bg-slate-900 rounded-2xl text-white flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400">
                    <Vote className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest block">Authorizing Candidate</span>
                    <h5 className="text-sm font-black">{candidate?.name}</h5>
                    <p className="text-[11px] text-slate-400">{candidate?.party} • {candidate?.constituencyName}</p>
                  </div>
                </div>
                <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-xl font-bold text-[10px] border border-emerald-500/30">
                  Verified Candidate
                </span>
              </div>

              {/* Election Type Display - Locked to Authorized Candidate Scope */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-slate-900">Authorized Election Tier</label>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[10px] font-black uppercase">
                    Locked to Candidate Profile
                  </span>
                </div>
                <div className="p-4 bg-slate-50 border-2 border-blue-600/60 rounded-2xl space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-blue-900 uppercase">
                      {candidate?.constituencyType === 'PC' ? 'Lok Sabha / Parliamentary Segment (PC)' : 'Vidhan Sabha / State Assembly (AC)'}
                    </span>
                    <Check className="w-4 h-4 text-blue-600" />
                  </div>
                  <p className="text-xs font-bold text-slate-800">
                    {candidate?.electionTypeName || (candidate?.constituencyType === 'PC' ? 'Parliamentary General Election' : 'State Legislative Assembly Election')}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Authorized Scope: {candidate?.constituencyName} ({candidate?.state})
                  </p>
                </div>
              </div>

              {/* Campaign Title */}
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-700">Candidate Campaign Title</label>
                <div className="px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-900">
                  {campaignName}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Select PC / AC & Operational Scope */}
          {currentStep === 3 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div>
                <h4 className="text-sm font-black text-slate-900">Step 3: Select PC / AC & Operational Scope</h4>
                <p className="text-slate-500 text-[11px]">
                  Define the specific polling booths, wards, and sector territory this manager will oversee.
                </p>
              </div>

              {/* Constituency Display */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-700">Authorized Constituency (PC / AC) *</label>
                  <div className="px-3.5 py-2.5 bg-slate-100 border border-slate-300 rounded-xl font-black text-slate-900 flex items-center justify-between">
                    <span>{constituencyName}</span>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Locked</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-700">Scope Type</label>
                  <select
                    value={scopeType}
                    onChange={(e) => setScopeType(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="wards">Specific Wards & Booths</option>
                    <option value="zone_cluster">Zone / Sector Cluster</option>
                    <option value="assembly_segment">Assembly Segment (AC)</option>
                    <option value="entire_constituency">Entire Constituency</option>
                  </select>
                </div>
              </div>

              {/* Scope Preset Quick Buttons */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-700">Quick Territory Scope Presets:</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleScopePreset('Ward 12', 'Booths 101–110', 10, 'Ward 12 - Booths 101–110 (Zakir Nagar & Batla House)')}
                    className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-left transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-slate-900 text-xs block">📍 Ward 12, Booths 101–110</span>
                    <span className="text-[10px] text-slate-500">Zakir Nagar Core • 10 Polling Booths</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleScopePreset('Ward 14', 'Booths 121–135', 15, 'Ward 14 - Booths 121–135 (Abul Fazal Enclave & Jamia)')}
                    className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-left transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-slate-900 text-xs block">📍 Ward 14, Booths 121–135</span>
                    <span className="text-[10px] text-slate-500">Abul Fazal Sector • 15 Polling Booths</span>
                  </button>
                </div>
              </div>

              {/* Operational Scope Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-700">Ward Specification</label>
                  <input
                    type="text"
                    value={wardSelection}
                    onChange={(e) => {
                      setWardSelection(e.target.value);
                      setScopeLabel(`${e.target.value}, ${boothRange}`);
                    }}
                    placeholder="e.g., Ward 12"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-700">Polling Booths Range</label>
                  <input
                    type="text"
                    value={boothRange}
                    onChange={(e) => {
                      setBoothRange(e.target.value);
                      setScopeLabel(`${wardSelection}, ${e.target.value}`);
                    }}
                    placeholder="e.g., Booths 101–110"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-slate-700">Operational Scope Label</label>
                <input
                  type="text"
                  value={scopeLabel}
                  onChange={(e) => setScopeLabel(e.target.value)}
                  placeholder="e.g., Ward 12, Booths 101–110"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-700">Booths Count</label>
                  <input
                    type="number"
                    value={boothsCount}
                    onChange={(e) => setBoothsCount(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-700">Wards Count</label>
                  <input
                    type="number"
                    value={wardsCount}
                    onChange={(e) => setWardsCount(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Select Designation & Permissions */}
          {currentStep === 4 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div>
                <h4 className="text-sm font-black text-slate-900">Step 4: Select Designation & Candidate-Delegatable Permissions</h4>
                <p className="text-slate-500 text-[11px]">
                  Only Super Admin authorized operational permissions can be delegated to Campaign Managers.
                </p>
              </div>

              {/* Designation Selector */}
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-900">Campaign Manager Designation *</label>
                <select
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-black text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="Ground Operations Manager">Ground Operations Manager</option>
                  <option value="Zonal Campaign Incharge">Zonal Campaign Incharge</option>
                  <option value="Constituency Coordinator">Constituency Coordinator</option>
                  <option value="Ward Operations Lead">Ward Operations Lead</option>
                  <option value="Booth Network Director">Booth Network Director</option>
                  <option value="Voter Outreach Incharge">Voter Outreach Incharge</option>
                  <option value="Ground Survey Lead">Ground Survey Lead</option>
                  <option value="Senior Campaign Strategist">Senior Campaign Strategist</option>
                </select>
              </div>

              {/* Delegatable Permissions Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-black text-slate-900 text-xs flex items-center space-x-1.5">
                    <Shield className="w-4 h-4 text-emerald-600" />
                    <span>Candidate-Delegatable Permissions (Authorized by Super Admin)</span>
                  </label>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    {selectedPermissions.length} / {DELEGATABLE_PERMISSIONS.length} Enabled
                  </span>
                </div>

                <div className="space-y-2">
                  {DELEGATABLE_PERMISSIONS.map((perm) => {
                    const isChecked = selectedPermissions.includes(perm.id);
                    return (
                      <div
                        key={perm.id}
                        onClick={() => handleTogglePermission(perm.id)}
                        className={`p-3 rounded-2xl border-2 transition-all cursor-pointer flex items-start space-x-3 ${
                          isChecked
                            ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-bold'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className={`w-4 h-4 rounded-md mt-0.5 flex items-center justify-center border ${
                          isChecked ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 bg-white'
                        }`}>
                          {isChecked && <Check className="w-3 h-3" />}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black">{perm.name}</span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-slate-100 text-slate-600">
                              {perm.category}
                            </span>
                          </div>
                          <p className="text-[11px] font-normal text-slate-500 mt-0.5">{perm.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Prohibited Permissions Section */}
              <div className="p-3.5 bg-slate-100 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-center space-x-2 text-slate-800 font-bold">
                  <Lock className="w-4 h-4 text-slate-500" />
                  <span>Restricted Permissions (Cannot be delegated by Candidate)</span>
                </div>
                <div className="space-y-1.5">
                  {RESTRICTED_PERMISSIONS.map((rp) => (
                    <div key={rp.id} className="flex items-center justify-between text-[11px] p-2 bg-white/70 rounded-xl border border-slate-200/80 text-slate-500">
                      <span className="font-bold line-through text-slate-400">{rp.name}</span>
                      <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        Requires Super Admin Clearance
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Review & Submit */}
          {currentStep === 5 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div>
                <h4 className="text-sm font-black text-slate-900">Step 5: Review & Submit Assignment</h4>
                <p className="text-slate-500 text-[11px]">
                  Verify the manager assignment contract. Submitting will register this deployment in the immutable audit trail.
                </p>
              </div>

              {/* Executive Contract Summary Card */}
              <div className="bg-slate-950 text-white rounded-3xl p-5 border border-slate-800 space-y-4 shadow-xl">
                {/* Header Summary */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center space-x-3">
                    <img
                      src={selectedManager?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'}
                      alt={selectedManager?.name}
                      className="w-12 h-12 rounded-2xl object-cover border-2 border-blue-500"
                    />
                    <div>
                      <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">Assigned Campaign Manager</span>
                      <h4 className="text-base font-black text-white">{selectedManager?.name}</h4>
                      <p className="text-xs text-blue-400 font-bold">{designation}</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-blue-600/30 text-blue-300 rounded-xl text-[10px] font-bold border border-blue-500/40">
                    Ready for Deployment
                  </span>
                </div>

                {/* Assignment Contract Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-slate-900 rounded-2xl border border-slate-800">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Candidate</span>
                    <strong className="text-slate-100 block truncate">{candidate?.name}</strong>
                    <span className="text-[10px] text-slate-400">{candidate?.party}</span>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-2xl border border-slate-800">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Election Tier</span>
                    <strong className="text-slate-100 block truncate">{ELECTION_TYPES.find(e => e.id === electionType)?.name || 'Assembly Election'}</strong>
                    <span className="text-[10px] text-slate-400">{campaignName}</span>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-2xl border border-slate-800">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Constituency</span>
                    <strong className="text-slate-100 block truncate">{constituencyName}</strong>
                    <span className="text-[10px] text-slate-400">Locked Boundary</span>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-2xl border border-slate-800 col-span-2 sm:col-span-2">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Operational Scope</span>
                    <strong className="text-slate-100 block">{scopeLabel}</strong>
                    <span className="text-[10px] text-blue-400 font-medium">{wardSelection} • {boothRange}</span>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-2xl border border-slate-800">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Coverage</span>
                    <strong className="text-slate-100 block">{boothsCount} Booths</strong>
                    <span className="text-[10px] text-slate-400">{wardsCount} Wards</span>
                  </div>
                </div>

                {/* Delegated Permissions Chips */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Delegated Authority Permissions</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedPermissions.map((p) => {
                      const item = DELEGATABLE_PERMISSIONS.find((d) => d.id === p);
                      return (
                        <span
                          key={p}
                          className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 rounded-lg text-[10px] font-bold border border-emerald-500/30 flex items-center space-x-1"
                        >
                          <Check className="w-2.5 h-2.5" />
                          <span>{item?.name || p}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Security Audit Badge */}
                <div className="p-2.5 bg-blue-950/60 rounded-xl border border-blue-800/60 flex items-center space-x-2 text-[10px] text-blue-200">
                  <Shield className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>
                    Cryptographic multi-tenant assignment logged to the Election OS Security Audit Trail with candidate actor signature.
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="px-6 py-3.5 border-t border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (currentStep > 1) {
                setCurrentStep(currentStep - 1);
              } else {
                onClose();
              }
            }}
            className="px-4 py-2 text-slate-600 hover:text-slate-900 font-bold text-xs rounded-xl hover:bg-slate-200/60 transition-colors flex items-center space-x-1 cursor-pointer"
          >
            {currentStep === 1 ? 'Cancel' : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </>
            )}
          </button>

          <div className="flex items-center space-x-2">
            {currentStep < 5 ? (
              <button
                type="button"
                onClick={() => {
                  if (currentStep === 1 && !selectedManagerId) {
                    alert('Please select an existing Campaign Manager from the roster.');
                    return;
                  }
                  setCurrentStep(currentStep + 1);
                }}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer active:scale-95"
              >
                <span>Continue to Step {currentStep + 1}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmitAssignment}
                disabled={isSubmitting}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs transition-all shadow-md flex items-center space-x-2 cursor-pointer active:scale-95 disabled:opacity-50"
              >
                <UserCheck className="w-4 h-4" />
                <span>{isSubmitting ? 'Deploying Assignment...' : 'Submit & Issue Manager Authority'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
