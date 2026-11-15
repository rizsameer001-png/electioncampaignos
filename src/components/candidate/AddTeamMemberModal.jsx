import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  UserPlus,
  Mail,
  Phone,
  Shield,
  MapPin,
  Building,
  CheckSquare,
  Users,
  AlertCircle,
  Copy,
  Check,
  Sparkles,
  Send,
  Layers,
  Award,
  Key,
  GitBranch,
  Compass,
  CheckCircle2,
  ChevronRight,
  Info,
  FileSpreadsheet
} from 'lucide-react';
import {
  EXPANDED_DESIGNATION_MASTER,
  FIELD_SCOPE_LEVELS,
  getDesignationDetails
} from '../../data/teamHierarchyMaster.js';

export const AddTeamMemberModal = ({
  isOpen,
  onClose,
  candidate,
  defaultRole = 'volunteer', // 'campaign_manager' | 'coordinator' | 'booth_incharge' | 'volunteer'
  isDirectAddDefault = true,
  activeManagers = [],
  onSubmit,
  onOpenBulkImport
}) => {
  // Onboarding Mode: 'direct' (instant active) | 'invite' (email invite token)
  const [mode, setMode] = useState(isDirectAddDefault ? 'direct' : 'invite');
  const [roleCategory, setRoleCategory] = useState(defaultRole === 'campaign_manager' ? 'campaign_manager' : 'volunteer');
  
  // Basic Personnel Info
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [emailConflictError, setEmailConflictError] = useState('');
  const [phoneConflictError, setPhoneConflictError] = useState('');
  const [isValidatingEmail, setIsValidatingEmail] = useState(false);
  const [isValidatingPhone, setIsValidatingPhone] = useState(false);
  const [tempPassword, setTempPassword] = useState(`Camp@${Math.floor(1000 + Math.random() * 9000)}`);

  // Form Submission & Operational UI State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successData, setSuccessData] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCreds, setCopiedCreds] = useState(false);

  const checkEmailUniqueness = async (emailVal) => {
    const clean = (emailVal || '').trim().toLowerCase();
    if (!clean) {
      setEmailConflictError('');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return;

    try {
      setIsValidatingEmail(true);
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token') || localStorage.getItem('campaign_os_token') || '';
      const res = await fetch('/api/volunteers/check-uniqueness', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ email: clean })
      });
      const data = await res.json();
      if (!res.ok || data.isUnique === false) {
        setEmailConflictError(data.error || 'This email address is already registered in the system.');
      } else {
        setEmailConflictError('');
      }
    } catch (e) {
      console.warn('Email uniqueness check note:', e);
    } finally {
      setIsValidatingEmail(false);
    }
  };

  const checkPhoneUniqueness = async (phoneVal) => {
    const clean = (phoneVal || '').replace(/\D/g, '');
    if (!clean || clean.length < 10) {
      setPhoneConflictError('');
      return;
    }

    try {
      setIsValidatingPhone(true);
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token') || localStorage.getItem('campaign_os_token') || '';
      const res = await fetch('/api/volunteers/check-uniqueness', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ phone: phoneVal.trim() })
      });
      const data = await res.json();
      if (!res.ok || data.isUnique === false) {
        setPhoneConflictError(data.error || 'This mobile number is already registered in the system.');
      } else {
        setPhoneConflictError('');
      }
    } catch (e) {
      console.warn('Phone uniqueness check note:', e);
    } finally {
      setIsValidatingPhone(false);
    }
  };

  // 1. Designation State (Dropdown)
  const [selectedDesignationId, setSelectedDesignationId] = useState('booth_pramukh');

  // 2. Canonical Geography State (Universal Electoral Data Hub: PC -> AC -> Ward -> Booth)
  const [canonicalPc, setCanonicalPc] = useState(null);
  const [canonicalAc, setCanonicalAc] = useState(null);
  const [availableWards, setAvailableWards] = useState([]);
  const [selectedWardId, setSelectedWardId] = useState('ALL_WARDS');
  const [availableBooths, setAvailableBooths] = useState([]);
  const [selectedBoothId, setSelectedBoothId] = useState('ALL_BOOTHS');
  const [pannaNumber, setPannaNumber] = useState('');
  const [isLoadingGeography, setIsLoadingGeography] = useState(false);

  // Check if candidate is an Assembly Candidate (locks PC and AC context)
  const isAssemblyCandidate = useMemo(() => {
    const et = String(candidate?.electionType || candidate?.election_type || '').toLowerCase();
    const ct = String(candidate?.constituencyType || '').toUpperCase();
    return et.includes('assembly') || et.includes('vidhan') || ct === 'AC' || true;
  }, [candidate]);

  // Reset form and success states on modal opening
  useEffect(() => {
    if (isOpen) {
      setSuccessData(null);
      setFormError('');
      setIsSubmitting(false);
      setName('');
      setEmail('');
      setPhone('');
      setEmailConflictError('');
      setPhoneConflictError('');
      setCopiedLink(false);
      setCopiedCreds(false);
    }
  }, [isOpen]);

  // Load Authoritative Geography from Universal Electoral Data Hub APIs
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const loadAuthoritativeGeography = async () => {
      setIsLoadingGeography(true);
      try {
        const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token');
        const headers = {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        };

        // 1. Resolve Authorized AC from database using candidate's verified acId or constituencyName
        const rawCandAcId = candidate?.acId || candidate?.ac_id || (/^\d+$/.test(String(candidate?.constituencyId || '')) ? candidate.constituencyId : '');
        const cleanConstQuery = (candidate?.acName || candidate?.assemblyConstituency || candidate?.constituencyName || '')
          .replace(/\s*\((AC|PC)-[^)]+\)\s*/gi, ' ')
          .replace(/\b(Assembly|Parliamentary|Constituency)\b/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const acQueryUrl = rawCandAcId
          ? `/api/electoral/acs?acId=${encodeURIComponent(rawCandAcId)}`
          : (cleanConstQuery ? `/api/electoral/acs?q=${encodeURIComponent(cleanConstQuery)}` : '/api/electoral/acs');
        const acRes = await fetch(acQueryUrl, { headers });
        const acData = await acRes.json();
        const resolvedAc = acData.data?.[0] || (rawCandAcId ? {
          id: parseInt(rawCandAcId, 10) || rawCandAcId,
          ac_number: candidate?.acNumber || '',
          ac_code: candidate?.constituencyId || '',
          name: cleanConstQuery || candidate?.constituencyName || 'Authorized Constituency',
          pc_id: candidate?.pcId || '',
          total_booths: 0,
          district_name: candidate?.districtName || '',
          pc_name: candidate?.pcName || ''
        } : null);

        if (isMounted) setCanonicalAc(resolvedAc);

        // 2. Resolve Canonical Parent PC from foreign key pc_id
        const targetPcId = resolvedAc?.pc_id || candidate?.pcId || candidate?.pc_id || '';
        const pcQuery = resolvedAc?.pc_name || candidate?.pcName || '';
        const pcRes = await fetch(pcQuery ? `/api/electoral/pcs?q=${encodeURIComponent(pcQuery)}` : '/api/electoral/pcs', { headers });
        const pcData = await pcRes.json();
        const matchedPc = (pcData.data || []).find(p => String(p.id) === String(targetPcId)) || pcData.data?.[0] || null;

        if (isMounted) setCanonicalPc(matchedPc);

        // 3. Load Canonical Wards for this AC from Universal Electoral Hub
        if (resolvedAc?.id) {
          const wardsRes = await fetch(`/api/electoral/wards?acId=${resolvedAc.id}`, { headers });
          const wardsData = await wardsRes.json();
          const wardsList = wardsData.data || [];
          if (isMounted) {
            setAvailableWards(wardsList);
            setSelectedWardId('ALL_WARDS');
          }

          // 4. Initial Polling Booths for this AC Segment
          const boothsRes = await fetch(`/api/electoral/booths?acId=${resolvedAc.id}`, { headers });
          const boothsData = await boothsRes.json();
          if (isMounted) {
            setAvailableBooths(boothsData.data || []);
            setSelectedBoothId('ALL_BOOTHS');
          }
        } else if (isMounted) {
          setAvailableWards([]);
          setAvailableBooths([]);
        }
      } catch (err) {
        console.error('Error fetching authoritative electoral geography:', err);
      } finally {
        if (isMounted) setIsLoadingGeography(false);
      }
    };

    loadAuthoritativeGeography();

    return () => {
      isMounted = false;
    };
  }, [isOpen, candidate]);

  // When Ward changes, dynamically load booths belonging strictly to that Ward
  const handleWardChange = async (newWardId) => {
    setSelectedWardId(newWardId);
    setSelectedBoothId('ALL_BOOTHS');
    setPannaNumber('');

    try {
      const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token');
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      };

      if (newWardId === 'ALL_WARDS') {
        if (canonicalAc?.id) {
          const boothsRes = await fetch(`/api/electoral/booths?acId=${canonicalAc.id}`, { headers });
          const boothsData = await boothsRes.json();
          setAvailableBooths(boothsData.data || []);
        } else {
          setAvailableBooths([]);
        }
      } else {
        const boothsRes = await fetch(`/api/electoral/booths?wardId=${newWardId}`, { headers });
        const boothsData = await boothsRes.json();
        setAvailableBooths(boothsData.data || []);
      }
    } catch (err) {
      console.warn('Failed to load booths for selected ward:', err);
    }
  };

  // Active Ward Object
  const currentWard = useMemo(() => {
    if (selectedWardId === 'ALL_WARDS') return null;
    return availableWards.find((w) => String(w.id) === String(selectedWardId)) || null;
  }, [availableWards, selectedWardId]);

  // Active Booth Object
  const currentBooth = useMemo(() => {
    if (selectedBoothId === 'ALL_BOOTHS') return null;
    return availableBooths.find((b) => String(b.id) === String(selectedBoothId)) || null;
  }, [availableBooths, selectedBoothId]);

  // 3. Reporting Line State & Filtered Superiors
  // Only cadres of Tier 1 (Apex/Campaign Manager) or Tier 2 (Functional Lead/Coordinator) can supervise
  const eligibleSuperiors = useMemo(() => {
    return (activeManagers || []).filter(mgr => {
      const tier = Number(mgr.tier_level || mgr.tierLevel) || 4;
      const role = (mgr.role || '').toLowerCase();
      const desig = (mgr.designation || '').toLowerCase();
      if (desig.includes('pramukh') || desig.includes('booth') || desig.includes('panna')) return false;
      return tier <= 2 || role === 'campaign_manager' || desig.includes('manager') || desig.includes('coordinator') || desig.includes('director') || desig.includes('strategist');
    });
  }, [activeManagers]);

  const defaultManager = eligibleSuperiors[0] || activeManagers[0];
  const [selectedManagerId, setSelectedManagerId] = useState(
    defaultManager?.id || defaultManager?.memberId || candidate?.id || 'cand-apex'
  );

  // Active Designation Object
  const currentDesignation = useMemo(() => {
    return (
      EXPANDED_DESIGNATION_MASTER.find((d) => d.id === selectedDesignationId) ||
      EXPANDED_DESIGNATION_MASTER[0]
    );
  }, [selectedDesignationId]);

  const selectedPermissions = useMemo(() => {
    return currentDesignation?.defaultPermissions || [
      'view_team',
      'assign_tasks',
      'review_tasks',
      'monitor_performance'
    ];
  }, [currentDesignation]);

  // Grouped Designations for cleanly structured dropdown
  const groupedDesignations = useMemo(() => {
    const groups = {};
    EXPANDED_DESIGNATION_MASTER.forEach((d) => {
      const category = d.category || 'General Field Cadre';
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(d);
    });
    return groups;
  }, []);

  // When Designation changes, auto-tune role category
  const handleDesignationChange = (desigId) => {
    setSelectedDesignationId(desigId);
    const desig = EXPANDED_DESIGNATION_MASTER.find((d) => d.id === desigId);
    if (!desig) return;

    if (desig.defaultRole === 'campaign_manager') {
      setRoleCategory('campaign_manager');
    } else {
      setRoleCategory('volunteer');
    }
  };

  // Active Superior Object
  const selectedSuperior = useMemo(() => {
    if (selectedManagerId === candidate?.id || selectedManagerId === 'cand-apex') {
      return {
        id: candidate?.id || 'cand-apex',
        name: candidate?.name || 'Z Basu',
        designation: 'Candidate (Apex Commander)',
        role: 'candidate'
      };
    }
    const found = eligibleSuperiors.find((m) => (m.id === selectedManagerId || m.memberId === selectedManagerId));
    return found || {
      id: candidate?.id || 'cand-apex',
      name: candidate?.name || 'Z Basu',
      designation: 'Candidate (Apex Commander)',
      role: 'candidate'
    };
  }, [selectedManagerId, eligibleSuperiors, candidate]);

  // Computed Canonical Scope Label
  const computedScopeSummary = useMemo(() => {
    const pcPart = canonicalPc ? `${canonicalPc.name} (PC-${canonicalPc.pc_number})` : (candidate?.pcName || 'Parliamentary Scope');
    const acPart = canonicalAc ? `${canonicalAc.name}${canonicalAc.ac_number ? ` (AC-${canonicalAc.ac_number})` : ''}` : (candidate?.constituencyName || 'Authorized Constituency');
    if (currentBooth) {
      const wardPart = currentWard ? `${currentWard.name} • ` : '';
      const pannaPart = pannaNumber.trim() ? ` • ${pannaNumber.trim()}` : '';
      return `${acPart} • ${wardPart}${currentBooth.name}${pannaPart}`;
    }
    if (currentWard) {
      return `${acPart} • ${currentWard.name} • All Ward Booths`;
    }
    return `${acPart} • All Polling Stations`;
  }, [canonicalPc, canonicalAc, currentWard, currentBooth, pannaNumber]);

  // Operational Scope Level Tag
  const computedScopeLevel = useMemo(() => {
    if (pannaNumber.trim()) return 'Panna';
    if (currentBooth) return 'Booth';
    if (currentWard) return 'Ward';
    return 'AC';
  }, [pannaNumber, currentBooth, currentWard]);

  // Form submission handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    // Strict Data Entry Validation
    if (!name.trim()) {
      setFormError('Full Name is required.');
      return;
    }
    if (name.trim().length < 2) {
      setFormError('Full Name must be at least 2 characters long.');
      return;
    }

    if (mode === 'invite' && !email.trim()) {
      setFormError('Valid Email Address is required to dispatch an official invitation.');
      return;
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email format (e.g. name@domain.com).');
      return;
    }

    setIsSubmitting(true);
    try {
      const isManager = currentDesignation.defaultRole === 'campaign_manager' || roleCategory === 'campaign_manager';
      const cleanEmail = email.trim()
        ? email.trim().toLowerCase()
        : `${name.toLowerCase().replace(/[^a-z0-9]/g, '.')}.${Date.now().toString().slice(-4)}@campaign.in`;

      const cleanPhone = phone.trim() || '+91 98765 00000';

      // Pre-submission server-side uniqueness check across all campaigns
      try {
        const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || 'jwt-system-token';
        const uRes = await fetch('/api/volunteers/check-uniqueness', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ email: cleanEmail, phone: cleanPhone })
        });
        const uData = await uRes.json();
        if (!uRes.ok || uData.isUnique === false) {
          setFormError(uData.error || 'Duplicate credentials detected across campaigns.');
          if (uData.field === 'email' || uData.conflict?.field === 'email') setEmailConflictError(uData.error);
          if (uData.field === 'phone' || uData.conflict?.field === 'phone') setPhoneConflictError(uData.error);
          setIsSubmitting(false);
          return;
        }
      } catch (errCheck) {
        console.warn('Pre-submission check note:', errCheck.message);
      }

      const payload = {
        role: isManager ? 'campaign_manager' : 'volunteer',
        isDirectAdd: mode === 'direct',
        name: name.trim(),
        email: cleanEmail,
        phone: cleanPhone,
        tempPassword: tempPassword,
        designation: currentDesignation.title,
        designationId: currentDesignation.id,
        scopeLevel: computedScopeLevel,
        // Canonical Scope metadata (PC -> AC -> Ward -> Booth)
        pcId: canonicalPc?.id || candidate?.pcId || null,
        pcCode: canonicalPc?.pc_code || null,
        pcName: canonicalPc ? `${canonicalPc.name} (PC-${canonicalPc.pc_number})` : (candidate?.pcName || ''),
        acId: canonicalAc?.id || candidate?.acId || null,
        acCode: canonicalAc?.ac_code || candidate?.constituencyId || null,
        acName: canonicalAc ? `${canonicalAc.name}${canonicalAc.ac_number ? ` (AC-${canonicalAc.ac_number})` : ''}` : (candidate?.constituencyName || ''),
        wardId: currentWard?.id || null,
        wardCode: currentWard?.ward_code || null,
        ward: currentWard ? currentWard.name : (canonicalAc ? `${canonicalAc.name} Segment` : `${candidate?.constituencyName || 'Constituency'} Segment`),
        assignedWards: currentWard ? [currentWard.name] : (availableWards.length > 0 ? availableWards.map(w => w.name) : ['All AC Wards']),
        assignedBoothId: currentBooth ? currentBooth.id : (selectedBoothId === 'ALL_BOOTHS' ? 'ALL_BOOTHS' : null),
        assignedBooth: currentBooth ? currentBooth.name : (selectedWardId !== 'ALL_WARDS' ? 'All Booths in Ward' : 'All Booths in Segment'),
        assignedBooths: currentBooth ? [currentBooth.name] : [],
        pannaNumber: pannaNumber.trim(),
        boothsCount: currentBooth ? 1 : (currentWard ? currentWard.booths_count || 0 : (canonicalAc?.total_booths || availableBooths.length || 0)),
        wardsCount: currentWard ? 1 : (availableWards.length || 0),
        assignedScope: computedScopeSummary,
        scope: computedScopeSummary,
        scopeLabel: computedScopeSummary,
        // Reporting Line Hierarchical metadata
        reportingManagerId: selectedSuperior.id || selectedSuperior.memberId,
        reportingManagerName: selectedSuperior.name,
        reportingRole: selectedSuperior.designation || selectedSuperior.role || 'Leadership',
        assignedManagerId: selectedSuperior.id || selectedSuperior.memberId,
        assignedManagerName: selectedSuperior.name,
        permissions: selectedPermissions,
        status: mode === 'direct' ? 'Active' : 'Invited'
      };

      const result = await onSubmit(payload);

      if (mode === 'invite') {
        const token =
          result?.invitationToken ||
          `inv-${btoa(`${result?.id || 'new'}:${candidate?.id || 'cand'}:${Date.now()}`)}`;
        setSuccessData({
          mode: 'invite',
          name: payload.name,
          email: payload.email,
          designation: payload.designation,
          scope: payload.scope,
          reportingManagerName: payload.reportingManagerName,
          link: `${window.location.origin}/join-campaign?token=${token}&candidate=${candidate?.id || 'candidate'}`
        });
      } else {
        setSuccessData({
          mode: 'direct',
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          tempPassword: payload.tempPassword,
          designation: payload.designation,
          scope: payload.scope,
          reportingManagerName: payload.reportingManagerName
        });
      }
    } catch (err) {
      setFormError(err.message || 'Failed to register team member. Please verify entries.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyLink = () => {
    if (successData?.link) {
      navigator.clipboard.writeText(successData.link);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleCopyCredentials = () => {
    if (successData) {
      const text = `Campaign HQ Access Credentials:\nName: ${successData.name}\nDesignation: ${successData.designation}\nOperational Scope: ${successData.scope}\nReporting Superior: ${successData.reportingManagerName}\nLogin: ${successData.email}\nTemporary Password: ${successData.tempPassword}\nPortal: ${window.location.origin}/login`;
      navigator.clipboard.writeText(text);
      setCopiedCreds(true);
      setTimeout(() => setCopiedCreds(false), 2500);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      id="add-team-member-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div
        id="add-team-member-modal-container"
        className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white shrink-0 border-b border-white/10">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 flex items-center justify-center border border-blue-400/30 text-amber-300">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  Centralized Add Team Member
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/30 text-blue-200 border border-blue-400/30">
                  Clean Data Entry
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Campaign Command: <span className="font-semibold text-white">{candidate?.name || 'Dr. Ananya Verma'}</span> • {candidate?.constituencyName || 'Varanasi'}
              </p>
            </div>
          </div>
          <button
            id="btn-close-add-member-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body / Success State */}
        {successData ? (
          <div className="p-8 text-center space-y-6 overflow-y-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-600">
              <Check className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-xl font-black text-slate-900">
                {successData.mode === 'direct'
                  ? 'Team Member Onboarded & Activated!'
                  : 'Campaign Invitation Generated & Ready!'}
              </h3>
              <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                <strong className="text-slate-900">{successData.name}</strong> has been assigned as{' '}
                <span className="font-bold text-blue-700">{successData.designation}</span> with direct reporting line established.
              </p>
            </div>

            {/* Scope & Reporting pill */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-2.5 max-w-lg mx-auto">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-500 uppercase tracking-wider">Assigned Operational Scope:</span>
                <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {computedScopeLevel} Level
                </span>
              </div>
              <div className="text-xs font-semibold text-slate-800 bg-white p-2.5 rounded-lg border border-slate-200">
                {successData.scope}
              </div>
              <div className="text-xs text-slate-600 pt-1 flex items-center space-x-1.5">
                <GitBranch className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>Reports to Superior: <strong className="text-slate-800">{successData.reportingManagerName}</strong></span>
              </div>
            </div>

            {successData.mode === 'direct' ? (
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 text-left space-y-3 max-w-lg mx-auto">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 uppercase tracking-wider flex items-center space-x-1.5">
                    <Key className="w-4 h-4 text-amber-600" />
                    <span>Active Credentials Generated</span>
                  </span>
                  <button
                    onClick={handleCopyCredentials}
                    className="flex items-center space-x-1 px-3 py-1 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-950 text-xs font-bold transition-colors cursor-pointer"
                  >
                    {copiedCreds ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCreds ? 'Copied' : 'Copy Credentials'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="bg-white p-2.5 rounded-lg border border-amber-200">
                    <span className="text-slate-400 font-sans block text-[10px] uppercase font-bold">Username / Email</span>
                    <span className="text-slate-800 font-semibold truncate block">{successData.email}</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-amber-200">
                    <span className="text-slate-400 font-sans block text-[10px] uppercase font-bold">Temporary Password</span>
                    <span className="text-amber-800 font-black">{successData.tempPassword}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 text-left space-y-2 max-w-lg mx-auto">
                <label className="text-xs font-bold text-blue-900 uppercase tracking-wider block">
                  Official Verification & Joining Link
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    readOnly
                    value={successData.link}
                    className="w-full text-xs font-mono bg-white border border-blue-200 rounded-lg px-3 py-2 text-slate-800 select-all"
                  />
                  <button
                    onClick={handleCopyLink}
                    className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold whitespace-nowrap shadow transition-colors cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedLink ? 'Copied Link' : 'Copy Link'}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t border-slate-200">
              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-md transition-colors cursor-pointer"
              >
                Done & Return to Team Roster
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
            {formError && (
              <div className="flex items-center space-x-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Workflow Mode Selector: Direct Add vs Invite */}
            {onOpenBulkImport && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-gradient-to-r from-amber-50 to-blue-50 border border-amber-200/80 text-xs">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-800 shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 block text-xs">
                      Adding multiple cadres at once?
                    </span>
                    <span className="text-[11px] text-slate-600 block">
                      Upload an Excel (.xlsx) or CSV file with automatic constituency & duplicate validation.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenBulkImport}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] shadow-xs transition-colors cursor-pointer whitespace-nowrap self-start sm:self-center"
                >
                  XLSX / CSV Bulk Import →
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
              <button
                type="button"
                id="btn-mode-direct"
                onClick={() => setMode('direct')}
                className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-lg text-xs font-bold transition-all ${
                  mode === 'direct'
                    ? 'bg-white text-emerald-800 shadow-sm border border-slate-200/80 font-black'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <CheckSquare className={`w-4 h-4 ${mode === 'direct' ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span>Direct Add (Immediate Active)</span>
              </button>

              <button
                type="button"
                id="btn-mode-invite"
                onClick={() => setMode('invite')}
                className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-lg text-xs font-bold transition-all ${
                  mode === 'invite'
                    ? 'bg-white text-blue-800 shadow-sm border border-slate-200/80 font-black'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Send className={`w-4 h-4 ${mode === 'invite' ? 'text-blue-600' : 'text-slate-400'}`} />
                <span>Send Official Invitation (Verification)</span>
              </button>
            </div>

            {/* Section 1: Personnel Information */}
            <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                  <Users className="w-4 h-4 text-blue-600" />
                  <span>1. Personnel Credentials & Designation</span>
                </h3>
                <span className="text-[11px] text-slate-500 font-medium">* Required for clean records</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="input-member-name"
                    type="text"
                    required
                    placeholder="e.g. Ramesh Chandra Mishra"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Mobile Phone <span className="text-slate-400 font-normal">(Calling & WhatsApp)</span></span>
                    {isValidatingPhone && <span className="text-[10px] text-blue-600 animate-pulse">Checking uniqueness...</span>}
                  </label>
                  <div className="relative">
                    <input
                      id="input-member-phone"
                      type="text"
                      placeholder="+91 98765 43210"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (phoneConflictError) setPhoneConflictError('');
                      }}
                      onBlur={() => checkPhoneUniqueness(phone)}
                      className={`w-full text-xs bg-white border rounded-lg px-3 py-2 text-slate-900 font-medium focus:outline-none focus:ring-2 ${
                        phoneConflictError ? 'border-red-500 focus:ring-red-400 bg-red-50/20' : 'border-slate-300 focus:ring-blue-500'
                      }`}
                    />
                  </div>
                  {phoneConflictError && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1 flex items-center gap-1">
                      <span>⚠️</span> {phoneConflictError}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Email Address {mode === 'invite' && <span className="text-red-500">*</span>}</span>
                    {isValidatingEmail && <span className="text-[10px] text-blue-600 animate-pulse">Checking uniqueness...</span>}
                  </label>
                  <input
                    id="input-member-email"
                    type="email"
                    placeholder="e.g. ramesh.mishra@campaign.in"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailConflictError) setEmailConflictError('');
                    }}
                    onBlur={() => checkEmailUniqueness(email)}
                    className={`w-full text-xs bg-white border rounded-lg px-3 py-2 text-slate-900 font-medium focus:outline-none focus:ring-2 ${
                      emailConflictError ? 'border-red-500 focus:ring-red-400 bg-red-50/20' : 'border-slate-300 focus:ring-blue-500'
                    }`}
                  />
                  {emailConflictError && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1 flex items-center gap-1">
                      <span>⚠️</span> {emailConflictError}
                    </p>
                  )}
                </div>
              </div>

              {/* Designation Field (Dropdown) */}
              <div className="pt-1">
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span className="flex items-center space-x-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-600" />
                    <span>Official Designation (Dropdown) <span className="text-red-500">*</span></span>
                  </span>
                  <span className="text-[11px] font-semibold text-blue-700">
                    Category: {currentDesignation.category} • Tier {currentDesignation.tierLevel}
                  </span>
                </label>

                <select
                  id="select-member-designation"
                  value={selectedDesignationId}
                  onChange={(e) => handleDesignationChange(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2.5 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                >
                  {Object.entries(groupedDesignations).map(([category, items]) => (
                    <optgroup key={category} label={category}>
                      {items.map((desig) => (
                        <option key={desig.id} value={desig.id}>
                          {desig.title} (Tier {desig.tierLevel})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>

                {currentDesignation.description && (
                  <div className="mt-1.5 flex items-start space-x-1.5 text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                    <Info className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-slate-800 font-semibold">{currentDesignation.title}:</strong>{' '}
                      {currentDesignation.description}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Section 2: Universal Electoral Hub Operational Scope (PC -> AC -> Ward -> Booth) */}
            <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                  <Compass className="w-4 h-4 text-emerald-600" />
                  <span>2. Operational Scope (Universal Electoral Data Hub: PC → AC → Ward → Booth)</span>
                </h3>
                <div className="flex items-center space-x-2">
                  {isLoadingGeography && (
                    <span className="text-[10px] text-blue-600 font-semibold animate-pulse">Syncing Hub...</span>
                  )}
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {computedScopeLevel} Scope
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* 1. Parliamentary Constituency (PC) - Derived Canonical Parent Context */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center space-x-1">
                    <Building className="w-3 h-3 text-slate-500" />
                    <span>Parliamentary (PC) <span className="text-red-500">*</span></span>
                  </label>
                  <select
                    id="select-scope-pc"
                    value={canonicalPc?.id || ''}
                    disabled
                    className="w-full text-xs bg-slate-100 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-semibold cursor-not-allowed"
                  >
                    <option value={canonicalPc?.id || ''}>
                      {canonicalPc ? `${canonicalPc.name} (PC-${canonicalPc.pc_number})` : (candidate?.pcName || 'Parliamentary Scope')}
                    </option>
                  </select>
                  <span className="text-[10px] text-slate-500 mt-0.5 block truncate">
                    {canonicalPc ? `${Number(canonicalPc.total_electors || 0).toLocaleString('en-IN')} electors • ${canonicalPc.total_acs || 1} ACs` : 'Parent PC Scope'}
                  </span>
                </div>

                {/* 2. Assembly Constituency (AC) - Candidate's Authorized AC */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center space-x-1">
                    <MapPin className="w-3 h-3 text-slate-500" />
                    <span>Assembly Segment (AC) <span className="text-red-500">*</span></span>
                  </label>
                  <select
                    id="select-scope-ac"
                    value={canonicalAc?.id || ''}
                    disabled={isAssemblyCandidate}
                    className="w-full text-xs bg-slate-100 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-semibold cursor-not-allowed"
                  >
                    <option value={canonicalAc?.id || ''}>
                      {canonicalAc ? `${canonicalAc.name}${canonicalAc.ac_number ? ` (AC-${canonicalAc.ac_number})` : ''}` : (candidate?.constituencyName || 'Authorized Constituency')}
                    </option>
                  </select>
                  <span className="text-[10px] text-slate-500 mt-0.5 block truncate">
                    {canonicalAc ? `${canonicalAc.total_booths || availableBooths.length || 0} polling booths • ${canonicalAc.district_name || candidate?.districtName || 'Constituency District'}` : 'Authorized AC Segment'}
                  </span>
                </div>

                {/* 3. Ward Selector (Canonical Electoral Wards) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center space-x-1">
                    <Layers className="w-3 h-3 text-amber-600" />
                    <span>Ward <span className="text-red-500">*</span></span>
                  </label>
                  <select
                    id="select-scope-ward"
                    value={selectedWardId}
                    onChange={(e) => handleWardChange(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                  >
                    <option value="ALL_WARDS">All Wards in this AC Segment</option>
                    {availableWards.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.ward_code})
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-slate-500 mt-0.5 block truncate">
                    {currentWard
                      ? `${currentWard.booths_count || 0} booths • ${Number(currentWard.total_voters || 0).toLocaleString('en-IN')} voters`
                      : `${availableWards.length} canonical wards in AC`}
                  </span>
                </div>

                {/* 4. Polling Station / Booth Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center space-x-1">
                    <Award className="w-3 h-3 text-slate-500" />
                    <span>Polling Station / Booth <span className="text-red-500">*</span></span>
                  </label>
                  <select
                    id="select-scope-booth"
                    value={selectedBoothId}
                    onChange={(e) => setSelectedBoothId(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                  >
                    <option value="ALL_BOOTHS">
                      {selectedWardId !== 'ALL_WARDS' ? 'All Booths in selected Ward' : 'All Booths in this AC Segment'}
                    </option>
                    {availableBooths.map((booth) => (
                      <option key={booth.id} value={booth.id}>
                        {booth.name} ({booth.booth_code || `BTH-${booth.booth_number}`})
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-slate-500 mt-0.5 block truncate">
                    {currentBooth
                      ? `${Number(currentBooth.total_voters || 0).toLocaleString('en-IN')} voters • BLO: ${currentBooth.blo_name || 'Assigned'}`
                      : `${availableBooths.length} polling stations in scope`}
                  </span>
                </div>
              </div>

              {/* Optional Panna / Voter Roll Page field when a specific Booth is selected */}
              {selectedBoothId !== 'ALL_BOOTHS' && currentBooth && (
                <div className="pt-2 border-t border-slate-200/80 flex items-center gap-3">
                  <div className="w-full sm:w-1/2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Panna / Electoral Roll Page (Optional for Panna Pramukh)
                    </label>
                    <input
                      id="input-member-panna"
                      type="text"
                      placeholder="e.g. Panna #1 (Voters 1-30)"
                      value={pannaNumber}
                      onChange={(e) => setPannaNumber(e.target.value)}
                      className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div className="hidden sm:block text-[11px] text-slate-500 pt-4">
                    Assigned to <strong className="text-slate-700">{currentBooth.name}</strong> ({currentWard ? currentWard.name : (currentBooth.ward_name || 'Ward Scope')})
                  </div>
                </div>
              )}

              {/* Visual Breadcrumb of Authoritative Hierarchy */}
              <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-400 font-bold uppercase text-[10px]">Active Scope Path:</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold border border-slate-200">
                  {canonicalPc ? `${canonicalPc.name} (PC-${canonicalPc.pc_number})` : (candidate?.pcName || 'Parliamentary Scope')}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold border border-blue-200">
                  {canonicalAc ? `${canonicalAc.name}${canonicalAc.ac_number ? ` (AC-${canonicalAc.ac_number})` : ''}` : (candidate?.constituencyName || 'Authorized Constituency')}
                </span>
                {selectedWardId !== 'ALL_WARDS' && currentWard && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-bold border border-amber-200">
                      {currentWard.name}
                    </span>
                  </>
                )}
                {selectedBoothId !== 'ALL_BOOTHS' && currentBooth && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
                      {currentBooth.name}
                    </span>
                  </>
                )}
                {pannaNumber.trim() && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-800 font-bold border border-purple-200">
                      {pannaNumber.trim()}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Section 3: Reporting Line Assignment */}
            <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                  <GitBranch className="w-4 h-4 text-indigo-600" />
                  <span>3. Reporting Line Assignment (Chain of Command)</span>
                </h3>
                <span className="text-[11px] font-bold text-indigo-700">
                  Hierarchy Integrity Enforced
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Select Reporting Superior <span className="text-red-500">*</span>
                </label>
                <select
                  id="select-reporting-manager"
                  value={selectedManagerId}
                  onChange={(e) => setSelectedManagerId(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2.5 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                >
                  <optgroup label="Apex Authority">
                    <option value={candidate?.id || 'cand-apex'}>
                      {candidate?.name || 'Z Basu'} — Candidate (Apex Commander)
                    </option>
                  </optgroup>

                  {eligibleSuperiors.length > 0 && (
                    <optgroup label="Active Campaign Managers & Leadership">
                      {eligibleSuperiors.map((mgr) => (
                        <option key={mgr.id || mgr.memberId} value={mgr.id || mgr.memberId}>
                          {mgr.name} — {mgr.designation || 'Campaign Manager'} ({mgr.assignedScope || 'Scoped Area'})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              {/* Hierarchy chain card */}
              <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-black text-xs">
                    {selectedSuperior.name.charAt(0)}
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase font-bold block">Direct Superior</span>
                    <span className="font-bold text-slate-800">{selectedSuperior.name}</span>
                    <span className="text-slate-500 text-[11px] ml-1.5">({selectedSuperior.designation})</span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-bold">
                  Reports to Chain
                </span>
              </div>
            </div>

            {/* Clean Data Entry Summary Box */}
            <div className="bg-slate-900 text-white rounded-xl p-4 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-amber-400 uppercase tracking-wider text-[11px] flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Clean Record Verification Summary</span>
                </span>
                <span className="text-slate-400 text-[10px]">Review before assigning</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700">
                  <span className="text-slate-400 text-[10px] block">Personnel & Role:</span>
                  <span className="font-bold text-white text-xs">{name || '(Enter Name)'}</span>
                  <span className="text-blue-300 block text-[11px] font-medium mt-0.5">
                    {currentDesignation.title}
                  </span>
                </div>

                <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700">
                  <span className="text-slate-400 text-[10px] block">Nested Operational Scope:</span>
                  <span className="font-semibold text-emerald-300 text-xs block truncate">
                    {computedScopeSummary}
                  </span>
                  <span className="text-slate-300 text-[11px] block mt-0.5">
                    Reports to: <strong className="text-white">{selectedSuperior.name}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <button
                type="button"
                id="btn-cancel-add-member"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                id="btn-submit-add-member"
                disabled={isSubmitting}
                className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 text-white text-xs font-black shadow-lg shadow-blue-500/20 disabled:opacity-50 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <Sparkles className="w-4 h-4 animate-spin" />
                ) : mode === 'direct' ? (
                  <CheckSquare className="w-4 h-4 text-emerald-300" />
                ) : (
                  <Send className="w-4 h-4 text-amber-300" />
                )}
                <span>
                  {isSubmitting
                    ? 'Validating & Saving...'
                    : mode === 'direct'
                    ? '+ Add & Activate Member Directly'
                    : 'Dispatch Official Campaign Invitation'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddTeamMemberModal;
