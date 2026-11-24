// src/components/volunteers/VolunteerProfileTab.jsx

import React, { useState, useRef } from 'react';
import {
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  ShieldCheck,
  Edit2,
  CheckCircle2,
  Award,
  Sparkles,
  Camera,
  Upload,
  Cloud,
  Loader2,
  ExternalLink,
  Check
} from 'lucide-react';
import { uploadToCloudinary } from '../../services/cloudinaryService.js';
import { useAuth } from '../../context/AuthContext.jsx';

export const VolunteerProfileTab = ({
  profile,
  onUpdateProfile
}) => {
  const { currentUser, updateUserProfile } = useAuth();
  const fileInputRef = useRef(null);

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: profile?.name || currentUser?.name || 'Volunteer',
    phone: profile?.phone || currentUser?.phone || 'Not assigned',
    email: profile?.email || currentUser?.email || 'Not assigned',
    designation: profile?.designation || currentUser?.designation || 'Field Volunteer',
    photo: profile?.photo || currentUser?.profilePhotoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(profile?.name || 'Volunteer')}`,
    emergencyContact: profile?.emergencyContact || 'Not assigned'
  });

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handlePhotoFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }

    setIsUploadingPhoto(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const result = await uploadToCloudinary(file, { folder: 'election_os/volunteers' });
      const photoUrl = result.url || result.secure_url;

      if (photoUrl) {
        setFormData(prev => ({ ...prev, photo: photoUrl }));
        onUpdateProfile({ ...formData, photo: photoUrl });
        if (updateUserProfile) {
          updateUserProfile({ profilePhotoUrl: photoUrl, photo: photoUrl });
        }
        setUploadSuccess('Profile picture uploaded to Cloudinary CDN successfully!');
        setTimeout(() => setUploadSuccess(null), 4000);
      } else {
        throw new Error('Failed to retrieve image URL from Cloudinary.');
      }
    } catch (err) {
      console.error('Volunteer Cloudinary photo upload error:', err);
      // Fallback local data URL if network issue
      const reader = new FileReader();
      reader.onload = () => {
        const localUrl = reader.result;
        setFormData(prev => ({ ...prev, photo: localUrl }));
        onUpdateProfile({ ...formData, photo: localUrl });
        if (updateUserProfile) {
          updateUserProfile({ profilePhotoUrl: localUrl, photo: localUrl });
        }
        setUploadSuccess('Profile picture saved locally.');
        setTimeout(() => setUploadSuccess(null), 4000);
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onUpdateProfile(formData);
    if (updateUserProfile) {
      updateUserProfile({
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        designation: formData.designation,
        profilePhotoUrl: formData.photo
      });
    }
    setIsEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const activePhoto = formData.photo || profile?.photo || currentUser?.profilePhotoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(formData.name || 'Volunteer')}`;

  return (
    <div className="space-y-6">
      
      {/* Hidden file input for Cloudinary Photo Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/jpg"
        className="hidden"
        onChange={handlePhotoFileSelect}
      />

      {/* Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <User className="w-5 h-5 text-blue-600" />
            <span>Volunteer Profile & Campaign Assignment</span>
          </h2>
          <p className="text-xs text-slate-500">
            Verified ground campaigner credentials, booth allocation, and personal details
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingPhoto}
            className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-xl flex items-center space-x-1.5 transition-colors border border-blue-200 cursor-pointer disabled:opacity-50"
            title="Upload photo via Cloudinary CDN"
          >
            {isUploadingPhoto ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Camera className="w-3.5 h-3.5 text-blue-600" />
            )}
            <span>{isUploadingPhoto ? 'Uploading to Cloudinary...' : 'Upload Photo (Cloudinary)'}</span>
          </button>

          <button
            onClick={() => setIsEditing(!isEditing)}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center space-x-1.5 transition-colors self-start sm:self-auto border border-slate-200 cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>{isEditing ? 'Cancel Edit' : 'Edit Profile'}</span>
          </button>
        </div>
      </div>

      {uploadSuccess && (
        <div className="p-3.5 bg-blue-50 border border-blue-200 text-blue-800 rounded-xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <Cloud className="w-4 h-4 text-blue-600" />
          <span>{uploadSuccess}</span>
        </div>
      )}

      {uploadError && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <span>⚠️ {uploadError}</span>
        </div>
      )}

      {saveSuccess && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Profile updated successfully!</span>
        </div>
      )}

      {/* Main Profile Info Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Identity & Photo Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-center text-center space-y-4">
          <div className="relative group">
            <img
              src={activePhoto}
              alt={profile?.name || formData.name}
              className="w-28 h-28 rounded-3xl object-cover ring-4 ring-blue-500/20 shadow-md border-2 border-slate-100"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPhoto}
              className="absolute inset-0 bg-black/40 backdrop-blur-2xs rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[11px] font-extrabold cursor-pointer space-y-1 p-2"
              title="Upload new photo via Cloudinary"
            >
              {isUploadingPhoto ? (
                <Loader2 className="w-6 h-6 animate-spin text-white" />
              ) : (
                <>
                  <Camera className="w-5 h-5" />
                  <span>Cloudinary</span>
                </>
              )}
            </button>
            <span className="absolute bottom-0 right-0 w-6 h-6 bg-emerald-500 border-2 border-white rounded-full flex items-center justify-center text-[10px] text-white font-bold" title="Active">
              ✓
            </span>
          </div>

          <div>
            <h3 className="text-lg font-black text-slate-900">{formData.name}</h3>
            <p className="text-xs font-bold text-blue-600">{formData.designation}</p>
            <p className="text-xs text-slate-500 mt-0.5">{profile?.role || 'Field Volunteer'}</p>
          </div>

          {/* Cloudinary Badge */}
          <div className="w-full flex items-center justify-center space-x-1.5 py-1.5 px-3 bg-blue-50/70 border border-blue-100 rounded-xl text-[11px] font-bold text-blue-800">
            <Cloud className="w-3.5 h-3.5 text-blue-600" />
            <span>Cloudinary Photo Sync Active</span>
          </div>

          <div className="w-full pt-3 border-t border-slate-100 space-y-2 text-xs text-left">
            <div className="flex items-center space-x-2 text-slate-600">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-semibold text-slate-800">{formData.phone}</span>
            </div>
            <div className="flex items-center space-x-2 text-slate-600">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-semibold text-slate-800">{formData.email}</span>
            </div>
            <div className="flex items-center space-x-2 text-slate-600">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Joined: {profile?.joinedDate || 'Recent'}</span>
            </div>
          </div>
        </div>

        {/* Edit Form OR View Details */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-2.5">
            {isEditing ? 'Edit Profile Information' : 'Official Campaign Assignment Credentials'}
          </h3>

          {isEditing ? (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Designation Title</label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Profile Photo (Direct URL or Cloudinary CDN)</label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={formData.photo}
                    onChange={(e) => setFormData({ ...formData, photo: e.target.value })}
                    className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-hidden text-xs"
                    placeholder="https://res.cloudinary.com/..."
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center space-x-1 cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload File</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-slate-500 font-medium">🏛️ Assigned Constituency</span>
                <strong className="block text-sm font-black text-slate-900">{profile?.constituency || 'Not assigned'}</strong>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-slate-500 font-medium">📍 Assigned Ward</span>
                <strong className="block text-sm font-black text-slate-900">{profile?.ward || 'Not assigned'}</strong>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-slate-500 font-medium">🏠 Assigned Polling Booth</span>
                <strong className="block text-sm font-black text-blue-700">{profile?.booth || 'Not assigned'}</strong>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-slate-500 font-medium">👤 Campaign Nominee</span>
                <strong className="block text-sm font-black text-emerald-700">
                  {profile?.candidate?.name ? `${profile.candidate.name}${profile.candidate.party ? ` (${profile.candidate.party})` : ''}` : 'Not assigned'}
                </strong>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-slate-500 font-medium">📞 Reporting Manager</span>
                <strong className="block text-sm font-black text-slate-900">
                  {profile?.reportingManager?.name ? `${profile.reportingManager.name}${profile.reportingManager.role ? ` (${profile.reportingManager.role})` : ''}` : 'Not assigned'}
                </strong>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-slate-500 font-medium">🛡️ Verification Status</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                  ✓ Ground Agent Verified
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
