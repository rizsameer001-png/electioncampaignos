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
  AlertTriangle,
  Ban,
  Loader2
} from 'lucide-react';
import { CAMPAIGN_SETUP_WIZARD_STEPS } from '../../data/campaignAdminData.js';

function buildFormState(campaign) {
  const rawType = String(campaign?.electionType || '');
  const normalizedType = rawType.toLowerCase().includes('lok') || rawType.toLowerCase().includes('parliament')
    ? 'Lok Sabha'
    : (rawType.toLowerCase().includes('municipal') || rawType.toLowerCase().includes('local'))
      ? 'Municipal / Local Body'
      : (rawType.includes('Vidhan Sabha') ? 'Vidhan Sabha' : rawType);
  return {
    campaignName: campaign?.campaignName || campaign?.title || '',
    slogan: campaign?.slogan || '',
    electionYear: campaign?.electionYear !== undefined && campaign?.electionYear !== null ? String(campaign.electionYear) : '',
    electionType: normalizedType || 'Vidhan Sabha',
    candidateName: campaign?.candidate?.name || '',
    candidateParty: campaign?.candidate?.party || '',
    constituencyName: campaign?.constituency?.name || '',
    totalBooths: campaign?.constituency?.totalBooths ?? 0,
    registeredVoters: campaign?.constituency?.boothElectorsTotal ?? campaign?.constituency?.registeredVoters ?? 0,
    targetVotes: campaign?.constituency?.targetVotes !== undefined && campaign?.constituency?.targetVotes !== null
      ? String(campaign.constituency.targetVotes)
      : '0'
  };
}

function normalizeGateStatus(stepObj) {
  if (!stepObj) return 'INCOMPLETE';
  if (stepObj.gateStatus) return stepObj.gateStatus;
  switch (stepObj.status) {
    case 'completed': return 'COMPLETE';
    case 'in_progress': return 'PARTIAL';
    case 'blocked': return 'BLOCKED';
    case 'not_applicable': return 'NOT_APPLICABLE';
    default: return 'INCOMPLETE';
  }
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
  const [newObjDeadline, setNewObjDeadline] = useState('');
  const [newObjOwner, setNewObjOwner] = useState('');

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
    campaign?.electionType,
    campaign?.constituency?.targetVotes,
    campaign?.objectives
  ]);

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

  const serverSteps = Array.isArray(campaign?.setupSteps) ? campaign.setupSteps : [];
  const getStepMeta = (id) => serverSteps.find((s) => s.id === id) || null;
  const getStepGateStatus = (id) => normalizeGateStatus(getStepMeta(id));

  const completeCount = serverSteps.filter((s) => normalizeGateStatus(s) === 'COMPLETE').length;
  const partialCount = serverSteps.filter((s) => normalizeGateStatus(s) === 'PARTIAL').length;
  const blockedCount = serverSteps.filter((s) => normalizeGateStatus(s) === 'BLOCKED').length;
  const incompleteCount = Math.max(0, CAMPAIGN_SETUP_WIZARD_STEPS.length - completeCount - partialCount - blockedCount);

  // Authoritative server-calculated progress across all 10 gates
  const progressPercent = Number.isFinite(Number(campaign?.setupProgress))
    ? Number(campaign.setupProgress)
    : Math.round(
        serverSteps.reduce((sum, s) => sum + (Number(s.completionPct) || (s.status === 'completed' ? 100 : s.status === 'in_progress' ? 50 : 0)), 0) /
          Math.max(1, CAMPAIGN_SETUP_WIZARD_STEPS.length)
      );

  const activeStepMeta = getStepMeta(activeStepId);
  const activeGateStatus = normalizeGateStatus(activeStepMeta);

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
    const trimmedType = String(formData.electionType || '').trim();
    const parsedYear = Number(formData.electionYear);
    const parsedTargetVotes = Number(formData.targetVotes);

    if (!trimmedName || trimmedName.length > 255) {
      setValidationError('Campaign Name is required (1–255 characters).');
      setSavedSuccess(false);
      return;
    }
    if (!trimmedType) {
      setValidationError('Election Type is required.');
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
        electionType: trimmedType,
        slogan: String(formData.slogan || '').trim(),
        electionYear: parsedYear,
        targetVotes: parsedTargetVotes
      });
      if (!res || res.success !== true) {
        throw new Error(res?.error || 'Server did not confirm database persistence.');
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
      const editableOnly = nextObjectives.filter(o => o.source !== 'strategic_objectives');
      const res = await onUpdateCampaign({ objectives: editableOnly });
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

  // Authoritative PostgreSQL-backed figures
  const managersList = Array.isArray(campaign?.managersList) ? campaign.managersList : [];
  const totalBooths = campaign?.constituency?.totalBooths ?? 0;
  const coveredBooths = campaign?.constituency?.coveredBooths ?? 0;
  const activeBooths = campaign?.boothBreakdown?.active ?? 0;
  const weakBooths = campaign?.boothBreakdown?.weak ?? 0;
  const inactiveBooths = campaign?.boothBreakdown?.inactive ?? 0;
  const volunteersCount = campaign?.metrics?.volunteersCount ?? 0;
  const volSummary = campaign?.volunteerSummary || {};
  const budgetTotal = Number(campaign?.metrics?.budgetTotal ?? 0);
  const budgetSpent = Number(campaign?.metrics?.budgetSpent ?? 0);
  const budgetPendingApproval = Number(campaign?.metrics?.budgetPendingApproval ?? 0);
  const budgetAllocatedCategories = Number(campaign?.metrics?.budgetAllocatedCategories ?? 0);
  const budgetAllocationsCount = Number(campaign?.metrics?.budgetAllocationsCount ?? 0);
  const eciStatutoryLimit = Number(campaign?.metrics?.eciStatutoryLimit ?? 4000000);
  const budgetUtilizedPercent = Number(campaign?.metrics?.budgetUtilizedPercent ?? 0);
  const currency = campaign?.metrics?.currency || '₹';
  const programs = Array.isArray(campaign?.programs) ? campaign.programs : [];
  const programsCompleted = Number(campaign?.metrics?.programsCompleted ?? 0);
  const programsUpcoming = Number(campaign?.metrics?.programsUpcoming ?? 0);
  const programsOverdue = Number(campaign?.metrics?.programsOverdue ?? 0);
  const programsTotal = Number(campaign?.metrics?.programsTotal ?? 0);
  const commCfg = campaign?.communicationConfig || {};
  const commIsConfigured = Boolean(commCfg.isConfigured ?? commCfg.isActive ?? commCfg.is_active);
  const commProvider = commCfg.smsProvider || commCfg.providerName || commCfg.provider_name || '';
  const commSenderId = commCfg.senderId || commCfg.sender_id || '';
  const commDltEntityId = commCfg.dltEntityId || commCfg.dlt_entity_id || '';
  const commWhatsappMode = commCfg.whatsappMode || commCfg.whatsapp_mode || 'Manual Share';

  const statusBadge = (gateStatus) => {
    switch (gateStatus) {
      case 'COMPLETE':
        return (
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded flex items-center space-x-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Complete</span>
          </span>
        );
      case 'PARTIAL':
        return (
          <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded flex items-center space-x-1">
            <AlertTriangle className="w-3 h-3" />
            <span>Partial</span>
          </span>
        );
      case 'BLOCKED':
        return (
          <span className="text-[11px] font-bold text-rose-800 bg-rose-100 px-2 py-0.5 rounded flex items-center space-x-1">
            <Ban className="w-3 h-3" />
            <span>Blocked</span>
          </span>
        );
      case 'NOT_APPLICABLE':
        return (
          <span className="text-[11px] font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded">
            N/A
          </span>
        );
      default:
        return (
          <span className="text-[11px] font-bold text-slate-600 bg-slate-200/80 px-2 py-0.5 rounded">
            Incomplete
          </span>
        );
    }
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
              <span className="text-slate-500 font-normal">PostgreSQL Authoritative 10-Gate Audit</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Setup Wizard</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Deterministic readiness across all 10 campaign gates. Partial or incomplete records remain flagged until verified in PostgreSQL.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/80 shrink-0">
            <div className="text-right">
              <div className="text-[11px] font-bold text-slate-500">Weighted Readiness</div>
              <div className="text-lg font-black text-blue-600">Setup Complete: {progressPercent}%</div>
            </div>
            <button
              onClick={() => {
                const nextPending = CAMPAIGN_SETUP_WIZARD_STEPS.find((s) => getStepGateStatus(s.id) !== 'COMPLETE');
                setActiveStepId(nextPending ? nextPending.id : 1);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
            >
              <span>{completeCount < CAMPAIGN_SETUP_WIZARD_STEPS.length ? 'Continue Setup' : 'Review Setup'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Global Progress Bar */}
        <div className="space-y-1.5">
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                progressPercent >= 90 ? 'bg-emerald-500' : progressPercent >= 50 ? 'bg-blue-600' : 'bg-amber-500'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-500 font-medium">
            <span>
              <strong className="text-emerald-700">{completeCount} Complete</strong> •{' '}
              <strong className="text-amber-700">{partialCount} Partial</strong> •{' '}
              <strong className="text-slate-700">{incompleteCount} Incomplete</strong>
              {blockedCount > 0 ? <> • <strong className="text-rose-700">{blockedCount} Blocked</strong></> : null}
            </span>
            <span>{CAMPAIGN_SETUP_WIZARD_STEPS.length - completeCount} gate(s) requiring action</span>
          </div>
        </div>
      </div>

      {/* 10-Step Interactive Stepper Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {CAMPAIGN_SETUP_WIZARD_STEPS.map((step) => {
          const meta = getStepMeta(step.id);
          const gateStatus = normalizeGateStatus(meta);
          const isSelected = activeStepId === step.id;

          return (
            <button
              key={step.id}
              onClick={() => setActiveStepId(step.id)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                  : gateStatus === 'COMPLETE'
                  ? 'bg-white border-emerald-200 hover:border-emerald-400'
                  : gateStatus === 'PARTIAL'
                  ? 'bg-amber-50/40 border-amber-200 hover:border-amber-400'
                  : gateStatus === 'BLOCKED'
                  ? 'bg-rose-50/50 border-rose-200 hover:border-rose-400'
                  : 'bg-slate-50/70 border-slate-200 opacity-85 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`p-1.5 rounded-lg ${
                    gateStatus === 'COMPLETE'
                      ? 'bg-emerald-100 text-emerald-700'
                      : gateStatus === 'PARTIAL'
                      ? 'bg-amber-100 text-amber-800'
                      : gateStatus === 'BLOCKED'
                      ? 'bg-rose-100 text-rose-800'
                      : isSelected
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {getStepIcon(step.icon)}
                </span>

                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                  gateStatus === 'COMPLETE'
                    ? 'bg-emerald-100 text-emerald-700'
                    : gateStatus === 'PARTIAL'
                    ? 'bg-amber-100 text-amber-800'
                    : gateStatus === 'BLOCKED'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-slate-200 text-slate-600'
                }`}>
                  {gateStatus === 'COMPLETE'
                    ? '100%'
                    : meta?.completionPct !== undefined && meta?.completionPct !== null
                      ? `${meta.completionPct}%`
                      : '0%'}
                </span>
              </div>

              <div className="mt-2">
                <div className={`text-xs font-black ${isSelected ? 'text-blue-900' : 'text-slate-800'}`}>
                  {step.label}
                </div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5" title={meta?.description || step.description}>
                  {meta?.description || step.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Step Workspace Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-black text-sm">
              {activeStepId}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-black text-slate-900 text-base sm:text-lg">
                  {CAMPAIGN_SETUP_WIZARD_STEPS.find((s) => s.id === activeStepId)?.label}
                </h3>
                {statusBadge(activeGateStatus)}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeStepMeta?.description || CAMPAIGN_SETUP_WIZARD_STEPS.find((s) => s.id === activeStepId)?.description}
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
            ) : activeStepMeta?.actionTab && onNavigateTab && activeStepMeta.actionTab !== 'setup' ? (
              <button
                type="button"
                onClick={() => onNavigateTab(activeStepMeta.actionTab)}
                className="text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-xl cursor-pointer flex items-center space-x-1"
              >
                <span>Manage in Tab</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl">
                PostgreSQL Verified
              </span>
            )}
          </div>
        </div>

        {/* Deterministic Gate Audit Banner (Reason, Missing Criteria, Warnings) */}
        {activeStepMeta && (
          <div className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
            activeGateStatus === 'COMPLETE'
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
              : activeGateStatus === 'BLOCKED'
              ? 'bg-rose-50 border-rose-200 text-rose-950'
              : activeGateStatus === 'PARTIAL'
              ? 'bg-amber-50/70 border-amber-200 text-amber-950'
              : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}>
            <div className="font-bold flex items-center justify-between">
              <span>Gate Audit Verdict: {activeGateStatus}</span>
              {activeStepMeta.completionPct !== null && activeStepMeta.completionPct !== undefined && (
                <span className="font-black">{activeStepMeta.completionPct}% Gate Score</span>
              )}
            </div>
            {activeStepMeta.reason && <div className="text-slate-700">{activeStepMeta.reason}</div>}
            {Array.isArray(activeStepMeta.missingItems) && activeStepMeta.missingItems.length > 0 && (
              <div className="text-[11px] text-rose-800 font-semibold">
                Required to complete: {activeStepMeta.missingItems.join(' • ')}
              </div>
            )}
            {Array.isArray(activeStepMeta.warnings) && activeStepMeta.warnings.length > 0 && (
              <div className="text-[11px] text-amber-800 font-medium">
                Audit notes: {activeStepMeta.warnings.join(' • ')}
              </div>
            )}
          </div>
        )}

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
              <select
                value={formData.electionType}
                onChange={(e) => handleFieldChange('electionType', e.target.value)}
                disabled={isSaving}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              >
                <option value="Vidhan Sabha">Vidhan Sabha (Assembly Election)</option>
                <option value="Lok Sabha">Lok Sabha (Parliamentary Election)</option>
                <option value="Municipal / Local Body">Municipal / Local Body</option>
              </select>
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
                  {[
                    campaign?.candidate?.party,
                    campaign?.candidate?.symbol ? `Symbol: ${campaign.candidate.symbol}` : null,
                    campaign?.candidate?.designation
                  ].filter(Boolean).join(' • ') || 'Party & designation unavailable'}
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
              <label className="block text-slate-700 font-bold mb-1">Candidate Verified Email</label>
              <input
                type="text"
                value={campaign?.candidate?.email || 'Not provided'}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                readOnly
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">Nomination / Registry Status</label>
              <div className="p-2.5 bg-slate-50 text-slate-800 font-bold rounded-xl border border-slate-200">
                {campaign?.candidate?.nominationStatus
                  ? `Approval status: ${campaign.candidate.nominationStatus} (${campaign.candidate.profileStatus || 'active'})`
                  : 'Registry status unavailable'}
              </div>
            </div>
          </div>
        )}

        {activeStepId === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 col-span-1 sm:col-span-4">
              <div className="font-black text-slate-900 text-sm">
                {campaign?.constituency?.fullName || campaign?.constituency?.name || 'Constituency not linked'}
                {campaign?.constituency?.acCode ? ` (${campaign.constituency.acCode})` : ''}
              </div>
              <div className="text-slate-500 mt-0.5">
                {[
                  campaign?.constituency?.state,
                  campaign?.constituency?.districtName ? `District: ${campaign.constituency.districtName}` : null,
                  campaign?.constituency?.pcName ? `PC: ${campaign.constituency.pcName}` : null
                ].filter(Boolean).join(' → ') || 'Electoral hierarchy pending'}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-bold">Total Wards</div>
              <div className="text-lg font-black text-slate-900 mt-1">{campaign?.constituency?.totalWards ?? 0}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-bold">Total Booths</div>
              <div className="text-lg font-black text-slate-900 mt-1">{totalBooths}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-bold">Booth Roll Electors</div>
              <div className="text-lg font-black text-blue-600 mt-1">
                {Number(campaign?.constituency?.boothElectorsTotal ?? campaign?.constituency?.registeredVoters ?? 0).toLocaleString('en-IN')}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-bold">Ingested Voter Rows</div>
              <div className="text-lg font-black text-emerald-700 mt-1">
                {Number(campaign?.constituency?.ingestedVotersCount ?? 0).toLocaleString('en-IN')}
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
          const crossAcCount = teamSummary.crossAcMismatchCount ?? 0;

          return (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-slate-800">
                  {activeManagersList.length} Active Campaign {activeManagersList.length === 1 ? 'Manager' : 'Managers'} Linked
                </div>
                {managersList.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md font-semibold">
                      {activeAssignmentsCount} Active {activeAssignmentsCount === 1 ? 'Assignment' : 'Assignments'}
                    </span>
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-md font-semibold">
                      {validScopeCount} Clean AC Scope
                    </span>
                    {crossAcCount > 0 && (
                      <span className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-md font-semibold">
                        {crossAcCount} Cross-AC Scope Mismatch
                      </span>
                    )}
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
                        <span className={`px-1.5 py-0.5 rounded font-semibold ${mgr.hasValidConstituencyScope ? 'bg-blue-50 text-blue-700' : 'bg-rose-50 text-rose-700'}`}>
                          {mgr.hasValidConstituencyScope ? 'Scope Verified' : 'Scope Mismatch'}
                        </span>
                        {Array.isArray(mgr.metadataWarnings) && mgr.metadataWarnings.length > 0 && (
                          <span
                            title={mgr.metadataWarnings.join(' | ')}
                            className="px-1.5 py-0.5 rounded font-semibold bg-amber-50 text-amber-800"
                          >
                            {mgr.metadataWarnings[0]}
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
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="font-bold text-slate-700">Mapped Booths</div>
                    <div className="text-xl font-black text-slate-900 mt-1">{totalBooths}</div>
                  </div>
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <div className="font-bold text-emerald-800">Strong Coverage (2+)</div>
                    <div className="text-xl font-black text-emerald-700 mt-1">{activeBooths}</div>
                  </div>
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                    <div className="font-bold text-amber-800">Single-Assignee</div>
                    <div className="text-xl font-black text-amber-700 mt-1">{weakBooths}</div>
                  </div>
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
                    <div className="font-bold text-rose-800">Uncovered Booths</div>
                    <div className="text-xl font-black text-rose-700 mt-1">{inactiveBooths}</div>
                  </div>
                </div>
                <p className="text-slate-500 text-[11px]">
                  {coveredBooths} of {totalBooths} canonical booths currently have verified non-test Bathinda Urban field assignments. {inactiveBooths > 0 ? `${inactiveBooths} booths require volunteer/captain deployment.` : 'All booths are covered.'}
                </p>
              </>
            )}
          </div>
        )}

        {activeStepId === 6 && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <div className="text-emerald-800 font-bold">Verified Active</div>
                <div className="text-xl font-black text-emerald-700 mt-1">{volunteersCount}</div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-slate-600 font-bold">Total DB Rows</div>
                <div className="text-xl font-black text-slate-900 mt-1">{volSummary.totalRows ?? volunteersCount}</div>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                <div className="text-amber-800 font-bold">Placeholder Phones</div>
                <div className="text-xl font-black text-amber-700 mt-1">{volSummary.placeholderPhoneCount ?? 0}</div>
              </div>
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
                <div className="text-rose-800 font-bold">Test / Foreign Excluded</div>
                <div className="text-xl font-black text-rose-700 mt-1">{(volSummary.testRecordsCount ?? 0) + (volSummary.foreignScopeCount ?? 0)}</div>
              </div>
            </div>
            <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-xl flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-black text-indigo-900">
                  {volunteersCount} Verified Active {volunteersCount === 1 ? 'Volunteer' : 'Volunteers'}
                </div>
                <div className="text-slate-600 mt-0.5">
                  Only non-test volunteers with valid non-placeholder phone numbers and constituency-matched scope count toward Gate 6 readiness.
                </div>
              </div>
              {onNavigateTab && (
                <button
                  onClick={() => onNavigateTab('team')}
                  className="px-3 py-1.5 bg-indigo-600 text-white font-bold rounded-lg cursor-pointer shrink-0"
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
              <div className="font-bold text-slate-800">Strategic Targets & KPI Objectives (PostgreSQL)</div>
              <span className="text-[11px] font-bold text-slate-500">{localObjectives.length} Total Linked</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input
                type="text"
                placeholder="Objective title (e.g. Booth Coverage)"
                value={newObjTitle}
                onChange={(e) => setNewObjTitle(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium sm:col-span-2"
              />
              <input
                type="text"
                placeholder="Measurable target (e.g. 100% booths)"
                value={newObjTarget}
                onChange={(e) => setNewObjTarget(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium"
              />
              <input
                type="text"
                placeholder="Owner (e.g. Aman K)"
                value={newObjOwner}
                onChange={(e) => setNewObjOwner(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium"
              />
              <div className="flex gap-1.5">
                <input
                  type="date"
                  value={newObjDeadline}
                  onChange={(e) => setNewObjDeadline(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 font-medium w-full"
                />
                <button
                  type="button"
                  disabled={!newObjTitle.trim() || isSaving}
                  onClick={() => {
                    const next = [
                      ...localObjectives,
                      {
                        id: `obj-${Date.now()}`,
                        source: 'campaign_objectives',
                        title: newObjTitle.trim(),
                        target: newObjTarget.trim() || '100%',
                        owner: newObjOwner.trim(),
                        deadline: newObjDeadline,
                        current: '0',
                        progress: 0,
                        status: 'In Progress'
                      }
                    ];
                    setNewObjTitle('');
                    setNewObjTarget('');
                    setNewObjDeadline('');
                    setNewObjOwner('');
                    handleSaveObjectives(next);
                  }}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl cursor-pointer shrink-0"
                >
                  {isSaving ? '...' : '+ Add'}
                </button>
              </div>
            </div>
            {localObjectives.length === 0 ? (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-600">
                No strategic or KPI objectives configured yet. Add an objective above or in Campaign Plan.
              </div>
            ) : (
              <div className="space-y-2">
                {localObjectives.map((obj) => (
                  <div key={obj.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900">{obj.title}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700">
                          {obj.source === 'strategic_objectives' ? 'Strategic Plan' : 'Setup KPI'}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                          {obj.status || 'Pending'}
                        </span>
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        Target: {obj.target || 'Not specified'} • Owner: {obj.owner || 'Unassigned'} • Deadline: {obj.deadline || 'Not set'}
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className="font-black text-blue-600">{obj.progress ?? obj.currentNum ?? 0}%</span>
                      {obj.source === 'strategic_objectives' ? (
                        onNavigateTab && (
                          <button
                            type="button"
                            onClick={() => onNavigateTab('plan')}
                            className="text-blue-700 hover:text-blue-900 font-bold cursor-pointer"
                          >
                            Edit in Plan
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSaveObjectives(localObjectives.filter((o) => o.id !== obj.id))}
                          className="text-rose-600 hover:text-rose-800 font-bold cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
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
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="text-slate-500 font-bold">Total Master Budget</div>
                  <div className="text-lg font-black text-slate-900 mt-1">{currency}{budgetTotal.toLocaleString('en-IN')}</div>
                  <div className="text-[10px] text-slate-400">ECI Limit: {currency}{eciStatutoryLimit.toLocaleString('en-IN')}</div>
                </div>
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                  <div className="text-blue-800 font-bold">Category Allocations</div>
                  <div className="text-lg font-black text-blue-700 mt-1">{currency}{budgetAllocatedCategories.toLocaleString('en-IN')}</div>
                  <div className="text-[10px] text-blue-600">{budgetAllocationsCount} active categories</div>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <div className="text-emerald-800 font-bold">Approved Spend</div>
                  <div className="text-lg font-black text-emerald-700 mt-1">{currency}{budgetSpent.toLocaleString('en-IN')}</div>
                  <div className="text-[10px] text-emerald-600">{budgetUtilizedPercent}% utilized</div>
                </div>
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <div className="text-amber-800 font-bold">Pending Approval</div>
                  <div className="text-lg font-black text-amber-700 mt-1">{currency}{budgetPendingApproval.toLocaleString('en-IN')}</div>
                  <div className="text-[10px] text-amber-600">Submitted expenses</div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeStepId === 9 && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-slate-800">Campaign Programs & Activities</div>
              <div className="flex items-center space-x-2 text-[11px] font-bold">
                <span className="text-emerald-700">{programsCompleted} Completed</span>
                <span>•</span>
                <span className="text-blue-700">{programsUpcoming} Upcoming / Scheduled</span>
                {programsOverdue > 0 && (
                  <>
                    <span>•</span>
                    <span className="text-rose-700">{programsOverdue} Overdue</span>
                  </>
                )}
              </div>
            </div>
            {programs.length === 0 ? (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-600">
                No campaign programs recorded yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {programs.slice(0, 4).map((prog) => (
                  <div key={prog.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-slate-900">{prog.name}</div>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        prog.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                        prog.isOverdue ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {prog.isOverdue && prog.status !== 'Completed' ? 'Overdue' : prog.status}
                      </span>
                    </div>
                    <div className="text-slate-500 mt-0.5">{prog.type} • {prog.date} at {prog.time}</div>
                    <div className="text-[11px] text-slate-600 font-semibold mt-1">
                      Volunteers Assigned: {prog.assignedVolunteersCount ?? 0}
                      {prog.expectedParticipants !== undefined ? ` • Expected: ${prog.expectedParticipants}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeStepId === 10 && (
          <div className="space-y-4 text-xs">
            <div className="font-bold text-slate-800">Voter Communication & Broadcast Setup</div>
            <div className={`p-4 border rounded-xl space-y-2 ${commIsConfigured ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
              <div className="font-bold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Communication Gateway Status: {commIsConfigured ? 'Active & Verified' : (activeGateStatus === 'PARTIAL' ? 'Draft Saved (Incomplete)' : 'Not Configured')}
                </span>
                {commProvider && (
                  <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-black text-slate-800">
                    {commProvider} • {commWhatsappMode}
                  </span>
                )}
              </div>
              <p>
                {commIsConfigured
                  ? `Active SMS provider ${commProvider}${commSenderId ? ` (Sender: ${commSenderId})` : ''}${commDltEntityId ? `, DLT Entity: ${commDltEntityId}` : ''} and WhatsApp mode (${commWhatsappMode}) are persisted in PostgreSQL.`
                  : 'No complete candidate-scoped SMS/DLT or WhatsApp Business gateway configuration is active in campaign_communication_configs.'}
              </p>
              {onNavigateTab && (
                <button
                  onClick={() => onNavigateTab('communication')}
                  className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-lg cursor-pointer inline-flex items-center space-x-1"
                >
                  <span>{commIsConfigured ? 'Manage Communication Settings' : 'Configure Communication Gateway'}</span>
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
