import React, { useState } from 'react';
import {
  X,
  UserCheck,
  Shield,
  Building,
  MapPin,
  CheckSquare,
  Users,
  AlertCircle
} from 'lucide-react';
import { getCampaignManagers } from '../../services/campaignManagerService.js';
import { MANAGER_DESIGNATIONS, STANDARD_PERMISSIONS } from '../../data/campaignManagerData.js';

export const AssignManagerModal = ({
  isOpen,
  onClose,
  candidate,
  onAssignManager
}) => {
  const [selectedManagerId, setSelectedManagerId] = useState('');
  const [designation, setDesignation] = useState(MANAGER_DESIGNATIONS[0]);
  const [operationalScope, setOperationalScope] = useState('zone_cluster');
  const [operationalScopeLabel, setOperationalScopeLabel] = useState('Zone 1: Cantt. Urban & Railway Cluster');
  const [operationalScopeDetails, setOperationalScopeDetails] = useState('');
  const [boothsCount, setBoothsCount] = useState(25);
  const [wardsCount, setWardsCount] = useState(2);
  const [purpose, setPurpose] = useState('Field Mobilization, Volunteer Network & Canvassing');
  const [permissions, setPermissions] = useState([
    'view_team',
    'assign_tasks',
    'review_tasks',
    'monitor_performance',
    'view_team_activity'
  ]);

  if (!isOpen) return null;

  const allManagers = getCampaignManagers();

  const handleTogglePermission = (permId) => {
    if (permissions.includes(permId)) {
      setPermissions(permissions.filter((p) => p !== permId));
    } else {
      setPermissions([...permissions, permId]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedManagerId) {
      alert('Please select an existing Campaign Manager from the roster.');
      return;
    }

    onAssignManager({
      managerId: selectedManagerId,
      designation,
      operationalScope,
      operationalScopeLabel,
      operationalScopeDetails,
      boothsCount,
      wardsCount,
      purpose,
      permissions
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-xs z-10">
          <div className="space-y-0.5">
            <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <UserCheck className="w-5 h-5 text-blue-600" />
              <span>Assign Existing Campaign Manager</span>
            </h3>
            <p className="text-xs text-slate-500">
              Select an active manager, define operational scope, and delegate field permissions
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs">
          {/* Candidate Target Context */}
          <div className="p-3.5 bg-blue-50/80 rounded-2xl border border-blue-200 text-blue-950 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-blue-600 uppercase block">Candidate Scope</span>
              <strong className="text-xs">{candidate?.name}</strong> ({candidate?.constituencyName})
            </div>
            <span className="px-2.5 py-1 bg-white text-blue-800 rounded-lg font-black text-[10px] border border-blue-200">
              {candidate?.electionTypeName}
            </span>
          </div>

          {/* Manager Selection (No duplicate creation) */}
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">Select Campaign Manager *</label>
            <select
              value={selectedManagerId}
              onChange={(e) => setSelectedManagerId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
              required
            >
              <option value="">-- Choose from Registered Managers --</option>
              {allManagers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.primaryDesignation}) — {m.email}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-400">
              * Selects from existing registered platform managers without duplicate account creation.
            </p>
          </div>

          {/* Designation & Scope */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Designation in this Campaign</label>
              <select
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              >
                {MANAGER_DESIGNATIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Operational Scope Type</label>
              <select
                value={operationalScope}
                onChange={(e) => setOperationalScope(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="entire_constituency">Entire Constituency</option>
                <option value="assembly_segment">Assembly Segment (AC)</option>
                <option value="zone_cluster">Zone / Sector Cluster</option>
                <option value="wards">Specific Wards</option>
                <option value="booths">Specific Booth Cluster</option>
              </select>
            </div>
          </div>

          {/* Scope Label & Details */}
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">Operational Scope Name / Label</label>
            <input
              type="text"
              value={operationalScopeLabel}
              onChange={(e) => setOperationalScopeLabel(e.target.value)}
              placeholder="e.g., Zone 1: Cantt. Urban & Railway Core"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Assigned Booths Count</label>
              <input
                type="number"
                value={boothsCount}
                onChange={(e) => setBoothsCount(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Assigned Wards Count</label>
              <input
                type="number"
                value={wardsCount}
                onChange={(e) => setWardsCount(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          {/* Delegated Permissions */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="block font-bold text-slate-900">Delegated Operational Permissions</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {STANDARD_PERMISSIONS.filter((p) => p.delegable).map((perm) => (
                <label
                  key={perm.id}
                  className={`p-2.5 rounded-xl border flex items-center space-x-2.5 cursor-pointer transition-all ${
                    permissions.includes(perm.id)
                      ? 'bg-blue-50/70 border-blue-300 text-blue-950 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={permissions.includes(perm.id)}
                    onChange={() => handleTogglePermission(perm.id)}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-[11px]">{perm.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-slate-600 hover:text-slate-900 font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center space-x-2 cursor-pointer active:scale-95"
            >
              <UserCheck className="w-4 h-4" />
              <span>Confirm Manager Assignment</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
