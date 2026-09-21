import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Building2, 
  MapPin, 
  Landmark, 
  Layers, 
  Map, 
  CheckCircle2, 
  Search, 
  ChevronDown, 
  X, 
  Loader2, 
  AlertCircle,
  Vote,
  Sparkles
} from 'lucide-react';
import { electoralHubService } from '../../services/electoralHubService.js';

/**
 * Universal Electoral Data Hub — 6-Tier Live Cascading Geography Selector
 * Hierarchy:
 * 1. State / UT
 * 2. District
 * 3. PC (Parliamentary Constituency)
 * 4. AC (Assembly Constituency)
 * 5. Ward
 * 6. Booth
 */
export default function ElectoralGeographySelector({
  value = {},
  onChange,
  electionType = '',
  onElectionTypeChange,
  disabled = false,
  compact = false,
  showElectionTypeSelector = true
}) {
  // Live Election Types from Universal Electoral Geography Hub
  const [electionTypes, setElectionTypes] = useState([]);
  const [loadingElectionTypes, setLoadingElectionTypes] = useState(false);
  const [electionTypeDropdownOpen, setElectionTypeDropdownOpen] = useState(false);
  const electionTypeDropdownRef = useRef(null);

  // 6 Tier Data lists
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [pcs, setPcs] = useState([]);
  const [acs, setAcs] = useState([]);
  const [wards, setWards] = useState([]);
  const [booths, setBooths] = useState([]);

  // Loading states
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingPcs, setLoadingPcs] = useState(false);
  const [loadingAcs, setLoadingAcs] = useState(false);
  const [loadingWards, setLoadingWards] = useState(false);
  const [loadingBooths, setLoadingBooths] = useState(false);

  // Error states
  const [fetchError, setFetchError] = useState(null);

  // Dropdown Open & Search State
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [dropdownDirections, setDropdownDirections] = useState({
    state: 'down',
    district: 'down',
    pc: 'down',
    ac: 'down',
    ward: 'down',
    booth: 'down'
  });
  const [electionTypeDirection, setElectionTypeDirection] = useState('down');
  const [searchQueries, setSearchQueries] = useState({
    state: '',
    district: '',
    pc: '',
    ac: '',
    ward: '',
    booth: ''
  });

  const dropdownRefs = {
    state: useRef(null),
    district: useRef(null),
    pc: useRef(null),
    ac: useRef(null),
    ward: useRef(null),
    booth: useRef(null)
  };

  const handleToggleDropdown = (tierKey) => {
    if (activeDropdown === tierKey) {
      setActiveDropdown(null);
    } else {
      const ref = dropdownRefs[tierKey]?.current;
      if (ref) {
        const rect = ref.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        const shouldDropUp = spaceBelow < 250 && spaceAbove > spaceBelow;
        setDropdownDirections(prev => ({
          ...prev,
          [tierKey]: shouldDropUp ? 'up' : 'down'
        }));
      }
      setActiveDropdown(tierKey);
    }
  };

  const handleToggleElectionTypeDropdown = () => {
    if (electionTypeDropdownOpen) {
      setElectionTypeDropdownOpen(false);
    } else {
      if (electionTypeDropdownRef.current) {
        const rect = electionTypeDropdownRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        const shouldDropUp = spaceBelow < 250 && spaceAbove > spaceBelow;
        setElectionTypeDirection(shouldDropUp ? 'up' : 'down');
      }
      setElectionTypeDropdownOpen(true);
    }
  };

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (activeDropdown && dropdownRefs[activeDropdown]?.current && !dropdownRefs[activeDropdown].current.contains(e.target)) {
        setActiveDropdown(null);
      }
      if (electionTypeDropdownOpen && electionTypeDropdownRef.current && !electionTypeDropdownRef.current.contains(e.target)) {
        setElectionTypeDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [activeDropdown, electionTypeDropdownOpen]);

  // Load Live Election Types from Universal Electoral Geography Hub
  useEffect(() => {
    let isMounted = true;
    async function loadElectionTypes() {
      setLoadingElectionTypes(true);
      try {
        const res = await electoralHubService.getElectionTypes();
        if (isMounted && res.success && Array.isArray(res.data) && res.data.length > 0) {
          setElectionTypes(res.data);
          if (!electionType && onElectionTypeChange) {
            const first = res.data[0];
            onElectionTypeChange(first.name || first.label || first.id);
          }
        }
      } catch (err) {
        console.warn('Electoral Hub election types load error:', err.message);
      } finally {
        if (isMounted) setLoadingElectionTypes(false);
      }
    }
    loadElectionTypes();
    return () => { isMounted = false; };
  }, []);

  // Initial Load: Tier 1 (States / UTs) from authoritative Universal Electoral Hub
  useEffect(() => {
    let isMounted = true;
    async function loadStates() {
      setLoadingStates(true);
      setFetchError(null);
      try {
        const res = await electoralHubService.getStates();
        if (isMounted) {
          if (res.success && Array.isArray(res.data)) {
            setStates(res.data);
          } else {
            setStates([]);
          }
        }
      } catch (err) {
        if (isMounted) {
          console.warn('Electoral Hub states fetch error:', err.message);
          setFetchError('Failed to load States from Universal Electoral Hub.');
        }
      } finally {
        if (isMounted) setLoadingStates(false);
      }
    }
    loadStates();
    return () => { isMounted = false; };
  }, []);

  // Cascading Load: Tier 2 (Districts) when State changes
  useEffect(() => {
    let isMounted = true;
    if (!value.stateId) {
      setDistricts([]);
      setPcs([]);
      setAcs([]);
      setWards([]);
      setBooths([]);
      return;
    }

    async function loadDistricts() {
      setLoadingDistricts(true);
      try {
        const res = await electoralHubService.getDistricts(value.stateId);
        if (isMounted) {
          setDistricts(res.success && Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.warn('Districts load error:', err.message);
      } finally {
        if (isMounted) setLoadingDistricts(false);
      }
    }
    loadDistricts();
    return () => { isMounted = false; };
  }, [value.stateId]);

  // Cascading Load: Tier 3 (PCs) when District or State changes
  useEffect(() => {
    let isMounted = true;
    if (!value.districtId && !value.stateId) {
      setPcs([]);
      setAcs([]);
      setWards([]);
      setBooths([]);
      return;
    }

    async function loadPcs() {
      setLoadingPcs(true);
      try {
        const res = await electoralHubService.getPCs({
          stateId: value.stateId,
          districtId: value.districtId
        });
        if (isMounted) {
          setPcs(res.success && Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.warn('PCs load error:', err.message);
      } finally {
        if (isMounted) setLoadingPcs(false);
      }
    }
    loadPcs();
    return () => { isMounted = false; };
  }, [value.districtId, value.stateId]);

  // Cascading Load: Tier 4 (ACs) when PC or District changes
  useEffect(() => {
    let isMounted = true;
    if (!value.pcId && !value.districtId) {
      setAcs([]);
      setWards([]);
      setBooths([]);
      return;
    }

    async function loadAcs() {
      setLoadingAcs(true);
      try {
        const res = await electoralHubService.getACs({
          stateId: value.stateId,
          districtId: value.districtId,
          pcId: value.pcId
        });
        if (isMounted) {
          setAcs(res.success && Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.warn('ACs load error:', err.message);
      } finally {
        if (isMounted) setLoadingAcs(false);
      }
    }
    loadAcs();
    return () => { isMounted = false; };
  }, [value.pcId, value.districtId, value.stateId]);

  // Cascading Load: Tier 5 (Wards) when AC changes
  useEffect(() => {
    let isMounted = true;
    if (!value.acId && !value.districtId) {
      setWards([]);
      setBooths([]);
      return;
    }

    async function loadWards() {
      setLoadingWards(true);
      try {
        const res = await electoralHubService.getWards({
          acId: value.acId,
          districtId: value.districtId
        });
        if (isMounted) {
          setWards(res.success && Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.warn('Wards load error:', err.message);
      } finally {
        if (isMounted) setLoadingWards(false);
      }
    }
    loadWards();
    return () => { isMounted = false; };
  }, [value.acId, value.districtId]);

  // Cascading Load: Tier 6 (Booths) when Ward or AC changes
  useEffect(() => {
    let isMounted = true;
    if (!value.wardId && !value.acId) {
      setBooths([]);
      return;
    }

    async function loadBooths() {
      setLoadingBooths(true);
      try {
        const res = await electoralHubService.getBooths({
          acId: value.acId,
          wardId: value.wardId,
          districtId: value.districtId
        });
        if (isMounted) {
          setBooths(res.success && Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.warn('Booths load error:', err.message);
      } finally {
        if (isMounted) setLoadingBooths(false);
      }
    }
    loadBooths();
    return () => { isMounted = false; };
  }, [value.wardId, value.acId, value.districtId]);

  // Filtering for each tier
  const filteredStates = useMemo(() => {
    const q = (searchQueries.state || '').trim().toLowerCase();
    if (!q) return states;
    return states.filter(s => 
      (s.name || '').toLowerCase().includes(q) || 
      (s.state_code || s.stateCode || '').toLowerCase().includes(q)
    );
  }, [states, searchQueries.state]);

  const filteredDistricts = useMemo(() => {
    const q = (searchQueries.district || '').trim().toLowerCase();
    if (!q) return districts;
    return districts.filter(d => 
      (d.name || '').toLowerCase().includes(q) || 
      (d.district_code || d.districtCode || '').toLowerCase().includes(q)
    );
  }, [districts, searchQueries.district]);

  const filteredPcs = useMemo(() => {
    const q = (searchQueries.pc || '').trim().toLowerCase();
    if (!q) return pcs;
    return pcs.filter(p => 
      (p.name || '').toLowerCase().includes(q) || 
      (p.pc_code || p.pcCode || '').toLowerCase().includes(q)
    );
  }, [pcs, searchQueries.pc]);

  const filteredAcs = useMemo(() => {
    const q = (searchQueries.ac || '').trim().toLowerCase();
    if (!q) return acs;
    return acs.filter(a => 
      (a.name || '').toLowerCase().includes(q) || 
      (a.ac_code || a.acCode || '').toLowerCase().includes(q)
    );
  }, [acs, searchQueries.ac]);

  const filteredWards = useMemo(() => {
    const q = (searchQueries.ward || '').trim().toLowerCase();
    if (!q) return wards;
    return wards.filter(w => 
      (w.name || '').toLowerCase().includes(q) || 
      (w.ward_code || w.wardCode || '').toLowerCase().includes(q)
    );
  }, [wards, searchQueries.ward]);

  const filteredBooths = useMemo(() => {
    const q = (searchQueries.booth || '').trim().toLowerCase();
    if (!q) return booths;
    return booths.filter(b => 
      (b.name || '').toLowerCase().includes(q) || 
      (b.booth_code || b.boothCode || '').toLowerCase().includes(q) ||
      (b.building_name || b.buildingName || '').toLowerCase().includes(q)
    );
  }, [booths, searchQueries.booth]);

  // Compute primary constituency name according to election type
  const computePrimaryConstituency = (patch) => {
    const state = patch.stateName || value.stateName || '';
    const pc = patch.pcName || value.pcName || '';
    const ac = patch.acName || value.acName || '';
    const ward = patch.wardName || value.wardName || '';
    const booth = patch.boothName || value.boothName || '';
    const type = (electionType || '').toLowerCase();

    if (type.includes('lok sabha') || type.includes('pc') || type.includes('parliament')) {
      return pc || ac || state;
    } else if (type.includes('vidhan sabha') || type.includes('ac') || type.includes('assembly')) {
      return ac || pc || state;
    } else if (type.includes('municipal') || type.includes('nigam')) {
      return ward ? `${ward} (Municipal)` : (ac || pc);
    } else if (type.includes('panchayat') || type.includes('gram') || type.includes('block')) {
      return ward ? `${ward} (Panchayat)` : (ac || pc);
    }
    return ac || pc || ward || state;
  };

  // Handlers for tier selections with cascading resets
  const handleSelectState = (state) => {
    const patch = {
      stateId: state.id,
      stateName: state.name,
      stateCode: state.state_code || state.stateCode || '',
      // Reset all child levels
      districtId: '',
      districtName: '',
      districtCode: '',
      pcId: '',
      pcName: '',
      pcCode: '',
      acId: '',
      acName: '',
      acCode: '',
      wardId: '',
      wardName: '',
      wardCode: '',
      boothId: '',
      boothName: '',
      boothCode: ''
    };
    patch.constituency = computePrimaryConstituency(patch);
    onChange({ ...value, ...patch });
    setActiveDropdown(null);
    setSearchQueries(prev => ({ ...prev, state: '' }));
  };

  const handleSelectDistrict = (dist) => {
    const patch = {
      districtId: dist.id,
      districtName: dist.name,
      districtCode: dist.district_code || dist.districtCode || '',
      // Reset all child levels
      pcId: '',
      pcName: '',
      pcCode: '',
      acId: '',
      acName: '',
      acCode: '',
      wardId: '',
      wardName: '',
      wardCode: '',
      boothId: '',
      boothName: '',
      boothCode: ''
    };
    patch.constituency = computePrimaryConstituency(patch);
    onChange({ ...value, ...patch });
    setActiveDropdown(null);
    setSearchQueries(prev => ({ ...prev, district: '' }));
  };

  const handleSelectPc = (pc) => {
    const patch = {
      pcId: pc.id,
      pcName: pc.name,
      pcCode: pc.pc_code || pc.pcCode || '',
      pcNumber: pc.pc_number || pc.pcNumber || '',
      // Reset child levels
      acId: '',
      acName: '',
      acCode: '',
      wardId: '',
      wardName: '',
      wardCode: '',
      boothId: '',
      boothName: '',
      boothCode: ''
    };
    patch.constituency = computePrimaryConstituency(patch);
    onChange({ ...value, ...patch });
    setActiveDropdown(null);
    setSearchQueries(prev => ({ ...prev, pc: '' }));
  };

  const handleSelectAc = (ac) => {
    const patch = {
      acId: ac.id,
      acName: ac.name,
      acCode: ac.ac_code || ac.acCode || '',
      acNumber: ac.ac_number || ac.acNumber || '',
      // Reset child levels
      wardId: '',
      wardName: '',
      wardCode: '',
      boothId: '',
      boothName: '',
      boothCode: ''
    };
    // Auto populate PC if not already selected and available from AC
    if (!value.pcId && ac.pc_id) {
      patch.pcId = ac.pc_id;
      patch.pcName = ac.pc_name || value.pcName;
      patch.pcCode = ac.pc_code || value.pcCode;
    }
    patch.constituency = computePrimaryConstituency(patch);
    onChange({ ...value, ...patch });
    setActiveDropdown(null);
    setSearchQueries(prev => ({ ...prev, ac: '' }));
  };

  const handleSelectWard = (ward) => {
    const patch = {
      wardId: ward.id,
      wardName: ward.name,
      wardCode: ward.ward_code || ward.wardCode || '',
      wardNumber: ward.ward_number || ward.wardNumber || '',
      // Reset child level
      boothId: '',
      boothName: '',
      boothCode: ''
    };
    patch.constituency = computePrimaryConstituency(patch);
    onChange({ ...value, ...patch });
    setActiveDropdown(null);
    setSearchQueries(prev => ({ ...prev, ward: '' }));
  };

  const handleSelectBooth = (booth) => {
    const patch = {
      boothId: booth.id,
      boothName: booth.name,
      boothCode: booth.booth_code || booth.boothCode || '',
      boothNumber: booth.booth_number || booth.boothNumber || ''
    };
    patch.constituency = computePrimaryConstituency(patch);
    onChange({ ...value, ...patch });
    setActiveDropdown(null);
    setSearchQueries(prev => ({ ...prev, booth: '' }));
  };

  // Clear specific tier
  const handleClearTier = (tier) => {
    const reset = {};
    if (tier === 'state') {
      reset.stateId = ''; reset.stateName = ''; reset.stateCode = '';
      reset.districtId = ''; reset.districtName = ''; reset.districtCode = '';
      reset.pcId = ''; reset.pcName = ''; reset.pcCode = '';
      reset.acId = ''; reset.acName = ''; reset.acCode = '';
      reset.wardId = ''; reset.wardName = ''; reset.wardCode = '';
      reset.boothId = ''; reset.boothName = ''; reset.boothCode = '';
    } else if (tier === 'district') {
      reset.districtId = ''; reset.districtName = ''; reset.districtCode = '';
      reset.pcId = ''; reset.pcName = ''; reset.pcCode = '';
      reset.acId = ''; reset.acName = ''; reset.acCode = '';
      reset.wardId = ''; reset.wardName = ''; reset.wardCode = '';
      reset.boothId = ''; reset.boothName = ''; reset.boothCode = '';
    } else if (tier === 'pc') {
      reset.pcId = ''; reset.pcName = ''; reset.pcCode = '';
      reset.acId = ''; reset.acName = ''; reset.acCode = '';
      reset.wardId = ''; reset.wardName = ''; reset.wardCode = '';
      reset.boothId = ''; reset.boothName = ''; reset.boothCode = '';
    } else if (tier === 'ac') {
      reset.acId = ''; reset.acName = ''; reset.acCode = '';
      reset.wardId = ''; reset.wardName = ''; reset.wardCode = '';
      reset.boothId = ''; reset.boothName = ''; reset.boothCode = '';
    } else if (tier === 'ward') {
      reset.wardId = ''; reset.wardName = ''; reset.wardCode = '';
      reset.boothId = ''; reset.boothName = ''; reset.boothCode = '';
    } else if (tier === 'booth') {
      reset.boothId = ''; reset.boothName = ''; reset.boothCode = '';
    }
    reset.constituency = computePrimaryConstituency(reset);
    onChange({ ...value, ...reset });
  };

  // Render a searchable dropdown picker
  const renderDropdown = ({
    tierKey,
    label,
    icon: Icon,
    selectedName,
    selectedCode,
    options,
    isLoading,
    isDisabled,
    placeholder,
    onSelect,
    isPrimary = false,
    primaryBadge = '',
    badgeColor = 'bg-blue-50 text-blue-700 border-blue-200'
  }) => {
    const isOpen = activeDropdown === tierKey;
    const query = searchQueries[tierKey] || '';

    return (
      <div 
        ref={dropdownRefs[tierKey]} 
        className={`relative ${isPrimary ? 'rounded-xl p-1 bg-blue-50/40 border border-blue-200 shadow-xs' : ''}`}
        id={`electoral-tier-container-${tierKey}`}
      >
        <div className="flex items-center justify-between mb-1">
          <label className="text-[11px] font-bold text-slate-700 flex items-center space-x-1">
            <Icon className={`w-3.5 h-3.5 ${isPrimary ? 'text-blue-700' : 'text-blue-600'}`} />
            <span>{label}</span>
          </label>
          {selectedName && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleClearTier(tierKey);
              }}
              className="text-[10px] text-slate-400 hover:text-rose-600 transition-colors flex items-center space-x-0.5"
              title={`Clear ${label}`}
            >
              <X className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Trigger Button */}
        <button
          type="button"
          id={`electoral-dropdown-btn-${tierKey}`}
          disabled={isDisabled || disabled}
          onClick={() => handleToggleDropdown(tierKey)}
          className={`w-full px-2.5 py-1.5 text-left rounded-lg border text-xs font-medium flex items-center justify-between transition-all ${
            isDisabled || disabled
              ? 'bg-slate-100/70 border-slate-200 text-slate-400 cursor-not-allowed'
              : isOpen
              ? 'bg-white border-blue-500 ring-2 ring-blue-500/20 shadow-xs text-slate-900'
              : selectedName
              ? isPrimary
                ? 'bg-white border-blue-400 text-slate-900 shadow-xs ring-1 ring-blue-400/30'
                : 'bg-white border-slate-300 text-slate-900 shadow-xs hover:border-slate-400'
              : isPrimary
              ? 'bg-white border-blue-300 text-slate-600 hover:border-blue-400 ring-1 ring-blue-200'
              : 'bg-slate-50/80 border-slate-200 text-slate-500 hover:bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center space-x-2 truncate pr-2">
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin shrink-0" />
            ) : selectedName ? (
              <span className="font-bold text-slate-900 truncate">
                {selectedName}
                {selectedCode && (
                  <span className="ml-1.5 text-[10px] font-semibold text-slate-400">
                    ({selectedCode})
                  </span>
                )}
              </span>
            ) : (
              <span className="text-slate-400 truncate">{placeholder}</span>
            )}
          </div>
          <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-blue-600' : ''}`} />
        </button>

        {/* Dropdown Menu Panel */}
        {isOpen && !isDisabled && !disabled && (
          <div className={`absolute z-50 left-0 w-full bg-white rounded-xl shadow-xl border border-slate-200 py-2 animate-in fade-in zoom-in-95 duration-150 ${
            dropdownDirections[tierKey] === 'up'
              ? 'bottom-full mb-1.5'
              : 'top-full mt-1.5'
          }`}>
            {/* Search Input */}
            <div className="px-2.5 pb-2 border-b border-slate-100">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  id={`electoral-search-input-${tierKey}`}
                  value={query}
                  onChange={(e) => setSearchQueries(prev => ({ ...prev, [tierKey]: e.target.value }))}
                  placeholder={`Search ${options.length} ${label} records...`}
                  className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setSearchQueries(prev => ({ ...prev, [tierKey]: '' }))}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* List */}
            <div className="max-h-56 overflow-y-auto px-1 py-1 space-y-0.5">
              {isLoading ? (
                <div className="py-6 text-center text-xs text-slate-400 flex flex-col items-center justify-center space-y-1.5">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span>Loading authoritative records...</span>
                </div>
              ) : options.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400 px-3">
                  {query ? (
                    <span>No records matching "{query}".</span>
                  ) : (
                    <span>No {label} records mapped in this selection yet.</span>
                  )}
                </div>
              ) : (
                options.map((item) => {
                  const isSelected = String(item.id) === String(
                    tierKey === 'state' ? value.stateId :
                    tierKey === 'district' ? value.districtId :
                    tierKey === 'pc' ? value.pcId :
                    tierKey === 'ac' ? value.acId :
                    tierKey === 'ward' ? value.wardId :
                    value.boothId
                  );
                  const code = item.code || item.state_code || item.stateCode || item.district_code || item.districtCode || item.pc_code || item.pcCode || item.ac_code || item.acCode || item.ward_code || item.wardCode || item.booth_code || item.boothCode;
                  const number = item.number || item.pc_number || item.ac_number || item.ward_number || item.booth_number;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      id={`electoral-opt-${tierKey}-${item.id}`}
                      onClick={() => onSelect(item)}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between transition-colors ${
                        isSelected
                          ? 'bg-blue-600 text-white font-bold'
                          : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <div className="truncate pr-2">
                        <span className="truncate">
                          {number ? `#${number} - ` : ''}{item.name}
                        </span>
                        {item.building_name && (
                          <p className={`text-[10px] truncate ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                            {item.building_name}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center space-x-1.5 shrink-0">
                        {code && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                            isSelected ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {code}
                          </span>
                        )}
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer Summary */}
            <div className="px-3 pt-1.5 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between">
              <span>Universal Electoral Hub</span>
              <span>{options.length} records</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3.5" id="universal-electoral-cascading-hub-selector">
      {/* Header & Hierarchy Guide */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 text-white p-3.5 rounded-xl border border-slate-800 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-6.5 h-6.5 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Vote className="w-3.5 h-3.5 text-white" />
            </div>
            <div>
              <span className="text-xs font-extrabold tracking-tight">
                Universal Electoral Hub Geography
              </span>
            </div>
          </div>
        </div>

        {/* Election Type Selector - Live Dropdown from Universal Electoral Hub */}
        {showElectionTypeSelector && (
          <div className="pt-2 border-t border-slate-800 space-y-1.5" ref={electionTypeDropdownRef}>
            <div className="flex items-center justify-between">
              <label className="text-[10px] text-slate-300 font-bold uppercase tracking-wider flex items-center space-x-1">
                <Vote className="w-3 h-3 text-blue-400" />
                <span>Election Type *</span>
              </label>
              <span className="text-[9.5px] text-emerald-400 font-bold flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
                <span>Electoral Hub Live</span>
              </span>
            </div>

            {/* Dropdown Button */}
            <div className="relative">
              <button
                type="button"
                id="candidate-election-type-dropdown-btn"
                disabled={loadingElectionTypes}
                onClick={handleToggleElectionTypeDropdown}
                className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                  electionTypeDropdownOpen
                    ? 'bg-slate-800 border-blue-500 text-white ring-2 ring-blue-500/30'
                    : 'bg-slate-800/90 border-slate-700 text-white hover:border-slate-600 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center space-x-2 truncate">
                  {loadingElectionTypes ? (
                    <Loader2 className="w-3.5 h-3.5 text-blue-400 animate-spin shrink-0" />
                  ) : (
                    <Building2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  )}
                  <span className="font-extrabold text-slate-100 truncate">
                    {(() => {
                      const matched = electionTypes.find(et => 
                        electionType === et.name || 
                        electionType === et.label || 
                        electionType === et.id ||
                        electionType === et.fullName ||
                        (electionType && et.name && electionType.toLowerCase().startsWith(et.name.toLowerCase()))
                      );
                      return matched ? matched.name : (electionType || 'Select Election Type...');
                    })()}
                  </span>
                  {(() => {
                    const matched = electionTypes.find(et => 
                      electionType === et.name || 
                      electionType === et.label || 
                      electionType === et.id ||
                      electionType === et.fullName ||
                      (electionType && et.name && electionType.toLowerCase().startsWith(et.name.toLowerCase()))
                    );
                    return matched && matched.tier ? (
                      <span className="px-1.5 py-0.2 bg-blue-500/20 text-blue-300 rounded text-[9px] font-bold border border-blue-400/30">
                        {matched.tier}
                      </span>
                    ) : null;
                  })()}
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${electionTypeDropdownOpen ? 'rotate-180 text-blue-400' : ''}`} />
              </button>

              {/* Dropdown Options List */}
              {electionTypeDropdownOpen && (
                <div className={`absolute z-50 left-0 w-full bg-slate-900 rounded-xl shadow-2xl border border-slate-700 py-1 animate-in fade-in zoom-in-95 duration-150 divide-y divide-slate-800 max-h-56 overflow-y-auto ${
                  electionTypeDirection === 'up'
                    ? 'bottom-full mb-1.5'
                    : 'top-full mt-1.5'
                }`}>
                  {electionTypes.length === 0 ? (
                    <div className="px-3 py-2 text-center text-[11px] text-slate-400">
                      {loadingElectionTypes ? 'Loading from Universal Electoral Hub...' : 'No election types available'}
                    </div>
                  ) : (
                    electionTypes.map((et) => {
                      const isSelected = 
                        electionType === et.name || 
                        electionType === et.label || 
                        electionType === et.id ||
                        electionType === et.fullName ||
                        (electionType && et.name && electionType.toLowerCase().startsWith(et.name.toLowerCase()));

                      return (
                        <button
                          key={et.id || et.code || et.name}
                          type="button"
                          id={`election-type-option-${(et.id || et.name).toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                          onClick={() => {
                            if (onElectionTypeChange) onElectionTypeChange(et.name);
                            setElectionTypeDropdownOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-left transition-colors flex items-center justify-between text-xs ${
                            isSelected 
                              ? 'bg-blue-600/30 text-white font-bold' 
                              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          <div className="space-y-0.5 min-w-0 pr-2">
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-slate-100">{et.name}</span>
                              {et.scope && (
                                <span className="text-[9px] px-1.5 py-0.2 bg-slate-800 text-slate-400 rounded font-mono">
                                  {et.scope}
                                </span>
                              )}
                            </div>
                            {et.description && (
                              <p className="text-[10px] text-slate-400 truncate">
                                {et.description}
                              </p>
                            )}
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          )}
                        </button>
                      );
                    })
                  )}
                  <div className="px-2.5 py-1 text-[9px] text-slate-500 flex items-center justify-between bg-slate-950/40">
                    <span>Universal Electoral Geography Hub</span>
                    <span>{electionTypes.length} Live Types</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Live Cascading Breadcrumb Path */}
        <div className="pt-1.5 border-t border-slate-800 text-[10px] text-slate-300 flex items-center space-x-1 overflow-x-auto py-0.5 scrollbar-thin">
          <span className="text-slate-500 font-bold shrink-0">Path:</span>
          <span className={value.stateName ? 'text-blue-400 font-bold shrink-0' : 'text-slate-500 shrink-0'}>
            {value.stateName || 'State'}
          </span>
          <span className="text-slate-600 shrink-0">→</span>
          <span className={value.districtName ? 'text-blue-400 font-bold shrink-0' : 'text-slate-500 shrink-0'}>
            {value.districtName || 'District'}
          </span>
          <span className="text-slate-600 shrink-0">→</span>
          <span className={value.pcName ? 'text-blue-400 font-bold shrink-0' : 'text-slate-500 shrink-0'}>
            {value.pcName || 'PC'}
          </span>
          <span className="text-slate-600 shrink-0">→</span>
          <span className={value.acName ? 'text-blue-400 font-bold shrink-0' : 'text-slate-500 shrink-0'}>
            {value.acName || 'AC'}
          </span>
          <span className="text-slate-600 shrink-0">→</span>
          <span className={value.wardName ? 'text-blue-400 font-bold shrink-0' : 'text-slate-500 shrink-0'}>
            {value.wardName || 'Ward'}
          </span>
          <span className="text-slate-600 shrink-0">→</span>
          <span className={value.boothName ? 'text-blue-400 font-bold shrink-0' : 'text-slate-500 shrink-0'}>
            {value.boothName ? `Booth #${value.boothNumber || ''}` : 'Booth'}
          </span>
        </div>
      </div>

      {fetchError && (
        <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      {/* Dynamic Tier Definitions based on Election Type */}
      {(() => {
        const isLokSabha = (electionType || '').includes('Lok Sabha');
        const isVidhanSabha = (electionType || '').includes('Vidhan Sabha');
        const isMunicipal = (electionType || '').includes('Municipal');
        const isPanchayat = (electionType || '').includes('Panchayat');

        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Tier 1: State / UT */}
            {renderDropdown({
              tierKey: 'state',
              label: '1. State / UT *',
              icon: Map,
              selectedName: value.stateName,
              selectedCode: value.stateCode,
              options: filteredStates,
              isLoading: loadingStates,
              isDisabled: false,
              placeholder: 'Select State / UT...',
              onSelect: handleSelectState
            })}

            {/* Tier 2: District */}
            {renderDropdown({
              tierKey: 'district',
              label: '2. District *',
              icon: Building2,
              selectedName: value.districtName,
              selectedCode: value.districtCode,
              options: filteredDistricts,
              isLoading: loadingDistricts,
              isDisabled: !value.stateId,
              placeholder: 'Select District...',
              onSelect: handleSelectDistrict
            })}

            {/* Tier 3: Parliamentary Constituency (PC) */}
            {renderDropdown({
              tierKey: 'pc',
              label: '3. Parliamentary Constituency (PC) *',
              icon: Landmark,
              selectedName: value.pcName,
              selectedCode: value.pcCode,
              options: filteredPcs,
              isLoading: loadingPcs,
              isDisabled: !value.districtId && !value.stateId,
              placeholder: 'Select Parliamentary Constituency...',
              onSelect: handleSelectPc,
              isPrimary: isLokSabha
            })}

            {/* Tier 4: Assembly Constituency (AC) */}
            {renderDropdown({
              tierKey: 'ac',
              label: isVidhanSabha 
                ? '4. Assembly Constituency (AC) *' 
                : isMunicipal || isPanchayat
                ? '4. Assembly / Block Segment'
                : '4. Assembly Constituency (AC)',
              icon: Building2,
              selectedName: value.acName,
              selectedCode: value.acCode,
              options: filteredAcs,
              isLoading: loadingAcs,
              isDisabled: !value.pcId && !value.districtId,
              placeholder: 'Select Assembly Constituency...',
              onSelect: handleSelectAc,
              isPrimary: isVidhanSabha
            })}

            {/* Tier 5: Ward / Local Body */}
            {renderDropdown({
              tierKey: 'ward',
              label: isMunicipal 
                ? '5. Municipal Ward / Nigam' 
                : isPanchayat 
                ? '5. Gram Panchayat / Block Ward' 
                : '5. Ward',
              icon: Layers,
              selectedName: value.wardName,
              selectedCode: value.wardCode,
              options: filteredWards,
              isLoading: loadingWards,
              isDisabled: !value.acId,
              placeholder: wards.length > 0 || !value.acId ? 'Select Ward...' : 'Optional / No Wards Mapped',
              onSelect: handleSelectWard,
              isPrimary: isMunicipal || isPanchayat
            })}

            {/* Tier 6: Booth (Polling Station) */}
            {renderDropdown({
              tierKey: 'booth',
              label: '6. Polling Station / Booth',
              icon: MapPin,
              selectedName: value.boothName,
              selectedCode: value.boothCode,
              options: filteredBooths,
              isLoading: loadingBooths,
              isDisabled: !value.acId,
              placeholder: booths.length > 0 || !value.acId ? 'Select Polling Station / Booth...' : 'Optional / No Booths Mapped',
              onSelect: handleSelectBooth
            })}
          </div>
        );
      })()}

      {/* Selected Electoral Geography Summary */}
      {(value.stateName || value.constituency) && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-700 flex items-center justify-between">
          <div className="flex items-center space-x-1.5 truncate">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="font-semibold text-slate-500">Nomination Constituency:</span>
            <span className="font-black text-slate-900 truncate">
              {value.constituency || value.acName || value.pcName || value.stateName}
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-400 shrink-0 pl-2">
            {value.acCode || value.pcCode || value.stateCode || ''}
          </span>
        </div>
      )}
    </div>
  );
}
