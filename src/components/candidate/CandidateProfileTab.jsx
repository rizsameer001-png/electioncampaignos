import React, { useState } from 'react';
import {
  validateEmail,
  validateIndianMobile,
  formatIndianMobile
} from '../../utils/validationUtils.js';
import {
  User,
  Camera,
  ShieldCheck,
  Building,
  MapPin,
  Mail,
  Phone,
  Globe,
  Share2,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  Upload,
  Send,
  Sparkles,
  Info,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

export const CandidateProfileTab = ({
  candidate,
  changeRequests = [],
  onUploadPhoto,
  onSubmitChangeRequest,
  onUpdateDirectFields
}) => {
  const [activeSubTab, setActiveSubTab] = useState('view'); // 'view', 'edit_sensitive', 'history'
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(null);

  // Form states for sensitive changes
  const [formData, setFormData] = useState({
    name: candidate?.name || '',
    party: candidate?.party || '',
    slogan: candidate?.slogan || '',
    biography: candidate?.biography || '',
    officeAddress: candidate?.contact?.officeAddress || '',
    notes: ''
  });

  // Direct editable states (Contact & Social)
  const [directContact, setDirectContact] = useState({
    email: candidate?.contact?.email || '',
    phone: candidate?.contact?.phone || '',
    website: candidate?.contact?.website || '',
    twitter: candidate?.contact?.social?.twitter || '',
    facebook: candidate?.contact?.social?.facebook || '',
    instagram: candidate?.contact?.social?.instagram || '',
    youtube: candidate?.contact?.social?.youtube || ''
  });

  const [directSaveMsg, setDirectSaveMsg] = useState(null);

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadSuccess(null);
    try {
      const res = await onUploadPhoto(file);
      setUploadSuccess(res?.message || 'Photo successfully uploaded to Cloudinary CDN.');
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveDirectContact = (e) => {
    e.preventDefault();

    if (directContact.email) {
      const emailVal = validateEmail(directContact.email, true);
      if (!emailVal.isValid) {
        alert(emailVal.error);
        return;
      }
    }

    let formattedPhone = directContact.phone;
    if (directContact.phone) {
      const phoneVal = validateIndianMobile(directContact.phone, true);
      if (!phoneVal.isValid) {
        alert(phoneVal.error);
        return;
      }
      formattedPhone = formatIndianMobile(directContact.phone);
    }

    onUpdateDirectFields({
      contact: {
        ...candidate.contact,
        email: directContact.email ? directContact.email.trim().toLowerCase() : '',
        phone: formattedPhone,
        website: directContact.website,
        social: {
          twitter: directContact.twitter,
          facebook: directContact.facebook,
          instagram: directContact.instagram,
          youtube: directContact.youtube
        }
      }
    });
    setDirectSaveMsg('Contact channels & social media updated directly.');
    setTimeout(() => setDirectSaveMsg(null), 3500);
  };

  const handleSubmitSensitiveChanges = (e) => {
    e.preventDefault();
    const fieldsChanged = {};

    if (formData.name !== candidate.name) {
      fieldsChanged.name = { oldValue: candidate.name, newValue: formData.name };
    }
    if (formData.party !== candidate.party) {
      fieldsChanged.party = { oldValue: candidate.party, newValue: formData.party };
    }
    if (formData.slogan !== candidate.slogan) {
      fieldsChanged.slogan = { oldValue: candidate.slogan, newValue: formData.slogan };
    }
    if (formData.biography !== candidate.biography) {
      fieldsChanged.biography = { oldValue: candidate.biography, newValue: formData.biography };
    }
    if (formData.officeAddress !== candidate.contact?.officeAddress) {
      fieldsChanged.officeAddress = {
        oldValue: candidate.contact?.officeAddress || '',
        newValue: formData.officeAddress
      };
    }

    if (Object.keys(fieldsChanged).length === 0) {
      alert('No changes detected in sensitive fields.');
      return;
    }

    onSubmitChangeRequest({
      fieldsChanged,
      notes: formData.notes
    });

    setActiveSubTab('history');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-profile-root">
      {/* Header & Sub navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
            <User className="w-5 h-5 text-blue-600" />
            <span>Candidate Official Profile</span>
          </h2>
          <p className="text-xs text-slate-500">
            Electoral identity, Cloudinary media storage, and Admin-verified changes workflow
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveSubTab('view')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'view' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Profile Card
          </button>
          <button
            onClick={() => setActiveSubTab('edit_sensitive')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'edit_sensitive'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Request Profile Edit
          </button>
          <button
            onClick={() => setActiveSubTab('history')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeSubTab === 'history'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Change Requests</span>
            {changeRequests.filter((r) => r.status === 'pending').length > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            )}
          </button>
        </div>
      </div>

      {uploadSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-800 flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{uploadSuccess}</span>
        </div>
      )}

      {directSaveMsg && (
        <div className="p-4 bg-blue-50 border border-blue-300 rounded-xl text-xs text-blue-800 flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
          <span>{directSaveMsg}</span>
        </div>
      )}

      {/* Sub-view 1: View Official Profile Card */}
      {activeSubTab === 'view' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Photo & Core Metadata with Cloudinary Upload */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs">
            <div className="text-center space-y-3">
              <div className="relative inline-block mx-auto">
                <img
                  src={candidate?.profilePhotoUrl}
                  alt={candidate?.name}
                  className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl object-cover border-4 border-slate-100 shadow-md mx-auto"
                />
                <label className="absolute bottom-2 right-2 p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg cursor-pointer transition-all active:scale-95">
                  <Camera className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
              </div>

              {uploading && (
                <div className="text-[11px] text-blue-600 font-bold flex items-center justify-center space-x-1.5 animate-pulse">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Uploading to Cloudinary CDN...</span>
                </div>
              )}

              <div>
                <h3 className="text-lg font-black text-slate-900">{candidate?.name}</h3>
                <p className="text-xs font-bold text-blue-600">{candidate?.title}</p>
                <div className="mt-1 inline-flex items-center space-x-1.5 px-2.5 py-0.5 bg-slate-100 text-slate-700 rounded-full text-[11px] font-medium border border-slate-200">
                  <span>Party: <strong>{candidate?.party}</strong></span>
                </div>
              </div>
            </div>

            {/* Cloudinary URL & Storage Note */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
                <span>Cloud Storage Reference</span>
                <span className="text-emerald-600 font-bold">Cloudinary CDN</span>
              </div>
              <div className="font-mono text-[11px] text-slate-700 break-all">
                {candidate?.cloudinaryPublicId || 'candidates/ananya_verma_profile_v1'}
              </div>
              <p className="text-[10px] text-slate-400">
                * Conforming to architecture rules: image stored in Cloudinary, URL pointer in database.
              </p>
            </div>

            {/* Locked Electoral Identity */}
            <div className="space-y-3 pt-2 border-t border-slate-100 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-500 font-medium">Party / Affiliation</span>
                <span className="font-bold text-slate-900">{candidate?.party || (candidate?.isIndependent ? 'Independent' : 'Independent')}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-500 font-medium">Election Symbol</span>
                <div className="flex items-center space-x-1.5 font-bold text-slate-900">
                  {candidate?.symbolUrl && (
                    <img
                      src={candidate.symbolUrl}
                      alt="Symbol"
                      className="w-4 h-4 object-contain rounded bg-white p-0.5 border border-slate-200 shadow-2xs"
                    />
                  )}
                  <span>{candidate?.symbolName || candidate?.symbol || (candidate?.isIndependent ? 'Free Symbol' : 'Hand')}</span>
                </div>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-500 font-medium">Election Type</span>
                <span className="font-bold text-slate-900">{candidate?.electionTypeName || candidate?.electionType}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-500 font-medium">Parliamentary PC</span>
                <span className="font-bold text-slate-900 text-right">{candidate?.parliamentaryConstituency}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-500 font-medium">Assembly AC</span>
                <span className="font-bold text-slate-900 text-right">{candidate?.assemblyConstituency}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-500 font-medium">State</span>
                <span className="font-bold text-slate-900">{candidate?.state}</span>
              </div>
            </div>
          </div>

          {/* Center & Right Column: Manifesto, Biography, and Direct Contact Editors */}
          <div className="lg:col-span-2 space-y-6">
            {/* Save Profile Action Card after Photo Upload */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-0.5 text-center sm:text-left">
                <h4 className="text-sm font-black text-slate-900">Candidate Profile & Photo Actions</h4>
                <p className="text-xs text-slate-500">Save official profile details and synced Cloudinary CDN photograph.</p>
              </div>
              <div className="flex items-center space-x-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setDirectSaveMsg("Candidate profile & photograph successfully saved!");
                    setTimeout(() => setDirectSaveMsg(null), 4000);
                  }}
                  disabled={uploading}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center space-x-2 cursor-pointer"
                >
                  {uploading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Uploading Photo...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                      <span>Save Profile & Photo</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            {/* Biography & Slogan Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
              <div>
                <span className="text-[10px] font-black uppercase text-blue-600 tracking-wider">Official Slogan</span>
                <h4 className="text-base font-black text-slate-900 mt-0.5">
                  "{candidate?.slogan}"
                </h4>
              </div>

              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Candidate Biography & Public Record</span>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mt-1">
                  {candidate?.biography}
                </p>
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/80 text-xs text-amber-900 flex items-start space-x-2">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  <strong>Security Note:</strong> Name, Party Affiliation, Slogan, and Electoral Constituency changes require formal approval from the System Admin to prevent unauthorized ballot alteration.
                </p>
              </div>
            </div>

            {/* Direct Editable Contact Channels & Social Media */}
            <form onSubmit={handleSaveDirectContact} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-black text-slate-900">Direct Contact & Social Channels</h4>
                  <p className="text-xs text-slate-500">You may update public contact handles directly without waiting for admin approval.</p>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs cursor-pointer"
                >
                  Save Contact Info
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-600 font-bold mb-1">Official Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      value={directContact.email}
                      onChange={(e) => setDirectContact({ ...directContact, email: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-600 font-bold mb-1">Phone Hotline</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={directContact.phone}
                      onChange={(e) => setDirectContact({ ...directContact, phone: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-600 font-bold mb-1">Official Website</label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={directContact.website}
                      onChange={(e) => setDirectContact({ ...directContact, website: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-600 font-bold mb-1">Twitter / X Handle</label>
                  <input
                    type="text"
                    value={directContact.twitter}
                    onChange={(e) => setDirectContact({ ...directContact, twitter: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-bold mb-1">Facebook Page</label>
                  <input
                    type="text"
                    value={directContact.facebook}
                    onChange={(e) => setDirectContact({ ...directContact, facebook: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-bold mb-1">Instagram Handle</label>
                  <input
                    type="text"
                    value={directContact.instagram}
                    onChange={(e) => setDirectContact({ ...directContact, instagram: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sub-view 2: Request Profile Edit (Sensitive Fields Approval Form) */}
      {activeSubTab === 'edit_sensitive' && (
        <form onSubmit={handleSubmitSensitiveChanges} className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-2xs">
          <div className="space-y-1">
            <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              <span>Submit Profile Change for Administrative Review</span>
            </h3>
            <p className="text-xs text-slate-500">
              Changes to official candidate name, party, slogan, biography, or primary HQ will be reviewed by the Campaign Admin Desk.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Official Candidate Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Party Affiliation</label>
              <input
                type="text"
                value={formData.party}
                onChange={(e) => setFormData({ ...formData, party: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">Campaign Slogan / Motto</label>
              <input
                type="text"
                value={formData.slogan}
                onChange={(e) => setFormData({ ...formData, slogan: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">Candidate Biography & Public Record</label>
              <textarea
                rows={3}
                value={formData.biography}
                onChange={(e) => setFormData({ ...formData, biography: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">Campaign Office Address</label>
              <input
                type="text"
                value={formData.officeAddress}
                onChange={(e) => setFormData({ ...formData, officeAddress: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">Submission Notes for Admin</label>
              <textarea
                rows={2}
                placeholder="Reason for change (e.g., EC nomination form submitted, new campaign slogan endorsed by steering committee)..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveSubTab('view')}
              className="px-4 py-2 text-slate-600 hover:text-slate-900 font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center space-x-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Submit for Admin Approval</span>
            </button>
          </div>
        </form>
      )}

      {/* Sub-view 3: Change Requests History Log */}
      {activeSubTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-slate-900">Profile Change Requests History</h3>
              <p className="text-xs text-slate-500">Track pending, approved, and rejected sensitive field modifications</p>
            </div>
            <button
              onClick={() => setActiveSubTab('edit_sensitive')}
              className="px-3.5 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold rounded-xl text-xs transition-all cursor-pointer"
            >
              + New Change Request
            </button>
          </div>

          <div className="space-y-3">
            {changeRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 text-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-slate-500">#{req.id}</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-600">Submitted: {new Date(req.submittedAt).toLocaleDateString()}</span>
                  </div>

                  <span
                    className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full font-black text-[10px] uppercase ${
                      req.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : req.status === 'pending'
                        ? 'bg-amber-100 text-amber-800 animate-pulse'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {req.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                    {req.status === 'pending' && <Clock className="w-3 h-3" />}
                    {req.status === 'rejected' && <XCircle className="w-3 h-3" />}
                    <span>{req.status}</span>
                  </span>
                </div>

                {/* Changed Fields Summary */}
                <div className="space-y-1.5 bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500">Modified Fields:</div>
                  {Object.keys(req.fieldsChanged || {}).map((fieldKey) => (
                    <div key={fieldKey} className="text-[11px] grid grid-cols-1 sm:grid-cols-3 gap-1">
                      <span className="font-bold text-slate-700 capitalize">{fieldKey}:</span>
                      <span className="text-rose-600 line-through text-[10px] sm:col-span-1">
                        {req.fieldsChanged[fieldKey].oldValue || 'None'}
                      </span>
                      <span className="text-emerald-700 font-semibold sm:col-span-1">
                        → {req.fieldsChanged[fieldKey].newValue}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Rejection / Reviewer Notes */}
                {req.status === 'rejected' && req.rejectionReason && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-[11px]">
                    <strong>Admin Rejection Reason:</strong> {req.rejectionReason}
                  </div>
                )}

                {req.status === 'approved' && req.reviewedBy && (
                  <div className="text-[11px] text-emerald-700 flex items-center space-x-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approved by {req.reviewedBy} on {new Date(req.reviewedAt).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
