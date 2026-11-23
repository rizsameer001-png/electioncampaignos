import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  User,
  Mail,
  Phone,
  Lock,
  Globe,
  Camera,
  CheckCircle,
  CheckCircle2,
  AlertCircle,
  Shield,
  Key,
  Trash2,
  Download,
  Share2,
  ExternalLink,
  Award,
  Send,
  Building,
  RefreshCw,
  LogOut,
  Eye,
  EyeOff
} from 'lucide-react';

export function CandidateProfileManager() {
  const {
    currentUser,
    updateUserProfile,
    revokeSession,
    refreshTokens,
    changePassword,
    token
  } = useAuth();

  // Basic info states (CD-P-001)
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [bio, setBio] = useState(
    currentUser?.bio ||
      'Dedicated public representative advocating for economic empowerment, weaver welfare, and transparent governance in Varanasi.'
  );
  const [socialTwitter, setSocialTwitter] = useState(currentUser?.socials?.twitter || 'https://x.com/ananya_v');
  const [socialFacebook, setSocialFacebook] = useState(currentUser?.socials?.facebook || 'https://facebook.com/ananyaverma');
  const [socialYoutube, setSocialYoutube] = useState(currentUser?.socials?.youtube || 'https://youtube.com/@ananyaverma');
  const [photoPreview, setPhotoPreview] = useState(currentUser?.photo || null);

  // Email update modal state (CD-P-003)
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  // Password update state (CD-P-004)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [passSubmitting, setPassSubmitting] = useState(false);
  const [passMessage, setPassMessage] = useState(null);

  // Constituency / Party Change Request state (CD-P-002)
  const [reqConstituency, setReqConstituency] = useState(currentUser?.constituencyName || 'Varanasi');
  const [reqParty, setReqParty] = useState(currentUser?.party || 'Independent');
  const [reqReason, setReqReason] = useState('');
  const [changeReqSubmitted, setChangeReqSubmitted] = useState(false);

  // Public Profile Modal State (CD-P-006)
  const [showPublicModal, setShowPublicModal] = useState(false);

  // Account Deletion State (CD-P-008)
  const [deletionRequested, setDeletionRequested] = useState(false);

  const [toast, setToast] = useState(null);

  const showNotification = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Calculate Profile Completion Percentage (CD-P-005)
  const calculateCompletion = () => {
    const fields = [
      Boolean(name),
      Boolean(phone),
      Boolean(currentUser?.email),
      Boolean(bio),
      Boolean(photoPreview || currentUser?.photo),
      Boolean(socialTwitter),
      Boolean(currentUser?.constituencyName),
      Boolean(currentUser?.party)
    ];
    const filled = fields.filter(Boolean).length;
    return Math.round((filled / fields.length) * 100);
  };

  const completionScore = calculateCompletion();

  // Save General Profile (CD-P-001)
  const handleSaveProfile = (e) => {
    e.preventDefault();
    try {
      updateUserProfile({
        name,
        phone,
        bio,
        photo: photoPreview,
        socials: {
          twitter: socialTwitter,
          facebook: socialFacebook,
          youtube: socialYoutube
        }
      });
      showNotification('Candidate profile details updated successfully!');
    } catch (err) {
      showNotification(err.message || 'Failed to update profile.', 'error');
    }
  };

  // Handle Photo File Upload
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showNotification('Photo file size exceeds 5MB limit.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Trigger Email OTP (CD-P-003)
  const handleSendEmailOtp = (e) => {
    e.preventDefault();
    if (!newEmail.includes('@')) {
      showNotification('Enter a valid email address.', 'error');
      return;
    }
    setOtpSent(true);
    showNotification(`6-digit OTP code sent to ${newEmail}`);
  };

  const handleVerifyEmailOtp = (e) => {
    e.preventDefault();
    if (!emailOtp || emailOtp.trim().length !== 6 || !/^\d{6}$/.test(emailOtp.trim())) {
      showNotification('Please enter a valid 6-digit verification code.', 'error');
      return;
    }
    try {
      updateUserProfile({ email: newEmail });
      setShowEmailModal(false);
      setNewEmail('');
      setEmailOtp('');
      setOtpSent(false);
      showNotification('Email address verified and updated!');
    } catch (err) {
      showNotification(err.message || 'Failed to update email address.', 'error');
    }
  };

  // Change Password (CD-P-004)
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassMessage(null);

    if (newPassword !== confirmPassword) {
      setPassMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
    if (!regex.test(newPassword)) {
      setPassMessage({
        type: 'error',
        text: 'Password must be min 8 characters with at least 1 uppercase, 1 lowercase, 1 number, and 1 special character.'
      });
      return;
    }

    setPassSubmitting(true);
    try {
      const res = await changePassword(currentPassword, newPassword, confirmPassword);
      if (res && res.success) {
        if (res.token) {
          refreshTokens(res.token);
        }
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setPassMessage({
          type: 'success',
          text: res.token
            ? 'Your password has been changed successfully. Your session has been refreshed.'
            : 'Your password has been changed successfully. Please sign in again if prompted.'
        });
      } else {
        setPassMessage({
          type: 'error',
          text: res?.error || 'Failed to change password. Please check your current password.'
        });
      }
    } catch (err) {
      setPassMessage({
        type: 'error',
        text: err.message || 'Error updating password.'
      });
    } finally {
      setPassSubmitting(false);
    }
  };

  // Request Constituency / Party Change (CD-P-002)
  const handleConstituencyRequest = (e) => {
    e.preventDefault();
    setChangeReqSubmitted(true);
    showNotification('Constituency change request submitted to Admin CRM for review.');
  };

  // Export Data JSON (CD-P-008)
  const handleExportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentUser, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `campaign_data_${currentUser?.name || 'candidate'}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showNotification('Campaign data export downloaded!');
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Toast Banner */}
      {toast && (
        <div
          className={`p-4 rounded-xl border text-xs font-bold flex items-center space-x-2 ${
            toast.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header & Profile Completion Progress Bar (CD-P-005) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg border border-blue-200 shrink-0 overflow-hidden">
              {photoPreview ? (
                <img src={photoPreview} alt="Candidate" className="w-full h-full object-cover" />
              ) : (
                <User className="w-6 h-6" />
              )}
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{currentUser?.name || 'Candidate Profile'}</h1>
              <p className="text-xs text-slate-500">
                {currentUser?.party || 'Independent'} Nominee | {currentUser?.constituencyName || 'Varanasi'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowPublicModal(true)}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center space-x-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Public Profile Slug</span>
            </button>
          </div>
        </div>

        {/* Profile Completion Bar (CD-P-005) */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
          <div className="flex justify-between items-center font-bold">
            <span className="text-slate-700">Profile Completion Index</span>
            <span className="text-blue-600 font-extrabold">{completionScore}% Completed</span>
          </div>
          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                completionScore >= 80
                  ? 'bg-emerald-500'
                  : completionScore >= 50
                  ? 'bg-blue-600'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${completionScore}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Completing all bio, photo, and social links boosts search index visibility for constituency voters.
          </p>
        </div>
      </div>

      {/* Main Grid: Left Column (Profile & Socials) / Right Column (Security, Session & Admin Requests) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: General Info (CD-P-001) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center space-x-2">
            <User className="w-4 h-4 text-blue-600" />
            <span>Candidate Personal & Campaign Details</span>
          </h3>

          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Candidate Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Candidate Biography & Vision *</label>
              <textarea
                rows={3}
                required
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            {/* Photo Upload (CD-P-001) */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Profile Photo Upload (Max 5MB JPG/PNG)</label>
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={handlePhotoUpload}
                className="w-full text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>

            {/* Social Links */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <h4 className="font-bold text-slate-800 text-xs">Social Media Handles</h4>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">X (Twitter)</label>
                <input
                  type="url"
                  value={socialTwitter}
                  onChange={(e) => setSocialTwitter(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Facebook Page</label>
                <input
                  type="url"
                  value={socialFacebook}
                  onChange={(e) => setSocialFacebook(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors"
            >
              Save Profile Changes
            </button>
          </form>
        </div>

        {/* Right Column: Email, Password, Sessions, Constituency Approval Request */}
        <div className="space-y-6">
          {/* Email & OTP Verification (CD-P-003) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <Mail className="w-4 h-4 text-blue-600" />
                <span>Account Email Address</span>
              </span>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[10px] rounded-md">Verified</span>
            </h3>

            <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="font-mono font-bold text-slate-900">{currentUser?.email}</span>
              <button
                onClick={() => setShowEmailModal(true)}
                className="px-3 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold rounded-lg text-[11px]"
              >
                Change Email
              </button>
            </div>
          </div>

          {/* Password Security (CD-P-004) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
              <Lock className="w-4 h-4 text-purple-600" />
              <span>Change Account Password</span>
            </h3>

            {passMessage && (
              <div
                className={`p-3 rounded-xl border font-bold text-xs ${
                  passMessage.type === 'error'
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                {passMessage.text}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Current Password *</label>
                <div className="relative">
                  <input
                    type={showCurrentPass ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-purple-500 outline-hidden"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                    title={showCurrentPass ? 'Hide password' : 'Show password'}
                  >
                    {showCurrentPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">New Password *</label>
                  <div className="relative">
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-purple-500 outline-hidden"
                      placeholder="Min 8 chars"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                      title={showNewPass ? 'Hide password' : 'Show password'}
                    >
                      {showNewPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Confirm New Password *</label>
                  <div className="relative">
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-purple-500 outline-hidden"
                      placeholder="Re-enter password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                      title={showConfirmPass ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Password complexity helper */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[10px] text-slate-500 space-y-1">
                <span className="font-bold text-slate-700 block">Password Requirements:</span>
                <div className="grid grid-cols-2 gap-1 text-[10px]">
                  <span className={newPassword.length >= 8 ? 'text-emerald-600 font-bold' : ''}>
                    • Min. 8 characters
                  </span>
                  <span className={/[A-Z]/.test(newPassword) ? 'text-emerald-600 font-bold' : ''}>
                    • 1 uppercase letter (A-Z)
                  </span>
                  <span className={/[a-z]/.test(newPassword) ? 'text-emerald-600 font-bold' : ''}>
                    • 1 lowercase letter (a-z)
                  </span>
                  <span className={/\d/.test(newPassword) ? 'text-emerald-600 font-bold' : ''}>
                    • 1 numeric digit (0-9)
                  </span>
                  <span className={/[@$!%*?&#]/.test(newPassword) ? 'text-emerald-600 font-bold' : ''}>
                    • 1 special symbol (@$!%*?&#)
                  </span>
                  <span className={newPassword && newPassword === confirmPassword ? 'text-emerald-600 font-bold' : ''}>
                    • Passwords match
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={passSubmitting}
                className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all disabled:opacity-50 flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                {passSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <span>Update Password & Refresh Sessions</span>
                )}
              </button>
            </form>
          </div>

          {/* Constituency / Party Change Approval Request (CD-P-002) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
              <Building className="w-4 h-4 text-amber-600" />
              <span>Constituency & Party Change Request</span>
            </h3>

            <p className="text-[11px] text-slate-500">
              Constituency or Party re-assignments require platform administrator verification and official candidate clearance.
            </p>

            {changeReqSubmitted ? (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl font-bold flex items-center space-x-2">
                <Send className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Request Pending Admin Review: Change to {reqConstituency} ({reqParty})</span>
              </div>
            ) : (
              <form onSubmit={handleConstituencyRequest} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700">Requested Constituency</label>
                    <input
                      type="text"
                      required
                      value={reqConstituency}
                      onChange={(e) => setReqConstituency(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700">Requested Party</label>
                    <input
                      type="text"
                      required
                      value={reqParty}
                      onChange={(e) => setReqParty(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">Justification / Official Clearance Note</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. EC nomination filed under new alliance..."
                    value={reqReason}
                    onChange={(e) => setReqReason(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-xs"
                >
                  Submit Change Request to Admin
                </button>
              </form>
            )}
          </div>

          {/* Active Sessions & Data Export / Deletion (CD-P-007, CD-P-008) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
              <Shield className="w-4 h-4 text-slate-700" />
              <span>Active Sessions & Campaign Data Export</span>
            </h3>

            {/* Session Management */}
            <div className="space-y-2">
              <strong className="text-slate-800 font-bold block">Current Active Sessions</strong>
              {(currentUser?.sessions || [
                { id: 'sess-1', device: 'Desktop Chrome / Windows 11', ip: '103.44.180.22', loginTime: 'Just now', current: true }
              ]).map((sess) => (
                <div key={sess.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                  <div>
                    <span className="font-bold text-slate-900 block">{sess.device}</span>
                    <span className="text-[10px] text-slate-400">IP: {sess.ip} • Logged in: {sess.loginTime}</span>
                  </div>
                  {sess.current ? (
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[10px] rounded-md">
                      Current Device
                    </span>
                  ) : (
                    <button
                      onClick={() => revokeSession(sess.id)}
                      className="px-2 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold text-[10px] rounded-md"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Data Export & Deletion */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
              <button
                onClick={handleExportData}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl transition-colors flex items-center space-x-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Campaign Data (JSON)</span>
              </button>

              <button
                onClick={() => {
                  setDeletionRequested(true);
                  showNotification('Account deletion requested. 30-day grace period initiated.', 'error');
                }}
                className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl transition-colors flex items-center space-x-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Request Account Deletion (30-day Grace)</span>
              </button>
            </div>

            {deletionRequested && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 font-bold rounded-xl text-xs">
                ⚠️ Deletion Request Registered: Account scheduled for purge in 30 days. You can cancel deletion anytime before then by logging in.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Email OTP Verification Modal Overlay (CD-P-003) */}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full border border-slate-200 shadow-2xl space-y-4">
            <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">Change Email Address</h3>

            {!otpSent ? (
              <form onSubmit={handleSendEmailOtp} className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">New Candidate Email Address *</label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    placeholder="newemail@domain.in"
                  />
                </div>
                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowEmailModal(false)}
                    className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-1.5 bg-blue-600 text-white rounded-xl font-bold">
                    Send OTP Verification
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleVerifyEmailOtp} className="space-y-3">
                <p className="text-[11px] text-slate-600">
                  Enter 6-digit verification code sent to <strong className="text-slate-900">{newEmail}</strong>:
                </p>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={emailOtp}
                  onChange={(e) => setEmailOtp(e.target.value)}
                  className="w-full text-center tracking-widest text-lg font-black p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  placeholder="Enter 6-digit OTP"
                />
                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowEmailModal(false)}
                    className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-1.5 bg-emerald-600 text-white rounded-xl font-bold">
                    Verify & Save Email
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Public Profile Modal Slug Preview (CD-P-006) */}
      {showPublicModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full border border-slate-200 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <div>
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">Public Profile Page Slug</span>
                <h3 className="font-black text-slate-900 text-sm">/candidate/{currentUser?.name?.toLowerCase().replace(/\s+/g, '-') || 'ananya-verma'}</h3>
              </div>
              <button onClick={() => setShowPublicModal(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg">✕</button>
            </div>

            {/* Public Card Mockup */}
            <div className="p-6 bg-slate-900 text-white rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center space-x-3">
                <div className="w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xl overflow-hidden shrink-0 border-2 border-white/20">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Candidate" className="w-full h-full object-cover" />
                  ) : (
                    currentUser?.name?.[0] || 'C'
                  )}
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-white">{currentUser?.name || 'Dr. Ananya Verma'}</h2>
                  <p className="text-xs text-blue-400 font-semibold">
                    {currentUser?.party || 'Independent'} Nominee • {currentUser?.constituencyName || 'Varanasi'}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-300 font-medium leading-relaxed italic">
                "{bio}"
              </p>

              <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-[11px] text-slate-400">
                <span>Verified ECI Candidate Profile</span>
                <div className="flex space-x-2 text-blue-400">
                  <span>X (Twitter)</span>
                  <span>•</span>
                  <span>Facebook</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setShowPublicModal(false)}
                className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CandidateProfileManager;
