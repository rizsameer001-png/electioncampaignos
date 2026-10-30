import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Plus,
  Check,
  Trash2,
  Search,
  AlertCircle,
  Building,
  MapPin,
  Layers,
  CheckCircle2,
  ChevronDown,
  AlertTriangle,
  ListOrdered,
  Vote,
  Sparkles
} from 'lucide-react';
import electoralHubService from '../../services/electoralHubService';

export function PhaseConstituencyManagerModal({
  isOpen,
  isEdit = false,
  phaseForm,
  setPhaseForm,
  onSubmit,
  onClose,
  elections = [],
  states = [],
  pcs = [],
  acs = [],
  districts = [],
  onPcCreated,
  onAcCreated,
  showError,
  showNotification
}) {
  if (!isOpen) return null;

  // Search & Filter State
  const [pcSearchQuery, setPcSearchQuery] = useState('');
  const [acSearchQuery, setAcSearchQuery] = useState('');
  const [isPcDropdownOpen, setIsPcDropdownOpen] = useState(false);
  const [isAcDropdownOpen, setIsAcDropdownOpen] = useState(false);

  // Missing Geography Sub-modals State
  const [showCreatePcModal, setShowCreatePcModal] = useState(false);
  const [showCreateAcModal, setShowCreateAcModal] = useState(false);
  const [creatingPc, setCreatingPc] = useState(false);
  const [creatingAc, setCreatingAc] = useState(false);

  // Sub-modal Forms
  const [newPcForm, setNewPcForm] = useState({
    name: '',
    pc_code: '',
    pc_number: '',
    category: 'GEN',
    total_electors: 1800000,
    state_id: phaseForm.state_id || 1
  });

  const [newAcForm, setNewAcForm] = useState({
    name: '',
    ac_code: '',
    ac_number: '',
    category: 'GEN',
    total_electors: 350000,
    total_booths: 350,
    state_id: phaseForm.state_id || 1,
    district_id: '',
    pc_id: ''
  });

  // State lookup helper
  const currentState = useMemo(() => {
    return states.find(s => String(s.id) === String(phaseForm.state_id)) || null;
  }, [states, phaseForm.state_id]);

  // Lookup map for PCs by ID
  const pcsMap = useMemo(() => {
    const map = {};
    pcs.forEach(p => { map[p.id] = p; });
    return map;
  }, [pcs]);

  // Lookup map for ACs by ID
  const acsMap = useMemo(() => {
    const map = {};
    acs.forEach(a => { map[a.id] = a; });
    return map;
  }, [acs]);

  // Filtered PCs belonging to the canonical state
  const statePcs = useMemo(() => {
    if (!phaseForm.state_id) return pcs;
    return pcs.filter(p => String(p.state_id) === String(phaseForm.state_id));
  }, [pcs, phaseForm.state_id]);

  // Available PCs for assignment (in this state, excluding already assigned)
  const availablePcs = useMemo(() => {
    const assignedSet = new Set(phaseForm.assigned_pcs || []);
    return statePcs
      .filter(p => !assignedSet.has(p.id))
      .filter(p => {
        if (!pcSearchQuery.trim()) return true;
        const q = pcSearchQuery.toLowerCase().trim();
        return (
          (p.name || '').toLowerCase().includes(q) ||
          (p.pc_code || '').toLowerCase().includes(q) ||
          String(p.pc_number || '').includes(q)
        );
      });
  }, [statePcs, phaseForm.assigned_pcs, pcSearchQuery]);

  // Eligible ACs belonging to the selected PCs
  const eligibleAcs = useMemo(() => {
    const assignedPcSet = new Set(phaseForm.assigned_pcs || []);
    if (assignedPcSet.size === 0) return [];
    return acs.filter(a => assignedPcSet.has(a.pc_id));
  }, [acs, phaseForm.assigned_pcs]);

  // Available ACs for assignment (belong to assigned PCs, excluding already assigned)
  const availableAcs = useMemo(() => {
    const assignedAcSet = new Set(phaseForm.assigned_acs || []);
    return eligibleAcs
      .filter(a => !assignedAcSet.has(a.id))
      .filter(a => {
        if (!acSearchQuery.trim()) return true;
        const q = acSearchQuery.toLowerCase().trim();
        const parentPc = pcsMap[a.pc_id];
        return (
          (a.name || '').toLowerCase().includes(q) ||
          (a.ac_code || '').toLowerCase().includes(q) ||
          String(a.ac_number || '').includes(q) ||
          (parentPc?.name || '').toLowerCase().includes(q)
        );
      });
  }, [eligibleAcs, phaseForm.assigned_acs, acSearchQuery, pcsMap]);

  // Filtered districts for state
  const stateDistricts = useMemo(() => {
    if (!phaseForm.state_id) return districts;
    return districts.filter(d => String(d.state_id) === String(phaseForm.state_id));
  }, [districts, phaseForm.state_id]);

  // Ensure total_constituencies is always synced strictly to assigned ACs count
  useEffect(() => {
    const acCount = Array.isArray(phaseForm.assigned_acs) ? phaseForm.assigned_acs.length : 0;
    if (phaseForm.total_constituencies !== acCount) {
      setPhaseForm(prev => ({
        ...prev,
        total_constituencies: acCount
      }));
    }
  }, [phaseForm.assigned_acs]);

  // -------------------------------------------------------------
  // PC ASSIGNMENT HANDLERS
  // -------------------------------------------------------------
  const handleAssignPc = (pcId) => {
    const numId = parseInt(pcId, 10);
    if (isNaN(numId)) return;
    const current = Array.isArray(phaseForm.assigned_pcs) ? phaseForm.assigned_pcs : [];
    if (current.includes(numId)) return;

    setPhaseForm(prev => ({
      ...prev,
      assigned_pcs: [...current, numId]
    }));
    setPcSearchQuery('');
    setIsPcDropdownOpen(false);
  };

  const handleRemovePc = (pcId) => {
    const numId = parseInt(pcId, 10);
    const pcObj = pcsMap[numId] || { name: `PC #${numId}` };

    // Find all currently assigned ACs that belong to this PC
    const dependentAcs = (phaseForm.assigned_acs || [])
      .map(acId => acsMap[acId])
      .filter(a => a && a.pc_id === numId);

    if (dependentAcs.length > 0) {
      const namesPreview = dependentAcs.slice(0, 3).map(a => `• ${a.name} (${a.ac_code || `AC-${a.id}`})`).join('\n');
      const moreCount = dependentAcs.length > 3 ? `\n...and ${dependentAcs.length - 3} more` : '';
      const confirmed = window.confirm(
        `Removing Parliamentary Constituency "${pcObj.name}" will also unassign its ${dependentAcs.length} assigned Assembly Constituencies:\n\n${namesPreview}${moreCount}\n\nDo you want to proceed?`
      );
      if (!confirmed) return;

      const nextPcs = (phaseForm.assigned_pcs || []).filter(id => id !== numId);
      const dependentIds = new Set(dependentAcs.map(a => a.id));
      const nextAcs = (phaseForm.assigned_acs || []).filter(id => !dependentIds.has(id));

      setPhaseForm(prev => ({
        ...prev,
        assigned_pcs: nextPcs,
        assigned_acs: nextAcs,
        total_constituencies: nextAcs.length
      }));
      showNotification?.(`Unassigned PC "${pcObj.name}" and cleared ${dependentAcs.length} dependent Assembly Constituencies.`);
    } else {
      const nextPcs = (phaseForm.assigned_pcs || []).filter(id => id !== numId);
      setPhaseForm(prev => ({
        ...prev,
        assigned_pcs: nextPcs
      }));
    }
  };

  // -------------------------------------------------------------
  // AC ASSIGNMENT HANDLERS
  // -------------------------------------------------------------
  const handleAssignAc = (acId) => {
    const numId = parseInt(acId, 10);
    if (isNaN(numId)) return;
    const current = Array.isArray(phaseForm.assigned_acs) ? phaseForm.assigned_acs : [];
    if (current.includes(numId)) return;

    const acObj = acsMap[numId];
    if (acObj && acObj.pc_id && !phaseForm.assigned_pcs.includes(acObj.pc_id)) {
      showError?.(`Cannot assign AC "${acObj.name}": parent Parliamentary Constituency is not assigned to this phase.`);
      return;
    }

    const nextAcs = [...current, numId];
    setPhaseForm(prev => ({
      ...prev,
      assigned_acs: nextAcs,
      total_constituencies: nextAcs.length
    }));
    setAcSearchQuery('');
    setIsAcDropdownOpen(false);
  };

  const handleRemoveAc = (acId) => {
    const numId = parseInt(acId, 10);
    const nextAcs = (phaseForm.assigned_acs || []).filter(id => id !== numId);
    setPhaseForm(prev => ({
      ...prev,
      assigned_acs: nextAcs,
      total_constituencies: nextAcs.length
    }));
  };

  const handleAssignAllEligibleAcs = () => {
    if (eligibleAcs.length === 0) {
      showError?.('No eligible Assembly Constituencies found under the selected PCs.');
      return;
    }
    const currentAcs = new Set(phaseForm.assigned_acs || []);
    eligibleAcs.forEach(a => currentAcs.add(a.id));
    const nextAcs = [...currentAcs];

    setPhaseForm(prev => ({
      ...prev,
      assigned_acs: nextAcs,
      total_constituencies: nextAcs.length
    }));
    showNotification?.(`Assigned all ${nextAcs.length} Assembly Constituencies for the selected PCs.`);
  };

  // -------------------------------------------------------------
  // STATE SELECTION CHANGE HANDLER
  // -------------------------------------------------------------
  const handleStateChange = (newStateId) => {
    const parsedId = parseInt(newStateId, 10);
    if (parsedId === phaseForm.state_id) return;

    const hasAssignments = (phaseForm.assigned_pcs && phaseForm.assigned_pcs.length > 0) ||
                           (phaseForm.assigned_acs && phaseForm.assigned_acs.length > 0);

    if (hasAssignments) {
      const ok = window.confirm(
        'Changing the Canonical State will unassign all currently selected Parliamentary and Assembly Constituencies for this phase. Do you want to proceed?'
      );
      if (!ok) return;
    }

    setPhaseForm(prev => ({
      ...prev,
      state_id: parsedId,
      assigned_pcs: [],
      assigned_acs: [],
      total_constituencies: 0
    }));
    setPcSearchQuery('');
    setAcSearchQuery('');
  };

  // -------------------------------------------------------------
  // MISSING GEOGRAPHY: ADD NEW PC TO HUB
  // -------------------------------------------------------------
  const handleOpenCreatePcModal = () => {
    const nextNum = statePcs.length + 1;
    const stateCode = currentState?.state_code || 'ST';
    setNewPcForm({
      name: '',
      pc_code: `PC-${stateCode}-${String(nextNum).padStart(2, '0')}`,
      pc_number: nextNum,
      category: 'GEN',
      total_electors: 1800000,
      state_id: phaseForm.state_id || 1
    });
    setShowCreatePcModal(true);
  };

  const handleCreateNewPc = async (e) => {
    e.preventDefault();
    if (!newPcForm.name.trim()) {
      showError?.('Parliamentary Constituency Name is required.');
      return;
    }
    if (!newPcForm.pc_code.trim()) {
      showError?.('PC Code is required.');
      return;
    }

    setCreatingPc(true);
    try {
      const payload = {
        name: newPcForm.name.trim(),
        pc_code: newPcForm.pc_code.trim().toUpperCase(),
        pc_number: parseInt(newPcForm.pc_number, 10) || 1,
        category: newPcForm.category || 'GEN',
        total_electors: parseInt(newPcForm.total_electors, 10) || 1800000,
        state_id: parseInt(newPcForm.state_id || phaseForm.state_id, 10) || 1
      };

      const res = await electoralHubService.createPc(payload);
      if (res && res.success) {
        const createdPc = res.data || res;
        showNotification?.(`PC "${createdPc.name}" created in Universal Electoral Data Hub and assigned!`);
        onPcCreated?.(createdPc);
        handleAssignPc(createdPc.id);
        setShowCreatePcModal(false);
      }
    } catch (err) {
      showError?.(err.message || 'Failed to create Parliamentary Constituency.');
    } finally {
      setCreatingPc(false);
    }
  };

  // -------------------------------------------------------------
  // MISSING GEOGRAPHY: ADD NEW AC TO HUB
  // -------------------------------------------------------------
  const handleOpenCreateAcModal = () => {
    const parentPcId = phaseForm.assigned_pcs[0] || (statePcs[0]?.id || '');
    const stateCode = currentState?.state_code || 'ST';
    const nextNum = acs.length + 1;
    const defaultDistrict = stateDistricts[0]?.id || '';

    setNewAcForm({
      name: '',
      ac_code: `AC-${stateCode}-${String(nextNum).padStart(3, '0')}`,
      ac_number: nextNum,
      category: 'GEN',
      total_electors: 350000,
      total_booths: 350,
      state_id: phaseForm.state_id || 1,
      district_id: defaultDistrict,
      pc_id: parentPcId
    });
    setShowCreateAcModal(true);
  };

  const handleCreateNewAc = async (e) => {
    e.preventDefault();
    if (!newAcForm.name.trim()) {
      showError?.('Assembly Constituency Name is required.');
      return;
    }
    if (!newAcForm.ac_code.trim()) {
      showError?.('AC Code is required.');
      return;
    }
    if (!newAcForm.pc_id) {
      showError?.('Parent Parliamentary Constituency is required for canonical hierarchy.');
      return;
    }

    setCreatingAc(true);
    try {
      const payload = {
        name: newAcForm.name.trim(),
        ac_code: newAcForm.ac_code.trim().toUpperCase(),
        ac_number: parseInt(newAcForm.ac_number, 10) || 1,
        category: newAcForm.category || 'GEN',
        total_electors: parseInt(newAcForm.total_electors, 10) || 350000,
        total_booths: parseInt(newAcForm.total_booths, 10) || 350,
        state_id: parseInt(newAcForm.state_id || phaseForm.state_id, 10) || 1,
        district_id: newAcForm.district_id ? parseInt(newAcForm.district_id, 10) : null,
        pc_id: parseInt(newAcForm.pc_id, 10)
      };

      const res = await electoralHubService.createAc(payload);
      if (res && res.success) {
        const createdAc = res.data || res;
        showNotification?.(`AC "${createdAc.name}" created in Universal Electoral Data Hub and assigned!`);
        onAcCreated?.(createdAc);
        // Ensure parent PC is assigned first if not already
        if (!phaseForm.assigned_pcs.includes(createdAc.pc_id)) {
          handleAssignPc(createdAc.pc_id);
        }
        handleAssignAc(createdAc.id);
        setShowCreateAcModal(false);
      }
    } catch (err) {
      showError?.(err.message || 'Failed to create Assembly Constituency.');
    } finally {
      setCreatingAc(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white p-6 rounded-2xl border-2 border-emerald-500 shadow-2xl max-w-4xl w-full space-y-5 animate-fade-in my-8 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black">
              <ListOrdered className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                {isEdit ? `Edit Polling Phase (P${phaseForm.phase_number})` : 'Add Polling Phase Schedule'}
              </h3>
              <p className="text-xs text-slate-500">
                Universal Electoral Data Hub dynamic PC & AC allocation with canonical hierarchy.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={onSubmit} className="space-y-5">
          {/* Row 1: Target Election, Phase Number, Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Target Election *</label>
              <select
                value={phaseForm.election_id}
                onChange={e => setPhaseForm({ ...phaseForm, election_id: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
              >
                {elections.map(el => (
                  <option key={el.id} value={el.id}>{el.title}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Phase Number *</label>
              <input
                type="number"
                min="1"
                max="15"
                required
                value={phaseForm.phase_number}
                onChange={e => setPhaseForm({ ...phaseForm, phase_number: parseInt(e.target.value, 10) || 1 })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Status</label>
              <select
                value={phaseForm.status || 'Scheduled'}
                onChange={e => setPhaseForm({ ...phaseForm, status: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          {/* Row 2: Phase Name */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Phase Name / Description *</label>
            <input
              type="text"
              required
              placeholder="e.g., Phase 1: Western UP (Rohilkhand & Upper Doab)"
              value={phaseForm.phase_name}
              onChange={e => setPhaseForm({ ...phaseForm, phase_name: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
            />
          </div>

          {/* Row 3: Statutory Milestones Dates Grid */}
          <div className="p-4 bg-slate-50/70 border border-slate-200 rounded-xl space-y-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
              Statutory Polling Milestones
            </span>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">Notification</label>
                <input
                  type="date"
                  value={phaseForm.notification_date || ''}
                  onChange={e => setPhaseForm({ ...phaseForm, notification_date: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">Nomination Deadline</label>
                <input
                  type="date"
                  value={phaseForm.nomination_last_date || ''}
                  onChange={e => setPhaseForm({ ...phaseForm, nomination_last_date: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">Scrutiny Date</label>
                <input
                  type="date"
                  value={phaseForm.scrutiny_date || ''}
                  onChange={e => setPhaseForm({ ...phaseForm, scrutiny_date: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">Withdrawal Deadline</label>
                <input
                  type="date"
                  value={phaseForm.withdrawal_last_date || ''}
                  onChange={e => setPhaseForm({ ...phaseForm, withdrawal_last_date: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-800 block">Poll Date *</label>
                <input
                  type="date"
                  required
                  value={phaseForm.poll_date || ''}
                  onChange={e => setPhaseForm({ ...phaseForm, poll_date: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-emerald-50 border-2 border-emerald-400 rounded-lg text-xs font-mono font-bold text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">Counting Date</label>
                <input
                  type="date"
                  value={phaseForm.counting_date || ''}
                  onChange={e => setPhaseForm({ ...phaseForm, counting_date: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* Row 4: Canonical State Selection */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">Canonical State (Universal Electoral Data Hub) *</label>
              {currentState && (
                <span className="text-[11px] text-slate-500 font-mono">
                  Code: <strong className="text-slate-800">{currentState.state_code}</strong> • Total PCs: {statePcs.length}
                </span>
              )}
            </div>
            <select
              value={phaseForm.state_id}
              onChange={e => handleStateChange(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
            >
              {states.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.state_code})</option>
              ))}
            </select>
          </div>

          {/* ============================================================== */}
          {/* SECTION A: DYNAMIC PARLIAMENTARY CONSTITUENCIES (PCs) */}
          {/* ============================================================== */}
          <div className="p-4 bg-indigo-50/50 border border-indigo-200 rounded-2xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <Building className="w-4 h-4 text-indigo-700" />
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  1. Assign Parliamentary Constituencies (PCs)
                </h4>
                <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[10px] font-bold rounded-full font-mono">
                  {phaseForm.assigned_pcs?.length || 0} Assigned
                </span>
              </div>
              <button
                type="button"
                onClick={handleOpenCreatePcModal}
                className="px-2.5 py-1 bg-white hover:bg-indigo-50 border border-indigo-300 text-indigo-700 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Missing PC to Hub</span>
              </button>
            </div>

            {/* PC Searchable Dropdown */}
            <div className="relative">
              <div className="flex items-center space-x-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search available PCs by name or code to add..."
                    value={pcSearchQuery}
                    onFocus={() => setIsPcDropdownOpen(true)}
                    onChange={e => {
                      setPcSearchQuery(e.target.value);
                      setIsPcDropdownOpen(true);
                    }}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsPcDropdownOpen(!isPcDropdownOpen)}
                  className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center space-x-1"
                >
                  <span>Select PC</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </button>
              </div>

              {/* PC Dropdown Menu */}
              {isPcDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 max-h-52 overflow-y-auto bg-white border border-indigo-200 rounded-xl shadow-xl z-20 p-1.5 space-y-1">
                  <div className="flex items-center justify-between px-2 py-1 border-b border-slate-100 text-[10px] text-slate-400 font-bold uppercase">
                    <span>Available in {currentState?.name || 'Selected State'} ({availablePcs.length})</span>
                    <button
                      type="button"
                      onClick={() => setIsPcDropdownOpen(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      Close ✕
                    </button>
                  </div>
                  {availablePcs.length === 0 ? (
                    <div className="p-3 text-center text-xs text-slate-400 italic">
                      {pcSearchQuery ? 'No unassigned PCs match your search query.' : 'All PCs in this state are already assigned.'}
                    </div>
                  ) : (
                    availablePcs.map(pc => (
                      <button
                        key={pc.id}
                        type="button"
                        onClick={() => handleAssignPc(pc.id)}
                        className="w-full text-left px-3 py-2 hover:bg-indigo-50 rounded-lg transition-colors flex items-center justify-between text-xs cursor-pointer group"
                      >
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-900 group-hover:text-indigo-700">
                            {pc.name}
                          </span>
                          <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-mono rounded">
                            {pc.pc_code || `PC-${pc.id}`}
                          </span>
                          {pc.category && (
                            <span className="px-1.5 py-0.5 bg-indigo-100 text-indigo-700 text-[9px] font-bold rounded">
                              {pc.category}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-emerald-600 font-bold">
                          + Assign
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Assigned PC Chips */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Assigned PCs in Phase:
              </span>
              {(!phaseForm.assigned_pcs || phaseForm.assigned_pcs.length === 0) ? (
                <div className="p-3 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-400 italic bg-white/60">
                  No Parliamentary Constituencies assigned yet. Use the selector above to assign PCs.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 bg-white rounded-xl border border-slate-200">
                  {phaseForm.assigned_pcs.map(pcId => {
                    const pc = pcsMap[pcId] || { id: pcId, name: `PC #${pcId}`, pc_code: `PC-${pcId}` };
                    const acsUnderPcCount = (phaseForm.assigned_acs || []).filter(acId => acsMap[acId]?.pc_id === pcId).length;
                    return (
                      <span
                        key={pcId}
                        className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-900 rounded-lg text-xs font-semibold shadow-2xs group"
                      >
                        <Building className="w-3 h-3 text-indigo-600" />
                        <span className="font-bold">{pc.name}</span>
                        <span className="text-[10px] text-indigo-600 font-mono">({pc.pc_code})</span>
                        <span className="px-1.5 py-0.2 text-[10px] bg-indigo-200/60 text-indigo-800 rounded font-bold font-mono" title="Assigned ACs under this PC">
                          {acsUnderPcCount} ACs
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemovePc(pcId)}
                          className="ml-1 p-0.5 text-indigo-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                          title={`Unassign ${pc.name}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ============================================================== */}
          {/* SECTION B: DYNAMIC ASSEMBLY CONSTITUENCIES (ACs) */}
          {/* ============================================================== */}
          <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <Vote className="w-4 h-4 text-emerald-700" />
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  2. Assign Assembly Constituencies (ACs)
                </h4>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full font-mono">
                  {phaseForm.assigned_acs?.length || 0} Assigned
                </span>
              </div>
              <div className="flex items-center space-x-2">
                {eligibleAcs.length > 0 && availableAcs.length > 0 && (
                  <button
                    type="button"
                    onClick={handleAssignAllEligibleAcs}
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center space-x-1 shadow-2xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Assign All ACs for Selected PCs</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenCreateAcModal}
                  className="px-2.5 py-1 bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-700 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Add Missing AC to Hub</span>
                </button>
              </div>
            </div>

            {/* Check if PCs are assigned first */}
            {(!phaseForm.assigned_pcs || phaseForm.assigned_pcs.length === 0) ? (
              <div className="p-4 rounded-xl border border-amber-300 bg-amber-50/80 text-amber-900 text-xs flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Please assign one or more <strong>Parliamentary Constituencies (PCs)</strong> above first. Assembly Constituencies will be dynamically filtered according to canonical parent PC hierarchy.
                </span>
              </div>
            ) : (
              <>
                {/* AC Searchable Dropdown */}
                <div className="relative">
                  <div className="flex items-center space-x-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Search eligible ACs under selected PCs by name, code, or parent PC..."
                        value={acSearchQuery}
                        onFocus={() => setIsAcDropdownOpen(true)}
                        onChange={e => {
                          setAcSearchQuery(e.target.value);
                          setIsAcDropdownOpen(true);
                        }}
                        className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:border-emerald-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAcDropdownOpen(!isAcDropdownOpen)}
                      className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center space-x-1"
                    >
                      <span>Select AC</span>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                    </button>
                  </div>

                  {/* AC Dropdown Menu */}
                  {isAcDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-white border border-emerald-200 rounded-xl shadow-xl z-20 p-1.5 space-y-1">
                      <div className="flex items-center justify-between px-2 py-1 border-b border-slate-100 text-[10px] text-slate-400 font-bold uppercase">
                        <span>Eligible under Assigned PCs ({availableAcs.length} unassigned)</span>
                        <button
                          type="button"
                          onClick={() => setIsAcDropdownOpen(false)}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          Close ✕
                        </button>
                      </div>
                      {availableAcs.length === 0 ? (
                        <div className="p-3 text-center text-xs text-slate-400 italic">
                          {acSearchQuery
                            ? 'No eligible ACs match your search query.'
                            : 'All ACs under the selected PCs have been assigned.'}
                        </div>
                      ) : (
                        availableAcs.map(ac => {
                          const parentPc = pcsMap[ac.pc_id];
                          return (
                            <button
                              key={ac.id}
                              type="button"
                              onClick={() => handleAssignAc(ac.id)}
                              className="w-full text-left px-3 py-2 hover:bg-emerald-50 rounded-lg transition-colors flex items-center justify-between text-xs cursor-pointer group"
                            >
                              <div className="flex items-center space-x-2">
                                <span className="font-bold text-slate-900 group-hover:text-emerald-700">
                                  {ac.name}
                                </span>
                                <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-mono rounded">
                                  {ac.ac_code || `AC-${ac.id}`}
                                </span>
                                {parentPc && (
                                  <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-700 text-[9px] font-bold rounded">
                                    Parent: {parentPc.name}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-emerald-600 font-bold">
                                + Assign
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

                {/* Assigned AC Chips */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    Assigned ACs in Phase:
                  </span>
                  {(!phaseForm.assigned_acs || phaseForm.assigned_acs.length === 0) ? (
                    <div className="p-3 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-400 italic bg-white/60">
                      No Assembly Constituencies assigned yet. Select ACs from dropdown or click "Assign All ACs for Selected PCs".
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-2.5 bg-white rounded-xl border border-slate-200">
                      {phaseForm.assigned_acs.map(acId => {
                        const ac = acsMap[acId] || { id: acId, name: `AC #${acId}`, ac_code: `AC-${acId}` };
                        const parentPc = pcsMap[ac.pc_id];
                        return (
                          <span
                            key={acId}
                            className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg text-xs font-semibold shadow-2xs group"
                          >
                            <span className="font-bold">{ac.name}</span>
                            <span className="text-[10px] text-emerald-700 font-mono">({ac.ac_code})</span>
                            {parentPc && (
                              <span className="text-[9px] bg-emerald-200/60 text-emerald-800 px-1 rounded font-medium">
                                {parentPc.name}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveAc(acId)}
                              className="ml-1 p-0.5 text-emerald-500 hover:text-rose-600 rounded transition-colors cursor-pointer"
                              title={`Unassign ${ac.name}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* ============================================================== */}
          {/* SECTION C: AUTOMATIC TOTAL CONSTITUENCIES CALCULATION DISPLAY */}
          {/* ============================================================== */}
          <div className="p-4 bg-slate-900 text-white rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
            <div>
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-black uppercase tracking-wider text-emerald-400">
                  Authoritative Constituency Count
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Calculated strictly from distinct assigned Assembly Constituencies in PostgreSQL.
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <div className="text-right">
                <span className="text-2xl font-black font-mono text-emerald-400 block">
                  {phaseForm.assigned_acs?.length || 0}
                </span>
                <span className="text-[10px] text-slate-400 uppercase font-bold">
                  Total ACs Assigned
                </span>
              </div>
              <input
                type="hidden"
                name="total_constituencies"
                value={phaseForm.assigned_acs?.length || 0}
              />
            </div>
          </div>

          {/* Row 6: Description */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Phase Notes & Operational Geographic Remarks</label>
            <textarea
              rows={2}
              placeholder="e.g., Covers high-density urban clusters and sensitive border booths..."
              value={phaseForm.description || ''}
              onChange={e => setPhaseForm({ ...phaseForm, description: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-hidden"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-2 transition-all"
            >
              <Check className="w-4 h-4" />
              <span>{isEdit ? 'Update Phase in Database' : 'Commit Phase to Database'}</span>
            </button>
          </div>
        </form>

        {/* ============================================================== */}
        {/* SUB-MODAL 1: ADD NEW PC TO ELECTORAL DATA HUB */}
        {/* ============================================================== */}
        {showCreatePcModal && (
          <div className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white p-5 rounded-2xl border-2 border-indigo-500 shadow-2xl max-w-md w-full space-y-4 animate-fade-in">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <div className="flex items-center space-x-2">
                  <Building className="w-5 h-5 text-indigo-600" />
                  <h4 className="text-sm font-black text-slate-900">Add New PC to Electoral Data Hub</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreatePcModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateNewPc} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">Canonical State</label>
                  <input
                    type="text"
                    disabled
                    value={`${currentState?.name || 'State'} (${currentState?.state_code || ''})`}
                    className="w-full px-3 py-1.5 bg-slate-100 border border-slate-300 rounded-lg text-xs font-bold text-slate-600 cursor-not-allowed"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">PC Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Gorakhpur Rural"
                    value={newPcForm.name}
                    onChange={e => setNewPcForm({ ...newPcForm, name: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">PC Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., PC-UP-81"
                      value={newPcForm.pc_code}
                      onChange={e => setNewPcForm({ ...newPcForm, pc_code: e.target.value })}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 uppercase"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">PC Number *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={newPcForm.pc_number}
                      onChange={e => setNewPcForm({ ...newPcForm, pc_number: parseInt(e.target.value, 10) || 1 })}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Category</label>
                    <select
                      value={newPcForm.category}
                      onChange={e => setNewPcForm({ ...newPcForm, category: e.target.value })}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900"
                    >
                      <option value="GEN">GEN (General)</option>
                      <option value="SC">SC (Scheduled Caste)</option>
                      <option value="ST">ST (Scheduled Tribe)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Total Electors</label>
                    <input
                      type="number"
                      min="10000"
                      value={newPcForm.total_electors}
                      onChange={e => setNewPcForm({ ...newPcForm, total_electors: parseInt(e.target.value, 10) || 1800000 })}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowCreatePcModal(false)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingPc}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {creatingPc ? 'Saving...' : 'Create & Assign PC'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* SUB-MODAL 2: ADD NEW AC TO ELECTORAL DATA HUB */}
        {/* ============================================================== */}
        {showCreateAcModal && (
          <div className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white p-5 rounded-2xl border-2 border-emerald-500 shadow-2xl max-w-md w-full space-y-4 animate-fade-in">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <div className="flex items-center space-x-2">
                  <Vote className="w-5 h-5 text-emerald-600" />
                  <h4 className="text-sm font-black text-slate-900">Add New AC to Electoral Data Hub</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateAcModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateNewAc} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">Parent Parliamentary Constituency (PC) *</label>
                  <select
                    required
                    value={newAcForm.pc_id}
                    onChange={e => setNewAcForm({ ...newAcForm, pc_id: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900"
                  >
                    <option value="">-- Select Parent PC --</option>
                    {statePcs.map(pc => (
                      <option key={pc.id} value={pc.id}>
                        {pc.name} ({pc.pc_code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">District *</label>
                  <select
                    required
                    value={newAcForm.district_id}
                    onChange={e => setNewAcForm({ ...newAcForm, district_id: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900"
                  >
                    <option value="">-- Select District --</option>
                    {stateDistricts.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.district_code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">Assembly Constituency Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Varanasi Cantonment"
                    value={newAcForm.name}
                    onChange={e => setNewAcForm({ ...newAcForm, name: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">AC Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., AC-UP-390"
                      value={newAcForm.ac_code}
                      onChange={e => setNewAcForm({ ...newAcForm, ac_code: e.target.value })}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 uppercase"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">AC Number *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={newAcForm.ac_number}
                      onChange={e => setNewAcForm({ ...newAcForm, ac_number: parseInt(e.target.value, 10) || 1 })}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-700">Category</label>
                    <select
                      value={newAcForm.category}
                      onChange={e => setNewAcForm({ ...newAcForm, category: e.target.value })}
                      className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900"
                    >
                      <option value="GEN">GEN</option>
                      <option value="SC">SC</option>
                      <option value="ST">ST</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-700">Total Electors</label>
                    <input
                      type="number"
                      value={newAcForm.total_electors}
                      onChange={e => setNewAcForm({ ...newAcForm, total_electors: parseInt(e.target.value, 10) || 350000 })}
                      className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-700">Total Booths</label>
                    <input
                      type="number"
                      value={newAcForm.total_booths}
                      onChange={e => setNewAcForm({ ...newAcForm, total_booths: parseInt(e.target.value, 10) || 350 })}
                      className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowCreateAcModal(false)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingAc}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {creatingAc ? 'Saving...' : 'Create & Assign AC'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PhaseConstituencyManagerModal;
