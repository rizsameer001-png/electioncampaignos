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

export const EditMemberScopeModal = ({
  isOpen,
  onClose,
  member,
  candidate,
  activeManagers = [],
  onSave
}) => {
  if (!isOpen || !member) return null;

  const desigTitle = (member.designation || '').toLowerCase();
  const isManager = member.role === 'campaign_manager' || member.role === 'coordinator' || member.role === 'manager' || desigTitle.includes('coordinator') || desigTitle.includes('manager') || Number(member.tierLevel || member.tier_level) <= 2;

  const rawAcId = member.acId || member.ac_id || candidate?.acId || candidate?.ac_id || (/^\d+$/.test(String(candidate?.constituencyId || '')) ? candidate.constituencyId : '');
  const effectiveAcId = parseInt(rawAcId, 10) || '';
  const effectiveAcName = candidate?.acName || candidate?.constituencyName || candidate?.constituency || member.constituencyName || '';

  const [availableWards, setAvailableWards] = useState([]);
  const [availableBooths, setAvailableBooths] = useState([]);
  const [isLoadingGeography, setIsLoadingGeography] = useState(false);

  const [designation, setDesignation] = useState(member.designation || (isManager ? 'Ground Operations Manager' : 'Booth Field Volunteer & Canvasser'));
  const [scopeLabel, setScopeLabel] = useState(member.assignedScope || member.assigned_scope || 'Operational Territory');
  const [assignedWards, setAssignedWards] = useState(
    Array.isArray(member.assignedWards || member.assigned_wards) && (member.assignedWards || member.assigned_wards).length > 0
      ? member.assignedWards || member.assigned_wards
      : member.ward ? [member.ward] : []
  );
  const [selectedBooth, setSelectedBooth] = useState(member.assignedBoothId || member.assigned_booth_id || '');
  const [selectedManagerId, setSelectedManagerId] = useState(member.assignedManagerId || member.assigned_manager_id || member.reportingManagerId || member.reporting_manager_id || (activeManagers[0]?.id || ''));
  const [boothsCount, setBoothsCount] = useState(member.boothsCount || member.booths_count || 0);
  const [wardsCount, setWardsCount] = useState(
    Array.isArray(member.assignedWards || member.assigned_wards) && (member.assignedWards || member.assigned_wards).length > 0
      ? (member.assignedWards || member.assigned_wards).length
      : 1
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch canonical wards for authorized AC territory from Universal Electoral Data Hub
  React.useEffect(() => {
    let isMounted = true;
    const fetchWards = async () => {
      setIsLoadingGeography(true);
      try {
        const url = `/api/electoral/wards?acId=${effectiveAcId}&acName=${encodeURIComponent(effectiveAcName)}`;
        const wardsRes = await fetch(url);
        const wardsRaw = wardsRes.ok ? await wardsRes.json() : [];

        if (isMounted) {
          const canonicalWards = Array.isArray(wardsRaw) ? wardsRaw : (wardsRaw.data || []);
          setAvailableWards(canonicalWards);

          // If no assigned wards yet, initialize with first canonical ward
          if (assignedWards.length === 0 && canonicalWards.length > 0) {
            setAssignedWards([canonicalWards[0].name]);
            setWardsCount(1);
          }
        }
      } catch (err) {
        console.error('Failed to load electoral wards for scope modal:', err);
      } finally {
        if (isMounted) setIsLoadingGeography(false);
      }
    };

    fetchWards();
    return () => { isMounted = false; };
  }, [effectiveAcId, effectiveAcName]);

  // Make Booth options dependent on the selected Ward
  React.useEffect(() => {
    let isMounted = true;
    const fetchBoothsForWard = async () => {
      try {
        const activeWardName = assignedWards[0] || '';
        const url = `/api/electoral/booths?acId=${effectiveAcId}&acName=${encodeURIComponent(effectiveAcName)}${activeWardName ? `&wardName=${encodeURIComponent(activeWardName)}` : ''}`;
        const boothsRes = await fetch(url);
        const boothsRaw = boothsRes.ok ? await boothsRes.json() : [];

        if (isMounted) {
          const canonicalBooths = Array.isArray(boothsRaw) ? boothsRaw : (boothsRaw.data || []);
          setAvailableBooths(canonicalBooths);

          if (canonicalBooths.length > 0) {
            const matchesExisting = canonicalBooths.some(b =>
              (b.booth_code || `BTH-${b.booth_number || b.id}`) === selectedBooth || String(b.id) === String(selectedBooth)
            );
            if (!selectedBooth || !matchesExisting) {
              setSelectedBooth(canonicalBooths[0].booth_code || `BTH-${canonicalBooths[0].booth_number || canonicalBooths[0].id}`);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load electoral booths for scope modal:', err);
      }
    };

    fetchBoothsForWard();
    return () => { isMounted = false; };
  }, [assignedWards, effectiveAcId, effectiveAcName]);

  const handleToggleWard = (wardName) => {
    let updatedWards;
    if (assignedWards.includes(wardName)) {
      if (assignedWards.length > 1) {
        updatedWards = assignedWards.filter(w => w !== wardName);
      } else {
        updatedWards = assignedWards;
      }
    } else {
      updatedWards = [...assignedWards, wardName];
    }
    setAssignedWards(updatedWards);
    setWardsCount(updatedWards.length);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const boothObj = availableBooths.find(b => (b.booth_code || `BTH-${b.booth_number || b.id}`) === selectedBooth || String(b.id) === String(selectedBooth)) || availableBooths[0];
      const managerObj = activeManagers.find(m => m.id === selectedManagerId || m.memberId === selectedManagerId) || activeManagers[0];

      const boothCode = boothObj ? (boothObj.booth_code || `BTH-${boothObj.booth_number || boothObj.id}`) : selectedBooth;
      const boothName = boothObj ? (boothObj.name || `Booth #${boothObj.booth_number}`) : selectedBooth;

      const payload = {
        designation,
        assignedScope: isManager ? scopeLabel : `${boothName} (${assignedWards[0] || 'Constituency'})`,
        assignedWards,
        assignedBooths: boothCode ? [boothCode] : [],
        ward: assignedWards[0] || '',
        assignedBoothId: boothCode,
        assignedBooth: boothName,
        assignedManagerId: managerObj?.id || managerObj?.memberId,
        assignedManagerName: managerObj?.name,
        boothsCount: Number(boothsCount) || (assignedWards.length * 15),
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
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-600">
                    Assigned Wards ({assignedWards.length} selected)
                  </label>
                  {isLoadingGeography && (
                    <span className="text-[10px] text-blue-600 animate-pulse">Loading electoral data...</span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-2 bg-white rounded-lg border border-slate-200">
                  {availableWards.map((w) => {
                    const wardName = w.name;
                    const isSelected = assignedWards.includes(wardName);
                    return (
                      <button
                        key={w.id || wardName}
                        type="button"
                        onClick={() => handleToggleWard(wardName)}
                        className={`text-left px-2.5 py-1.5 rounded text-xs font-medium transition-colors flex items-center justify-between ${
                          isSelected
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{wardName}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-blue-700 ml-1 shrink-0" />}
                      </button>
                    );
                  })}
                  {availableWards.length === 0 && !isLoadingGeography && (
                    <div className="col-span-2 text-center text-xs text-slate-400 py-2">
                      No wards found for this constituency
                    </div>
                  )}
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
                    value={assignedWards[0] || ''}
                    onChange={(e) => setAssignedWards([e.target.value])}
                    className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                  >
                    {availableWards.map((w) => (
                      <option key={w.id || w.name} value={w.name}>
                        {w.name}
                      </option>
                    ))}
                    {availableWards.length === 0 && (
                      <option value="">No wards available</option>
                    )}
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
                    {availableBooths.map((b) => {
                      const code = b.booth_code || `BTH-${b.booth_number || b.id}`;
                      const name = b.name || `Booth #${b.booth_number}`;
                      return (
                        <option key={b.id || code} value={code}>
                          {name}
                        </option>
                      );
                    })}
                    {availableBooths.length === 0 && (
                      <option value="">No booths available</option>
                    )}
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
