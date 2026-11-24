import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  UserCheck,
  ShieldCheck,
  Trash2,
  X,
  AlertTriangle,
  Users,
  Briefcase,
  PauseCircle,
  Calendar,
  Layers,
  ChevronDown,
  ArrowRight,
  ShieldAlert,
  Loader2
} from 'lucide-react';
import {
  EXPANDED_DESIGNATION_MASTER,
  FIELD_SCOPE_LEVELS
} from '../../data/teamHierarchyMaster.js';

export const TeamBulkActionFloatingBar = ({
  selectedMemberIds = [],
  allMembers = [],
  candidateId,
  currentActor,
  activeManagers = [],
  onClearSelection,
  onBulkStatusUpdate,
  onBulkRoleUpdate,
  onBulkReassignManager,
  onBulkRemove
}) => {
  const [activeModal, setActiveModal] = useState(null); // 'status' | 'role' | 'reassign' | 'remove' | null
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  // Status Modal State
  const [targetStatus, setTargetStatus] = useState('Active');
  const [statusReason, setStatusReason] = useState('');

  // Role Modal State
  const [targetRole, setTargetRole] = useState('volunteer');
  const [targetDesignation, setTargetDesignation] = useState('Booth Field Volunteer & Canvasser');
  const [assignManagerForRole, setAssignManagerForRole] = useState(false);
  const [selectedManagerForRole, setSelectedManagerForRole] = useState('');

  // Reassign Modal State
  const [targetManagerId, setTargetManagerId] = useState('');

  // Remove Modal State
  const [removeReason, setRemoveReason] = useState('');

  const selectedCount = selectedMemberIds.length;
  if (selectedCount === 0) return null;

  // Resolve selected member objects
  const selectedMembers = allMembers.filter(m => 
    selectedMemberIds.includes(m.id) || selectedMemberIds.includes(m.memberId)
  );

  // Filter available designations when targetRole changes
  const availableDesignations = EXPANDED_DESIGNATION_MASTER.filter(d => d.defaultRole === targetRole);

  const handleRoleChangeSelect = (newRole) => {
    setTargetRole(newRole);
    const matching = EXPANDED_DESIGNATION_MASTER.filter(d => d.defaultRole === newRole);
    if (matching.length > 0) {
      setTargetDesignation(matching[0].title);
    }
  };

  // Submit Status Update
  const handleExecuteStatusUpdate = async () => {
    setModalError('');
    setIsSubmitting(true);
    try {
      await onBulkStatusUpdate(selectedMemberIds, targetStatus, statusReason);
      setActiveModal(null);
      setStatusReason('');
    } catch (err) {
      setModalError(err.message || 'Bulk status update failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Role Update
  const handleExecuteRoleUpdate = async () => {
    setModalError('');
    setIsSubmitting(true);
    try {
      const options = {};
      if (assignManagerForRole && selectedManagerForRole) {
        const mgr = activeManagers.find(m => (m.id === selectedManagerForRole || m.memberId === selectedManagerForRole));
        if (mgr) {
          options.reportingManagerId = mgr.id || mgr.memberId;
          options.reportingManagerName = mgr.name;
        }
      }
      await onBulkRoleUpdate(selectedMemberIds, targetRole, targetDesignation, options);
      setActiveModal(null);
    } catch (err) {
      setModalError(err.message || 'Bulk role update failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Manager Reassign
  const handleExecuteReassign = async () => {
    setModalError('');
    if (!targetManagerId) {
      setModalError('Please select a campaign manager to assign.');
      return;
    }
    const mgr = activeManagers.find(m => (m.id === targetManagerId || m.memberId === targetManagerId));
    if (!mgr) {
      setModalError('Selected manager not found.');
      return;
    }
    setIsSubmitting(true);
    try {
      await onBulkReassignManager(selectedMemberIds, mgr.id || mgr.memberId, mgr.name);
      setActiveModal(null);
    } catch (err) {
      setModalError(err.message || 'Reassign failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Remove
  const handleExecuteRemove = async () => {
    setModalError('');
    setIsSubmitting(true);
    try {
      await onBulkRemove(selectedMemberIds, removeReason);
      setActiveModal(null);
      setRemoveReason('');
    } catch (err) {
      setModalError(err.message || 'Bulk removal failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating Action Menu Bar */}
      <motion.div
        initial={{ y: 80, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 80, opacity: 0, scale: 0.95 }}
        transition={{ type: 'spring', damping: 25, stiffness: 320 }}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-4xl w-[calc(100%-2rem)] md:w-auto"
        id="bulk-team-actions-floating-bar"
      >
        <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700/80 shadow-2xl rounded-2xl p-2.5 md:p-3 text-white flex flex-col md:flex-row items-center justify-between gap-3 ring-1 ring-white/10">
          
          {/* Left: Selection Counter & Details */}
          <div className="flex items-center space-x-3 w-full md:w-auto justify-between md:justify-start px-2">
            <div className="flex items-center space-x-2.5">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs shadow-xs">
                {selectedCount}
              </span>
              <div className="leading-tight">
                <div className="text-xs font-bold text-slate-100 flex items-center space-x-1.5">
                  <span>{selectedCount} {selectedCount === 1 ? 'member' : 'members'} selected</span>
                </div>
                <div className="text-[10px] text-slate-400">Ready for bulk command</div>
              </div>
            </div>

            <button
              onClick={onClearSelection}
              className="text-[11px] text-slate-400 hover:text-slate-100 underline decoration-slate-500 hover:decoration-white transition-colors cursor-pointer px-1 py-0.5"
              title="Deselect all rows"
            >
              Clear
            </button>
          </div>

          <div className="h-4 w-px bg-slate-700 hidden md:block" />

          {/* Right: Action Buttons */}
          <div className="flex items-center flex-wrap gap-1.5 w-full md:w-auto justify-center md:justify-end">
            
            {/* Update Status Button */}
            <button
              onClick={() => { setModalError(''); setActiveModal('status'); }}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-900 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition-all border border-slate-700 shadow-2xs cursor-pointer"
              title="Bulk update operational status for selected members"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Update Status</span>
            </button>

            {/* Change Role Button */}
            <button
              onClick={() => { setModalError(''); setActiveModal('role'); }}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-blue-500/30 cursor-pointer"
              title="Change role and designation for selected members"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Change Role</span>
            </button>

            {/* Reassign Manager Button */}
            <button
              onClick={() => { setModalError(''); setActiveModal('reassign'); }}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-900 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition-all border border-slate-700 shadow-2xs cursor-pointer"
              title="Reassign reporting manager in hierarchy"
            >
              <Users className="w-3.5 h-3.5 text-indigo-400" />
              <span>Reassign Mgr</span>
            </button>

            {/* Bulk Remove Button */}
            <button
              onClick={() => { setModalError(''); setActiveModal('remove'); }}
              className="flex items-center space-x-1.5 px-2.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 active:bg-rose-500/30 text-rose-400 hover:text-rose-300 rounded-xl text-xs font-bold transition-all border border-rose-500/30 cursor-pointer"
              title="Remove selected members from campaign"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Remove</span>
            </button>

            {/* Close / Dismiss */}
            <button
              onClick={onClearSelection}
              className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer ml-1"
              title="Cancel selection"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>

      {/* 1. Modal: Bulk Update Status */}
      <AnimatePresence>
        {activeModal === 'status' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4 bg-gradient-to-r from-slate-50 to-emerald-50/40 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">Bulk Update Status</h3>
                    <p className="text-xs text-slate-500">Apply operational status to {selectedCount} selected members</p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveModal(null)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-4">
                {modalError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{modalError}</div>
                )}
                {/* Selected Members Chips Preview */}
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Target Cadres ({selectedCount})
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {selectedMembers.slice(0, 10).map((m) => (
                      <span
                        key={m.id || m.memberId}
                        className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-white border border-slate-200 text-slate-700 shadow-2xs"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        <span className="truncate max-w-[120px]">{m.name}</span>
                      </span>
                    ))}
                    {selectedMembers.length > 10 && (
                      <span className="text-xs font-bold text-slate-500 self-center px-1">
                        +{selectedMembers.length - 10} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Status Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    New Operational Status
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { id: 'Active', label: 'Active', desc: 'Ready for field canvassing', color: 'border-emerald-200 bg-emerald-50/40 text-emerald-900', icon: CheckCircle2 },
                      { id: 'Inactive', label: 'Inactive', desc: 'Marked on pause / standby', color: 'border-slate-300 bg-slate-50 text-slate-800', icon: PauseCircle },
                      { id: 'On-Leave', label: 'On-Leave', desc: 'Temporary approved absence', color: 'border-amber-200 bg-amber-50/40 text-amber-900', icon: Calendar },
                      { id: 'Suspended', label: 'Suspended', desc: 'Revoke live mobile access', color: 'border-rose-200 bg-rose-50/40 text-rose-900', icon: AlertTriangle }
                    ].map(statusItem => {
                      const isChecked = targetStatus === statusItem.id;
                      const Icon = statusItem.icon;
                      return (
                        <div
                          key={statusItem.id}
                          onClick={() => setTargetStatus(statusItem.id)}
                          className={`border-2 rounded-xl p-3 cursor-pointer transition-all ${
                            isChecked
                              ? 'border-blue-600 bg-blue-50/30 shadow-xs'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            <Icon className={`w-4 h-4 ${isChecked ? 'text-blue-600' : 'text-slate-400'}`} />
                            <div className="font-bold text-xs text-slate-900">{statusItem.label}</div>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1">{statusItem.desc}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Reason / Leave Note */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Operational Note / Reason (Optional)
                  </label>
                  <input
                    type="text"
                    value={statusReason}
                    onChange={(e) => setStatusReason(e.target.value)}
                    placeholder="E.g. Field rotation completed, medical leave, campaign phase 2 activation..."
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">This reason will be recorded in the candidate campaign audit log.</p>
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end space-x-2.5">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteStatusUpdate}
                  disabled={isSubmitting}
                  className="flex items-center space-x-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>Apply Status to {selectedCount} Members</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. Modal: Bulk Change Role & Designation */}
      <AnimatePresence>
        {activeModal === 'role' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4 bg-gradient-to-r from-slate-50 to-blue-50/40 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">Bulk Change Role & Designation</h3>
                    <p className="text-xs text-slate-500">Reassign role hierarchy for {selectedCount} selected members</p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveModal(null)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-4">
                {modalError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{modalError}</div>
                )}
                {/* Target Members Preview */}
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Selected Cadres ({selectedCount})
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {selectedMembers.slice(0, 10).map((m) => (
                      <span
                        key={m.id || m.memberId}
                        className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-white border border-slate-200 text-slate-700 shadow-2xs"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                        <span className="truncate max-w-[120px]">{m.name}</span>
                        <span className="text-[10px] text-slate-400 font-normal">({m.role})</span>
                      </span>
                    ))}
                    {selectedMembers.length > 10 && (
                      <span className="text-xs font-bold text-slate-500 self-center px-1">
                        +{selectedMembers.length - 10} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Role Tier Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Select New Role Tier
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'volunteer', label: 'Volunteer & Canvasser', sub: 'Grassroots field force' },
                      { id: 'coordinator', label: 'Coordinator', sub: 'Mandal / Ward supervision' },
                      { id: 'booth_incharge', label: 'Booth Pramukh / Lead', sub: 'Polling station captain' },
                      { id: 'campaign_manager', label: 'Campaign Manager', sub: 'Executive zone leadership' }
                    ].map(r => (
                      <div
                        key={r.id}
                        onClick={() => handleRoleChangeSelect(r.id)}
                        className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${
                          targetRole === r.id
                            ? 'border-blue-600 bg-blue-50/40 shadow-xs'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="font-bold text-xs text-slate-900">{r.label}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">{r.sub}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Specific Designation Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Specific Designation
                  </label>
                  <select
                    value={targetDesignation}
                    onChange={(e) => setTargetDesignation(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white font-medium"
                  >
                    {availableDesignations.length === 0 ? (
                      <option value="Booth Field Volunteer & Canvasser">Booth Field Volunteer & Canvasser</option>
                    ) : (
                      availableDesignations.map(d => (
                        <option key={d.id} value={d.title}>
                          {d.title} ({d.category})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {/* Optional: Set Reporting Manager */}
                <div className="pt-2 border-t border-slate-100">
                  <label className="flex items-center space-x-2 cursor-pointer mb-2">
                    <input
                      type="checkbox"
                      checked={assignManagerForRole}
                      onChange={(e) => setAssignManagerForRole(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-700">Assign Reporting Manager for these members</span>
                  </label>

                  {assignManagerForRole && (
                    <select
                      value={selectedManagerForRole}
                      onChange={(e) => setSelectedManagerForRole(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium"
                    >
                      <option value="">-- Choose Campaign Manager --</option>
                      {activeManagers.map(m => (
                        <option key={m.id || m.memberId} value={m.id || m.memberId}>
                          {m.name} ({m.designation || 'Campaign Manager'})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end space-x-2.5">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteRoleUpdate}
                  disabled={isSubmitting}
                  className="flex items-center space-x-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 active:bg-blue-700 rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserCheck className="w-3.5 h-3.5" />}
                  <span>Change Role for {selectedCount} Members</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. Modal: Bulk Reassign Manager */}
      <AnimatePresence>
        {activeModal === 'reassign' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4 bg-gradient-to-r from-slate-50 to-indigo-50/40 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-700">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">Reassign Reporting Manager</h3>
                    <p className="text-xs text-slate-500">Attach {selectedCount} cadres to a new manager</p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveModal(null)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-4">
                {modalError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{modalError}</div>
                )}
                <div className="text-xs text-slate-600">
                  Select the campaign manager who will directly supervise and assign field tasks to the <span className="font-bold text-slate-900">{selectedCount} selected team members</span>.
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    New Reporting Manager
                  </label>
                  <select
                    value={targetManagerId}
                    onChange={(e) => setTargetManagerId(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-white font-medium"
                  >
                    <option value="">-- Choose Campaign Manager --</option>
                    {activeManagers.map(m => (
                      <option key={m.id || m.memberId} value={m.id || m.memberId}>
                        {m.name} • {m.designation || 'Manager'} ({m.scopeLevel || 'Zone'} Scope)
                      </option>
                    ))}
                  </select>
                </div>

                {targetManagerId && (
                  <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100 text-xs text-indigo-900 flex items-center space-x-2">
                    <Users className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>Selected manager will inherit task distribution and monitoring authority for these cadres.</span>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end space-x-2.5">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteReassign}
                  disabled={isSubmitting || !targetManagerId}
                  className="flex items-center space-x-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Users className="w-3.5 h-3.5" />}
                  <span>Reassign {selectedCount} Members</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 4. Modal: Bulk Remove */}
      <AnimatePresence>
        {activeModal === 'remove' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4 bg-rose-50 border-b border-rose-100 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700">
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-rose-900">Remove Selected Members</h3>
                    <p className="text-xs text-rose-600">Revoke access for {selectedCount} members</p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveModal(null)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-4">
                {modalError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{modalError}</div>
                )}
                <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start space-x-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <span className="font-bold">Warning:</span> Removing these <span className="font-bold">{selectedCount} cadres</span> will immediately revoke their mobile app login credentials, booth assignments, and unassign their pending surveys.
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Reason for Removal (Required for Audit Trail)
                  </label>
                  <input
                    type="text"
                    value={removeReason}
                    onChange={(e) => setRemoveReason(e.target.value)}
                    placeholder="E.g. Campaign restructuring, voluntary resignation, end of contract..."
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none"
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end space-x-2.5">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteRemove}
                  disabled={isSubmitting}
                  className="flex items-center space-x-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 active:bg-rose-700 rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  <span>Confirm Removal</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default TeamBulkActionFloatingBar;
