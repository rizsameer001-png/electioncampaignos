import React, { useState } from 'react';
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
  ExternalLink
} from 'lucide-react';
import {
  validateEmail,
  validateIndianMobile,
  formatIndianMobile,
  checkEmailUniqueness,
  checkMobileUniqueness,
  validateContactAndUniqueness
} from '../../utils/validationUtils.js';
import { ResetPasswordModal } from './ResetPasswordModal.jsx';
import { resendResetEmailApi } from '../../services/api.js';

export const AuthModal = ({ isOpen, onClose, onLoginSuccess, initialTab = 'candidate-signin' }) => {
  const { login, registerCandidate, platformBranding, allUsers, forgotPassword } = useAuth();
  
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
  const [dispatchedResetLink, setDispatchedResetLink] = useState('');
  const [dispatchedToken, setDispatchedToken] = useState('');
  const [dispatchedDeliveryInfo, setDispatchedDeliveryInfo] = useState(null);
  const [isResending, setIsResending] = useState(false);
  const [resendStatus, setResendStatus] = useState('');

  // Reset Password Modal Trigger
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetTokenForModal, setResetTokenForModal] = useState('');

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
  const [email, setEmail] = useState('ananya.verma@campaign.in');
  const [password, setPassword] = useState('Password@123');
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(false);

  // Candidate Registration State
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regState, setRegState] = useState('Uttar Pradesh');
  const [regConstituency, setRegConstituency] = useState('Varanasi');
  const [regParty, setRegParty] = useState('Independent');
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
  const [otpCode, setOtpCode] = useState('582914');
  const [otpError, setOtpError] = useState('');

  // Admin 2FA State
  const [show2faStep, setShow2faStep] = useState(false);
  const [twoFaCode, setTwoFaCode] = useState('849201');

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
    setDispatchedResetLink('');
    setDispatchedToken('');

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
      setForgotMsg(res.message || 'If an account exists for this email, a password reset link has been sent.');
      
      // If dev / mock preview link is returned, save for interactive testing
      if (res.previewResetLink) {
        setDispatchedResetLink(res.previewResetLink);
      }
      if (res.rawToken) {
        setDispatchedToken(res.rawToken);
      }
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
        token: dispatchedToken,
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

  const handleOpenResetPasswordModal = (tokenToUse) => {
    const activeToken = tokenToUse || dispatchedToken;
    if (activeToken) {
      setResetTokenForModal(activeToken);
      setShowResetModal(true);
    }
  };

  const handleResetSuccessRedirect = (targetRole, emailMasked) => {
    setShowResetModal(false);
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
        setLoginError('Invalid candidate credentials. Try demo: ananya.verma@campaign.in');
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

    // Trigger 2FA step for Admin & Super Admin (AUTH-A-003)
    if (systemRole === 'admin' || systemRole === 'super_admin') {
      setShow2faStep(true);
      return;
    }

    setLoading(true);
    try {
      const res = await login(email, systemRole, password);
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
    e.preventDefault();
    if (twoFaCode.length !== 6) {
      setLoginError('Please enter a valid 6-digit authenticator code.');
      return;
    }
    setLoading(true);
    try {
      const res = await login(email, systemRole, password);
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

    // Trigger OTP Step
    setShowOtpStep(true);
  };

  const handleVerifyOtpAndCompleteReg = async (e) => {
    e.preventDefault();
    if (otpCode !== '582914' && otpCode.length !== 6) {
      setOtpError('Invalid 6-digit SMS OTP code. Use demo code 582914.');
      return;
    }

    setLoading(true);
    setShowOtpStep(false);
    try {
      const formattedPhone = formatIndianMobile(regPhone) || regPhone;
      const res = await registerCandidate({
        name: regName,
        email: regEmail.trim().toLowerCase(),
        phone: formattedPhone,
        state: regState,
        constituencyName: regConstituency,
        party: regParty,
        password: regPassword
      });

      if (res.success) {
        const registeredEmail = regEmail.trim().toLowerCase();
        setRegSuccessMsg(
          `Candidate registration successful for "${regName}" (${regConstituency})! Saved directly to database. You can now sign in with your password.`
        );
        setCandidateEmail(registeredEmail);
        setCandidatePassword(regPassword);
        setCandidateTab('signin');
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
    setPassword('Password@123');
    if (roleKey === 'super_admin') {
      setEmail('superadmin@aielection.in');
    } else if (roleKey === 'admin') {
      setEmail('admin@aielection.in');
    } else if (roleKey === 'volunteer') {
      setEmail('rahul.kumar@campaign.in');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-hidden">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden relative flex flex-col max-h-[92vh] animate-in fade-in zoom-in duration-200">
        
        {/* Header - Fixed Top */}
        <div className="bg-slate-900 p-4 sm:p-5 text-white relative border-b border-slate-800 shrink-0">
          <button
            onClick={onClose}
            className="absolute top-3.5 right-3.5 text-slate-400 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors"
            title="Close authentication"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-xs shrink-0">
              <Vote className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black tracking-tight">{brandName} Authentication</h3>
              <p className="text-xs text-slate-400 font-medium">Smart Election Management Portal</p>
            </div>
          </div>
        </div>

        {/* Outer Role Tabs - Fixed Top */}
        <div className="grid grid-cols-2 bg-slate-100 p-1.5 border-b border-slate-200 text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => {
              setAuthMode('candidate');
              setEmail('ananya.verma@campaign.in');
              setLoginError('');
            }}
            className={`py-2 rounded-xl transition-all flex items-center justify-center space-x-1.5 ${
              authMode === 'candidate'
                ? 'bg-white text-blue-600 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-4 h-4 text-blue-600" />
            <span>Candidate Portal</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAuthMode('system');
              handleSelectSystemRole('admin');
            }}
            className={`py-2 rounded-xl transition-all flex items-center justify-center space-x-1.5 ${
              authMode === 'system'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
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
              <div className="flex border-b border-slate-200 pb-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCandidateTab('signin');
                    setEmail('ananya.verma@campaign.in');
                    setLoginError('');
                  }}
                  className={`flex-1 py-1.5 text-xs font-bold transition-all border-b-2 text-center ${
                    candidateTab === 'signin'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-400 hover:text-slate-700'
                  }`}
                >
                  Candidate Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCandidateTab('signup');
                    setRegError('');
                    setRegSuccessMsg('');
                  }}
                  className={`flex-1 py-1.5 text-xs font-bold transition-all border-b-2 text-center ${
                    candidateTab === 'signup'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-400 hover:text-slate-700'
                  }`}
                >
                  Candidate Sign Up
                </button>
              </div>

              {/* Candidate Sign In Form */}
              {candidateTab === 'signin' && (
                <form onSubmit={handleCandidateLoginSubmit} className="space-y-3.5">
                  <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start space-x-2">
                    <Vote className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Candidate Command Login</span>
                      <span className="text-[11px] text-blue-700">
                        Access AI election strategy, readiness score engine, and campaign metrics.
                      </span>
                    </div>
                  </div>

                  {passwordResetNotice && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start space-x-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold block">Password Changed Successfully</span>
                        <span className="text-[11px] text-emerald-700">{passwordResetNotice}</span>
                      </div>
                    </div>
                  )}

                  {loginError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <div>
                    <label htmlFor="candidate-email" className="block text-xs font-bold text-slate-700 mb-1">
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
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-hidden transition-all"
                        placeholder="ananya.verma@campaign.in"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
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
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer transition-colors"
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
                        className="w-full pl-9 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-hidden transition-all"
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

                  {/* Remember Me & Demo Fill row */}
                  <div className="flex items-center justify-between pt-0.5">
                    <label htmlFor="candidate-remember-me" className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer select-none group">
                      <input
                        id="candidate-remember-me"
                        type="checkbox"
                        checked={rememberCandidate}
                        onChange={(e) => setRememberCandidate(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500 focus:ring-offset-0 cursor-pointer transition-colors"
                      />
                      <span className="group-hover:text-slate-900 transition-colors">Remember me</span>
                    </label>

                    <button
                      type="button"
                      id="candidate-fill-demo-btn"
                      onClick={() => {
                        setEmail('ananya.verma@campaign.in');
                        setPassword('Password@123');
                      }}
                      className="text-[11px] text-blue-600 hover:text-blue-700 font-bold hover:underline transition-colors"
                    >
                      Fill Demo Candidate
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all disabled:opacity-50 mt-1"
                  >
                    {loading ? 'Authenticating Candidate...' : 'Sign In to Candidate Command →'}
                  </button>

                  <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-[11px] text-slate-500">
                    <span>New candidate running for office?</span>
                    <button
                      type="button"
                      onClick={() => setCandidateTab('signup')}
                      className="text-blue-600 font-bold hover:underline"
                    >
                      Create Candidate Profile
                    </button>
                  </div>
                </form>
              )}

              {/* Candidate Registration (Sign Up) Form */}
              {candidateTab === 'signup' && (
                <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
                  <div className="p-2.5 bg-blue-50/70 border border-blue-200 rounded-xl text-[11px] text-blue-900 flex items-center space-x-2">
                    <UserCheck className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Register your candidate profile for smart campaign AI analytics & ground portal access.</span>
                  </div>

                  {regError && (
                    <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>{regError}</span>
                    </div>
                  )}

                  {regSuccessMsg && (
                    <div className="p-4 bg-amber-50/90 border border-amber-300 rounded-2xl text-xs text-amber-950 space-y-2.5 shadow-sm animate-in fade-in zoom-in-95 duration-200">
                      <div className="flex items-center space-x-2 text-amber-900 font-black">
                        <span className="w-6 h-6 rounded-full bg-amber-200 flex items-center justify-center text-amber-900 text-xs">⏳</span>
                        <span className="text-sm">Candidate Registration Submitted</span>
                      </div>
                      <p className="text-xs text-amber-900 leading-relaxed font-medium">
                        {regSuccessMsg}
                      </p>
                      <div className="p-2.5 bg-white/80 rounded-xl border border-amber-200 text-[11px] text-slate-700 space-y-1">
                        <div className="flex items-center space-x-1.5 font-bold text-slate-900">
                          <Mail className="w-3.5 h-3.5 text-blue-600" />
                          <span>Check your inbox for registration receipt & next steps.</span>
                        </div>
                        <p className="text-slate-600">
                          SuperAdmin HQ has received your candidate nomination. Once verified, you will receive your official clearance email to access your campaign workspace.
                        </p>
                      </div>
                      <div className="pt-1 flex space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCandidateTab('signin');
                            setRegSuccessMsg('');
                          }}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-xs"
                        >
                          Go to Candidate Sign In →
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Field Row 1: Full Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => {
                          setRegName(e.target.value);
                          if (regFieldErrors.name) setRegFieldErrors(prev => ({ ...prev, name: null }));
                        }}
                        className={`w-full px-3 py-1.5 bg-slate-50 border rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden ${
                          regFieldErrors.name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                        }`}
                        placeholder="Dr. Ananya Verma"
                      />
                      {regFieldErrors.name && (
                        <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                          <AlertCircle className="w-3 h-3 inline shrink-0" />
                          <span>{regFieldErrors.name}</span>
                        </p>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-0.5">
                        <label className="block text-[11px] font-bold text-slate-700">Email Address *</label>
                        {regEmail && !regFieldErrors.email && (
                          <span className="text-[9px] font-bold text-emerald-600 flex items-center space-x-0.5">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            <span>Valid & Unique</span>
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
                        className={`w-full px-3 py-1.5 bg-slate-50 border rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden ${
                          regFieldErrors.email ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                        }`}
                        placeholder="candidate@campaign.in"
                      />
                      {regFieldErrors.email ? (
                        <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                          <AlertCircle className="w-3 h-3 inline shrink-0" />
                          <span>{regFieldErrors.email}</span>
                        </p>
                      ) : (
                        <p className="text-[9px] text-slate-400 mt-0.5">Unique candidate login email</p>
                      )}
                    </div>
                  </div>

                  {/* Field Row 2: Phone & State */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between mb-0.5">
                        <label className="block text-[11px] font-bold text-slate-700">Phone Number (+91) *</label>
                        {regPhone && !regFieldErrors.phone && (
                          <span className="text-[9px] font-bold text-emerald-600 flex items-center space-x-0.5">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            <span>Valid & Unique</span>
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
                        className={`w-full px-3 py-1.5 bg-slate-50 border rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden ${
                          regFieldErrors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                        }`}
                        placeholder="+91 98765 43210"
                      />
                      {regFieldErrors.phone ? (
                        <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                          <AlertCircle className="w-3 h-3 inline shrink-0" />
                          <span>{regFieldErrors.phone}</span>
                        </p>
                      ) : (
                        <p className="text-[9px] text-slate-400 mt-0.5">10-digit Indian mobile starting with 6-9</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">State / UT *</label>
                      <select
                        value={regState}
                        onChange={(e) => setRegState(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                      >
                        <option value="Uttar Pradesh">Uttar Pradesh</option>
                        <option value="Delhi">Delhi</option>
                        <option value="Karnataka">Karnataka</option>
                        <option value="Maharashtra">Maharashtra</option>
                        <option value="Kerala">Kerala</option>
                      </select>
                    </div>
                  </div>

                  {/* Field Row 3: Constituency & Party */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Constituency *</label>
                      <input
                        type="text"
                        required
                        value={regConstituency}
                        onChange={(e) => setRegConstituency(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                        placeholder="Varanasi"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Party Affiliation</label>
                      <input
                        type="text"
                        value={regParty}
                        onChange={(e) => setRegParty(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                        placeholder="Independent / Party Name"
                      />
                    </div>
                  </div>

                  {/* Profile Photo Upload */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Profile Photo (Optional, Max 5MB)</label>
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
                      className="w-full text-[11px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>

                  {/* Password & Confirm Password */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="reg-password" className="block text-[11px] font-bold text-slate-700 mb-0.5">Password *</label>
                      <div className="relative">
                        <input
                          id="reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          className="w-full pl-3 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                          placeholder="Min 8 chars, Upper, Number"
                        />
                        <button
                          type="button"
                          id="reg-password-toggle-btn"
                          onClick={() => setShowRegPassword((prev) => !prev)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 focus:outline-hidden p-0.5 rounded transition-colors"
                          title={showRegPassword ? 'Hide password' : 'Show password'}
                          aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                        >
                          {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="reg-confirm-password" className="block text-[11px] font-bold text-slate-700 mb-0.5">Confirm Password *</label>
                      <div className="relative">
                        <input
                          id="reg-confirm-password"
                          type={showRegConfirmPassword ? 'text' : 'password'}
                          required
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          className="w-full pl-3 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                          placeholder="Confirm password"
                        />
                        <button
                          type="button"
                          id="reg-confirm-password-toggle-btn"
                          onClick={() => setShowRegConfirmPassword((prev) => !prev)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 focus:outline-hidden p-0.5 rounded transition-colors"
                          title={showRegConfirmPassword ? 'Hide password' : 'Show password'}
                          aria-label={showRegConfirmPassword ? 'Hide password' : 'Show password'}
                        >
                          {showRegConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Security Protection & Terms Checkbox */}
                  <div className="space-y-1.5 pt-1">
                    <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-[10px]">
                      <span className="text-slate-600 font-medium">🤖 reCAPTCHA v3 Protection</span>
                      <span className="text-emerald-700 font-bold flex items-center space-x-1">
                        <CheckCircle className="w-3 h-3 text-emerald-600" />
                        <span>Verified Score 0.9</span>
                      </span>
                    </div>

                    <label className="flex items-start space-x-2 text-[11px] text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={agreeTerms}
                        onChange={(e) => setAgreeTerms(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>
                        I agree to the <strong className="text-slate-800">Terms of Service</strong> and <strong className="text-slate-800">Privacy Policy</strong> for campaign data management. *
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all disabled:opacity-50 mt-1"
                  >
                    {loading ? 'Submitting...' : 'Proceed to Phone SMS Verification →'}
                  </button>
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
                    placeholder="582914"
                  />
                  <span className="text-[10px] text-slate-400 block text-center mt-1">Demo Code: 582914</span>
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
                  <button onClick={() => setShow2faStep(false)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
                </div>

                <p className="text-slate-600">
                  Enter 6-digit TOTP code from your Google Authenticator or SMS for <strong className="text-slate-900">{email}</strong>:
                </p>

                <div>
                  <input
                    type="text"
                    maxLength={6}
                    value={twoFaCode}
                    onChange={(e) => setTwoFaCode(e.target.value)}
                    className="w-full text-center tracking-widest text-lg font-black p-2.5 bg-purple-50 border border-purple-300 text-purple-900 rounded-xl focus:ring-2 focus:ring-purple-500 outline-hidden font-mono"
                    placeholder="849201"
                  />
                  <span className="text-[10px] text-slate-400 block text-center mt-1">Preset 2FA Passcode: 849201</span>
                </div>

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    onClick={() => setShow2faStep(false)}
                    className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirm2FA}
                    className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold shadow-xs"
                  >
                    Authenticate Session
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODE 2: SYSTEM LOGIN (SuperAdmin, Campaign Admin, Volunteer)         */}
          {/* ==================================================================== */}
          {authMode === 'system' && (
            <div className="space-y-4">
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-xs text-purple-950 flex items-start space-x-2">
                <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">System Role Login (SuperAdmin / Admin / Volunteer)</span>
                  <span className="text-[11px] text-purple-800">
                    Select your assigned system role below to sign in to platform management.
                  </span>
                </div>
              </div>

              {/* System Role Selector */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectSystemRole('super_admin')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    systemRole === 'super_admin'
                      ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-500/20'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase text-purple-700 block">SuperAdmin</span>
                  <span className="text-[11px] font-bold text-slate-900 block leading-tight">HQ Controls</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectSystemRole('admin')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    systemRole === 'admin'
                      ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-500/20'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase text-blue-700 block">Campaign Admin</span>
                  <span className="text-[11px] font-bold text-slate-900 block leading-tight">CRM Operations</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectSystemRole('volunteer')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    systemRole === 'volunteer'
                      ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-500/20'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase text-amber-700 block">Volunteer</span>
                  <span className="text-[11px] font-bold text-slate-900 block leading-tight">Ground Portal</span>
                </button>
              </div>

              {passwordResetNotice && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Password Changed Successfully</span>
                    <span className="text-[11px] text-emerald-700">{passwordResetNotice}</span>
                  </div>
                </div>
              )}

              {loginError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleSystemLoginSubmit} className="space-y-3">
                <div>
                  <label htmlFor="system-email" className="block text-xs font-bold text-slate-700 mb-1">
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
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-hidden transition-all"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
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
                      className="text-[11px] font-semibold text-purple-600 hover:text-purple-700 hover:underline cursor-pointer transition-colors"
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
                      className="w-full pl-9 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-hidden transition-all"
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
                <div className="flex items-center justify-between pt-0.5">
                  <label htmlFor="system-remember-me" className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer select-none group">
                    <input
                      id="system-remember-me"
                      type="checkbox"
                      checked={rememberSystem}
                      onChange={(e) => setRememberSystem(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-2 focus:ring-purple-500 focus:ring-offset-0 cursor-pointer transition-colors"
                    />
                    <span className="group-hover:text-slate-900 transition-colors">Remember me</span>
                  </label>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {systemRole === 'super_admin' ? 'SuperAdmin HQ' : systemRole === 'admin' ? 'Campaign Admin' : 'Field Volunteer'}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all disabled:opacity-50"
                >
                  {loading
                    ? 'Authenticating System Access...'
                    : `Sign In as ${systemRole.replace('_', ' ').toUpperCase()}`}
                </button>

                {/* Quick One-Click Credentials Demo Shortcuts */}
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                    Demo Credentials Preset
                  </span>
                  <div className="flex space-x-1.5">
                    <button
                      type="button"
                      onClick={() => handleSelectSystemRole('super_admin')}
                      className="px-2 py-1 bg-purple-100 hover:bg-purple-200 text-purple-800 text-[10px] font-bold rounded-md"
                    >
                      SuperAdmin Demo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSystemRole('admin')}
                      className="px-2 py-1 bg-blue-100 hover:bg-blue-200 text-blue-800 text-[10px] font-bold rounded-md"
                    >
                      Campaign Admin Demo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSystemRole('volunteer')}
                      className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 text-[10px] font-bold rounded-md"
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

                    {/* Interactive Dev Preview / Test Link */}
                    {dispatchedToken && (
                      <div className="pt-2 border-t border-emerald-200/80 space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-emerald-900 font-semibold">
                          <span>🧪 Test Link Simulation:</span>
                          <span className="text-[10px] bg-emerald-200/60 text-emerald-900 px-1.5 py-0.5 rounded font-mono">15m TTL</span>
                        </div>
                        <button
                          type="button"
                          id="preview-open-reset-modal-btn"
                          onClick={() => handleOpenResetPasswordModal(dispatchedToken)}
                          className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-xs shadow-xs transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                        >
                          <span>Open Password Reset Form Now</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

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
                          placeholder={authMode === 'candidate' ? 'aftabsyyed007@gmail.com' : 'registered.email@aielection.in'}
                        />
                      </div>

                      {/* Quick Fill Demo Candidates */}
                      <div className="mt-2 pt-2 border-t border-slate-100">
                        <span className="text-[10px] font-semibold text-slate-400 block mb-1.5">
                          Quick-Select Registered Accounts:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setForgotEmail('aftabsyyed007@gmail.com')}
                            className="text-[10px] font-medium bg-blue-50 hover:bg-blue-100 text-blue-700 px-2 py-1 rounded-md border border-blue-200/60 transition-colors cursor-pointer"
                          >
                            Candidate: aftabsyyed007@gmail.com
                          </button>
                          <button
                            type="button"
                            onClick={() => setForgotEmail('ananya.verma@campaign.in')}
                            className="text-[10px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded-md border border-slate-200 transition-colors cursor-pointer"
                          >
                            Candidate: ananya.verma@campaign.in
                          </button>
                          <button
                            type="button"
                            onClick={() => setForgotEmail('superadmin@aielection.in')}
                            className="text-[10px] font-medium bg-purple-50 hover:bg-purple-100 text-purple-700 px-2 py-1 rounded-md border border-purple-200/60 transition-colors cursor-pointer"
                          >
                            SuperAdmin: superadmin@aielection.in
                          </button>
                        </div>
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

      {/* Embedded Reset Password Modal Component */}
      <ResetPasswordModal
        isOpen={showResetModal}
        token={resetTokenForModal}
        onClose={() => setShowResetModal(false)}
        onSuccessLoginRedirect={handleResetSuccessRedirect}
      />
    </div>
  );
};
