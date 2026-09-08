import React, { useState } from 'react';
import {
  X,
  MapPin,
  Building,
  Check,
  Shield,
  Layers,
  Users,
  AlertCircle,
  Save,
  CheckSquare
} from 'lucide-react';
import { MANAGER_DESIGNATIONS } from '../../data/campaignManagerData.js';

const AVAILABLE_WARDS = [
  'Ward #01 - Assi',
  'Ward #02 - Bhelupur',
  'Ward #05 - Sonarpura',
  'Ward #12 - Godowlia',
  'Ward #13 - Dashashwamedh',
  'Ward #14 - Madanpura',
  'Ward #18 - BHU / Lanka',
  'Ward #22 - Cantt / Nadesar',
  'Ward #24 - Shivpur'
];

const AVAILABLE_BOOTHS = [
  { id: 'BTH-101', name: 'Booth #101 (Town Hall Godowlia)' },
  { id: 'BTH-102', name: 'Booth #102 (Sanatan Dharma Inter College)' },
  { id: 'BTH-103', name: 'Booth #103 (Primary School Godowlia)' },
  { id: 'BTH-104', name: 'Booth #104 (Godowlia Girls School)' },
  { id: 'BTH-108', name: 'Booth #108 (Assi Inter College)' },
  { id: 'BTH-112', name: 'Booth #112 (Madanpura Primary Center)' },
  { id: 'BTH-114', name: 'Booth #114 (Handloom Weavers Center)' },
  { id: 'BTH-120', name: 'Booth #120 (BHU Trauma Center Zone)' }
];

export const EditMemberScopeModal = ({
  isOpen,
  onClose,
  member,
  activeManagers = [],
  onSave
}) => {
  if (!isOpen || !member) return null;

  const isManager = member.role === 'campaign_manager';

  const [designation, setDesignation] = useState(member.designation || (isManager ? 'Ground Operations Manager' : 'Booth Field Volunteer & Canvasser'));
  const [scopeLabel, setScopeLabel] = useState(member.assignedScope || member.assigned_scope || 'Operational Territory');
  const [assignedWards, setAssignedWards] = useState(
    Array.isArray(member.assignedWards || member.assigned_wards) && (member.assignedWards || member.assigned_wards).length > 0
      ? member.assignedWards || member.assigned_wards
      : [member.ward || 'Ward #12 - Godowlia']
  );
  const [selectedBooth, setSelectedBooth] = useState(member.assignedBoothId || member.assigned_booth_id || 'BTH-104');
  const [selectedManagerId, setSelectedManagerId] = useState(member.assignedManagerId || member.assigned_manager_id || (activeManagers[0]?.id || 'cm-rahul-kumar'));
  const [boothsCount, setBoothsCount] = useState(member.boothsCount || member.booths_count || 15);
  const [wardsCount, setWardsCount] = useState(member.wardsCount || member.wards_count || 2);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleToggleWard = (ward) => {
    if (assignedWards.includes(ward)) {
      if (assignedWards.length > 1) {
        setAssignedWards(assignedWards.filter(w => w !== ward));
      }
    } else {
      setAssignedWards([...assignedWards, ward]);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const boothObj = AVAILABLE_BOOTHS.find(b => b.id === selectedBooth) || AVAILABLE_BOOTHS[0];
      const managerObj = activeManagers.find(m => m.id === selectedManagerId || m.memberId === selectedManagerId) || activeManagers[0];

      const payload = {
        designation,
        assignedScope: isManager ? scopeLabel : `${boothObj.name} (${assignedWards[0]})`,
        assignedWards,
        assignedBooths: [boothObj.id],
        ward: assignedWards[0],
        assignedBoothId: boothObj.id,
        assignedBooth: boothObj.name,
        assignedManagerId: managerObj?.id || managerObj?.memberId,
        assignedManagerName: managerObj?.name,
        boothsCount: Number(boothsCount) || 10,
        wardsCount: assignedWards.length || 1
      };

      await onSave(member.id || member.memberId, payload);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update scope.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-slate-900 to-blue-900 text-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
              <MapPin className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-base font-bold">Edit Operational Territory & Scope</h2>
              <p className="text-xs text-slate-300">
                Member: <span className="font-semibold text-white">{member.name}</span> ({isManager ? 'Campaign Manager' : 'Volunteer'})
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

        <form onSubmit={handleSave} className="p-6 space-y-4">
          {errorMsg && (
            <div className="flex items-center space-x-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Designation / Role Title
            </label>
            <input
              type="text"
              required
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {isManager ? (
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Scope Label
                </label>
                <input
                  type="text"
                  value={scopeLabel}
                  onChange={(e) => setScopeLabel(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Booths Count
                  </label>
                  <input
                    type="number"
                    value={boothsCount}
                    onChange={(e) => setBoothsCount(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Wards Count
                  </label>
                  <input
                    type="number"
                    value={wardsCount}
                    onChange={(e) => setWardsCount(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Assigned Wards
                </label>
                <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto p-2 bg-white rounded-lg border border-slate-200">
                  {AVAILABLE_WARDS.map((w) => {
                    const isSelected = assignedWards.includes(w);
                    return (
                      <button
                        key={w}
                        type="button"
                        onClick={() => handleToggleWard(w)}
                        className={`text-left px-2.5 py-1.5 rounded text-xs font-medium transition-colors flex items-center justify-between ${
                          isSelected
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{w}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-blue-700 ml-1 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Reporting Campaign Manager
                </label>
                <select
                  value={selectedManagerId}
                  onChange={(e) => setSelectedManagerId(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium"
                >
                  {activeManagers.map((m) => (
                    <option key={m.id || m.memberId} value={m.id || m.memberId}>
                      {m.name} ({m.designation || 'Manager'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Assigned Ward
                  </label>
                  <select
                    value={assignedWards[0]}
                    onChange={(e) => setAssignedWards([e.target.value])}
                    className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                  >
                    {AVAILABLE_WARDS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Assigned Booth
                  </label>
                  <select
                    value={selectedBooth}
                    onChange={(e) => setSelectedBooth(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                  >
                    {AVAILABLE_BOOTHS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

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
              className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-50 transition-all"
            >
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving Scope...' : 'Apply Scope Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditMemberScopeModal;
