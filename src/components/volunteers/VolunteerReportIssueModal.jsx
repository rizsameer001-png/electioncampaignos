// src/components/volunteers/VolunteerReportIssueModal.jsx

import React, { useState } from 'react';
import {
  AlertTriangle,
  X,
  Upload,
  MapPin,
  Camera,
  CheckCircle2,
  Sparkles,
  FileText
} from 'lucide-react';
import { ISSUE_CATEGORIES } from '../../data/volunteerDashboardData.js';

export const VolunteerReportIssueModal = ({
  isOpen,
  onClose,
  onSubmitIssue,
  currentLocation = 'Assigned Ward / Booth Territory'
}) => {
  const [category, setCategory] = useState('Road');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(currentLocation);
  const [priority, setPriority] = useState('High');
  const [photoUrl, setPhotoUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      onSubmitIssue({
        title,
        category,
        description,
        location,
        priority,
        photo: photoUrl || 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?w=400&auto=format&fit=crop&q=80'
      });
      setIsSubmitting(false);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
        // Reset form
        setTitle('');
        setDescription('');
        setPhotoUrl('');
      }, 1200);
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5 relative">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-rose-100 text-rose-700 rounded-2xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Report Ground Issue / Grievance</h3>
              <p className="text-xs text-slate-500">Log civic, booth, or voter issue directly for campaign escalation</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccess ? (
          <div className="py-10 text-center space-y-3 animate-in zoom-in-95">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-base font-black text-slate-900">Issue Logged Successfully!</h4>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Status set to <strong>Submitted → Under Review</strong>. Escalate updates in My Reports.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Category Selector Chips */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Issue Category *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto p-1 bg-slate-50 rounded-xl border border-slate-200">
                {ISSUE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`py-1.5 px-2.5 rounded-lg font-bold text-left transition-all text-xs flex items-center justify-between ${
                      category === cat
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-100'
                    }`}
                  >
                    <span>{cat}</span>
                    {category === cat && <CheckCircle2 className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Issue Title */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Issue Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Water pipe leakage near Street 6 corner"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:ring-2 focus:ring-rose-500 outline-hidden"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Detailed Description *
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the problem, affected households, urgency, and citizen feedback..."
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-rose-500 outline-hidden"
              />
            </div>

            {/* Location & Priority */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Location / Street *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full p-2.5 pl-8 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-rose-500 outline-hidden"
                  />
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Priority Level *
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-rose-500 outline-hidden"
                >
                  <option value="Normal">🟢 Normal</option>
                  <option value="Medium">🟡 Medium</option>
                  <option value="High">🔴 High Priority</option>
                  <option value="Urgent">🔥 Urgent (Immediate Action)</option>
                </select>
              </div>
            </div>

            {/* Photo Proof / URL */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Attach Photo Proof (Optional / Auto-sample)
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="Paste image URL or click capture"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-hidden text-xs"
                />
                <button
                  type="button"
                  onClick={() => setPhotoUrl('https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?w=400&auto=format&fit=crop&q=80')}
                  className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl border border-slate-200 flex items-center space-x-1 shrink-0"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Sample</span>
                </button>
              </div>
            </div>

            {/* Submit Action */}
            <div className="flex items-center justify-end space-x-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white font-extrabold rounded-xl shadow-md transition-all flex items-center space-x-1.5 disabled:opacity-50"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>{isSubmitting ? 'Submitting...' : 'Submit Issue'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
