import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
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
  Loader2
} from 'lucide-react';
import { CAMPAIGN_SETUP_WIZARD_STEPS } from '../../data/campaignAdminData.js';

function buildFormState(campaign) {
  return {
    campaignName: campaign?.campaignName || campaign?.title || '',
    slogan: campaign?.slogan || '',
    electionYear: campaign?.electionYear !== undefined && campaign?.electionYear !== null ? String(campaign.electionYear) : '',
    electionType: campaign?.electionType || '',
    candidateName: campaign?.candidate?.name || '',
    candidateParty: campaign?.candidate?.party || '',
    constituencyName: campaign?.constituency?.name || '',
    totalBooths: campaign?.constituency?.totalBooths ?? 0,
    registeredVoters: campaign?.constituency?.registeredVoters ?? 0,
    targetVotes: campaign?.constituency?.targetVotes !== undefined && campaign?.constituency?.targetVotes !== null
      ? String(campaign.constituency.targetVotes)
      : '0'
  };
}

export const CampaignSetupWizard = ({ campaign = {}, onUpdateCampaign, onNavigateTab }) => {
  const [activeStepId, setActiveStepId] = useState(1);
  const [formData, setFormData] = useState(() => buildFormState(campaign));

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [validationError, setValidationError] = useState(null);
  const [localObjectives, setLocalObjectives] = useState(() => Array.isArray(campaign?.objectives) ? campaign.objectives : []);
  const [newObjTitle, setNewObjTitle] = useState('');
  const [newObjTarget, setNewObjTarget] = useState('');

  // Reinitialize form state whenever the selected candidate or persisted campaign record changes
  useEffect(() => {
    setFormData(buildFormState(campaign));
    setLocalObjectives(Array.isArray(campaign?.objectives) ? campaign.objectives : []);
    setSavedSuccess(false);
    setSaveError(null);
    setValidationError(null);
    setIsSaving(false);
  }, [
    campaign?.candidate?.id,
    campaign?.dbId,
    campaign?.id,
    campaign?.campaignName,
    campaign?.title,
    campaign?.slogan,
    campaign?.electionYear,
    campaign?.constituency?.targetVotes,
    campaign?.objectives
  ]);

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

  // Steps status lookup strictly from persisted server setupSteps
  const getStepStatus = (id) => {
    const found = campaign?.setupSteps?.find((s) => s.id === id);
    return found?.status || 'pending';
  };

  // Calculate dynamic progress strictly from server setupSteps
  const completedCount = campaign?.setupSteps?.filter((s) => s.status === 'completed')?.length ?? 0;
  const remainingCount = Math.max(0, CAMPAIGN_SETUP_WIZARD_STEPS.length - completedCount);
  const progressPercent = Math.round((completedCount / CAMPAIGN_SETUP_WIZARD_STEPS.length) * 100);

  const handleNextStep = () => {
    if (activeStepId < CAMPAIGN_SETUP_WIZARD_STEPS.length) {
      setActiveStepId((prev) => prev + 1);
    }
  };

  const handlePrevStep = () => {
    if (activeStepId > 1) {
      setActiveStepId((prev) => prev - 1);
    }
  };

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (savedSuccess) setSavedSuccess(false);
    if (saveError) setSaveError(null);
    if (validationError) setValidationError(null);
  };

  const handleSaveStep = async () => {
    if (isSaving) return;

    const trimmedName = String(formData.campaignName || '').trim();
    const parsedYear = Number(formData.electionYear);
    const parsedTargetVotes = Number(formData.targetVotes);

    if (!trimmedName || trimmedName.length > 255) {
      setValidationError('Campaign Name is required (1–255 characters).');
      setSavedSuccess(false);
      return;
    }
    if (!Number.isInteger(parsedYear) || parsedYear < 1950 || parsedYear > 2100) {
      setValidationError('Election Year must be a valid 4-digit year between 1950 and 2100.');
      setSavedSuccess(false);
      return;
    }
    if (!Number.isInteger(parsedTargetVotes) || parsedTargetVotes < 0 || parsedTargetVotes > 100000000) {
      setValidationError('Target Winning Votes must be a valid non-negative integer.');
      setSavedSuccess(false);
      return;
    }

    setValidationError(null);
    setSaveError(null);
    setSavedSuccess(false);
    setIsSaving(true);

    try {
      if (!onUpdateCampaign) {
        throw new Error('Save handler is not configured.');
      }
      const res = await onUpdateCampaign({
        campaignName: trimmedName,
        slogan: String(formData.slogan || '').trim(),
        electionYear: parsedYear,
        targetVotes: parsedTargetVotes
      });
      if (!res || res.success !== true) {
        throw new Error(res?.error || 'Server did not confirm database persistence.');
      }
      if (res.campaign) {
        setFormData((prev) => ({
          ...prev,
          campaignName: res.campaign.campaignName ?? trimmedName,
          slogan: res.campaign.slogan ?? String(formData.slogan || '').trim(),
          electionYear: res.campaign.electionYear !== undefined ? String(res.campaign.electionYear) : String(parsedYear),
          targetVotes: res.campaign.targetVotes !== undefined ? String(res.campaign.targetVotes) : String(parsedTargetVotes),
          registeredVoters: res.campaign.registeredVoters ?? prev.registeredVoters
        }));
      }
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      setSavedSuccess(false);
      setSaveError(err?.message || 'Failed to persist campaign setup changes to PostgreSQL.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveObjectives = async (nextObjectives) => {
    if (!onUpdateCampaign || isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const res = await onUpdateCampaign({ objectives: nextObjectives });
      if (!res || res.success !== true) {
        throw new Error(res?.error || 'Failed to persist campaign objectives.');
      }
      setLocalObjectives(nextObjectives);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (err) {
      setSaveError(err?.message || 'Failed to save objectives.');
    } finally {
      setIsSaving(false);
    }
  };

  // Authoritative PostgreSQL-backed figures (with honest zero/unavailable defaults)
  const managersList = Array.isArray(campaign?.managersList) ? campaign.managersList : [];
  const totalBooths = campaign?.constituency?.totalBooths ?? 0;
  const coveredBooths = campaign?.constituency?.coveredBooths ?? 0;
  const activeBooths = campaign?.boothBreakdown?.active ?? 0;
  const weakBooths = campaign?.boothBreakdown?.weak ?? 0;
  const inactiveBooths = campaign?.boothBreakdown?.inactive ?? 0;
  const volunteersCount = campaign?.metrics?.volunteersCount ?? 0;
  const objectives = Array.isArray(campaign?.objectives) ? campaign.objectives : [];
  const budgetTotal = Number(campaign?.metrics?.budgetTotal ?? 0);
  const budgetSpent = Number(campaign?.metrics?.budgetSpent ?? 0);
  const budgetUtilizedPercent = Number(campaign?.metrics?.budgetUtilizedPercent ?? 0);
  const currency = campaign?.metrics?.currency || '₹';
  const programs = Array.isArray(campaign?.programs) ? campaign.programs : [];
  const programsCompleted = Number(campaign?.metrics?.programsCompleted ?? 0);
  const programsTotal = Number(campaign?.metrics?.programsTotal ?? 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header with Setup Progress Gauge */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Campaign Preparation Engine</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">PostgreSQL Authoritative</span>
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
              onClick={() => {
                const nextPending = CAMPAIGN_SETUP_WIZARD_STEPS.find((s) => getStepStatus(s.id) !== 'completed');
                setActiveStepId(nextPending ? nextPending.id : 1);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
            >
              <span>{remainingCount > 0 ? 'Continue Setup' : 'Review Setup'}</span>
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
            <span>{completedCount} of {CAMPAIGN_SETUP_WIZARD_STEPS.length} steps completed</span>
            <span>{remainingCount} remaining configuration {remainingCount === 1 ? 'task' : 'tasks'}</span>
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
            {activeStepId === 1 ? (
              <button
                onClick={handleSaveStep}
                disabled={isSaving}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : savedSuccess ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{isSaving ? 'Saving...' : savedSuccess ? 'Saved!' : 'Save Step'}</span>
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl">
                Linked PostgreSQL Summary
              </span>
            )}
          </div>
        </div>

        {/* Validation / API Error Banner */}
        {(validationError || saveError) && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Save Failed</div>
              <div>{validationError || saveError}</div>
            </div>
          </div>
        )}

        {/* Step-specific Form Content */}
        {activeStepId === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Campaign Name</label>
              <input
                type="text"
                value={formData.campaignName}
                onChange={(e) => handleFieldChange('campaignName', e.target.value)}
                disabled={isSaving}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Election Type</label>
              <input
                type="text"
                disabled
                value={formData.electionType || 'Not specified'}
                className="w-full bg-slate-100 border border-slate-200 rounded-xl p-2.5 text-slate-600 font-bold cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Election Year</label>
              <input
                type="number"
                value={formData.electionYear}
                onChange={(e) => handleFieldChange('electionYear', e.target.value)}
                disabled={isSaving}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Target Winning Votes</label>
              <input
                type="number"
                min="0"
                value={formData.targetVotes}
                onChange={(e) => handleFieldChange('targetVotes', e.target.value)}
                disabled={isSaving}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium disabled:opacity-60"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">Campaign Slogan / Core Theme</label>
              <input
                type="text"
                placeholder="Enter official campaign slogan stored in PostgreSQL"
                value={formData.slogan}
                onChange={(e) => handleFieldChange('slogan', e.target.value)}
                disabled={isSaving}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium disabled:opacity-60"
              />
            </div>
          </div>
        )}

        {activeStepId === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 col-span-1 sm:col-span-2 flex items-center space-x-3">
              {campaign?.candidate?.avatar && (
                <img
                  src={campaign.candidate.avatar}
                  alt={campaign.candidate?.name || 'Candidate'}
                  className="w-12 h-12 rounded-xl object-cover border border-slate-300"
                />
              )}
              <div>
                <div className="font-black text-slate-900 text-sm">{campaign?.candidate?.name || 'Candidate not linked'}</div>
                <div className="text-slate-500">
                  {[campaign?.candidate?.party, campaign?.candidate?.designation].filter(Boolean).join(' • ') || 'Party & designation unavailable'}
                </div>
              </div>
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Candidate Official Phone</label>
              <input
                type="text"
                value={campaign?.candidate?.phone || 'Not provided'}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                readOnly
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Nomination / Registry Status</label>
              <div className="p-2.5 bg-slate-50 text-slate-800 font-bold rounded-xl border border-slate-200">
                {campaign?.candidate?.nominationStatus
                  ? `Registry status: ${campaign.candidate.nominationStatus}`
                  : 'Registry status unavailable'}
              </div>
            </div>
          </div>
        )}

        {activeStepId === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 col-span-1 sm:col-span-3">
              <div className="font-black text-slate-900 text-sm">
                {campaign?.constituency?.fullName || campaign?.constituency?.name || 'Constituency not linked'}
              </div>
              <div className="text-slate-500 mt-0.5">
                {campaign?.constituency?.state || 'State not specified'}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-bold">Total Booths</div>
              <div className="text-lg font-black text-slate-900 mt-1">{totalBooths}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-bold">Covered Booths</div>
              <div className="text-lg font-black text-emerald-600 mt-1">{coveredBooths}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-bold">Target Voters (2x Est. Electors)</div>
              <div className="text-lg font-black text-blue-600 mt-1">
                {Number(campaign?.constituency?.registeredVoters ?? 0).toLocaleString()}
              </div>
            </div>
          </div>
        )}

        {activeStepId === 4 && (() => {
          const teamSummary = campaign?.teamSummary || {};
          const activeManagersList = managersList.filter(m => m.isActive !== false && String(m.status || 'Active').toLowerCase() === 'active');
          const pendingInactiveManagers = managersList.filter(m => m.isActive === false || String(m.status || '').toLowerCase() !== 'active');
          const activeAssignmentsCount = teamSummary.activeAssignmentsCount ?? activeManagersList.filter(m => m.hasActiveAssignment !== false).length;
          const validScopeCount = teamSummary.validConstituencyScopeCount ?? activeManagersList.filter(m => m.hasValidConstituencyScope !== false).length;

          return (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-slate-800">
                  {activeManagersList.length} Active Campaign {activeManagersList.length === 1 ? 'Manager' : 'Managers'} Mapped to Operational Scope
                </div>
                {managersList.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md font-semibold">
                      {activeAssignmentsCount} Active {activeAssignmentsCount === 1 ? 'Assignment' : 'Assignments'}
                    </span>
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-md font-semibold">
                      {validScopeCount} Valid Constituency Scope
                    </span>
                    {pendingInactiveManagers.length > 0 && (
                      <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-md font-semibold">
                        {pendingInactiveManagers.length} Pending / Inactive
                      </span>
                    )}
                  </div>
                )}
              </div>

              {managersList.length === 0 ? (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-600 flex items-center justify-between gap-3">
                  <span>No active campaign managers are assigned to this candidate in PostgreSQL yet.</span>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('team')}
                      className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-lg cursor-pointer shrink-0"
                    >
                      Open Campaign Team
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {managersList.map((mgr) => (
                    <div key={mgr.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900">{mgr.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {mgr.role} • {mgr.zone || mgr.constituencyName || 'Constituency Scope'}
                          </div>
                          {mgr.email && (
                            <div className="text-[11px] text-slate-400">{mgr.email}</div>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            mgr.isActive !== false && String(mgr.status || 'Active').toLowerCase() === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {mgr.status || 'Active'}
                          </span>
                          {mgr.booths !== undefined && (
                            <span className="px-2 py-0.5 bg-white border border-slate-200 text-slate-700 rounded font-semibold text-[10px]">
                              {mgr.booths} Booths
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] pt-1 border-t border-slate-200/70">
                        <span className={`px-1.5 py-0.5 rounded font-semibold ${mgr.hasActiveAssignment ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-700'}`}>
                          {mgr.hasActiveAssignment ? 'Active Assignment' : 'Team Record Only'}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded font-semibold ${mgr.hasValidConstituencyScope ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>
                          {mgr.hasValidConstituencyScope ? 'Constituency Verified' : 'Scope Unverified'}
                        </span>
                        {Array.isArray(mgr.metadataWarnings) && mgr.metadataWarnings.length > 0 && (
                          <span
                            title={mgr.metadataWarnings.join(' | ')}
                            className="px-1.5 py-0.5 rounded font-semibold bg-amber-50 text-amber-700"
                          >
                            {mgr.metadataWarnings.length} Metadata {mgr.metadataWarnings.length === 1 ? 'Note' : 'Notes'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {activeStepId === 5 && (
          <div className="space-y-4 text-xs">
            {totalBooths === 0 ? (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-600 flex items-center justify-between">
                <span>No polling booth records found for this constituency in PostgreSQL yet.</span>
                {onNavigateTab && (
                  <button
                    onClick={() => onNavigateTab('booths')}
                    className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-lg cursor-pointer shrink-0 ml-3"
                  >
                    Open Booths
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <div className="font-bold text-emerald-800">Active Booths</div>
                    <div className="text-xl font-black text-emerald-700 mt-1">{activeBooths}</div>
                  </div>
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                    <div className="font-bold text-amber-800">Weak Booths</div>
                    <div className="text-xl font-black text-amber-700 mt-1">{weakBooths}</div>
                  </div>
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
                    <div className="font-bold text-rose-800">Inactive Booths</div>
                    <div className="text-xl font-black text-rose-700 mt-1">{inactiveBooths}</div>
                  </div>
                </div>
                <p className="text-slate-500 text-[11px]">
                  {inactiveBooths > 0
                    ? `${inactiveBooths} inactive booths currently lack active coverage.`
                    : 'All mapped booths currently have active or weak coverage status.'}
                </p>
              </>
            )}
          </div>
        )}

        {activeStepId === 6 && (
          <div className="space-y-3 text-xs">
            <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-xl flex items-center justify-between">
              <div>
                <div className="text-sm font-black text-indigo-900">
                  {volunteersCount} Active {volunteersCount === 1 ? 'Volunteer' : 'Volunteers'} Registered
                </div>
                <div className="text-slate-600 mt-0.5">
                  {volunteersCount > 0
                    ? 'Volunteer count reflects active records scoped to this candidate in PostgreSQL.'
                    : 'No active volunteers are currently registered for this candidate in PostgreSQL.'}
                </div>
              </div>
              {onNavigateTab && (
                <button
                  onClick={() => onNavigateTab('team')}
                  className="px-3 py-1.5 bg-indigo-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  View Roster
                </button>
              )}
            </div>
          </div>
        )}

        {activeStepId === 7 && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-800">Strategic Targets & Objectives (PostgreSQL)</div>
              <span className="text-[11px] font-bold text-slate-500">{localObjectives.length} Configured</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Objective title (e.g. Booth Coverage)"
                value={newObjTitle}
                onChange={(e) => setNewObjTitle(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium"
              />
              <input
                type="text"
                placeholder="Measurable target (e.g. 100% booths staffed)"
                value={newObjTarget}
                onChange={(e) => setNewObjTarget(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium"
              />
              <button
                type="button"
                disabled={!newObjTitle.trim() || isSaving}
                onClick={() => {
                  const next = [
                    ...localObjectives,
                    {
                      id: `obj-${Date.now()}`,
                      title: newObjTitle.trim(),
                      target: newObjTarget.trim() || '100%',
                      current: '0',
                      progress: 0,
                      status: 'Active'
                    }
                  ];
                  setNewObjTitle('');
                  setNewObjTarget('');
                  handleSaveObjectives(next);
                }}
                className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl cursor-pointer"
              >
                {isSaving ? 'Saving...' : '+ Add & Save Objective'}
              </button>
            </div>
            {localObjectives.length === 0 ? (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-600">
                No strategic objectives configured yet. Add an objective above to persist to PostgreSQL.
              </div>
            ) : (
              <div className="space-y-2">
                {localObjectives.map((obj) => (
                  <div key={obj.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900">{obj.title}</span>
                      <span className="text-slate-500 ml-2">Target: {obj.target} (Current: {obj.current ?? 0})</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className="font-black text-blue-600">{obj.progress ?? obj.currentNum ?? 0}%</span>
                      <button
                        type="button"
                        onClick={() => handleSaveObjectives(localObjectives.filter((o) => o.id !== obj.id))}
                        className="text-rose-600 hover:text-rose-800 font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeStepId === 8 && (
          <div className="space-y-3 text-xs">
            {budgetTotal <= 0 ? (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-600 flex items-center justify-between">
                <span>No campaign budget allocation is registered in PostgreSQL for this campaign yet.</span>
                {onNavigateTab && (
                  <button
                    onClick={() => onNavigateTab('budget')}
                    className="px-3 py-1.5 bg-slate-800 text-white font-bold rounded-lg cursor-pointer shrink-0 ml-3"
                  >
                    Open Budget
                  </button>
                )}
              </div>
            ) : (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <div className="text-sm font-black text-slate-900">
                    Campaign Budget Allocation: {currency}{budgetTotal.toLocaleString('en-IN')}
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    Recorded spend: {currency}{budgetSpent.toLocaleString('en-IN')} ({budgetUtilizedPercent}% utilized)
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-lg font-bold">
                  {budgetUtilizedPercent}% Used
                </span>
              </div>
            )}
          </div>
        )}

        {activeStepId === 9 && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-800">Campaign Programs & Activities</div>
              <span className="text-blue-600 font-bold">
                {programsCompleted} of {programsTotal} Events Completed
              </span>
            </div>
            {programs.length === 0 ? (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-600">
                No campaign programs recorded yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {programs.slice(0, 4).map((prog) => (
                  <div key={prog.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="font-bold text-slate-900">{prog.name}</div>
                    <div className="text-slate-500 mt-0.5">{prog.type} • {prog.date} at {prog.time}</div>
                    {prog.expectedParticipants !== undefined && (
                      <div className="text-[11px] text-blue-600 font-semibold mt-1">
                        Expected: {prog.expectedParticipants} attendees
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeStepId === 10 && (
          <div className="space-y-4 text-xs">
            <div className="font-bold text-slate-800">Voter Communication & Broadcast Setup</div>
            <div className={`p-4 border rounded-xl space-y-2 ${campaign?.communicationConfig?.isConfigured ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
              <div className="font-bold flex items-center justify-between">
                <span>
                  Communication Gateway Status: {campaign?.communicationConfig?.isConfigured ? 'Configured' : 'Not Configured'}
                </span>
                {campaign?.communicationConfig?.smsProvider && (
                  <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-black text-slate-800">
                    {campaign.communicationConfig.smsProvider} • {campaign.communicationConfig.whatsappMode || 'Manual Share'}
                  </span>
                )}
              </div>
              <p>
                {campaign?.communicationConfig?.isConfigured
                  ? `Active SMS provider ${campaign.communicationConfig.smsProvider || 'Fast2SMS'}${campaign.communicationConfig.senderId ? ` (Sender: ${campaign.communicationConfig.senderId})` : ''} and WhatsApp mode (${campaign.communicationConfig.whatsappMode || 'Manual Share'}) are persisted in PostgreSQL.`
                  : 'No verified WhatsApp Business or DLT SMS gateway configuration is stored in PostgreSQL for this campaign yet.'}
              </p>
              {onNavigateTab && (
                <button
                  onClick={() => onNavigateTab('communication')}
                  className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-lg cursor-pointer inline-flex items-center space-x-1"
                >
                  <span>{campaign?.communicationConfig?.isConfigured ? 'Manage Communication Settings' : 'Open Communication Tab'}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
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
            Step {activeStepId} of {CAMPAIGN_SETUP_WIZARD_STEPS.length}
          </div>

          <button
            onClick={handleNextStep}
            disabled={activeStepId === CAMPAIGN_SETUP_WIZARD_STEPS.length}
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
