import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  MapPin,
  CheckCircle,
  AlertTriangle,
  Users,
  Download,
  Plus,
  Search,
  Filter,
  Sparkles,
  ShieldAlert,
  Clock,
  Radio,
  Navigation,
  FileSpreadsheet,
  CheckSquare
} from 'lucide-react';

export function BoothMapping() {
  const [booths, setBooths] = useState([
    {
      boothCode: 'BTH-101',
      boothName: 'Booth #101 (Godowlia Primary School)',
      ward: 'Ward #12 - Godowlia',
      voterCount: 1420,
      isCritical: true,
      criticalReason: 'Swing Booth / 8% Margin in 2022 (VMS-B-006)',
      assignedVolunteersCount: 4,
      assignedVolunteers: ['Aarav Kumar', 'Ramesh Chandra', 'Suresh Gupta', 'Kavita Mishra'],
      lastCheckIn: '2026-08-07 09:15 AM',
      coverageStatus: 'Green' // Green >= 3, Yellow 1-2, Red 0
    },
    {
      boothCode: 'BTH-102',
      boothName: 'Booth #102 (BHU Gate South)',
      ward: 'Ward #8 - Lanka Chowk',
      voterCount: 1850,
      isCritical: true,
      criticalReason: 'High Youth & Student Voter Density (VMS-B-006)',
      assignedVolunteersCount: 2,
      assignedVolunteers: ['Vikram Singh', 'Ananya Gupta'],
      lastCheckIn: '2026-08-07 08:30 AM',
      coverageStatus: 'Yellow'
    },
    {
      boothCode: 'BTH-104',
      boothName: 'Booth #104 (Godowlia Girls School)',
      ward: 'Ward #12 - Godowlia',
      voterCount: 1100,
      isCritical: false,
      criticalReason: '',
      assignedVolunteersCount: 3,
      assignedVolunteers: ['Aarav Kumar', 'Meena Sen', 'Rohan Das'],
      lastCheckIn: '2026-08-07 10:05 AM',
      coverageStatus: 'Green'
    },
    {
      boothCode: 'BTH-108',
      boothName: 'Booth #108 (Assi Inter College)',
      ward: 'Ward #5 - Assi Ghat',
      voterCount: 1650,
      isCritical: false,
      criticalReason: '',
      assignedVolunteersCount: 3,
      assignedVolunteers: ['Priya Sharma', 'Neha Srivastava', 'Alok Verma'],
      lastCheckIn: '2026-08-07 09:40 AM',
      coverageStatus: 'Green'
    },
    {
      boothCode: 'BTH-110',
      boothName: 'Booth #110 (Ghat Sanskrit School)',
      ward: 'Ward #18 - Dashashwamedh',
      voterCount: 1280,
      isCritical: false,
      criticalReason: '',
      assignedVolunteersCount: 2,
      assignedVolunteers: ['Sunita Devi', 'Manish Yadav'],
      lastCheckIn: '2026-08-06 05:20 PM',
      coverageStatus: 'Yellow'
    },
    {
      boothCode: 'BTH-112',
      boothName: 'Booth #112 (Madanpura Primary Center)',
      ward: 'Ward #14 - Madanpura',
      voterCount: 1980,
      isCritical: true,
      criticalReason: 'Artisan Community & High Minority Turnout (VMS-B-006)',
      assignedVolunteersCount: 1,
      assignedVolunteers: ['Mohd. Salim Ansari'],
      lastCheckIn: '2026-08-07 07:50 AM',
      coverageStatus: 'Yellow'
    },
    {
      boothCode: 'BTH-115',
      boothName: 'Booth #115 (Cantt Station Ground)',
      ward: 'Ward #10 - Cantt Station',
      voterCount: 1540,
      isCritical: false,
      criticalReason: '',
      assignedVolunteersCount: 0,
      assignedVolunteers: [],
      lastCheckIn: 'Never',
      coverageStatus: 'Red' // 0 Volunteers
    }
  ]);

  const [searchQuery, setSearchQuery] = useState('');
  const [coverageFilter, setCoverageFilter] = useState('All');

  // Assign Modal
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [volunteerName, setVolunteerName] = useState('');

  const [toast, setToast] = useState('');
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  // VMS-B-004: Mobile Check-In Simulation
  const handleCheckIn = (boothCode) => {
    const nowStr = new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });

    setBooths(prev =>
      prev.map(b => {
        if (b.boothCode === boothCode) {
          const newCount = b.assignedVolunteersCount + 1;
          const newVolunteers = Array.from(new Set([...b.assignedVolunteers, 'Live Checked-In Volunteer']));
          return {
            ...b,
            assignedVolunteersCount: newCount,
            assignedVolunteers: newVolunteers,
            lastCheckIn: nowStr,
            coverageStatus: newCount >= 3 ? 'Green' : (newCount >= 1 ? 'Yellow' : 'Red')
          };
        }
        return b;
      })
    );

    showToast(`📍 Mobile check-in recorded for ${boothCode}! Timestamp & GPS tagged (VMS-B-004).`);
  };

  // VMS-B-002: Assign volunteer to booth
  const handleAssignVolunteer = (e) => {
    e.preventDefault();
    if (!selectedBooth || !volunteerName) return;

    setBooths(prev =>
      prev.map(b => {
        if (b.boothCode === selectedBooth.boothCode) {
          const updatedList = Array.from(new Set([...b.assignedVolunteers, volunteerName]));
          const newCount = updatedList.length;
          return {
            ...b,
            assignedVolunteers: updatedList,
            assignedVolunteersCount: newCount,
            coverageStatus: newCount >= 3 ? 'Green' : (newCount >= 1 ? 'Yellow' : 'Red')
          };
        }
        return b;
      })
    );

    setShowAssignModal(false);
    setVolunteerName('');
    showToast(`🤝 Assigned ${volunteerName} to ${selectedBooth.boothCode}!`);
  };

  // VMS-B-005: Export to Excel
  const handleExportExcel = () => {
    const data = booths.map(b => ({
      'Booth Code': b.boothCode,
      'Booth Name': b.boothName,
      'Ward / Constituency': b.ward,
      'Total Registered Voters': b.voterCount,
      'Critical Swing Flag': b.isCritical ? 'CRITICAL' : 'Standard',
      'Critical Reason': b.criticalReason || 'N/A',
      'Volunteers Count': b.assignedVolunteersCount,
      'Volunteer Names': b.assignedVolunteers.join(', '),
      'Last Check-In Timestamp': b.lastCheckIn,
      'Coverage Status (VMS-B-003)': b.coverageStatus
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Booth_Coverage');
    XLSX.writeFile(wb, `Booth_Coverage_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`📊 Exported Booth Coverage report as Excel spreadsheet!`);
  };

  const filteredBooths = booths.filter(b => {
    const matchesCoverage = coverageFilter === 'All' || b.coverageStatus === coverageFilter;
    const matchesSearch =
      b.boothName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.boothCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.ward.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCoverage && matchesSearch;
  });

  const greenBooths = booths.filter(b => b.coverageStatus === 'Green').length;
  const yellowBooths = booths.filter(b => b.coverageStatus === 'Yellow').length;
  const redBooths = booths.filter(b => b.coverageStatus === 'Red').length;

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
              VMS-B-001 TO VMS-B-006
            </span>
            <span className="text-xs text-slate-500 font-medium">Constituency Booth Engine</span>
          </div>
          <h1 className="text-xl font-black text-slate-900 mt-1">Polling Booth Coverage & Volunteer Mapping</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Visualize booth coverage flags (Green/Yellow/Red), assign ground volunteers, simulate mobile check-ins, and highlight critical swing booths.
          </p>
        </div>

        <button
          onClick={handleExportExcel}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl shadow-xs flex items-center space-x-2 shrink-0 transition-colors"
          title="VMS-B-005: Export Excel"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Export Coverage (Excel XLSX)</span>
        </button>
      </div>

      {/* Coverage Status Summary Cards (VMS-B-003) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Polling Booths</span>
          <div className="text-2xl font-black text-slate-900">{booths.length}</div>
          <span className="text-[10px] text-slate-500 font-medium">Mapped Constituency Booths</span>
        </div>

        <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl shadow-xs space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-emerald-800 uppercase">Optimal Coverage (Green)</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          </div>
          <div className="text-2xl font-black text-emerald-900">{greenBooths}</div>
          <span className="text-[10px] text-emerald-700 font-medium">3+ Assigned Volunteers (VMS-B-003)</span>
        </div>

        <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-2xl shadow-xs space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-amber-800 uppercase">Partial Coverage (Yellow)</span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
          </div>
          <div className="text-2xl font-black text-amber-900">{yellowBooths}</div>
          <span className="text-[10px] text-amber-700 font-medium">1–2 Assigned Volunteers (VMS-B-003)</span>
        </div>

        <div className="p-4 bg-rose-50/60 border border-rose-200 rounded-2xl shadow-xs space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-rose-800 uppercase">Zero Coverage (Red)</span>
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping"></span>
          </div>
          <div className="text-2xl font-black text-rose-900">{redBooths}</div>
          <span className="text-[10px] text-rose-700 font-bold">0 Volunteers Assigned (High Vulnerability)</span>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-center gap-3">
        <div className="flex items-center space-x-2 w-full md:w-auto">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search booth name, code, ward..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium outline-hidden"
            />
          </div>

          <select
            value={coverageFilter}
            onChange={(e) => setCoverageFilter(e.target.value)}
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700"
          >
            <option value="All">All Coverage Levels</option>
            <option value="Green">Green (3+ Vol)</option>
            <option value="Yellow">Yellow (1-2 Vol)</option>
            <option value="Red">Red (0 Vol)</option>
          </select>
        </div>

        <span className="text-[11px] text-slate-500 font-medium">Showing {filteredBooths.length} booths</span>
      </div>

      {/* Booth Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredBooths.map(booth => (
          <div
            key={booth.boothCode}
            className={`p-5 bg-white rounded-3xl border shadow-xs transition-all space-y-3 relative overflow-hidden ${
              booth.coverageStatus === 'Red'
                ? 'border-rose-300 ring-2 ring-rose-100'
                : booth.isCritical
                ? 'border-purple-300 bg-purple-50/20'
                : 'border-slate-200'
            }`}
          >
            {/* Top Bar */}
            <div className="flex justify-between items-start gap-2">
              <div>
                <span className="font-mono text-[10px] font-extrabold text-slate-400 uppercase">{booth.boothCode}</span>
                <h3 className="font-black text-slate-900 text-xs mt-0.5">{booth.boothName}</h3>
                <p className="text-[11px] text-slate-500">{booth.ward}</p>
              </div>

              <div className="flex flex-col items-end gap-1">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase flex items-center space-x-1 ${
                  booth.coverageStatus === 'Green'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : booth.coverageStatus === 'Yellow'
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-rose-100 text-rose-800 border border-rose-300'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    booth.coverageStatus === 'Green' ? 'bg-emerald-500' : booth.coverageStatus === 'Yellow' ? 'bg-amber-500' : 'bg-rose-500'
                  }`}></span>
                  <span>{booth.coverageStatus} ({booth.assignedVolunteersCount})</span>
                </span>

                {booth.isCritical && (
                  <span className="px-2 py-0.5 bg-purple-600 text-white text-[9px] font-extrabold rounded-md flex items-center space-x-1">
                    <ShieldAlert className="w-3 h-3" />
                    <span>CRITICAL SWING (VMS-B-006)</span>
                  </span>
                )}
              </div>
            </div>

            {/* Critical Reason Flag (VMS-B-006) */}
            {booth.isCritical && (
              <div className="p-2.5 bg-purple-50 border border-purple-100 rounded-xl text-[10px] text-purple-900 font-medium">
                ⚡ <strong>Critical Factor:</strong> {booth.criticalReason}
              </div>
            )}

            {/* Assigned Volunteers List (VMS-B-002) */}
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">
                Assigned Volunteers ({booth.assignedVolunteers.length})
              </span>
              {booth.assignedVolunteers.length === 0 ? (
                <p className="text-[11px] text-rose-600 font-extrabold italic">⚠️ No volunteers assigned!</p>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {booth.assignedVolunteers.map((name, i) => (
                    <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded text-[10px] font-bold">
                      {name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Last Check-In (VMS-B-004) */}
            <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-[10px]">
              <span className="text-slate-400">Last Check-In: <strong>{booth.lastCheckIn}</strong></span>
              
              <button
                onClick={() => handleCheckIn(booth.boothCode)}
                className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg transition-colors"
                title="VMS-B-004: Simulate Mobile Check-In"
              >
                📍 Check-In Now
              </button>
            </div>

            {/* Assign Volunteer Button (VMS-B-002) */}
            <button
              onClick={() => {
                setSelectedBooth(booth);
                setShowAssignModal(true);
              }}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-extrabold rounded-xl text-[11px] flex items-center justify-center space-x-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Assign Volunteer to Booth (VMS-B-002)</span>
            </button>
          </div>
        ))}
      </div>

      {/* ASSIGN VOLUNTEER MODAL (VMS-B-002) */}
      {showAssignModal && selectedBooth && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-base font-black text-slate-900">Assign Volunteer to Booth (VMS-B-002)</h2>
              <button onClick={() => setShowAssignModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div>
              <p className="text-xs font-black text-slate-900">{selectedBooth.boothName}</p>
              <p className="text-[11px] text-slate-500">{selectedBooth.ward} • {selectedBooth.voterCount} Voters</p>
            </div>

            <form onSubmit={handleAssignVolunteer} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Volunteer Full Name *</label>
                <input
                  type="text"
                  required
                  value={volunteerName}
                  onChange={(e) => setVolunteerName(e.target.value)}
                  placeholder="e.g. Ramesh Chandra"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium outline-hidden"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs"
                >
                  Confirm Booth Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default BoothMapping;
