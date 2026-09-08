import React, { useState } from 'react';
import {
  X,
  Users,
  Footprints,
  Calendar,
  CheckCircle2,
  Download,
  Printer,
  Sparkles,
  MapPin,
  Phone,
  FileText,
  Clock,
  ShieldCheck
} from 'lucide-react';

/* -------------------------------------------------------------------------- */
/* Modal 1: Log Voter Outreach Batch                                          */
/* -------------------------------------------------------------------------- */
export const LogOutreachModal = ({ isOpen, onClose, onSave, wards = [] }) => {
  const [ward, setWard] = useState(wards[0]?.wardName || 'Ward 9 (Godowlia - Chowk Heritage)');
  const [channel, setChannel] = useState('Door-to-Door Canvassing');
  const [contactedCount, setContactedCount] = useState(120);
  const [sentimentFavorable, setSentimentFavorable] = useState(68);
  const [sentimentUndecided, setSentimentUndecided] = useState(22);
  const [sentimentOpposed, setSentimentOpposed] = useState(10);
  const [topIssue, setTopIssue] = useState('Drinking Water Quality & Low Pressure');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ward,
      channel,
      contactedCount: Number(contactedCount),
      sentiment: {
        favorable: Number(sentimentFavorable),
        undecided: Number(sentimentUndecided),
        opposed: Number(sentimentOpposed)
      },
      topIssue,
      notes,
      timestamp: new Date().toISOString()
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 text-left">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Footprints className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Log Voter Outreach Batch</h3>
              <p className="text-xs text-slate-500">Record field contacts, door knocks, or phone banking results</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Target Ward / Electoral Zone</label>
            <select
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="Ward 9 (Godowlia - Chowk Heritage)">Ward 9 (Godowlia - Chowk Heritage)</option>
              <option value="Ward 12 (Ravindrapuri - Durgakund)">Ward 12 (Ravindrapuri - Durgakund)</option>
              <option value="Ward 14 (Chetganj - Lahurabir Market)">Ward 14 (Chetganj - Lahurabir Market)</option>
              <option value="Ward 18 (Madanpura Weavers Enclave)">Ward 18 (Madanpura Weavers Enclave)</option>
              <option value="Ward 22 (Lanka University Belt)">Ward 22 (Lanka University Belt)</option>
              <option value="Ward 27 (Shivpur - Outer Suburb)">Ward 27 (Shivpur - Outer Suburb)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Outreach Channel</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="Door-to-Door Canvassing">Door-to-Door Canvassing</option>
                <option value="Phone Banking & Slip Call">Phone Banking & Slip Call</option>
                <option value="Chopal & Ward Sabha">Chopal & Ward Sabha</option>
                <option value="WhatsApp Direct Broadcast">WhatsApp Direct Broadcast</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Voters Contacted</label>
              <input
                type="number"
                min="1"
                max="5000"
                value={contactedCount}
                onChange={(e) => setContactedCount(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 font-bold"
                required
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Observed Sentiment Ratio (%)</label>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="text-[10px] text-emerald-700 font-bold block mb-0.5">Favorable %</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={sentimentFavorable}
                  onChange={(e) => setSentimentFavorable(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-200 text-center font-bold text-emerald-700 bg-emerald-50/50"
                />
              </div>
              <div>
                <span className="text-[10px] text-amber-700 font-bold block mb-0.5">Undecided %</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={sentimentUndecided}
                  onChange={(e) => setSentimentUndecided(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-200 text-center font-bold text-amber-700 bg-amber-50/50"
                />
              </div>
              <div>
                <span className="text-[10px] text-red-700 font-bold block mb-0.5">Opposed %</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={sentimentOpposed}
                  onChange={(e) => setSentimentOpposed(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-200 text-center font-bold text-red-700 bg-red-50/50"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Key Voter Grievance Raised</label>
            <input
              type="text"
              value={topIssue}
              onChange={(e) => setTopIssue(e.target.value)}
              placeholder="e.g. Drainage overflow, streetlights, youth employment..."
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs cursor-pointer"
            >
              Save Outreach Batch
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Modal 2: Register Volunteer Sign-Up                                        */
/* -------------------------------------------------------------------------- */
export const RegisterVolunteerModal = ({ isOpen, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [ward, setWard] = useState('Ward 9 (Godowlia Crossing)');
  const [booth, setBooth] = useState('Booth #42');
  const [channel, setChannel] = useState('Digital Portal');
  const [roleInterest, setRoleInterest] = useState('Door-to-Door Canvassing');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      id: `vs-${Date.now()}`,
      name,
      phone,
      email,
      ward,
      booth,
      channel,
      roleInterest,
      timeAgo: 'Just now',
      status: 'Verified'
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 text-left">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Register New Campaign Volunteer</h3>
              <p className="text-xs text-slate-500">Record grassroots volunteer sign-up and ward placement</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Full Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Ramesh Kumar Verma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Phone Number</label>
              <input
                type="tel"
                required
                placeholder="+91 98XXX XXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Email (Optional)</label>
              <input
                type="email"
                placeholder="volunteer@campaign.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Assigned Ward</label>
              <select
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Ward 9 (Godowlia Crossing)">Ward 9 (Godowlia Crossing)</option>
                <option value="Ward 12 (Ravindrapuri)">Ward 12 (Ravindrapuri)</option>
                <option value="Ward 14 (Chetganj Core)">Ward 14 (Chetganj Core)</option>
                <option value="Ward 18 (Assi Ghat Heritage)">Ward 18 (Assi Ghat Heritage)</option>
                <option value="Ward 22 (Lanka BHU Outer)">Ward 22 (Lanka BHU Outer)</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Assigned Booth</label>
              <input
                type="text"
                placeholder="e.g. Booth #42"
                value={booth}
                onChange={(e) => setBooth(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Acquisition Source</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Digital Portal">Digital Portal</option>
                <option value="Rally Desk">Rally Desk</option>
                <option value="Campus Wing">Campus Wing</option>
                <option value="Peer Referral">Peer Referral</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Preferred Deployment</label>
              <select
                value={roleInterest}
                onChange={(e) => setRoleInterest(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Door-to-Door Canvassing">Door-to-Door Canvassing</option>
                <option value="Booth Agent & EVM Polling">Booth Agent & EVM Polling</option>
                <option value="Social Media & Broadcast">Social Media & Broadcast</option>
                <option value="Women Voter Mobilization">Women Voter Mobilization</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs cursor-pointer"
            >
              Save Volunteer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Modal 3: Schedule Campaign Event                                           */
/* -------------------------------------------------------------------------- */
export const ScheduleEventModal = ({ isOpen, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Mega Public Rally');
  const [date, setDate] = useState('2026-09-15');
  const [time, setTime] = useState('04:30 PM - 07:30 PM');
  const [venue, setVenue] = useState('');
  const [expectedAttendance, setExpectedAttendance] = useState('2,500+ Attendees');
  const [leadCoordinator, setLeadCoordinator] = useState('Amit Verma (Zonal Incharge)');
  const [volunteersAssigned, setVolunteersAssigned] = useState(30);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      id: `evt-u${Date.now()}`,
      title,
      type,
      date,
      time,
      venue,
      expectedAttendance,
      leadCoordinator,
      volunteersAssigned: Number(volunteersAssigned),
      permitsApproved: true,
      status: 'Confirmed'
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 text-left">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Schedule Campaign Event</h3>
              <p className="text-xs text-slate-500">Plan rallies, townhalls, padyatras, and stakeholder dialogues</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Event Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Grand Ward 12 Chopal Sabha on Civic Health"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Event Category</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
              >
                <option value="Mega Public Rally">Mega Public Rally</option>
                <option value="Townhalls & Chopal Sabhas">Townhalls & Chopal Sabhas</option>
                <option value="Padyatras & Canvassing Drives">Padyatras & Canvassing Drives</option>
                <option value="Roundtables & Stakeholder Meets">Roundtables & Stakeholder Meets</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Expected Attendance</label>
              <input
                type="text"
                value={expectedAttendance}
                onChange={(e) => setExpectedAttendance(e.target.value)}
                placeholder="e.g. 1,500+ Attendees"
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Time Window</label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="05:00 PM - 08:00 PM"
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Venue / Ground Location</label>
            <input
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Sigra Stadium Grounds / Chetganj Vyapar Mandal"
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Lead Coordinator</label>
              <input
                type="text"
                value={leadCoordinator}
                onChange={(e) => setLeadCoordinator(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Volunteers Staff</label>
              <input
                type="number"
                min="5"
                max="200"
                value={volunteersAssigned}
                onChange={(e) => setVolunteersAssigned(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-xs cursor-pointer"
            >
              Save Program Schedule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Modal 4: Export KPI Executive Briefing                                      */
/* -------------------------------------------------------------------------- */
export const ExportKpiModal = ({ isOpen, onClose, kpiSummary, candidate }) => {
  if (!isOpen) return null;

  const handleDownloadCsv = () => {
    const rows = [
      ['CAMPAIGN CENTRAL KPI EXECUTIVE BRIEFING'],
      ['Candidate Name', candidate?.name || 'Candidate'],
      ['Constituency', candidate?.constituencyName || 'Constituency'],
      ['Generated Date', new Date().toLocaleString()],
      [],
      ['KPI CATEGORY', 'METRIC', 'CURRENT VALUE', 'TARGET / TOTAL', 'PROGRESS %'],
      ['Volunteer Force', 'Total Registered Sign-ups', kpiSummary.volunteers.totalRegistered, kpiSummary.volunteers.targetSignups, `${kpiSummary.volunteers.percentGrowth}% growth`],
      ['Volunteer Force', 'Booth Assigned Count', kpiSummary.volunteers.boothAssignedCount, kpiSummary.volunteers.totalRegistered, `${kpiSummary.volunteers.boothAssignedPercent}%`],
      ['Volunteer Force', 'Verified & KYC Active', kpiSummary.volunteers.verifiedCount, kpiSummary.volunteers.totalRegistered, `${kpiSummary.volunteers.verifiedPercent}%`],
      [],
      ['Voter Outreach', 'Total Voters Contacted', kpiSummary.voterOutreach.totalContacted, kpiSummary.voterOutreach.targetGoal, `${kpiSummary.voterOutreach.percentCompleted}%`],
      ['Voter Outreach', 'Weekly Outreach Intake', kpiSummary.voterOutreach.contactedThisWeek, '-', '-'],
      ['Voter Outreach', 'Favorable Sentiment %', `${kpiSummary.voterOutreach.favorableSentimentPercent}%`, '-', '-'],
      ['Voter Outreach', 'Households Canvassed', kpiSummary.voterOutreach.totalHouseholdsVisited, '-', '-'],
      [],
      ['Campaign Events', 'Total Scheduled Programs', kpiSummary.events.totalScheduled, '-', '-'],
      ['Campaign Events', 'Events Executed (Held)', kpiSummary.events.completedCount, kpiSummary.events.totalScheduled, `${Math.round(kpiSummary.events.completionRatePercent)}%`],
      ['Campaign Events', 'Upcoming Scheduled', kpiSummary.events.upcomingCount, '-', '-'],
      ['Campaign Events', 'Total Citizen Attendance', kpiSummary.events.totalAttendance, '-', '-'],
      ['Campaign Events', 'Pledge Cards Collected', kpiSummary.events.pledgeCardsCollected, '-', '-'],
      [],
      ['Campaign Velocity', 'Composite Readiness Score', `${kpiSummary.campaignVelocity.compositeIndex}%`, '100%', '-'],
      ['Campaign Velocity', 'Days Remaining to Polling', `T-${kpiSummary.campaignVelocity.daysToPolling} Days`, '-', '-'],
      ['Campaign Velocity', 'Booths Manned & Covered', `${kpiSummary.campaignVelocity.boothsCovered} / ${kpiSummary.campaignVelocity.totalBooths}`, '-', `${kpiSummary.campaignVelocity.boothCoveragePercent}%`]
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Campaign_KPI_Executive_Brief_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 text-left">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Campaign KPI Executive Briefing</h3>
              <p className="text-xs text-slate-500">Summary export for Candidate War Room and Party Observers</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Snapshot Summary Box */}
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3 mb-5 text-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">{candidate?.name || 'Campaign Command'}</h4>
              <p className="text-slate-500">{candidate?.constituencyName} • {candidate?.party}</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Momentum Index</span>
              <span className="text-base font-black text-indigo-600">{kpiSummary.campaignVelocity.compositeIndex}%</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Volunteers</span>
              <span className="text-sm font-black text-slate-900">{kpiSummary.volunteers.totalRegistered.toLocaleString()}</span>
              <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">+{kpiSummary.volunteers.newThisWeek} this week</span>
            </div>

            <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Voter Reach</span>
              <span className="text-sm font-black text-slate-900">{kpiSummary.voterOutreach.totalContacted.toLocaleString()}</span>
              <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">{kpiSummary.voterOutreach.percentCompleted}% of goal</span>
            </div>

            <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Events Held</span>
              <span className="text-sm font-black text-slate-900">{kpiSummary.events.completedCount} / {kpiSummary.events.totalScheduled}</span>
              <span className="text-[10px] text-purple-600 font-bold block mt-0.5">{(kpiSummary.events.totalAttendance / 1000).toFixed(1)}k crowd</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end space-x-3 text-xs pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print View</span>
          </button>
          <button
            onClick={handleDownloadCsv}
            className="flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV Briefing</span>
          </button>
        </div>
      </div>
    </div>
  );
};
