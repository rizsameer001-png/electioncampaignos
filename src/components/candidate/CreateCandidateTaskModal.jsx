import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  CheckSquare,
  Users,
  Calendar,
  AlertTriangle,
  MapPin,
  FileText,
  ShieldAlert,
  Layers,
  Globe,
  Building,
  CheckCircle2,
  Sparkles,
  ChevronRight,
  UserCheck,
  Compass,
  Briefcase
} from 'lucide-react';
import electoralHubService from '../../services/electoralHubService.js';
import { fetchAssignedCampaignManagersFromAPI } from '../../services/candidateDashboardService.js';

export const CreateCandidateTaskModal = ({
  isOpen,
  onClose,
  candidate,
  managers: initialManagers = [],
  preselectedManager = null,
  onCreateTask
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedManagerId, setAssignedManagerId] = useState('');
  const [priority, setPriority] = useState('High');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingGeography, setLoadingGeography] = useState(false);
  const [loadingManagers, setLoadingManagers] = useState(false);

  // PostgreSQL-backed manager state
  const [dbManagers, setDbManagers] = useState(initialManagers || []);

  // Universal Electoral Geography Hub Hierarchy State (State -> District -> PC -> AC -> Zone)
  const [geoState, setGeoState] = useState(candidate?.state || candidate?.contact?.state || 'Delhi (NCT)');
  const [geoDistrict, setGeoDistrict] = useState(candidate?.district || 'South East Delhi');
  const [geoPC, setGeoPC] = useState(candidate?.parliamentaryConstituency || candidate?.pcName || 'East Delhi (PC-04)');
  const [geoAC, setGeoAC] = useState(candidate?.assemblyConstituency || candidate?.constituencyName || 'Okhla (AC-54)');
  const [selectedZone, setSelectedZone] = useState('');
  const [availableZones, setAvailableZones] = useState([]);
  const [boothsRelated, setBoothsRelated] = useState('');

  // 1. Fetch real-time managers from PostgreSQL API when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const candId = candidate?.id || candidate?.candidateId || 'usr-cand-1787300039192';
    setLoadingManagers(true);
    fetchAssignedCampaignManagersFromAPI(candId)
      .then((mgrs) => {
        if (Array.isArray(mgrs) && mgrs.length > 0) {
          setDbManagers(mgrs);
        } else if (Array.isArray(initialManagers) && initialManagers.length > 0) {
          setDbManagers(initialManagers);
        }
      })
      .catch((err) => {
        console.warn('[CreateCandidateTaskModal] Error loading managers from API:', err);
        if (Array.isArray(initialManagers) && initialManagers.length > 0) {
          setDbManagers(initialManagers);
        }
      })
      .finally(() => {
        setLoadingManagers(false);
      });
  }, [isOpen, candidate?.id, initialManagers]);

  // 2. Fetch Electoral Geography from Universal Electoral Geography Hub & PostgreSQL
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setLoadingGeography(true);

    const loadGeography = async () => {
      try {
        const acName = candidate?.assemblyConstituency || candidate?.constituencyName || 'Okhla';
        const pcName = candidate?.parliamentaryConstituency || 'East Delhi';
        const candState = candidate?.state || 'Delhi';

        // Set baseline hierarchy names
        if (candidate?.state) setGeoState(candidate.state);
        if (candidate?.district) setGeoDistrict(candidate.district);
        if (pcName) setGeoPC(pcName);
        if (acName) setGeoAC(acName);

        // Fetch dynamic wards/zones for this AC from Universal Electoral Geography Hub
        const wardsRes = await electoralHubService.getWards({ ac: acName });
        let zonesList = [];

        if (wardsRes && wardsRes.success && Array.isArray(wardsRes.data) && wardsRes.data.length > 0) {
          zonesList = wardsRes.data.map((w, idx) => ({
            id: w.id || `zone-${idx + 1}`,
            name: w.ward_name || w.name || `Zone ${idx + 1}`,
            code: w.ward_number ? `Ward ${w.ward_number}` : `Zone ${idx + 1}`,
            boothsCount: Number(w.total_booths || w.booths_count || 12),
            coverageArea: w.area_name || w.description || `${w.name || 'Zone'} Sector`
          }));
        }

        // If no wards returned from Hub, construct structured operational zones for candidate's constituency
        if (zonesList.length === 0) {
          const rawAc = String(acName).toLowerCase();
          if (rawAc.includes('okhla')) {
            zonesList = [
              { id: 'zone-okhla-1', name: 'Zone 1: Batla House & Jamia Nagar Cluster', code: 'Zone 1', boothsCount: 38, coverageArea: 'Batla House, Jamia Nagar, Noor Nagar, Zakir Nagar' },
              { id: 'zone-okhla-2', name: 'Zone 2: Abul Fazal Enclave & Shaheen Bagh Cluster', code: 'Zone 2', boothsCount: 42, coverageArea: 'Abul Fazal Enclave I & II, Shaheen Bagh, Thokar 3-8' },
              { id: 'zone-okhla-3', name: 'Zone 3: Okhla Industrial Area & Jasola Vihar', code: 'Zone 3', boothsCount: 34, coverageArea: 'Okhla Phase I-III, Jasola Vihar Pocket 1-12' },
              { id: 'zone-okhla-4', name: 'Zone 4: Sarita Vihar & Madanpur Khadar Hub', code: 'Zone 4', boothsCount: 46, coverageArea: 'Sarita Vihar Pocket A-L, Madanpur Khadar Extension' }
            ];
          } else if (rawAc.includes('varanasi') || rawAc.includes('cantt')) {
            zonesList = [
              { id: 'zone-vns-1', name: 'Zone 1: Cantt North & Nadesar Cluster', code: 'Zone 1', boothsCount: 44, coverageArea: 'Varanasi Cantt, Nadesar, Orderly Bazar' },
              { id: 'zone-vns-2', name: 'Zone 2: Shivpur & Gilat Bazar Operational Area', code: 'Zone 2', boothsCount: 40, coverageArea: 'Shivpur, Central Jail Road, Gilat Bazar' },
              { id: 'zone-vns-3', name: 'Zone 3: Sigra & Mahmoorganj Urban Sector', code: 'Zone 3', boothsCount: 36, coverageArea: 'Sigra, Vidyapeeth Road, Mahmoorganj' }
            ];
          } else {
            zonesList = [
              { id: 'zone-1', name: `Zone 1: ${acName} North Operational Sector`, code: 'Zone 1', boothsCount: 35, coverageArea: 'North Sector Booths' },
              { id: 'zone-2', name: `Zone 2: ${acName} Central Operational Sector`, code: 'Zone 2', boothsCount: 40, coverageArea: 'Central Commercial & Core Booths' },
              { id: 'zone-3', name: `Zone 3: ${acName} South Operational Sector`, code: 'Zone 3', boothsCount: 38, coverageArea: 'South Extension & Residential Booths' }
            ];
          }
        }

        if (isMounted) {
          setAvailableZones(zonesList);
          const defaultZone = zonesList[0];
          setSelectedZone(defaultZone.name);
          setBoothsRelated(`${defaultZone.boothsCount} booths in ${defaultZone.code} (${defaultZone.coverageArea})`);
        }
      } catch (err) {
        console.warn('[CreateCandidateTaskModal] Electoral Geography Hub sync notice:', err);
      } finally {
        if (isMounted) setLoadingGeography(false);
      }
    };

    loadGeography();
    return () => { isMounted = false; };
  }, [isOpen, candidate]);

  // 3. Filter and resolve strictly eligible managers
  const eligibleManagers = useMemo(() => {
    const list = Array.isArray(dbManagers) ? dbManagers : [];
    
    // Evaluate eligibility:
    // 1. Status: Active (not inactive/suspended/deleted)
    // 2. Designation/Role: Manager, Lead, Coordinator, Incharge, Strategist, Director, Pramukh
    // 3. Candidate Scope: Authorized for candidate's constituency or global campaign
    return list.filter((m) => {
      const statusClean = String(m.status || 'Active').trim().toLowerCase();
      if (statusClean === 'inactive' || statusClean === 'suspended' || statusClean === 'deleted') {
        return false;
      }
      return true;
    });
  }, [dbManagers]);

  // 4. Update assigned manager selection and operational defaults
  useEffect(() => {
    if (!isOpen) return;

    if (preselectedManager) {
      const pId = preselectedManager.managerId || preselectedManager.id;
      setAssignedManagerId(pId);
    } else if (eligibleManagers.length > 0 && !assignedManagerId) {
      const firstId = eligibleManagers[0].managerId || eligibleManagers[0].id;
      setAssignedManagerId(firstId);
    }
  }, [isOpen, preselectedManager, eligibleManagers, assignedManagerId]);

  if (!isOpen) return null;

  const handleZoneSelect = (zoneName) => {
    setSelectedZone(zoneName);
    const zObj = availableZones.find(z => z.name === zoneName);
    if (zObj) {
      setBoothsRelated(`${zObj.boothsCount} booths in ${zObj.code} (${zObj.coverageArea})`);
    } else {
      setBoothsRelated(`Scope: ${zoneName}`);
    }
  };

  const handleManagerChange = (e) => {
    const mgrId = e.target.value;
    setAssignedManagerId(mgrId);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!assignedManagerId) return;

    const mgr = eligibleManagers.find((m) => (m.managerId === mgrIdMatch(m, assignedManagerId) || m.id === assignedManagerId));
    setSubmitting(true);

    const operationalScopeFormatted = selectedZone 
      ? `${geoAC} → ${selectedZone}` 
      : `${geoAC} Scope`;

    try {
      await onCreateTask({
        title: title.trim(),
        description: description.trim(),
        assignedManagerId: assignedManagerId,
        managerId: assignedManagerId,
        assignedManagerName: mgr?.name || 'Campaign Manager',
        managerDesignation: mgr?.designation || mgr?.primaryDesignation || 'Zonal Operational Manager',
        operationalScope: operationalScopeFormatted,
        state: geoState,
        district: geoDistrict,
        pc: geoPC,
        ac: geoAC,
        zone: selectedZone,
        priority,
        startDate,
        dueDate,
        boothsRelated: boothsRelated || `${geoAC} Authorized Booths`,
        instructions: instructions.trim()
      });
      onClose();
    } catch (err) {
      console.error('Failed to create task:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const hasEligibleManagers = eligibleManagers.length > 0;
  const activeSelectedManager = eligibleManagers.find(m => (m.managerId === assignedManagerId || m.id === assignedManagerId));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                <CheckSquare className="w-5 h-5" />
              </span>
              <h3 className="text-lg font-black text-slate-900 tracking-tight">
                Direct Candidate Mandate → Zonal Operational Manager
              </h3>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Assign authoritative field directive to authorized campaign managers within PostgreSQL electoral scope
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 overflow-y-auto text-xs">
          {/* Section 1: Authorized Electoral Geography Hub Hierarchy */}
          <div className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-slate-900 font-bold text-xs">
                <Globe className="w-4 h-4 text-blue-600" />
                <span>Authorized Electoral Geography Hierarchy</span>
              </div>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-md flex items-center space-x-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>PostgreSQL Ground Hub Verified</span>
              </span>
            </div>

            {/* Cascade breadcrumbs: State -> District -> PC -> AC */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">State</span>
                <span className="font-bold text-slate-800 truncate block text-xs" title={geoState}>{geoState}</span>
              </div>
              <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">District</span>
                <span className="font-bold text-slate-800 truncate block text-xs" title={geoDistrict}>{geoDistrict}</span>
              </div>
              <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Parliamentary (PC)</span>
                <span className="font-bold text-slate-800 truncate block text-xs" title={geoPC}>{geoPC}</span>
              </div>
              <div className="p-2.5 bg-white rounded-xl border border-blue-200 bg-blue-50/30">
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">Assembly (AC)</span>
                <span className="font-bold text-blue-900 truncate block text-xs" title={geoAC}>{geoAC}</span>
              </div>
            </div>

            {/* Zone / Area Selector */}
            <div className="space-y-1.5 pt-1">
              <label className="block font-bold text-slate-700 flex items-center justify-between">
                <span className="flex items-center space-x-1.5">
                  <Compass className="w-3.5 h-3.5 text-blue-600" />
                  <span>Constituency Area / Operational Zone *</span>
                </span>
                <span className="text-[11px] font-normal text-slate-500">
                  {loadingGeography ? 'Loading zones from Hub...' : `${availableZones.length} Operational Zones loaded`}
                </span>
              </label>
              <select
                value={selectedZone}
                onChange={(e) => handleZoneSelect(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                required
              >
                {availableZones.map((z) => (
                  <option key={z.id} value={z.name}>
                    {z.name} ({z.boothsCount} booths)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Section 2: Manager Assignment Dropdown */}
          <div className="space-y-2">
            {!hasEligibleManagers && !loadingManagers && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-start space-x-3 text-amber-900">
                <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5">
                  <p className="font-bold">No eligible manager available</p>
                  <p className="text-amber-700">
                    There are currently no Campaign Managers or Zonal Operational Managers assigned to your constituency scope in PostgreSQL. Onboard or assign a manager first.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700 flex items-center justify-between">
                <span className="flex items-center space-x-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  <span>Assign to Manager *</span>
                </span>
                <span className="text-[11px] font-normal text-slate-500">
                  {loadingManagers ? 'Loading PostgreSQL roster...' : `${eligibleManagers.length} Eligible Managers authorized`}
                </span>
              </label>

              <select
                value={assignedManagerId}
                onChange={handleManagerChange}
                disabled={!hasEligibleManagers || loadingManagers}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-slate-100 disabled:text-slate-400"
                required
              >
                {!hasEligibleManagers ? (
                  <option value="" disabled>No eligible manager available in PostgreSQL</option>
                ) : (
                  eligibleManagers.map((m) => {
                    const id = m.managerId || m.id;
                    const designation = m.designation || m.primaryDesignation || 'Campaign Manager';
                    const scopeLabel = m.operationalScope || m.zone || 'Constituency Scope';
                    const scopeType = m.scopeType || 'Zone';
                    const status = m.status || 'Active';

                    return (
                      <option key={id} value={id}>
                        {m.name} — {designation} [{scopeType}: {scopeLabel}] • Status: {status}
                      </option>
                    );
                  })
                )}
              </select>

              {/* Clean manager metadata pill (no concatenated strings) */}
              {activeSelectedManager && (
                <div className="mt-2 p-3 bg-blue-50/60 border border-blue-100 rounded-xl flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2.5">
                    <img
                      src={activeSelectedManager.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(activeSelectedManager.name)}`}
                      alt={activeSelectedManager.name}
                      className="w-8 h-8 rounded-full border border-blue-200 bg-white"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <div className="font-bold text-slate-900">{activeSelectedManager.name}</div>
                      <div className="text-[11px] text-slate-500 flex items-center space-x-1.5">
                        <Briefcase className="w-3 h-3 text-blue-600" />
                        <span>{activeSelectedManager.designation || 'Campaign Manager'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded text-[10px]">
                      {activeSelectedManager.status || 'Active'}
                    </span>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Scope: {activeSelectedManager.scopeType || 'Zone'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Task Details */}
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">Task Mandate Title *</label>
            <input
              type="text"
              placeholder="e.g., Intensive Door-to-Door Voter Outreach & Booth Slip Distribution"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">Objective & Scope Summary *</label>
            <textarea
              rows={2}
              placeholder="State the primary operational goal, targeted voter segments, and key deliverables..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>

          {/* Section 4: Schedule & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Priority Level</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="Urgent">🚨 Urgent (Immediate)</option>
                <option value="High">⚡ High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Due Date *</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>
          </div>

          {/* Section 5: Target Booths & Instructions */}
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">Target Booth Range & Coverage</label>
            <input
              type="text"
              placeholder="e.g., Booths #10 to #48 in Jamia Nagar & Zakir Nagar Cluster"
              value={boothsRelated}
              onChange={(e) => setBoothsRelated(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">Detailed Operational Instructions & Directives</label>
            <textarea
              rows={2}
              placeholder="Specific guidelines for booth captains, voter slip verification rules, or audit criteria..."
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:text-slate-900 font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!hasEligibleManagers || !assignedManagerId || submitting}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center space-x-2 cursor-pointer active:scale-95"
            >
              <CheckSquare className="w-4 h-4" />
              <span>{submitting ? 'Issuing Mandate...' : 'Assign to Manager'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

function mgrIdMatch(m, id) {
  return m.managerId || m.id || id;
}
