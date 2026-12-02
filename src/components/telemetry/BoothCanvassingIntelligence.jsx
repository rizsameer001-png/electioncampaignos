// src/components/telemetry/BoothCanvassingIntelligence.jsx
import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { fetchVotersPaginated } from '../../services/voterService';
import {
  Users,
  MapPin,
  Flame,
  Radio,
  Clock,
  FileSpreadsheet,
  Footprints,
  Search,
  RefreshCw,
  Printer,
  BarChart3,
  CheckSquare,
  AlertTriangle,
  Globe,
  ShieldCheck,
  UserPlus,
  ClipboardCheck,
  History,
  X,
  BadgeCheck,
  FileText,
  Landmark,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Check,
  Building2
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';

const getAuthHeaders = () => {
  const token =
    localStorage.getItem('campaign_os_token') ||
    localStorage.getItem('auth_token') ||
    localStorage.getItem('token') ||
    '';
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const formatDateTime = (iso) => {
  if (!iso) return 'Unavailable';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return String(iso);
  }
};

export const BoothCanvassingIntelligence = ({ allBooths = [] }) => {
  const { currentUser, role } = useAuth();
  const roleLower = (role || '').toLowerCase().trim();
  const isSuper = ['super_admin', 'superadmin', 'admin', 'party_admin'].includes(roleLower);
  const isCandidate = roleLower === 'candidate';
  const isCampaignManager = roleLower === 'campaign_manager';
  const canAssignPramukh = isSuper || isCandidate || isCampaignManager;

  // Module tab switcher: 'canvassing' | 'pramukhs'
  const [activeHubTab, setActiveHubTab] = useState('pramukhs');

  // Universal Election Context (Dynamic across LOK_SABHA, VIDHAN_SABHA, MUNICIPAL, PANCHAYAT)
  const [universalContext, setUniversalContext] = useState(null);
  const [isLoadingContext, setIsLoadingContext] = useState(true);
  const [selectedElectionType, setSelectedElectionType] = useState('');

  // Dynamic Electoral Geography Cascading State (canonical DB IDs)
  const [statesList, setStatesList] = useState([]);
  const [districtsList, setDistrictsList] = useState([]);
  const [pcsList, setPcsList] = useState([]);
  const [acsList, setAcsList] = useState([]);
  const [localBodiesList, setLocalBodiesList] = useState([]);
  const [wardsList, setWardsList] = useState([]);

  const [selectedStateId, setSelectedStateId] = useState('');
  const [selectedDistrictId, setSelectedDistrictId] = useState('');
  const [selectedPcId, setSelectedPcId] = useState('');
  const [selectedAcId, setSelectedAcId] = useState('');
  const [selectedLocalBodyType, setSelectedLocalBodyType] = useState('');
  const [selectedWardId, setSelectedWardId] = useState('');

  // Load authoritative Universal Election Context from PostgreSQL
  useEffect(() => {
    let isMounted = true;
    setIsLoadingContext(true);
    const params = new URLSearchParams();
    if (isSuper && selectedElectionType) params.set('electionType', selectedElectionType);
    if (isSuper && selectedStateId) params.set('stateId', selectedStateId);
    if (isSuper && selectedDistrictId) params.set('districtId', selectedDistrictId);
    if (isSuper && selectedAcId) params.set('acId', selectedAcId);

    fetch(`/api/electoral/context?${params.toString()}`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((res) => {
        if (isMounted && res?.success) {
          setUniversalContext(res);
          if (Array.isArray(res.localBodyTypes)) {
            setLocalBodiesList(res.localBodyTypes);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoadingContext(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isSuper, selectedElectionType, selectedStateId, selectedDistrictId, selectedAcId]);

  const effectiveHierarchyMode = isSuper
    ? selectedElectionType || universalContext?.hierarchyMode || 'ALL'
    : universalContext?.hierarchyMode || 'ALL';

  const usesPcAc = ['LOK_SABHA', 'VIDHAN_SABHA', 'ALL'].includes(effectiveHierarchyMode);
  const usesLocalBody = ['MUNICIPAL', 'PANCHAYAT', 'ALL'].includes(effectiveHierarchyMode);
  const isScopeBlocked =
    !isSuper &&
    Boolean(
      universalContext &&
        (universalContext.requiresVerification ||
          universalContext.hasScopeConflict ||
          universalContext.scopeStatus === 'CONFLICT' ||
          universalContext.scopeStatus === 'UNMAPPED')
    );

  // Load States for SuperAdmin
  useEffect(() => {
    if (!isSuper) return;
    let isMounted = true;
    fetch('/api/electoral/states', { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((res) => {
        if (isMounted && res.success && Array.isArray(res.data)) {
          setStatesList(res.data);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [isSuper]);

  // Load Districts when State changes (SuperAdmin)
  useEffect(() => {
    if (isSuper && selectedStateId && selectedStateId !== 'All') {
      let isMounted = true;
      fetch(`/api/electoral/districts?stateId=${encodeURIComponent(selectedStateId)}`, {
        headers: getAuthHeaders()
      })
        .then((r) => r.json())
        .then((res) => {
          if (isMounted && res.success && Array.isArray(res.data)) {
            setDistrictsList(res.data);
          }
        })
        .catch(() => {});
      return () => {
        isMounted = false;
      };
    } else {
      setDistrictsList([]);
      setSelectedDistrictId('');
    }
  }, [isSuper, selectedStateId]);

  // Load PCs & ACs when District (or State) changes for Lok Sabha / Vidhan Sabha / ALL
  useEffect(() => {
    if (!isSuper || !usesPcAc) {
      setPcsList([]);
      setAcsList([]);
      return;
    }
    if (selectedDistrictId && selectedDistrictId !== 'All') {
      let isMounted = true;
      const acQuery = new URLSearchParams({ districtId: selectedDistrictId });
      if (selectedPcId && selectedPcId !== 'All') acQuery.set('pcId', selectedPcId);
      Promise.all([
        fetch(`/api/electoral/pcs?districtId=${encodeURIComponent(selectedDistrictId)}`, {
          headers: getAuthHeaders()
        })
          .then((r) => r.json())
          .catch(() => ({})),
        fetch(`/api/electoral/acs?${acQuery.toString()}`, {
          headers: getAuthHeaders()
        })
          .then((r) => r.json())
          .catch(() => ({}))
      ]).then(([pcsRes, acsRes]) => {
        if (isMounted) {
          if (pcsRes?.success && Array.isArray(pcsRes.data)) setPcsList(pcsRes.data);
          if (acsRes?.success && Array.isArray(acsRes.data)) setAcsList(acsRes.data);
        }
      });
      return () => {
        isMounted = false;
      };
    } else {
      setPcsList([]);
      setAcsList([]);
      setSelectedPcId('');
      setSelectedAcId('');
    }
  }, [isSuper, usesPcAc, selectedDistrictId, selectedPcId]);

  // Load Local Bodies & Wards dynamically for Municipal / Panchayat / scoped ACs
  useEffect(() => {
    if (!isSuper) return;
    let isMounted = true;
    const lbParams = new URLSearchParams();
    if (selectedStateId) lbParams.set('stateId', selectedStateId);
    if (selectedDistrictId) lbParams.set('districtId', selectedDistrictId);
    if (usesPcAc && selectedAcId) lbParams.set('acId', selectedAcId);
    if (selectedElectionType) lbParams.set('electionType', selectedElectionType);

    const wParams = new URLSearchParams();
    if (selectedDistrictId) wParams.set('districtId', selectedDistrictId);
    if (usesPcAc && selectedAcId) wParams.set('acId', selectedAcId);
    if (selectedLocalBodyType) wParams.set('localBodyType', selectedLocalBodyType);
    if (selectedElectionType) wParams.set('electionType', selectedElectionType);

    const shouldLoadWards = Boolean(selectedDistrictId || (usesPcAc && selectedAcId) || selectedLocalBodyType);

    Promise.all([
      fetch(`/api/electoral/local-bodies?${lbParams.toString()}`, { headers: getAuthHeaders() })
        .then((r) => r.json())
        .catch(() => ({})),
      shouldLoadWards
        ? fetch(`/api/electoral/wards?${wParams.toString()}`, { headers: getAuthHeaders() })
            .then((r) => r.json())
            .catch(() => ({}))
        : Promise.resolve({ success: true, data: [] })
    ]).then(([lbRes, wRes]) => {
      if (isMounted) {
        if (lbRes?.success && Array.isArray(lbRes.data)) setLocalBodiesList(lbRes.data);
        if (wRes?.success && Array.isArray(wRes.data)) setWardsList(wRes.data);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [
    isSuper,
    usesPcAc,
    selectedElectionType,
    selectedStateId,
    selectedDistrictId,
    selectedAcId,
    selectedLocalBodyType
  ]);

  // Polling Booths server-side searchable combobox state
  const [internalBooths, setInternalBooths] = useState([]);
  const [boothSearchInput, setBoothSearchInput] = useState('');
  const [boothSearchDebounced, setBoothSearchDebounced] = useState('');
  const [boothPage, setBoothPage] = useState(1);
  const [boothLimit] = useState(25);
  const [boothTotalRecords, setBoothTotalRecords] = useState(0);
  const [boothTotalPages, setBoothTotalPages] = useState(1);
  const [isLoadingBooths, setIsLoadingBooths] = useState(false);

  // Combobox UI state
  const [isBoothComboboxOpen, setIsBoothComboboxOpen] = useState(false);
  const [highlightedBoothIndex, setHighlightedBoothIndex] = useState(0);
  const comboboxContainerRef = useRef(null);
  const comboboxSearchRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setBoothSearchDebounced(boothSearchInput.trim());
      setBoothPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [boothSearchInput]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        comboboxContainerRef.current &&
        !comboboxContainerRef.current.contains(event.target)
      ) {
        setIsBoothComboboxOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isBoothComboboxOpen && comboboxSearchRef.current) {
      comboboxSearchRef.current.focus();
    }
  }, [isBoothComboboxOpen]);

  // Voter Roll server-side state (50 / 100 toggle)
  const [boothVoters, setBoothVoters] = useState([]);
  const [voterPage, setVoterPage] = useState(1);
  const [voterLimit, setVoterLimit] = useState(50);
  const [voterTotalRecords, setVoterTotalRecords] = useState(0);
  const [voterTotalPages, setVoterTotalPages] = useState(1);
  const [voterSearchInput, setVoterSearchInput] = useState('');
  const [voterSearch, setVoterSearch] = useState('');
  const [isLoadingVoters, setIsLoadingVoters] = useState(false);

  // Verified Panna Pramukh & Booth Team state (real DB endpoint)
  const [pannaAssignments, setPannaAssignments] = useState([]);
  const [boothTeamMembers, setBoothTeamMembers] = useState([]);
  const [isLoadingPanna, setIsLoadingPanna] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVoterSearch(voterSearchInput);
      setVoterPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [voterSearchInput]);

  // Load booths from authoritative server-side /api/electoral/booths endpoint
  useEffect(() => {
    if (isScopeBlocked) {
      setInternalBooths([]);
      setBoothTotalRecords(0);
      setBoothTotalPages(1);
      return;
    }
    if (!allBooths || allBooths.length === 0) {
      let isMounted = true;
      setIsLoadingBooths(true);
      const params = new URLSearchParams();
      if (boothSearchDebounced) params.set('search', boothSearchDebounced);
      if (isSuper) {
        if (selectedElectionType) params.set('electionType', selectedElectionType);
        if (selectedStateId && selectedStateId !== 'All') params.set('stateId', selectedStateId);
        if (selectedDistrictId && selectedDistrictId !== 'All')
          params.set('districtId', selectedDistrictId);
        if (usesPcAc && selectedPcId && selectedPcId !== 'All') params.set('pcId', selectedPcId);
        if (usesPcAc && selectedAcId && selectedAcId !== 'All') params.set('acId', selectedAcId);
        if (selectedLocalBodyType) params.set('localBodyType', selectedLocalBodyType);
        if (selectedWardId) params.set('wardId', selectedWardId);
      }
      params.set('page', String(boothPage));
      params.set('limit', String(boothLimit));

      fetch(`/api/electoral/booths?${params.toString()}`, { headers: getAuthHeaders() })
        .then((res) => res.json())
        .then((json) => {
          if (isMounted) {
            if (json.success && Array.isArray(json.data)) {
              setInternalBooths(json.data);
              if (json.pagination) {
                setBoothTotalRecords(json.pagination.totalRecords ?? json.data.length);
                setBoothTotalPages(json.pagination.totalPages || 1);
              }
            } else {
              setInternalBooths([]);
              setBoothTotalRecords(0);
              setBoothTotalPages(1);
            }
          }
        })
        .catch((err) => {
          console.error('[BoothCanvassingIntelligence] fetch /api/electoral/booths failed:', err);
          if (isMounted) {
            setInternalBooths([]);
            setBoothTotalRecords(0);
            setBoothTotalPages(1);
          }
        })
        .finally(() => {
          if (isMounted) setIsLoadingBooths(false);
        });

      return () => {
        isMounted = false;
      };
    }
  }, [
    allBooths,
    isScopeBlocked,
    boothSearchDebounced,
    boothPage,
    boothLimit,
    isSuper,
    usesPcAc,
    selectedElectionType,
    selectedStateId,
    selectedDistrictId,
    selectedPcId,
    selectedAcId,
    selectedLocalBodyType,
    selectedWardId
  ]);

  // If external allBooths prop is supplied, apply local search filter in combobox; otherwise use server page
  const booths = useMemo(() => {
    if (allBooths && allBooths.length > 0) {
      if (!boothSearchDebounced) return allBooths;
      const q = boothSearchDebounced.toLowerCase();
      return allBooths.filter((b) =>
        [b.booth_code, b.code, b.name, b.building_name, b.ward_name, b.ward, b.booth_number]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(q))
      );
    }
    return internalBooths;
  }, [allBooths, internalBooths, boothSearchDebounced]);

  const [selectedBoothId, setSelectedBoothId] = useState('');
  const [selectedBoothSnapshot, setSelectedBoothSnapshot] = useState(null);
  const [canvassMode, setCanvassMode] = useState('ALL');
  const [isExporting, setIsExporting] = useState(false);

  // Preserve current booth snapshot across combobox searches/pagination
  useEffect(() => {
    if (selectedBoothId) {
      const match = booths.find((b) => String(b.id) === String(selectedBoothId));
      if (match) {
        setSelectedBoothSnapshot(match);
        return;
      }
    }
    if (!selectedBoothId && booths.length > 0) {
      setSelectedBoothId(booths[0].id);
      setSelectedBoothSnapshot(booths[0]);
    }
  }, [booths, selectedBoothId]);

  const currentBooth = useMemo(() => {
    return (
      booths.find((b) => String(b.id) === String(selectedBoothId)) ||
      selectedBoothSnapshot ||
      booths[0] ||
      null
    );
  }, [booths, selectedBoothId, selectedBoothSnapshot]);

  // Fetch real server-side paginated voters assigned to current booth
  useEffect(() => {
    let isMounted = true;
    if (!isScopeBlocked && currentBooth && activeHubTab === 'canvassing') {
      setIsLoadingVoters(true);
      const boothParam =
        currentBooth.booth_code ||
        currentBooth.boothCode ||
        currentBooth.code ||
        (currentBooth.booth_number ? String(currentBooth.booth_number) : String(currentBooth.id));
      const acParam = currentBooth.ac_name || currentBooth.assembly_name || '';

      fetchVotersPaginated({
        boothId: currentBooth.id,
        booth: boothParam,
        acId: currentBooth.ac_id || '',
        ac: acParam,
        search: voterSearch,
        page: voterPage,
        limit: voterLimit
      })
        .then((res) => {
          if (isMounted && res) {
            const vList = Array.isArray(res.voters)
              ? res.voters
              : Array.isArray(res.data)
              ? res.data
              : [];

            setBoothVoters(vList);
            const totalCount =
              res.pagination?.totalRecords ?? res.total ?? vList.length;
            const totalPagesCount =
              res.pagination?.totalPages ??
              res.totalPages ??
              (voterLimit > 0 ? Math.max(1, Math.ceil(totalCount / voterLimit)) : 1);
            setVoterTotalRecords(totalCount);
            setVoterTotalPages(Math.max(1, totalPagesCount));
          }
        })
        .catch(() => {
          if (isMounted) {
            setBoothVoters([]);
            setVoterTotalRecords(0);
            setVoterTotalPages(1);
          }
        })
        .finally(() => {
          if (isMounted) setIsLoadingVoters(false);
        });
    } else if (!currentBooth || isScopeBlocked) {
      setBoothVoters([]);
      setVoterTotalRecords(0);
      setVoterTotalPages(1);
    }
    return () => {
      isMounted = false;
    };
  }, [currentBooth, isScopeBlocked, voterSearch, voterPage, voterLimit, activeHubTab]);

  // Fetch real Panna Pramukh & Booth Team assignments for selected booth
  useEffect(() => {
    let isMounted = true;
    if (!isScopeBlocked && currentBooth?.id && activeHubTab === 'canvassing') {
      setIsLoadingPanna(true);
      fetch(`/api/electoral/booths/${encodeURIComponent(currentBooth.id)}/panna-assignments`, {
        headers: getAuthHeaders()
      })
        .then((r) => r.json())
        .then((json) => {
          if (isMounted && json?.success) {
            setPannaAssignments(Array.isArray(json.pannaAssignments) ? json.pannaAssignments : []);
            setBoothTeamMembers(Array.isArray(json.boothTeam) ? json.boothTeam : []);
          } else if (isMounted) {
            setPannaAssignments([]);
            setBoothTeamMembers([]);
          }
        })
        .catch(() => {
          if (isMounted) {
            setPannaAssignments([]);
            setBoothTeamMembers([]);
          }
        })
        .finally(() => {
          if (isMounted) setIsLoadingPanna(false);
        });
    } else {
      setPannaAssignments([]);
      setBoothTeamMembers([]);
    }
    return () => {
      isMounted = false;
    };
  }, [currentBooth?.id, isScopeBlocked, activeHubTab]);

  // =========================================================================
  // BOOTH PRAMUKH MANAGEMENT & PERFORMANCE INTELLIGENCE STATE
  // =========================================================================
  const [pramukhRows, setPramukhRows] = useState([]);
  const [pramukhSummary, setPramukhSummary] = useState({
    totalBooths: 0,
    assignedCount: 0,
    unassignedCount: 0,
    reportedCount: 0,
    coveragePct: 0,
    totalRegisteredElectors: 0,
    totalVerifiedVotesCast: null,
    overallVerifiedTurnoutPct: null
  });
  const [campaignContext, setCampaignContext] = useState(null);
  const [scopeInfo, setScopeInfo] = useState(null);
  const [historicalReference, setHistoricalReference] = useState(null);
  const [pramukhPage, setPramukhPage] = useState(1);
  const [pramukhTotalPages, setPramukhTotalPages] = useState(1);
  const [pramukhTotalRecords, setPramukhTotalRecords] = useState(0);
  const [pramukhAssignmentFilter, setPramukhAssignmentFilter] = useState('all'); // 'all' | 'assigned' | 'unassigned'
  const [pramukhSearchInput, setPramukhSearchInput] = useState('');
  const [pramukhSearch, setPramukhSearch] = useState('');
  const [isLoadingPramukhs, setIsLoadingPramukhs] = useState(false);
  const [pramukhError, setPramukhError] = useState('');
  const [auditHistory, setAuditHistory] = useState([]);
  const [feedbackBanner, setFeedbackBanner] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setPramukhSearch(pramukhSearchInput);
      setPramukhPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [pramukhSearchInput]);

  const loadBoothPramukhIntelligence = useCallback(async () => {
    if (isScopeBlocked) {
      setPramukhRows([]);
      setPramukhTotalRecords(0);
      setPramukhTotalPages(1);
      return;
    }
    setIsLoadingPramukhs(true);
    setPramukhError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(pramukhPage));
      params.set('limit', '20');
      params.set('assignmentStatus', pramukhAssignmentFilter);
      if (pramukhSearch) params.set('search', pramukhSearch);
      if (isSuper) {
        if (selectedElectionType) params.set('electionType', selectedElectionType);
        if (selectedStateId && selectedStateId !== 'All') params.set('stateId', selectedStateId);
        if (selectedDistrictId && selectedDistrictId !== 'All')
          params.set('districtId', selectedDistrictId);
        if (usesPcAc && selectedPcId && selectedPcId !== 'All') params.set('pcId', selectedPcId);
        if (usesPcAc && selectedAcId && selectedAcId !== 'All') params.set('acId', selectedAcId);
        if (selectedLocalBodyType) params.set('localBodyType', selectedLocalBodyType);
        if (selectedWardId) params.set('wardId', selectedWardId);
      }

      const [res, auditRes] = await Promise.all([
        fetch(`/api/electoral/booth-pramukhs?${params.toString()}`, { headers: getAuthHeaders() }),
        fetch('/api/electoral/booth-pramukhs/audit-history', { headers: getAuthHeaders() }).catch(
          () => null
        )
      ]);

      const json = await res.json();
      if (!res.ok || !json.success) {
        setPramukhRows([]);
        setPramukhError(json.error || 'Unable to load Booth Pramukh records.');
      } else {
        setPramukhRows(Array.isArray(json.data) ? json.data : []);
        if (json.summary) setPramukhSummary(json.summary);
        setCampaignContext(json.campaignContext || null);
        setScopeInfo(json.scopeInfo || null);
        setHistoricalReference(json.historicalReference || null);
        if (json.pagination) {
          setPramukhTotalPages(json.pagination.totalPages || 1);
          setPramukhTotalRecords(json.pagination.totalRecords || 0);
        }
      }

      if (auditRes && auditRes.ok) {
        const auditJson = await auditRes.json();
        if (auditJson?.success && Array.isArray(auditJson.data)) {
          setAuditHistory(auditJson.data);
        }
      }
    } catch (err) {
      setPramukhError(err?.message || 'Failed to synchronize Booth Pramukh intelligence.');
    } finally {
      setIsLoadingPramukhs(false);
    }
  }, [
    isScopeBlocked,
    pramukhPage,
    pramukhAssignmentFilter,
    pramukhSearch,
    isSuper,
    usesPcAc,
    selectedElectionType,
    selectedStateId,
    selectedDistrictId,
    selectedPcId,
    selectedAcId,
    selectedLocalBodyType,
    selectedWardId
  ]);

  useEffect(() => {
    loadBoothPramukhIntelligence();
  }, [loadBoothPramukhIntelligence]);

  // Assign Booth Pramukh Modal State
  const [assignModalBooth, setAssignModalBooth] = useState(null);
  const [assignMode, setAssignMode] = useState('new'); // 'existing' | 'new'
  const [eligibleVolunteers, setEligibleVolunteers] = useState([]);
  const [selectedVolunteerId, setSelectedVolunteerId] = useState('');
  const [assignName, setAssignName] = useState('');
  const [assignPhone, setAssignPhone] = useState('');
  const [assignEmail, setAssignEmail] = useState('');
  const [duplicateConflict, setDuplicateConflict] = useState(null);
  const [isSubmittingAssign, setIsSubmittingAssign] = useState(false);
  const [assignModalError, setAssignModalError] = useState('');

  const openAssignModal = async (boothRow) => {
    setAssignModalBooth(boothRow);
    setAssignMode('existing');
    setSelectedVolunteerId('');
    setAssignName('');
    setAssignPhone('');
    setAssignEmail('');
    setDuplicateConflict(null);
    setAssignModalError('');
    try {
      const q = new URLSearchParams();
      if (boothRow.ac_id) q.set('acId', String(boothRow.ac_id));
      const res = await fetch(`/api/electoral/booth-pramukhs/eligible-volunteers?${q.toString()}`, {
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        setEligibleVolunteers(json.data);
      } else {
        setEligibleVolunteers([]);
        setAssignMode('new');
      }
    } catch {
      setEligibleVolunteers([]);
      setAssignMode('new');
    }
  };

  const handleAssignSubmit = async (replaceExisting = false) => {
    if (!assignModalBooth) return;
    setAssignModalError('');
    if (assignMode === 'existing' && !selectedVolunteerId) {
      setAssignModalError('Please select a verified team member to promote as Booth Pramukh.');
      return;
    }
    if (assignMode === 'new' && !assignName.trim()) {
      setAssignModalError('Please enter the Booth Pramukh full name.');
      return;
    }

    setIsSubmittingAssign(true);
    try {
      const payload = {
        boothId: assignModalBooth.booth_id,
        replaceExisting
      };
      if (assignMode === 'existing') {
        payload.volunteerId = selectedVolunteerId;
      } else {
        payload.name = assignName.trim();
        payload.phone = assignPhone.trim();
        payload.email = assignEmail.trim();
      }

      const res = await fetch('/api/electoral/booth-pramukhs/assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(payload)
      });
      const json = await res.json();

      if (res.status === 409 && json.code === 'DUPLICATE_BOOTH_PRAMUKH') {
        setDuplicateConflict(json.existingPramukh || { name: 'Existing Pramukh' });
        setAssignModalError(json.error);
        return;
      }
      if (!res.ok || !json.success) {
        setAssignModalError(json.error || 'Failed to assign Booth Pramukh.');
        return;
      }

      setFeedbackBanner({ type: 'success', text: json.message });
      setAssignModalBooth(null);
      await loadBoothPramukhIntelligence();
    } catch (err) {
      setAssignModalError(err?.message || 'Network error while assigning Booth Pramukh.');
    } finally {
      setIsSubmittingAssign(false);
    }
  };

  // Submit Operational Report Modal State
  const [reportModalBooth, setReportModalBooth] = useState(null);
  const [reportReadiness, setReportReadiness] = useState('Operational');
  const [reportIncidentType, setReportIncidentType] = useState('Booth Readiness Check');
  const [reportQueueStatus, setReportQueueStatus] = useState('Normal');
  const [reportMissingFacility, setReportMissingFacility] = useState('None');
  const [reportVotesCast, setReportVotesCast] = useState('');
  const [reportNotes, setReportNotes] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportModalError, setReportModalError] = useState('');

  const openReportModal = (boothRow) => {
    setReportModalBooth(boothRow);
    setReportReadiness('Operational');
    setReportIncidentType('Booth Readiness Check');
    setReportQueueStatus('Normal');
    setReportMissingFacility('None');
    setReportVotesCast('');
    setReportNotes('');
    setReportModalError('');
  };

  const previewTurnoutPct = useMemo(() => {
    if (!reportModalBooth || reportVotesCast === '') return null;
    const reg = Number(reportModalBooth.registered_electors) || 0;
    const votes = Number(reportVotesCast);
    if (reg <= 0 || Number.isNaN(votes) || votes < 0) return null;
    return Number(((votes / reg) * 100).toFixed(2));
  }, [reportModalBooth, reportVotesCast]);

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportModalBooth) return;
    setReportModalError('');
    setIsSubmittingReport(true);
    try {
      const payload = {
        readinessStatus: reportReadiness,
        incidentType: reportIncidentType,
        queueAccessibilityStatus: reportQueueStatus,
        missingFacilities: reportMissingFacility,
        civicAssistanceNotes: reportNotes,
        votesCast: reportVotesCast !== '' ? Number(reportVotesCast) : null
      };
      const res = await fetch(
        `/api/electoral/booth-pramukhs/${encodeURIComponent(reportModalBooth.booth_id)}/reports`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders()
          },
          body: JSON.stringify(payload)
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        setReportModalError(json.error || 'Failed to submit operational report.');
        return;
      }
      setFeedbackBanner({
        type: 'success',
        text: `Operational report recorded for ${reportModalBooth.booth_code}.`
      });
      setReportModalBooth(null);
      await loadBoothPramukhIntelligence();
    } catch (err) {
      setReportModalError(err?.message || 'Network error while submitting report.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Booth Reports & Audit Trail Drawer Modal State
  const [historyDrawerBooth, setHistoryDrawerBooth] = useState(null);
  const [drawerReports, setDrawerReports] = useState([]);
  const [drawerAudits, setDrawerAudits] = useState([]);
  const [isLoadingDrawer, setIsLoadingDrawer] = useState(false);

  const openHistoryDrawer = async (boothRow) => {
    setHistoryDrawerBooth(boothRow);
    setDrawerReports([]);
    setDrawerAudits([]);
    setIsLoadingDrawer(true);
    try {
      const res = await fetch(
        `/api/electoral/booth-pramukhs/${encodeURIComponent(boothRow.booth_id)}/reports`,
        { headers: getAuthHeaders() }
      );
      const json = await res.json();
      if (json.success) {
        setDrawerReports(Array.isArray(json.reports) ? json.reports : []);
        setDrawerAudits(Array.isArray(json.audits) ? json.audits : []);
      }
    } catch {
      setDrawerReports([]);
      setDrawerAudits([]);
    } finally {
      setIsLoadingDrawer(false);
    }
  };

  // Link selected booth to its verified operational telemetry row (from field_booth_reports, zero synthetic boost)
  const currentBoothPramukhRow = useMemo(() => {
    if (!currentBooth) return null;
    return pramukhRows.find((r) => String(r.booth_id) === String(currentBooth.id)) || null;
  }, [currentBooth, pramukhRows]);

  // Canvassing Run Sheet Data (Real database voters only; zero synthetic Panna slicing)
  const runSheetVoters = useMemo(() => {
    if (!boothVoters || boothVoters.length === 0) return [];

    return boothVoters
      .map((v, idx) => {
        const sentiment = v.support_likelihood || v.status_tag || 'Undecided';
        const ageNum = v.age ? Number(v.age) : null;
        const gender = v.gender || 'Unknown';
        const isFirstTime = ageNum !== null && ageNum >= 18 && ageNum <= 23;
        const priority = sentiment === 'Undecided' ? 'HIGH' : isFirstTime ? 'MEDIUM' : 'NORMAL';
        const primaryIssue =
          Array.isArray(v.key_interests) && v.key_interests.length > 0
            ? v.key_interests[0]
            : v.key_demands || 'Not Recorded';

        return {
          id: v.id || `vtr-${idx + 1}`,
          serialNo: (voterPage - 1) * voterLimit + idx + 1,
          epicNo: v.epic_No || v.epic_no || v.epicNumber || v.epic_card_no || 'N/A',
          name: v.name || 'Constituent',
          age: ageNum,
          gender,
          houseNo: v.locality || v.address || 'Not Recorded',
          wardLabel: v.ward || currentBooth?.ward_name || 'Unassigned',
          sentiment,
          isFirstTime,
          priority,
          primaryIssue,
          contactStatus: v.last_contacted_date ? 'Contacted' : 'Uncontacted'
        };
      })
      .filter((v) => {
        if (canvassMode === 'PERSUASION')
          return (
            v.sentiment.toLowerCase().includes('undecided') ||
            v.sentiment.toLowerCase().includes('neutral')
          );
        if (canvassMode === 'GOTV')
          return (
            v.sentiment.toLowerCase().includes('supporter') ||
            v.sentiment.toLowerCase().includes('favorable')
          );
        if (canvassMode === 'FIRST_TIME') return v.isFirstTime;
        return true;
      });
  }, [boothVoters, canvassMode, voterPage, voterLimit, currentBooth?.ward_name]);

  const demographicRadar = useMemo(() => {
    if (!boothVoters || boothVoters.length === 0) return [];
    let genZ = 0,
      young = 0,
      senior = 0;
    boothVoters.forEach((v) => {
      const age = Number(v.age || 0);
      if (age >= 18 && age <= 25) genZ++;
      else if (age > 25 && age <= 59) young++;
      else if (age >= 60) senior++;
    });
    const total = boothVoters.length || 1;
    return [
      { subject: 'Gen Z (18-25)', value: Math.round((genZ / total) * 100), fullMark: 100 },
      { subject: 'Active Adults (26-59)', value: Math.round((young / total) * 100), fullMark: 100 },
      { subject: 'Seniors (60+)', value: Math.round((senior / total) * 100), fullMark: 100 }
    ];
  }, [boothVoters]);

  const issueDistribution = useMemo(() => {
    if (!boothVoters || boothVoters.length === 0) return [];
    const counts = {};
    boothVoters.forEach((v) => {
      const interests = Array.isArray(v.key_interests) ? v.key_interests : [];
      interests.forEach((i) => {
        counts[i] = (counts[i] || 0) + 1;
      });
    });
    const result = Object.entries(counts).map(([name, count], idx) => ({
      name,
      count,
      color: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'][idx % 5]
    }));
    return result.sort((a, b) => b.count - a.count).slice(0, 5);
  }, [boothVoters]);

  const handlePrintRunSheet = () => {
    setIsExporting(true);
    setTimeout(() => {
      window.print();
      setIsExporting(false);
    }, 400);
  };

  const handleExportCSV = () => {
    if (!currentBooth || runSheetVoters.length === 0) return;
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['Serial No,EPIC No,Name,Age,Gender,Locality,Ward / Unit,Sentiment,Priority,Primary Issue,Contact Status']
        .concat(
          runSheetVoters.map(
            (v) =>
              `${v.serialNo},${v.epicNo},"${v.name}",${v.age ?? ''},${v.gender},"${v.houseNo}","${v.wardLabel}","${v.sentiment}","${v.priority}","${v.primaryIssue}","${v.contactStatus}"`
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Booth_${currentBooth?.booth_code || currentBooth?.code || currentBooth?.id || 'Roster'}_Canvassing_RunSheet.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Dynamic Authoritative Context Breadcrumb adapting to LOK_SABHA / VIDHAN_SABHA / MUNICIPAL / PANCHAYAT
  const activeCampaignCtx = campaignContext || universalContext?.campaignContext || null;

  const authoritativeHierarchyBreadcrumb = useMemo(() => {
    if (!isSuper) {
      if (isScopeBlocked) {
        return `Verification Required (${universalContext?.scopeStatus || 'UNMAPPED'})`;
      }
      const firstRow = pramukhRows[0];
      const ctx = activeCampaignCtx;
      const electionLabel = ctx?.electionType || universalContext?.electionTypeMeta?.label || null;
      const stateName = ctx?.stateName || firstRow?.state_name || null;
      const distName = ctx?.districtName || firstRow?.district_name || null;

      let geoParts = ['India', stateName, distName];
      if (usesPcAc) {
        const pcLabel = ctx?.pcName
          ? `${ctx.pcName}${ctx.pcCode ? ` (${ctx.pcCode})` : ''}`
          : firstRow?.pc_name || null;
        const acLabel = ctx?.acName
          ? `${ctx.acName}${ctx.acCode ? ` (${ctx.acCode})` : ''}`
          : firstRow?.ac_name || currentBooth?.ac_name || scopeInfo?.scopeName || null;
        geoParts.push(pcLabel, acLabel);
      } else {
        const lbLabel =
          ctx?.municipalBodyName ||
          ctx?.blockName ||
          ctx?.gramPanchayatName ||
          ctx?.localBodyType ||
          firstRow?.local_body_type ||
          currentBooth?.local_body_type ||
          null;
        const wardLabel = ctx?.wardName || firstRow?.ward_name || currentBooth?.ward_name || null;
        geoParts.push(lbLabel, wardLabel);
      }
      const roleSuffix = isCandidate
        ? 'Candidate Verified Scope'
        : isCampaignManager
        ? `Campaign Manager Scope (${scopeInfo?.scopeLevel || 'Scoped'})`
        : 'Assigned Booth Pramukh Scope';
      const pathStr = geoParts.filter(Boolean).join(' → ');
      return `${electionLabel ? `[${electionLabel}] ` : ''}${pathStr} • ${roleSuffix}`;
    }

    const stName = statesList.find((s) => String(s.id) === String(selectedStateId))?.name || 'All States';
    const distName =
      districtsList.find((d) => String(d.id) === String(selectedDistrictId))?.name ||
      (selectedDistrictId ? 'District' : null);
    const pcName = usesPcAc
      ? pcsList.find((p) => String(p.id) === String(selectedPcId))?.name || null
      : null;
    const acName = usesPcAc
      ? acsList.find((a) => String(a.id) === String(selectedAcId))?.name || null
      : null;
    const lbName = usesLocalBody ? selectedLocalBodyType || null : null;
    const wardName =
      wardsList.find((w) => String(w.id) === String(selectedWardId))?.name || null;

    const modeBadge =
      effectiveHierarchyMode !== 'ALL'
        ? `[${universalContext?.electionTypeMeta?.label || effectiveHierarchyMode}] `
        : '';

    return (
      modeBadge +
      ['India', stName, distName, pcName ? `${pcName} PC` : null, acName, lbName, wardName]
        .filter(Boolean)
        .join(' → ')
    );
  }, [
    isSuper,
    isScopeBlocked,
    universalContext,
    isCandidate,
    isCampaignManager,
    pramukhRows,
    activeCampaignCtx,
    scopeInfo,
    currentBooth,
    usesPcAc,
    usesLocalBody,
    effectiveHierarchyMode,
    statesList,
    districtsList,
    pcsList,
    acsList,
    wardsList,
    selectedStateId,
    selectedDistrictId,
    selectedPcId,
    selectedAcId,
    selectedLocalBodyType,
    selectedWardId
  ]);

  const selectBoothFromCombobox = (booth) => {
    if (!booth) return;
    setSelectedBoothId(booth.id);
    setSelectedBoothSnapshot(booth);
    setVoterPage(1);
    setIsBoothComboboxOpen(false);
  };

  const handleComboboxKeyDown = (e) => {
    if (!isBoothComboboxOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsBoothComboboxOpen(true);
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      setIsBoothComboboxOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedBoothIndex((prev) => (booths.length > 0 ? (prev + 1) % booths.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedBoothIndex((prev) =>
        booths.length > 0 ? (prev - 1 + booths.length) % booths.length : 0
      );
    } else if (e.key === 'Enter' && booths[highlightedBoothIndex]) {
      e.preventDefault();
      selectBoothFromCombobox(booths[highlightedBoothIndex]);
    }
  };

  const electionTypeOptions = Array.isArray(universalContext?.electionTypes)
    ? universalContext.electionTypes
    : [];

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-6 md:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 rounded-lg">
                <Radio className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                Universal Electoral Data Hub: Booth Pramukh & Canvassing Intelligence
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <Footprints className="w-8 h-8 text-indigo-400" />
              <span>Booth Canvassing, Pramukh Operations & Telemetry Hub</span>
            </h1>
            <p className="text-sm text-slate-300 max-w-3xl font-medium leading-relaxed">
              Single authoritative PostgreSQL source synchronized across SuperAdmin, Candidate, Campaign Manager, and Booth Pramukh views for Lok Sabha, Vidhan Sabha, Municipal, and Panchayat elections.
            </p>
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200/90 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{authoritativeHierarchyBreadcrumb}</span>
              {isLoadingContext && (
                <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200 text-[10px] font-bold">
                  Syncing context...
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveHubTab('pramukhs')}
              className={`px-4 py-2.5 font-bold text-xs rounded-xl flex items-center gap-2 transition-all cursor-pointer border ${
                activeHubTab === 'pramukhs'
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                  : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <BadgeCheck className="w-4 h-4" />
              <span>Booth Pramukh & Coverage</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveHubTab('canvassing')}
              className={`px-4 py-2.5 font-bold text-xs rounded-xl flex items-center gap-2 transition-all cursor-pointer border ${
                activeHubTab === 'canvassing'
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                  : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Footprints className="w-4 h-4" />
              <span>Run Sheet & Voter Roll</span>
            </button>
            {activeHubTab === 'canvassing' && (
              <>
                <button
                  type="button"
                  onClick={handlePrintRunSheet}
                  disabled={isExporting || runSheetVoters.length === 0}
                  className="px-3.5 py-2.5 bg-slate-800/90 hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-slate-700 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Printer className="w-4 h-4 text-slate-300" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  disabled={runSheetVoters.length === 0}
                  className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>CSV</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackBanner && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between text-xs font-bold ${
            feedbackBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="p-1 hover:bg-black/5 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SuperAdmin Universal Election Type & Geography Cascading Navigator */}
      {isSuper && (
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-indigo-600" />
              Universal Electoral Hierarchy Navigator
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              {usesPcAc && !usesLocalBody
                ? 'Parliamentary / Assembly Hierarchy'
                : usesLocalBody && !usesPcAc
                ? 'Municipal / Panchayat Local-Body Hierarchy (PC & AC omitted)'
                : 'National Multi-Tier Hierarchy'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {/* Election Type (Database-driven) */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Election Type
              </label>
              <select
                value={selectedElectionType}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setSelectedElectionType(nextType);
                  if (['MUNICIPAL', 'PANCHAYAT'].includes(nextType)) {
                    setSelectedPcId('');
                    setSelectedAcId('');
                  }
                  setSelectedLocalBodyType('');
                  setSelectedWardId('');
                  setBoothPage(1);
                  setPramukhPage(1);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="">All Election Tiers</option>
                {electionTypeOptions.map((et) => (
                  <option key={et.code} value={et.code}>
                    {et.label || et.name}
                  </option>
                ))}
              </select>
            </div>

            {/* State / UT */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">State / UT</label>
              <select
                value={selectedStateId}
                onChange={(e) => {
                  setSelectedStateId(e.target.value);
                  setSelectedDistrictId('');
                  setSelectedPcId('');
                  setSelectedAcId('');
                  setSelectedLocalBodyType('');
                  setSelectedWardId('');
                  setBoothPage(1);
                  setPramukhPage(1);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="">All States ({statesList.length})</option>
                {statesList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.state_code})
                  </option>
                ))}
              </select>
            </div>

            {/* District */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">District</label>
              <select
                value={selectedDistrictId}
                onChange={(e) => {
                  setSelectedDistrictId(e.target.value);
                  setSelectedPcId('');
                  setSelectedAcId('');
                  setSelectedLocalBodyType('');
                  setSelectedWardId('');
                  setBoothPage(1);
                  setPramukhPage(1);
                }}
                disabled={!selectedStateId || districtsList.length === 0}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
              >
                <option value="">All Districts ({districtsList.length})</option>
                {districtsList.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Parliamentary Constituency (Only shown when Election Type uses PC/AC) */}
            {usesPcAc && (
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Parliamentary (PC)
                </label>
                <select
                  value={selectedPcId}
                  onChange={(e) => {
                    setSelectedPcId(e.target.value);
                    setSelectedAcId('');
                    setSelectedWardId('');
                    setBoothPage(1);
                    setPramukhPage(1);
                  }}
                  disabled={!selectedDistrictId || pcsList.length === 0}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
                >
                  <option value="">All PCs ({pcsList.length})</option>
                  {pcsList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.pc_code || p.id})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Assembly Constituency (Only shown when Election Type uses PC/AC) */}
            {usesPcAc && (
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Vidhan Sabha (AC)
                </label>
                <select
                  value={selectedAcId}
                  onChange={(e) => {
                    setSelectedAcId(e.target.value);
                    setSelectedWardId('');
                    setBoothPage(1);
                    setPramukhPage(1);
                  }}
                  disabled={!selectedDistrictId || acsList.length === 0}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
                >
                  <option value="">All ACs ({acsList.length})</option>
                  {acsList.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.ac_code || a.id})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Local Body Type (Municipal / Panchayat / ALL modes) */}
            {usesLocalBody && (
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  {effectiveHierarchyMode === 'PANCHAYAT'
                    ? 'Panchayat / Block Tier'
                    : 'Municipal / Local Body'}
                </label>
                <select
                  value={selectedLocalBodyType}
                  onChange={(e) => {
                    setSelectedLocalBodyType(e.target.value);
                    setSelectedWardId('');
                    setBoothPage(1);
                    setPramukhPage(1);
                  }}
                  disabled={localBodiesList.length === 0}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
                >
                  <option value="">All Local Bodies ({localBodiesList.length})</option>
                  {localBodiesList.map((lb) => (
                    <option key={lb.local_body_type} value={lb.local_body_type}>
                      {lb.local_body_type} ({lb.ward_count} wards)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Ward / Panchayat Unit */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                {effectiveHierarchyMode === 'PANCHAYAT' ? 'Panchayat Ward' : 'Ward / Sector'}
              </label>
              <select
                value={selectedWardId}
                onChange={(e) => {
                  setSelectedWardId(e.target.value);
                  setBoothPage(1);
                  setPramukhPage(1);
                }}
                disabled={wardsList.length === 0}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
              >
                <option value="">All Wards ({wardsList.length})</option>
                {wardsList.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} {w.ward_number ? `(#${w.ward_number})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Candidate / Campaign Manager / Booth Pramukh Verified Scope Context Banner */}
      {!isSuper && !isScopeBlocked && (
        <div className="bg-indigo-50/70 border border-indigo-200/80 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <div>
              <strong className="text-indigo-950 font-bold block">
                {isCandidate
                  ? 'Candidate Verified Campaign Scope:'
                  : isCampaignManager
                  ? 'Campaign Manager Scoped Assignment:'
                  : 'Verified Booth Pramukh Assignment Scope:'}{' '}
                {usesPcAc
                  ? activeCampaignCtx?.acName ||
                    activeCampaignCtx?.pcName ||
                    scopeInfo?.scopeName ||
                    'Authorized Electoral Scope'
                  : activeCampaignCtx?.wardName ||
                    activeCampaignCtx?.municipalBodyName ||
                    activeCampaignCtx?.gramPanchayatName ||
                    activeCampaignCtx?.localBodyType ||
                    scopeInfo?.scopeName ||
                    'Authorized Local Body Scope'}
              </strong>
              <p className="text-indigo-700 font-medium">
                {activeCampaignCtx ? (
                  <>
                    {activeCampaignCtx.candidateName
                      ? `Candidate: ${activeCampaignCtx.candidateName}`
                      : 'Verified Electoral Tenant'}
                    {activeCampaignCtx.partyName ? ` (${activeCampaignCtx.partyName})` : ''}
                    {activeCampaignCtx.electionType ? ` • ${activeCampaignCtx.electionType}` : ''}
                    {activeCampaignCtx.campaignTitle || activeCampaignCtx.campaignName
                      ? ` • Campaign: ${activeCampaignCtx.campaignTitle || activeCampaignCtx.campaignName}`
                      : ''}
                    {usesPcAc && activeCampaignCtx.acCode ? ` • ${activeCampaignCtx.acCode}` : ''}
                    {usesPcAc && !activeCampaignCtx.acCode && activeCampaignCtx.pcCode
                      ? ` • ${activeCampaignCtx.pcCode}`
                      : ''}
                  </>
                ) : (
                  'Synchronized with PostgreSQL Universal Electoral Data Hub'
                )}
              </p>
            </div>
          </div>
          <span className="px-3 py-1 bg-white border border-indigo-200 text-indigo-800 rounded-lg font-bold text-[11px] self-start sm:self-center shadow-2xs shrink-0">
            {pramukhSummary.totalBooths || boothTotalRecords || booths.length} Scoped Operational Booths
          </span>
        </div>
      )}

      {/* FAIL-CLOSED SCOPE VERIFICATION GUARD (CONFLICT / UNMAPPED) */}
      {isScopeBlocked ? (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-3xl p-8 text-center space-y-3 shadow-xs">
          <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="text-lg font-black text-amber-950">
            {universalContext?.hasScopeConflict || universalContext?.scopeStatus === 'CONFLICT'
              ? 'Electoral Scope Conflict — Access Halted (Fail-Closed)'
              : 'Unmapped Electoral Scope — Verification Required'}
          </h2>
          <p className="text-xs text-amber-900 max-w-xl mx-auto font-medium leading-relaxed">
            {universalContext?.conflictDetails?.reason ||
              universalContext?.unmappedReason ||
              'Your account does not currently resolve cleanly to a single authoritative constituency or booth scope in PostgreSQL. No synthetic or fallback constituency records are loaded.'}
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-amber-300 rounded-xl text-[11px] font-bold text-amber-900">
            <span>Scope Status: {universalContext?.scopeStatus || 'UNMAPPED'}</span>
            {universalContext?.scopeLevel && <span>• Level: {universalContext.scopeLevel}</span>}
          </div>
        </div>
      ) : (
        <>
          {/* ===================================================================== */}
          {/* TAB 1: BOOTH PRAMUKH MANAGEMENT & PERFORMANCE INTELLIGENCE            */}
          {/* ===================================================================== */}
          {activeHubTab === 'pramukhs' && (
            <div className="space-y-6">
              {/* KPI Summary Strip */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Scoped Booths
                  </span>
                  <div className="text-2xl font-black text-slate-900 mt-1">
                    {pramukhSummary.totalBooths.toLocaleString()}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Authoritative master rows</p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    Assigned Pramukhs
                  </span>
                  <div className="text-2xl font-black text-emerald-700 mt-1">
                    {pramukhSummary.assignedCount}{' '}
                    <span className="text-xs font-bold text-emerald-600">
                      ({pramukhSummary.coveragePct}%)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Verified booth captains</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPramukhAssignmentFilter((prev) =>
                      prev === 'unassigned' ? 'all' : 'unassigned'
                    );
                    setPramukhPage(1);
                  }}
                  className={`text-left p-4 rounded-2xl border shadow-2xs transition-all cursor-pointer ${
                    pramukhSummary.unassignedCount > 0
                      ? 'bg-amber-50/70 border-amber-200 hover:bg-amber-50'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                    Unassigned Booths
                  </span>
                  <div className="text-2xl font-black text-amber-700 mt-1">
                    {pramukhSummary.unassignedCount}
                  </div>
                  <p className="text-[11px] text-amber-800/80 mt-0.5">
                    Click to filter coverage gaps
                  </p>
                </button>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Operational Reports
                  </span>
                  <div className="text-2xl font-black text-indigo-700 mt-1">
                    {pramukhSummary.reportedCount}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Booths with verified logs</p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Registered Electors
                  </span>
                  <div className="text-2xl font-black text-slate-900 mt-1">
                    {pramukhSummary.totalRegisteredElectors.toLocaleString()}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Authoritative roll sum</p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Verified Votes & Turnout
                  </span>
                  <div className="text-xl font-black text-slate-900 mt-1">
                    {pramukhSummary.totalVerifiedVotesCast !== null
                      ? `${pramukhSummary.totalVerifiedVotesCast.toLocaleString()} (${pramukhSummary.overallVerifiedTurnoutPct}%)`
                      : 'Unavailable'}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {pramukhSummary.totalVerifiedVotesCast !== null
                      ? 'From verified operational reports'
                      : 'No verified vote counts yet'}
                  </p>
                </div>
              </div>

          {/* Pramukh Management Table Container */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <BadgeCheck className="w-5 h-5 text-indigo-600" />
                  <span>Booth Pramukh Assignments & Operational Performance</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Strict verification: only designated Booth Pramukhs / Captains are counted. Formula: Turnout % = (Verified Votes Cast / Registered Electors) × 100.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
                  {[
                    { id: 'all', label: 'All Booths' },
                    { id: 'assigned', label: 'Assigned' },
                    { id: 'unassigned', label: 'Unassigned Gaps' }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setPramukhAssignmentFilter(tab.id);
                        setPramukhPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        pramukhAssignmentFilter === tab.id
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search booth, ward, Pramukh..."
                    value={pramukhSearchInput}
                    onChange={(e) => setPramukhSearchInput(e.target.value)}
                    className="pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={loadBoothPramukhIntelligence}
                  className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 cursor-pointer"
                  title="Refresh Booth Pramukh Data"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoadingPramukhs ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {pramukhError && (
              <div className="p-4 bg-rose-50 border-b border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{pramukhError}</span>
              </div>
            )}

            <div className="overflow-x-auto">
              {isLoadingPramukhs ? (
                <div className="py-14 text-center text-xs text-slate-500 font-medium">
                  Synchronizing Booth Pramukh records from PostgreSQL...
                </div>
              ) : pramukhRows.length === 0 ? (
                <div className="py-14 text-center text-xs text-slate-500 font-medium">
                  No polling booths match your authorized scope or filter criteria.
                </div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <th className="py-3 px-4">Authoritative Booth & Hierarchy</th>
                      <th className="py-3 px-4">Electors</th>
                      <th className="py-3 px-4">Assigned Booth Pramukh</th>
                      <th className="py-3 px-4">Verified Turnout & Readiness</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pramukhRows.map((row) => (
                      <tr key={row.booth_id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-mono text-[11px] font-black text-indigo-700">
                            {row.booth_code} • Booth #{row.booth_number}
                          </div>
                          <div className="font-bold text-slate-900 mt-0.5">{row.booth_name}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {(usesPcAc
                              ? [row.state_name, row.district_name, row.pc_name, row.ac_name, row.ward_name]
                              : [row.state_name, row.district_name, row.local_body_type, row.ward_name]
                            )
                              .filter(Boolean)
                              .join(' → ')}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">
                            {row.registered_electors.toLocaleString()}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {row.ingested_voters_count.toLocaleString()} DB roll rows
                          </div>
                          {row.panna_pramukh_count > 0 && (
                            <div className="text-[10px] font-semibold text-indigo-600">
                              {row.panna_pramukh_count} Panna Pramukh(s)
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          {row.is_assigned ? (
                            <div className="space-y-0.5">
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                <span>{row.pramukh_name}</span>
                                <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[9px] font-extrabold">
                                  {row.pramukh_is_verified ? 'Verified' : row.assignment_status}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-600">
                                {row.pramukh_designation || 'Booth Pramukh'}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {row.pramukh_phone || row.pramukh_email || 'No contact stored'}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Assigned: {formatDateTime(row.pramukh_assigned_at)}
                              </div>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-100 text-amber-900 rounded-lg font-extrabold text-[10px]">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>UNASSIGNED</span>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="space-y-1">
                            <div className="font-bold text-slate-900">
                              {row.turnout_percentage !== null
                                ? `${row.turnout_percentage}% (${row.verified_votes_cast.toLocaleString()} votes)`
                                : 'Turnout Unavailable'}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  row.data_verification_status === 'VERIFIED_REPORT'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : row.data_verification_status === 'OPERATIONAL_ISSUE_ONLY'
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {row.data_verification_status}
                              </span>
                              {row.latest_evm_status && (
                                <span className="text-[11px] font-semibold text-slate-700">
                                  • {row.latest_evm_status}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {row.latest_report_timestamp
                                ? `Last log: ${formatDateTime(row.latest_report_timestamp)} (${row.report_count} reports)`
                                : row.reporting_source}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            {canAssignPramukh && (
                              <button
                                type="button"
                                onClick={() => openAssignModal(row)}
                                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] rounded-lg flex items-center gap-1 cursor-pointer"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>{row.is_assigned ? 'Reassign' : 'Assign'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openReportModal(row)}
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg flex items-center gap-1 cursor-pointer"
                            >
                              <ClipboardCheck className="w-3.5 h-3.5" />
                              <span>Report</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openHistoryDrawer(row)}
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] rounded-lg flex items-center gap-1 cursor-pointer"
                            >
                              <History className="w-3.5 h-3.5" />
                              <span>Logs ({row.report_count})</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {pramukhTotalPages > 1 && (
              <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 bg-slate-50/50">
                <span>
                  Page <strong>{pramukhPage}</strong> of <strong>{pramukhTotalPages}</strong> (
                  {pramukhTotalRecords} booths)
                </span>
                <div className="space-x-2">
                  <button
                    type="button"
                    disabled={pramukhPage <= 1}
                    onClick={() => setPramukhPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={pramukhPage >= pramukhTotalPages}
                    onClick={() => setPramukhPage((p) => Math.min(pramukhTotalPages, p + 1))}
                    className="px-3 py-1 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Strictly Separated Reference Panels: Official Election Results vs Immutable Audit Trail */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Official Election Results & Historical Reference */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-indigo-600" />
                  <span>Official Election Results & Historical Reference</span>
                </h3>
                <span className="px-2.5 py-0.5 bg-slate-100 text-slate-600 font-bold text-[10px] rounded-md">
                  ECI / Constituencies Reference
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Strictly separated from live operational reports and predictions. No speculative seat win estimates are synthesized.
              </p>

              {historicalReference?.available ? (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Constituency:</span>
                    <strong className="text-slate-900">
                      {historicalReference.constituencyName} ({historicalReference.state})
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Previous Winner:</span>
                    <strong className="text-slate-900">
                      {historicalReference.pastWinnerName || 'Unavailable'} (
                      {historicalReference.pastWinnerParty || 'N/A'})
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Official Victory Margin:</span>
                    <strong className="text-slate-900">
                      {historicalReference.victoryMarginVotes != null
                        ? `${Number(historicalReference.victoryMarginVotes).toLocaleString()} votes (${historicalReference.victoryMarginPct ?? 'N/A'}%)`
                        : 'Unavailable'}
                    </strong>
                  </div>
                  <div className="text-[10px] text-slate-400 pt-1">
                    Source: {historicalReference.source}
                  </div>
                </div>
              ) : (
                <div className="p-5 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-center space-y-1.5">
                  <AlertCircle className="w-6 h-6 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">
                    {historicalReference?.message ||
                      'Official post-counting election results unavailable for this constituency.'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Post-counting totals will appear here only after authoritative ECI verification.
                  </p>
                </div>
              )}
            </div>

            {/* Immutable Assignment & Operational Audit Trail */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-600" />
                  <span>Booth Pramukh Audit History</span>
                </h3>
                <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 font-bold text-[10px] rounded-md border border-emerald-200">
                  Immutable Security Log
                </span>
              </div>
              {auditHistory.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-slate-100">
                  No Booth Pramukh assignment or operational report audit events recorded in this scope yet.
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {auditHistory.map((ev) => (
                    <div key={ev.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-[10px] font-black text-indigo-700">
                          {ev.action}
                        </span>
                        <span className="mx-1.5 text-slate-300">•</span>
                        <span className="font-bold text-slate-800">{ev.resource}</span>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          By {ev.user_email || ev.user_id} ({ev.role})
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {formatDateTime(ev.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: BOOTH CANVASSING RUN SHEET & SERVER-PAGINATED VOTER ROLL       */}
      {/* ===================================================================== */}
      {activeHubTab === 'canvassing' && (
        <div className="space-y-6">
          {/* Booth Combobox Selector, Verified Operational Telemetry & Real Panna Assignments */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Searchable Server-Paginated Booth Combobox Card */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  SELECT POLLING BOOTH
                </span>
                <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 font-bold text-[10px] rounded-lg border border-indigo-100">
                  {(boothTotalRecords || booths.length).toLocaleString()} Anchored Booths
                </span>
              </div>

              {/* Searchable Paginated Combobox */}
              <div ref={comboboxContainerRef} className="relative">
                <button
                  type="button"
                  role="combobox"
                  aria-expanded={isBoothComboboxOpen}
                  aria-haspopup="listbox"
                  aria-controls="polling-booth-combobox-listbox"
                  onClick={() => setIsBoothComboboxOpen((o) => !o)}
                  onKeyDown={handleComboboxKeyDown}
                  className="w-full px-3.5 py-3 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-2xl text-left flex items-center justify-between gap-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  <div className="min-w-0">
                    {currentBooth ? (
                      <>
                        <div className="font-mono text-[11px] font-black text-indigo-700 truncate">
                          {currentBooth.booth_code || currentBooth.code || currentBooth.id}
                          {currentBooth.booth_number ? ` • Booth #${currentBooth.booth_number}` : ''}
                        </div>
                        <div className="font-bold text-slate-900 text-xs truncate">
                          {currentBooth.name}
                        </div>
                      </>
                    ) : (
                      <span className="text-xs font-bold text-slate-500">
                        {isLoadingBooths ? 'Loading polling booths...' : 'Select polling booth...'}
                      </span>
                    )}
                  </div>
                  {isBoothComboboxOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>

                {isBoothComboboxOpen && (
                  <div className="absolute left-0 right-0 mt-2 z-40 bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
                    <div className="p-2.5 border-b border-slate-100 bg-slate-50">
                      <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                        <input
                          ref={comboboxSearchRef}
                          type="text"
                          value={boothSearchInput}
                          onChange={(e) => setBoothSearchInput(e.target.value)}
                          onKeyDown={handleComboboxKeyDown}
                          placeholder="Search booth #, code, name, building, ward..."
                          className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        {boothSearchInput && (
                          <button
                            type="button"
                            onClick={() => {
                              setBoothSearchInput('');
                              setBoothPage(1);
                            }}
                            className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            aria-label="Clear booth search"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <ul
                      id="polling-booth-combobox-listbox"
                      role="listbox"
                      className="max-h-64 overflow-y-auto divide-y divide-slate-100"
                    >
                      {isLoadingBooths ? (
                        <li className="py-8 text-center text-xs text-slate-500 font-medium">
                          Querying authoritative booths from PostgreSQL...
                        </li>
                      ) : booths.length === 0 ? (
                        <li className="py-8 text-center text-xs text-slate-500 font-medium">
                          No polling booths match "{boothSearchInput}".
                        </li>
                      ) : (
                        booths.map((b, idx) => {
                          const isSelected = String(b.id) === String(currentBooth?.id);
                          const isHighlighted = idx === highlightedBoothIndex;
                          return (
                            <li
                              key={b.id}
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => selectBoothFromCombobox(b)}
                              onMouseEnter={() => setHighlightedBoothIndex(idx)}
                              className={`px-3.5 py-2.5 cursor-pointer flex items-start justify-between gap-2 text-xs transition-colors ${
                                isSelected
                                  ? 'bg-indigo-50/90 text-indigo-950'
                                  : isHighlighted
                                  ? 'bg-slate-50 text-slate-900'
                                  : 'bg-white text-slate-800 hover:bg-slate-50'
                              }`}
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="font-mono text-[10px] font-black text-indigo-700">
                                  {b.booth_code || b.code || b.id}
                                  {b.booth_number ? ` • Booth #${b.booth_number}` : ''}
                                </div>
                                <div className="font-bold truncate">{b.name}</div>
                                <div className="text-[10px] text-slate-500 truncate">
                                  {[
                                    b.building_name,
                                    b.ward_name || b.ward,
                                    usesPcAc ? b.ac_name : b.local_body_type
                                  ]
                                    .filter(Boolean)
                                    .join(' • ')}
                                </div>
                              </div>
                              <div className="text-right shrink-0 flex flex-col items-end gap-1">
                                <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-bold">
                                  {Number(b.total_voters || 0).toLocaleString()} Electors
                                </span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                              </div>
                            </li>
                          );
                        })
                      )}
                    </ul>

                    <div className="p-2.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-[11px] text-slate-600">
                      <span>
                        Page <strong>{boothPage}</strong> / <strong>{boothTotalPages}</strong> (
                        {boothTotalRecords.toLocaleString()} booths)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={boothPage <= 1 || isLoadingBooths}
                          onClick={(e) => {
                            e.stopPropagation();
                            setBoothPage((p) => Math.max(1, p - 1));
                          }}
                          className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg font-bold text-slate-700 disabled:opacity-40 cursor-pointer flex items-center gap-0.5"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" /> Prev
                        </button>
                        <button
                          type="button"
                          disabled={boothPage >= boothTotalPages || isLoadingBooths}
                          onClick={(e) => {
                            e.stopPropagation();
                            setBoothPage((p) => Math.min(boothTotalPages, p + 1));
                          }}
                          className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg font-bold text-slate-700 disabled:opacity-40 cursor-pointer flex items-center gap-0.5"
                        >
                          Next <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-100 space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 font-medium">
                    {usesPcAc ? 'Assembly / Ward:' : 'Local Body / Ward:'}
                  </span>
                  <strong className="text-slate-900 text-right">
                    {usesPcAc
                      ? currentBooth?.ac_name || currentBooth?.assembly_name || 'Unmapped'
                      : currentBooth?.local_body_type || 'Local Body'}{' '}
                    / {currentBooth?.ward_name || currentBooth?.ward || 'Unassigned'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Registered Electors (ECI Roll):</span>
                  <strong className="text-slate-900">
                    {(currentBooth?.total_voters ?? 0).toLocaleString()} Electors
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Ingested DB Roll Records:</span>
                  <strong className="text-emerald-700 font-bold">
                    {voterTotalRecords.toLocaleString()} Distinct Electors
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Contacted (Current Page):</span>
                  <strong className="text-slate-800">
                    {boothVoters.filter((v) => v.last_contacted_date).length} of {boothVoters.length}
                  </strong>
                </div>
              </div>
            </div>

            {/* Verified Operational Telemetry Card (Replaces Synthetic Turnout Simulation Slider) */}
            <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-950 p-5 rounded-3xl text-white border border-indigo-800 shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                    VERIFIED FIELD & ECI TELEMETRY
                  </span>
                  <h3 className="text-lg font-black text-white mt-0.5">
                    Operational Booth Metrics
                  </h3>
                </div>
                <span
                  className={`px-2.5 py-1 font-mono font-bold text-[10px] rounded-lg border ${
                    currentBoothPramukhRow?.data_verification_status === 'VERIFIED_REPORT'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  {currentBoothPramukhRow?.data_verification_status || 'MASTER_ROLL_ONLY'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
                  <span className="text-slate-400 block text-[10px] font-bold">
                    VERIFIED TURNOUT %
                  </span>
                  <strong className="text-2xl font-black text-emerald-400">
                    {currentBoothPramukhRow?.turnout_percentage != null
                      ? `${currentBoothPramukhRow.turnout_percentage}%`
                      : 'Unavailable'}
                  </strong>
                  <p className="text-[10px] text-slate-300 mt-0.5">
                    From field_booth_reports
                  </p>
                </div>
                <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
                  <span className="text-slate-400 block text-[10px] font-bold">
                    VERIFIED VOTES CAST
                  </span>
                  <strong className="text-2xl font-black text-indigo-200">
                    {currentBoothPramukhRow?.verified_votes_cast != null
                      ? currentBoothPramukhRow.verified_votes_cast.toLocaleString()
                      : 'Unavailable'}
                  </strong>
                  <p className="text-[10px] text-slate-300 mt-0.5">
                    of {(currentBooth?.total_voters ?? 0).toLocaleString()} registered
                  </p>
                </div>
              </div>

              <div className="p-3 bg-white/5 rounded-2xl border border-white/10 text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Assigned Booth Pramukh:</span>
                  <strong className="text-white">
                    {currentBoothPramukhRow?.is_assigned
                      ? currentBoothPramukhRow.pramukh_name
                      : 'Unassigned'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Official ECI Margin:</span>
                  <strong className="text-indigo-200">
                    {historicalReference?.available && historicalReference?.victoryMarginVotes != null
                      ? `${Number(historicalReference.victoryMarginVotes).toLocaleString()} votes`
                      : 'Unavailable'}
                  </strong>
                </div>
              </div>
            </div>

            {/* Verified Panna Pramukh & Booth Team Card (Real Database Query — Zero Fake Page Slicing) */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex justify-between items-center gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    VERIFIED PANNA ASSIGNMENTS
                  </span>
                  <h3 className="text-base font-black text-slate-900 mt-0.5 flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-blue-600" />
                    Booth Team & Panna Pramukhs
                  </h3>
                </div>
                <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 shrink-0">
                  {pannaAssignments.length} Panna • {boothTeamMembers.length} Team
                </span>
              </div>

              {isLoadingPanna ? (
                <div className="py-6 text-center text-xs text-slate-500 font-medium">
                  Querying scoped Panna assignments from PostgreSQL...
                </div>
              ) : pannaAssignments.length > 0 ? (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {pannaAssignments.map((p) => (
                    <div
                      key={p.id}
                      className="p-2.5 rounded-xl border bg-emerald-50/70 border-emerald-200 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-black text-emerald-900">
                          Panna #{p.panna_number}
                        </span>
                        <span className="mx-1.5 text-emerald-400">•</span>
                        <span className="font-bold text-slate-800">{p.name}</span>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-700">
                        {p.phone || p.status || 'Active'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-slate-500 font-medium bg-slate-50 rounded-2xl border border-dashed border-slate-200 px-3">
                  No verified Panna Pramukh assignments recorded for this polling booth in PostgreSQL.
                  {boothTeamMembers.length > 0 && (
                    <div className="mt-1.5 text-[11px] font-bold text-indigo-700">
                      {boothTeamMembers.length} verified Booth Team member(s) attached.
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-between items-center text-[11px] text-slate-500 font-medium pt-2 border-t border-slate-100">
                <span className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                  Verified team records
                </span>
                <span className="text-xs text-slate-400">scoped_team_members / volunteers</span>
              </div>
            </div>
          </div>

          {/* Visual Telemetry */}
          {boothVoters.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-indigo-600" />
                    <span>Demographic Cohort Distribution</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Age cohort breakdown computed from verified voter roll records on this page.
                  </p>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={demographicRadar}>
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis
                        dataKey="subject"
                        tick={{ fill: '#475569', fontSize: 11, fontWeight: 'bold' }}
                      />
                      <PolarRadiusAxis
                        angle={30}
                        domain={[0, 100]}
                        tick={{ fill: '#94a3b8', fontSize: 10 }}
                      />
                      <Radar
                        name="Cohort Share %"
                        dataKey="value"
                        stroke="#6366f1"
                        fill="#6366f1"
                        fillOpacity={0.4}
                      />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <Flame className="w-5 h-5 text-amber-500" />
                    <span>Constituent Priority Issues</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Primary civic issues recorded during doorstep voter interactions.
                  </p>
                </div>
                {issueDistribution.length > 0 ? (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={issueDistribution}
                        layout="vertical"
                        margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                        <XAxis type="number" tick={{ fontSize: 11 }} />
                        <YAxis
                          dataKey="name"
                          type="category"
                          tick={{ fontSize: 11, fontWeight: 'bold' }}
                          width={120}
                        />
                        <Tooltip />
                        <Bar dataKey="count" radius={[0, 8, 8, 0]}>
                          {issueDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-xs text-slate-500 font-medium">
                    No civic issue tags recorded for this booth yet.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Voter Run Sheet Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Footprints className="w-5 h-5 text-indigo-600" />
                  <span>
                    Doorstep Canvassing Run Sheet ({voterTotalRecords.toLocaleString()} Distinct Ingested Electors)
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Authoritative voter records for {currentBooth?.name || 'selected polling booth'}.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setCanvassMode('ALL')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      canvassMode === 'ALL'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    All Voters
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanvassMode('PERSUASION')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      canvassMode === 'PERSUASION'
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Persuasion
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanvassMode('GOTV')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      canvassMode === 'GOTV'
                        ? 'bg-white text-emerald-700 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    GOTV Supporters
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanvassMode('FIRST_TIME')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      canvassMode === 'FIRST_TIME'
                        ? 'bg-white text-amber-700 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    First-Time (18-23)
                  </button>
                </div>

                {/* 50 / 100 Server-Side Page Size Toggle */}
                <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
                  {[50, 100].map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setVoterLimit(size);
                        setVoterPage(1);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                        voterLimit === size
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {size}/pg
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search voter, EPIC #..."
                    value={voterSearchInput}
                    onChange={(e) => setVoterSearchInput(e.target.value)}
                    className="pl-9 pr-3.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              {isLoadingVoters ? (
                <div className="py-16 text-center text-xs text-slate-500 font-medium">
                  Synchronizing voter run sheet from PostgreSQL...
                </div>
              ) : runSheetVoters.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-500 font-medium">
                  No voter records match the selected filter for this polling booth in PostgreSQL.
                </div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <th className="py-3 px-4">Serial / EPIC</th>
                      <th className="py-3 px-4">Constituent Profile</th>
                      <th className="py-3 px-4">Locality / Address</th>
                      <th className="py-3 px-4">Sentiment</th>
                      <th className="py-3 px-4">Primary Issue</th>
                      <th className="py-3 px-4">Ward / Unit</th>
                      <th className="py-3 px-4 text-right">Contact Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {runSheetVoters.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">#{v.serialNo}</div>
                          <div className="font-mono text-[10px] text-indigo-600 font-bold">
                            {v.epicNo}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            {v.name}
                            {v.isFirstTime && (
                              <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[9px] font-black">
                                1st Time
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {v.age ? `${v.age} Yrs` : ''} {v.gender ? `• ${v.gender}` : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-700">{v.houseNo}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-md text-[10px] font-black ${
                              v.sentiment.toLowerCase().includes('support') ||
                              v.sentiment.toLowerCase().includes('favorable')
                                ? 'bg-emerald-100 text-emerald-800'
                                : v.sentiment.toLowerCase().includes('oppo')
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {v.sentiment}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-medium">{v.primaryIssue}</td>
                        <td className="py-3.5 px-4 font-bold text-slate-800">{v.wardLabel}</td>
                        <td className="py-3.5 px-4 text-right">
                          <span
                            className={`px-2.5 py-1 rounded-md text-[10px] font-bold ${
                              v.contactStatus === 'Contacted'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {v.contactStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {voterTotalRecords > 0 && (
              <div className="p-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50/50">
                <span>
                  Page <strong>{voterPage}</strong> of <strong>{voterTotalPages}</strong> (
                  {voterTotalRecords.toLocaleString()} total matched • {voterLimit} per page)
                </span>
                <div className="space-x-2">
                  <button
                    type="button"
                    disabled={voterPage <= 1 || isLoadingVoters}
                    onClick={() => setVoterPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg font-bold text-slate-700 disabled:opacity-40 cursor-pointer shadow-2xs"
                  >
                    Previous Voters
                  </button>
                  <button
                    type="button"
                    disabled={voterPage >= voterTotalPages || isLoadingVoters}
                    onClick={() => setVoterPage((p) => Math.min(voterTotalPages, p + 1))}
                    className="px-3 py-1 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg font-bold text-slate-700 disabled:opacity-40 cursor-pointer shadow-2xs"
                  >
                    Next Voters
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
        </>
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: ASSIGN / REASSIGN BOOTH PRAMUKH                              */}
      {/* ===================================================================== */}
      {assignModalBooth && canAssignPramukh && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-black text-base flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-indigo-400" />
                  <span>
                    {assignModalBooth.is_assigned
                      ? 'Reassign Booth Pramukh'
                      : 'Assign Verified Booth Pramukh'}
                  </span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {assignModalBooth.booth_code} — {assignModalBooth.booth_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalBooth(null)}
                className="p-1.5 hover:bg-white/10 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="flex bg-slate-100 p-1 rounded-xl font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setAssignMode('existing');
                    setDuplicateConflict(null);
                  }}
                  disabled={eligibleVolunteers.length === 0}
                  className={`flex-1 py-2 rounded-lg transition-all cursor-pointer disabled:opacity-40 ${
                    assignMode === 'existing' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Promote Scoped Team Member ({eligibleVolunteers.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAssignMode('new');
                    setDuplicateConflict(null);
                  }}
                  className={`flex-1 py-2 rounded-lg transition-all cursor-pointer ${
                    assignMode === 'new' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Register New Booth Pramukh
                </button>
              </div>

              {assignMode === 'existing' ? (
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    Select Verified Team Member in Campaign Scope
                  </label>
                  <select
                    value={selectedVolunteerId}
                    onChange={(e) => setSelectedVolunteerId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                  >
                    <option value="">-- Choose team member --</option>
                    {eligibleVolunteers.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.designation || v.role}) {v.phone ? `• ${v.phone}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      value={assignName}
                      onChange={(e) => setAssignName(e.target.value)}
                      placeholder="e.g. Gurpreet Singh"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Mobile Phone</label>
                      <input
                        type="text"
                        value={assignPhone}
                        onChange={(e) => setAssignPhone(e.target.value)}
                        placeholder="+91 98..."
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                      <input
                        type="email"
                        value={assignEmail}
                        onChange={(e) => setAssignEmail(e.target.value)}
                        placeholder="pramukh@campaign.in"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                      />
                    </div>
                  </div>
                </div>
              )}

              {assignModalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-bold">
                  {assignModalError}
                </div>
              )}

              {duplicateConflict && (
                <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl space-y-2">
                  <p className="font-bold text-amber-950">
                    Duplicate Assignment Prevented: {duplicateConflict.name} is currently active on{' '}
                    {assignModalBooth.booth_code}.
                  </p>
                  <button
                    type="button"
                    disabled={isSubmittingAssign}
                    onClick={() => handleAssignSubmit(true)}
                    className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-lg cursor-pointer"
                  >
                    Confirm Reassignment (Replace Existing Pramukh)
                  </button>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAssignModalBooth(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                {!duplicateConflict && (
                  <button
                    type="button"
                    disabled={isSubmittingAssign}
                    onClick={() => handleAssignSubmit(false)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingAssign ? 'Saving...' : 'Assign Booth Pramukh'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: SUBMIT BOOTH OPERATIONAL REPORT (NON-PARTISAN)               */}
      {/* ===================================================================== */}
      {reportModalBooth && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 bg-emerald-950 text-white flex items-center justify-between">
              <div>
                <h3 className="font-black text-base flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-emerald-400" />
                  <span>Submit Immutable Booth Operational Report</span>
                </h3>
                <p className="text-xs text-emerald-200 mt-0.5">
                  {reportModalBooth.booth_code} — {reportModalBooth.booth_name} (
                  {reportModalBooth.registered_electors.toLocaleString()} Registered Electors)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportModalBooth(null)}
                className="p-1.5 hover:bg-white/10 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="p-5 space-y-3.5 text-xs">
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 font-medium">
                Operational reporting captures booth readiness, accessibility, civic assistance, and verified aggregate vote counts only. Political preference collection is disabled.
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Booth Readiness</label>
                  <select
                    value={reportReadiness}
                    onChange={(e) => setReportReadiness(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="Operational">Operational & Smooth</option>
                    <option value="Queue Congestion">Queue Congestion</option>
                    <option value="Polling Delayed">Polling Delayed</option>
                    <option value="EVM/VVPAT Issue">EVM / VVPAT Maintenance</option>
                    <option value="Poll Closed">Poll Closed / Final Count</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Report Category</label>
                  <select
                    value={reportIncidentType}
                    onChange={(e) => setReportIncidentType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="Booth Readiness Check">Booth Readiness Check</option>
                    <option value="Turnout Verification">Verified Turnout Update</option>
                    <option value="Accessibility & Queue">Accessibility & Queue</option>
                    <option value="Missing Facility">Missing Booth Facility</option>
                    <option value="Civic Assistance">Voter Assistance / Civic Complaint</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Queue & Accessibility
                  </label>
                  <select
                    value={reportQueueStatus}
                    onChange={(e) => setReportQueueStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="Normal">Normal Queue (&lt;15 min)</option>
                    <option value="Moderate Queue">Moderate Queue (15-30 min)</option>
                    <option value="Heavy Queue">Heavy Queue (&gt;30 min)</option>
                    <option value="Senior/PWD Assistance Active">Senior / PWD Assistance Active</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Missing Facilities</label>
                  <select
                    value={reportMissingFacility}
                    onChange={(e) => setReportMissingFacility(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="None">All Facilities Available</option>
                    <option value="Drinking Water">Drinking Water</option>
                    <option value="Wheelchair / Ramp">Wheelchair / Ramp</option>
                    <option value="Shade / Shelter">Shade / Waiting Shelter</option>
                    <option value="Electricity / Lighting">Electricity / Lighting</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Verified Aggregate Votes Cast (Optional)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="0"
                    max={reportModalBooth.registered_electors || undefined}
                    value={reportVotesCast}
                    onChange={(e) => setReportVotesCast(e.target.value)}
                    placeholder={`0 to ${reportModalBooth.registered_electors}`}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                  <span className="px-3 py-2 bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold rounded-xl shrink-0">
                    {previewTurnoutPct !== null
                      ? `Computed Turnout: ${previewTurnoutPct}%`
                      : 'Leave blank for status-only log'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Voter Assistance & Civic Notes
                </label>
                <textarea
                  rows="3"
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  placeholder="Describe queue assistance, senior citizen support, or civic complaints resolved..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>

              {reportModalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-bold">
                  {reportModalError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReportModalBooth(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReport}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingReport ? 'Recording...' : 'Submit Immutable Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: BOOTH OPERATIONAL REPORTS & AUDIT LOGS DRAWER                */}
      {/* ===================================================================== */}
      {historyDrawerBooth && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-black text-base flex items-center gap-2">
                  <History className="w-5 h-5 text-indigo-400" />
                  <span>Booth Operational Reports & Audit Trail</span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {historyDrawerBooth.booth_code} — {historyDrawerBooth.booth_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryDrawerBooth(null)}
                className="p-1.5 hover:bg-white/10 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              {isLoadingDrawer ? (
                <div className="py-12 text-center text-slate-500">
                  Loading immutable reports & audit history...
                </div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px]">
                      Operational Reports ({drawerReports.length})
                    </h4>
                    {drawerReports.length === 0 ? (
                      <div className="p-4 bg-slate-50 rounded-2xl text-slate-500 border border-slate-100">
                        No operational reports submitted for this booth yet.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {drawerReports.map((rep) => (
                          <div
                            key={rep.id}
                            className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1"
                          >
                            <div className="flex justify-between font-bold text-slate-900">
                              <span>
                                {rep.incident_type} • {rep.evm_status}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {formatDateTime(rep.created_at)}
                              </span>
                            </div>
                            <p className="text-slate-700">{rep.notes}</p>
                            <div className="text-[11px] text-slate-500 flex justify-between pt-1">
                              <span>Reported by: {rep.observer_name}</span>
                              {rep.turnout_pct != null && (
                                <strong className="text-emerald-700">
                                  Verified Turnout: {rep.turnout_pct}%
                                </strong>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px]">
                      Security Audit Events ({drawerAudits.length})
                    </h4>
                    {drawerAudits.length === 0 ? (
                      <div className="p-4 bg-slate-50 rounded-2xl text-slate-500 border border-slate-100">
                        No audit events logged for this booth yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl px-3">
                        {drawerAudits.map((a) => (
                          <div key={a.id} className="py-2.5 flex justify-between gap-2">
                            <div>
                              <span className="font-mono font-bold text-indigo-700">{a.action}</span>
                              <div className="text-[11px] text-slate-500">
                                {a.user_email || a.user_id} ({a.role})
                              </div>
                            </div>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {formatDateTime(a.timestamp)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BoothCanvassingIntelligence;
