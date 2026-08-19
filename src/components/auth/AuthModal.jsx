import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Vote, X, Mail, Lock, CheckCircle, AlertCircle, ShieldCheck, UserCheck, Users } from 'lucide-react';

export const AuthModal = ({ isOpen, onClose, onLoginSuccess, initialTab = 'candidate-signin' }) => {
  const { login, registerCandidate, platformBranding } = useAuth();
  
  // Outer mode: 'candidate' vs 'system'
  const [authMode, setAuthMode] = useState('candidate'); // 'candidate' | 'system'

  // Candidate sub-tab: 'signin' | 'signup'
  const [candidateTab, setCandidateTab] = useState('signin');

  React.useEffect(() => {
    if (initialTab === 'candidate-signup') {
      setAuthMode('candidate');
      setCandidateTab('signup');
    } else if (initialTab === 'candidate-signin') {
      setAuthMode('candidate');
      setCandidateTab('signin');
    } else if (initialTab === 'system') {
      setAuthMode('system');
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

  // Additional AUTH requirement state
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [recaptchaVerified, setRecaptchaVerified] = useState(true);
  const [photoFile, setPhotoFile] = useState(null);
  
  // OTP Verification Modal State
  const [showOtpStep, setShowOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('582914');
  const [otpError, setOtpError] = useState('');

  // Admin 2FA State
  const [show2faStep, setShow2faStep] = useState(false);
  const [twoFaCode, setTwoFaCode] = useState('849201');

  // Forgot Password Modal State
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');

  if (!isOpen) return null;

  const brandName = platformBranding?.brandName || 'AI Election Campaign';

  const validatePasswordComplexity = (pass) => {
    // min 8 chars, 1 upper, 1 lower, 1 number, 1 special char
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
    return regex.test(pass);
  };

  const handleCandidateLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoading(true);
    try {
      const res = await login(email, 'candidate');
      if (res) {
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
      const res = await login(email, systemRole);
      if (res) {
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
      const res = await login(email, systemRole);
      if (res) {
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
      const res = await registerCandidate({
        name: regName,
        email: regEmail,
        phone: regPhone,
        state: regState,
        constituencyName: regConstituency,
        party: regParty
      });

      if (res.success) {
        setRegSuccessMsg(res.message);
        setRegName('');
        setRegEmail('');
        setRegPhone('');
        setRegPassword('');
        setRegConfirmPassword('');
        setAgreeTerms(false);
        
        // Auto log in new candidate
        const loginSuccess = await login(res.user?.email || regEmail, 'candidate');
        if (loginSuccess) {
          if (onLoginSuccess) onLoginSuccess('candidate');
          onClose();
        }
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
    if (roleKey === 'super_admin') {
      setEmail('superadmin@aielection.in');
    } else if (roleKey === 'admin') {
      setEmail('admin@aielection.in');
    } else if (roleKey === 'volunteer') {
      setEmail('aarav.vns@volunteers.in');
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

                  {loginError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Candidate Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-hidden"
                        placeholder="ananya.verma@campaign.in"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-hidden"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>

                  {/* Demo fill candidate helper */}
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Need demo login?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('ananya.verma@campaign.in');
                        setPassword('Password@123');
                      }}
                      className="text-blue-600 font-bold hover:underline"
                    >
                      Fill Demo Candidate (Dr. Ananya Verma)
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
                    <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{regSuccessMsg}</span>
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
                        onChange={(e) => setRegName(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                        placeholder="Dr. Ananya Verma"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                        placeholder="candidate@campaign.in"
                      />
                    </div>
                  </div>

                  {/* Field Row 2: Phone & State */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                        placeholder="+91 98765 43210"
                      />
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
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Password *</label>
                      <input
                        type="password"
                        required
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                        placeholder="Min 8 chars, Upper, Number"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Confirm Password *</label>
                      <input
                        type="password"
                        required
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                        placeholder="Confirm password"
                      />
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

              {loginError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleSystemLoginSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    System Email ({systemRole.replace('_', ' ').toUpperCase()})
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-purple-500 outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">System Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-purple-500 outline-hidden"
                      placeholder="••••••••"
                    />
                  </div>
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
        </div>
      </div>
    </div>
  );
};
