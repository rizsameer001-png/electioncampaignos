import React, { useState } from 'react';
import {
  X,
  GitBranch,
  Check,
  User,
  Shield,
  ArrowRight,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { reassignReportingManager } from '../../services/candidateTeamAuthorityService.js';

export const ReassignManagerModal = ({
  isOpen,
  onClose,
  candidate,
  member,
  availableManagers = [],
  currentActor,
  onSuccess
}) => {
  const [selectedManagerId, setSelectedManagerId] = useState(
    member?.reportingManagerId || member?.assignedManagerId || availableManagers[0]?.id || ''
  );
  const [reason, setReason] = useState('Operational realignment for ground coverage');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen || !member) return null;

  const candidateId = candidate?.id || candidate?.userId || 'usr-cand-1787300039192';

  const newManagerObj = availableManagers.find(
    m => m.id === selectedManagerId || m.memberId === selectedManagerId
  ) || {
    id: candidateId,
    name: candidate?.name || 'Dr. Ananya Verma',
    designation: 'Candidate (Apex Commander)'
  };

  const handleReassign = async (e) => {
    e.preventDefault();
    if (!selectedManagerId) {
      setErrorMsg('Please select a manager.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const updated = await reassignReportingManager(
        candidateId,
        member.id || member.memberId,
        newManagerObj.id || newManagerObj.memberId,
        newManagerObj.name,
        reason,
        currentActor
      );
      if (onSuccess) {
        onSuccess(updated);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to reassign reporting manager.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-indigo-700 to-slate-900 text-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
              <GitBranch className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                Reassign Reporting Line
              </h2>
              <p className="text-xs text-indigo-100">
                Member: <span className="font-semibold text-white">{member.name}</span> ({member.designation})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleReassign} className="p-6 space-y-4">
          {errorMsg && (
            <div className="flex items-center space-x-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Current vs New Comparison */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Hierarchy Reassignment
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-slate-400 block text-[10px]">Current Manager</span>
                <span className="font-semibold text-slate-800">
                  {member.reportingManagerName || member.assignedManagerName || 'Candidate HQ'}
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-indigo-500 shrink-0 mx-2" />
              <div className="space-y-0.5 text-right">
                <span className="text-indigo-600 block text-[10px] font-bold">New Reporting Line</span>
                <span className="font-bold text-slate-900">
                  {newManagerObj.name}
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select New Reporting Superior <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedManagerId}
              onChange={(e) => setSelectedManagerId(e.target.value)}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
            >
              <option value={candidateId}>
                {candidate?.name || 'Dr. Ananya Verma'} (Candidate - Supreme Commander)
              </option>
              {availableManagers
                .filter(m => (m.id || m.memberId) !== (member.id || member.memberId))
                .map((m) => (
                  <option key={m.id || m.memberId} value={m.id || m.memberId}>
                    {m.name} ({m.designation || 'Campaign Leadership'})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Realignment Justification / Reason
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Assigned to supervise Godowlia-Chowk sector expansion"
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>{isSubmitting ? 'Reassigning...' : 'Confirm Reassignment'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReassignManagerModal;
