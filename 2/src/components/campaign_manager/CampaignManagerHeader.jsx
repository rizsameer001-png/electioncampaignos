import React, { useState, useRef } from 'react';
import {
  Shield,
  Layers,
  MapPin,
  UserCheck,
  Building,
  Landmark,
  Building2,
  TreePine,
  SearchCheck,
  ChevronDown,
  UserPlus,
  Lock,
  Plus,
  RefreshCw,
  Sparkles,
  Camera,
  Loader2,
  Cloud,
  CheckCircle2
} from 'lucide-react';
import { uploadToCloudinary } from '../../services/cloudinaryService.js';
import { useAuth } from '../../context/AuthContext.jsx';

export const CampaignManagerHeader = ({
  manager,
  activeAssignment,
  allAssignments = [],
  onSelectAssignment,
  onOpenAssignModal,
  onOpenInspectorModal,
  onOpenCreateTaskModal,
  onSwitchManagerPreset,
  onUpdateManagerPhoto,
  allManagers = []
}) => {
  const { updateUserProfile } = useAuth();
  const fileInputRef = useRef(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [uploadToast, setUploadToast] = useState(null);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadToast({ type: 'error', text: 'Please select a valid image file.' });
      setTimeout(() => setUploadToast(null), 4000);
      return;
    }

    setIsUploadingPhoto(true);
    setUploadToast(null);

    try {
      const res = await uploadToCloudinary(file, { folder: 'election_os/campaign_managers' });
      const photoUrl = res.url || res.secure_url;
      if (photoUrl) {
        if (onUpdateManagerPhoto) {
          onUpdateManagerPhoto(photoUrl);
        }
        if (updateUserProfile) {
          updateUserProfile({ profilePhotoUrl: photoUrl, photo: photoUrl });
        }
        setUploadToast({ type: 'success', text: 'Campaign Manager photo updated via Cloudinary CDN!' });
      }
    } catch (err) {
      console.error('Campaign Manager photo upload error:', err);
      const reader = new FileReader();
      reader.onload = () => {
        const localUrl = reader.result;
        if (onUpdateManagerPhoto) {
          onUpdateManagerPhoto(localUrl);
        }
        if (updateUserProfile) {
          updateUserProfile({ profilePhotoUrl: localUrl, photo: localUrl });
        }
        setUploadToast({ type: 'success', text: 'Photo updated locally.' });
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingPhoto(false);
      setTimeout(() => setUploadToast(null), 4000);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const getElectionIcon = (type) => {
    switch (type) {
      case 'lok_sabha':
        return <Landmark className="w-4 h-4 text-purple-600" />;
      case 'assembly':
        return <Building2 className="w-4 h-4 text-blue-600" />;
      case 'municipal':
        return <Building className="w-4 h-4 text-emerald-600" />;
      case 'panchayat':
        return <TreePine className="w-4 h-4 text-amber-600" />;
      case 'internal':
      default:
        return <SearchCheck className="w-4 h-4 text-rose-600" />;
    }
  };

  const isInternalNoCandidate = !activeAssignment?.candidateId || activeAssignment?.electionType === 'internal';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
      {/* Hidden File Input for Cloudinary Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoUpload}
      />

      {/* Top Banner Accent */}
      <div className={`h-2.5 w-full ${isInternalNoCandidate ? 'bg-gradient-to-r from-rose-500 via-amber-500 to-orange-500' : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600'}`} />

      {uploadToast && (
        <div className={`mx-5 mt-4 p-3 rounded-xl border text-xs font-bold flex items-center space-x-2 ${
          uploadToast.type === 'error'
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-blue-50 border-blue-200 text-blue-800'
        }`}>
          {uploadToast.type === 'error' ? (
            <span>⚠️ {uploadToast.text}</span>
          ) : (
            <>
              <Cloud className="w-4 h-4 text-blue-600" />
              <span>{uploadToast.text}</span>
            </>
          )}
        </div>
      )}

      <div className="p-5 sm:p-6 space-y-5">
        {/* Main Identity Row */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Manager Identity & Avatar */}
          <div className="flex items-start sm:items-center space-x-4">
            <div className="relative group">
              <img
                src={manager?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'}
                alt={manager?.name}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 border-slate-200 shadow-sm ring-2 ring-blue-500/10 group-hover:ring-blue-500/40 transition-all"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingPhoto}
                className="absolute inset-0 bg-black/50 backdrop-blur-2xs rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-black cursor-pointer space-y-0.5 p-1"
                title="Change Photo via Cloudinary CDN"
              >
                {isUploadingPhoto ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <>
                    <Camera className="w-4 h-4" />
                    <span>Upload</span>
                  </>
                )}
              </button>
              <span className="absolute -bottom-1 -right-1 p-1 bg-emerald-500 text-white rounded-full border-2 border-white" title="Active On Duty">
                <span className="block w-2 h-2 rounded-full bg-white animate-pulse" />
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Welcome, {manager?.name || 'Rahul Kumar'}
                </h1>
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-200">
                  <Shield className="w-3 h-3 text-blue-600" />
                  <span>Role: Campaign Manager</span>
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingPhoto}
                  className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer transition-colors"
                >
                  <Camera className="w-3 h-3 text-slate-500" />
                  <span>{isUploadingPhoto ? 'Uploading...' : 'Cloudinary Photo'}</span>
                </button>
                {isInternalNoCandidate && (
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-200">
                    <SearchCheck className="w-3 h-3 text-rose-600" />
                    <span>Internal Campaign / Research</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 font-medium">
                <span className="flex items-center space-x-1 text-slate-900 font-bold">
                  <span>Designation:</span>
                  <span className="text-blue-700 font-extrabold bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                    {activeAssignment?.designation || manager?.primaryDesignation || 'Ground Operations Manager'}
                  </span>
                </span>
                <span className="text-slate-300">•</span>
                <span className="flex items-center space-x-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  <span>{activeAssignment?.constituencyName || 'Constituency Scope'}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Candidate Delegation / Add CM Flow */}
            <button
              onClick={onOpenAssignModal}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
              title="Add or configure Campaign Manager assignment (Candidate / Admin Flow)"
            >
              <UserPlus className="w-3.5 h-3.5 text-blue-400" />
              <span>Assign Campaign Manager</span>
            </button>

            {/* Access Control & Anti-Data-Leakage Inspector */}
            <button
              onClick={onOpenInspectorModal}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-xs font-bold rounded-xl transition-all cursor-pointer"
              title="Verify Zero Data Leakage and Access Control Rules"
            >
              <Lock className="w-3.5 h-3.5 text-purple-600" />
              <span>Access & Leakage Inspector</span>
            </button>

            {/* Create Scoped Task */}
            <button
              onClick={onOpenCreateTaskModal}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Task</span>
            </button>
          </div>
        </div>

        {/* Assignment Metadata Matrix Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
          {/* Card 1: Active Assignment & Scope Switcher */}
          <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <span className="flex items-center space-x-1">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                <span>Active Assignment</span>
              </span>
              {allAssignments.length > 1 && (
                <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.2 rounded">
                  {allAssignments.length} Scopes Held
                </span>
              )}
            </div>

            {allAssignments.length > 1 ? (
              <div className="relative">
                <select
                  value={activeAssignment?.id || ''}
                  onChange={(e) => onSelectAssignment(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 shadow-2xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
                >
                  {allAssignments.map((asg) => (
                    <option key={asg.id} value={asg.id}>
                      {asg.title} ({asg.electionTypeName})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="font-bold text-slate-900 truncate" title={activeAssignment?.title}>
                {activeAssignment?.title || 'Primary Constituency Assignment'}
              </div>
            )}

            <div className="text-[11px] text-slate-600 truncate">
              <strong>Scope:</strong> {activeAssignment?.operationalScopeLabel}
            </div>
          </div>

          {/* Card 2: Candidate Status (Assigned vs Not Assigned) */}
          <div className={`p-3.5 rounded-xl border space-y-1.5 ${isInternalNoCandidate ? 'bg-rose-50/60 border-rose-200/80' : 'bg-blue-50/60 border-blue-200/80'}`}>
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
              <span className={`flex items-center space-x-1 ${isInternalNoCandidate ? 'text-rose-700' : 'text-blue-700'}`}>
                <UserCheck className="w-3.5 h-3.5" />
                <span>Candidate Linkage</span>
              </span>
              <span className={`text-[10px] font-black px-1.5 py-0.2 rounded ${isInternalNoCandidate ? 'bg-rose-200 text-rose-800' : 'bg-blue-200 text-blue-800'}`}>
                {isInternalNoCandidate ? 'No Candidate' : 'Assigned Candidate'}
              </span>
            </div>

            {isInternalNoCandidate ? (
              <div>
                <div className="font-black text-rose-900 text-sm">
                  Candidate: Not Assigned
                </div>
                <div className="text-[11px] text-rose-700 font-medium">
                  Independent Campaign / Ground Survey & Research
                </div>
              </div>
            ) : (
              <div>
                <div className="font-black text-blue-900 text-sm truncate" title={activeAssignment?.candidateName}>
                  {activeAssignment?.candidateName}
                </div>
                <div className="text-[11px] text-blue-700 font-medium truncate">
                  {activeAssignment?.candidateParty || 'Political Party Unspecified'}
                </div>
              </div>
            )}
          </div>

          {/* Card 3: Election Type & Operational Boundaries */}
          <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <span className="flex items-center space-x-1">
                {getElectionIcon(activeAssignment?.electionType)}
                <span>Election & Territory</span>
              </span>
              <span className="text-[10px] bg-slate-200 text-slate-800 font-bold px-1.5 py-0.2 rounded">
                {activeAssignment?.electionTypeName || 'Election Type'}
              </span>
            </div>

            <div className="font-bold text-slate-900 truncate">
              {activeAssignment?.operationalScopeDetails || 'Booths & Wards within Boundary'}
            </div>

            <div className="flex items-center space-x-3 text-[11px] text-slate-600">
              <span><strong>Booths:</strong> {activeAssignment?.boothsCount || 0}</span>
              <span>•</span>
              <span><strong>Wards:</strong> {activeAssignment?.wardsCount || 0}</span>
              <span>•</span>
              <span><strong>Team:</strong> {activeAssignment?.teamCount || 0} Members</span>
            </div>
          </div>
        </div>

        {/* Persona Quick Switcher for Testing/Demonstration of Prompt Scenarios */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center space-x-2 text-slate-500 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span className="font-bold text-slate-700">Explore Scenarios:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {allManagers.map((m) => {
              const isSelected = m.id === manager?.id;
              const hasCandidate = m.assignments[0]?.candidateId;
              return (
                <button
                  key={m.id}
                  onClick={() => onSwitchManagerPreset(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <span>{m.name}</span>
                  <span className={`text-[9px] px-1 py-0.2 rounded font-black ${
                    isSelected
                      ? 'bg-blue-700 text-white'
                      : hasCandidate
                      ? 'bg-blue-200 text-blue-800'
                      : 'bg-rose-200 text-rose-800'
                  }`}>
                    {hasCandidate ? m.assignments[0]?.electionTypeName?.split(' ')[0] : 'No Candidate'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
