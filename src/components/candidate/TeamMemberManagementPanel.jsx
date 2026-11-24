import React, { useState, useMemo, useEffect } from 'react';
import {
  UserPlus,
  Send,
  FileSpreadsheet,
  Download,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Shield,
  Layers,
  MapPin,
  Building,
  Key,
  ChevronDown,
  ChevronUp,
  X,
  RotateCcw,
  Sparkles,
  Users,
  CheckSquare,
  Lock,
  FileText,
  Mail,
  Phone,
  Compass,
  AlertTriangle,
  Award,
  History
} from 'lucide-react';
import {
  EXPANDED_DESIGNATION_MASTER,
  FIELD_SCOPE_LEVELS,
  getDesignationDetails
} from '../../data/teamHierarchyMaster.js';
import {
  directAddTeamMember,
  addOrAssignCampaignManager,
  addOrAssignVolunteer,
  bulkImportTeamMembers
} from '../../services/candidateTeamAuthorityService.js';
import {
  exportTeamRosterToXLSX,
  exportTeamToCsv,
  downloadXlsxTemplate,
  downloadCsvTemplate,
  parseAndValidateTeamRoster
} from '../../services/teamBulkImportService.js';

export const TeamMemberManagementPanel = ({
  candidate,
  teamData = { all: [], managers: [], volunteers: [] },
  onRefresh,
  showToast,
  activeMode: controlledActiveMode,
  setActiveMode: setControlledActiveMode,
  hideHeader = false,
  onOpenHistoryModal
}) => {
  const candidateId = candidate?.id || candidate?.userId || '';
  const candidateName = candidate?.name || 'Candidate';
  const constituencyName = candidate?.constituencyName || candidate?.constituency || 'Constituency';

  // Active sub-mode: 'add' | 'manager' | 'invite' | 'import_export' | null
  const [internalActiveMode, setInternalActiveMode] = useState(null);
  const activeMode = controlledActiveMode !== undefined ? controlledActiveMode : internalActiveMode;
  const setActiveMode = setControlledActiveMode || setInternalActiveMode;

  // Default Constituency Context dynamically derived from logged-in candidate profile
  const defaultPc = useMemo(() => {
    const pcTitle = candidate?.parliamentaryConstituency || candidate?.pcName || candidate?.constituencyName || candidate?.constituency || constituencyName || 'Parliamentary Scope';
    const acTitle = candidate?.assemblyConstituency || candidate?.acName || candidate?.constituencyName || constituencyName || 'Assembly Constituency';

    return {
      id: `pc-${candidate?.id || 'dynamic-scope'}`,
      name: pcTitle,
      shortName: pcTitle,
      code: candidate?.pcNumber ? `PC-${candidate.pcNumber}` : (candidate?.pcId ? `PC-${candidate.pcId}` : 'PC'),
      acs: [
        {
          id: `ac-${candidate?.id || 'dynamic-ac'}`,
          name: acTitle,
          shortName: acTitle,
          code: candidate?.acNumber ? `AC-${candidate.acNumber}` : (candidate?.acId ? `AC-${candidate.acId}` : 'AC'),
          wardsCount: 9,
          boothsCount: 360
        }
      ]
    };
  }, [candidate, constituencyName]);

  // Available Active Managers for Reporting Line
  const activeManagersList = useMemo(() => {
    return (teamData.managers || []).filter(
      m => (m.status || '').toLowerCase() === 'active' || (m.status || '').toLowerCase() === 'invited'
    );
  }, [teamData.managers]);

  // ==========================================
  // 1. ADD TEAM MEMBER FORM STATE
  // ==========================================
  const [addName, setAddName] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addPassword, setAddPassword] = useState(`Camp@${Math.floor(1000 + Math.random() * 9000)}`);
  const [addDesignationId, setAddDesignationId] = useState('field_volunteer');
  const [addScopeLevel, setAddScopeLevel] = useState('Ward');
  const effectiveAcId = candidate?.acId || candidate?.ac_id || (/^\d+$/.test(String(candidate?.constituencyId || '')) ? candidate.constituencyId : '');
  const [electoralWards, setElectoralWards] = useState([]);
  const [electoralBooths, setElectoralBooths] = useState([]);
  const [addPcId, setAddPcId] = useState(defaultPc?.id || '');
  const [addAcId, setAddAcId] = useState(defaultPc?.acs?.[0]?.id || '');
  const [addWard, setAddWard] = useState('');
  const [addBoothId, setAddBoothId] = useState('');
  const [addPanna, setAddPanna] = useState('');
  const [addManagerId, setAddManagerId] = useState(candidateId || 'cand-apex');
  const [addPermissions, setAddPermissions] = useState(['view_team', 'assign_tasks', 'voter_slips']);
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false);
  const [addFormErrors, setAddFormErrors] = useState({});

  useEffect(() => {
    let isMounted = true;
    const acQuery = effectiveAcId
      ? `acId=${encodeURIComponent(effectiveAcId)}`
      : `acName=${encodeURIComponent(constituencyName)}`;
    Promise.all([
      fetch(`/api/electoral/wards?${acQuery}`).then(r => r.ok ? r.json() : []),
      fetch(`/api/electoral/booths?${acQuery}`).then(r => r.ok ? r.json() : [])
    ]).then(([wards, booths]) => {
      if (!isMounted) return;
      const wList = Array.isArray(wards) ? wards : (wards?.data || []);
      const bList = Array.isArray(booths) ? booths : (booths?.data || []);
      setElectoralWards(wList);
      setElectoralBooths(bList);
      if (wList.length > 0 && !addWard) {
        setAddWard(wList[0].name);
      }
      if (bList.length > 0 && !addBoothId) {
        setAddBoothId(bList[0].booth_code || `BTH-${bList[0].booth_number || bList[0].id}`);
      }
    }).catch(err => console.error('Failed to load electoral units for management panel:', err));
    return () => { isMounted = false; };
  }, [effectiveAcId]);

  // Dynamic Designation Details for Add
  const currentAddDesignation = useMemo(() => {
    return EXPANDED_DESIGNATION_MASTER.find(d => d.id === addDesignationId) || EXPANDED_DESIGNATION_MASTER[20];
  }, [addDesignationId]);

  // Selected PC / AC object for Add
  const currentAddPc = useMemo(() => {
    return defaultPc;
  }, [defaultPc]);

  const currentAddAc = useMemo(() => {
    return currentAddPc?.acs?.find(a => a.id === addAcId) || currentAddPc?.acs?.[0];
  }, [currentAddPc, addAcId]);

  // ==========================================
  // 2. MANAGER INVITE FORM STATE
  // ==========================================
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteDesignationId, setInviteDesignationId] = useState('campaign_manager');
  const [inviteScopeLevel, setInviteScopeLevel] = useState('PC');
  const [inviteAcId, setInviteAcId] = useState(defaultPc?.acs?.[0]?.id || 'AC-01');
  const [invitePermissions, setInvitePermissions] = useState([
    'view_team',
    'assign_tasks',
    'review_tasks',
    'monitor_performance',
    'manage_roster',
    'manage_booth_coverage'
  ]);
  const [isDirectActivateManager, setIsDirectActivateManager] = useState(false);
  const [isSubmittingInvite, setIsSubmittingInvite] = useState(false);
  const [inviteFormErrors, setInviteFormErrors] = useState({});

  // Dynamic Designation Details for Invite
  const currentInviteDesignation = useMemo(() => {
    return EXPANDED_DESIGNATION_MASTER.find(d => d.id === inviteDesignationId) || EXPANDED_DESIGNATION_MASTER[0];
  }, [inviteDesignationId]);

  // Sync isDirectActivateManager with activeMode
  useEffect(() => {
    if (activeMode === 'manager') {
      setIsDirectActivateManager(true);
    } else if (activeMode === 'invite') {
      setIsDirectActivateManager(false);
    }
  }, [activeMode]);

  // ==========================================
  // 3. IMPORT / EXPORT STATE
  // ==========================================
  const [importedFile, setImportedFile] = useState(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [parsedRoster, setParsedRoster] = useState(null);
  const [duplicateAction, setDuplicateAction] = useState('skip'); // 'skip' | 'update'
  const [isSubmittingImport, setIsSubmittingImport] = useState(false);
  const [importError, setImportError] = useState('');

  // Reset form states
  const resetAddForm = () => {
    setAddName('');
    setAddEmail('');
    setAddPhone('');
    setAddPassword(`Camp@${Math.floor(1000 + Math.random() * 9000)}`);
    setAddDesignationId('field_volunteer');
    setAddScopeLevel('Ward');
    setAddPanna('');
    setAddFormErrors({});
  };

  const resetInviteForm = () => {
    setInviteName('');
    setInviteEmail('');
    setInvitePhone('');
    setInviteDesignationId('campaign_manager');
    setInviteScopeLevel('PC');
    setIsDirectActivateManager(false);
    setInviteFormErrors({});
  };

  const resetImportState = () => {
    setImportedFile(null);
    setParsedRoster(null);
    setIsParsingFile(false);
  };

  // ==========================================
  // HANDLERS
  // ==========================================

  // Submit Direct Add
  const handleSaveTeamMember = async (e) => {
    e.preventDefault();
    const errors = {};

    if (!addName.trim()) {
      errors.name = 'Full Name is required.';
    }

    if (addEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addEmail.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    const cleanPhone = (addPhone || '').replace(/\D/g, '');
    if (addPhone.trim() && cleanPhone.length < 10) {
      errors.phone = 'Mobile number must be at least 10 digits.';
    }

    if (Object.keys(errors).length > 0) {
      setAddFormErrors(errors);
      return;
    }

    setIsSubmittingAdd(true);
    try {
      const selectedManager = activeManagersList.find(m => m.id === addManagerId || m.memberId === addManagerId);
      const repManagerName = selectedManager?.name || candidateName;
      const repManagerId = selectedManager?.id || selectedManager?.memberId || candidateId;

      const payload = {
        name: addName.trim(),
        email: addEmail.trim() || `vol-${Date.now().toString(36)}@campaign.in`,
        phone: addPhone.trim() || '+91 98765 00000',
        password: addPassword,
        role: currentAddDesignation.defaultRole || 'volunteer',
        designation: currentAddDesignation.title,
        tierLevel: currentAddDesignation.tierLevel || 4,
        scopeLevel: addScopeLevel,
        assignedScope: `${currentAddPc.name} • ${currentAddAc?.name || ''} • ${addWard}`,
        pcId: addPcId,
        pcName: currentAddPc.name,
        acId: addAcId,
        acName: currentAddAc?.name,
        ward: addWard,
        boothId: addBoothId,
        assignedBooth: addBoothId,
        pannaNumber: addPanna,
        reportingManagerId: repManagerId,
        reportingManagerName: repManagerName,
        managerId: repManagerId,
        isDirectAdd: true,
        permissions: addPermissions,
        status: 'Active'
      };

      const currentActor = {
        id: candidateId,
        userId: candidateId,
        name: candidateName,
        role: 'candidate'
      };

      if (payload.role === 'campaign_manager') {
        await addOrAssignCampaignManager(candidateId, payload, currentActor);
      } else {
        await addOrAssignVolunteer(candidateId, payload, currentActor);
      }

      showToast?.(`Team member "${payload.name}" successfully added and activated in PostgreSQL database!`);
      resetAddForm();
      setActiveMode(null);
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('[Add Team Member Error]', err);
      const errorMessage = err.message || 'Failed to save team member to PostgreSQL database.';
      setAddFormErrors(prev => ({ ...prev, server: errorMessage }));
      if (showToast) {
        showToast(errorMessage, 'error');
      }
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  // Submit Manager Invite
  const handleSendManagerInvite = async (e) => {
    e.preventDefault();
    const errors = {};

    if (!inviteName.trim()) {
      errors.name = 'Manager Full Name is required.';
    }

    if (!inviteEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail.trim())) {
      errors.email = 'A valid official email is required for invitation token dispatch.';
    }

    const cleanPhone = (invitePhone || '').replace(/\D/g, '');
    if (invitePhone.trim() && cleanPhone.length < 10) {
      errors.phone = 'Mobile number must be at least 10 digits.';
    }

    if (Object.keys(errors).length > 0) {
      setInviteFormErrors(errors);
      return;
    }

    setIsSubmittingInvite(true);
    try {
      const payload = {
        name: inviteName.trim(),
        email: inviteEmail.trim().toLowerCase(),
        phone: invitePhone.trim() || '+91 98765 00000',
        role: currentInviteDesignation.defaultRole || 'campaign_manager',
        designation: currentInviteDesignation.title,
        tierLevel: currentInviteDesignation.tierLevel || 1,
        scopeLevel: inviteScopeLevel,
        assignedScope: inviteScopeLevel === 'PC' ? `${defaultPc.name} Apex Scope` : `${defaultPc.name} • Assembly Segment`,
        pcName: defaultPc.name,
        constituencyName: defaultPc.name,
        electionType: candidate?.electionType || 'parliamentary',
        acId: inviteAcId,
        reportingManagerId: candidateId,
        reportingManagerName: candidateName,
        managerId: candidateId,
        isDirectAdd: isDirectActivateManager,
        permissions: invitePermissions,
        status: isDirectActivateManager ? 'Active' : 'Invited'
      };

      const currentActor = {
        id: candidateId,
        userId: candidateId,
        name: candidateName,
        role: 'candidate'
      };

      await addOrAssignCampaignManager(candidateId, payload, currentActor);

      showToast?.(
        isDirectActivateManager
          ? `Campaign Manager "${payload.name}" (${payload.designation}) added and activated successfully in PostgreSQL!`
          : `Official manager invitation generated and dispatched to ${payload.email}!`
      );
      resetInviteForm();
      setActiveMode(null);
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('[Manager Onboarding Error]', err);
      const errorMessage = err.message || 'Failed to save and activate campaign manager in PostgreSQL database.';
      setInviteFormErrors(prev => ({ ...prev, server: errorMessage }));
      if (showToast) {
        showToast(errorMessage, 'error');
      }
    } finally {
      setIsSubmittingInvite(false);
    }
  };

  // Handle File Upload & Parse for Bulk Import
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportedFile(file);
    setImportError('');
    setIsParsingFile(true);
    try {
      const result = await parseAndValidateTeamRoster(file, candidate, activeManagersList);
      setParsedRoster(result);
    } catch (err) {
      const msg = err.message || 'Failed to parse roster file.';
      setImportError(msg);
      showToast?.(msg, 'error');
      setImportedFile(null);
      setParsedRoster(null);
    } finally {
      setIsParsingFile(false);
    }
  };

  // Submit Bulk Import to Backend API
  const handleExecuteImport = async () => {
    setImportError('');
    if (!parsedRoster || !parsedRoster.rows) {
      const msg = 'No parsed roster available to import.';
      setImportError(msg);
      showToast?.(msg, 'error');
      return;
    }

    const eligibleRows = parsedRoster.rows.filter(r =>
      r.status === 'valid' || r.isValid || (duplicateAction === 'update' && r.status === 'duplicate')
    );

    if (eligibleRows.length === 0) {
      const msg = 'No valid rows available to import.';
      setImportError(msg);
      showToast?.(msg, 'error');
      return;
    }

    setIsSubmittingImport(true);
    try {
      const validRows = eligibleRows.map(r => r.rawRow || r);
      const res = await bulkImportTeamMembers(candidateId, validRows, duplicateAction);

      showToast?.(`Import Completed: ${res.summary?.importedCount || res.importedCount || 0} imported, ${res.summary?.updatedCount || res.updatedCount || 0} updated, ${res.summary?.skippedCount || res.skippedCount || 0} skipped.`);
      resetImportState();
      setActiveMode(null);
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Bulk import execution error:', err);
      const commitStatus = err.databaseCommitStatus ? ` (${err.databaseCommitStatus})` : '';
      const msg = `Bulk Import Error: ${err.message}${commitStatus}`;
      setImportError(msg);
      showToast?.(msg, 'error');
    } finally {
      setIsSubmittingImport(false);
    }
  };

  if (hideHeader && !activeMode) {
    return null;
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden transition-all duration-200">
      {/* Control Header & Action Triggers */}
      {!hideHeader && (
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-50 via-white to-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold border border-blue-200">
                <Shield className="w-3 h-3 text-blue-600" />
                <span>Team Command Authority</span>
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-semibold text-slate-600">
                {constituencyName}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
              <span>Team Member Management</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Add team personnel directly, invite senior campaign managers, or batch import/export roster via CSV/XLSX.
            </p>
          </div>

          {/* Action Switcher Buttons (Matching Top Action Bar) */}
          <div className="flex flex-wrap items-center gap-2">
            {/* 1. + Add Team Member Directly */}
            <button
              type="button"
              onClick={() => setActiveMode(prev => prev === 'add' ? null : 'add')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                activeMode === 'add'
                  ? 'bg-emerald-600 text-white shadow-emerald-600/30'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-300'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>+ Add Team Member Directly</span>
              {activeMode === 'add' ? <ChevronUp className="w-3.5 h-3.5 ml-0.5" /> : <ChevronDown className="w-3.5 h-3.5 ml-0.5" />}
            </button>

            {/* 2. Import / Export (CSV/XLSX) */}
            <button
              type="button"
              onClick={() => setActiveMode(prev => prev === 'import_export' ? null : 'import_export')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                activeMode === 'import_export'
                  ? 'bg-amber-600 text-white shadow-amber-600/30'
                  : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-300'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Import / Export (CSV/XLSX)</span>
              {activeMode === 'import_export' ? <ChevronUp className="w-3.5 h-3.5 ml-0.5" /> : <ChevronDown className="w-3.5 h-3.5 ml-0.5" />}
            </button>

            {/* 3. + Manager */}
            <button
              type="button"
              onClick={() => setActiveMode(prev => prev === 'manager' ? null : 'manager')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                activeMode === 'manager'
                  ? 'bg-blue-600 text-white shadow-blue-600/30'
                  : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-300'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+ Manager</span>
              {activeMode === 'manager' ? <ChevronUp className="w-3.5 h-3.5 ml-0.5" /> : <ChevronDown className="w-3.5 h-3.5 ml-0.5" />}
            </button>

            {/* 4. Invite */}
            <button
              type="button"
              onClick={() => setActiveMode(prev => prev === 'invite' ? null : 'invite')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                activeMode === 'invite'
                  ? 'bg-indigo-700 text-white shadow-indigo-700/30'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-300'
              }`}
            >
              <Send className="w-3.5 h-3.5 text-indigo-500" />
              <span>Invite</span>
              {activeMode === 'invite' ? <ChevronUp className="w-3.5 h-3.5 ml-0.5" /> : <ChevronDown className="w-3.5 h-3.5 ml-0.5" />}
            </button>

            {/* 5. Import History & Reports */}
            {onOpenHistoryModal && (
              <button
                type="button"
                onClick={onOpenHistoryModal}
                className="flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer bg-slate-900 text-white hover:bg-slate-800 border border-slate-700"
                title="View detailed bulk import transaction history & status reports"
              >
                <History className="w-3.5 h-3.5 text-indigo-300" />
                <span>Import History & Reports</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. DIRECT DATA-ENTRY FORM (+ Add Team Member) */}
      {/* ========================================================= */}
      {activeMode === 'add' && (
        <form onSubmit={handleSaveTeamMember} className="p-5 sm:p-6 bg-slate-50/50 border-b border-slate-200 animate-fade-in">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                <CheckSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Direct Team Member Data Entry</h3>
                <p className="text-[11px] text-slate-500">Instantly register and activate campaign field personnel in PostgreSQL.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveMode(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={addName}
                onChange={(e) => {
                  setAddName(e.target.value);
                  if (addFormErrors.name) setAddFormErrors(prev => ({ ...prev, name: null }));
                }}
                placeholder="Enter full name"
                className={`w-full px-3 py-2 bg-white rounded-xl border text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none ${
                  addFormErrors.name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {addFormErrors.name && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1">{addFormErrors.name}</p>
              )}
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email Address <span className="text-slate-400 text-[10px] font-normal">(optional)</span>
              </label>
              <input
                type="email"
                value={addEmail}
                onChange={(e) => {
                  setAddEmail(e.target.value);
                  if (addFormErrors.email) setAddFormErrors(prev => ({ ...prev, email: null }));
                }}
                placeholder="name@campaign.in"
                className={`w-full px-3 py-2 bg-white rounded-xl border text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none ${
                  addFormErrors.email ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {addFormErrors.email && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1">{addFormErrors.email}</p>
              )}
            </div>

            {/* Mobile Phone */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mobile Phone <span className="text-slate-400 text-[10px] font-normal">(10 Digits)</span>
              </label>
              <input
                type="tel"
                value={addPhone}
                onChange={(e) => {
                  setAddPhone(e.target.value);
                  if (addFormErrors.phone) setAddFormErrors(prev => ({ ...prev, phone: null }));
                }}
                placeholder="e.g. 9876543210"
                className={`w-full px-3 py-2 bg-white rounded-xl border text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none ${
                  addFormErrors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {addFormErrors.phone && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1">{addFormErrors.phone}</p>
              )}
            </div>

            {/* Designation Selector (24 Designations grouped by tier) */}
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  Designation / Operational Post <span className="text-rose-500">*</span>
                </label>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold border ${currentAddDesignation.badgeColor}`}>
                  Tier {currentAddDesignation.tierLevel} • {currentAddDesignation.category}
                </span>
              </div>
              <select
                value={addDesignationId}
                onChange={(e) => setAddDesignationId(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              >
                <optgroup label="Tier 1 — Executive Command">
                  {EXPANDED_DESIGNATION_MASTER.filter(d => d.tierLevel === 1).map(d => (
                    <option key={d.id} value={d.id}>{d.title}</option>
                  ))}
                </optgroup>
                <optgroup label="Tier 2 — Coordination & Governance">
                  {EXPANDED_DESIGNATION_MASTER.filter(d => d.tierLevel === 2).map(d => (
                    <option key={d.id} value={d.id}>{d.title}</option>
                  ))}
                </optgroup>
                <optgroup label="Tier 3 — Booth & Wing Leadership">
                  {EXPANDED_DESIGNATION_MASTER.filter(d => d.tierLevel === 3).map(d => (
                    <option key={d.id} value={d.id}>{d.title}</option>
                  ))}
                </optgroup>
                <optgroup label="Tier 4 — Grassroots Cadre & Field">
                  {EXPANDED_DESIGNATION_MASTER.filter(d => d.tierLevel === 4).map(d => (
                    <option key={d.id} value={d.id}>{d.title}</option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Reporting Manager */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reporting Manager / Direct Command
              </label>
              <select
                value={addManagerId}
                onChange={(e) => setAddManagerId(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              >
                <option value={candidateId}>👑 Candidate Direct Command ({candidateName})</option>
                {activeManagersList.map((m) => (
                  <option key={m.id || m.memberId} value={m.id || m.memberId}>
                    👤 {m.name} ({m.designation || 'Manager'})
                  </option>
                ))}
              </select>
            </div>

            {/* Scope Level */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Operational Scope Level
              </label>
              <select
                value={addScopeLevel}
                onChange={(e) => setAddScopeLevel(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              >
                {FIELD_SCOPE_LEVELS.map(s => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>

            {/* Assembly Segment */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Assembly Segment (AC)
              </label>
              <select
                value={addAcId}
                onChange={(e) => setAddAcId(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              >
                {(currentAddPc?.acs || []).map(ac => (
                  <option key={ac.id} value={ac.id}>{ac.name} ({ac.id})</option>
                ))}
              </select>
            </div>

            {/* Ward / Locality */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ward / Mandal / Sector
              </label>
              <select
                value={addWard}
                onChange={(e) => setAddWard(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              >
                {electoralWards.map(w => (
                  <option key={w.id || w.name} value={w.name}>{w.name}</option>
                ))}
                {electoralWards.length === 0 && (
                  <option value="">No wards available</option>
                )}
              </select>
            </div>

            {/* Booth & Panna inputs */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Assigned Booth Number
              </label>
              <select
                value={addBoothId}
                onChange={(e) => setAddBoothId(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              >
                {electoralBooths.map(b => {
                  const code = b.booth_code || `BTH-${b.booth_number || b.id}`;
                  const name = b.name || `Booth #${b.booth_number}`;
                  return (
                    <option key={b.id || code} value={code}>{name}</option>
                  );
                })}
                {electoralBooths.length === 0 && (
                  <option value="">No booths available</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Panna / Page No. <span className="text-slate-400 text-[10px] font-normal">(if Panna Pramukh)</span>
              </label>
              <input
                type="text"
                value={addPanna}
                onChange={(e) => setAddPanna(e.target.value)}
                placeholder="e.g. Page 14 (Voters 1-30)"
                className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {/* Password Generator */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                <span>Access Passkey</span>
                <span className="text-[10px] text-emerald-600 font-bold">Auto-Generated</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={addPassword}
                  readOnly
                  className="w-full px-3 py-2 bg-slate-100 rounded-xl border border-slate-300 text-xs font-mono text-slate-700 select-all"
                />
                <button
                  type="button"
                  onClick={() => setAddPassword(`Camp@${Math.floor(1000 + Math.random() * 9000)}`)}
                  className="absolute right-2 top-2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  title="Generate new passkey"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Server Error Alert Banner */}
          {addFormErrors.server && (
            <div className="mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-800 flex items-start space-x-2 animate-shake">
              <span className="font-black text-rose-600">ERROR:</span>
              <span className="flex-1">{addFormErrors.server}</span>
              <button
                type="button"
                onClick={() => setAddFormErrors(prev => ({ ...prev, server: null }))}
                className="text-rose-400 hover:text-rose-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex items-center justify-end space-x-2.5 mt-5 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={resetAddForm}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setActiveMode(null)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingAdd}
              className="flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-black shadow-md shadow-emerald-600/30 transition-all cursor-pointer"
            >
              <CheckSquare className="w-4 h-4" />
              <span>{isSubmittingAdd ? 'Saving to Database...' : 'Save & Onboard Member'}</span>
            </button>
          </div>
        </form>
      )}

      {/* ========================================================= */}
      {/* 2. MANAGER INVITATION / DIRECT ACTIVATION FORM (+ Manager / Invite) */}
      {/* ========================================================= */}
      {(activeMode === 'invite' || activeMode === 'manager') && (
        <form onSubmit={handleSendManagerInvite} className="p-5 sm:p-6 bg-slate-50/50 border-b border-slate-200 animate-fade-in">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs">
                <UserPlus className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {activeMode === 'manager' ? 'Direct Campaign Manager Onboarding & Activation' : 'Executive Campaign Manager Invitation'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {activeMode === 'manager'
                    ? 'Directly onboard, configure command scope, and immediately activate Tier 1 & Tier 2 campaign leadership.'
                    : 'Dispatch secure cryptographic invite tokens for Tier 1 & Tier 2 campaign leadership.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveMode(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Manager Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Manager Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={inviteName}
                onChange={(e) => {
                  setInviteName(e.target.value);
                  if (inviteFormErrors.name) setInviteFormErrors(prev => ({ ...prev, name: null }));
                }}
                placeholder="Enter manager full name"
                className={`w-full px-3 py-2 bg-white rounded-xl border text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none ${
                  inviteFormErrors.name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {inviteFormErrors.name && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1">{inviteFormErrors.name}</p>
              )}
            </div>

            {/* Official Email */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Official Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => {
                  setInviteEmail(e.target.value);
                  if (inviteFormErrors.email) setInviteFormErrors(prev => ({ ...prev, email: null }));
                }}
                placeholder="e.g. rajesh.manager@campaign.in"
                className={`w-full px-3 py-2 bg-white rounded-xl border text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none ${
                  inviteFormErrors.email ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {inviteFormErrors.email && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1">{inviteFormErrors.email}</p>
              )}
            </div>

            {/* Mobile Phone */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mobile Phone
              </label>
              <input
                type="tel"
                value={invitePhone}
                onChange={(e) => {
                  setInvitePhone(e.target.value);
                  if (inviteFormErrors.phone) setInviteFormErrors(prev => ({ ...prev, phone: null }));
                }}
                placeholder="e.g. 9811122233"
                className={`w-full px-3 py-2 bg-white rounded-xl border text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none ${
                  inviteFormErrors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {inviteFormErrors.phone && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1">{inviteFormErrors.phone}</p>
              )}
            </div>

            {/* Executive Designation */}
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  Executive Designation <span className="text-rose-500">*</span>
                </label>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold border ${currentInviteDesignation.badgeColor}`}>
                  Tier {currentInviteDesignation.tierLevel} • {currentInviteDesignation.category}
                </span>
              </div>
              <select
                value={inviteDesignationId}
                onChange={(e) => setInviteDesignationId(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
              >
                <optgroup label="Tier 1 — Executive Command">
                  {EXPANDED_DESIGNATION_MASTER.filter(d => d.tierLevel === 1).map(d => (
                    <option key={d.id} value={d.id}>{d.title}</option>
                  ))}
                </optgroup>
                <optgroup label="Tier 2 — Coordination & Governance">
                  {EXPANDED_DESIGNATION_MASTER.filter(d => d.tierLevel === 2).map(d => (
                    <option key={d.id} value={d.id}>{d.title}</option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Scope Level */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Command Jurisdiction Scope
              </label>
              <select
                value={inviteScopeLevel}
                onChange={(e) => setInviteScopeLevel(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
              >
                <option value="PC">Apex Constituency Scope ({defaultPc.name})</option>
                <option value="AC">Assembly Segment (AC Level)</option>
                <option value="District">District Administrative Scope</option>
                <option value="Zone">Zonal Multi-Ward Scope</option>
              </select>
            </div>
          </div>

          {/* Direct Activation vs Email Invite Toggle */}
          <div className="mt-4 p-3 rounded-xl bg-blue-50/60 border border-blue-200/80 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <input
                type="checkbox"
                id="direct_active_mgr"
                checked={isDirectActivateManager}
                onChange={(e) => setIsDirectActivateManager(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
              />
              <label htmlFor="direct_active_mgr" className="text-xs font-bold text-blue-900 cursor-pointer">
                Bypass Invitation Acceptance & Activate Manager Immediately
              </label>
            </div>
            <span className="text-[11px] text-blue-700 font-medium">
              Status: <strong className="font-extrabold">{isDirectActivateManager ? 'Active Instant' : 'Pending Invitation'}</strong>
            </span>
          </div>

          {/* Server Error Alert Banner */}
          {inviteFormErrors.server && (
            <div className="mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-800 flex items-start space-x-2 animate-shake">
              <span className="font-black text-rose-600">ERROR:</span>
              <span className="flex-1">{inviteFormErrors.server}</span>
              <button
                type="button"
                onClick={() => setInviteFormErrors(prev => ({ ...prev, server: null }))}
                className="text-rose-400 hover:text-rose-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex items-center justify-end space-x-2.5 mt-5 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={resetInviteForm}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setActiveMode(null)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingInvite}
              className="flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-black shadow-md shadow-blue-600/30 transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmittingInvite ? 'Dispatching Invite...' : (isDirectActivateManager ? 'Save & Activate Manager' : 'Send Official Manager Invite')}</span>
            </button>
          </div>
        </form>
      )}

      {/* ========================================================= */}
      {/* 3. SPREADSHEET IMPORT / EXPORT HUB */}
      {/* ========================================================= */}
      {activeMode === 'import_export' && (
        <div className="p-5 sm:p-6 bg-slate-50/50 border-b border-slate-200 animate-fade-in space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Roster Import & Export Center (CSV / XLSX)</h3>
                <p className="text-[11px] text-slate-500">Bulk operations supporting all 24 canonical designations and 4 hierarchy tiers.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveMode(null);
                resetImportState();
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {importError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between gap-2">
              <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />{importError}</span>
              <button type="button" onClick={() => setImportError('')} className="text-rose-500 hover:text-rose-700"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          {/* Quick Actions Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Download XLSX Template */}
            <button
              type="button"
              onClick={() => downloadXlsxTemplate(candidate)}
              className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/30 transition-all text-left group cursor-pointer shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                <Download className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
              </div>
              <div className="font-bold text-xs text-slate-800 mt-2">Excel (.xlsx) Template</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Pre-filled with 24 designations & sample rows</div>
            </button>

            {/* Download CSV Template */}
            <button
              type="button"
              onClick={() => downloadCsvTemplate(candidate)}
              className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/30 transition-all text-left group cursor-pointer shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <FileText className="w-5 h-5 text-blue-600" />
                <Download className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
              </div>
              <div className="font-bold text-xs text-slate-800 mt-2">CSV (.csv) Template</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Standard comma-separated format</div>
            </button>

            {/* Export Roster XLSX */}
            <button
              type="button"
              onClick={() => exportTeamRosterToXLSX(candidate, teamData.all || [])}
              className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/30 transition-all text-left group cursor-pointer shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
                <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-600" />
              </div>
              <div className="font-bold text-xs text-slate-800 mt-2">Export Full Roster (XLSX)</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{teamData.all?.length || 0} members with tier metadata</div>
            </button>

            {/* Export Roster CSV */}
            <button
              type="button"
              onClick={() => exportTeamToCsv(candidate, teamData.all || [])}
              className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/30 transition-all text-left group cursor-pointer shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <FileText className="w-5 h-5 text-slate-700" />
                <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-600" />
              </div>
              <div className="font-bold text-xs text-slate-800 mt-2">Export Full Roster (CSV)</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{teamData.all?.length || 0} members in CSV format</div>
            </button>
          </div>

          {/* Drag & Drop Upload Box */}
          <div className="p-5 rounded-2xl bg-white border-2 border-dashed border-slate-300 hover:border-amber-500 transition-colors">
            <div className="flex flex-col items-center justify-center text-center">
              <UploadCloud className="w-8 h-8 text-amber-600 mb-2" />
              <p className="text-xs font-bold text-slate-800">
                {importedFile ? importedFile.name : 'Upload Team Cadre Roster (XLSX or CSV)'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Drag & drop or click to upload. Server automatically validates all 24 designations and derives tiers.
              </p>
              <label className="mt-3 inline-flex items-center space-x-1.5 px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-xs cursor-pointer">
                <span>Browse File</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Parsed Preview Table & Submission */}
          {parsedRoster && (() => {
            const eligibleRows = (parsedRoster.rows || []).filter(r => 
              r.status === 'valid' || r.isValid || (duplicateAction === 'update' && r.status === 'duplicate')
            );
            const validCountDisplay = eligibleRows.length;
            const totalRowsCount = (parsedRoster.rows || []).length;
            const invalidCountDisplay = totalRowsCount - validCountDisplay;

            return (
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-800">Validation Results:</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                      {validCountDisplay} Valid
                    </span>
                    {invalidCountDisplay > 0 && (
                      <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[11px] font-bold">
                        {invalidCountDisplay} Invalid / Skipped
                      </span>
                    )}
                  </div>

                  {/* Duplicate Policy Selection */}
                  <div className="flex items-center space-x-2 text-xs">
                    <span className="font-semibold text-slate-600 text-[11px]">Duplicate Action:</span>
                    <select
                      value={duplicateAction}
                      onChange={(e) => setDuplicateAction(e.target.value)}
                      className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                    >
                      <option value="skip">Skip Existing</option>
                      <option value="update">Update Existing</option>
                    </select>
                  </div>
                </div>

                {/* Table Preview of first 10 items */}
                <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-48 overflow-y-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Name</th>
                        <th className="px-3 py-2">Designation</th>
                        <th className="px-3 py-2">Derived Tier</th>
                        <th className="px-3 py-2">Scope</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {parsedRoster.rows.slice(0, 10).map((r, idx) => {
                        const isRowEligible = r.status === 'valid' || r.isValid || (duplicateAction === 'update' && r.status === 'duplicate');
                        const rowErrorText = r.errors && r.errors.length > 0 ? r.errors[0] : (r.issues && r.issues.length > 0 ? (r.issues[0].message || r.issues[0].code) : (r.status === 'duplicate' ? 'Duplicate Record' : 'Validation Error'));

                        return (
                          <tr key={idx} className={isRowEligible ? 'bg-white' : 'bg-rose-50/50'}>
                            <td className="px-3 py-1.5 font-mono text-slate-500">{r.rowNumber || idx + 1}</td>
                            <td className="px-3 py-1.5 font-bold text-slate-900">{r.name || r['Full Name']}</td>
                            <td className="px-3 py-1.5 text-slate-700">{r.designation || r['Designation']}</td>
                            <td className="px-3 py-1.5 font-bold">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] ${r.badgeColor || 'bg-slate-100 text-slate-700'}`}>
                                {r.tierName || 'Tier 4'}
                              </span>
                            </td>
                            <td className="px-3 py-1.5 text-slate-600">{r.ward || r.assignedScope || r.territory || 'Ward Scope'}</td>
                            <td className="px-3 py-1.5">
                              {isRowEligible ? (
                                <span className="text-emerald-600 font-bold flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> {r.status === 'duplicate' ? 'Update Ready' : 'Ready'}
                                </span>
                              ) : (
                                <span className="text-rose-600 font-bold flex items-center gap-1" title={r.errors?.join(', ') || rowErrorText}>
                                  <AlertTriangle className="w-3 h-3" /> {rowErrorText}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Confirm Import Button */}
                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={resetImportState}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Clear File
                  </button>
                  <button
                    type="button"
                    onClick={handleExecuteImport}
                    disabled={isSubmittingImport || validCountDisplay === 0}
                    className="flex items-center space-x-1.5 px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-black shadow-sm cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isSubmittingImport ? 'Importing to PostgreSQL...' : `Confirm & Import ${validCountDisplay} Members`}</span>
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

export default TeamMemberManagementPanel;
