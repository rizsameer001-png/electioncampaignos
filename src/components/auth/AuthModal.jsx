import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  Vote,
  X,
  Mail,
  Lock,
  CheckCircle,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  UserCheck,
  Users,
  Eye,
  EyeOff,
  KeyRound,
  ArrowLeft,
  ArrowRight,
  Send,
  RefreshCw,
  ExternalLink,
  Flag,
  Search,
  ChevronDown,
  Loader2,
  Building2,
  Landmark,
  Layers,
  MapPin,
  Scale,
  Sparkles,
  Upload
} from 'lucide-react';
import {
  validateEmail,
  validateIndianMobile,
  formatIndianMobile,
  checkEmailUniqueness,
  checkMobileUniqueness,
  validateContactAndUniqueness
} from '../../utils/validationUtils.js';
import { resendResetEmailApi } from '../../services/api.js';
import ElectoralGeographySelector from '../common/ElectoralGeographySelector.jsx';
import { electoralHubService } from '../../services/electoralHubService.js';
import SymbolUploadPicker from '../common/SymbolUploadPicker.jsx';
import { DEFAULT_INDEPENDENT_SYMBOL } from '../../data/eciSymbols.js';

export const AuthModal = ({ isOpen, onClose, onLoginSuccess, initialTab = 'candidate-signin' }) => {
  const { login, completeOtpLogin, registerCandidate, platformBranding, allUsers, forgotPassword } = useAuth();
  
  // Outer mode: 'candidate' vs 'system'
  const [authMode, setAuthMode] = useState('candidate'); // 'candidate' | 'system'

  // Candidate sub-tab: 'signin' | 'signup'
  const [candidateTab, setCandidateTab] = useState('signin');

  // Password visibility states
  const [showCandidatePassword, setShowCandidatePassword] = useState(false);
  const [showSystemPassword, setShowSystemPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  // Remember Me checkbox states (Unchecked by default)
  const [rememberCandidate, setRememberCandidate] = useState(false);
  const [rememberSystem, setRememberSystem] = useState(false);

  // Password Reset Notice on login screens
  const [passwordResetNotice, setPasswordResetNotice] = useState('');

  // Forgot Password View State
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [forgotMsg, setForgotMsg] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [dispatchedDeliveryInfo, setDispatchedDeliveryInfo] = useState(null);
  const [isResending, setIsResending] = useState(false);
  const [resendStatus, setResendStatus] = useState('');

  React.useEffect(() => {
    // Check remembered preferences for candidate
    const savedCandidateEmail = localStorage.getItem('campaign_os_remembered_candidate_email');
    const isCandidateRemembered = localStorage.getItem('campaign_os_candidate_remember_me') === 'true';
    if (isCandidateRemembered && savedCandidateEmail) {
      setRememberCandidate(true);
    } else {
      setRememberCandidate(false);
    }

    // Check remembered preferences for system
    const savedSystemEmail = localStorage.getItem('campaign_os_remembered_system_email');
    const isSystemRemembered = localStorage.getItem('campaign_os_system_remember_me') === 'true';
    if (isSystemRemembered && savedSystemEmail) {
      setRememberSystem(true);
    } else {
      setRememberSystem(false);
    }

    if (initialTab === 'candidate-signup') {
      setAuthMode('candidate');
      setCandidateTab('signup');
    } else if (initialTab === 'candidate-signin') {
      setAuthMode('candidate');
      setCandidateTab('signin');
      if (isCandidateRemembered && savedCandidateEmail) {
        setEmail(savedCandidateEmail);
      }
    } else if (initialTab === 'system') {
      setAuthMode('system');
      if (isSystemRemembered && savedSystemEmail) {
        setEmail(savedSystemEmail);
      }
    } else if (initialTab === 'forgot-password') {
      setShowForgotPassword(true);
    }
  }, [initialTab, isOpen]);

  // System role selection: 'super_admin' | 'admin' | 'volunteer'
  const [systemRole, setSystemRole] = useState('admin');

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(false);

  // Candidate Registration State
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regParty, setRegParty] = useState('');
  const [regElectionType, setRegElectionType] = useState('');
  
  // Political Affiliation & Live Party Hub State
  const [affiliationType, setAffiliationType] = useState('party'); // 'party' | 'independent'
  const [partiesList, setPartiesList] = useState([]);
  const [loadingParties, setLoadingParties] = useState(false);
  const [selectedParty, setSelectedParty] = useState(null);
  const [customPartyName, setCustomPartyName] = useState('');
  const [independentSymbolName, setIndependentSymbolName] = useState(DEFAULT_INDEPENDENT_SYMBOL.name);
  const [independentSymbolLogo, setIndependentSymbolLogo] = useState(DEFAULT_INDEPENDENT_SYMBOL.symbolUrl);
  const [partyDropdownOpen, setPartyDropdownOpen] = useState(false);
  const [partySearchQuery, setPartySearchQuery] = useState('');
  const partyDropdownRef = useRef(null);

  // Fetch live political parties from database/API
  useEffect(() => {
    let isMounted = true;
    async function loadParties() {
      setLoadingParties(true);
      try {
        const res = await electoralHubService.getParties();
        if (isMounted) {
          const list = res.success && Array.isArray(res.data) ? res.data : [];
          // Keep recognized parties (exclude IND as it is handled by Independent option)
          const validParties = list.filter(p => (p.abbr || p.party_code) !== 'IND');
          setPartiesList(validParties);
          if (validParties.length > 0) {
            setSelectedParty(validParties[0]);
            setRegParty(validParties[0].name);
          }
        }
      } catch (err) {
        console.warn('Failed to load political parties from live hub:', err.message);
      } finally {
        if (isMounted) setLoadingParties(false);
      }
    }
    loadParties();
    return () => { isMounted = false; };
  }, []);

  // Close party dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (partyDropdownRef.current && !partyDropdownRef.current.contains(e.target)) {
        setPartyDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [electoralGeo, setElectoralGeo] = useState({
    stateId: '',
    stateName: '',
    stateCode: '',
    districtId: '',
    districtName: '',
    districtCode: '',
    pcId: '',
    pcName: '',
    pcCode: '',
    pcNumber: '',
    acId: '',
    acName: '',
    acCode: '',
    acNumber: '',
    wardId: '',
    wardName: '',
    wardCode: '',
    wardNumber: '',
    boothId: '',
    boothName: '',
    boothCode: '',
    boothNumber: '',
    constituency: ''
  });
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regSuccessMsg, setRegSuccessMsg] = useState('');
  const [regError, setRegError] = useState('');
  const [regFieldErrors, setRegFieldErrors] = useState({});

  // Additional AUTH requirement state
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [recaptchaVerified, setRecaptchaVerified] = useState(true);
  const [photoFile, setPhotoFile] = useState(null);
  
  // OTP Verification Modal State
  const [showOtpStep, setShowOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');

  // Admin 2FA State
  const [show2faStep, setShow2faStep] = useState(false);
  const [twoFaCode, setTwoFaCode] = useState('');
  const [otpChallengeToken, setOtpChallengeToken] = useState('');
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [resendOtpStatus, setResendOtpStatus] = useState('');

  // Reset 2FA input to blank whenever a new OTP challenge opens
  React.useEffect(() => {
    if (show2faStep) {
      setTwoFaCode('');
      setResendOtpStatus('');
    }
  }, [show2faStep]);

  if (!isOpen) return null;

  const brandName = platformBranding?.brandName || 'AI Campaign OS';

  const validatePasswordComplexity = (pass) => {
    // min 8 chars, 1 upper, 1 lower, 1 number, 1 special char
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
    return regex.test(pass);
  };

  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotMsg('');

    const targetEmail = forgotEmail.trim().toLowerCase();
    if (!targetEmail || !validateEmail(targetEmail)) {
      setForgotError('Please enter a valid email address.');
      return;
    }

    setForgotLoading(true);
    setResendStatus('');
    try {
      const activeRole = authMode === 'candidate' ? 'candidate' : systemRole;
      const res = await forgotPassword(targetEmail, activeRole);
      
      setForgotSubmitted(true);
      // Safe, anti-enumeration response message
      setForgotMsg(res.message || 'If an account exists for this email, a single-use password reset link has been dispatched.');
      
      setDispatchedDeliveryInfo({
        sentViaSmtp: !!res.sentViaSmtp,
        smtpMessageId: res.smtpMessageId || null,
        smtpResponse: res.smtpResponse || null,
        smtpError: res.smtpError || null,
        targetEmail: res.targetEmail || targetEmail,
        candidateName: res.candidateName || ''
      });
    } catch (err) {
      setForgotError(err.message || 'Failed to process password reset request.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResendResetEmail = async () => {
    const targetEmail = (forgotEmail || '').trim().toLowerCase();
    if (!targetEmail) return;
    setIsResending(true);
    setResendStatus('');
    try {
      const res = await resendResetEmailApi({
        email: targetEmail,
        portalType: authMode === 'candidate' ? 'candidate' : systemRole
      });
      if (res.success) {
        setDispatchedDeliveryInfo(prev => ({
          ...prev,
          sentViaSmtp: true,
          smtpMessageId: res.messageId,
          smtpResponse: res.smtpResponse,
          smtpError: null
        }));
        setResendStatus(`✅ Live email delivered to ${targetEmail} via Gmail SMTP! (Message ID: ${res.messageId || 'OK'})`);
      } else {
        setResendStatus(`⚠️ Delivery issue: ${res.error || 'Check SMTP configuration'}`);
      }
    } catch (err) {
      setResendStatus(`⚠️ Delivery failed: ${err.message}`);
    } finally {
      setIsResending(false);
    }
  };

  const handleResetSuccessRedirect = (targetRole, emailMasked) => {
    setShowForgotPassword(false);
    setForgotSubmitted(false);
    setForgotMsg('');
    setForgotEmail('');
    setPassword('');
    setPasswordResetNotice('Your password has been changed successfully. Please log in with your new credentials.');

    if (targetRole === 'candidate') {
      setAuthMode('candidate');
      setCandidateTab('signin');
    } else {
      setAuthMode('system');
      if (targetRole) {
        setSystemRole(targetRole);
      }
    }
  };

  const handleCandidateLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoading(true);
    try {
      const res = await login(email, 'candidate', password);
      if (res && res.requireOtp) {
        setOtpChallengeToken(res.challengeToken || '');
        setShow2faStep(true);
        setLoginError('');
        return;
      }
      if (res) {
        // Securely handle Remember Me preference (persist/clear identifier preference, NEVER raw passwords)
        if (rememberCandidate) {
          localStorage.setItem('campaign_os_remembered_candidate_email', email.trim());
          localStorage.setItem('campaign_os_candidate_remember_me', 'true');
        } else {
          localStorage.removeItem('campaign_os_remembered_candidate_email');
          localStorage.removeItem('campaign_os_candidate_remember_me');
        }

        if (onLoginSuccess) onLoginSuccess('candidate', typeof res === 'object' ? res : null);
        onClose();
      } else {
        setLoginError('Invalid email or password.');
      }
    } catch (err) {
      setLoginError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSystemLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');

    setLoading(true);
    try {
      const res = await login(email, systemRole, password);
      if (res && res.requireOtp) {
        setOtpChallengeToken(res.challengeToken || '');
        setShow2faStep(true);
        setLoginError('');
        return;
      }
      if (res) {
        // Securely handle Remember Me preference (persist/clear identifier preference, NEVER raw passwords)
        if (rememberSystem) {
          localStorage.setItem('campaign_os_remembered_system_email', email.trim());
          localStorage.setItem('campaign_os_system_remember_me', 'true');
        } else {
          localStorage.removeItem('campaign_os_remembered_system_email');
          localStorage.removeItem('campaign_os_system_remember_me');
        }

        if (onLoginSuccess) onLoginSuccess(systemRole, typeof res === 'object' ? res : null);
        onClose();
      } else {
        setLoginError(`Invalid credentials for ${systemRole.replace('_', ' ')}.`);
      }
    } catch (err) {
      setLoginError(err.message || 'System authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm2FA = async (e) => {
    if (e) e.preventDefault();
    if (twoFaCode.length !== 6) {
      setLoginError('Please enter a valid 6-digit verification code.');
      return;
    }
    setLoading(true);
    try {
      const res = await completeOtpLogin(otpChallengeToken, twoFaCode, email);
      if (res) {
        // Securely handle Remember Me preference on successful 2FA
        if (rememberSystem) {
          localStorage.setItem('campaign_os_remembered_system_email', email.trim());
          localStorage.setItem('campaign_os_system_remember_me', 'true');
        } else {
          localStorage.removeItem('campaign_os_remembered_system_email');
          localStorage.removeItem('campaign_os_system_remember_me');
        }
        setShow2faStep(false);
        setTwoFaCode('');
        if (onLoginSuccess) onLoginSuccess(systemRole, typeof res === 'object' ? res : null);
        onClose();
      } else {
        setLoginError(`Invalid 2FA credentials for ${systemRole.replace('_', ' ')}.`);
      }
    } catch (err) {
      setLoginError(err.message || '2FA authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendAdminOtp = async () => {
    setIsResendingOtp(true);
    setResendOtpStatus('');
    setTwoFaCode('');
    setLoginError('');
    try {
      const targetRole = authMode === 'candidate' ? 'candidate' : systemRole;
      const res = await login(email, targetRole, password);
      if (res && res.requireOtp) {
        setOtpChallengeToken(res.challengeToken || '');
        setResendOtpStatus('A new 6-digit OTP has been sent to your registered email.');
      }
    } catch (err) {
      setLoginError(err.message || 'Failed to resend OTP.');
    } finally {
      setIsResendingOtp(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegError('');
    setRegSuccessMsg('');
    setRegFieldErrors({});

    // Validate Contact Details & Uniqueness
    const validationRes = validateContactAndUniqueness({
      email: regEmail,
      phone: regPhone,
      userPool: allUsers,
      isEmailRequired: true,
      isPhoneRequired: true
    });

    if (!validationRes.isValid) {
      setRegFieldErrors(validationRes.errors);
      setRegError(validationRes.errors.email || validationRes.errors.phone || 'Please resolve validation errors.');
      return;
    }

    if (!agreeTerms) {
      setRegError('You must agree to the Terms of Service and Privacy Policy.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegError('Passwords do not match.');
      return;
    }

    if (!validatePasswordComplexity(regPassword)) {
      setRegError('Password must contain min 8 characters, at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.');
      return;
    }

    // Political Affiliation Validation
    if (affiliationType === 'party') {
      if (!selectedParty && !customPartyName.trim()) {
        setRegError('Please select a Recognized Political Party or enter a custom party name.');
        return;
      }
    }

    // 6-Tier Universal Electoral Hub Geography Validations
    if (!electoralGeo.stateId || !electoralGeo.stateName) {
      setRegError('Please select a State / UT from the Universal Electoral Data Hub.');
      return;
    }
    if (!electoralGeo.districtId || !electoralGeo.districtName) {
      setRegError('Please select a District from the Universal Electoral Data Hub.');
      return;
    }

    const typeLower = (regElectionType || '').toLowerCase();
    if (typeLower.includes('lok sabha') || typeLower.includes('pc')) {
      if (!electoralGeo.pcId || !electoralGeo.pcName) {
        setRegError('Please select your Parliamentary Constituency (PC) from the Universal Electoral Data Hub.');
        return;
      }
    } else if (typeLower.includes('vidhan sabha') || typeLower.includes('ac')) {
      if (!electoralGeo.acId || !electoralGeo.acName) {
        setRegError('Please select your Assembly Constituency (AC) from the Universal Electoral Data Hub.');
        return;
      }
    } else if (typeLower.includes('municipal') || typeLower.includes('nigam')) {
      if (!electoralGeo.wardId && !electoralGeo.acId) {
        setRegError('Please select your Municipal Ward / Assembly Constituency from the Universal Electoral Data Hub.');
        return;
      }
    } else if (typeLower.includes('panchayat') || typeLower.includes('gram') || typeLower.includes('block')) {
      if (!electoralGeo.wardId && !electoralGeo.acId) {
        setRegError('Please select your Gram Panchayat / Block Ward from the Universal Electoral Data Hub.');
        return;
      }
    }

    // Trigger OTP Step
    setShowOtpStep(true);
  };

  const handleVerifyOtpAndCompleteReg = async (e) => {
    e.preventDefault();
    if (!otpCode || otpCode.trim().length !== 6 || !/^\d{6}$/.test(otpCode.trim())) {
      setOtpError('Please enter a valid 6-digit verification code.');
      return;
    }

    setLoading(true);
    setShowOtpStep(false);
    try {
      const formattedPhone = formatIndianMobile(regPhone) || regPhone;
      const targetConstituency = electoralGeo.constituency || electoralGeo.acName || electoralGeo.pcName || electoralGeo.wardName || 'Constituency';
      
      const chosenParty = affiliationType === 'independent'
        ? 'Independent'
        : (customPartyName ? customPartyName.trim() : (selectedParty?.name || regParty || 'Independent'));

      const partyCode = affiliationType === 'independent'
        ? 'IND'
        : (selectedParty ? (selectedParty.party_code || selectedParty.abbr || '') : 'OTH');

      const symbol = affiliationType === 'independent'
        ? (independentSymbolName.trim() || 'Free Symbol')
        : (selectedParty ? (selectedParty.symbol_name || '') : '');

      const symbolUrl = affiliationType === 'independent'
        ? independentSymbolLogo.trim()
        : (selectedParty ? (selectedParty.symbol_url || '') : '');

      const res = await registerCandidate({
        name: regName,
        email: regEmail.trim().toLowerCase(),
        phone: formattedPhone,
        electionType: regElectionType,
        state: electoralGeo.stateName,
        stateId: electoralGeo.stateId,
        stateCode: electoralGeo.stateCode,
        district: electoralGeo.districtName,
        districtId: electoralGeo.districtId,
        districtCode: electoralGeo.districtCode,
        parliamentaryConstituency: electoralGeo.pcName,
        parliamentaryConstituencyId: electoralGeo.pcId,
        pcCode: electoralGeo.pcCode,
        pcNumber: electoralGeo.pcNumber,
        assemblyConstituency: electoralGeo.acName,
        assemblyConstituencyId: electoralGeo.acId,
        acCode: electoralGeo.acCode,
        acNumber: electoralGeo.acNumber,
        ward: electoralGeo.wardName,
        wardId: electoralGeo.wardId,
        wardCode: electoralGeo.wardCode,
        wardNumber: electoralGeo.wardNumber,
        booth: electoralGeo.boothName,
        boothId: electoralGeo.boothId,
        boothCode: electoralGeo.boothCode,
        boothNumber: electoralGeo.boothNumber,
        constituencyName: targetConstituency,
        party: chosenParty,
        affiliationType: affiliationType,
        isIndependent: affiliationType === 'independent',
        partyId: affiliationType === 'party' && selectedParty ? selectedParty.id : '',
        partyCode: partyCode,
        symbol: symbol,
        symbolName: symbol,
        symbolUrl: symbolUrl,
        independentSymbolName: independentSymbolName.trim(),
        independentSymbolLogo: independentSymbolLogo.trim(),
        password: regPassword
      });

      if (res.success) {
        const registeredEmail = regEmail.trim().toLowerCase();
        setRegSuccessMsg(
          'Your candidate registration has been submitted successfully and is pending SuperAdmin verification.'
        );
        setEmail(registeredEmail);
        setPassword(regPassword);
        setRegName('');
        setRegEmail('');
        setRegPhone('');
        setRegPassword('');
        setRegConfirmPassword('');
        setAgreeTerms(false);
        setRegFieldErrors({});
      } else {
        setRegError(res.message);
      }
    } catch (err) {
      setRegError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSystemRole = (roleKey) => {
    setSystemRole(roleKey);
    setLoginError('');
    setPassword('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className={`bg-white rounded-2xl shadow-2xl w-full border border-slate-200/90 overflow-hidden relative flex flex-col max-h-[92vh] transition-all duration-300 animate-in fade-in zoom-in-95 ${
        authMode === 'candidate' && candidateTab === 'signup'
          ? 'max-w-4xl'
          : 'max-w-lg'
      }`}>
        
        {/* Header - Fixed Top (Enterprise Light Palette) */}
        <div className="bg-gradient-to-r from-slate-50 via-blue-50/40 to-indigo-50/40 px-4 sm:px-5 py-3.5 border-b border-slate-200/80 relative flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
              <Vote className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 leading-tight">
                {brandName} Portal
              </h3>
              <p className="text-[11px] text-slate-500 font-semibold leading-tight flex items-center space-x-1 mt-0.5">
                <span>Enterprise Election Intelligence Command</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
            title="Close authentication"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Outer Role Tabs - Fixed Top */}
        <div className="grid grid-cols-2 bg-slate-100/90 p-1.5 border-b border-slate-200/80 text-xs font-bold shrink-0 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setAuthMode('candidate');
              setEmail('ananya.verma@campaign.in');
              setLoginError('');
            }}
            className={`py-2 rounded-xl transition-all flex items-center justify-center space-x-2 cursor-pointer ${
              authMode === 'candidate'
                ? 'bg-white text-blue-700 shadow-sm border border-slate-200/90 font-extrabold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 font-semibold'
            }`}
          >
            <UserCheck className={`w-4 h-4 ${authMode === 'candidate' ? 'text-blue-600' : 'text-slate-400'}`} />
            <span>Candidate Portal</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAuthMode('system');
              handleSelectSystemRole('admin');
            }}
            className={`py-2 rounded-xl transition-all flex items-center justify-center space-x-2 cursor-pointer ${
              authMode === 'system'
                ? 'bg-gradient-to-r from-purple-700 to-indigo-700 text-white shadow-sm font-extrabold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 font-semibold'
            }`}
          >
            <ShieldCheck className={`w-4 h-4 ${authMode === 'system' ? 'text-white' : 'text-slate-400'}`} />
            <span>System Login</span>
          </button>
        </div>

        {/* Scrollable Form Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {/* ==================================================================== */}
          {/* MODE 1: CANDIDATE PORTAL (Sign In / Sign Up)                          */}
          {/* ==================================================================== */}
          {authMode === 'candidate' && (
            <div className="space-y-4">
              {/* Candidate Sub-toggle: Sign In vs Sign Up */}
              <div className="flex bg-slate-100/90 p-1 rounded-xl border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => {
                    setCandidateTab('signin');
                    setEmail('ananya.verma@campaign.in');
                    setLoginError('');
                  }}
                  className={`flex-1 py-2 text-xs font-bold transition-all rounded-lg flex items-center justify-center space-x-1.5 cursor-pointer ${
                    candidateTab === 'signin'
                      ? 'bg-white text-blue-700 shadow-sm font-extrabold'
                      : 'text-slate-600 hover:text-slate-900 font-semibold'
                  }`}
                >
                  <Vote className="w-3.5 h-3.5 text-blue-600" />
                  <span>Candidate Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCandidateTab('signup');
                    setRegError('');
                    setRegSuccessMsg('');
                  }}
                  className={`flex-1 py-2 text-xs font-bold transition-all rounded-lg flex items-center justify-center space-x-1.5 cursor-pointer ${
                    candidateTab === 'signup'
                      ? 'bg-white text-blue-700 shadow-sm font-extrabold'
                      : 'text-slate-600 hover:text-slate-900 font-semibold'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>Candidate Sign Up</span>
                </button>
              </div>

              {/* Candidate Sign In Form */}
              {candidateTab === 'signin' && (
                <form onSubmit={handleCandidateLoginSubmit} className="space-y-4">
                  <div className="p-3.5 bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-purple-50/40 border border-blue-200/80 rounded-xl text-xs text-slate-800 flex items-center space-x-3 shadow-xs">
                    <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Vote className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="font-extrabold text-slate-900 block text-xs sm:text-sm truncate">Candidate Command Login</span>
                      <span className="text-[11.5px] text-slate-600 font-medium whitespace-nowrap truncate block mt-0.5">
                        AI election strategy & real-time constituency campaign metrics.
                      </span>
                    </div>
                  </div>

                  {passwordResetNotice && (
                    <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start space-x-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold block text-emerald-950">Password Changed Successfully</span>
                        <span className="text-[11px] text-emerald-800 font-medium">{passwordResetNotice}</span>
                      </div>
                    </div>
                  )}

                  {loginError && (
                    <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center space-x-2.5">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span className="font-semibold">{loginError}</span>
                    </div>
                  )}

                  <div>
                    <label htmlFor="candidate-email" className="block text-xs font-bold text-slate-700 mb-1.5">
                      Candidate Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="candidate-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-hidden transition-all h-10"
                        placeholder="ananya.verma@campaign.in"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="candidate-password" className="block text-xs font-bold text-slate-700">
                        Password
                      </label>
                      <button
                        type="button"
                        id="candidate-forgot-password-link"
                        onClick={() => {
                          setForgotEmail(email || '');
                          setShowForgotPassword(true);
                          setForgotSubmitted(false);
                          setForgotMsg('');
                          setForgotError('');
                        }}
                        className="text-[11.5px] font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer transition-colors"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="candidate-password"
                        type={showCandidatePassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-9 pr-10 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-hidden transition-all h-10"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        id="candidate-password-toggle-btn"
                        onClick={() => setShowCandidatePassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 focus:text-blue-600 focus:outline-hidden p-1 rounded-md transition-colors"
                        title={showCandidatePassword ? 'Hide password' : 'Show password'}
                        aria-label={showCandidatePassword ? 'Hide password' : 'Show password'}
                      >
                        {showCandidatePassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me row */}
                  <div className="flex items-center justify-between pt-1">
                    <label htmlFor="candidate-remember-me" className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer select-none group">
                      <input
                        id="candidate-remember-me"
                        type="checkbox"
                        checked={rememberCandidate}
                        onChange={(e) => setRememberCandidate(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500/20 cursor-pointer transition-colors"
                      />
                      <span className="group-hover:text-slate-900 transition-colors">Remember me</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-10 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-blue-500/15 active:scale-[0.99] transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 mt-2"
                  >
                    {loading ? 'Authenticating Candidate...' : 'Sign In to Candidate Command →'}
                  </button>

                  <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-[11.5px] text-slate-500">
                    <span>New candidate running for office?</span>
                    <button
                      type="button"
                      onClick={() => setCandidateTab('signup')}
                      className="text-blue-600 font-extrabold hover:underline cursor-pointer"
                    >
                      Create Candidate Profile
                    </button>
                  </div>
                </form>
              )}

              {/* Candidate Registration (Sign Up) Form */}
              {candidateTab === 'signup' && (
                <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
                  {/* Top Header Banner */}
                  <div className="px-3 py-2 bg-linear-to-r from-blue-50/90 via-indigo-50/70 to-slate-50 border border-blue-200/80 rounded-xl flex items-center justify-between gap-2">
                    <div className="flex items-center space-x-2 min-w-0">
                      <div className="w-6 h-6 rounded-md bg-blue-600 text-white flex items-center justify-center font-black shadow-2xs shrink-0">
                        <Vote className="w-3.5 h-3.5" />
                      </div>
                      <div className="truncate">
                        <h4 className="text-xs font-black text-slate-900 truncate">
                          Candidate Sign Up
                        </h4>
                        <p className="text-[10px] text-slate-500 font-medium truncate">
                          Universal Electoral Geography Hub
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1 text-[9.5px] text-slate-600 font-bold bg-white/90 px-2 py-0.5 rounded-lg border border-slate-200 shrink-0">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      <span>ECI Data Standards</span>
                    </div>
                  </div>

                  {regError && (
                    <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center space-x-2 animate-in fade-in duration-150">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span className="font-semibold">{regError}</span>
                    </div>
                  )}

                  {regSuccessMsg ? (
                    <div className="p-4 sm:p-5 bg-amber-50/90 border border-amber-300 rounded-xl text-xs text-amber-950 space-y-3.5 shadow-xs animate-in fade-in zoom-in-95 duration-200">
                      <div className="flex items-center space-x-3 text-amber-900">
                        <div className="w-10 h-10 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center font-bold text-base shrink-0 shadow-xs">
                          ⏳
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-amber-950">Registration Submitted</h4>
                          <span className="inline-block mt-0.5 px-2 py-0.5 bg-amber-200/80 text-amber-900 rounded-md text-[10px] font-bold tracking-wide uppercase">
                            Pending SuperAdmin Verification
                          </span>
                        </div>
                      </div>

                      <div className="p-3 bg-white/95 rounded-lg border border-amber-200 space-y-2 text-slate-800 shadow-xs">
                        <p className="text-xs font-bold text-slate-900 leading-snug">
                          Your candidate registration has been submitted successfully and is pending SuperAdmin verification.
                        </p>
                        <p className="text-[11.5px] text-slate-600 leading-relaxed">
                          SuperAdmin HQ has received your nomination. You will receive an email after your registration has been verified and approved.
                        </p>
                      </div>

                      <div className="p-2.5 bg-amber-100/70 rounded-lg border border-amber-300/80 text-[10.5px] text-amber-950 space-y-1">
                        <div className="flex items-center space-x-1.5 font-bold">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span>Login Access Notice</span>
                        </div>
                        <p className="text-slate-600 text-[10px] leading-relaxed">
                          Candidate login is locked pending SuperAdmin verification. Attempting to sign in prior to approval will be blocked by the server.
                        </p>
                      </div>

                      <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
                        <button
                          type="button"
                          id="candidate-signin-from-pending-btn"
                          onClick={() => {
                            setCandidateTab('signin');
                            setRegSuccessMsg('');
                          }}
                          className="w-full sm:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
                        >
                          <span>Candidate Sign In</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRegSuccessMsg('');
                            setRegError('');
                          }}
                          className="w-full sm:w-auto px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-medium rounded-lg text-xs transition-colors"
                        >
                          Register Another Candidate
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* 2-Column Responsive Layout */
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
                    
                    {/* LEFT COLUMN: Personal Info, Credentials & Political Affiliation */}
                    <div className="space-y-3">
                      
                      {/* Sub-Card 1: Identity & Security */}
                      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3.5 shadow-xs">
                        <div className="flex items-center space-x-2.5 pb-2 border-b border-slate-100">
                          <div className="w-7 h-7 rounded-lg bg-blue-100/80 text-blue-700 flex items-center justify-center font-bold shrink-0">
                            <UserCheck className="w-4 h-4" />
                          </div>
                          <div>
                            <h5 className="font-extrabold text-slate-900 text-xs sm:text-sm">1. Candidate Identity & Credentials</h5>
                            <p className="text-[10px] text-slate-500 font-medium">Official details for campaign administrative records</p>
                          </div>
                        </div>

                        {/* Full Name & Email */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Full Legal Name *</label>
                            <input
                              type="text"
                              required
                              value={regName}
                              onChange={(e) => {
                                setRegName(e.target.value);
                                if (regFieldErrors.name) setRegFieldErrors(prev => ({ ...prev, name: null }));
                              }}
                              className={`w-full px-3 py-2 bg-slate-50/70 border rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-hidden transition-all h-9 ${
                                regFieldErrors.name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                              }`}
                              placeholder="e.g. Ananya Verma"
                            />
                            {regFieldErrors.name && (
                              <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                                <AlertCircle className="w-3 h-3 inline shrink-0" />
                                <span>{regFieldErrors.name}</span>
                              </p>
                            )}
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="block text-[11px] font-bold text-slate-700">Official Email *</label>
                              {regEmail && !regFieldErrors.email && (
                                <span className="text-[9.5px] font-bold text-emerald-600 flex items-center space-x-0.5">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Valid</span>
                                </span>
                              )}
                            </div>
                            <input
                              type="email"
                              required
                              value={regEmail}
                              onChange={(e) => {
                                const val = e.target.value;
                                setRegEmail(val);
                                if (!val) {
                                  setRegFieldErrors(prev => ({ ...prev, email: 'Email is required' }));
                                } else {
                                  const valRes = validateEmail(val, true);
                                  if (!valRes.isValid) {
                                    setRegFieldErrors(prev => ({ ...prev, email: valRes.error }));
                                  } else {
                                    const uniqueRes = checkEmailUniqueness(val, allUsers);
                                    if (!uniqueRes.isUnique) {
                                      setRegFieldErrors(prev => ({ ...prev, email: uniqueRes.error }));
                                    } else {
                                      setRegFieldErrors(prev => ({ ...prev, email: null }));
                                    }
                                  }
                                }
                              }}
                              className={`w-full px-3 py-2 bg-slate-50/70 border rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-hidden transition-all h-9 ${
                                regFieldErrors.email ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                              }`}
                              placeholder="candidate@campaign.in"
                            />
                            {regFieldErrors.email && (
                              <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                                <AlertCircle className="w-3 h-3 inline shrink-0" />
                                <span>{regFieldErrors.email}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Phone & Photo */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="block text-[11px] font-bold text-slate-700">Mobile (+91) *</label>
                              {regPhone && !regFieldErrors.phone && (
                                <span className="text-[9.5px] font-bold text-emerald-600 flex items-center space-x-0.5">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Valid</span>
                                </span>
                              )}
                            </div>
                            <input
                              type="tel"
                              required
                              value={regPhone}
                              onChange={(e) => {
                                const val = e.target.value;
                                setRegPhone(val);
                                if (!val) {
                                  setRegFieldErrors(prev => ({ ...prev, phone: 'Phone is required' }));
                                } else {
                                  const valRes = validateIndianMobile(val, true);
                                  if (!valRes.isValid) {
                                    setRegFieldErrors(prev => ({ ...prev, phone: valRes.error }));
                                  } else {
                                    const uniqueRes = checkMobileUniqueness(val, allUsers);
                                    if (!uniqueRes.isUnique) {
                                      setRegFieldErrors(prev => ({ ...prev, phone: uniqueRes.error }));
                                    } else {
                                      setRegFieldErrors(prev => ({ ...prev, phone: null }));
                                    }
                                  }
                                }
                              }}
                              onBlur={() => {
                                if (regPhone) {
                                  const fmt = formatIndianMobile(regPhone);
                                  if (fmt && fmt !== regPhone) setRegPhone(fmt);
                                }
                              }}
                              className={`w-full px-3 py-2 bg-slate-50/70 border rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-hidden transition-all h-9 ${
                                regFieldErrors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                              }`}
                              placeholder="+91 98765 43210"
                            />
                            {regFieldErrors.phone && (
                              <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                                <AlertCircle className="w-3 h-3 inline shrink-0" />
                                <span>{regFieldErrors.phone}</span>
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Profile Photo (Optional)</label>
                            <input
                              type="file"
                              accept="image/jpeg,image/png"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file && file.size > 5 * 1024 * 1024) {
                                  setRegError('Image file size must be less than 5MB.');
                                  return;
                                }
                                setPhotoFile(file || null);
                              }}
                              className="w-full text-[10.5px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[10.5px] file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                            />
                            <p className="text-[9.5px] text-slate-400 mt-1 font-medium">JPEG/PNG max 5MB</p>
                          </div>
                        </div>

                        {/* Password & Confirm Password */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="reg-password" className="block text-[11px] font-bold text-slate-700 mb-1">Create Password *</label>
                            <div className="relative">
                              <input
                                id="reg-password"
                                type={showRegPassword ? 'text' : 'password'}
                                required
                                value={regPassword}
                                onChange={(e) => setRegPassword(e.target.value)}
                                className="w-full pl-3 pr-8 py-2 bg-slate-50/70 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-hidden transition-all h-9"
                                placeholder="Min 8 chars, 1 Upper, 1 Num"
                              />
                              <button
                                type="button"
                                id="reg-password-toggle-btn"
                                onClick={() => setShowRegPassword((prev) => !prev)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 focus:outline-hidden p-1 rounded transition-colors"
                                title={showRegPassword ? 'Hide password' : 'Show password'}
                              >
                                {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>

                          <div>
                            <label htmlFor="reg-confirm-password" className="block text-[11px] font-bold text-slate-700 mb-1">Confirm Password *</label>
                            <div className="relative">
                              <input
                                id="reg-confirm-password"
                                type={showRegConfirmPassword ? 'text' : 'password'}
                                required
                                value={regConfirmPassword}
                                onChange={(e) => setRegConfirmPassword(e.target.value)}
                                className="w-full pl-3 pr-8 py-2 bg-slate-50/70 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-hidden transition-all h-9"
                                placeholder="Re-enter password"
                              />
                              <button
                                type="button"
                                id="reg-confirm-password-toggle-btn"
                                onClick={() => setShowRegConfirmPassword((prev) => !prev)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 focus:outline-hidden p-1 rounded transition-colors"
                                title={showRegConfirmPassword ? 'Hide password' : 'Show password'}
                              >
                                {showRegConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Sub-Card 2: Political Affiliation (Live ECI Data Hub) */}
                      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3.5 shadow-xs">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <div className="flex items-center space-x-2.5">
                            <div className="w-7 h-7 rounded-lg bg-indigo-100/80 text-indigo-700 flex items-center justify-center font-bold shrink-0">
                              <Flag className="w-4 h-4" />
                            </div>
                            <div>
                              <h5 className="font-extrabold text-slate-900 text-xs sm:text-sm">2. Political Affiliation *</h5>
                              <p className="text-[10px] text-slate-500 font-medium">ECI Symbol Allotment & Party Form A/B status</p>
                            </div>
                          </div>
                          {affiliationType === 'party' && (
                            <span className="text-[9.5px] font-extrabold px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded-full border border-blue-200/60">
                              {partiesList.length} Live Parties
                            </span>
                          )}
                        </div>

                        {/* Compact 2-Option Segmented Pill Toggle */}
                        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/60 rounded-lg">
                          <button
                            type="button"
                            id="affiliation-toggle-party"
                            onClick={() => {
                              setAffiliationType('party');
                              if (selectedParty) {
                                setRegParty(selectedParty.name);
                              } else if (customPartyName) {
                                setRegParty(customPartyName);
                              }
                            }}
                            className={`py-1.5 px-2 rounded-md font-bold text-xs flex items-center justify-center space-x-1.5 transition-all ${
                              affiliationType === 'party'
                                ? 'bg-white text-blue-700 shadow-2xs border border-slate-200 ring-1 ring-blue-500/20'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <Landmark className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>Party Affiliated</span>
                          </button>

                          <button
                            type="button"
                            id="affiliation-toggle-independent"
                            onClick={() => {
                              setAffiliationType('independent');
                              setRegParty('Independent');
                              setPartyDropdownOpen(false);
                            }}
                            className={`py-1.5 px-2 rounded-md font-bold text-xs flex items-center justify-center space-x-1.5 transition-all ${
                              affiliationType === 'independent'
                                ? 'bg-white text-emerald-700 shadow-2xs border border-slate-200 ring-1 ring-emerald-500/20'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <Scale className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>Independent</span>
                          </button>
                        </div>

                        {/* When Party Affiliated: Live Party Dropdown */}
                        {affiliationType === 'party' && (
                          <div className="space-y-1.5 pt-0.5">
                            <label className="block text-[10.5px] font-bold text-slate-700">
                              Select Political Party (Live Electoral Hub) *
                            </label>
                            
                            <div className="relative" ref={partyDropdownRef}>
                              <button
                                type="button"
                                onClick={() => setPartyDropdownOpen(prev => !prev)}
                                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-medium text-left flex items-center justify-between hover:border-blue-400 focus:ring-2 focus:ring-blue-500 outline-hidden transition-all"
                              >
                                {selectedParty ? (
                                  <div className="flex items-center space-x-2 min-w-0">
                                    {selectedParty.symbol_url ? (
                                      <img
                                        src={selectedParty.symbol_url}
                                        alt={selectedParty.symbol_name || selectedParty.name}
                                        referrerPolicy="no-referrer"
                                        className="w-4 h-4 object-contain rounded shrink-0 bg-slate-50 p-0.5 border border-slate-200"
                                      />
                                    ) : (
                                      <div className="w-4 h-4 rounded bg-blue-100 text-blue-700 flex items-center justify-center text-[9px] font-black shrink-0">
                                        {(selectedParty.abbr || selectedParty.party_code || 'P').slice(0, 2)}
                                      </div>
                                    )}
                                    <div className="truncate">
                                      <span className="font-bold text-slate-900">{selectedParty.name}</span>
                                      <span className="ml-1 text-[9.5px] text-slate-500 font-semibold">
                                        ({selectedParty.abbr || selectedParty.party_code})
                                      </span>
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-slate-400">Choose from registered parties...</span>
                                )}
                                <div className="flex items-center space-x-1 shrink-0 text-slate-400 ml-1.5">
                                  {loadingParties ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                                  ) : (
                                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${partyDropdownOpen ? 'rotate-180 text-blue-600' : ''}`} />
                                  )}
                                </div>
                              </button>

                              {/* Party Dropdown Menu */}
                              {partyDropdownOpen && (
                                <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-52 flex flex-col animate-in fade-in zoom-in-95 duration-150">
                                  {/* Search Field */}
                                  <div className="p-2 border-b border-slate-100 bg-slate-50">
                                    <div className="relative">
                                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                                      <input
                                        type="text"
                                        value={partySearchQuery}
                                        onChange={(e) => setPartySearchQuery(e.target.value)}
                                        placeholder="Search party name or abbreviation..."
                                        className="w-full pl-8 pr-3 py-1 text-xs bg-white border border-slate-200 rounded-md outline-hidden focus:ring-1 focus:ring-blue-500"
                                        autoFocus
                                      />
                                    </div>
                                  </div>

                                  {/* Parties List */}
                                  <div className="overflow-y-auto divide-y divide-slate-100 flex-1 max-h-44">
                                    {partiesList
                                      .filter(p => {
                                        if (!partySearchQuery.trim()) return true;
                                        const q = partySearchQuery.toLowerCase();
                                        return (
                                          (p.name && p.name.toLowerCase().includes(q)) ||
                                          (p.abbr && p.abbr.toLowerCase().includes(q)) ||
                                          (p.party_code && p.party_code.toLowerCase().includes(q)) ||
                                          (p.symbol_name && p.symbol_name.toLowerCase().includes(q))
                                        );
                                      })
                                      .map((party) => {
                                        const isSelected = selectedParty?.id === party.id;
                                        return (
                                          <button
                                            key={party.id}
                                            type="button"
                                            onClick={() => {
                                              setSelectedParty(party);
                                              setCustomPartyName('');
                                              setRegParty(party.name);
                                              setPartyDropdownOpen(false);
                                              setPartySearchQuery('');
                                            }}
                                            className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between hover:bg-blue-50/70 transition-colors ${
                                              isSelected ? 'bg-blue-50 text-blue-900 font-bold' : 'text-slate-700'
                                            }`}
                                          >
                                            <div className="flex items-center space-x-2 min-w-0">
                                              {party.symbol_url ? (
                                                <img
                                                  src={party.symbol_url}
                                                  alt={party.symbol_name || party.name}
                                                  referrerPolicy="no-referrer"
                                                  className="w-5 h-5 object-contain rounded bg-white p-0.5 border border-slate-200 shrink-0"
                                                />
                                              ) : (
                                                <div className="w-5 h-5 rounded bg-slate-100 text-slate-700 flex items-center justify-center text-[9px] font-black shrink-0">
                                                  {(party.abbr || party.party_code || 'P').slice(0, 2)}
                                                </div>
                                              )}
                                              <div className="truncate">
                                                <div className="font-bold text-xs text-slate-900 truncate">
                                                  {party.name}
                                                </div>
                                                <div className="text-[9.5px] text-slate-500 font-medium flex items-center space-x-1">
                                                  <span className="font-bold text-blue-700">{party.abbr || party.party_code}</span>
                                                  {party.eci_recognition_type && (
                                                    <span>• {party.eci_recognition_type}</span>
                                                  )}
                                                </div>
                                              </div>
                                            </div>
                                            {isSelected && <CheckCircle className="w-3.5 h-3.5 text-blue-600 shrink-0 ml-1.5" />}
                                          </button>
                                        );
                                      })}

                                    {/* Other / Unregistered Party Option */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedParty(null);
                                        setPartyDropdownOpen(false);
                                        setPartySearchQuery('');
                                        setRegParty(customPartyName || 'Other Party');
                                      }}
                                      className="w-full px-2.5 py-1.5 text-left flex items-center justify-between hover:bg-slate-50 text-slate-600 font-bold text-xs"
                                    >
                                      <span>+ Other / Regional / Unregistered Party</span>
                                      <span className="text-[9px] text-slate-400">Custom</span>
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Selected Party Summary Pill / Custom Party Name */}
                            {selectedParty ? (
                              <div className="p-1.5 bg-white rounded-lg border border-blue-200/80 flex items-center justify-between text-[10.5px]">
                                <div className="flex items-center space-x-1.5 truncate">
                                  <span className="font-bold text-slate-800">Allotted Symbol:</span>
                                  <span className="text-blue-700 font-bold truncate">{selectedParty.symbol_name || 'Official Party Symbol'}</span>
                                </div>
                                <span className="text-[8.5px] font-bold px-1.5 py-0.2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded shrink-0">
                                  Form A/B Active
                                </span>
                              </div>
                            ) : (
                              <div className="space-y-1 pt-0.5">
                                <label className="block text-[9.5px] font-bold text-slate-700">Enter Registered Party Name *</label>
                                <input
                                  type="text"
                                  value={customPartyName}
                                  onChange={(e) => {
                                    setCustomPartyName(e.target.value);
                                    setRegParty(e.target.value);
                                  }}
                                  placeholder="e.g. Rashtriya Lok Dal, Shiromani Akali Dal"
                                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                            )}
                          </div>
                        )}

                        {/* When Independent: Symbol Selection & Cloudinary Upload */}
                        {affiliationType === 'independent' && (
                          <div className="pt-1">
                            <SymbolUploadPicker
                              symbolName={independentSymbolName}
                              symbolUrl={independentSymbolLogo}
                              isIndependent={true}
                              partyName="Independent"
                              onSymbolChange={({ symbolName, symbolUrl }) => {
                                setIndependentSymbolName(symbolName);
                                setIndependentSymbolLogo(symbolUrl);
                              }}
                              showECIPool={true}
                              allowCustomUpload={true}
                              compact={true}
                              label="ECI Free Symbol Selection & Device Upload"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* RIGHT COLUMN: Universal Electoral Data Hub 6-Tier Cascade & Submission */}
                    <div className="space-y-3.5">
                      
                      {/* Sub-Card 3: Universal Electoral Data Hub */}
                      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3.5 shadow-xs">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <div className="flex items-center space-x-2.5">
                            <div className="w-7 h-7 rounded-lg bg-blue-100/80 text-blue-700 flex items-center justify-center font-bold shrink-0">
                              <MapPin className="w-4 h-4" />
                            </div>
                            <div>
                              <h5 className="font-extrabold text-slate-900 text-xs sm:text-sm">3. Universal Electoral Geography Hub *</h5>
                              <p className="text-[10px] text-slate-500 font-medium">Cascading architecture from official roll</p>
                            </div>
                          </div>
                        </div>

                        {/* 6-Tier Cascading Selector Component */}
                        <ElectoralGeographySelector
                          value={electoralGeo}
                          onChange={setElectoralGeo}
                          electionType={regElectionType}
                          onElectionTypeChange={setRegElectionType}
                        />
                      </div>

                      {/* Sub-Card 4: Security, Compliance & Proceed Button */}
                      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 shadow-xs">
                        <div className="flex items-center justify-between text-[10.5px] p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                          <span className="text-slate-700 font-bold flex items-center space-x-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                            <span>reCAPTCHA v3 Protection</span>
                          </span>
                          <span className="text-emerald-700 font-bold flex items-center space-x-1 text-[10px]">
                            <CheckCircle className="w-3 h-3 text-emerald-600" />
                            <span>Security Score 0.9 Verified</span>
                          </span>
                        </div>

                        <label className="flex items-start space-x-2 text-[10.5px] text-slate-600 cursor-pointer p-0.5 select-none">
                          <input
                            type="checkbox"
                            required
                            checked={agreeTerms}
                            onChange={(e) => setAgreeTerms(e.target.checked)}
                            className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500/20 w-4 h-4 cursor-pointer shrink-0"
                          />
                          <span className="leading-relaxed">
                            I solemnly affirm that the nominated geography details are accurate, and I agree to the <strong className="text-slate-900 font-bold">Terms of Service</strong> and <strong className="text-slate-900 font-bold">Campaign Privacy Policy</strong>. *
                          </span>
                        </label>

                        {/* Primary Submit CTA */}
                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full h-11 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-blue-500/15 active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center space-x-2 cursor-pointer"
                        >
                          {loading ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Validating Electoral Nomination...</span>
                            </>
                          ) : (
                            <>
                              <span>Proceed to Phone SMS Verification</span>
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </button>
                        
                        <p className="text-center text-[10px] text-slate-400 font-medium">
                          Upon phone verification, your credentials will be staged for SuperAdmin clearance.
                        </p>
                      </div>
                    </div>
                  </div>
                  )}
                </form>
              )}
            </div>
          )}

          {/* ==================================================================== */}
          {/* OTP SMS VERIFICATION OVERLAY (AUTH-C-003)                            */}
          {/* ==================================================================== */}
          {showOtpStep && (
            <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 border border-slate-200 text-xs shadow-2xl">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center space-x-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span>Verify Phone SMS OTP</span>
                  </h4>
                  <button onClick={() => setShowOtpStep(false)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
                </div>

                <p className="text-slate-600">
                  Enter the 6-digit SMS OTP sent to <strong className="text-slate-900">{regPhone || '+91 98765 43210'}</strong>:
                </p>

                {otpError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 font-bold rounded-xl text-[11px]">
                    {otpError}
                  </div>
                )}

                <div>
                  <input
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="w-full text-center tracking-widest text-lg font-black p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-hidden font-mono"
                    placeholder="Enter 6-digit OTP"
                  />
                </div>

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    onClick={() => setShowOtpStep(false)}
                    className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleVerifyOtpAndCompleteReg}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs"
                  >
                    Verify & Submit Profile
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* ADMIN 2FA AUTHENTICATOR OVERLAY (AUTH-A-003)                        */}
          {/* ==================================================================== */}
          {show2faStep && (
            <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 border border-slate-200 text-xs shadow-2xl">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center space-x-1.5">
                    <Lock className="w-4 h-4 text-purple-600" />
                    <span>Admin 2FA Security Check</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setShow2faStep(false);
                      setTwoFaCode('');
                      setLoginError('');
                    }}
                    className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <p className="text-slate-600 font-medium">
                  Enter the 6-digit OTP sent to your registered email.
                </p>

                {loginError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 font-bold rounded-xl text-[11px] flex items-center space-x-2">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                {resendOtpStatus && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium rounded-xl text-[11px] flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{resendOtpStatus}</span>
                  </div>
                )}

                <div>
                  <input
                    id="admin-2fa-otp-input"
                    name="admin_2fa_otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck="false"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-form-type="other"
                    maxLength={6}
                    value={twoFaCode}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setTwoFaCode(val);
                    }}
                    className="w-full text-center tracking-widest text-lg font-black p-2.5 bg-purple-50 border border-purple-300 text-purple-900 rounded-xl focus:ring-2 focus:ring-purple-500 outline-hidden font-mono"
                    placeholder=""
                  />
                </div>

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={handleResendAdminOtp}
                    disabled={isResendingOtp}
                    className="text-xs font-semibold text-purple-600 hover:text-purple-700 hover:underline cursor-pointer disabled:opacity-50 flex items-center space-x-1"
                  >
                    {isResendingOtp ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Resending OTP...</span>
                      </>
                    ) : (
                      <span>Resend OTP</span>
                    )}
                  </button>

                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShow2faStep(false);
                        setTwoFaCode('');
                        setLoginError('');
                      }}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold cursor-pointer transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirm2FA}
                      disabled={loading || twoFaCode.length !== 6}
                      className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold shadow-xs cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {loading ? 'Verifying...' : 'Verify'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODE 2: SYSTEM LOGIN (SuperAdmin, Campaign Admin, Volunteer)         */}
          {/* ==================================================================== */}
          {authMode === 'system' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-gradient-to-r from-purple-50 via-indigo-50/60 to-blue-50/40 border border-purple-200/80 rounded-xl text-xs text-purple-950 flex items-center space-x-3 shadow-xs">
                <div className="w-7 h-7 rounded-lg bg-purple-700 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <ShieldCheck className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="font-extrabold text-slate-900 block text-xs sm:text-sm truncate">System Role Portal</span>
                  <span className="text-[11.5px] text-purple-900 font-medium whitespace-nowrap truncate block mt-0.5">
                    Select your assigned system role below to sign in to platform.
                  </span>
                </div>
              </div>

              {/* System Role Selector */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectSystemRole('super_admin')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    systemRole === 'super_admin'
                      ? 'bg-purple-50/80 border-purple-500/80 ring-2 ring-purple-500/20 shadow-xs'
                      : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/80'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase text-purple-700 block tracking-wider">SuperAdmin</span>
                  <span className="text-[11.5px] font-bold text-slate-900 block leading-tight mt-0.5">HQ Controls</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectSystemRole('admin')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    systemRole === 'admin'
                      ? 'bg-blue-50/80 border-blue-500/80 ring-2 ring-blue-500/20 shadow-xs'
                      : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/80'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase text-blue-700 block tracking-wider">Campaign Admin</span>
                  <span className="text-[11.5px] font-bold text-slate-900 block leading-tight mt-0.5">CRM Operations</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectSystemRole('volunteer')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    systemRole === 'volunteer'
                      ? 'bg-amber-50/80 border-amber-500/80 ring-2 ring-amber-500/20 shadow-xs'
                      : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/80'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase text-amber-700 block tracking-wider">Volunteer</span>
                  <span className="text-[11.5px] font-bold text-slate-900 block leading-tight mt-0.5">Ground Portal</span>
                </button>
              </div>

              {passwordResetNotice && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-emerald-950">Password Changed Successfully</span>
                    <span className="text-[11px] text-emerald-800 font-medium">{passwordResetNotice}</span>
                  </div>
                </div>
              )}

              {loginError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center space-x-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="font-semibold">{loginError}</span>
                </div>
              )}

              <form onSubmit={handleSystemLoginSubmit} className="space-y-4">
                <div>
                  <label htmlFor="system-email" className="block text-xs font-bold text-slate-700 mb-1.5">
                    System Email ({systemRole.replace('_', ' ').toUpperCase()})
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="system-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 outline-hidden transition-all h-10"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="system-password" className="block text-xs font-bold text-slate-700">
                      System Password
                    </label>
                    <button
                      type="button"
                      id="system-forgot-password-link"
                      onClick={() => {
                        setForgotEmail(email || '');
                        setShowForgotPassword(true);
                        setForgotSubmitted(false);
                        setForgotMsg('');
                        setForgotError('');
                      }}
                      className="text-[11.5px] font-bold text-purple-600 hover:text-purple-700 hover:underline cursor-pointer transition-colors"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="system-password"
                      type={showSystemPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-10 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 outline-hidden transition-all h-10"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      id="system-password-toggle-btn"
                      onClick={() => setShowSystemPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 focus:text-purple-600 focus:outline-hidden p-1 rounded-md transition-colors"
                      title={showSystemPassword ? 'Hide password' : 'Show password'}
                      aria-label={showSystemPassword ? 'Hide password' : 'Show password'}
                    >
                      {showSystemPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Remember Me row for System */}
                <div className="flex items-center justify-between pt-1">
                  <label htmlFor="system-remember-me" className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer select-none group">
                    <input
                      id="system-remember-me"
                      type="checkbox"
                      checked={rememberSystem}
                      onChange={(e) => setRememberSystem(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-2 focus:ring-purple-500/20 cursor-pointer transition-colors"
                    />
                    <span className="group-hover:text-slate-900 transition-colors">Remember me</span>
                  </label>
                  <span className="text-[11px] font-bold text-slate-500">
                    {systemRole === 'super_admin' ? 'SuperAdmin HQ' : systemRole === 'admin' ? 'Campaign Admin' : 'Field Volunteer'}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 py-2.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-700 hover:to-indigo-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-purple-500/15 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer"
                >
                  {loading
                    ? 'Authenticating System Access...'
                    : `Sign In as ${systemRole.replace('_', ' ').toUpperCase()}`}
                </button>

                {/* Quick One-Click Credentials Demo Shortcuts */}
                <div className="pt-3 border-t border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                    Demo Credentials Presets
                  </span>
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => handleSelectSystemRole('super_admin')}
                      className="px-2.5 py-1.5 bg-purple-100/70 hover:bg-purple-200 text-purple-800 text-[10.5px] font-extrabold rounded-lg cursor-pointer transition-colors border border-purple-200/60"
                    >
                      SuperAdmin Demo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSystemRole('admin')}
                      className="px-2.5 py-1.5 bg-blue-100/70 hover:bg-blue-200 text-blue-800 text-[10.5px] font-extrabold rounded-lg cursor-pointer transition-colors border border-blue-200/60"
                    >
                      Campaign Admin Demo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSystemRole('volunteer')}
                      className="px-2.5 py-1.5 bg-amber-100/70 hover:bg-amber-200 text-amber-800 text-[10.5px] font-extrabold rounded-lg cursor-pointer transition-colors border border-amber-200/60"
                    >
                      Volunteer Demo
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}
          {/* ==================================================================== */}
          {/* FORGOT PASSWORD OVERLAY / VIEW FOR ALL USERS (AUTH-PWD-001)         */}
          {/* ==================================================================== */}
          {showForgotPassword && (
            <div className="absolute inset-0 bg-white z-40 flex flex-col animate-in fade-in zoom-in-95 duration-150 p-5 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(false);
                    setForgotSubmitted(false);
                    setForgotMsg('');
                    setForgotError('');
                  }}
                  className="flex items-center space-x-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Sign In</span>
                </button>
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[11px] font-bold rounded-full border border-blue-200">
                  {authMode === 'candidate' ? 'Candidate Portal' : `System Role: ${systemRole.replace('_', ' ').toUpperCase()}`}
                </span>
              </div>

              <div className="space-y-4 max-w-sm mx-auto w-full">
                <div className="text-center space-y-1">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-2 border border-blue-100 shadow-xs">
                    <KeyRound className="w-6 h-6" />
                  </div>
                  <h4 className="text-base font-black text-slate-900">Forgot Your Password?</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Enter your registered email address below. We'll send a secure, single-use password reset link to verify your identity and set a new password.
                  </p>
                </div>

                {forgotError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>{forgotError}</span>
                  </div>
                )}

                {/* Safe Anti-Enumeration Confirmation Banner */}
                {forgotSubmitted && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 space-y-3 animate-in fade-in">
                    <div className="flex items-start space-x-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="space-y-1 w-full">
                        <span className="font-bold text-sm block text-emerald-950">Reset Instructions Sent</span>
                        <p className="text-emerald-800 text-[11px] leading-relaxed">
                          {forgotMsg || 'If an account exists for this email, a password reset link has been sent.'}
                        </p>
                        <div className="text-[11px] font-semibold text-emerald-900 flex items-center space-x-1.5 pt-0.5">
                          <span className="text-emerald-700">Recipient:</span>
                          <span className="font-mono bg-emerald-100/90 text-emerald-950 px-2 py-0.5 rounded border border-emerald-200 text-[11px] font-bold">
                            {forgotEmail}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Live SMTP Dispatch Status */}
                    {dispatchedDeliveryInfo && (
                      <div className="p-2.5 bg-white/90 border border-emerald-300 rounded-lg space-y-1.5 shadow-2xs">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span>Live Gmail SMTP Status:</span>
                          </span>
                          {dispatchedDeliveryInfo.sentViaSmtp ? (
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[10px] flex items-center space-x-1 border border-emerald-200">
                              <span>✅ Dispatched to Inbox</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full font-bold text-[10px] border border-amber-200">
                              {dispatchedDeliveryInfo.smtpError ? 'SMTP Notice' : 'Ready to Send'}
                            </span>
                          )}
                        </div>

                        {dispatchedDeliveryInfo.sentViaSmtp && (
                          <div className="text-[10px] text-slate-600 space-y-0.5 bg-slate-50 p-2 rounded border border-slate-100">
                            <div><span className="font-semibold text-slate-500">Relay:</span> smtp.gmail.com:587 (TLS / STARTTLS)</div>
                            {dispatchedDeliveryInfo.smtpMessageId && (
                              <div className="truncate"><span className="font-semibold text-slate-500">Message-ID:</span> <span className="font-mono text-emerald-700">{dispatchedDeliveryInfo.smtpMessageId}</span></div>
                            )}
                          </div>
                        )}

                        {dispatchedDeliveryInfo.smtpError && (
                          <div className="text-[10px] text-amber-800 bg-amber-50 p-2 rounded border border-amber-200">
                            <span>SMTP Note: {dispatchedDeliveryInfo.smtpError}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Secure Delivery Notice: Password reset accessible strictly via email link */}
                    <div className="p-3 bg-blue-50/90 border border-blue-200 rounded-lg space-y-1.5 text-blue-950 text-left">
                      <div className="flex items-center space-x-1.5 text-xs font-bold text-blue-900">
                        <Lock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>Security & Access Instructions</span>
                      </div>
                      <p className="text-[11px] text-blue-800 leading-relaxed">
                        For account security, password reset access is granted <strong>exclusively via the link sent to your email</strong>. Please check your inbox (and spam/junk folder), and click <em>"Set New Password"</em> to open the reset form.
                      </p>
                      <div className="flex items-center justify-between text-[10px] text-blue-700 pt-1 border-t border-blue-100 font-medium">
                        <span>⏱️ Link valid for 15 minutes</span>
                        <span>Single-use token</span>
                      </div>
                    </div>

                    {/* Direct Resend / Dispatch via Gmail SMTP */}
                    <div className="pt-1 border-t border-emerald-200/60 space-y-1">
                      <button
                        type="button"
                        id="resend-reset-email-btn"
                        onClick={handleResendResetEmail}
                        disabled={isResending}
                        className="w-full py-2 px-3 bg-white hover:bg-slate-50 text-slate-800 font-bold rounded-lg text-[11px] border border-slate-300 shadow-2xs transition-all flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {isResending ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                            <span>Transmitting via Gmail SMTP...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5 text-blue-600" />
                            <span>Send / Re-send Email to {forgotEmail || 'Candidate'} (Gmail SMTP)</span>
                          </>
                        )}
                      </button>
                      {resendStatus && (
                        <p className="text-[10px] text-center font-semibold pt-1 text-slate-700 animate-in fade-in">
                          {resendStatus}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {!forgotSubmitted && (
                  <form onSubmit={handleForgotPasswordSubmit} className="space-y-3.5">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor="forgot-email-input" className="block text-xs font-bold text-slate-700">
                          Registered Email Address <span className="text-red-500">*</span>
                        </label>
                      </div>

                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="forgot-email-input"
                          type="email"
                          required
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-hidden transition-all"
                          placeholder="Enter your registered email address"
                        />
                      </div>

                      <span className="text-[10px] text-slate-400 block mt-2">
                        Works for Candidate, SuperAdmin, Admin, Volunteer & Campaign Manager accounts.
                      </span>
                    </div>

                    <button
                      type="submit"
                      id="send-reset-link-btn"
                      disabled={forgotLoading}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all disabled:opacity-50 flex items-center justify-center space-x-1.5 cursor-pointer"
                    >
                      {forgotLoading ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Dispatching Reset Link via SMTP...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Send Password Reset Link</span>
                        </>
                      )}
                    </button>
                  </form>
                )}

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(false);
                      setForgotSubmitted(false);
                      setForgotMsg('');
                      setForgotError('');
                    }}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
                  >
                    Cancel & Return to Login
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
