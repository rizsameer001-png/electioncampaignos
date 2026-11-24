import React from 'react';
import {
  X,
  User,
  Mail,
  Phone,
  MapPin,
  Building,
  Shield,
  Clock,
  Calendar,
  Layers,
  Award,
  CheckCircle,
  Activity,
  FileText,
  UserCheck,
  AlertTriangle
} from 'lucide-react';

export const ViewMemberDetailsModal = ({
  isOpen,
  onClose,
  member,
  onEditScope,
  onSuspend,
  onReactivate,
  onRemove
}) => {
  const [confirmingRemove, setConfirmingRemove] = React.useState(false);

  if (!isOpen || !member) return null;

  const isManager = member.role === 'campaign_manager';
  const isActive = member.status === 'Active';
  const isSuspended = member.status === 'Suspended';
  const isPending = member.status === 'Pending Invitation' || member.status === 'Invited' || member.status === 'Pending Approval';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Header Banner */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-slate-900 to-indigo-950 text-white">
          <div className="flex items-center space-x-3">
            <img
              src={member.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(member.name)}`}
              alt={member.name}
              className="w-12 h-12 rounded-xl object-cover border-2 border-white/30 bg-slate-800"
            />
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold">{member.name}</h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    isActive
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : isSuspended
                      ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {member.status}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {member.designation} • {isManager ? 'Campaign Manager' : 'Field Volunteer'}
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

        {/* Content Body */}
        <div className="p-6 space-y-4">
          {/* Identity & Contacts */}
          <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
            <div className="flex items-center space-x-2 text-slate-600">
              <Mail className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="font-mono text-slate-800 truncate">{member.email || 'N/A'}</span>
            </div>
            <div className="flex items-center space-x-2 text-slate-600">
              <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-mono text-slate-800">{member.phone || 'N/A'}</span>
            </div>
            <div className="flex items-center space-x-2 text-slate-600">
              <Calendar className="w-4 h-4 text-purple-600 shrink-0" />
              <span>Assigned: {member.assignedDate || member.joinedDate || 'N/A'}</span>
            </div>
            <div className="flex items-center space-x-2 text-slate-600">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Activity: {member.lastActivity || 'Active'}</span>
            </div>
          </div>

          {/* Operational Scope */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
            <h4 className="font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span>Authorized Operational Scope</span>
            </h4>
            <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Territory / Area:</span>
                <span className="font-semibold text-slate-800 text-right">
                  {member.assignedScope || member.assignedBooth || member.ward || 'General Campaign Territory'}
                </span>
              </div>
              {isManager && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Coverage Capacity:</span>
                  <span className="font-semibold text-slate-800">
                    {member.boothsCount ?? 0} Booths • {member.wardsCount ?? 0} Wards
                  </span>
                </div>
              )}
              {!isManager && member.assignedManagerName && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Reporting Manager:</span>
                  <span className="font-semibold text-blue-700">
                    {member.assignedManagerName}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Candidate Campaign:</span>
                <span className="font-semibold text-slate-800">
                  {member.candidateName || 'Authorized Candidate'}
                </span>
              </div>
            </div>
          </div>

          {/* Metrics & Performance */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
              <div className="text-lg font-bold text-blue-800">
                {isManager ? (member.metrics?.teamMembers ?? 0) : (member.tasksCompleted ?? 0)}
              </div>
              <div className="text-[11px] text-blue-600 font-medium">
                {isManager ? 'Team Volunteers' : 'Tasks Done'}
              </div>
            </div>
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
              <div className="text-lg font-bold text-emerald-800">
                {isManager ? (member.metrics?.performancePercent ?? 0) : (member.attendanceRate ?? 0)}%
              </div>
              <div className="text-[11px] text-emerald-600 font-medium">
                Performance Rating
              </div>
            </div>
            <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl">
              <div className="text-lg font-bold text-purple-800">
                {isManager ? (member.boothsCount ?? 0) : (member.hoursLogged ?? 0)}
              </div>
              <div className="text-[11px] text-purple-600 font-medium">
                {isManager ? 'Booths Scoped' : 'Hours Logged'}
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-semibold">
            <div className="flex space-x-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditScope(member);
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
              >
                Edit Scope
              </button>

              {isActive && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSuspend(member);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors"
                >
                  Suspend Access
                </button>
              )}

              {isSuspended && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReactivate(member);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors"
                >
                  Reactivate
                </button>
              )}

              {confirmingRemove ? (
                <div className="flex items-center space-x-1.5 bg-red-50 border border-red-200 rounded-xl px-2.5 py-1">
                  <span className="text-[11px] text-red-800 font-bold">Confirm revoke?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmingRemove(false);
                      onClose();
                      onRemove(member);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Yes, Remove
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingRemove(false)}
                    className="px-2 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 text-[11px] font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingRemove(true)}
                  className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition-colors cursor-pointer"
                >
                  Remove from Campaign
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewMemberDetailsModal;
