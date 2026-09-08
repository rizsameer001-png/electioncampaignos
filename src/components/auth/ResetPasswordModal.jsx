import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  X,
  Vote,
  KeyRound,
  Mail
} from 'lucide-react';

export const ResetPasswordModal = ({
  isOpen,
  token: initialToken,
  onClose,
  onSuccessLoginRedirect
}) => {
  const { verifyResetToken, resetPassword, platformBranding } = useAuth();

  const [token, setToken] = useState(initialToken || '');
  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState('');
  const [accountInfo, setAccountInfo] = useState(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [countdown, setCountdown] = useState(4);

  // Sync token from prop or URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.split('?')[1] || '');
    const detectedToken = initialToken || urlParams.get('token') || hashParams.get('token') || '';
    if (detectedToken) {
      setToken(detectedToken);
    }
  }, [initialToken, isOpen]);

  // Live Token Verification on Open
  useEffect(() => {
    let isMounted = true;
    if (!isOpen) return;

    const checkToken = async () => {
      if (!token) {
        setVerifying(false);
        setTokenValid(false);
        setTokenError('Password reset link is missing or invalid. Please request a new link.');
        return;
      }

      setVerifying(true);
      setTokenError('');
      try {
        const res = await verifyResetToken(token);
        if (!isMounted) return;

        if (res && res.valid) {
          setTokenValid(true);
          setAccountInfo(res);
        } else {
          setTokenValid(false);
          setTokenError(res?.error || 'This password reset link is invalid or has expired.');
        }
      } catch (err) {
        if (!isMounted) return;
        setTokenValid(false);
        setTokenError(err.message || 'Error verifying password reset link.');
      } finally {
        if (isMounted) setVerifying(false);
      }
    };

    checkToken();

    return () => {
      isMounted = false;
    };
  }, [token, isOpen, verifyResetToken]);

  // Auto-redirect timer on success
  useEffect(() => {
    let timer;
    if (resetSuccess && countdown > 0) {
      timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    } else if (resetSuccess && countdown === 0) {
      handleCompleteRedirect();
    }
    return () => clearTimeout(timer);
  }, [resetSuccess, countdown]);

  const handleCompleteRedirect = () => {
    // Clear token from browser URL cleanly without reload
    try {
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    } catch (e) {}

    if (onSuccessLoginRedirect) {
      onSuccessLoginRedirect(accountInfo?.role || 'candidate', accountInfo?.emailMasked || '');
    } else if (onClose) {
      onClose();
    }
  };

  // Password Requirement Checks
  const criteria = {
    length: newPassword.length >= 8,
    upper: /[A-Z]/.test(newPassword),
    lower: /[a-z]/.test(newPassword),
    number: /\d/.test(newPassword),
    special: /[@$!%*?&#]/.test(newPassword),
    match: newPassword.length > 0 && newPassword === confirmPassword
  };

  const isFormValid =
    criteria.length &&
    criteria.upper &&
    criteria.lower &&
    criteria.number &&
    criteria.special &&
    criteria.match;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResetError('');

    if (!isFormValid) {
      setResetError('Please meet all password requirements before proceeding.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPassword(token, newPassword, confirmPassword);
      if (res.success) {
        setResetSuccess(true);
        // Clear inputs
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setResetError(res.error || 'Failed to update password. Link may have expired.');
      }
    } catch (err) {
      setResetError(err.message || 'An unexpected error occurred while resetting password.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const brandName = platformBranding?.brandName || 'AI Election Campaign OS';

  return (
    <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-hidden animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden relative flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="bg-slate-900 p-4 sm:p-5 text-white relative border-b border-slate-800 shrink-0">
          <button
            onClick={onClose}
            className="absolute top-3.5 right-3.5 text-slate-400 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors"
            title="Close reset modal"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-xs shrink-0">
              <KeyRound className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight">{brandName}</h3>
              <p className="text-xs text-slate-400 font-medium">Secure Password Reset & Credential Update</p>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          
          {/* Step 1: Live Verification Loading */}
          {verifying && (
            <div className="py-10 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
              <p className="text-xs font-bold text-slate-700">Verifying secure password reset token...</p>
              <p className="text-[11px] text-slate-400">Ensuring single-use cryptographic validity & expiration window.</p>
            </div>
          )}

          {/* Step 2: Invalid or Expired Token View */}
          {!verifying && !tokenValid && !resetSuccess && (
            <div className="space-y-4 py-2">
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 space-y-2">
                <div className="flex items-center space-x-2 font-bold text-red-900">
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                  <span>Invalid or Expired Reset Link</span>
                </div>
                <p className="text-red-700 text-[11px] leading-relaxed">
                  {tokenError || 'This password reset link is invalid, expired (15-minute TTL), or has already been used.'}
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600 space-y-1.5">
                <p className="font-bold text-slate-800">Security Safeguards:</p>
                <ul className="list-disc list-inside text-[11px] text-slate-500 space-y-0.5">
                  <li>Password reset links expire strictly after 15 minutes.</li>
                  <li>Each link can be redeemed only once.</li>
                  <li>Never share your reset link with anyone.</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all"
              >
                Request New Password Reset Link
              </button>
            </div>
          )}

          {/* Step 3: Success Confirmation View */}
          {resetSuccess && (
            <div className="text-center py-6 space-y-4 animate-in fade-in zoom-in duration-200">
              <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto shadow-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>

              <div className="space-y-1">
                <h4 className="text-base font-black text-slate-900">Password Updated Successfully!</h4>
                <p className="text-xs text-slate-600">
                  Your password has been changed successfully. Your previous token is now permanently invalidated.
                </p>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-semibold">
                🔒 You can now log in securely using your new credentials.
              </div>

              <p className="text-[11px] text-slate-400">
                Redirecting to login portal in <strong className="text-blue-600 font-bold">{countdown}</strong> seconds...
              </p>

              <button
                type="button"
                onClick={handleCompleteRedirect}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center space-x-1.5"
              >
                <span>Proceed to Login Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Step 4: Reset Form (When token is valid) */}
          {!verifying && tokenValid && !resetSuccess && (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              
              {/* Account Context Banner */}
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start space-x-2">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="font-bold block">Resetting Password for Account</span>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="text-[11px] text-blue-700 font-mono font-semibold">
                      {accountInfo?.emailMasked || 'Registered Account'}
                    </span>
                    <span className="px-1.5 py-0.5 bg-blue-200 text-blue-900 text-[10px] font-bold rounded uppercase">
                      {(accountInfo?.role || 'user').replace('_', ' ')}
                    </span>
                  </div>
                </div>
              </div>

              {resetError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{resetError}</span>
                </div>
              )}

              {/* New Password Field */}
              <div>
                <label htmlFor="reset-new-password" className="block text-xs font-bold text-slate-700 mb-1">
                  New Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reset-new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-hidden transition-all"
                    placeholder="Enter new strong password"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 focus:outline-hidden p-1 rounded-md transition-colors"
                    title={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password Field */}
              <div>
                <label htmlFor="reset-confirm-password" className="block text-xs font-bold text-slate-700 mb-1">
                  Confirm New Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reset-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-hidden transition-all"
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 focus:outline-hidden p-1 rounded-md transition-colors"
                    title={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Password Requirement Real-Time Checklist */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] space-y-1.5">
                <span className="font-bold text-slate-700 block text-[10px] uppercase tracking-wider">
                  Password Strength & Criteria
                </span>
                <div className="grid grid-cols-2 gap-1.5 text-slate-600">
                  <div className={`flex items-center space-x-1.5 ${criteria.length ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                    <CheckCircle className={`w-3.5 h-3.5 ${criteria.length ? 'text-emerald-500' : 'text-slate-300'}`} />
                    <span>Min. 8 characters</span>
                  </div>
                  <div className={`flex items-center space-x-1.5 ${criteria.upper ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                    <CheckCircle className={`w-3.5 h-3.5 ${criteria.upper ? 'text-emerald-500' : 'text-slate-300'}`} />
                    <span>Uppercase (A-Z)</span>
                  </div>
                  <div className={`flex items-center space-x-1.5 ${criteria.lower ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                    <CheckCircle className={`w-3.5 h-3.5 ${criteria.lower ? 'text-emerald-500' : 'text-slate-300'}`} />
                    <span>Lowercase (a-z)</span>
                  </div>
                  <div className={`flex items-center space-x-1.5 ${criteria.number ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                    <CheckCircle className={`w-3.5 h-3.5 ${criteria.number ? 'text-emerald-500' : 'text-slate-300'}`} />
                    <span>Number (0-9)</span>
                  </div>
                  <div className={`flex items-center space-x-1.5 ${criteria.special ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                    <CheckCircle className={`w-3.5 h-3.5 ${criteria.special ? 'text-emerald-500' : 'text-slate-300'}`} />
                    <span>Special (@$!%*?&#)</span>
                  </div>
                  <div className={`flex items-center space-x-1.5 ${criteria.match ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                    <CheckCircle className={`w-3.5 h-3.5 ${criteria.match ? 'text-emerald-500' : 'text-slate-300'}`} />
                    <span>Passwords match</span>
                  </div>
                </div>
              </div>

              {/* Submit Action */}
              <button
                type="submit"
                id="reset-password-submit-btn"
                disabled={submitting || !isFormValid}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all disabled:opacity-50 flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Updating Password Securely...</span>
                  </>
                ) : (
                  <span>Reset Password & Finish</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
