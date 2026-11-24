// src/components/volunteers/VolunteerFieldActivityTab.jsx

import React, { useState } from 'react';
import {
  Navigation,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Link2,
  Loader2,
  Clock
} from 'lucide-react';

const FIELD_ACTIVITY_TYPES = [
  { id: 'door-to-door', label: 'Door-to-Door Visit', icon: '🚪' },
  { id: 'voter-contact', label: 'Voter Contact', icon: '🗣️' },
  { id: 'booth-mobilization', label: 'Booth Mobilization', icon: '📍' },
  { id: 'public-meeting', label: 'Public Meeting', icon: '🤝' },
  { id: 'grievance-collection', label: 'Grievance Collection', icon: '⚠️' },
  { id: 'leaflet-distribution', label: 'Leaflet / Material Distribution', icon: '📄' },
  { id: 'booth-coordination', label: 'Booth Coordination', icon: '🏛️' }
];

export const VolunteerFieldActivityTab = ({
  activities = [],
  tasks = [],
  onRecordActivity,
  currentLocation = 'Assigned Ward / Booth Territory'
}) => {
  const safeActivities = Array.isArray(activities) ? activities : [];
  const safeTasks = Array.isArray(tasks) ? tasks : [];

  const [selectedType, setSelectedType] = useState('Door-to-Door Visit');
  const [notes, setNotes] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [locationName, setLocationName] = useState(currentLocation);
  const [coords, setCoords] = useState({ latitude: null, longitude: null });
  const [relatedTaskKey, setRelatedTaskKey] = useState('');
  const [gpsStatusMsg, setGpsStatusMsg] = useState(null);
  const [isCapturingGps, setIsCapturingGps] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const handleCaptureGps = () => {
    setIsCapturingGps(true);
    setGpsStatusMsg(null);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = +pos.coords.latitude.toFixed(6);
          const lng = +pos.coords.longitude.toFixed(6);
          setCoords({ latitude: lat, longitude: lng });
          setGpsStatusMsg(`Live GPS locked (${lat}° N, ${lng}° E)`);
          setIsCapturingGps(false);
        },
        (err) => {
          setGpsStatusMsg(err?.message || 'Device GPS unavailable. Please enter your location name manually.');
          setIsCapturingGps(false);
        },
        { timeout: 5000, enableHighAccuracy: true }
      );
    } else {
      setGpsStatusMsg('Geolocation is not supported in this browser. Enter location name manually.');
      setIsCapturingGps(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!notes.trim()) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(false);

    try {
      let relatedTaskId = null;
      let relatedTaskSource = null;
      if (relatedTaskKey) {
        const sepIdx = relatedTaskKey.indexOf('::');
        if (sepIdx > -1) {
          relatedTaskSource = relatedTaskKey.slice(0, sepIdx);
          relatedTaskId = relatedTaskKey.slice(sepIdx + 2);
        }
      }

      await onRecordActivity({
        type: selectedType,
        notes: notes.trim(),
        evidenceUrl: evidenceUrl.trim() || null,
        photo: evidenceUrl.trim() || null,
        locationName: locationName.trim() || currentLocation,
        location: locationName.trim() || currentLocation,
        latitude: coords.latitude,
        longitude: coords.longitude,
        relatedTaskId,
        relatedTaskSource,
        activityTimestamp: new Date().toISOString()
      });

      setSuccessMessage(true);
      setNotes('');
      setEvidenceUrl('');
      setRelatedTaskKey('');
      setTimeout(() => setSuccessMessage(false), 3500);
    } catch (err) {
      setErrorMessage(err?.message || 'Failed to log field activity.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Panel: Record Activity */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Navigation className="w-5 h-5 text-blue-600" />
            <span>Record Ground Field Activity</span>
          </h2>
          <p className="text-xs text-slate-500">
            Log canvassing visits, voter contacts, booth mobilization, and community meetings in real time
          </p>
        </div>

        {successMessage && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Activity logged successfully and synchronized with campaign operations!</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-bold flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Step 1: Select Activity Type */}
          <div>
            <label className="block font-bold text-slate-700 mb-2">
              1. Select Activity Type *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FIELD_ACTIVITY_TYPES.map((act) => {
                const isSelected = selectedType === act.label;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => setSelectedType(act.label)}
                    className={`p-3 rounded-xl border text-left font-bold transition-all text-xs flex flex-col justify-between space-y-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-700 shadow-xs ring-2 ring-blue-400/40'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    <span className="text-sm">{act.icon}</span>
                    <span className="leading-tight">{act.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Optional Linked Task */}
          {safeTasks.length > 0 && (
            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-blue-600" />
                <span>2. Link to Assigned Task (Optional)</span>
              </label>
              <select
                value={relatedTaskKey}
                onChange={(e) => setRelatedTaskKey(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold outline-hidden"
              >
                <option value="">Standalone Field Activity (Not linked to a specific task)</option>
                {safeTasks.map((t) => {
                  const src = t.source || 'tasks';
                  return (
                    <option key={`${src}::${t.id}`} value={`${src}::${t.id}`}>
                      {t.title} ({t.status || 'Assigned'})
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {/* Step 3: Add Notes */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {safeTasks.length > 0 ? '3.' : '2.'} Add Activity Notes & Summary *
            </label>
            <textarea
              required
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Summarize households visited, voter feedback, or materials distributed..."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden font-medium"
            />
          </div>

          {/* Step 4: Location & Evidence URL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Location Name & GPS Coordinates *
              </label>
              <div className="flex items-center space-x-2">
                <div className="relative grow">
                  <input
                    type="text"
                    required
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    className="w-full p-2.5 pl-8 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-hidden"
                  />
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                </div>
                <button
                  type="button"
                  onClick={handleCaptureGps}
                  disabled={isCapturingGps}
                  className="px-3 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-xl border border-blue-200 shrink-0 flex items-center space-x-1 cursor-pointer disabled:opacity-60"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{isCapturingGps ? 'Locating...' : 'Capture GPS'}</span>
                </button>
              </div>
              {gpsStatusMsg && (
                <p className="text-[11px] text-slate-500 mt-1">{gpsStatusMsg}</p>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Evidence Photo / Document URL (Optional)
              </label>
              <input
                type="url"
                placeholder="https://..."
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-hidden"
              />
            </div>
          </div>

          {/* Submit Action */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs transition-all flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{isSubmitting ? 'Logging Activity...' : 'Submit Activity'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Activity Feed / History */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-2.5">
          Recent Field Activity Logs ({safeActivities.length})
        </h3>

        <div className="space-y-3">
          {safeActivities.length === 0 ? (
            <div className="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
              No recent field activity logs recorded yet. Use the form above to record door-to-door visits and ground canvassing.
            </div>
          ) : (
            safeActivities.map((act) => {
              const ts = act.activityTimestamp || act.timestamp;
              const loc = act.locationName || act.location || currentLocation;
              const imgUrl = act.evidenceUrl || act.photo;
              return (
                <div
                  key={act.id}
                  className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 font-extrabold rounded-md text-[10px]">
                        {act.type}
                      </span>
                      {ts && (
                        <span className="text-slate-500 font-medium inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                        </span>
                      )}
                      {act.relatedTaskId && (
                        <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-200">
                          Linked Task #{act.relatedTaskId}
                        </span>
                      )}
                      {act.gps && (
                        <span className="text-emerald-600 font-bold flex items-center space-x-0.5">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{act.gps}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-slate-800 font-medium">{act.notes}</p>
                    <p className="text-[11px] text-slate-500 flex items-center space-x-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>{loc}</span>
                    </p>
                  </div>

                  {imgUrl && (
                    <img
                      src={imgUrl}
                      alt="Activity proof"
                      className="w-14 h-14 rounded-xl object-cover ring-1 ring-slate-200 shrink-0"
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
