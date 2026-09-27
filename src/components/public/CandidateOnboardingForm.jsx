import React, { useState, useEffect, useMemo } from 'react';
import {
  User,
  Phone,
  Mail,
  Building,
  Vote,
  MapPin,
  CheckSquare,
  Sparkles,
  Send,
  CheckCircle2,
  DollarSign,
  Users,
  MessageSquare,
  X,
  ArrowRight,
  ShieldCheck,
  FileText,
  Upload,
  Layers,
  ChevronDown,
  Search,
  Flag,
  Landmark,
  TreePine,
  HelpCircle,
  Clock,
  Database,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { DatabaseDiagnosticModal } from '../diagnostics/DatabaseDiagnosticModal.jsx';
import { pushCandidateToDatabase } from '../../services/diagnosticService.js';
import { electoralHubService } from '../../services/electoralHubService.js';
import {
  validateEmail,
  validateIndianMobile,
  formatIndianMobile,
  checkEmailUniqueness,
  checkMobileUniqueness,
  validateContactAndUniqueness
} from '../../utils/validationUtils.js';
import SymbolUploadPicker from '../common/SymbolUploadPicker.jsx';
import { DEFAULT_INDEPENDENT_SYMBOL } from '../../data/eciSymbols.js';

export const CandidateOnboardingForm = ({
  initialElectionType = '',
  initialTier = 'Premium',
  onClose,
  onSuccess
}) => {
  const { logAudit, registerCandidate, addSystemNotification, allUsers } = useAuth();
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [leadRecord, setLeadRecord] = useState(null);
  const [uploadedAsset, setUploadedAsset] = useState(null);
  const [contactErrors, setContactErrors] = useState({});
  const [submissionError, setSubmissionError] = useState('');
  
  // Explicit DB Cloud Sync States: 'idle' | 'syncing' | 'success' | 'failed' | 'unauthorized' | 'empty'
  const [cloudSyncState, setCloudSyncState] = useState('idle');
  const [cloudSyncError, setCloudSyncError] = useState(null);

  // Normalize initial election type without hardcoded fallback
  const normalizeInitialType = (val) => {
    if (!val) return '';
    return val;
  };

  // Master Data Cache & Dynamic Options
  const [electionTypesList, setElectionTypesList] = useState([]);
  const [isLoadingElectionTypes, setIsLoadingElectionTypes] = useState(false);
  const [electionTypesError, setElectionTypesError] = useState(null);

  const [statesList, setStatesList] = useState([]);
  const [districtsList, setDistrictsList] = useState([]);
  const [pcsList, setPcsList] = useState([]);
  const [acsList, setAcsList] = useState([]);
  const [municipalBodiesList, setMunicipalBodiesList] = useState([]);
  const [wardsList, setWardsList] = useState([]);
  const [blocksList, setBlocksList] = useState([]);
  const [localBodiesList, setLocalBodiesList] = useState([]);
  const [partiesList, setPartiesList] = useState([]);

  const [isLoadingGeography, setIsLoadingGeography] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Personal
    name: '',
    phone: '',
    whatsapp: '',
    email: '',

    // Step 2: Election Info
    electionType: normalizeInitialType(initialElectionType),
    stateId: '',
    stateName: '',
    
    // Lok Sabha
    parliamentaryConstituencyId: '',
    parliamentaryConstituencyName: '',

    // Vidhan Sabha
    assemblyConstituencyId: '',
    assemblyConstituencyName: '',

    // Municipal / Ward
    districtId: '',
    districtName: '',
    municipalBodyType: 'All', // 'Municipal Corporation' | 'Municipality / Nagar Parishad' | 'Town Panchayat / Nagar Panchayat' | 'All'
    municipalBodyId: '',
    municipalBodyName: '',
    wardId: '',
    wardName: '',

    // Panchayat / Zilla Parishad
    blockId: '',
    blockName: '',
    localBodyTier: 'Zilla Parishad Constituency', // 'Zilla Parishad Constituency' | 'Block Panchayat / Panchayat Samiti' | 'Gram Panchayat / Village Ward'
    localBodyId: '',
    localBodyName: '',

    // Affiliation
    affiliationType: 'party', // 'party' | 'independent'
    partyId: '',
    partyName: '',
    partyCode: '',
    independentSymbolChoice: DEFAULT_INDEPENDENT_SYMBOL.name,
    independentSymbolName: DEFAULT_INDEPENDENT_SYMBOL.name,
    independentSymbolLogo: DEFAULT_INDEPENDENT_SYMBOL.symbolUrl,

    candidateType: 'Challenger', // Incumbent, Challenger, First-timer
    budgetRange: initialTier === 'Basic' ? '₹ 5L - 25L' : initialTier === 'War Room' ? '₹ 1Cr+' : '₹ 25L - 1Cr',
    year: '2026',
    volunteerCount: '100-500',
    socialMediaPresence: 'Moderate (5k - 25k followers)',

    // Services Required (Multi-select)
    selectedServices: ['Social Media', 'Booth Management', 'WhatsApp', 'AI Campaign'],

    // Step 3: Strategy Context
    mainIssue: 'Urban Sanitation & Traffic Infrastructure',
    opponent: 'Incumbent Party Candidate',
    specialNotes: 'Require immediate booth mapping and multi-lingual AI speech generation for rallies.'
  });

  // Load States, Parties, and Election Types from Universal Electoral Geography Hub on mount
  useEffect(() => {
    let isMounted = true;
    async function loadInitialMasters() {
      setIsLoadingElectionTypes(true);
      setElectionTypesError(null);
      try {
        const [statesRes, partiesRes, typesRes] = await Promise.allSettled([
          electoralHubService.getStates(),
          electoralHubService.getParties(),
          electoralHubService.getElectionTypes()
        ]);

        if (isMounted) {
          if (typesRes.status === 'fulfilled' && typesRes.value?.success && Array.isArray(typesRes.value.data) && typesRes.value.data.length > 0) {
            setElectionTypesList(typesRes.value.data);
            setFormData(prev => {
              if (!prev.electionType && typesRes.value.data[0]) {
                const first = typesRes.value.data[0];
                return { ...prev, electionType: first.id || first.name || first.label };
              }
              return prev;
            });
          } else {
            setElectionTypesList([]);
            setElectionTypesError('Unable to load election types: Universal Electoral Geography Hub data unavailable.');
          }

          if (statesRes.status === 'fulfilled' && statesRes.value?.data) {
            const states = statesRes.value.data;
            setStatesList(states);
            const defaultState = states.find(s => s.name === 'Bihar') || states.find(s => s.name === 'Uttar Pradesh') || states[0];
            if (defaultState) {
              setFormData(prev => ({
                ...prev,
                stateId: prev.stateId || defaultState.id,
                stateName: prev.stateName || defaultState.name
              }));
            }
          }

          if (partiesRes.status === 'fulfilled' && partiesRes.value?.data) {
            setPartiesList(partiesRes.value.data);
          }
        }
      } catch (err) {
        console.warn('Initial master data load warning:', err);
        if (isMounted) {
          setElectionTypesError('Unable to load election types: Failed to connect to Universal Electoral Geography Hub.');
        }
      } finally {
        if (isMounted) setIsLoadingElectionTypes(false);
      }
    }

    loadInitialMasters();
    return () => { isMounted = false; };
  }, []);

  const handleRetryElectionTypes = async () => {
    setIsLoadingElectionTypes(true);
    setElectionTypesError(null);
    try {
      const res = await electoralHubService.getElectionTypes();
      if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
        setElectionTypesList(res.data);
        setFormData(prev => {
          if (!prev.electionType && res.data[0]) {
            const first = res.data[0];
            return { ...prev, electionType: first.id || first.name || first.label };
          }
          return prev;
        });
      } else {
        setElectionTypesList([]);
        setElectionTypesError('Unable to load election types: Hub table returned empty dataset.');
      }
    } catch (err) {
      setElectionTypesError('Unable to load election types: Network error connecting to Hub.');
    } finally {
      setIsLoadingElectionTypes(false);
    }
  };

  // Fetch subordinate geography when state, electionType, district, municipalBody, or block changes
  useEffect(() => {
    let isMounted = true;
    async function updateGeography() {
      if (!formData.stateId) return;
      setIsLoadingGeography(true);

      try {
        const { electionType, stateId, districtId, municipalBodyId, municipalBodyType, blockId, localBodyTier } = formData;
        const lowerType = (electionType || '').toLowerCase();

        if (lowerType.includes('lok') || lowerType.includes('parliament')) {
          const pcsRes = await electoralHubService.getPCs(stateId).catch(() => ({ data: [] }));
          if (isMounted && pcsRes?.data) {
            setPcsList(pcsRes.data);
            if (pcsRes.data.length > 0 && !pcsRes.data.some(p => p.id === formData.parliamentaryConstituencyId)) {
              setFormData(prev => ({
                ...prev,
                parliamentaryConstituencyId: pcsRes.data[0].id,
                parliamentaryConstituencyName: pcsRes.data[0].name
              }));
            }
          }
        } else if (lowerType.includes('vidhan') || lowerType.includes('assembly')) {
          const acsRes = await electoralHubService.getACs({ stateId }).catch(() => ({ data: [] }));
          if (isMounted && acsRes?.data) {
            setAcsList(acsRes.data);
            if (acsRes.data.length > 0 && !acsRes.data.some(a => a.id === formData.assemblyConstituencyId)) {
              setFormData(prev => ({
                ...prev,
                assemblyConstituencyId: acsRes.data[0].id,
                assemblyConstituencyName: acsRes.data[0].name
              }));
            }
          }
        } else if (lowerType.includes('muni') || lowerType.includes('ward') || lowerType.includes('corporation')) {
          // 1. Fetch Districts
          const distRes = await electoralHubService.getDistricts(stateId).catch(() => ({ data: [] }));
          if (isMounted && distRes?.data) {
            setDistrictsList(distRes.data);
            const activeDistId = districtId || distRes.data[0]?.id;
            
            if (activeDistId) {
              // 2. Fetch Municipal Bodies
              const mbParams = { stateId, districtId: activeDistId };
              if (municipalBodyType && municipalBodyType !== 'All') {
                mbParams.bodyType = municipalBodyType;
              }
              const mbRes = await electoralHubService.getMunicipalBodies(mbParams).catch(() => ({ data: [] }));
              if (isMounted && mbRes?.data) {
                setMunicipalBodiesList(mbRes.data);
                const activeMbId = municipalBodyId || mbRes.data[0]?.id;

                // 3. Fetch Wards
                if (activeMbId) {
                  const wardsRes = await electoralHubService.getWards({ districtId: activeDistId, municipalBodyId: activeMbId }).catch(() => ({ data: [] }));
                  if (isMounted && wardsRes?.data) {
                    setWardsList(wardsRes.data);
                  }
                }
              }
            }
          }
        } else if (lowerType.includes('panchayat') || lowerType.includes('zilla') || lowerType.includes('gram') || lowerType.includes('block')) {
          // 1. Fetch Districts
          const distRes = await electoralHubService.getDistricts(stateId).catch(() => ({ data: [] }));
          if (isMounted && distRes?.data) {
            setDistrictsList(distRes.data);
            const activeDistId = districtId || distRes.data[0]?.id;

            if (activeDistId) {
              // 2. Fetch Blocks
              const blkRes = await electoralHubService.getBlocks({ stateId, districtId: activeDistId }).catch(() => ({ data: [] }));
              if (isMounted && blkRes?.data) {
                setBlocksList(blkRes.data);
                const activeBlkId = blockId || blkRes.data[0]?.id;

                // 3. Fetch Local Bodies
                const lbParams = { stateId, districtId: activeDistId, blockId: activeBlkId };
                if (localBodyTier) {
                  lbParams.bodyType = localBodyTier;
                }
                const lbRes = await electoralHubService.getLocalBodies(lbParams).catch(() => ({ data: [] }));
                if (isMounted && lbRes?.data) {
                  setLocalBodiesList(lbRes.data);
                }
              }
            }
          }
        }
      } catch (err) {
        console.warn('Geography cascading error:', err);
      } finally {
        if (isMounted) setIsLoadingGeography(false);
      }
    }

    updateGeography();
    return () => { isMounted = false; };
  }, [
    formData.electionType,
    formData.stateId,
    formData.districtId,
    formData.municipalBodyId,
    formData.municipalBodyType,
    formData.blockId,
    formData.localBodyTier
  ]);

  // Handle State Change & Cascade Auto-Clear
  const handleStateChange = (stateId) => {
    const st = statesList.find(s => s.id === stateId);
    setFormData(prev => ({
      ...prev,
      stateId,
      stateName: st ? st.name : stateId,
      // Clear downstream fields
      parliamentaryConstituencyId: '',
      parliamentaryConstituencyName: '',
      assemblyConstituencyId: '',
      assemblyConstituencyName: '',
      districtId: '',
      districtName: '',
      municipalBodyId: '',
      municipalBodyName: '',
      wardId: '',
      wardName: '',
      blockId: '',
      blockName: '',
      localBodyId: '',
      localBodyName: ''
    }));
  };

  // Handle Election Type Change
  const handleElectionTypeChange = (electionType) => {
    setFormData(prev => ({
      ...prev,
      electionType,
      parliamentaryConstituencyId: '',
      parliamentaryConstituencyName: '',
      assemblyConstituencyId: '',
      assemblyConstituencyName: '',
      districtId: '',
      districtName: '',
      municipalBodyId: '',
      municipalBodyName: '',
      wardId: '',
      wardName: '',
      blockId: '',
      blockName: '',
      localBodyId: '',
      localBodyName: ''
    }));
  };

  // Handle District Change
  const handleDistrictChange = (districtId) => {
    const dist = districtsList.find(d => d.id === districtId);
    setFormData(prev => ({
      ...prev,
      districtId,
      districtName: dist ? dist.name : districtId,
      municipalBodyId: '',
      municipalBodyName: '',
      wardId: '',
      wardName: '',
      blockId: '',
      blockName: '',
      localBodyId: '',
      localBodyName: ''
    }));
  };

  // File Upload
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      alert('File size exceeds 10MB limit.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setUploadedAsset({
        name: file.name,
        sizeKb: Math.round(file.size / 1024),
        type: file.type,
        dataUrl: event.target.result
      });
    };
    reader.readAsDataURL(file);
  };

  // Services Config
  const availableServices = [
    { id: 'Social Media', label: 'Social Media Management & Ads', icon: '📱' },
    { id: 'Survey', label: 'Door-to-Door Voter Survey', icon: '📋' },
    { id: 'Booth Management', label: 'Polling Booth Management & Captains', icon: '📍' },
    { id: 'WhatsApp', label: 'WhatsApp Community Broadcasts', icon: '💬' },
    { id: 'Calling', label: 'Tele-calling & IVR Outreach', icon: '📞' },
    { id: 'Video', label: 'Video Production & Reels', icon: '🎥' },
    { id: 'War Room', label: 'Physical War Room Command Center', icon: '🏰' },
    { id: 'AI Campaign', label: 'AI Speech & Manifesto Generator', icon: '⚡' }
  ];

  const handleServiceToggle = (serviceId) => {
    setFormData(prev => {
      const exists = prev.selectedServices.includes(serviceId);
      if (exists) {
        return { ...prev, selectedServices: prev.selectedServices.filter(s => s !== serviceId) };
      } else {
        return { ...prev, selectedServices: [...prev.selectedServices, serviceId] };
      }
    });
  };

  // Derive Normalized Primary Constituency Name for Lead summary & CRM
  const derivedConstituency = useMemo(() => {
    const { electionType } = formData;
    if (electionType === 'Lok Sabha (Parliament)') {
      return formData.parliamentaryConstituencyName || 'Lok Sabha Constituency';
    }
    if (electionType === 'Vidhan Sabha (Assembly)') {
      return formData.assemblyConstituencyName || 'Assembly Constituency';
    }
    if (electionType === 'Municipal / Ward') {
      return `${formData.wardName || 'Ward'} (${formData.municipalBodyName || 'Municipal Body'}, ${formData.districtName || 'District'})`;
    }
    if (electionType === 'Panchayat / Zilla Parishad') {
      return `${formData.localBodyName || 'Panchayat / Zilla Constituency'} (${formData.blockName || 'Block'}, ${formData.districtName || 'District'})`;
    }
    return formData.assemblyConstituencyName || formData.stateName;
  }, [formData]);

  // Derive Resolved Party / Affiliation Label
  const derivedAffiliationLabel = useMemo(() => {
    if (formData.affiliationType === 'independent') {
      return `Independent (Symbol: ${formData.independentSymbolChoice || 'Free Choice'})`;
    }
    return formData.partyName || 'Party Affiliated';
  }, [formData.affiliationType, formData.partyName, formData.independentSymbolChoice]);

  // Contact Validation Helpers
  const handleEmailChange = (val) => {
    setFormData(prev => ({ ...prev, email: val }));
    setSubmissionError('');
    if (!val) {
      setContactErrors(prev => ({ ...prev, email: 'Email address is required.' }));
      return;
    }
    const valRes = validateEmail(val, true);
    if (!valRes.isValid) {
      setContactErrors(prev => ({ ...prev, email: valRes.error }));
      return;
    }
    const uniqueRes = checkEmailUniqueness(val, allUsers);
    if (!uniqueRes.isUnique) {
      setContactErrors(prev => ({ ...prev, email: uniqueRes.error }));
    } else {
      setContactErrors(prev => ({ ...prev, email: null }));
    }
  };

  const handlePhoneChange = (val) => {
    setFormData(prev => ({ ...prev, phone: val }));
    setSubmissionError('');
    if (!val) {
      setContactErrors(prev => ({ ...prev, phone: 'Mobile phone number is required.' }));
      return;
    }
    const valRes = validateIndianMobile(val, true);
    if (!valRes.isValid) {
      setContactErrors(prev => ({ ...prev, phone: valRes.error }));
      return;
    }
    const uniqueRes = checkMobileUniqueness(val, allUsers);
    if (!uniqueRes.isUnique) {
      setContactErrors(prev => ({ ...prev, phone: uniqueRes.error }));
    } else {
      setContactErrors(prev => ({ ...prev, phone: null }));
    }
  };

  const handlePhoneBlur = () => {
    if (formData.phone) {
      const formatted = formatIndianMobile(formData.phone);
      if (formatted && formatted !== formData.phone) {
        setFormData(prev => ({ ...prev, phone: formatted }));
      }
    }
  };

  const handleWhatsappChange = (val) => {
    setFormData(prev => ({ ...prev, whatsapp: val }));
    if (!val) {
      setContactErrors(prev => ({ ...prev, whatsapp: null }));
      return;
    }
    const valRes = validateIndianMobile(val, false);
    if (!valRes.isValid) {
      setContactErrors(prev => ({ ...prev, whatsapp: valRes.error }));
    } else {
      const uniqueRes = checkMobileUniqueness(val, allUsers);
      if (!uniqueRes.isUnique) {
        setContactErrors(prev => ({ ...prev, whatsapp: uniqueRes.error }));
      } else {
        setContactErrors(prev => ({ ...prev, whatsapp: null }));
      }
    }
  };

  const handleValidateStep1 = () => {
    setSubmissionError('');
    if (!formData.name.trim()) {
      setContactErrors(prev => ({ ...prev, name: 'Please enter candidate full name.' }));
      return false;
    }

    const validationRes = validateContactAndUniqueness({
      email: formData.email,
      phone: formData.phone,
      userPool: allUsers,
      isEmailRequired: true,
      isPhoneRequired: true
    });

    let whatsappErr = null;
    if (formData.whatsapp) {
      const waVal = validateIndianMobile(formData.whatsapp, false);
      if (!waVal.isValid) {
        whatsappErr = waVal.error;
      } else {
        const waUnique = checkMobileUniqueness(formData.whatsapp, allUsers);
        if (!waUnique.isUnique) {
          whatsappErr = waUnique.error;
        }
      }
    }

    if (!validationRes.isValid || whatsappErr) {
      setContactErrors({
        ...validationRes.errors,
        whatsapp: whatsappErr
      });
      return false;
    }

    setContactErrors({});
    return true;
  };

  // Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmissionError('');

    // Pre-flight contact and uniqueness validation
    const validationRes = validateContactAndUniqueness({
      email: formData.email,
      phone: formData.phone,
      userPool: allUsers,
      isEmailRequired: true,
      isPhoneRequired: true
    });

    if (!validationRes.isValid) {
      setContactErrors(validationRes.errors);
      setSubmissionError(validationRes.errors.email || validationRes.errors.phone || 'Please resolve validation errors in Step 1.');
      setStep(1);
      return;
    }

    const cleanEmail = validationRes.cleanEmail;
    const formattedPhone = validationRes.formattedPhone || formatIndianMobile(formData.phone);

    const newLead = {
      id: `ld_onb_${Date.now()}`,
      name: formData.name || 'Anonymous Candidate',
      email: cleanEmail,
      phone: formattedPhone,
      whatsapp: formData.whatsapp ? formatIndianMobile(formData.whatsapp) : formattedPhone,
      
      // Election Geography Specs
      electionType: formData.electionType,
      stateId: formData.stateId,
      state: formData.stateName,
      constituency: derivedConstituency,
      constituencyName: derivedConstituency,
      
      // Level specific specs
      parliamentaryConstituencyId: formData.parliamentaryConstituencyId,
      parliamentaryConstituency: formData.parliamentaryConstituencyName,
      assemblyConstituencyId: formData.assemblyConstituencyId,
      assemblyConstituency: formData.assemblyConstituencyName,
      districtId: formData.districtId,
      district: formData.districtName,
      municipalBodyType: formData.municipalBodyType,
      municipalBodyId: formData.municipalBodyId,
      municipalBody: formData.municipalBodyName,
      wardId: formData.wardId,
      ward: formData.wardName,
      blockId: formData.blockId,
      block: formData.blockName,
      localBodyTier: formData.localBodyTier,
      localBodyId: formData.localBodyId,
      localBody: formData.localBodyName,

      // Affiliation
      affiliationType: formData.affiliationType,
      partyId: formData.partyId,
      party: formData.affiliationType === 'independent' ? 'Independent' : (formData.partyName || derivedAffiliationLabel),
      partyName: formData.affiliationType === 'independent' ? 'Independent' : (formData.partyName || derivedAffiliationLabel),
      partyCode: formData.partyCode,
      isIndependent: formData.affiliationType === 'independent',
      symbol: formData.affiliationType === 'independent' 
        ? (formData.independentSymbolChoice || formData.independentSymbolName || 'Free Symbol')
        : (formData.partySymbolName || 'Party Symbol'),
      symbolName: formData.affiliationType === 'independent' 
        ? (formData.independentSymbolChoice || formData.independentSymbolName || 'Free Symbol')
        : (formData.partySymbolName || 'Party Symbol'),
      symbolUrl: formData.affiliationType === 'independent'
        ? (formData.independentSymbolLogo || '')
        : (formData.partySymbolUrl || ''),
      independentSymbolName: formData.independentSymbolName || formData.independentSymbolChoice || '',
      independentSymbolLogo: formData.independentSymbolLogo || '',
      submittedDocuments: uploadedAsset ? [{ name: uploadedAsset.name, sizeKb: uploadedAsset.sizeKb, type: uploadedAsset.type }] : [],
      dossierData: {
        notes: formData.specialNotes || '',
        mainIssue: formData.mainIssue || '',
        opponent: formData.opponent || '',
        budgetRange: formData.budgetRange || '',
        candidateType: formData.candidateType || '',
        volunteerCount: formData.volunteerCount || '',
        socialMediaPresence: formData.socialMediaPresence || '',
        selectedServices: formData.selectedServices || [],
        geography: {
          state: formData.stateName,
          pc: formData.parliamentaryConstituencyName,
          ac: formData.assemblyConstituencyName,
          district: formData.districtName,
          municipalBody: formData.municipalBodyName,
          ward: formData.wardName,
          block: formData.blockName,
          localBody: formData.localBodyName
        }
      },

      candidateType: formData.candidateType,
      budgetRange: formData.budgetRange,
      year: formData.year,
      volunteerCount: formData.volunteerCount,
      socialMediaPresence: formData.socialMediaPresence,
      selectedServices: formData.selectedServices,
      mainIssue: formData.mainIssue,
      opponent: formData.opponent,
      notes: formData.specialNotes,
      uploadedAsset: uploadedAsset ? { name: uploadedAsset.name, sizeKb: uploadedAsset.sizeKb, type: uploadedAsset.type } : null,
      source: 'Candidate Onboarding Form',
      status: 'pending_approval',
      autoTags: [
        `State:${formData.stateName || 'All'}`,
        `Type:${formData.electionType}`,
        `Affiliation:${formData.affiliationType === 'independent' ? 'IND' : (formData.partyCode || 'Party')}`,
        `Budget:${formData.budgetRange}`,
        `Services:${formData.selectedServices.length}`
      ],
      createdAt: new Date().toISOString()
    };

    // Register Candidate in AuthContext & Users Directory
    if (registerCandidate) {
      try {
        const regRes = await registerCandidate(newLead);
        if (regRes && !regRes.success) {
          setSubmissionError(regRes.message || 'Registration failed due to duplicate or invalid credentials.');
          setStep(1);
          return;
        }
      } catch (err) {
        console.warn('Could not register candidate account:', err);
        setSubmissionError(err.message || 'Error creating candidate account.');
        return;
      }
    }

    // Store in localStorage for CRM integration with deduplication
    try {
      const savedLeads = JSON.parse(localStorage.getItem('campaign_os_crm_leads') || '[]');
      const filteredLeads = savedLeads.filter(l => 
        (l.email || '').toLowerCase().trim() !== (newLead.email || '').toLowerCase().trim() &&
        (l.phone || '').replace(/\D/g, '') !== (newLead.phone || '').replace(/\D/g, '')
      );
      localStorage.setItem('campaign_os_crm_leads', JSON.stringify([newLead, ...filteredLeads]));
    } catch (err) {
      console.warn('Could not save lead to CRM localStorage:', err);
    }

    // Trigger Direct Cloud DB Push with explicit state management
    triggerCloudDbSync(newLead);

    // Global Custom Event Dispatch for instant cross-tab & cross-component sync
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('campaign_os_candidate_submitted', { detail: newLead }));
      window.dispatchEvent(new CustomEvent('campaign_os_users_updated'));
    }

    if (logAudit) {
      logAudit(formData.email || 'guest', 'candidate', 'ONBOARDING_LEAD_SUBMITTED');
    }

    setLeadRecord(newLead);
    setSubmitted(true);

    if (onSuccess) {
      try {
        onSuccess(newLead);
      } catch (err) {
        console.warn('onSuccess callback handled safely:', err);
      }
    }
  };

  const triggerCloudDbSync = async (targetLead) => {
    const leadToSync = targetLead || leadRecord;
    if (!leadToSync) {
      setCloudSyncState('empty');
      return;
    }

    setCloudSyncState('syncing');
    setCloudSyncError(null);

    try {
      const res = await pushCandidateToDatabase({
        name: leadToSync.name || 'Anonymous Candidate',
        email: leadToSync.email,
        phone: leadToSync.phone,
        constituency: leadToSync.assemblyConstituency || leadToSync.parliamentaryConstituency || leadToSync.constituency || 'Varanasi',
        state: leadToSync.state || 'Uttar Pradesh',
        party: leadToSync.party || 'Independent',
        role: 'candidate',
        status: 'pending_approval',
        electionType: leadToSync.electionType || formData.electionType
      });

      if (res && res.success) {
        setCloudSyncState('success');
        setCloudSyncError(null);
        leadToSync.syncedToCloud = true;
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('campaign_os_users_updated'));
        }
      } else if (res?.statusCode === 401 || res?.errorCode === 'UNAUTHORIZED') {
        setCloudSyncState('unauthorized');
        setCloudSyncError(res?.error || 'Authorization required for cloud database synchronization.');
      } else {
        setCloudSyncState('failed');
        setCloudSyncError(res?.error || res?.resolutionGuide || 'Failed to sync with PostgreSQL cloud database.');
      }
    } catch (err) {
      setCloudSyncState('failed');
      setCloudSyncError(err?.message || 'Network failure communicating with cloud database.');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-w-2xl w-full mx-auto text-slate-800">
      {/* Header Bar */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-amber-600 text-white p-4 sm:p-5 relative">
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-black/20 hover:bg-black/40 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center space-x-1.5 text-amber-300 text-[11px] font-extrabold uppercase tracking-widest mb-0.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Electoral Victory Engine 2026</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black leading-tight">Candidate Campaign Onboarding</h2>
        <p className="text-[11px] sm:text-xs text-blue-100 mt-0.5 font-medium">
          Fill out requirements to receive a customized AI war room proposal & constituency blueprint.
        </p>

        {/* Multi-step indicator */}
        {!submitted && (
          <div className="flex items-center space-x-1.5 sm:space-x-2 mt-3 pt-2.5 border-t border-white/20 text-[11px] font-bold">
            <button
              onClick={() => setStep(1)}
              className={`px-2.5 py-0.5 rounded-full transition-all ${
                step === 1 ? 'bg-white text-blue-900 shadow-xs' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              1. Personal
            </button>
            <span className="text-white/40">→</span>
            <button
              onClick={() => setStep(2)}
              className={`px-2.5 py-0.5 rounded-full transition-all ${
                step === 2 ? 'bg-white text-blue-900 shadow-xs' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              2. Election & Services
            </button>
            <span className="text-white/40">→</span>
            <button
              onClick={() => setStep(3)}
              className={`px-2.5 py-0.5 rounded-full transition-all ${
                step === 3 ? 'bg-white text-blue-900 shadow-xs' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              3. Strategy Context
            </button>
          </div>
        )}
      </div>

      {/* Form Content */}
      <div className="p-4 sm:p-5">
        {submitted ? (
          <div className="text-center py-4 space-y-4 animate-in fade-in zoom-in-95 duration-300">
            <div className="w-12 h-12 rounded-full bg-emerald-100 border-2 border-emerald-500 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                Lead CRM Record Created #{leadRecord?.id}
              </span>
              <h3 className="text-xl font-black text-slate-900">Campaign Proposal Generated!</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Thank you, <strong>{formData.name}</strong>. Your campaign onboarding specs for{' '}
                <strong>{derivedConstituency} ({formData.electionType})</strong> have been assigned to our senior political strategists.
              </p>
            </div>

            {/* Proposal Summary Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-left text-xs space-y-2 max-w-lg mx-auto">
              <div className="font-extrabold text-slate-900 border-b border-slate-200 pb-1 flex items-center justify-between text-[11px]">
                <span>📋 Onboarding Summary & Auto-Tags</span>
                <span className="text-[9px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded-md font-bold">Auto-Tagged</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-slate-700 text-[11px]">
                <p><strong>Candidate:</strong> {formData.name}</p>
                <p><strong>Phone:</strong> {formData.phone}</p>
                <p><strong>State:</strong> {formData.stateName}</p>
                <p><strong>Election:</strong> {formData.electionType}</p>
                <p><strong>Constituency / Scope:</strong> {derivedConstituency}</p>
                <p><strong>Affiliation:</strong> {derivedAffiliationLabel}</p>
                <p><strong>Budget Tier:</strong> {formData.budgetRange}</p>
                <p><strong>Candidate Status:</strong> {formData.candidateType}</p>
              </div>

              <div className="pt-1.5 border-t border-slate-200">
                <strong className="block text-slate-900 text-[11px] mb-1">
                  Requested Services ({formData.selectedServices.length}):
                </strong>
                <div className="flex flex-wrap gap-1">
                  {formData.selectedServices.map((svc, idx) => (
                    <span key={idx} className="bg-blue-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                      {svc}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* DB Cloud Sync Status Card */}
            <div className="max-w-lg mx-auto text-left">
              {cloudSyncState === 'syncing' && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 text-xs flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin shrink-0" />
                    <div>
                      <p className="font-bold text-[11px]">Synchronizing with Cloud Database...</p>
                      <p className="text-[10px] text-blue-700">Writing candidate record into central PostgreSQL cluster</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-200/60 text-blue-800 rounded-full">Syncing</span>
                </div>
              )}

              {cloudSyncState === 'success' && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <p className="font-bold text-[11px]">Database Cloud Synchronized</p>
                      <p className="text-[10px] text-emerald-700">Candidate record successfully committed to PostgreSQL database</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-200 text-emerald-900 rounded-full">Active in DB</span>
                </div>
              )}

              {cloudSyncState === 'failed' && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-[11px]">Cloud Database Sync Warning</p>
                      <p className="text-[10px] text-rose-700">{cloudSyncError || 'Could not push record to PostgreSQL.'}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerCloudDbSync(leadRecord)}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-[10px] transition-colors shrink-0 flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <span>Retry Sync</span>
                  </button>
                </div>
              )}

              {cloudSyncState === 'unauthorized' && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-start space-x-2">
                    <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-[11px]">Authorization Required</p>
                      <p className="text-[10px] text-amber-700">{cloudSyncError || 'Authentication token required for DB write.'}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerCloudDbSync(leadRecord)}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-[10px] transition-colors shrink-0 flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <span>Retry Sync</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
              <button
                id="onboarding-verify-cloud-sync-btn"
                type="button"
                onClick={() => setShowDiagnostics(true)}
                className="w-full sm:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Verify Cloud DB Sync & Visibility</span>
              </button>

              {onClose && (
                <button
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Close Window
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Global Error Banner */}
            {submissionError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                <div className="space-y-0.5">
                  <p className="font-bold">Validation & Registration Error</p>
                  <p className="text-[11px] text-rose-700">{submissionError}</p>
                </div>
              </div>
            )}

            {/* STEP 1: PERSONAL DETAILS */}
            {step === 1 && (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="border-b border-slate-200 pb-1 flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-slate-900 flex items-center space-x-1.5">
                    <User className="w-4 h-4 text-blue-600" />
                    <span>Personal & Contact Information</span>
                  </h3>
                  <span className="text-[10px] text-slate-500 font-medium">Step 1 of 3</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Ananya Verma"
                      value={formData.name}
                      onChange={(e) => {
                        setFormData({ ...formData, name: e.target.value });
                        if (contactErrors.name) setContactErrors({ ...contactErrors, name: null });
                      }}
                      className={`w-full p-2.5 bg-slate-50 border rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden ${
                        contactErrors.name ? 'border-rose-400 bg-rose-50/40 ring-1 ring-rose-400' : 'border-slate-200'
                      }`}
                    />
                    {contactErrors.name && (
                      <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                        <AlertCircle className="w-3 h-3 inline shrink-0" />
                        <span>{contactErrors.name}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-0.5">
                      <label className="block font-bold text-slate-700 text-[11px]">Mobile Phone (+91) *</label>
                      {formData.phone && !contactErrors.phone && (
                        <span className="text-[9px] font-bold text-emerald-600 flex items-center space-x-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          <span>Valid & Available</span>
                        </span>
                      )}
                    </div>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      onBlur={handlePhoneBlur}
                      className={`w-full p-2.5 bg-slate-50 border rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden ${
                        contactErrors.phone ? 'border-rose-400 bg-rose-50/40 ring-1 ring-rose-400' : 'border-slate-200'
                      }`}
                    />
                    {contactErrors.phone ? (
                      <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                        <AlertCircle className="w-3 h-3 inline shrink-0" />
                        <span>{contactErrors.phone}</span>
                      </p>
                    ) : (
                      <p className="text-[9px] text-slate-400 mt-0.5">10-digit mobile number starting with 6-9 (prefix +91 optional)</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">WhatsApp Number (Optional)</label>
                    <input
                      type="tel"
                      placeholder="Same as mobile or WhatsApp"
                      value={formData.whatsapp}
                      onChange={(e) => handleWhatsappChange(e.target.value)}
                      className={`w-full p-2.5 bg-slate-50 border rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden ${
                        contactErrors.whatsapp ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                      }`}
                    />
                    {contactErrors.whatsapp && (
                      <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                        <AlertCircle className="w-3 h-3 inline shrink-0" />
                        <span>{contactErrors.whatsapp}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-0.5">
                      <label className="block font-bold text-slate-700 text-[11px]">Email Address *</label>
                      {formData.email && !contactErrors.email && (
                        <span className="text-[9px] font-bold text-emerald-600 flex items-center space-x-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          <span>Valid & Available</span>
                        </span>
                      )}
                    </div>
                    <input
                      type="email"
                      required
                      placeholder="candidate@campaign.in"
                      value={formData.email}
                      onChange={(e) => handleEmailChange(e.target.value)}
                      className={`w-full p-2.5 bg-slate-50 border rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden ${
                        contactErrors.email ? 'border-rose-400 bg-rose-50/40 ring-1 ring-rose-400' : 'border-slate-200'
                      }`}
                    />
                    {contactErrors.email ? (
                      <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                        <AlertCircle className="w-3 h-3 inline shrink-0" />
                        <span>{contactErrors.email}</span>
                      </p>
                    ) : (
                      <p className="text-[9px] text-slate-400 mt-0.5">Unique candidate email for campaign access & approvals</p>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (handleValidateStep1()) {
                        setStep(2);
                      }
                    }}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-lg text-xs shadow-md transition-all flex items-center space-x-1.5 cursor-pointer"
                  >
                    <span>Next: Election & Services</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: DYNAMIC ELECTION GEOGRAPHY & SERVICES */}
            {step === 2 && (
              <div className="space-y-3.5 animate-in fade-in duration-200">
                <div className="border-b border-slate-200 pb-1 flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-slate-900 flex items-center space-x-1.5">
                    <Vote className="w-4 h-4 text-amber-600" />
                    <span>Election Details & Dynamic Geography</span>
                  </h3>
                  {isLoadingGeography && (
                    <span className="text-[10px] text-blue-600 flex items-center space-x-1">
                      <Clock className="w-3 h-3 animate-spin" />
                      <span>Syncing ECI Roll Masters...</span>
                    </span>
                  )}
                </div>

                {/* 1. Election Type Selector (Universal Electoral Geography Hub ONLY) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-800 text-[11px]">
                      1. Election Type * (Source: Universal Electoral Geography Hub)
                    </label>
                    {isLoadingElectionTypes && (
                      <span className="text-[10px] text-blue-600 flex items-center space-x-1 font-semibold">
                        <Clock className="w-3 h-3 animate-spin" />
                        <span>Syncing Hub Election Types...</span>
                      </span>
                    )}
                  </div>

                  {electionTypesError ? (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span className="font-semibold">{electionTypesError}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRetryElectionTypes}
                        className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-[10px] cursor-pointer shadow-xs shrink-0 ml-2"
                      >
                        Retry Hub
                      </button>
                    </div>
                  ) : electionTypesList.length === 0 && !isLoadingElectionTypes ? (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span className="font-semibold">Unable to load election types: No records found in Universal Electoral Geography Hub.</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRetryElectionTypes}
                        className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-[10px] cursor-pointer shadow-xs shrink-0 ml-2"
                      >
                        Refresh Hub
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {electionTypesList.map((t) => {
                        const itemVal = t.id || t.name || t.label;
                        const displayLabel = t.label || t.name || t.id;
                        const displaySub = t.tier || t.scope || t.code || '';
                        const isSelected = formData.electionType === itemVal || formData.electionType === t.id || formData.electionType === t.name;

                        let icon = '🏛️';
                        const lower = (displayLabel + ' ' + (t.code || '')).toLowerCase();
                        if (lower.includes('muni') || lower.includes('ward')) icon = '🏙️';
                        else if (lower.includes('panchayat') || lower.includes('zilla')) icon = '🌾';

                        return (
                          <button
                            key={t.id || t.code || itemVal}
                            type="button"
                            onClick={() => handleElectionTypeChange(itemVal)}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <div className="text-base">{icon}</div>
                            <div className="font-extrabold text-xs leading-tight">{displayLabel}</div>
                            {displaySub && (
                              <div className={`text-[10px] ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>{displaySub}</div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 2. Dynamic Geography Container */}
                <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center space-x-1.5 text-slate-700 font-extrabold text-[11px] pb-1 border-b border-slate-200">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" />
                    <span>Constituency Geography Hierarchy</span>
                  </div>

                  {/* A. Common: State Dropdown */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">State / UT *</label>
                      <select
                        value={formData.stateId}
                        onChange={(e) => handleStateChange(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                      >
                        {statesList.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name} ({st.type || 'State'})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* B. Lok Sabha: Parliamentary Constituency */}
                    {formData.electionType === 'Lok Sabha (Parliament)' && (
                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                          Parliamentary Constituency (PC) *
                        </label>
                        <select
                          value={formData.parliamentaryConstituencyId}
                          onChange={(e) => {
                            const pc = pcsList.find(p => p.id === e.target.value);
                            setFormData(prev => ({
                              ...prev,
                              parliamentaryConstituencyId: e.target.value,
                              parliamentaryConstituencyName: pc ? pc.name : e.target.value
                            }));
                          }}
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                        >
                          {pcsList.length > 0 ? (
                            pcsList.map((pc) => (
                              <option key={pc.id} value={pc.id}>
                                {pc.name} {pc.pcNumber ? `(PC-${pc.pcNumber})` : ''} {pc.category ? `[${pc.category}]` : ''}
                              </option>
                            ))
                          ) : (
                            <option value="">No Lok Sabha PCs found for state</option>
                          )}
                        </select>
                      </div>
                    )}

                    {/* C. Vidhan Sabha: Assembly Constituency */}
                    {formData.electionType === 'Vidhan Sabha (Assembly)' && (
                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                          Assembly Constituency (AC) *
                        </label>
                        <select
                          value={formData.assemblyConstituencyId}
                          onChange={(e) => {
                            const ac = acsList.find(a => a.id === e.target.value);
                            setFormData(prev => ({
                              ...prev,
                              assemblyConstituencyId: e.target.value,
                              assemblyConstituencyName: ac ? ac.name : e.target.value
                            }));
                          }}
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                        >
                          {acsList.length > 0 ? (
                            acsList.map((ac) => (
                              <option key={ac.id} value={ac.id}>
                                {ac.name} {ac.acNumber ? `(AC-${ac.acNumber})` : ''} {ac.category ? `[${ac.category}]` : ''}
                              </option>
                            ))
                          ) : (
                            <option value="">No Assembly Constituencies found</option>
                          )}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* D. Municipal / Ward Hierarchy: District -> Municipal Body -> Ward */}
                  {formData.electionType === 'Municipal / Ward' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">District *</label>
                        <select
                          value={formData.districtId}
                          onChange={(e) => handleDistrictChange(e.target.value)}
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                        >
                          {districtsList.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Municipal Body *</label>
                        <select
                          value={formData.municipalBodyId}
                          onChange={(e) => {
                            const mb = municipalBodiesList.find(m => m.id === e.target.value);
                            setFormData(prev => ({
                              ...prev,
                              municipalBodyId: e.target.value,
                              municipalBodyName: mb ? mb.name : e.target.value
                            }));
                          }}
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                        >
                          {municipalBodiesList.length > 0 ? (
                            municipalBodiesList.map((mb) => (
                              <option key={mb.id} value={mb.id}>
                                {mb.name} ({mb.bodyType || 'Municipal Body'})
                              </option>
                            ))
                          ) : (
                            <option value="">Nagar Nigam / Parishad</option>
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Ward No. / Zone *</label>
                        <select
                          value={formData.wardId}
                          onChange={(e) => {
                            const w = wardsList.find(item => item.id === e.target.value);
                            setFormData(prev => ({
                              ...prev,
                              wardId: e.target.value,
                              wardName: w ? w.name : e.target.value
                            }));
                          }}
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                        >
                          {wardsList.length > 0 ? (
                            wardsList.map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.name} {w.wardNumber ? `(#${w.wardNumber})` : ''}
                              </option>
                            ))
                          ) : (
                            <option value="ward-gen">Ward 1 (General Ward)</option>
                          )}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* E. Panchayat / Zilla Parishad Hierarchy: District -> Block -> Tier -> Local Body */}
                  {formData.electionType === 'Panchayat / Zilla Parishad' && (
                    <div className="space-y-2 text-xs pt-1">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">District *</label>
                          <select
                            value={formData.districtId}
                            onChange={(e) => handleDistrictChange(e.target.value)}
                            className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                          >
                            {districtsList.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Block / Tehsil *</label>
                          <select
                            value={formData.blockId}
                            onChange={(e) => {
                              const blk = blocksList.find(b => b.id === e.target.value);
                              setFormData(prev => ({
                                ...prev,
                                blockId: e.target.value,
                                blockName: blk ? blk.name : e.target.value
                              }));
                            }}
                            className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                          >
                            {blocksList.length > 0 ? (
                              blocksList.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.name}
                                </option>
                              ))
                            ) : (
                              <option value="">Block / Block Samiti</option>
                            )}
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Panchayat Level Tier *</label>
                          <select
                            value={formData.localBodyTier}
                            onChange={(e) => setFormData(prev => ({ ...prev, localBodyTier: e.target.value }))}
                            className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                          >
                            <option value="Zilla Parishad Constituency">Zilla Parishad Constituency</option>
                            <option value="Block Panchayat / Panchayat Samiti">Block Panchayat / Samiti</option>
                            <option value="Gram Panchayat / Village Ward">Gram Panchayat / Village Ward</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                          Specific Local Body Constituency / Ward *
                        </label>
                        <select
                          value={formData.localBodyId}
                          onChange={(e) => {
                            const lb = localBodiesList.find(l => l.id === e.target.value);
                            setFormData(prev => ({
                              ...prev,
                              localBodyId: e.target.value,
                              localBodyName: lb ? lb.name : e.target.value
                            }));
                          }}
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                        >
                          {localBodiesList.length > 0 ? (
                            localBodiesList.map((lb) => (
                              <option key={lb.id} value={lb.id}>
                                {lb.name} ({lb.bodyType || 'Panchayat Unit'})
                              </option>
                            ))
                          ) : (
                            <option value="lb-default">Constituency #1 (General)</option>
                          )}
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Candidate Affiliation (Party vs Independent) */}
                <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                    <span className="text-slate-700 font-extrabold text-[11px] flex items-center space-x-1.5">
                      <Flag className="w-3.5 h-3.5 text-amber-600" />
                      <span>Candidate Political Affiliation</span>
                    </span>

                    {/* Toggle */}
                    <div className="flex items-center bg-white border border-slate-300 rounded-lg p-0.5 text-[10px] font-extrabold">
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, affiliationType: 'party' }))}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                          formData.affiliationType === 'party'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Party Affiliated
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, affiliationType: 'independent' }))}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                          formData.affiliationType === 'independent'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Independent
                      </button>
                    </div>
                  </div>

                  {formData.affiliationType === 'party' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Select Political Party *</label>
                        <select
                          value={formData.partyId}
                          onChange={(e) => {
                            const p = partiesList.find(item => item.id === e.target.value);
                            setFormData(prev => ({
                              ...prev,
                              partyId: e.target.value,
                              partyName: p ? p.name : e.target.value,
                              partyCode: p ? (p.shortName || p.abbreviation || p.code || '') : '',
                              partySymbolName: p ? (p.symbol || p.symbol_name || p.symbolName || '') : '',
                              partySymbolUrl: p ? (p.symbol_url || p.symbolUrl || p.logo_url || '') : ''
                            }));
                          }}
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                        >
                          <option value="">-- Choose Party --</option>
                          {partiesList.map((party) => (
                            <option key={party.id} value={party.id}>
                              {party.name} ({party.shortName || party.abbreviation || 'National/State'})
                            </option>
                          ))}
                        </select>
                        {formData.partySymbolUrl && (
                          <div className="mt-1.5 flex items-center gap-2 p-1.5 bg-blue-50/80 border border-blue-200 rounded-lg">
                            <img src={formData.partySymbolUrl} alt="Party Symbol" className="w-6 h-6 object-contain rounded bg-white p-0.5 border border-slate-200" />
                            <span className="text-[10px] font-bold text-blue-900">Allotted Symbol: {formData.partySymbolName || 'Party Official'}</span>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Custom Party / Ally Name (If not listed)</label>
                        <input
                          type="text"
                          placeholder="e.g. Rashtriya Lok Morcha"
                          value={formData.partyName}
                          onChange={(e) => setFormData({ ...formData, partyName: e.target.value })}
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="pt-1">
                      <SymbolUploadPicker
                        symbolName={formData.independentSymbolName || formData.independentSymbolChoice}
                        symbolUrl={formData.independentSymbolLogo}
                        isIndependent={true}
                        partyName="Independent"
                        onSymbolChange={({ symbolName, symbolUrl }) => {
                          setFormData(prev => ({
                            ...prev,
                            independentSymbolName: symbolName,
                            independentSymbolChoice: symbolName,
                            independentSymbolLogo: symbolUrl
                          }));
                        }}
                        showECIPool={true}
                        allowCustomUpload={true}
                        compact={false}
                        label="Election Commission Free Symbol & Custom Logo"
                      />
                    </div>
                  )}
                </div>

                {/* 4. Candidate Status & Budget Tier */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Candidate Type</label>
                    <select
                      value={formData.candidateType}
                      onChange={(e) => setFormData({ ...formData, candidateType: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    >
                      <option value="Challenger">Challenger Candidate</option>
                      <option value="Incumbent">Incumbent (Sitting MLA/MP)</option>
                      <option value="First-Timer">First-Time Contestant</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Budget Range</label>
                    <select
                      value={formData.budgetRange}
                      onChange={(e) => setFormData({ ...formData, budgetRange: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    >
                      <option value="₹ 5L - 25L">₹ 5 Lakhs - ₹ 25 Lakhs</option>
                      <option value="₹ 25L - 1Cr">₹ 25 Lakhs - ₹ 1 Crore</option>
                      <option value="₹ 1Cr+">₹ 1 Crore + (War Room)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Campaign Year</label>
                    <input
                      type="text"
                      value={formData.year}
                      onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden font-mono"
                    />
                  </div>
                </div>

                {/* 5. Multi-select Services Required */}
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-800">
                    Services Required (Multi-select) *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {availableServices.map((svc) => {
                      const isSelected = formData.selectedServices.includes(svc.id);
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => handleServiceToggle(svc.id)}
                          className={`p-2 rounded-lg text-left border text-[11px] font-bold transition-all flex items-center space-x-1.5 cursor-pointer ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span className="text-sm shrink-0">{svc.icon}</span>
                          <span className="line-clamp-1 leading-tight">{svc.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-lg text-xs shadow-md transition-all flex items-center space-x-1.5 cursor-pointer"
                  >
                    <span>Next: Strategy Context</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: STRATEGY CONTEXT & NOTES */}
            {step === 3 && (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="border-b border-slate-200 pb-1">
                  <h3 className="text-xs font-extrabold text-slate-900 flex items-center space-x-1.5">
                    <MessageSquare className="w-4 h-4 text-indigo-600" />
                    <span>Constituency Context & Strategy Notes</span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Volunteers Strength</label>
                    <select
                      value={formData.volunteerCount}
                      onChange={(e) => setFormData({ ...formData, volunteerCount: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    >
                      <option value="10-50">10 - 50 Active Volunteers</option>
                      <option value="100-500">100 - 500 Active Volunteers</option>
                      <option value="500+">500+ Active Volunteers</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Main Opponent Candidate / Party</label>
                    <input
                      type="text"
                      placeholder="e.g. Sitting Party MLA"
                      value={formData.opponent}
                      onChange={(e) => setFormData({ ...formData, opponent: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Key Local Issue in Constituency</label>
                    <input
                      type="text"
                      placeholder="e.g. Handloom subsidy, youth jobs"
                      value={formData.mainIssue}
                      onChange={(e) => setFormData({ ...formData, mainIssue: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Special Campaign Notes</label>
                    <textarea
                      rows={1}
                      placeholder="Provide additional details or urgency..."
                      value={formData.specialNotes}
                      onChange={(e) => setFormData({ ...formData, specialNotes: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">
                    Upload Photo / Document (Laptop or Mobile)
                  </label>
                  <div className="border border-dashed border-slate-300 hover:border-blue-500 rounded-lg p-2 text-center bg-slate-50 hover:bg-blue-50/50 transition-all cursor-pointer relative">
                    <input
                      type="file"
                      accept="image/*,.pdf,.doc,.docx,.xlsx"
                      onChange={handleFileUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      id="candidate-file-upload"
                    />
                    <div className="space-y-0.5 pointer-events-none">
                      <Upload className="w-4 h-4 text-blue-600 mx-auto" />
                      <span className="font-bold text-slate-800 block text-[11px]">
                        {uploadedAsset
                          ? `✓ ${uploadedAsset.name} (${uploadedAsset.sizeKb} KB)`
                          : 'Click or tap to upload photo, manifesto, or strategy doc (max 10MB)'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-between items-center border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs transition-colors cursor-pointer"
                  >
                    Back
                  </button>

                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-amber-600 hover:from-blue-500 hover:to-amber-500 text-white font-black rounded-lg text-xs shadow-md shadow-blue-500/20 transition-all flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit & Store Lead in CRM</span>
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </div>

      {showDiagnostics && (
        <DatabaseDiagnosticModal
          isOpen={showDiagnostics}
          onClose={() => setShowDiagnostics(false)}
          initialEmail={leadRecord?.email || formData.email}
          initialPhone={leadRecord?.phone || formData.phone}
          initialConstituency={leadRecord?.constituency || derivedConstituency || formData.stateName}
          initialCandidate={leadRecord}
        />
      )}
    </div>
  );
};

export default CandidateOnboardingForm;
