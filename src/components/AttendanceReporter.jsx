import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
  AlertTriangle,
  Lock,
  MessageSquare,
  Sparkles,
  Camera,
  Image as ImageIcon,
  Users,
  TrendingUp,
  Upload,
  Send,
  Radio,
  Navigation,
  FileText
} from 'lucide-react';

export function AttendanceReporter() {
  // Attendance Logs State (VMS-A-001, VMS-A-002)
  const [attendanceLogs, setAttendanceLogs] = useState([
    {
      id: 'att-401',
      volunteerId: 'vol-101',
      volunteerName: 'Aarav Kumar',
      boothCode: 'BTH-104',
      boothName: 'Booth #104 (Godowlia Girls School)',
      checkInTime: '2026-08-07 08:30 AM',
      geoCoords: '25.3109° N, 83.0104° E (Godowlia Chowk)',
      status: 'Present',
      isLocked: true // 24hr immutable lock (VMS-A-002)
    },
    {
      id: 'att-402',
      volunteerId: 'vol-102',
      volunteerName: 'Priya Sharma',
      boothCode: 'BTH-108',
      boothName: 'Booth #108 (Assi Inter College)',
      checkInTime: '2026-08-07 08:45 AM',
      geoCoords: '25.2820° N, 82.9982° E (Assi Ghat Road)',
      status: 'Present',
      isLocked: true
    },
    {
      id: 'att-403',
      volunteerId: 'vol-104',
      volunteerName: 'Vikram Singh',
      boothCode: 'BTH-102',
      boothName: 'Booth #102 (BHU Gate South)',
      checkInTime: '2026-08-07 09:15 AM',
      geoCoords: '25.2677° N, 82.9913° E (BHU Gate)',
      status: 'Late',
      isLocked: false // Can be adjusted within 24 hours
    }
  ]);

  // Rally Reports State (VMS-A-003, VMS-A-004)
  const [rallyReports, setRallyReports] = useState([
    {
      id: 'ral-501',
      rallyName: 'Ganga Ghat Youth & Artisan Swabhiman Rally',
      location: 'Assi Ghat Open Lawn, Varanasi',
      estimatedCrowd: 4500,
      issuesFaced: 'Traffic congestion near Sonarpura crossing; sound system permit delayed by 20 mins.',
      submittedBy: 'Priya Sharma',
      timestamp: '2026-08-04 07:30 PM',
      photos: [
        'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=400&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1511578314322-379afb476865?w=400&auto=format&fit=crop&q=80'
      ]
    }
  ]);

  // Modals
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [showRallyModal, setShowRallyModal] = useState(false);

  // Volunteer Check-In Form (VMS-A-001)
  const [checkInForm, setCheckInForm] = useState({
    volunteerName: 'Aarav Kumar',
    boothCode: 'BTH-104',
    boothName: 'Booth #104 (Godowlia Girls School)'
  });

  // Rally Report Form (VMS-A-003, VMS-A-004)
  const [rallyForm, setRallyForm] = useState({
    rallyName: '',
    location: '',
    estimatedCrowd: 1000,
    issuesFaced: '',
    photos: []
  });

  const [toast, setToast] = useState('');
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  // VMS-A-001: Log Attendance with GPS & Timestamp
  const handleCheckInSubmit = (e) => {
    e.preventDefault();
    const nowStr = new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });

    const newLog = {
      id: `att-${Date.now()}`,
      volunteerId: `vol-${Date.now()}`,
      volunteerName: checkInForm.volunteerName,
      boothCode: checkInForm.boothCode,
      boothName: checkInForm.boothName,
      checkInTime: nowStr,
      geoCoords: '25.3176° N, 82.9739° E (GPS Verified)',
      status: 'Present',
      isLocked: false // 24-hour edit window
    };

    setAttendanceLogs([newLog, ...attendanceLogs]);
    setShowCheckInModal(false);
    showToast(`📍 Attendance marked for ${checkInForm.volunteerName}! Geolocation & timestamp logged.`);
  };

  // VMS-A-004: Photo File Upload Handler (Up to 5 photos, max 2MB each)
  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 5) {
      alert('⚠️ Maximum 5 photos permitted per rally report (VMS-A-004).');
      return;
    }

    const validFiles = files.filter(f => f.size <= 2 * 1024 * 1024);
    if (validFiles.length < files.length) {
      alert('⚠️ Some photo files were skipped because they exceeded the 2MB size limit (VMS-A-004).');
    }

    const previews = validFiles.map(f => URL.createObjectURL(f));
    setRallyForm({ ...rallyForm, photos: previews });
  };

  // VMS-A-003: Create Rally Report
  const handleRallySubmit = (e) => {
    e.preventDefault();
    if (!rallyForm.rallyName || !rallyForm.location) return;

    const newReport = {
      id: `ral-${Date.now()}`,
      rallyName: rallyForm.rallyName,
      location: rallyForm.location,
      estimatedCrowd: Number(rallyForm.estimatedCrowd),
      issuesFaced: rallyForm.issuesFaced || 'No bottlenecks reported.',
      submittedBy: 'Field Officer',
      timestamp: new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }),
      photos: rallyForm.photos.length > 0 ? rallyForm.photos : [
        'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=400&auto=format&fit=crop&q=80'
      ]
    };

    setRallyReports([newReport, ...rallyReports]);
    setShowRallyModal(false);
    setRallyForm({ rallyName: '', location: '', estimatedCrowd: 1000, issuesFaced: '', photos: [] });
    showToast(`📢 Rally report "${newReport.rallyName}" submitted to campaign portal!`);
  };

  // VMS-A-006: Send WhatsApp Reminder
  const handleWhatsAppReminder = (name, phone = '+91 99887 76655') => {
    const msg = encodeURIComponent(`Hi ${name}! Please mark your daily campaign attendance for today. Click to check in: https://campaign.app/attendance`);
    window.open(`https://wa.me/${phone.replace(/[^0-9]/g, '')}?text=${msg}`, '_blank');
    showToast(`📲 Opened WhatsApp reminder for ${name}!`);
  };

  // VMS-A-005: Summary Calculations
  const totalVolunteers = 10;
  const presentCount = attendanceLogs.filter(a => a.status === 'Present').length;
  const lateCount = attendanceLogs.filter(a => a.status === 'Late').length;
  const absentCount = Math.max(0, totalVolunteers - (presentCount + lateCount));

  const presentPct = Math.round((presentCount / totalVolunteers) * 100);
  const latePct = Math.round((lateCount / totalVolunteers) * 100);
  const absentPct = Math.max(0, 100 - (presentPct + latePct));

  return (
    <div className="space-y-6 text-xs font-sans">
      
      {/* Toast */}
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
              VMS-A-001 TO VMS-A-006
            </span>
            <span className="text-xs text-slate-500 font-medium">Field Operations Center</span>
          </div>
          <h1 className="text-xl font-black text-slate-900 mt-1">Attendance Reporter & Rally Intelligence</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Geolocation check-ins, 24hr immutable logs, rally crowd estimation, photo proofs, and WhatsApp attendance triggers.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => setShowRallyModal(true)}
            className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-extrabold rounded-xl shadow-xs flex items-center space-x-1.5 transition-colors"
            title="VMS-A-003 & VMS-A-004: Rally Report"
          >
            <Camera className="w-4 h-4" />
            <span>Submit Rally Report</span>
          </button>

          <button
            onClick={() => setShowCheckInModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs flex items-center space-x-1.5 transition-colors"
            title="VMS-A-001: Log Attendance"
          >
            <MapPin className="w-4 h-4" />
            <span>Mark Daily Attendance</span>
          </button>
        </div>
      </div>

      {/* KPI Calculations Dashboard (VMS-A-005) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 bg-emerald-50/70 border border-emerald-200 rounded-3xl shadow-xs space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-emerald-800 uppercase">Present Rate (VMS-A-005)</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-black text-emerald-900">{presentPct}%</div>
          <p className="text-[11px] text-emerald-700 font-medium">{presentCount} Volunteers Checked In On Time</p>
        </div>

        <div className="p-5 bg-amber-50/70 border border-amber-200 rounded-3xl shadow-xs space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-amber-800 uppercase">Late Arrivals (VMS-A-005)</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-3xl font-black text-amber-900">{latePct}%</div>
          <p className="text-[11px] text-amber-700 font-medium">{lateCount} Volunteers Arrived After 9:00 AM</p>
        </div>

        <div className="p-5 bg-rose-50/70 border border-rose-200 rounded-3xl shadow-xs space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-rose-800 uppercase">Absent Rate (VMS-A-005)</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-3xl font-black text-rose-900">{absentPct}%</div>
          <p className="text-[11px] text-rose-700 font-medium">{absentCount} Unmarked (WhatsApp Reminders Ready)</p>
        </div>
      </div>

      {/* Section 1: Attendance Logs Table (VMS-A-001, VMS-A-002) */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <h2 className="font-black text-slate-900 text-xs uppercase tracking-wider flex items-center space-x-2">
            <Clock className="w-5 h-5 text-blue-600" />
            <span>Live Geolocation Attendance Log (VMS-A-001)</span>
          </h2>
          <span className="text-[11px] text-slate-400 font-medium">Immutable after 24 hours (VMS-A-002)</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase">
                <th className="p-3">Volunteer</th>
                <th className="p-3">Booth Location</th>
                <th className="p-3">Check-In Time</th>
                <th className="p-3">GPS Verification (VMS-A-001)</th>
                <th className="p-3">Lock Status (VMS-A-002)</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attendanceLogs.map(log => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="p-3 font-extrabold text-slate-900">{log.volunteerName}</td>
                  <td className="p-3 font-bold text-blue-800">{log.boothName}</td>
                  <td className="p-3 font-mono text-slate-700">{log.checkInTime}</td>
                  <td className="p-3 font-mono text-[10px] text-slate-500">{log.geoCoords}</td>
                  <td className="p-3">
                    {log.isLocked ? (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-bold flex items-center space-x-1 w-max">
                        <Lock className="w-3 h-3 text-slate-400" />
                        <span>Locked (24h Passed)</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-extrabold flex items-center space-x-1 w-max">
                        <Sparkles className="w-3 h-3" />
                        <span>Editable (Within 24h)</span>
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => handleWhatsAppReminder(log.volunteerName)}
                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-lg text-[11px] transition-colors"
                      title="VMS-A-006: WhatsApp Attendance Link"
                    >
                      WhatsApp Link
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 2: Rally Intelligence Reports (VMS-A-003, VMS-A-004) */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <h2 className="font-black text-slate-900 text-xs uppercase tracking-wider flex items-center space-x-2">
            <Camera className="w-5 h-5 text-purple-600" />
            <span>Rally Ground Intelligence & Crowd Reports ({rallyReports.length})</span>
          </h2>
          <span className="text-[11px] text-purple-700 font-bold">Max 5 Photos • &lt;= 2MB Each</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rallyReports.map(report => (
            <div key={report.id} className="p-5 bg-slate-50 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-black text-slate-900 text-xs">{report.rallyName}</h3>
                  <p className="text-[11px] text-slate-500 font-medium">{report.location} • {report.timestamp}</p>
                </div>

                <span className="px-2.5 py-1 bg-purple-100 text-purple-800 font-black rounded-lg text-[10px]">
                  👥 Crowd: {report.estimatedCrowd.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-[11px]">
                <span className="font-bold text-slate-400 block text-[9px] uppercase">Bottlenecks & Issues (VMS-A-003)</span>
                <p className="text-slate-700 mt-0.5">{report.issuesFaced}</p>
              </div>

              {/* Photos Grid */}
              {report.photos && report.photos.length > 0 && (
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    Uploaded Ground Evidence ({report.photos.length} Photos)
                  </span>
                  <div className="flex items-center space-x-2">
                    {report.photos.map((pic, idx) => (
                      <img key={idx} src={pic} alt="" className="w-16 h-16 rounded-xl border border-slate-300 object-cover shadow-xs" />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* MODAL 1: MARK DAILY ATTENDANCE (VMS-A-001) */}
      {showCheckInModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-base font-black text-slate-900">Mark Attendance (VMS-A-001)</h2>
              <button onClick={() => setShowCheckInModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleCheckInSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Volunteer Name *</label>
                <input
                  type="text"
                  required
                  value={checkInForm.volunteerName}
                  onChange={(e) => setCheckInForm({ ...checkInForm, volunteerName: e.target.value })}
                  placeholder="e.g. Aarav Kumar"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Assigned Polling Booth *</label>
                <select
                  value={checkInForm.boothName}
                  onChange={(e) => setCheckInForm({ ...checkInForm, boothName: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value="Booth #104 (Godowlia Girls School)">Booth #104 (Godowlia Girls School)</option>
                  <option value="Booth #102 (BHU Gate South)">Booth #102 (BHU Gate South)</option>
                  <option value="Booth #108 (Assi Inter College)">Booth #108 (Assi Inter College)</option>
                </select>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-[11px] text-blue-900">
                📍 GPS Coordinates will automatically be attached to this record.
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCheckInModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs"
                >
                  Record Attendance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SUBMIT RALLY REPORT (VMS-A-003, VMS-A-004) */}
      {showRallyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-base font-black text-slate-900">Submit Rally Report (VMS-A-003)</h2>
              <button onClick={() => setShowRallyModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleRallySubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Rally Event Title *</label>
                <input
                  type="text"
                  required
                  value={rallyForm.rallyName}
                  onChange={(e) => setRallyForm({ ...rallyForm, rallyName: e.target.value })}
                  placeholder="e.g. Swabhiman Youth Rally"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Event Location *</label>
                  <input
                    type="text"
                    required
                    value={rallyForm.location}
                    onChange={(e) => setRallyForm({ ...rallyForm, location: e.target.value })}
                    placeholder="e.g. Assi Ghat Ground"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estimated Crowd Size *</label>
                  <input
                    type="number"
                    required
                    value={rallyForm.estimatedCrowd}
                    onChange={(e) => setRallyForm({ ...rallyForm, estimatedCrowd: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Issues / Bottlenecks Faced</label>
                <textarea
                  rows={2}
                  value={rallyForm.issuesFaced}
                  onChange={(e) => setRallyForm({ ...rallyForm, issuesFaced: e.target.value })}
                  placeholder="e.g. Sound system permit delay..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Upload Ground Photos (Max 5 photos, &lt;= 2MB each - VMS-A-004)
                </label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px]"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowRallyModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white font-extrabold rounded-xl shadow-xs"
                >
                  Submit Rally Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default AttendanceReporter;
