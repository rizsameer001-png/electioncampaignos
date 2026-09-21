import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { electoralHubService } from '../services/electoralHubService';

/**
 * useGeographyHierarchy
 * 
 * Custom React Hook that manages the state of the six-tier geography dropdowns:
 * 1. State / UT (Level 1)
 * 2. District (Level 2)
 * 3. Parliamentary Constituency / Lok Sabha (PC) (Level 3)
 * 4. Assembly Constituency / Vidhan Sabha (AC) (Level 4)
 * 5. Municipal Ward / Zone / Mandal (Level 5)
 * 6. Polling Booth / Station (Level 6)
 * 
 * CORE BEHAVIOR (STALE DATA & EMPTY STATE PREVENTION):
 * - 100% Real PostgreSQL data: strictly no fallback/mock/synthetic data.
 * - Explicit loading state flags per tier while PostgreSQL queries execute.
 * - Explicit empty state flags per tier when database returns 0 records for a parent scope.
 * - When any parent changes, all dependent children are immediately cleared.
 * - Monotonic sequence counters prevent race condition anomalies.
 */
export function useGeographyHierarchy(options = {}) {
  const {
    autoFetch = true,
    initialState = '',
    initialDistrict = '',
    initialPc = '',
    initialAc = '',
    initialWard = '',
    initialBooth = '',
    onSelectionChange = null
  } = options;

  // ---------------------------------------------------------------------------
  // 1. Selection State (IDs / Names)
  // ---------------------------------------------------------------------------
  const [selectedStateId, setSelectedStateIdInternal] = useState(initialState);
  const [selectedDistrictId, setSelectedDistrictIdInternal] = useState(initialDistrict);
  const [selectedPcId, setSelectedPcIdInternal] = useState(initialPc);
  const [selectedAcId, setSelectedAcIdInternal] = useState(initialAc);
  const [selectedWardId, setSelectedWardIdInternal] = useState(initialWard);
  const [selectedBoothId, setSelectedBoothIdInternal] = useState(initialBooth);

  // ---------------------------------------------------------------------------
  // 2. Options Lists for Each Tier (Pure PostgreSQL records)
  // ---------------------------------------------------------------------------
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [pcs, setPcs] = useState([]);
  const [acs, setAcs] = useState([]);
  const [wards, setWards] = useState([]);
  const [booths, setBooths] = useState([]);

  // ---------------------------------------------------------------------------
  // 3. Loading State for Each Tier
  // ---------------------------------------------------------------------------
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingPcs, setLoadingPcs] = useState(false);
  const [loadingAcs, setLoadingAcs] = useState(false);
  const [loadingWards, setLoadingWards] = useState(false);
  const [loadingBooths, setLoadingBooths] = useState(false);

  // ---------------------------------------------------------------------------
  // 4. Fetched Flags (To distinguish "not yet requested" from "0 records found in DB")
  // ---------------------------------------------------------------------------
  const [fetchedStates, setFetchedStates] = useState(false);
  const [fetchedDistricts, setFetchedDistricts] = useState(false);
  const [fetchedPcs, setFetchedPcs] = useState(false);
  const [fetchedAcs, setFetchedAcs] = useState(false);
  const [fetchedWards, setFetchedWards] = useState(false);
  const [fetchedBooths, setFetchedBooths] = useState(false);

  // ---------------------------------------------------------------------------
  // 5. Query Error State
  // ---------------------------------------------------------------------------
  const [errors, setErrors] = useState({
    states: null,
    districts: null,
    pcs: null,
    acs: null,
    wards: null,
    booths: null
  });

  // ---------------------------------------------------------------------------
  // 6. Request Sequence Counters (Race Condition & Stale Invalidation Protection)
  // ---------------------------------------------------------------------------
  const stateReqSeq = useRef(0);
  const districtReqSeq = useRef(0);
  const pcReqSeq = useRef(0);
  const acReqSeq = useRef(0);
  const wardReqSeq = useRef(0);
  const boothReqSeq = useRef(0);

  // ---------------------------------------------------------------------------
  // 7. Automatic Cascading Setters (Clear all dependent children)
  // ---------------------------------------------------------------------------

  /**
   * Set State -> Automatically clears District, PC, AC, Ward, and Booth
   */
  const setSelectedState = useCallback((val) => {
    const nextId = (val && typeof val === 'object' ? (val.id || val.name) : val) || '';
    setSelectedStateIdInternal(nextId ? String(nextId) : '');

    // Invalidate and clear all 5 dependent child tiers
    setSelectedDistrictIdInternal('');
    setSelectedPcIdInternal('');
    setSelectedAcIdInternal('');
    setSelectedWardIdInternal('');
    setSelectedBoothIdInternal('');

    setDistricts([]);
    setPcs([]);
    setAcs([]);
    setWards([]);
    setBooths([]);

    setFetchedDistricts(false);
    setFetchedPcs(false);
    setFetchedAcs(false);
    setFetchedWards(false);
    setFetchedBooths(false);

    setErrors(prev => ({
      ...prev,
      districts: null,
      pcs: null,
      acs: null,
      wards: null,
      booths: null
    }));

    // Invalidate pending child requests
    districtReqSeq.current++;
    pcReqSeq.current++;
    acReqSeq.current++;
    wardReqSeq.current++;
    boothReqSeq.current++;
  }, []);

  /**
   * Set District -> Automatically clears PC, AC, Ward, and Booth
   */
  const setSelectedDistrict = useCallback((val) => {
    const nextId = (val && typeof val === 'object' ? (val.id || val.name) : val) || '';
    setSelectedDistrictIdInternal(nextId ? String(nextId) : '');

    setSelectedPcIdInternal('');
    setSelectedAcIdInternal('');
    setSelectedWardIdInternal('');
    setSelectedBoothIdInternal('');

    setAcs([]);
    setWards([]);
    setBooths([]);

    setFetchedAcs(false);
    setFetchedWards(false);
    setFetchedBooths(false);

    setErrors(prev => ({
      ...prev,
      acs: null,
      wards: null,
      booths: null
    }));

    pcReqSeq.current++;
    acReqSeq.current++;
    wardReqSeq.current++;
    boothReqSeq.current++;
  }, []);

  /**
   * Set PC (Parliamentary Constituency) -> Automatically clears AC, Ward, and Booth
   */
  const setSelectedPc = useCallback((val) => {
    const nextId = (val && typeof val === 'object' ? (val.id || val.name) : val) || '';
    setSelectedPcIdInternal(nextId ? String(nextId) : '');

    setSelectedAcIdInternal('');
    setSelectedWardIdInternal('');
    setSelectedBoothIdInternal('');

    setAcs([]);
    setWards([]);
    setBooths([]);

    setFetchedAcs(false);
    setFetchedWards(false);
    setFetchedBooths(false);

    setErrors(prev => ({
      ...prev,
      acs: null,
      wards: null,
      booths: null
    }));

    acReqSeq.current++;
    wardReqSeq.current++;
    boothReqSeq.current++;
  }, []);

  /**
   * Set AC (Assembly Constituency) -> Automatically clears Ward and Booth
   */
  const setSelectedAc = useCallback((val) => {
    const nextId = (val && typeof val === 'object' ? (val.id || val.name) : val) || '';
    setSelectedAcIdInternal(nextId ? String(nextId) : '');

    setSelectedWardIdInternal('');
    setSelectedBoothIdInternal('');

    setWards([]);
    setBooths([]);

    setFetchedWards(false);
    setFetchedBooths(false);

    setErrors(prev => ({
      ...prev,
      wards: null,
      booths: null
    }));

    wardReqSeq.current++;
    boothReqSeq.current++;
  }, []);

  /**
   * Set Ward -> Automatically clears Booth
   */
  const setSelectedWard = useCallback((val) => {
    const nextId = (val && typeof val === 'object' ? (val.id || val.name) : val) || '';
    setSelectedWardIdInternal(nextId ? String(nextId) : '');

    setSelectedBoothIdInternal('');
    setBooths([]);
    setFetchedBooths(false);

    setErrors(prev => ({
      ...prev,
      booths: null
    }));

    boothReqSeq.current++;
  }, []);

  /**
   * Set Booth
   */
  const setSelectedBooth = useCallback((val) => {
    const nextId = (val && typeof val === 'object' ? (val.id || val.name || val.booth_number) : val) || '';
    setSelectedBoothIdInternal(nextId ? String(nextId) : '');
  }, []);

  /**
   * Drill up / Reset hierarchy to a specific level
   */
  const resetTo = useCallback((level) => {
    switch (level) {
      case 'india':
      case 'root':
      case 'all':
        setSelectedState('');
        break;
      case 'state':
        setSelectedDistrict('');
        break;
      case 'district':
        setSelectedPc('');
        break;
      case 'pc':
        setSelectedAc('');
        break;
      case 'ac':
        setSelectedWard('');
        break;
      case 'ward':
        setSelectedBooth('');
        break;
      default:
        setSelectedState('');
        break;
    }
  }, [setSelectedState, setSelectedDistrict, setSelectedPc, setSelectedAc, setSelectedWard, setSelectedBooth]);

  const clearAll = useCallback(() => {
    resetTo('india');
  }, [resetTo]);

  // ---------------------------------------------------------------------------
  // 8. Asynchronous PostgreSQL Loaders with Sequence Tracking & Error Handling
  // ---------------------------------------------------------------------------

  // Load States on mount
  const loadStates = useCallback(async () => {
    const seq = ++stateReqSeq.current;
    setLoadingStates(true);
    setErrors(prev => ({ ...prev, states: null }));
    try {
      const res = await electoralHubService.getStates();
      if (seq === stateReqSeq.current) {
        if (res?.success && Array.isArray(res.data)) {
          setStates(res.data);
        } else {
          setStates([]);
        }
        setFetchedStates(true);
      }
    } catch (err) {
      if (seq === stateReqSeq.current) {
        console.error('useGeographyHierarchy: Error fetching states from PostgreSQL:', err);
        setStates([]);
        setFetchedStates(true);
        setErrors(prev => ({ ...prev, states: err.message || 'Failed to load states from database' }));
      }
    } finally {
      if (seq === stateReqSeq.current) {
        setLoadingStates(false);
      }
    }
  }, []);

  useEffect(() => {
    if (autoFetch) {
      loadStates();
    }
  }, [autoFetch, loadStates]);

  // When State changes -> fetch Districts and PCs
  useEffect(() => {
    if (!autoFetch) return;
    if (!selectedStateId || selectedStateId === 'All') {
      setDistricts([]);
      setPcs([]);
      setFetchedDistricts(false);
      setFetchedPcs(false);
      return;
    }

    const seq = ++districtReqSeq.current;
    setLoadingDistricts(true);
    setLoadingPcs(true);
    setErrors(prev => ({ ...prev, districts: null, pcs: null }));

    Promise.allSettled([
      electoralHubService.getDistricts({ stateId: selectedStateId }),
      electoralHubService.getPCs({ stateId: selectedStateId })
    ])
      .then(([distResult, pcResult]) => {
        if (seq === districtReqSeq.current) {
          if (distResult.status === 'fulfilled' && distResult.value?.success && Array.isArray(distResult.value.data)) {
            setDistricts(distResult.value.data);
          } else {
            setDistricts([]);
            if (distResult.status === 'rejected') {
              setErrors(prev => ({ ...prev, districts: distResult.reason?.message || 'Database error fetching districts' }));
            }
          }
          setFetchedDistricts(true);

          if (pcResult.status === 'fulfilled' && pcResult.value?.success && Array.isArray(pcResult.value.data)) {
            setPcs(pcResult.value.data);
          } else {
            setPcs([]);
            if (pcResult.status === 'rejected') {
              setErrors(prev => ({ ...prev, pcs: pcResult.reason?.message || 'Database error fetching PCs' }));
            }
          }
          setFetchedPcs(true);
        }
      })
      .finally(() => {
        if (seq === districtReqSeq.current) {
          setLoadingDistricts(false);
          setLoadingPcs(false);
        }
      });
  }, [autoFetch, selectedStateId]);

  // When District or PC changes -> fetch ACs
  useEffect(() => {
    if (!autoFetch) return;
    if ((!selectedStateId || selectedStateId === 'All') && 
        (!selectedDistrictId || selectedDistrictId === 'All') && 
        (!selectedPcId || selectedPcId === 'All')) {
      setAcs([]);
      setFetchedAcs(false);
      return;
    }

    const seq = ++acReqSeq.current;
    setLoadingAcs(true);
    setErrors(prev => ({ ...prev, acs: null }));

    const params = {};
    if (selectedStateId && selectedStateId !== 'All') params.stateId = selectedStateId;
    if (selectedDistrictId && selectedDistrictId !== 'All') params.districtId = selectedDistrictId;
    if (selectedPcId && selectedPcId !== 'All') params.pcId = selectedPcId;

    electoralHubService.getACs(params)
      .then((res) => {
        if (seq === acReqSeq.current) {
          if (res?.success && Array.isArray(res.data)) {
            setAcs(res.data);
          } else {
            setAcs([]);
          }
          setFetchedAcs(true);
        }
      })
      .catch((err) => {
        if (seq === acReqSeq.current) {
          console.error('useGeographyHierarchy: Error fetching ACs:', err);
          setAcs([]);
          setFetchedAcs(true);
          setErrors(prev => ({ ...prev, acs: err.message || 'Database error fetching ACs' }));
        }
      })
      .finally(() => {
        if (seq === acReqSeq.current) {
          setLoadingAcs(false);
        }
      });
  }, [autoFetch, selectedStateId, selectedDistrictId, selectedPcId]);

  // When AC changes -> fetch Wards and Booths
  useEffect(() => {
    if (!autoFetch) return;
    if (!selectedAcId || selectedAcId === 'All') {
      setWards([]);
      setBooths([]);
      setFetchedWards(false);
      setFetchedBooths(false);
      return;
    }

    const seq = ++wardReqSeq.current;
    setLoadingWards(true);
    setLoadingBooths(true);
    setErrors(prev => ({ ...prev, wards: null, booths: null }));

    Promise.allSettled([
      electoralHubService.getWards({ acId: selectedAcId, districtId: selectedDistrictId || undefined }),
      electoralHubService.getBooths({ acId: selectedAcId, districtId: selectedDistrictId || undefined })
    ])
      .then(([wardResult, boothResult]) => {
        if (seq === wardReqSeq.current) {
          if (wardResult.status === 'fulfilled' && wardResult.value?.success && Array.isArray(wardResult.value.data)) {
            setWards(wardResult.value.data);
          } else {
            setWards([]);
            if (wardResult.status === 'rejected') {
              setErrors(prev => ({ ...prev, wards: wardResult.reason?.message || 'Database error fetching wards' }));
            }
          }
          setFetchedWards(true);

          if (boothResult.status === 'fulfilled' && boothResult.value?.success && Array.isArray(boothResult.value.data)) {
            setBooths(boothResult.value.data);
          } else {
            setBooths([]);
            if (boothResult.status === 'rejected') {
              setErrors(prev => ({ ...prev, booths: boothResult.reason?.message || 'Database error fetching booths' }));
            }
          }
          setFetchedBooths(true);
        }
      })
      .finally(() => {
        if (seq === wardReqSeq.current) {
          setLoadingWards(false);
          setLoadingBooths(false);
        }
      });
  }, [autoFetch, selectedAcId, selectedDistrictId]);

  // When Ward changes -> refine Booths for that Ward
  useEffect(() => {
    if (!autoFetch || !selectedAcId || selectedAcId === 'All') return;
    if (!selectedWardId || selectedWardId === 'All') {
      const seq = ++boothReqSeq.current;
      setLoadingBooths(true);
      electoralHubService.getBooths({ acId: selectedAcId })
        .then((res) => {
          if (seq === boothReqSeq.current) {
            setBooths(res?.success && Array.isArray(res.data) ? res.data : []);
            setFetchedBooths(true);
          }
        })
        .catch(() => {
          if (seq === boothReqSeq.current) {
            setBooths([]);
            setFetchedBooths(true);
          }
        })
        .finally(() => {
          if (seq === boothReqSeq.current) setLoadingBooths(false);
        });
      return;
    }

    const seq = ++boothReqSeq.current;
    setLoadingBooths(true);

    electoralHubService.getBooths({
      acId: selectedAcId,
      wardId: selectedWardId
    })
      .then((res) => {
        if (seq === boothReqSeq.current) {
          setBooths(res?.success && Array.isArray(res.data) ? res.data : []);
          setFetchedBooths(true);
        }
      })
      .catch((err) => {
        if (seq === boothReqSeq.current) {
          console.error('useGeographyHierarchy: Error fetching ward booths:', err);
          setBooths([]);
          setFetchedBooths(true);
          setErrors(prev => ({ ...prev, booths: err.message || 'Database error fetching booths for ward' }));
        }
      })
      .finally(() => {
        if (seq === boothReqSeq.current) {
          setLoadingBooths(false);
        }
      });
  }, [autoFetch, selectedAcId, selectedWardId]);

  // ---------------------------------------------------------------------------
  // 9. Active Selected Entity Resolution
  // ---------------------------------------------------------------------------
  const currentState = useMemo(() => {
    return states.find(s => String(s.id) === String(selectedStateId) || s.name === selectedStateId) || null;
  }, [states, selectedStateId]);

  const currentDistrict = useMemo(() => {
    return districts.find(d => String(d.id) === String(selectedDistrictId) || d.name === selectedDistrictId) || null;
  }, [districts, selectedDistrictId]);

  const currentPc = useMemo(() => {
    return pcs.find(p => String(p.id) === String(selectedPcId) || p.name === selectedPcId) || null;
  }, [pcs, selectedPcId]);

  const currentAc = useMemo(() => {
    return acs.find(a => String(a.id) === String(selectedAcId) || a.name === selectedAcId) || null;
  }, [acs, selectedAcId]);

  const currentWard = useMemo(() => {
    return wards.find(w => String(w.id) === String(selectedWardId) || w.name === selectedWardId) || null;
  }, [wards, selectedWardId]);

  const currentBooth = useMemo(() => {
    return booths.find(b => String(b.id) === String(selectedBoothId) || String(b.booth_number) === String(selectedBoothId)) || null;
  }, [booths, selectedBoothId]);

  // ---------------------------------------------------------------------------
  // 10. Explicit Empty States (When parent is active & query complete, but 0 DB rows exist)
  // ---------------------------------------------------------------------------
  const emptyStates = useMemo(() => ({
    states: fetchedStates && !loadingStates && states.length === 0,
    districts: Boolean(selectedStateId) && fetchedDistricts && !loadingDistricts && districts.length === 0,
    pcs: Boolean(selectedStateId) && fetchedPcs && !loadingPcs && pcs.length === 0,
    acs: Boolean(selectedStateId || selectedDistrictId || selectedPcId) && fetchedAcs && !loadingAcs && acs.length === 0,
    wards: Boolean(selectedAcId) && fetchedWards && !loadingWards && wards.length === 0,
    booths: Boolean(selectedAcId) && fetchedBooths && !loadingBooths && booths.length === 0
  }), [
    fetchedStates, loadingStates, states.length,
    selectedStateId, fetchedDistricts, loadingDistricts, districts.length,
    fetchedPcs, loadingPcs, pcs.length,
    selectedDistrictId, selectedPcId, fetchedAcs, loadingAcs, acs.length,
    selectedAcId, fetchedWards, loadingWards, wards.length,
    fetchedBooths, loadingBooths, booths.length
  ]);

  // ---------------------------------------------------------------------------
  // 11. Breadcrumb Trail & Query Parameters
  // ---------------------------------------------------------------------------
  const breadcrumbTrail = useMemo(() => {
    const trail = [{ level: 'india', label: 'All India', active: !selectedStateId || selectedStateId === 'All' }];
    if (currentState) {
      trail.push({ 
        level: 'state', 
        label: currentState.name, 
        id: currentState.id, 
        active: (!selectedDistrictId || selectedDistrictId === 'All') && (!selectedPcId || selectedPcId === 'All') 
      });
    }
    if (currentDistrict) {
      trail.push({ 
        level: 'district', 
        label: `${currentDistrict.name} Dist`, 
        id: currentDistrict.id, 
        active: (!selectedPcId || selectedPcId === 'All') && (!selectedAcId || selectedAcId === 'All') 
      });
    }
    if (currentPc) {
      trail.push({ 
        level: 'pc', 
        label: `PC #${currentPc.pc_number || currentPc.pcNumber || ''} ${currentPc.name}`, 
        id: currentPc.id, 
        active: !selectedAcId || selectedAcId === 'All' 
      });
    }
    if (currentAc) {
      trail.push({ 
        level: 'ac', 
        label: `AC #${currentAc.ac_number || currentAc.acNumber || ''} ${currentAc.name}`, 
        id: currentAc.id, 
        active: (!selectedWardId || selectedWardId === 'All') && (!selectedBoothId || selectedBoothId === 'All') 
      });
    }
    if (currentWard) {
      trail.push({ 
        level: 'ward', 
        label: `Ward #${currentWard.ward_number || currentWard.wardNumber || ''} ${currentWard.name}`, 
        id: currentWard.id, 
        active: !selectedBoothId || selectedBoothId === 'All' 
      });
    }
    if (currentBooth) {
      trail.push({ 
        level: 'booth', 
        label: `Booth #${currentBooth.booth_number || currentBooth.boothNumber || ''}`, 
        id: currentBooth.id, 
        active: true 
      });
    }
    return trail;
  }, [currentState, currentDistrict, currentPc, currentAc, currentWard, currentBooth, selectedStateId, selectedDistrictId, selectedPcId, selectedAcId, selectedWardId, selectedBoothId]);

  const queryParams = useMemo(() => ({
    stateId: selectedStateId && selectedStateId !== 'All' ? selectedStateId : undefined,
    state: currentState?.name || (selectedStateId && selectedStateId !== 'All' ? selectedStateId : undefined),
    districtId: selectedDistrictId && selectedDistrictId !== 'All' ? selectedDistrictId : undefined,
    district: currentDistrict?.name || (selectedDistrictId && selectedDistrictId !== 'All' ? selectedDistrictId : undefined),
    pcId: selectedPcId && selectedPcId !== 'All' ? selectedPcId : undefined,
    pc: currentPc?.name || (selectedPcId && selectedPcId !== 'All' ? selectedPcId : undefined),
    acId: selectedAcId && selectedAcId !== 'All' ? selectedAcId : undefined,
    ac: currentAc?.name || (selectedAcId && selectedAcId !== 'All' ? selectedAcId : undefined),
    wardId: selectedWardId && selectedWardId !== 'All' ? selectedWardId : undefined,
    ward: currentWard?.name || (selectedWardId && selectedWardId !== 'All' ? selectedWardId : undefined),
    boothId: selectedBoothId && selectedBoothId !== 'All' ? selectedBoothId : undefined,
    boothNumber: currentBooth?.booth_number || currentBooth?.boothNumber || (selectedBoothId && selectedBoothId !== 'All' ? selectedBoothId : undefined)
  }), [selectedStateId, selectedDistrictId, selectedPcId, selectedAcId, selectedWardId, selectedBoothId, currentState, currentDistrict, currentPc, currentAc, currentWard, currentBooth]);

  // Selection change listener callback
  useEffect(() => {
    if (typeof onSelectionChange === 'function') {
      onSelectionChange({
        selectedStateId,
        selectedDistrictId,
        selectedPcId,
        selectedAcId,
        selectedWardId,
        selectedBoothId,
        currentState,
        currentDistrict,
        currentPc,
        currentAc,
        currentWard,
        currentBooth,
        queryParams,
        breadcrumbTrail
      });
    }
  }, [
    selectedStateId, selectedDistrictId, selectedPcId, selectedAcId, 
    selectedWardId, selectedBoothId, currentState, currentDistrict, 
    currentPc, currentAc, currentWard, currentBooth, queryParams, 
    breadcrumbTrail, onSelectionChange
  ]);

  return {
    // Current Selection IDs / Values
    selectedStateId,
    selectedDistrictId,
    selectedPcId,
    selectedAcId,
    selectedWardId,
    selectedBoothId,

    // Aliases
    selectedState: selectedStateId,
    selectedDistrict: selectedDistrictId,
    selectedPc: selectedPcId,
    selectedAc: selectedAcId,
    selectedWard: selectedWardId,
    selectedBooth: selectedBoothId,
    state: selectedStateId,
    district: selectedDistrictId,
    pc: selectedPcId,
    ac: selectedAcId,
    ward: selectedWardId,
    booth: selectedBoothId,

    // Setters (with automatic child clearing)
    setState: setSelectedState,
    setDistrict: setSelectedDistrict,
    setPc: setSelectedPc,
    setAc: setSelectedAc,
    setWard: setSelectedWard,
    setBooth: setSelectedBooth,

    setSelectedState,
    setSelectedDistrict,
    setSelectedPc,
    setSelectedAc,
    setSelectedWard,
    setSelectedBooth,

    setSelectedStateId: setSelectedState,
    setSelectedDistrictId: setSelectedDistrict,
    setSelectedPcId: setSelectedPc,
    setSelectedAcId: setSelectedAc,
    setSelectedWardId: setSelectedWard,
    setSelectedBoothId: setSelectedBooth,

    // Active Options for Dropdowns (Direct PostgreSQL Rows)
    states,
    districts,
    pcs,
    acs,
    wards,
    booths,

    // Loading State
    loadingStates,
    loadingDistricts,
    loadingPcs,
    loadingAcs,
    loadingWards,
    loadingBooths,
    isLoading: loadingStates || loadingDistricts || loadingPcs || loadingAcs || loadingWards || loadingBooths,

    // Fetched indicators
    fetchedStates,
    fetchedDistricts,
    fetchedPcs,
    fetchedAcs,
    fetchedWards,
    fetchedBooths,

    // Empty state flags
    emptyStates,
    isStatesEmpty: emptyStates.states,
    isDistrictsEmpty: emptyStates.districts,
    isPcsEmpty: emptyStates.pcs,
    isAcsEmpty: emptyStates.acs,
    isWardsEmpty: emptyStates.wards,
    isBoothsEmpty: emptyStates.booths,

    // Errors
    errors,

    // Matched Full Objects
    currentState,
    currentDistrict,
    currentPc,
    currentAc,
    currentWard,
    currentBooth,

    // Utilities
    resetHierarchy: clearAll,
    resetTo,
    clearAll,
    reloadStates: loadStates,
    breadcrumbTrail,
    queryParams,

    // Direct Options Overriders
    setStates,
    setDistricts,
    setPcs,
    setAcs,
    setWards,
    setBooths
  };
}

export default useGeographyHierarchy;
