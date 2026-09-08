import React, { useState } from 'react';
import {
  UserPlus,
  Mail,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  UserCheck,
  Users,
  Building,
  Key,
  Phone,
  Lock,
  MapPin,
  Sparkles,
  Search,
  Send,
  HelpCircle,
  ExternalLink
} from 'lucide-react';
import { useContactValidation } from '../hooks/useContactValidation.js';
import { validateEmail } from '../utils/validationUtils.js';

export function VolunteerOnboarding({ candidateName = 'Rajesh Sharma', maxLimit = 500 }) {
  // Invitation Link Generator State (VMS-O-001, VMS-O-002)
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteEmailError, setInviteEmailError] = useState('');
  const [generatedTokens, setGeneratedTokens] = useState([
    {
      token: 'vol_tok_7a8d9f2e',
      email: 'prakash.vns@gmail.com',
      createdAt: '2026-08-05',
      expiresAt: '2026-08-12 (7 days)',
      isUsed: false,
      singleUse: true
    },
    {
      token: 'vol_tok_3b9e1c4d',
      email: 'ananya.vns@yahoo.com',
      createdAt: '2026-08-01',
      expiresAt: '2026-08-08 (7 days)',
      isUsed: true,
      usedBy: 'Ananya Gupta',
      singleUse: true
    }
  ]);
  const [copiedToken, setCopiedToken] = useState('');

  // Active Volunteer Queue State (VMS-O-006)
  const [pendingApplications, setPendingApplications] = useState([
    {
      id: 'app-201',
      name: 'Karan Patel',
      email: 'karan.patel@gmail.com',
      phone: '+91 98221 00998',
      address: 'Sigra Chauraha, Varanasi',
      candidateId: 'cand-101',
      candidateName: candidateName,
      boothPreference: 'Booth #105 (Sigra Stadium Complex)',
      role: 'volunteer',
      appliedDate: '2026-08-06',
      status: 'Pending'
    },
    {
      id: 'app-202',
      name: 'Ananya Gupta',
      email: 'ananya.vns@yahoo.com',
      phone: '+91 97112 33445',
      address: 'BHU Campus Hostel 12, Varanasi',
      candidateId: 'cand-101',
      candidateName: candidateName,
      boothPreference: 'Booth #102 (BHU Gate South)',
      role: 'volunteer',
      appliedDate: '2026-08-05',
      status: 'Pending'
    }
  ]);

  const [approvedVolunteers, setApprovedVolunteers] = useState([
    {
      id: 'vol-101',
      name: 'Aarav Kumar',
      email: 'aarav.vns@volunteers.in',
      phone: '+91 99887 76655',
      boothPreference: 'Booth #104 (Godowlia Girls School)',
      candidateName: candidateName,
      role: 'volunteer',
      joinedDate: '2026-02-10'
    },
    {
      id: 'vol-102',
      name: 'Priya Sharma',
      email: 'priya.s@volunteers.in',
      phone: '+91 98765 12345',
      boothPreference: 'Booth #108 (Assi Inter College)',
      candidateName: candidateName,
      role: 'volunteer',
      joinedDate: '2026-02-14'
    }
  ]);

  // Signup Form State (VMS-O-003)
  const [showPublicSignup, setShowPublicSignup] = useState(false);
  const [signupName, setSignupName] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupAddress, setSignupAddress] = useState('');
  const [signupBoothPreference, setSignupBoothPreference] = useState('Booth #104 (Godowlia Girls School)');
  const [signupError, setSignupError] = useState('');

  const {
    email: signupEmail,
    phone: signupPhone,
    errors: signupContactErrors,
    handleEmailChange: handleSignupEmailChange,
    handlePhoneChange: handleSignupPhoneChange,
    handlePhoneBlur: handleSignupPhoneBlur,
    validateAll: validateSignupContact,
    resetValidation: resetSignupValidation
  } = useContactValidation({
    initialEmail: '',
    initialPhone: '',
    isEmailRequired: true,
    isPhoneRequired: true
  });

  const [toast, setToast] = useState('');
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  // VMS-O-001 & VMS-O-002: Generate Invite Link
  const handleGenerateInvite = (e) => {
    e.preventDefault();
    setInviteEmailError('');
    if (!inviteEmail) return;

    const valEmail = validateEmail(inviteEmail, true);
    if (!valEmail.isValid) {
      setInviteEmailError(valEmail.error);
      return;
    }

    const cleanEmail = valEmail.normalized;
    const newTokenStr = `vol_tok_${Math.random().toString(36).substring(2, 10)}`;
    const newRecord = {
      token: newTokenStr,
      email: cleanEmail,
      createdAt: new Date().toISOString().split('T')[0],
      expiresAt: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0] + ' (7 days)',
      isUsed: false,
      singleUse: true
    };

    setGeneratedTokens([newRecord, ...generatedTokens]);
    setInviteEmail('');
    showToast(`📩 Invitation token generated & emailed to ${cleanEmail}! Token valid for 7 days (Single-Use).`);
  };

  const copyInviteLink = (tok) => {
    const link = `https://campaign.app/volunteer-invite?token=${tok}&candidate=${encodeURIComponent(candidateName)}`;
    navigator.clipboard.writeText(link);
    setCopiedToken(tok);
    setTimeout(() => setCopiedToken(''), 2500);
    showToast(`📋 Copied single-use invitation link!`);
  };

  // VMS-O-003, VMS-O-004, VMS-O-005: Public Registration
  const handleSignupSubmit = (e) => {
    e.preventDefault();
    setSignupError('');

    if (!signupName.trim() || !signupPassword.trim() || !signupAddress.trim()) {
      setSignupError('Please fill in all required signup fields.');
      return;
    }

    const valRes = validateSignupContact();
    if (!valRes.isValid) {
      setSignupError(valRes.errors.email || valRes.errors.phone || 'Invalid contact details.');
      return;
    }

    const newApp = {
      id: `app-${Date.now()}`,
      name: signupName.trim(),
      email: valRes.cleanEmail,
      phone: valRes.formattedPhone,
      address: signupAddress.trim(),
      candidateId: 'cand-101',
      candidateName: candidateName,
      boothPreference: signupBoothPreference,
      role: 'volunteer', // VMS-O-005
      appliedDate: new Date().toISOString().split('T')[0],
      status: 'Pending'
    };

    setPendingApplications([newApp, ...pendingApplications]);
    setShowPublicSignup(false);
    setSignupName('');
    setSignupPassword('');
    setSignupAddress('');
    resetSignupValidation();
    showToast(`🎉 Registration successful! Account auto-linked to candidate ${candidateName} with role 'volunteer'. Awaiting approval.`);
  };

  // VMS-O-006, VMS-O-007, VMS-O-008: Approve / Reject Application
  const handleApprove = (app) => {
    if (approvedVolunteers.length >= maxLimit) {
      alert(`⚠️ Approval limit reached! Maximum ${maxLimit} volunteers permitted per candidate (VMS-O-008).`);
      return;
    }

    const newApprovedVol = {
      id: `vol-${Date.now()}`,
      name: app.name,
      email: app.email,
      phone: app.phone,
      boothPreference: app.boothPreference,
      candidateName: candidateName,
      role: 'volunteer', // VMS-O-005
      joinedDate: new Date().toISOString().split('T')[0]
    };

    setApprovedVolunteers([newApprovedVol, ...approvedVolunteers]);
    setPendingApplications(pendingApplications.filter(p => p.id !== app.id));

    // VMS-O-007 Welcome SMS simulation
    showToast(`📱 Application Approved! Welcome SMS sent to ${app.phone}: "Welcome to Candidate ${candidateName}'s campaign team! App Link: https://campaign.app/dl"`);
  };

  const handleReject = (id) => {
    setPendingApplications(pendingApplications.filter(p => p.id !== id));
    showToast(`Application rejected.`);
  };

  return (
    <div className="space-y-6 text-xs font-sans">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center space-x-2 animate-bounce">
          <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{toast}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-extrabold uppercase">
              VMS-O-001 TO VMS-O-008
            </span>
            <span className="text-xs text-slate-500 font-medium">Candidate: {candidateName}</span>
          </div>
          <h1 className="text-xl font-black text-slate-900 mt-1">Volunteer Onboarding & Link Generator</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Invite campaign volunteers, generate 7-day single-use tokens, auto-link to candidates, and approve registration queues.
          </p>
        </div>

        <div className="flex items-center space-x-3 bg-slate-50 p-3 rounded-2xl border border-slate-200 shrink-0">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Candidate Volunteer Limit (VMS-O-008)</span>
            <div className="text-base font-black text-slate-900">
              {approvedVolunteers.length} / {maxLimit} <span className="text-xs font-normal text-slate-500">Enrolled</span>
            </div>
          </div>
          <div className="w-16 bg-slate-200 h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-blue-600 h-full rounded-full"
              style={{ width: `${Math.min(100, (approvedVolunteers.length / maxLimit) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Section 1: Invitation Generator (VMS-O-001, VMS-O-002) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Form: Invite Generator */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
            <Mail className="w-5 h-5 text-blue-600" />
            <h2 className="font-black text-slate-900 text-xs uppercase tracking-wider">
              1. Invite Volunteer via Email (VMS-O-001)
            </h2>
          </div>

          <form onSubmit={handleGenerateInvite} className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-bold text-slate-700">Volunteer Email Address *</label>
                {inviteEmail && !inviteEmailError && (
                  <span className="text-[10px] font-bold text-emerald-600 flex items-center space-x-0.5">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Valid</span>
                  </span>
                )}
              </div>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => {
                  setInviteEmail(e.target.value);
                  if (inviteEmailError) setInviteEmailError('');
                }}
                placeholder="e.g. volunteer.name@gmail.com"
                className={`w-full p-2.5 bg-slate-50 border rounded-xl font-medium outline-hidden focus:ring-2 focus:ring-blue-500 ${
                  inviteEmailError ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                }`}
              />
              {inviteEmailError && (
                <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3 inline shrink-0" />
                  <span>{inviteEmailError}</span>
                </p>
              )}
            </div>

            <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl space-y-1 text-[11px] text-blue-900">
              <div className="font-bold flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                <span>Token Expiry Policy (VMS-O-002)</span>
              </div>
              <p>Generated invitation link contains a unique encrypted token valid for <strong>7 days</strong> and restricted to <strong>single-use</strong>.</p>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs flex items-center justify-center space-x-2 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Generate 7-Day Single-Use Link</span>
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100">
            <button
              onClick={() => setShowPublicSignup(true)}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl flex items-center justify-center space-x-2"
            >
              <UserPlus className="w-4 h-4 text-purple-600" />
              <span>Open Public Volunteer Signup Form</span>
            </button>
          </div>
        </div>

        {/* Right Table: Recent Tokens */}
        <div className="lg:col-span-2 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h2 className="font-black text-slate-900 text-xs uppercase tracking-wider flex items-center space-x-2">
              <Key className="w-4 h-4 text-purple-600" />
              <span>Active Invitation Tokens (VMS-O-002)</span>
            </h2>
            <span className="text-[11px] text-slate-400 font-medium">Valid for 7 Days • Single-Use Only</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase">
                  <th className="p-2.5">Invited Email</th>
                  <th className="p-2.5">Token Code</th>
                  <th className="p-2.5">Expiry Date</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {generatedTokens.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80">
                    <td className="p-2.5 font-bold text-slate-900">{item.email}</td>
                    <td className="p-2.5 font-mono text-purple-700">{item.token}</td>
                    <td className="p-2.5 font-mono text-slate-600">{item.expiresAt}</td>
                    <td className="p-2.5">
                      {item.isUsed ? (
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-bold">
                          Used by {item.usedBy}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                          Active (Unused)
                        </span>
                      )}
                    </td>
                    <td className="p-2.5 text-right">
                      {!item.isUsed && (
                        <button
                          onClick={() => copyInviteLink(item.token)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[11px] flex items-center space-x-1 ml-auto"
                        >
                          {copiedToken === item.token ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedToken === item.token ? 'Copied' : 'Copy Link'}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Section 2: Application Approval Queue (VMS-O-006, VMS-O-007) */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <UserCheck className="w-5 h-5 text-emerald-600" />
            <h2 className="font-black text-slate-900 text-xs uppercase tracking-wider">
              2. Candidate Approval Queue (VMS-O-006)
            </h2>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
            {pendingApplications.length} Pending Approval
          </span>
        </div>

        {pendingApplications.length === 0 ? (
          <div className="p-8 text-center text-slate-400 font-medium bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            No pending volunteer applications awaiting approval.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingApplications.map(app => (
              <div key={app.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 shadow-xs space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <strong className="text-slate-900 font-black text-xs block">{app.name}</strong>
                    <span className="text-[11px] text-slate-500 font-medium">{app.email} • {app.phone}</span>
                  </div>
                  <span className="px-2 py-0.5 bg-purple-100 text-purple-800 text-[10px] font-extrabold rounded">
                    Role: {app.role} (VMS-O-005)
                  </span>
                </div>

                <div className="text-[11px] text-slate-600 space-y-0.5">
                  <p><strong>Address:</strong> {app.address}</p>
                  <p><strong>Preferred Booth:</strong> {app.boothPreference}</p>
                  <p className="text-emerald-700 font-bold">
                    🔗 Auto-linked to Candidate: {app.candidateName} (VMS-O-004)
                  </p>
                </div>

                <div className="pt-2 flex justify-end space-x-2 border-t border-slate-200/80">
                  <button
                    onClick={() => handleReject(app.id)}
                    className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl text-[11px] flex items-center space-x-1"
                  >
                    <ThumbsDown className="w-3.5 h-3.5 text-slate-600" />
                    <span>Reject</span>
                  </button>

                  <button
                    onClick={() => handleApprove(app)}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-[11px] flex items-center space-x-1 shadow-xs"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>Approve & Trigger Welcome SMS (VMS-O-007)</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 3: Approved Volunteers Directory Roster */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <h2 className="font-black text-slate-900 text-xs uppercase tracking-wider flex items-center space-x-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>Approved Active Volunteers ({approvedVolunteers.length})</span>
          </h2>
          <span className="text-[11px] text-slate-400 font-medium">Auto-assigned Role: `volunteer`</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase">
                <th className="p-3">Volunteer Name</th>
                <th className="p-3">Contact Details</th>
                <th className="p-3">Linked Candidate (VMS-O-004)</th>
                <th className="p-3">Assigned Role (VMS-O-005)</th>
                <th className="p-3">Booth Preference</th>
                <th className="p-3">Joined Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {approvedVolunteers.map(vol => (
                <tr key={vol.id} className="hover:bg-slate-50">
                  <td className="p-3 font-extrabold text-slate-900">{vol.name}</td>
                  <td className="p-3 text-slate-600">{vol.phone} • {vol.email}</td>
                  <td className="p-3 font-bold text-blue-800">{vol.candidateName}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-800 text-[10px] font-extrabold rounded">
                      {vol.role}
                    </span>
                  </td>
                  <td className="p-3 text-slate-700 font-medium">{vol.boothPreference}</td>
                  <td className="p-3 font-mono text-slate-500">{vol.joinedDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* PUBLIC VOLUNTEER REGISTRATION MODAL (VMS-O-003, VMS-O-004, VMS-O-005) */}
      {showPublicSignup && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <UserPlus className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-black text-slate-900">Volunteer Registration Form (VMS-O-003)</h2>
              </div>
              <button onClick={() => setShowPublicSignup(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="p-3 bg-purple-50 border border-purple-100 rounded-2xl text-[11px] text-purple-900 font-medium">
              🔗 Inviting Candidate: <strong>{candidateName}</strong>. Your account will automatically be linked and assigned the <strong>`volunteer`</strong> role upon submission.
            </div>

            {signupError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-[11px] text-rose-800 font-bold flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{signupError}</span>
              </div>
            )}

            <form onSubmit={handleSignupSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={signupName}
                  onChange={(e) => {
                    setSignupName(e.target.value);
                    if (signupError) setSignupError('');
                  }}
                  placeholder="e.g. Ramesh Chandra"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">Mobile Phone (+91) *</label>
                    {signupPhone && !signupContactErrors.phone && (
                      <span className="text-[9px] font-bold text-emerald-600 flex items-center space-x-0.5">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>Valid</span>
                      </span>
                    )}
                  </div>
                  <input
                    type="tel"
                    required
                    value={signupPhone}
                    onChange={(e) => {
                      handleSignupPhoneChange(e.target.value);
                      if (signupError) setSignupError('');
                    }}
                    onBlur={handleSignupPhoneBlur}
                    placeholder="+91 98765 43210"
                    className={`w-full p-2.5 bg-slate-50 border rounded-xl font-mono ${
                      signupContactErrors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {signupContactErrors.phone ? (
                    <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                      <AlertCircle className="w-3 h-3 inline shrink-0" />
                      <span>{signupContactErrors.phone}</span>
                    </p>
                  ) : (
                    <p className="text-[9px] text-slate-400 mt-0.5">10-digit mobile number</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">Email Address *</label>
                    {signupEmail && !signupContactErrors.email && (
                      <span className="text-[9px] font-bold text-emerald-600 flex items-center space-x-0.5">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>Valid</span>
                      </span>
                    )}
                  </div>
                  <input
                    type="email"
                    required
                    value={signupEmail}
                    onChange={(e) => {
                      handleSignupEmailChange(e.target.value);
                      if (signupError) setSignupError('');
                    }}
                    placeholder="email@domain.com"
                    className={`w-full p-2.5 bg-slate-50 border rounded-xl ${
                      signupContactErrors.email ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {signupContactErrors.email ? (
                    <p className="text-[10px] text-rose-600 font-bold mt-1 flex items-center space-x-1">
                      <AlertCircle className="w-3 h-3 inline shrink-0" />
                      <span>{signupContactErrors.email}</span>
                    </p>
                  ) : (
                    <p className="text-[9px] text-slate-400 mt-0.5">Unique volunteer email</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Account Password *</label>
                <input
                  type="password"
                  required
                  value={signupPassword}
                  onChange={(e) => {
                    setSignupPassword(e.target.value);
                    if (signupError) setSignupError('');
                  }}
                  placeholder="••••••••"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Residential Address *</label>
                <input
                  type="text"
                  required
                  value={signupAddress}
                  onChange={(e) => {
                    setSignupAddress(e.target.value);
                    if (signupError) setSignupError('');
                  }}
                  placeholder="Street, Ward, City"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Preferred Booth Assignment *</label>
                <select
                  value={signupBoothPreference}
                  onChange={(e) => setSignupBoothPreference(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                >
                  <option value="Booth #104 (Godowlia Girls School)">Booth #104 (Godowlia Girls School)</option>
                  <option value="Booth #102 (BHU Gate South)">Booth #102 (BHU Gate South)</option>
                  <option value="Booth #108 (Assi Inter College)">Booth #108 (Assi Inter College)</option>
                  <option value="Booth #112 (Madanpura Primary Center)">Booth #112 (Madanpura Primary Center)</option>
                  <option value="Booth #105 (Sigra Stadium Complex)">Booth #105 (Sigra Stadium Complex)</option>
                </select>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowPublicSignup(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs"
                >
                  Submit Registration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default VolunteerOnboarding;
