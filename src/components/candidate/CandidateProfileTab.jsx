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
  ChevronRight,
  Star,
  Trash2,
  Eye,
  Plus,
  RefreshCw,
  X,
  Award,
  Target,
  Landmark,
  Layers,
  HelpCircle
} from 'lucide-react';

const PHOTO_CATEGORIES = [
  { id: 'portrait', label: 'Official Portrait' },
  { id: 'campaign', label: 'Campaign Trail' },
  { id: 'rally', label: 'Public Rally / Sabha' },
  { id: 'visit', label: 'Constituency Visit' },
  { id: 'leadership', label: 'Party Leadership' },
  { id: 'other', label: 'Civic Engagement' }
];

export const CandidateProfileTab = ({
  candidate,
  changeRequests = [],
  onUploadPhoto,
  onSetPrimaryPhoto,
  onDeletePhoto,
  onSubmitChangeRequest,
  onUpdateDirectFields,
  onRefresh
}) => {
  const [activeSubTab, setActiveSubTab] = useState('view'); // 'view', 'edit_sensitive', 'history'
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  // Gallery modal & upload states
  const [showAddPhotoModal, setShowAddPhotoModal] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [newPhotoFile, setNewPhotoFile] = useState(null);
  const [newPhotoPreview, setNewPhotoPreview] = useState(null);
  const [newPhotoCategory, setNewPhotoCategory] = useState('campaign');
  const [newPhotoCaption, setNewPhotoCaption] = useState('');
  const [newPhotoIsPrimary, setNewPhotoIsPrimary] = useState(false);

  // Filter for history
  const [historyFilter, setHistoryFilter] = useState('all');

  // Form states for sensitive changes (Tab 2)
  const [formData, setFormData] = useState({
    name: candidate?.name || '',
    party: candidate?.party || '',
    slogan: candidate?.slogan || '',
    biography: candidate?.biography || '',
    officeAddress: candidate?.contact?.officeAddress || '',
    notes: ''
  });

  // Direct editable states (Tab 1: Contact, Official Info & Social)
  const [directContact, setDirectContact] = useState({
    email: candidate?.contact?.email || '',
    phone: candidate?.contact?.phone || '',
    hotline: candidate?.contact?.hotline || '',
    website: candidate?.contact?.website || '',
    officeAddress: candidate?.contact?.officeAddress || '',
    twitter: candidate?.contact?.social?.twitter || '',
    facebook: candidate?.contact?.social?.facebook || '',
    instagram: candidate?.contact?.social?.instagram || '',
    youtube: candidate?.contact?.social?.youtube || ''
  });

  // Official public service details
  const [officialInfo, setOfficialInfo] = useState({
    publicExperience: candidate?.officialInfo?.publicExperience || candidate?.official_info?.publicExperience || '',
    keyAchievements: Array.isArray(candidate?.officialInfo?.keyAchievements)
      ? candidate.officialInfo.keyAchievements
      : Array.isArray(candidate?.official_info?.keyAchievements)
      ? candidate.official_info.keyAchievements
      : [],
    visionMission: candidate?.officialInfo?.visionMission || candidate?.official_info?.visionMission || '',
    constituencyFocus: candidate?.officialInfo?.constituencyFocus || candidate?.official_info?.constituencyFocus || ''
  });

  const [savingDirect, setSavingDirect] = useState(false);
  const [directSaveMsg, setDirectSaveMsg] = useState(null);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [pendingDeletePhotoId, setPendingDeletePhotoId] = useState(null);

  // Photos list safely computed
  const candidatePhotos = Array.isArray(candidate?.photos) && candidate.photos.length > 0
    ? candidate.photos
    : candidate?.profilePhotoUrl
    ? [{
        id: 'primary-photo-init',
        url: candidate.profilePhotoUrl,
        cloudinary_public_id: candidate.cloudinaryPublicId || 'election_os/candidates/initial',
        category: 'portrait',
        caption: 'Official Candidate Portrait',
        is_primary: true
      }]
    : [];

  const primaryPhoto = candidatePhotos.find(p => p.is_primary) || candidatePhotos[0] || {
    url: candidate?.profilePhotoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(candidate?.name || 'Candidate')}`,
    caption: 'Official Portrait'
  };

  // Handle direct file upload via camera icon or modal
  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadSuccess(null);
    setUploadError(null);
    try {
      const res = await onUploadPhoto(file, { isPrimary: true, category: 'portrait', caption: 'Official Portrait' });
      setUploadSuccess(res?.message || 'Official photograph uploaded to Cloudinary CDN & saved in PostgreSQL.');
      setTimeout(() => setUploadSuccess(null), 5000);
    } catch (err) {
      console.error(err);
      setUploadError(err.message || 'Failed to upload photo to Cloudinary CDN.');
      setTimeout(() => setUploadError(null), 6000);
    } finally {
      setUploading(false);
    }
  };

  // Handle gallery add photo submission
  const handleAddGalleryPhoto = async (e) => {
    e.preventDefault();
    if (!newPhotoFile) {
      setUploadError('Please select a valid image file first.');
      return;
    }

    setUploading(true);
    setUploadSuccess(null);
    setUploadError(null);
    try {
      const res = await onUploadPhoto(newPhotoFile, {
        category: newPhotoCategory,
        caption: newPhotoCaption || 'Campaign Photograph',
        isPrimary: newPhotoIsPrimary
      });
      setUploadSuccess(res?.message || 'New photograph added to gallery & persisted in PostgreSQL.');
      setShowAddPhotoModal(false);
      setNewPhotoFile(null);
      setNewPhotoPreview(null);
      setNewPhotoCaption('');
      setNewPhotoIsPrimary(false);
      setTimeout(() => setUploadSuccess(null), 5000);
    } catch (err) {
      setUploadError(err.message || 'Error uploading photograph to Cloudinary.');
    } finally {
      setUploading(false);
    }
  };

  const handleSetPrimary = async (photoId) => {
    if (!onSetPrimaryPhoto) return;
    try {
      await onSetPrimaryPhoto(photoId);
      setUploadSuccess('Primary candidate photograph updated and persisted across dashboard.');
      setTimeout(() => setUploadSuccess(null), 4000);
    } catch (err) {
      setUploadError(err.message || 'Could not set primary photo.');
    }
  };

  const handleDeletePhoto = (photoId) => {
    setPendingDeletePhotoId(photoId);
  };

  const confirmDeletePhoto = async () => {
    const photoId = pendingDeletePhotoId;
    setPendingDeletePhotoId(null);
    if (!photoId || !onDeletePhoto) return;
    try {
      await onDeletePhoto(photoId);
      setUploadSuccess('Photograph successfully removed from database.');
      setTimeout(() => setUploadSuccess(null), 4000);
    } catch (err) {
      setUploadError(err.message || 'Could not delete photo.');
    }
  };

  // Direct Save Contact & Professional Info to PostgreSQL
  const handleSaveDirectContact = async (e) => {
    e.preventDefault();
    setSavingDirect(true);
    setDirectSaveMsg(null);
    setUploadError(null);

    if (directContact.email) {
      const emailVal = validateEmail(directContact.email, true);
      if (!emailVal.isValid) {
        setUploadError(emailVal.error);
        setSavingDirect(false);
        return;
      }
    }

    let formattedPhone = directContact.phone;
    if (directContact.phone) {
      const phoneVal = validateIndianMobile(directContact.phone, true);
      if (!phoneVal.isValid) {
        setUploadError(phoneVal.error);
        setSavingDirect(false);
        return;
      }
      formattedPhone = formatIndianMobile(directContact.phone);
    }

    try {
      await onUpdateDirectFields({
        contact: {
          ...candidate.contact,
          email: directContact.email ? directContact.email.trim().toLowerCase() : '',
          phone: formattedPhone,
          hotline: directContact.hotline,
          website: directContact.website,
          officeAddress: directContact.officeAddress || candidate?.contact?.officeAddress || '',
          social: {
            twitter: directContact.twitter,
            facebook: directContact.facebook,
            instagram: directContact.instagram,
            youtube: directContact.youtube
          }
        },
        officialInfo: officialInfo
      });
      setDirectSaveMsg('Contact channels, helpline, and professional record saved to PostgreSQL.');
      setTimeout(() => setDirectSaveMsg(null), 4500);
    } catch (err) {
      console.error(err);
      setUploadError('Failed to save profile changes: ' + err.message);
    } finally {
      setSavingDirect(false);
    }
  };

  // Submit Sensitive Field Edits for Admin Approval
  const handleSubmitSensitiveChanges = async (e) => {
    e.preventDefault();
    setUploadError(null);
    const fieldsChanged = {};

    if (formData.name && formData.name.trim() !== candidate.name) {
      fieldsChanged.name = { oldValue: candidate.name, newValue: formData.name.trim() };
    }
    if (formData.party && formData.party.trim() !== candidate.party) {
      fieldsChanged.party = { oldValue: candidate.party, newValue: formData.party.trim() };
    }
    if (formData.slogan && formData.slogan.trim() !== candidate.slogan) {
      fieldsChanged.slogan = { oldValue: candidate.slogan, newValue: formData.slogan.trim() };
    }
    if (formData.biography && formData.biography.trim() !== candidate.biography) {
      fieldsChanged.biography = { oldValue: candidate.biography, newValue: formData.biography.trim() };
    }
    if (formData.officeAddress && formData.officeAddress.trim() !== (candidate.contact?.officeAddress || '')) {
      fieldsChanged.officeAddress = {
        oldValue: candidate.contact?.officeAddress || '',
        newValue: formData.officeAddress.trim()
      };
    }

    if (Object.keys(fieldsChanged).length === 0) {
      setUploadError('No modifications detected. Please alter at least one sensitive field to submit an administrative change request.');
      return;
    }

    setSubmittingRequest(true);
    try {
      await onSubmitChangeRequest({
        fieldsChanged,
        notes: formData.notes || 'Formal request to update official electoral candidate profile'
      });
      setActiveSubTab('history');
      setUploadSuccess('Change request successfully queued in PostgreSQL. Awaiting SuperAdmin clearance.');
      setTimeout(() => setUploadSuccess(null), 5000);
    } catch (err) {
      setUploadError('Failed to submit change request: ' + err.message);
    } finally {
      setSubmittingRequest(false);
    }
  };

  // Filter change requests
  const filteredRequests = changeRequests.filter(req => {
    if (historyFilter === 'all') return true;
    const st = (req.status || req.rawStatus || '').toLowerCase();
    if (historyFilter === 'pending') return st.includes('pend');
    if (historyFilter === 'approved') return st.includes('approv');
    if (historyFilter === 'rejected') return st.includes('reject');
    if (historyFilter === 'revision') return st.includes('revis');
    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-profile-root">
      {/* Header & Sub-navigation: Crisp White Card with Subtle Saffron Accent */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600" />
        
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5">
              <div className="p-2.5 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
                  <span>Candidate Official Profile</span>
                  <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold rounded-full uppercase tracking-wider">
                    PostgreSQL & Cloudinary Synchronized
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verified electoral identity, permanent Cloudinary CDN storage, multi-photo gallery & administrative change governance
                </p>
              </div>
            </div>
          </div>

          {/* 3 Strict Workflow Tabs */}
          <div className="flex items-center space-x-1.5 bg-slate-100 p-1.5 rounded-xl self-start md:self-auto">
            <button
              onClick={() => setActiveSubTab('view')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeSubTab === 'view'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5 text-amber-600" />
              <span>Profile Card</span>
            </button>

            <button
              onClick={() => setActiveSubTab('edit_sensitive')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeSubTab === 'edit_sensitive'
                  ? 'bg-white text-amber-700 shadow-xs border border-amber-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              <span>Request Profile Edit</span>
            </button>

            <button
              onClick={() => setActiveSubTab('history')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeSubTab === 'history'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-slate-600" />
              <span>Change Requests</span>
              {changeRequests.filter(r => (r.status || '').toLowerCase().includes('pend')).length > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse ml-0.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Real-time Alerts / Notifications */}
      {uploadSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-800 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{uploadSuccess}</span>
          </div>
          <button onClick={() => setUploadSuccess(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {uploadError && (
        <div className="p-4 bg-rose-50 border border-rose-300 rounded-xl text-xs text-rose-800 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{uploadError}</span>
          </div>
          <button onClick={() => setUploadError(null)} className="text-rose-700 hover:text-rose-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {directSaveMsg && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-800 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{directSaveMsg}</span>
          </div>
          <button onClick={() => setDirectSaveMsg(null)} className="text-amber-700 hover:text-amber-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: PROFILE CARD (Approved Official Profile, Gallery & Professional Details) */}
      {/* ========================================================================= */}
      {activeSubTab === 'view' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Column: Primary Official Portrait & Locked Electoral Credentials */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs">
              <div className="text-center space-y-3">
                <div className="relative inline-block mx-auto group">
                  <img
                    src={primaryPhoto.url}
                    alt={candidate?.name}
                    className="w-40 h-40 sm:w-48 sm:h-48 rounded-3xl object-cover border-4 border-slate-100 shadow-md mx-auto transition-transform group-hover:scale-[1.02]"
                  />
                  
                  {/* Primary Portrait Badge */}
                  <span className="absolute top-2 left-2 px-2.5 py-1 bg-slate-900/80 backdrop-blur-md text-amber-400 border border-amber-400/30 text-[10px] font-black rounded-lg flex items-center space-x-1 shadow-sm">
                    <Star className="w-3 h-3 fill-amber-400" />
                    <span>Primary Photo</span>
                  </span>

                  {/* Upload Camera trigger */}
                  <label
                    title="Change primary candidate photo"
                    className="absolute bottom-2 right-2 p-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl shadow-lg cursor-pointer transition-all active:scale-95"
                  >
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
                  <div className="text-xs text-amber-700 font-bold flex items-center justify-center space-x-2 animate-pulse bg-amber-50 p-2 rounded-xl border border-amber-200">
                    <div className="w-3.5 h-3.5 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
                    <span>Uploading signed image to Cloudinary & saving in PostgreSQL...</span>
                  </div>
                )}

                <div>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">{candidate?.name}</h3>
                  <p className="text-xs font-bold text-amber-700 mt-0.5">{candidate?.title || `${candidate?.name} (Candidate)`}</p>
                  
                  <div className="mt-2 inline-flex items-center space-x-2 px-3 py-1 bg-slate-50 text-slate-800 rounded-full text-xs font-semibold border border-slate-200">
                    <span>Party:</span>
                    <strong className="text-slate-900">{candidate?.party || 'Independent'}</strong>
                  </div>
                </div>
              </div>

              {/* Cloudinary CDN Storage Metadata Card */}
              <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between text-[10px] font-black text-slate-500 uppercase tracking-wider">
                  <span>Cloud Media Storage</span>
                  <span className="text-emerald-700 font-bold flex items-center space-x-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Cloudinary CDN</span>
                  </span>
                </div>
                <div className="font-mono text-[11px] text-slate-700 bg-white p-2 rounded-lg border border-slate-200 break-all select-all">
                  {candidate?.cloudinaryPublicId || primaryPhoto.cloudinary_public_id || 'election_os/candidates/active_profile'}
                </div>
                <p className="text-[11px] text-slate-500 leading-tight">
                  Permanent image stored on Cloudinary secure bucket. PostgreSQL maintains persistent pointer and audit history.
                </p>
              </div>

              {/* Authoritative Electoral Identity (Read-only Governance Boundary) */}
              <div className="space-y-3 pt-4 border-t border-slate-100 text-xs">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <span>Electoral Identity</span>
                  <span className="text-slate-500">ECI Form 26 Verified</span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Affiliation</span>
                  <span className="font-bold text-slate-900">{candidate?.party || 'Independent'}</span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Ballot Symbol</span>
                  <div className="flex items-center space-x-1.5 font-bold text-slate-900">
                    {candidate?.symbolUrl && (
                      <img
                        src={candidate.symbolUrl}
                        alt="Symbol"
                        className="w-4 h-4 object-contain rounded bg-white p-0.5 border border-slate-200 shadow-2xs"
                      />
                    )}
                    <span>{candidate?.symbolName || candidate?.symbol || 'Allocated Free Symbol'}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Election Tier</span>
                  <span className="font-bold text-slate-900">{candidate?.electionTypeName || candidate?.electionType || 'Vidhan Sabha'}</span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Parliamentary (PC)</span>
                  <span className="font-bold text-slate-900 text-right">{candidate?.parliamentaryConstituency || candidate?.pcName || '—'}</span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Assembly (AC)</span>
                  <span className="font-bold text-slate-900 text-right">{candidate?.assemblyConstituency || candidate?.acName || candidate?.constituencyName}</span>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span className="text-slate-500 font-medium">State / UT</span>
                  <span className="font-bold text-slate-900">{candidate?.state || candidate?.stateName || '—'}</span>
                </div>
              </div>
            </div>

            {/* Center & Right Column: Gallery, Slogan, Bio, Professional Experience & Direct Contact */}
            <div className="lg:col-span-2 space-y-6">

              {/* Multi-Photo Gallery Management Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                      <Camera className="w-4 h-4 text-amber-600" />
                      <span>Official Candidate Photographs ({candidatePhotos.length})</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      High-resolution portrait, rallies, constituency visits, and leadership meetings backed by Cloudinary CDN
                    </p>
                  </div>

                  <button
                    onClick={() => setShowAddPhotoModal(true)}
                    className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center space-x-1.5 self-start sm:self-auto cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Photograph</span>
                  </button>
                </div>

                {/* Photo Gallery Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
                  {candidatePhotos.map((photo, idx) => (
                    <div
                      key={photo.id || idx}
                      className="group relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shadow-2xs flex flex-col"
                    >
                      <div className="relative aspect-4/3 w-full overflow-hidden bg-slate-100">
                        <img
                          src={photo.url}
                          alt={photo.caption || 'Candidate photograph'}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        {photo.is_primary && (
                          <div className="absolute top-1.5 left-1.5 px-2 py-0.5 bg-slate-950/80 backdrop-blur-xs text-amber-400 text-[9px] font-black rounded flex items-center space-x-1">
                            <Star className="w-2.5 h-2.5 fill-amber-400" />
                            <span>Primary</span>
                          </div>
                        )}
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-black/60 text-white text-[8px] font-semibold rounded uppercase">
                          {photo.category || 'campaign'}
                        </span>
                      </div>

                      {/* Hover Overlay Actions */}
                      <div className="p-2 bg-white flex flex-col justify-between grow space-y-1.5">
                        <p className="text-[10px] font-semibold text-slate-700 line-clamp-1" title={photo.caption}>
                          {photo.caption || 'Campaign Photograph'}
                        </p>
                        
                        <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => setPreviewPhoto(photo)}
                            title="Preview high-res image"
                            className="p-1 text-slate-500 hover:text-slate-900 rounded transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {!photo.is_primary && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimary(photo.id)}
                              title="Set as primary official portrait"
                              className="px-2 py-0.5 text-[9px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded border border-amber-200 transition-colors"
                            >
                              Make Primary
                            </button>
                          )}

                          {candidatePhotos.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeletePhoto(photo.id)}
                              title="Delete photo"
                              className="p-1 text-rose-500 hover:text-rose-700 rounded transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Slogan, Biography & Public Record Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-2xs">
                <div>
                  <span className="text-[10px] font-black uppercase text-amber-700 tracking-wider">Official Campaign Slogan</span>
                  <h4 className="text-base font-black text-slate-900 mt-1 italic">
                    "{candidate?.slogan}"
                  </h4>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Candidate Biography & Public Record</span>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mt-1">
                    {candidate?.biography}
                  </p>
                </div>

                {/* Professional Public Service Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                  <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-1.5">
                    <div className="flex items-center space-x-1.5 text-xs font-black text-slate-900">
                      <Award className="w-4 h-4 text-amber-600" />
                      <span>Public Service Experience</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {officialInfo.publicExperience}
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-1.5">
                    <div className="flex items-center space-x-1.5 text-xs font-black text-slate-900">
                      <Target className="w-4 h-4 text-amber-600" />
                      <span>Constituency Vision & Action Plan</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {officialInfo.visionMission}
                    </p>
                  </div>
                </div>

                {/* Key Achievements Bulleted */}
                <div className="space-y-2 pt-2">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Key Legislative & Grassroots Achievements</span>
                  <div className="space-y-1.5">
                    {Array.isArray(officialInfo.keyAchievements) && officialInfo.keyAchievements.map((ach, idx) => (
                      <div key={idx} className="flex items-start space-x-2 text-xs text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{ach}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start space-x-2.5">
                  <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    <strong>Electoral Governance Notice:</strong> Candidate Name, Party Affiliation, Slogan, and Biography edits are protected sensitive fields. Propose changes in the <strong>Request Profile Edit</strong> tab for SuperAdmin verification before ballot synchronization.
                  </p>
                </div>
              </div>

              {/* Direct Editable Contact Channels, Hotline & Social Links */}
              <form onSubmit={handleSaveDirectContact} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-black text-slate-900">Official Contact Coordinates & Social Handles</h4>
                    <p className="text-xs text-slate-500">Update verified public communication channels directly into PostgreSQL.</p>
                  </div>
                  <button
                    type="submit"
                    disabled={savingDirect}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center space-x-1.5 self-start sm:self-auto cursor-pointer"
                  >
                    {savingDirect ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Saving to PostgreSQL...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Save Contact & Coordinates</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div>
                    <label className="block text-slate-600 font-bold mb-1">Official Campaign Email</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        value={directContact.email}
                        onChange={(e) => setDirectContact({ ...directContact, email: e.target.value })}
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                        placeholder="candidate@campaign.in"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-600 font-bold mb-1">Official Mobile Phone</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={directContact.phone}
                        onChange={(e) => setDirectContact({ ...directContact, phone: e.target.value })}
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-600 font-bold mb-1">Constituency Hotline / WhatsApp Desk</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={directContact.hotline}
                        onChange={(e) => setDirectContact({ ...directContact, hotline: e.target.value })}
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                        placeholder="1800-XXX-XXXX or +91 98XXX XXXXX"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-600 font-bold mb-1">Official Campaign Website</label>
                    <div className="relative">
                      <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={directContact.website}
                        onChange={(e) => setDirectContact({ ...directContact, website: e.target.value })}
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                        placeholder="https://candidate.in"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-600 font-bold mb-1">Twitter / X Handle</label>
                    <input
                      type="text"
                      value={directContact.twitter}
                      onChange={(e) => setDirectContact({ ...directContact, twitter: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                      placeholder="@Candidate_Official"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-bold mb-1">Facebook Page</label>
                    <input
                      type="text"
                      value={directContact.facebook}
                      onChange={(e) => setDirectContact({ ...directContact, facebook: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                      placeholder="CandidateOfficial"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-bold mb-1">Instagram Profile</label>
                    <input
                      type="text"
                      value={directContact.instagram}
                      onChange={(e) => setDirectContact({ ...directContact, instagram: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                      placeholder="@candidate_campaign"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-bold mb-1">YouTube Channel</label>
                    <input
                      type="text"
                      value={directContact.youtube}
                      onChange={(e) => setDirectContact({ ...directContact, youtube: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                      placeholder="CandidateVision"
                    />
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: REQUEST PROFILE EDIT (Sensitive Fields Approval Form) */}
      {/* ========================================================================= */}
      {activeSubTab === 'edit_sensitive' && (
        <form onSubmit={handleSubmitSensitiveChanges} className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-2xs">
          <div className="space-y-1">
            <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-amber-600" />
              <span>Propose Candidate Profile Modification for SuperAdmin Clearance</span>
            </h3>
            <p className="text-xs text-slate-500">
              Modifications to candidate official name, party affiliation, campaign slogan, biography, or registered HQ are recorded with field-level diffs in PostgreSQL and will not alter approved public records until cleared by the SuperAdmin.
            </p>
          </div>

          {/* Form Fields with Live Comparison to Approved Value */}
          <div className="space-y-4 text-xs">
            
            {/* Candidate Name */}
            <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <label className="text-slate-800 font-bold">Official Candidate Name</label>
                <span className="text-[11px] text-slate-500">
                  Approved: <strong className="text-slate-800">{candidate?.name}</strong>
                </span>
              </div>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-amber-500 outline-none"
              />
              {formData.name !== candidate?.name && (
                <div className="text-[11px] text-amber-700 flex items-center space-x-1 font-medium">
                  <span>Proposed modification:</span>
                  <span className="font-bold">{formData.name}</span>
                </div>
              )}
            </div>

            {/* Party Affiliation */}
            <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <label className="text-slate-800 font-bold">Party Affiliation</label>
                <span className="text-[11px] text-slate-500">
                  Approved: <strong className="text-slate-800">{candidate?.party}</strong>
                </span>
              </div>
              <input
                type="text"
                value={formData.party}
                onChange={(e) => setFormData({ ...formData, party: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-amber-500 outline-none"
              />
              {formData.party !== candidate?.party && (
                <div className="text-[11px] text-amber-700 flex items-center space-x-1 font-medium">
                  <span>Proposed modification:</span>
                  <span className="font-bold">{formData.party}</span>
                </div>
              )}
            </div>

            {/* Campaign Slogan */}
            <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <label className="text-slate-800 font-bold">Official Campaign Slogan</label>
                <span className="text-[11px] text-slate-500">
                  Approved: <strong className="text-slate-800">"{candidate?.slogan}"</strong>
                </span>
              </div>
              <input
                type="text"
                value={formData.slogan}
                onChange={(e) => setFormData({ ...formData, slogan: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>

            {/* Biography */}
            <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200 space-y-2">
              <label className="block text-slate-800 font-bold">Candidate Biography & Public Record</label>
              <textarea
                rows={3}
                value={formData.biography}
                onChange={(e) => setFormData({ ...formData, biography: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>

            {/* Campaign Office Address */}
            <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200 space-y-2">
              <label className="block text-slate-800 font-bold">Primary Campaign Office Address</label>
              <input
                type="text"
                value={formData.officeAddress}
                onChange={(e) => setFormData({ ...formData, officeAddress: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>

            {/* Submission Justification Notes */}
            <div className="p-4 bg-amber-50/60 rounded-xl border border-amber-200 space-y-2">
              <label className="block text-slate-800 font-bold flex items-center space-x-1.5">
                <FileText className="w-4 h-4 text-amber-700" />
                <span>Administrative Justification & Verification Remarks *</span>
              </label>
              <textarea
                rows={2}
                placeholder="Reason for change (e.g., ECI official affidavit update, revised election committee steering slogan, or HQ relocation)..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 outline-none"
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
              disabled={submittingRequest}
              className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center space-x-2 cursor-pointer"
            >
              {submittingRequest ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Submitting to PostgreSQL...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit for SuperAdmin Review</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: CHANGE REQUESTS (Authoritative PostgreSQL Audit Log) */}
      {/* ========================================================================= */}
      {activeSubTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>Profile Change Requests History ({filteredRequests.length})</span>
              </h3>
              <p className="text-xs text-slate-500">
                Track pending, approved, and rejected sensitive field modifications verified by SuperAdmin HQ
              </p>
            </div>

            <div className="flex items-center space-x-2">
              {/* Filter chips */}
              <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl text-[11px]">
                {['all', 'pending', 'approved', 'rejected', 'revision'].map((filt) => (
                  <button
                    key={filt}
                    onClick={() => setHistoryFilter(filt)}
                    className={`px-2.5 py-1 rounded-lg font-bold capitalize transition-colors cursor-pointer ${
                      historyFilter === filt ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {filt}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setActiveSubTab('edit_sensitive')}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Request</span>
              </button>
            </div>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-2">
              <Clock className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-600">No profile change requests found for this filter.</p>
              <p className="text-[11px] text-slate-400">All candidate profile modifications submitted for clearance will appear here.</p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredRequests.map((req) => {
                const isApproved = (req.status || '').toLowerCase().includes('approv');
                const isPending = (req.status || '').toLowerCase().includes('pend');
                const isRejected = (req.status || '').toLowerCase().includes('reject');
                const isRevision = (req.status || '').toLowerCase().includes('revis');

                return (
                  <div
                    key={req.id}
                    className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-3 text-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-slate-600">#{req.id}</span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-600">Submitted: {new Date(req.submittedAt || Date.now()).toLocaleDateString()}</span>
                        {req.submittedNotes && (
                          <span className="text-slate-400 hidden sm:inline">| {req.submittedNotes}</span>
                        )}
                      </div>

                      <span
                        className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full font-black text-[10px] uppercase tracking-wider ${
                          isApproved
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : isPending
                            ? 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                            : isRevision
                            ? 'bg-purple-100 text-purple-800 border border-purple-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}
                      >
                        {isApproved && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                        {isPending && <Clock className="w-3 h-3 text-amber-600" />}
                        {isRejected && <XCircle className="w-3 h-3 text-rose-600" />}
                        {isRevision && <AlertCircle className="w-3 h-3 text-purple-600" />}
                        <span>{req.rawStatus || req.status}</span>
                      </span>
                    </div>

                    {/* Field-by-Field Modification Diffs */}
                    <div className="space-y-1.5 bg-white p-3.5 rounded-lg border border-slate-200">
                      <div className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Field Modifications:</div>
                      {Object.keys(req.fieldsChanged || {}).map((fieldKey) => (
                        <div key={fieldKey} className="text-[11px] grid grid-cols-1 sm:grid-cols-3 gap-1.5 py-1 border-b border-slate-50 last:border-0">
                          <span className="font-bold text-slate-700 capitalize">{fieldKey}:</span>
                          <span className="text-rose-600 line-through text-[11px] sm:col-span-1 bg-rose-50/60 px-2 py-0.5 rounded">
                            {req.fieldsChanged[fieldKey]?.oldValue || 'None'}
                          </span>
                          <span className="text-emerald-700 font-semibold sm:col-span-1 bg-emerald-50/60 px-2 py-0.5 rounded">
                            → {req.fieldsChanged[fieldKey]?.newValue}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Review Notes / Rejection Reason */}
                    {req.rejectionReason && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-[11px] space-y-1">
                        <strong className="block text-rose-900 font-black">SuperAdmin Review Remarks:</strong>
                        <p>{req.rejectionReason}</p>
                      </div>
                    )}

                    {isApproved && (
                      <div className="text-[11px] text-emerald-700 font-medium flex items-center space-x-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Cleared and synchronized to PostgreSQL candidate profile by {req.reviewedBy || 'SuperAdmin HQ'} on {new Date(req.reviewedAt || Date.now()).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD PHOTOGRAPH TO GALLERY */}
      {/* ========================================================================= */}
      {showAddPhotoModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <Camera className="w-4 h-4 text-amber-600" />
                <span>Add Photograph to Gallery</span>
              </h3>
              <button
                onClick={() => {
                  setShowAddPhotoModal(false);
                  setNewPhotoFile(null);
                  setNewPhotoPreview(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddGalleryPhoto} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1.5">Select Image File *</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setNewPhotoFile(file);
                      const reader = new FileReader();
                      reader.onload = () => setNewPhotoPreview(reader.result);
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100 cursor-pointer"
                />
              </div>

              {newPhotoPreview && (
                <div className="relative aspect-16/9 rounded-xl overflow-hidden border border-slate-200">
                  <img src={newPhotoPreview} alt="Preview" className="w-full h-full object-cover" />
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">Category *</label>
                <select
                  value={newPhotoCategory}
                  onChange={(e) => setNewPhotoCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none"
                >
                  {PHOTO_CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">Caption / Event Details</label>
                <input
                  type="text"
                  placeholder="e.g. Grassroots padayatra in North Ward #4"
                  value={newPhotoCaption}
                  onChange={(e) => setNewPhotoCaption(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="chk-primary-photo"
                  checked={newPhotoIsPrimary}
                  onChange={(e) => setNewPhotoIsPrimary(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500"
                />
                <label htmlFor="chk-primary-photo" className="text-slate-700 font-medium cursor-pointer">
                  Designate as primary candidate profile portrait
                </label>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddPhotoModal(false)}
                  className="px-4 py-2 text-slate-600 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !newPhotoFile}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1.5 cursor-pointer"
                >
                  {uploading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Uploading to Cloudinary...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload & Save</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: HIGH-RESOLUTION PHOTO PREVIEW */}
      {/* ========================================================================= */}
      {previewPhoto && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="p-4 flex items-center justify-between border-b border-slate-100">
              <div>
                <h4 className="text-sm font-black text-slate-900">{previewPhoto.caption || 'Candidate Photograph'}</h4>
                <p className="text-[11px] text-slate-500 uppercase">{previewPhoto.category || 'campaign'}</p>
              </div>
              <button
                onClick={() => setPreviewPhoto(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[65vh] bg-slate-900 flex items-center justify-center p-2">
              <img
                src={previewPhoto.url}
                alt={previewPhoto.caption || 'Candidate photograph'}
                className="max-h-[60vh] max-w-full object-contain rounded-lg"
              />
            </div>

            <div className="p-4 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
              <div className="font-mono text-[11px] text-slate-600 break-all">
                Cloudinary ID: {previewPhoto.cloudinary_public_id || 'election_os/candidates/photo'}
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                {!previewPhoto.is_primary && (
                  <button
                    type="button"
                    onClick={() => {
                      handleSetPrimary(previewPhoto.id);
                      setPreviewPhoto(null);
                    }}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs"
                  >
                    Set as Primary
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewPhoto(null)}
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Inline Delete Photo Confirmation Modal */}
      {pendingDeletePhotoId && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h4 className="text-sm font-black text-slate-900">Delete Official Photograph?</h4>
            <p className="text-xs text-slate-600">
              Are you sure you want to delete this photograph from your official gallery?
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDeletePhotoId(null)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeletePhoto}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Delete Photo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
