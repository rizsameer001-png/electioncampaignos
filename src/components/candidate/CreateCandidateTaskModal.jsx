import React, { useState, useEffect, useMemo, useRef } from 'react';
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
import { getEligibleVolunteersForTask } from '../../services/volunteerTaskService.js';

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
  const [submitError, setSubmitError] = useState('');
  const [loadingGeography, setLoadingGeography] = useState(false);
  const [loadingManagers, setLoadingManagers] = useState(false);

  // Batch 4: Optional field volunteer multi-select
  const [eligibleVolunteers, setEligibleVolunteers] = useState([]);
  const [loadingVolunteers, setLoadingVolunteers] = useState(false);
  const [selectedVolunteerIds, setSelectedVolunteerIds] = useState([]);
  const [volunteerSearch, setVolunteerSearch] = useState('');

  // Dual Task Routing & Mandate Governance Fields
  const [taskRoute, setTaskRoute] = useState('manager_mandate'); // 'manager_mandate' | 'direct_volunteer'
  const [measurableTarget, setMeasurableTarget] = useState('');
  const [evidenceRequirements, setEvidenceRequirements] = useState('');
  const [reviewRequirements, setReviewRequirements] = useState('');

  // PostgreSQL-backed manager state
  const [dbManagers, setDbManagers] = useState(initialManagers || []);

  // Universal Electoral Geography Hub 6-Tier Hierarchy State
  // (State -> District -> PC -> AC -> Operational Zone -> Booths)
  const [selectedStateId, setSelectedStateId] = useState('');
  const [selectedStateName, setSelectedStateName] = useState('');
  const [statesList, setStatesList] = useState([]);

  const [selectedDistrictId, setSelectedDistrictId] = useState('');
  const [selectedDistrictName, setSelectedDistrictName] = useState('');
  const [districtsList, setDistrictsList] = useState([]);

  const [selectedPcId, setSelectedPcId] = useState('');
  const [selectedPcName, setSelectedPcName] = useState('');
  const [pcsList, setPcsList] = useState([]);

  const [selectedAcId, setSelectedAcId] = useState('');
  const [selectedAcName, setSelectedAcName] = useState('');
  const [acsList, setAcsList] = useState([]);

  const [selectedZoneId, setSelectedZoneId] = useState('');
  const [selectedZoneName, setSelectedZoneName] = useState('');
  const [availableZones, setAvailableZones] = useState([]);

  const [boothsRelated, setBoothsRelated] = useState('');

  // Ref sequence counter to prevent race conditions from async API responses
  const reqSeqRef = useRef(0);

  // 1. Fetch real-time campaign managers from PostgreSQL API when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setSubmitError('');

    const candId = candidate?.id || candidate?.candidateId || candidate?.userId || '';
    setLoadingManagers(true);
    fetchAssignedCampaignManagersFromAPI(candId)
      .then((mgrs) => {
        if (Array.isArray(mgrs) && mgrs.length > 0) {
          setDbManagers(mgrs);
        } else if (Array.isArray(initialManagers) && initialManagers.length > 0) {
          setDbManagers(initialManagers);
        } else {
          setDbManagers([]);
        }
      })
      .catch((err) => {
        console.warn('[CreateCandidateTaskModal] Error loading managers from API:', err);
        setDbManagers(Array.isArray(initialManagers) ? initialManagers : []);
      })
      .finally(() => {
        setLoadingManagers(false);
      });

    setSelectedVolunteerIds([]);
    setVolunteerSearch('');
    setTaskRoute('manager_mandate');
    setMeasurableTarget('');
    setEvidenceRequirements('');
    setReviewRequirements('');
    if (candId) {
      setLoadingVolunteers(true);
      getEligibleVolunteersForTask({ candidateId: candId })
        .then((list) => setEligibleVolunteers(Array.isArray(list) ? list : []))
        .catch(() => setEligibleVolunteers([]))
        .finally(() => setLoadingVolunteers(false));
    } else {
      setEligibleVolunteers([]);
    }
  }, [isOpen, candidate?.id, initialManagers]);

  // 2. Fetch 6-Tier Electoral Geography Hierarchy from Universal Electoral Hub (PostgreSQL)
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    reqSeqRef.current += 1;
    const currentSeq = reqSeqRef.current;

    setLoadingGeography(true);

    const initGeographyHierarchy = async () => {
      try {
        // Fetch States from PostgreSQL
        const statesRes = await electoralHubService.getStates();
        if (!isMounted || currentSeq !== reqSeqRef.current) return;

        const fetchedStates = (statesRes && statesRes.success && Array.isArray(statesRes.data)) ? statesRes.data : [];
        setStatesList(fetchedStates);

        // Candidate pre-selected / assigned default values
        const candState = candidate?.state || candidate?.stateName || candidate?.contact?.state || '';
        const candDistrict = candidate?.district || candidate?.districtName || candidate?.contact?.district || '';
        const candPc = candidate?.parliamentaryConstituency || candidate?.pcName || '';
        const candAcRaw = candidate?.acName || candidate?.assemblyConstituency || candidate?.constituencyName || candidate?.acId || '';
        const candAcClean = candAcRaw.includes('(') ? candAcRaw.split('(')[0].trim() : candAcRaw.trim();

        // Step A: Attempt canonical AC lookup from PostgreSQL Universal Electoral Hub
        let canonicalAc = null;
        if (candAcClean) {
          try {
            const acLookup = await electoralHubService.getACs({ query: candAcClean });
            if (acLookup?.success && Array.isArray(acLookup.data) && acLookup.data.length > 0) {
              canonicalAc = acLookup.data.find(a => 
                String(a.name).toLowerCase() === candAcClean.toLowerCase() ||
                String(a.ac_code).toLowerCase() === candAcClean.toLowerCase() ||
                candAcRaw.toLowerCase().includes(String(a.name).toLowerCase())
              ) || acLookup.data[0];
            }
          } catch (e) {
            console.warn('[CreateCandidateTaskModal] AC lookup fallback:', e);
          }
        }

        // Determine State
        let matchedState = null;
        if (canonicalAc?.state_id) {
          matchedState = fetchedStates.find(s => String(s.id) === String(canonicalAc.state_id));
        }
        if (!matchedState && candState) {
          matchedState = fetchedStates.find(s => 
            String(s.id) === String(candState) || 
            String(s.name).toLowerCase() === String(candState).toLowerCase() ||
            String(candState).toLowerCase().includes(String(s.name).toLowerCase())
          );
        }
        if (!matchedState && fetchedStates.length > 0) {
          matchedState = fetchedStates[0];
        }

        if (!matchedState) return;

        setSelectedStateId(String(matchedState.id));
        setSelectedStateName(matchedState.name);

        // Fetch Districts for matched state
        const distRes = await electoralHubService.getDistricts({ stateId: matchedState.id });
        if (!isMounted || currentSeq !== reqSeqRef.current) return;

        const fetchedDistricts = (distRes && distRes.success && Array.isArray(distRes.data)) ? distRes.data : [];
        setDistrictsList(fetchedDistricts);

        // Determine District
        let matchedDist = null;
        if (canonicalAc?.district_id) {
          matchedDist = fetchedDistricts.find(d => String(d.id) === String(canonicalAc.district_id));
        }
        if (!matchedDist && candDistrict) {
          matchedDist = fetchedDistricts.find(d =>
            String(d.id) === String(candDistrict) ||
            String(d.name).toLowerCase() === String(candDistrict).toLowerCase() ||
            String(candDistrict).toLowerCase().includes(String(d.name).toLowerCase())
          );
        }
        if (!matchedDist && fetchedDistricts.length > 0) {
          matchedDist = fetchedDistricts[0];
        }

        if (!matchedDist) return;

        setSelectedDistrictId(String(matchedDist.id));
        setSelectedDistrictName(matchedDist.name);

        // Fetch PCs for matched state and district
        const pcRes = await electoralHubService.getPCs({ stateId: matchedState.id, districtId: matchedDist.id });
        if (!isMounted || currentSeq !== reqSeqRef.current) return;

        const fetchedPcs = (pcRes && pcRes.success && Array.isArray(pcRes.data)) ? pcRes.data : [];
        setPcsList(fetchedPcs);

        // Determine PC
        let matchedPc = null;
        if (canonicalAc?.pc_id) {
          matchedPc = fetchedPcs.find(p => String(p.id) === String(canonicalAc.pc_id));
        }
        if (!matchedPc && candPc) {
          matchedPc = fetchedPcs.find(p =>
            String(p.id) === String(candPc) ||
            String(p.name).toLowerCase() === String(candPc).toLowerCase() ||
            String(candPc).toLowerCase().includes(String(p.name).toLowerCase())
          );
        }
        if (!matchedPc && fetchedPcs.length > 0) {
          matchedPc = fetchedPcs[0];
        }

        if (!matchedPc) return;

        setSelectedPcId(String(matchedPc.id));
        setSelectedPcName(matchedPc.name);

        // Fetch ACs for matched state, district, and PC
        const acRes = await electoralHubService.getACs({
          stateId: matchedState.id,
          districtId: matchedDist.id,
          pcId: matchedPc.id
        });
        if (!isMounted || currentSeq !== reqSeqRef.current) return;

        const fetchedAcs = (acRes && acRes.success && Array.isArray(acRes.data)) ? acRes.data : [];
        setAcsList(fetchedAcs);

        // Determine AC
        let matchedAc = null;
        if (canonicalAc?.id) {
          matchedAc = fetchedAcs.find(a => String(a.id) === String(canonicalAc.id));
        }
        if (!matchedAc && candAcClean) {
          matchedAc = fetchedAcs.find(a =>
            String(a.id) === String(candAcClean) ||
            String(a.name).toLowerCase() === String(candAcClean).toLowerCase() ||
            candAcClean.toLowerCase().includes(String(a.name).toLowerCase())
          );
        }
        if (!matchedAc && fetchedAcs.length > 0) {
          matchedAc = fetchedAcs[0];
        }

        if (!matchedAc) return;

        setSelectedAcId(String(matchedAc.id));
        setSelectedAcName(matchedAc.name);

        // Fetch Wards/Zones for matched AC from PostgreSQL
        const wardsRes = await electoralHubService.getWards({ acId: matchedAc.id, ac: matchedAc.name });
        if (!isMounted || currentSeq !== reqSeqRef.current) return;

        const rawWards = (wardsRes && wardsRes.success && Array.isArray(wardsRes.data)) ? wardsRes.data : [];
        const formattedZones = rawWards.map((w, idx) => ({
          id: String(w.id || `ward-${idx + 1}`),
          name: w.ward_name || w.name || `Ward ${w.ward_number || idx + 1}`,
          code: w.ward_number ? `Ward ${w.ward_number}` : `Zone ${idx + 1}`,
          boothsCount: Number(w.booths_count !== undefined ? w.booths_count : (w.total_booths || 0)),
          coverageArea: w.area_name || w.description || w.ward_name || w.name || 'Sector Coverage'
        }));

        setAvailableZones(formattedZones);
        if (formattedZones.length > 0) {
          const defaultZone = formattedZones[0];
          setSelectedZoneId(defaultZone.id);
          setSelectedZoneName(defaultZone.name);
          setBoothsRelated(`${defaultZone.boothsCount} booths in ${defaultZone.code} (${defaultZone.coverageArea})`);
        } else {
          setSelectedZoneId('');
          setSelectedZoneName('');
          setBoothsRelated('');
        }
      } catch (err) {
        console.warn('[CreateCandidateTaskModal] Error loading electoral hierarchy:', err);
      } finally {
        if (isMounted && currentSeq === reqSeqRef.current) {
          setLoadingGeography(false);
        }
      }
    };

    initGeographyHierarchy();
    return () => { isMounted = false; };
  }, [isOpen, candidate]);

  // Handle Cascading State Selection
  const handleStateChange = async (e) => {
    const newSeq = ++reqSeqRef.current;
    const stId = e.target.value;
    const stObj = statesList.find(s => String(s.id) === stId);
    
    setSelectedStateId(stId);
    setSelectedStateName(stObj ? stObj.name : '');

    // Reset downstream hierarchy
    setSelectedDistrictId(''); setSelectedDistrictName(''); setDistrictsList([]);
    setSelectedPcId(''); setSelectedPcName(''); setPcsList([]);
    setSelectedAcId(''); setSelectedAcName(''); setAcsList([]);
    setSelectedZoneId(''); setSelectedZoneName(''); setAvailableZones([]);
    setBoothsRelated('');

    if (!stId) return;

    setLoadingGeography(true);
    try {
      const distRes = await electoralHubService.getDistricts({ stateId: stId });
      if (reqSeqRef.current !== newSeq) return;

      const fetchedDistricts = (distRes && distRes.success && Array.isArray(distRes.data)) ? distRes.data : [];
      setDistrictsList(fetchedDistricts);
    } catch (err) {
      console.warn('[CreateCandidateTaskModal] District load error:', err);
    } finally {
      if (reqSeqRef.current === newSeq) setLoadingGeography(false);
    }
  };

  // Handle Cascading District Selection
  const handleDistrictChange = async (e) => {
    const newSeq = ++reqSeqRef.current;
    const distId = e.target.value;
    const distObj = districtsList.find(d => String(d.id) === distId);

    setSelectedDistrictId(distId);
    setSelectedDistrictName(distObj ? distObj.name : '');

    // Reset downstream hierarchy
    setSelectedPcId(''); setSelectedPcName(''); setPcsList([]);
    setSelectedAcId(''); setSelectedAcName(''); setAcsList([]);
    setSelectedZoneId(''); setSelectedZoneName(''); setAvailableZones([]);
    setBoothsRelated('');

    if (!distId) return;

    setLoadingGeography(true);
    try {
      const pcRes = await electoralHubService.getPCs({ stateId: selectedStateId, districtId: distId });
      if (reqSeqRef.current !== newSeq) return;

      const fetchedPcs = (pcRes && pcRes.success && Array.isArray(pcRes.data)) ? pcRes.data : [];
      setPcsList(fetchedPcs);
    } catch (err) {
      console.warn('[CreateCandidateTaskModal] PC load error:', err);
    } finally {
      if (reqSeqRef.current === newSeq) setLoadingGeography(false);
    }
  };

  // Handle Cascading PC Selection
  const handlePcChange = async (e) => {
    const newSeq = ++reqSeqRef.current;
    const pcId = e.target.value;
    const pcObj = pcsList.find(p => String(p.id) === pcId);

    setSelectedPcId(pcId);
    setSelectedPcName(pcObj ? pcObj.name : '');

    // Reset downstream hierarchy
    setSelectedAcId(''); setSelectedAcName(''); setAcsList([]);
    setSelectedZoneId(''); setSelectedZoneName(''); setAvailableZones([]);
    setBoothsRelated('');

    if (!pcId) return;

    setLoadingGeography(true);
    try {
      const acRes = await electoralHubService.getACs({
        stateId: selectedStateId,
        districtId: selectedDistrictId,
        pcId
      });
      if (reqSeqRef.current !== newSeq) return;

      const fetchedAcs = (acRes && acRes.success && Array.isArray(acRes.data)) ? acRes.data : [];
      setAcsList(fetchedAcs);
    } catch (err) {
      console.warn('[CreateCandidateTaskModal] AC load error:', err);
    } finally {
      if (reqSeqRef.current === newSeq) setLoadingGeography(false);
    }
  };

  // Handle Cascading AC Selection
  const handleAcChange = async (e) => {
    const newSeq = ++reqSeqRef.current;
    const acId = e.target.value;
    const acObj = acsList.find(a => String(a.id) === acId);

    setSelectedAcId(acId);
    setSelectedAcName(acObj ? acObj.name : '');

    // Reset downstream hierarchy
    setSelectedZoneId(''); setSelectedZoneName(''); setAvailableZones([]);
    setBoothsRelated('');

    if (!acId && !acObj) return;

    setLoadingGeography(true);
    try {
      const wardsRes = await electoralHubService.getWards({ acId, ac: acObj ? acObj.name : '' });
      if (reqSeqRef.current !== newSeq) return;

      const rawWards = (wardsRes && wardsRes.success && Array.isArray(wardsRes.data)) ? wardsRes.data : [];
      const formattedZones = rawWards.map((w, idx) => ({
        id: String(w.id || `ward-${idx + 1}`),
        name: w.ward_name || w.name || `Ward ${w.ward_number || idx + 1}`,
        code: w.ward_number ? `Ward ${w.ward_number}` : `Zone ${idx + 1}`,
        boothsCount: Number(w.booths_count !== undefined ? w.booths_count : (w.total_booths || 0)),
        coverageArea: w.area_name || w.description || w.ward_name || w.name || 'Sector Coverage'
      }));

      setAvailableZones(formattedZones);
      if (formattedZones.length > 0) {
        const defaultZone = formattedZones[0];
        setSelectedZoneId(defaultZone.id);
        setSelectedZoneName(defaultZone.name);
        setBoothsRelated(`${defaultZone.boothsCount} booths in ${defaultZone.code} (${defaultZone.coverageArea})`);
      }
    } catch (err) {
      console.warn('[CreateCandidateTaskModal] Zone load error:', err);
    } finally {
      if (reqSeqRef.current === newSeq) setLoadingGeography(false);
    }
  };

  // Handle Operational Zone Selection
  const handleZoneSelect = (zoneVal) => {
    const zObj = availableZones.find(z => String(z.id) === String(zoneVal) || z.name === zoneVal);
    if (zObj) {
      setSelectedZoneId(zObj.id);
      setSelectedZoneName(zObj.name);
      setBoothsRelated(`${zObj.boothsCount} booths in ${zObj.code} (${zObj.coverageArea})`);
    } else {
      setSelectedZoneId('');
      setSelectedZoneName(zoneVal);
      setBoothsRelated(zoneVal ? `Scope: ${zoneVal}` : '');
    }
  };

  // 3. Filter and resolve strictly eligible active campaign managers
  const eligibleManagers = useMemo(() => {
    const list = Array.isArray(dbManagers) ? dbManagers : [];
    
    // Evaluate eligibility:
    // 1. Status: Active (not inactive/suspended/deleted)
    // 2. Managerial role: exclude ground volunteers/pramukhs
    // 3. Scope Matching: Authorized for selected constituency / zone scope
    return list.filter((m) => {
      const statusClean = String(m.status || 'Active').trim().toLowerCase();
      if (statusClean === 'inactive' || statusClean === 'suspended' || statusClean === 'deleted') {
        return false;
      }

      const desig = String(m.designation || m.primaryDesignation || '').toLowerCase();
      const role = String(m.role || '').toLowerCase();
      if (desig.includes('pramukh') || desig.includes('panna') || desig.includes('karyakarta') || desig.includes('canvasser') || desig.includes('volunteer')) {
        return false;
      }
      if (role.includes('volunteer') || role.includes('canvasser') || role.includes('pramukh')) {
        return false;
      }

      // Check manager's constituency scope alignment if specified
      const mgrScope = String(m.constituency_name || m.operationalScope || m.assignedArea || m.scopeType || m.scope_level || '').toLowerCase();
      const acLower = String(selectedAcName || '').toLowerCase();
      const pcLower = String(selectedPcName || '').toLowerCase();
      if (mgrScope && (acLower || pcLower)) {
        const matchesScope = 
          mgrScope.includes('all') || 
          mgrScope.includes('global') || 
          mgrScope.includes('apex') || 
          mgrScope.includes('pc') ||
          mgrScope.includes('segment') ||
          mgrScope.includes('constituency') ||
          mgrScope.includes('zone') ||
          (acLower && (mgrScope.includes(acLower) || acLower.includes(mgrScope))) ||
          (pcLower && (mgrScope.includes(pcLower) || pcLower.includes(mgrScope)));
        if (!matchesScope) return false;
      }

      return true;
    });
  }, [dbManagers, selectedAcName, selectedPcName]);

  // 4. Update assigned manager selection
  useEffect(() => {
    if (!isOpen) return;

    if (preselectedManager) {
      const pId = String(preselectedManager.managerId || preselectedManager.id);
      setAssignedManagerId(pId);
    } else if (eligibleManagers.length > 0) {
      const currentValid = eligibleManagers.some(m => String(m.managerId || m.id) === String(assignedManagerId));
      if (!currentValid) {
        const firstId = String(eligibleManagers[0].managerId || eligibleManagers[0].id);
        setAssignedManagerId(firstId);
      }
    } else {
      setAssignedManagerId('');
    }
  }, [isOpen, preselectedManager, eligibleManagers, assignedManagerId]);

  // Validate Start Date & Due Date Alignment
  const isDateInvalid = Boolean(startDate && dueDate && new Date(dueDate) < new Date(startDate));

  if (!isOpen) return null;

  const handleManagerChange = (e) => {
    setAssignedManagerId(e.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isDateInvalid) return;
    if (taskRoute === 'manager_mandate' && !assignedManagerId) return;
    if (taskRoute === 'direct_volunteer' && selectedVolunteerIds.length === 0) {
      setSubmitError('Please select at least one volunteer for direct volunteer assignment.');
      return;
    }

    const mgr = eligibleManagers.find((m) => String(m.managerId || m.id) === String(assignedManagerId));
    setSubmitting(true);
    setSubmitError('');

    const operationalScopeFormatted = selectedZoneName 
      ? `${selectedAcName || 'Constituency'} → ${selectedZoneName}` 
      : `${selectedAcName || 'Constituency'} Scope`;

    try {
      await onCreateTask({
        title: title.trim(),
        description: description.trim(),
        taskRoute,
        assignedManagerId: taskRoute === 'manager_mandate' ? assignedManagerId : (assignedManagerId || undefined),
        managerId: taskRoute === 'manager_mandate' ? assignedManagerId : (assignedManagerId || undefined),
        assignedManagerName: taskRoute === 'manager_mandate' ? (mgr?.name || 'Campaign Manager') : 'Direct Candidate Assignment',
        managerDesignation: taskRoute === 'manager_mandate' ? (mgr?.designation || mgr?.primaryDesignation || 'Zonal Operational Manager') : 'Direct Field Execution',
        operationalScope: operationalScopeFormatted,
        state: selectedStateName,
        district: selectedDistrictName,
        pc: selectedPcName,
        ac: selectedAcName,
        acId: selectedAcId,
        zone: selectedZoneName,
        zoneId: selectedZoneId,
        priority,
        startDate,
        dueDate,
        boothsRelated: boothsRelated || `${selectedAcName || 'AC'} Authorized Booths`,
        instructions: instructions.trim(),
        measurableTarget: measurableTarget.trim(),
        evidenceRequirements: evidenceRequirements.trim(),
        reviewRequirements: reviewRequirements.trim(),
        ...(selectedVolunteerIds.length > 0 ? { volunteerIds: selectedVolunteerIds } : {})
      });
      onClose();
    } catch (err) {
      console.error('[CreateCandidateTaskModal] Failed to submit task mandate:', err);
      setSubmitError(err?.message || 'Failed to assign task.');
    } finally {
      setSubmitting(false);
    }
  };

  const hasEligibleManagers = eligibleManagers.length > 0;
  const activeSelectedManager = eligibleManagers.find(m => String(m.managerId || m.id) === String(assignedManagerId));
  const noZonesFound = Boolean(selectedAcId && availableZones.length === 0 && !loadingGeography);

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
          {submitError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-bold flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}
          {/* Section 1: Dynamic 6-Tier Electoral Geography Hierarchy */}
          <div className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-slate-900 font-bold text-xs">
                <Globe className="w-4 h-4 text-blue-600" />
                <span>Authorized Electoral Geography Hierarchy (PostgreSQL Data Hub)</span>
              </div>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-md flex items-center space-x-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>PostgreSQL Ground Hub Verified</span>
              </span>
            </div>

            {/* 6-Tier Cascading Selectors: State -> District -> PC -> AC */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* 1. State Dropdown */}
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-600">State / UT *</label>
                <select
                  value={selectedStateId}
                  onChange={handleStateChange}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none text-xs"
                  required
                >
                  <option value="">-- Select State --</option>
                  {statesList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. District Dropdown */}
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-600">District *</label>
                <select
                  value={selectedDistrictId}
                  onChange={handleDistrictChange}
                  disabled={!selectedStateId || districtsList.length === 0}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none text-xs disabled:bg-slate-100 disabled:text-slate-400"
                  required
                >
                  <option value="">-- Select District --</option>
                  {districtsList.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 3. Parliamentary Constituency Dropdown */}
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-600">Parliamentary Constituency (PC) *</label>
                <select
                  value={selectedPcId}
                  onChange={handlePcChange}
                  disabled={!selectedDistrictId || pcsList.length === 0}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none text-xs disabled:bg-slate-100 disabled:text-slate-400"
                  required
                >
                  <option value="">-- Select PC --</option>
                  {pcsList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. Assembly Constituency Dropdown */}
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-blue-700">Assembly Constituency (AC) *</label>
                <select
                  value={selectedAcId}
                  onChange={handleAcChange}
                  disabled={!selectedPcId || acsList.length === 0}
                  className="w-full px-3 py-2 bg-blue-50/40 border border-blue-200 rounded-xl font-bold text-blue-900 focus:ring-2 focus:ring-blue-500 outline-none text-xs disabled:bg-slate-100 disabled:text-slate-400"
                  required
                >
                  <option value="">-- Select AC --</option>
                  {acsList.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 5. Zone / Area Selector */}
            <div className="space-y-1.5 pt-1">
              <label className="block font-bold text-slate-700 flex items-center justify-between">
                <span className="flex items-center space-x-1.5">
                  <Compass className="w-3.5 h-3.5 text-blue-600" />
                  <span>Constituency Area / Operational Zone *</span>
                </span>
                <span className="text-[11px] font-normal text-slate-500">
                  {loadingGeography ? 'Querying PostgreSQL Hub...' : `${availableZones.length} Operational Wards/Zones loaded`}
                </span>
              </label>

              {noZonesFound ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>No operational zones are configured for this Assembly Constituency.</span>
                </div>
              ) : (
                <select
                  value={selectedZoneId || selectedZoneName}
                  onChange={(e) => handleZoneSelect(e.target.value)}
                  disabled={!selectedAcId || availableZones.length === 0}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-slate-100 disabled:text-slate-400"
                  required
                >
                  <option value="" disabled>-- Select Operational Zone / Ward --</option>
                  {availableZones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name} ({z.boothsCount} booths)
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Section 1B: Assignment Routing Mode */}
          <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-2xl space-y-2.5">
            <label className="block font-bold text-slate-800">Task Delegation Route *</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTaskRoute('manager_mandate')}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  taskRoute === 'manager_mandate'
                    ? 'bg-white border-blue-600 ring-2 ring-blue-500/20 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <div className="font-black text-slate-900">Route A: Manager Mandate</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Delegate mandate to Campaign Manager for breakdown & supervision</div>
              </button>
              <button
                type="button"
                onClick={() => setTaskRoute('direct_volunteer')}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  taskRoute === 'direct_volunteer'
                    ? 'bg-white border-indigo-600 ring-2 ring-indigo-500/20 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <div className="font-black text-slate-900">Route B: Direct Volunteer Assignment</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Assign directly to selected field volunteers with Candidate sign-off</div>
              </button>
            </div>
          </div>

          {/* Section 2: Manager Assignment Dropdown */}
          {taskRoute === 'manager_mandate' && (
          <div className="space-y-2">
            {!hasEligibleManagers && !loadingManagers && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-start space-x-3 text-amber-900">
                <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5">
                  <p className="font-bold">No authorized manager available for the selected operational scope.</p>
                  <p className="text-amber-700">
                    There are currently no active Campaign Managers assigned to "{selectedAcName || 'this constituency'}" in PostgreSQL. Onboard or assign a manager to this scope first.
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
                  {loadingManagers ? 'Loading PostgreSQL roster...' : `${eligibleManagers.length} Eligible Active Managers authorized`}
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
                  <option value="" disabled>No authorized manager available for the selected operational scope.</option>
                ) : (
                  eligibleManagers.map((m) => {
                    const id = String(m.managerId || m.id);
                    const designation = m.designation || m.primaryDesignation || 'Campaign Manager';
                    const scopeLabel = m.operationalScope || m.zone || m.constituency_name || 'Constituency Scope';
                    const status = m.status || 'Active';

                    return (
                      <option key={id} value={id}>
                        {m.name} — {designation} [{scopeLabel}] • Status: {status}
                      </option>
                    );
                  })
                )}
              </select>

              {/* Clean manager metadata pill */}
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
                        <span>{activeSelectedManager.designation || activeSelectedManager.primaryDesignation || 'Campaign Manager'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded text-[10px]">
                      {activeSelectedManager.status || 'Active'}
                    </span>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Scope: {activeSelectedManager.operationalScope || activeSelectedManager.constituency_name || 'AC Authorized'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          )}

          {/* Section 2B: Optional Multi-Volunteer Assignment */}
          <div className="p-4 bg-slate-50/80 border border-slate-200 rounded-2xl space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="font-bold text-slate-700 flex items-center space-x-1.5">
                <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                <span>Assign Field Volunteers (Optional Multi-Select)</span>
              </label>
              <span className="text-[11px] text-slate-500">
                {loadingVolunteers ? 'Loading volunteers...' : `${selectedVolunteerIds.length} selected of ${eligibleVolunteers.length} eligible`}
              </span>
            </div>

            {eligibleVolunteers.length > 0 && (
              <>
                <input
                  type="text"
                  value={volunteerSearch}
                  onChange={(e) => setVolunteerSearch(e.target.value)}
                  placeholder="Filter volunteers by name, role, ward, booth..."
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
                />
                {selectedVolunteerIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedVolunteerIds.map((vid) => {
                      const vObj = eligibleVolunteers.find((v) => String(v.volunteerId) === String(vid));
                      return (
                        <span key={vid} className="inline-flex items-center space-x-1 px-2 py-0.5 bg-indigo-100 text-indigo-900 rounded-lg font-bold text-[11px]">
                          <span>{vObj?.name || vid}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedVolunteerIds((prev) => prev.filter((id) => id !== String(vid)))}
                            className="text-indigo-700 hover:text-indigo-950 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
                <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                  {eligibleVolunteers
                    .filter((v) => {
                      const q = volunteerSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        String(v.name || '').toLowerCase().includes(q) ||
                        String(v.role || '').toLowerCase().includes(q) ||
                        String(v.ward || '').toLowerCase().includes(q) ||
                        String(v.booth || '').toLowerCase().includes(q)
                      );
                    })
                    .map((v) => {
                      const vid = String(v.volunteerId);
                      const checked = selectedVolunteerIds.includes(vid);
                      return (
                        <label
                          key={vid}
                          className={`p-2 rounded-xl border flex items-center space-x-2 cursor-pointer transition-colors ${
                            checked ? 'bg-indigo-50 border-indigo-400' : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedVolunteerIds((prev) =>
                                prev.includes(vid) ? prev.filter((id) => id !== vid) : [...prev, vid]
                              )
                            }
                            className="rounded text-indigo-600 cursor-pointer"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{v.name}</div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {v.role}{v.ward || v.booth ? ` • ${v.operationalScope || v.ward || v.booth}` : ''}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                </div>
              </>
            )}

            {!loadingVolunteers && eligibleVolunteers.length === 0 && (
              <p className="text-[11px] text-slate-500">
                No field volunteers are registered yet for this candidate; the Campaign Manager can assign volunteers after delegation.
              </p>
            )}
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
                className={`w-full px-3 py-2 bg-slate-50 border rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none ${isDateInvalid ? 'border-red-500 text-red-900 bg-red-50' : 'border-slate-200 text-slate-900'}`}
                required
              />
              {isDateInvalid && (
                <p className="text-[10px] text-red-600 font-bold mt-0.5">
                  Due date cannot precede start date.
                </p>
              )}
            </div>
          </div>

          {/* Section 5: Target Booths & Instructions */}
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">Target Booth Range & Coverage</label>
            <input
              type="text"
              placeholder="e.g., Booths #10 to #48 in Ward Sector Cluster"
              value={boothsRelated}
              onChange={(e) => setBoothsRelated(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Measurable Target</label>
              <input
                type="text"
                placeholder="e.g., 250 households / 6 booths"
                value={measurableTarget}
                onChange={(e) => setMeasurableTarget(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Evidence Requirements</label>
              <input
                type="text"
                placeholder="e.g., Geo-tagged photo + voter log"
                value={evidenceRequirements}
                onChange={(e) => setEvidenceRequirements(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Review Requirements</label>
              <input
                type="text"
                placeholder="e.g., CM verify + Candidate sign-off"
                value={reviewRequirements}
                onChange={(e) => setReviewRequirements(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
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
              disabled={(taskRoute === 'manager_mandate' && (!hasEligibleManagers || !assignedManagerId)) || (taskRoute === 'direct_volunteer' && selectedVolunteerIds.length === 0) || isDateInvalid || submitting || noZonesFound}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center space-x-2 cursor-pointer active:scale-95"
            >
              <CheckSquare className="w-4 h-4" />
              <span>{submitting ? 'Issuing Mandate...' : (taskRoute === 'direct_volunteer' ? 'Assign Directly to Volunteers' : 'Assign to Manager')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateCandidateTaskModal;

