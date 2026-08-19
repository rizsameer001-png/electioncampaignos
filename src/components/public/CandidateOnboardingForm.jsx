import React, { useState } from 'react';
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
  Upload
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export const CandidateOnboardingForm = ({ initialElectionType = 'Assembly', initialTier = 'Premium', onClose, onSuccess }) => {
  const { logAudit } = useAuth();
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [leadRecord, setLeadRecord] = useState(null);
  const [uploadedAsset, setUploadedAsset] = useState(null);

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

  // Form State covering all inputs requested in Section 2.9
  const [formData, setFormData] = useState({
    // Personal
    name: '',
    phone: '',
    whatsapp: '',
    email: '',
    
    // Election Info
    electionType: initialElectionType,
    state: 'Uttar Pradesh',
    district: 'Varanasi',
    constituency: 'Varanasi South',
    party: 'Independent / Progressive Front',
    candidateType: 'Challenger', // Incumbent, Challenger, First-timer

    // Campaign Info
    budgetRange: initialTier === 'Basic' ? '₹ 5L - 25L' : initialTier === 'War Room' ? '₹ 1Cr+' : '₹ 25L - 1Cr',
    year: '2026',
    volunteerCount: '100-500',
    socialMediaPresence: 'Moderate (5k - 25k followers)',

    // Services Required (Multi-select)
    selectedServices: ['Social Media', 'Booth Management', 'WhatsApp', 'AI Campaign'],

    // Additional
    mainIssue: 'Urban Sanitation & Traffic Infrastructure',
    opponent: 'Incumbent Party Candidate',
    specialNotes: 'Require immediate booth mapping and multi-lingual AI speech generation for rallies.'
  });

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

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Create structured lead object with auto-tagging
    const newLead = {
      id: `ld_onb_${Date.now()}`,
      name: formData.name || 'Anonymous Candidate',
      email: formData.email,
      phone: formData.phone,
      whatsapp: formData.whatsapp || formData.phone,
      electionType: formData.electionType,
      state: formData.state,
      district: formData.district,
      constituency: formData.constituency,
      party: formData.party,
      candidateType: formData.candidateType,
      budgetRange: formData.budgetRange,
      year: formData.year,
      volunteerCount: formData.volunteerCount,
      socialMediaPresence: formData.socialMediaPresence,
      selectedServices: formData.selectedServices,
      mainIssue: formData.mainIssue,
      opponent: formData.opponent,
      notes: formData.specialNotes,
      source: 'Candidate Onboarding Form',
      status: 'New',
      autoTags: [
        `State:${formData.state}`,
        `Type:${formData.electionType}`,
        `Budget:${formData.budgetRange}`,
        `Services:${formData.selectedServices.length}`
      ],
      createdAt: new Date().toISOString()
    };

    // Store in localStorage for CRM integration
    try {
      const savedLeads = JSON.parse(localStorage.getItem('campaign_os_crm_leads') || '[]');
      localStorage.setItem('campaign_os_crm_leads', JSON.stringify([newLead, ...savedLeads]));
    } catch (err) {
      console.warn('Could not save lead to CRM localStorage:', err);
    }

    if (logAudit) {
      logAudit(formData.email || 'guest', 'candidate', 'ONBOARDING_LEAD_SUBMITTED');
    }

    setLeadRecord(newLead);
    setSubmitted(true);

    if (onSuccess) {
      onSuccess(newLead);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-w-2xl w-full mx-auto text-slate-800">
      
      {/* Header Bar with Saffron/Blue Gradient */}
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
              className={`px-2.5 py-0.5 rounded-full transition-all ${step === 1 ? 'bg-white text-blue-900 shadow-xs' : 'bg-white/10 text-white hover:bg-white/20'}`}
            >
              1. Personal
            </button>
            <span className="text-white/40">→</span>
            <button
              onClick={() => setStep(2)}
              className={`px-2.5 py-0.5 rounded-full transition-all ${step === 2 ? 'bg-white text-blue-900 shadow-xs' : 'bg-white/10 text-white hover:bg-white/20'}`}
            >
              2. Election & Services
            </button>
            <span className="text-white/40">→</span>
            <button
              onClick={() => setStep(3)}
              className={`px-2.5 py-0.5 rounded-full transition-all ${step === 3 ? 'bg-white text-blue-900 shadow-xs' : 'bg-white/10 text-white hover:bg-white/20'}`}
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
                Thank you, <strong>{formData.name}</strong>. Your campaign onboarding specs for <strong>{formData.constituency} ({formData.electionType})</strong> have been assigned to our senior political strategists.
              </p>
            </div>

            {/* Generated Proposal Summary Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-left text-xs space-y-2 max-w-lg mx-auto">
              <div className="font-extrabold text-slate-900 border-b border-slate-200 pb-1 flex items-center justify-between text-[11px]">
                <span>📋 Onboarding Summary & Auto-Tags</span>
                <span className="text-[9px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded-md font-bold">Auto-Tagged</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-slate-700 text-[11px]">
                <p><strong>Candidate:</strong> {formData.name}</p>
                <p><strong>Phone:</strong> {formData.phone}</p>
                <p><strong>Constituency:</strong> {formData.constituency}, {formData.state}</p>
                <p><strong>Election:</strong> {formData.electionType}</p>
                <p><strong>Party:</strong> {formData.party}</p>
                <p><strong>Budget Tier:</strong> {formData.budgetRange}</p>
              </div>

              <div className="pt-1.5 border-t border-slate-200">
                <strong className="block text-slate-900 text-[11px] mb-1">Requested Services ({formData.selectedServices.length}):</strong>
                <div className="flex flex-wrap gap-1">
                  {formData.selectedServices.map((svc, idx) => (
                    <span key={idx} className="bg-blue-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                      {svc}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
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
            
            {/* STEP 1: PERSONAL DETAILS */}
            {step === 1 && (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="border-b border-slate-200 pb-1">
                  <h3 className="text-xs font-extrabold text-slate-900 flex items-center space-x-1.5">
                    <User className="w-4 h-4 text-blue-600" />
                    <span>Personal & Contact Information</span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Ananya Verma"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Mobile Phone *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">WhatsApp Number</label>
                    <input
                      type="tel"
                      placeholder="Same as mobile or WhatsApp"
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="candidate@campaign.in"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!formData.name || !formData.phone || !formData.email) {
                        alert('Please fill out Name, Phone, and Email to proceed.');
                        return;
                      }
                      setStep(2);
                    }}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-lg text-xs shadow-md transition-all flex items-center space-x-1.5 cursor-pointer"
                  >
                    <span>Next: Election & Services</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: ELECTION INFO & SERVICES */}
            {step === 2 && (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="border-b border-slate-200 pb-1">
                  <h3 className="text-xs font-extrabold text-slate-900 flex items-center space-x-1.5">
                    <Vote className="w-4 h-4 text-amber-600" />
                    <span>Election Details & Required Services</span>
                  </h3>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Election Type</label>
                    <select
                      value={formData.electionType}
                      onChange={(e) => setFormData({ ...formData, electionType: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    >
                      <option value="Lok Sabha">Lok Sabha (Parliamentary)</option>
                      <option value="Assembly">Vidhan Sabha (Assembly)</option>
                      <option value="Municipal">Municipal / Ward</option>
                      <option value="Panchayat">Panchayat / Zilla</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">State</label>
                    <input
                      type="text"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Constituency Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Varanasi South"
                      value={formData.constituency}
                      onChange={(e) => setFormData({ ...formData, constituency: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Party / Independent</label>
                    <input
                      type="text"
                      placeholder="Party name or Independent"
                      value={formData.party}
                      onChange={(e) => setFormData({ ...formData, party: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>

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
                </div>

                {/* Multi-select Services Required */}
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
                        {uploadedAsset ? `✓ ${uploadedAsset.name} (${uploadedAsset.sizeKb} KB)` : 'Click or tap to upload photo, manifesto, or strategy doc (max 10MB)'}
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

    </div>
  );
};

export default CandidateOnboardingForm;
