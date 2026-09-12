import React, { useState } from 'react';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Users,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  Unlock,
  Eye,
  Edit3,
  CheckSquare,
  MapPin,
  FileText,
  UserCheck,
  Compass,
  Radio,
  Clock,
  Award,
  Search,
  Filter,
  Download,
  Share2,
  ChevronRight,
  ChevronDown,
  Info,
  Layers,
  Sparkles,
  PhoneCall,
  Target
} from 'lucide-react';

export const VOLUNTEER_ROLES_DATA = [
  {
    id: 'ward_coordinator',
    title: 'Ward / Sector Coordinator',
    tier: 'Tier 2 • Field Leadership',
    tierColor: 'purple',
    badge: 'Senior Field Command',
    icon: 'Compass',
    summary: 'Oversees 8-15 polling booths in a municipal ward, supervises booth captains, manages resource allocation, and conducts morning briefings.',
    reportsTo: 'Constituency Campaign In-Charge / Campaign Manager',
    supervises: 'Booth Captains, Panna Pramukhs, Logistic Marshals',
    responsibilities: [
      'Conduct daily 8:00 AM operational roll call and assign field task quotas.',
      'Coordinate material distribution (campaign manifestos, voter slips, caps, flags, badges).',
      'Monitor live ward turnout, booth canvassing progress, and address field bottlenecks.',
      'Verify volunteer hours, shift attendance, and approve emergency logistical requisitions.',
      'Liaise with local administration / ECI returning officers for rally permissions and booth compliance.',
      'Provide 2:00 PM and 7:00 PM consolidated progress reports to the Candidate War Room.'
    ],
    kpis: [
      '100% booth captain coverage in assigned ward',
      '≥85% task completion rate across all ward booths',
      'Zero Model Code of Conduct (MCC) violation notices',
      'Average 45-minute resolution time for field volunteer escalations'
    ],
    accessRights: {
      directory: { access: 'Write', desc: 'Can view full ward volunteer list, reassign booths, edit contact details and notes' },
      tasks: { access: 'Write', desc: 'Can create, assign, update, and close tasks for volunteers in their ward' },
      voters: { access: 'Write', desc: 'Can view voter lists, filter segments, log survey results, and update voter contact status' },
      booths: { access: 'Read', desc: 'Can inspect booth geographic data, voter counts, historical margins, and priority tiers' },
      attendance: { access: 'Write', desc: 'Can approve attendance logs, verify GPS telemetry, and validate shift hours' },
      broadcast: { access: 'Write', desc: 'Can trigger ward-level WhatsApp/SMS alerts to volunteers in their jurisdiction' },
      aiTools: { access: 'Read', desc: 'Can access campaign speech drafts, FAQs, and rally talking points' },
      finances: { access: 'Denied', desc: 'No access to campaign financial ledgers, bank records, or donor payment details' },
      adminSettings: { access: 'Denied', desc: 'No access to system user management or RBAC policy reconfiguration' }
    },
    toolsGranted: ['VMS Field App', 'Ward Broadcast Console', 'Voter Roll Lookup', 'Offline Sync Module']
  },
  {
    id: 'booth_captain',
    title: 'Booth Captain / Pramukh',
    tier: 'Tier 3 • Booth Unit Head',
    tierColor: 'blue',
    badge: 'Ground Unit Commander',
    icon: 'MapPin',
    summary: 'Direct leader of a designated polling station (approx. 800–1,400 registered voters). Manages ground door-to-door canvassers and page in-charges.',
    reportsTo: 'Ward / Sector Coordinator',
    supervises: 'Panna Pramukhs, Door-to-Door Volunteers, Polling Day Agents',
    responsibilities: [
      'Conduct 100% door-to-door verification of all registered households mapped to the polling booth.',
      'Distribute personalized voter guidance slips and candidate manifestos to every voter.',
      'Assign 1 Panna Pramukh (Page In-Charge) per 30–50 voters on the electoral roll.',
      'Ensure high-vulnerability voters (senior citizens, disabled) receive mobility assistance on polling day.',
      'Submit daily booth status reports including voter sentiment index, swing factors, and uncontacted houses.',
      'Station 2 authorized polling agents with ECI appointment letters at the booth on election morning (6:00 AM).'
    ],
    kpis: [
      '≥90% voter household contact coverage before silent period',
      '100% voter slip distribution completed 48 hours prior to polling',
      '≥75% target turnout achieved on polling day in the booth',
      'Zero unattended voter complaints in assigned polling radius'
    ],
    accessRights: {
      directory: { access: 'Read', desc: 'Can view contact info for volunteers assigned to their specific booth only' },
      tasks: { access: 'Write', desc: 'Can update task status (In Progress/Completed) and add field progress notes' },
      voters: { access: 'Write', desc: 'Can view voters in their booth, mark contacted status, and log feedback' },
      booths: { access: 'Read', desc: 'Can view booth location, voter count, vulnerable pockets, and historic turnout' },
      attendance: { access: 'Write', desc: 'Can mark self-attendance via GPS check-in and verify team members presence' },
      broadcast: { access: 'Read', desc: 'Can receive broadcasts from Ward Coordinator and Candidate War Room' },
      aiTools: { access: 'Read', desc: 'Can access campaign messaging guidelines, regional issue cheat sheets' },
      finances: { access: 'Denied', desc: 'Strictly prohibited from financial transactions or expense logs' },
      adminSettings: { access: 'Denied', desc: 'Strictly restricted from backend configuration' }
    },
    toolsGranted: ['Booth Mobile Portal', 'Voter Slip Printing Assistant', 'Door-to-Door Tracker']
  },
  {
    id: 'panna_pramukh',
    title: 'Panna Pramukh (Page In-Charge)',
    tier: 'Tier 4 • Micro-Targeting',
    tierColor: 'emerald',
    badge: 'Micro-Targeting Specialist',
    icon: 'FileText',
    summary: 'Assigned to a single page (approx. 30–50 voters or 8–12 families) of the official electoral roll for hyper-personalized outreach.',
    reportsTo: 'Booth Captain / Pramukh',
    supervises: 'Family Contacts, Youth Ambassadors within assigned page',
    responsibilities: [
      'Maintain personal, direct contact with all 30–50 voters on their assigned electoral roll page.',
      'Identify key family influencers, youth first-time voters, and undecided electors.',
      'Address household grievances and convey candidate solutions with printed policy flyers.',
      'Track out-of-town voters and encourage them to return on polling day.',
      'Ensure 100% of favorable voters on their page cast their ballots by 2:00 PM on election day.',
      'Immediately report any rival inducement or intimidation attempts to the Booth Captain.'
    ],
    kpis: [
      '100% family verification on assigned electoral roll page',
      'Minimum 3 personal visits per household prior to polling day',
      '≥80% turnout rate among identified favorable voters on their page'
    ],
    accessRights: {
      directory: { access: 'Read', desc: 'Can view assigned Booth Captain and Ward Coordinator contact details' },
      tasks: { access: 'Write', desc: 'Can update task completion for their assigned micro-canvassing duties' },
      voters: { access: 'Write', desc: 'Can read and update sentiment/contact status for voters on their assigned page' },
      booths: { access: 'Read', desc: 'Can view polling station number, address, and room layout' },
      attendance: { access: 'Write', desc: 'Can self-log daily canvassing hours with GPS verification' },
      broadcast: { access: 'Read', desc: 'Receives alerts and daily key talking points' },
      aiTools: { access: 'Read', desc: 'Can access voter objection handling scripts and scheme summaries' },
      finances: { access: 'Denied', desc: 'No financial access' },
      adminSettings: { access: 'Denied', desc: 'No admin access' }
    },
    toolsGranted: ['Panna Micro-App', 'Voter Contact Checklist', 'Direct WhatsApp Message Kit']
  },
  {
    id: 'ground_canvasser',
    title: 'Ground Canvasser / Door-to-Door Volunteer',
    tier: 'Tier 5 • Direct Outreach',
    tierColor: 'amber',
    badge: 'Grassroots Canvasser',
    icon: 'Users',
    summary: 'Active frontline field volunteers engaging voters face-to-face, distributing campaign literature, and gathering public sentiment.',
    reportsTo: 'Booth Captain / Sector Coordinator',
    supervises: 'None',
    responsibilities: [
      'Execute assigned door-to-door canvassing routes adhering strictly to designated times and routes.',
      'Distribute manifestos, candidate biography booklets, and invitation cards for upcoming public rallies.',
      'Collect feedback and survey responses on local infrastructure (roads, water, healthcare, electricity).',
      'Adhere strictly to non-confrontational communication and respect voter preferences.',
      'Log GPS start and stop checkpoints to record field coverage in real time.'
    ],
    kpis: [
      'Average 40–60 household visits per 4-hour canvassing shift',
      'Zero reported citizen complaints regarding behavior or littering',
      '≥95% accuracy in logging collected voter feedback survey entries'
    ],
    accessRights: {
      directory: { access: 'Read', desc: 'Can view emergency team leader contacts and fellow shift partners' },
      tasks: { access: 'Write', desc: 'Can check off assigned daily action items and upload photo proof' },
      voters: { access: 'Write', desc: 'Can enter new survey responses and record basic voter preferences' },
      booths: { access: 'Read', desc: 'Can view route map and designated canvassing boundaries' },
      attendance: { access: 'Write', desc: 'Can clock in/out with GPS location timestamp' },
      broadcast: { access: 'Read', desc: 'Receives rally notifications and safety instructions' },
      aiTools: { access: 'Read', desc: 'Can look up candidate stance on local municipal topics' },
      finances: { access: 'Denied', desc: 'No financial access' },
      adminSettings: { access: 'Denied', desc: 'No admin access' }
    },
    toolsGranted: ['Volunteer Mobile App', 'Offline Survey Collector', 'Campaign Material Bag']
  },
  {
    id: 'digital_warrior',
    title: 'Digital & Social Media Warrior',
    tier: 'Tier 5 • Cyber & Media',
    tierColor: 'indigo',
    badge: 'Digital Campaigner',
    icon: 'Radio',
    summary: 'Amplifies candidate speeches, creates local community WhatsApp broadcasts, debunk fake news, and shares viral video reels.',
    reportsTo: 'Constituency Media Coordinator',
    supervises: 'None',
    responsibilities: [
      'Disseminate verified campaign posters, speeches, and video clips across local WhatsApp/Telegram groups.',
      'Monitor social media chatter for misinformation regarding the candidate and alert the media cell.',
      'Post live updates, photographs, and livestream links during rallies and public meetings.',
      'Encourage youth registration and share online volunteer signup invitation links.'
    ],
    kpis: [
      'Minimum 10 verified community groups updated daily',
      'Average 15-minute turnaround for amplifying critical candidate statements',
      'Strict adherence to Election Commission cyber ethics and copyright guidelines'
    ],
    accessRights: {
      directory: { access: 'Read', desc: 'Can view digital cell lead and media coordinators' },
      tasks: { access: 'Write', desc: 'Can mark social media publishing tasks as complete' },
      voters: { access: 'Denied', desc: 'No direct access to raw voter registry databases' },
      booths: { access: 'Read', desc: 'Can view regional trending issues and demographics' },
      attendance: { access: 'Write', desc: 'Can log digital work hours' },
      broadcast: { access: 'Read', desc: 'Receives real-time approved media kits and graphics' },
      aiTools: { access: 'Write', desc: 'Can generate social captions, hashtags, and multilingual Hinglish translations' },
      finances: { access: 'Denied', desc: 'No financial access' },
      adminSettings: { access: 'Denied', desc: 'No admin access' }
    },
    toolsGranted: ['AI Content Generator', 'Digital Media Library', 'Hashtag & Clip Suite']
  },
  {
    id: 'polling_agent',
    title: 'Polling Day Agent / Relief Monitor',
    tier: 'Tier 5 • Election Day Security',
    tierColor: 'rose',
    badge: 'Polling Day Guardian',
    icon: 'Shield',
    summary: 'Authorized representative stationed inside the polling booth with official ECI Form 10 credential to witness EVM/VVPAT voting.',
    reportsTo: 'Booth Captain / Legal Cell In-Charge',
    supervises: 'None',
    responsibilities: [
      'Arrive at polling station by 5:30 AM for the mandatory EVM/VVPAT Mock Poll before the Presiding Officer.',
      'Verify EVM zero count, seal serial numbers, and sign the Mock Poll Certificate.',
      'Cross-check voter identity against the marked copy of the electoral roll inside the voting room.',
      'Challenge fraudulent or bogus voters following legal ECI challenge deposit procedures.',
      'Record hourly voter turnout figures and monitor the VVPAT paper slip printing process.',
      'Witness the final closing of EVM (Form 17C account of votes recorded) and obtain signed copies.'
    ],
    kpis: [
      '100% punctuality at 5:30 AM mock poll without delay',
      'Zero discrepancies between Form 17C tally and recorded polling register',
      'Safe escort of candidate representative documents to the strongroom collection center'
    ],
    accessRights: {
      directory: { access: 'Read', desc: 'Can view emergency legal cell hotline and booth captain numbers' },
      tasks: { access: 'Write', desc: 'Can submit mock poll verification and hourly polling updates' },
      voters: { access: 'Read', desc: 'Can view marked electoral roll for identity verification' },
      booths: { access: 'Read', desc: 'Can view polling station number and ECI official details' },
      attendance: { access: 'Write', desc: 'Logs polling day station entry and departure timestamps' },
      broadcast: { access: 'Write', desc: 'Can send urgent alert to Legal War Room in case of booth capturing or machine fault' },
      aiTools: { access: 'Read', desc: 'Can view ECI rulebook FAQs and Polling Agent Handbook' },
      finances: { access: 'Denied', desc: 'No access' },
      adminSettings: { access: 'Denied', desc: 'No access' }
    },
    toolsGranted: ['ECI Form 10 Kit', 'Hourly Turnout Reporter', 'Legal Incident Escalator']
  }
];

export const ACCESS_LEVEL_DEFINITIONS = [
  {
    level: 'Full / Write',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    icon: Unlock,
    meaning: 'User can create, modify, assign, update, and export data records within their assigned territorial jurisdiction.'
  },
  {
    level: 'Read Only',
    badge: 'bg-blue-100 text-blue-800 border-blue-300',
    icon: Eye,
    meaning: 'User can view, search, and consult information, but cannot edit, delete, or override core database entries.'
  },
  {
    level: 'Restricted / Denied',
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
    icon: Lock,
    meaning: 'Strictly blocked. Access requires elevated authorization (Candidate or Super Admin role only). Attempted access is audited.'
  }
];

export function VolunteerRolesPermissionsCharter() {
  const [selectedRole, setSelectedRole] = useState(VOLUNTEER_ROLES_DATA[0].id);
  const [searchFilter, setSearchFilter] = useState('');
  const [viewMode, setViewMode] = useState('detailed'); // 'detailed' | 'matrix' | 'compliance'

  const activeRoleData = VOLUNTEER_ROLES_DATA.find((r) => r.id === selectedRole) || VOLUNTEER_ROLES_DATA[0];

  const filteredRoles = VOLUNTEER_ROLES_DATA.filter((r) =>
    r.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
    r.summary.toLowerCase().includes(searchFilter.toLowerCase()) ||
    r.tier.toLowerCase().includes(searchFilter.toLowerCase())
  );

  const getAccessBadge = (type) => {
    switch (type) {
      case 'Write':
        return (
          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-black flex items-center space-x-1 shrink-0">
            <Edit3 className="w-3 h-3 text-emerald-600" />
            <span>WRITE / FULL</span>
          </span>
        );
      case 'Read':
        return (
          <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 border border-blue-200 text-[10px] font-black flex items-center space-x-1 shrink-0">
            <Eye className="w-3 h-3 text-blue-600" />
            <span>READ ONLY</span>
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-black flex items-center space-x-1 shrink-0">
            <Lock className="w-3 h-3 text-rose-600" />
            <span>DENIED</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-3xl text-white border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[10px] font-black uppercase tracking-wider border border-blue-500/30">
                Governance & Field Protocol
              </span>
              <span className="text-xs text-slate-400 font-medium">Standard Operating Procedure (SOP)</span>
            </div>
            <h2 className="text-xl font-black text-white mt-1.5 flex items-center space-x-2.5">
              <ShieldCheck className="w-6 h-6 text-blue-400" />
              <span>Volunteer Roles, Responsibilities & Access Rights Charter</span>
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl font-medium">
              Detailed field operational charter defining jurisdictional duties, key performance indicators (KPIs), and strict Read/Write/Denied access permissions for all grassroots campaign tiers.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-800/80 p-1 rounded-xl border border-slate-700 flex text-xs">
              <button
                onClick={() => setViewMode('detailed')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  viewMode === 'detailed' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                Role Breakdown
              </button>
              <button
                onClick={() => setViewMode('matrix')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  viewMode === 'matrix' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                Access Matrix Table
              </button>
              <button
                onClick={() => setViewMode('compliance')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  viewMode === 'compliance' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                ECI Code & Ethics
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* VIEW MODE 1: DETAILED ROLE BREAKDOWN */}
      {viewMode === 'detailed' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Role Selector List */}
          <div className="lg:col-span-4 space-y-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter volunteer designations..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2">
                {filteredRoles.map((role) => {
                  const isSelected = role.id === selectedRole;
                  return (
                    <button
                      key={role.id}
                      onClick={() => setSelectedRole(role.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start justify-between space-x-3 ${
                        isSelected
                          ? 'bg-blue-50/80 border-blue-400 shadow-xs ring-1 ring-blue-400'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="space-y-1">
                        <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block">
                          {role.tier}
                        </span>
                        <h4 className={`text-xs font-black ${isSelected ? 'text-blue-900' : 'text-slate-900'}`}>
                          {role.title}
                        </h4>
                        <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                          {role.summary}
                        </p>
                      </div>
                      <ChevronRight className={`w-4 h-4 shrink-0 mt-2 ${isSelected ? 'text-blue-600' : 'text-slate-400'}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Access Rights Legend Box */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2.5">
              <h5 className="text-[10px] font-black text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
                <Info className="w-3.5 h-3.5 text-blue-600" />
                <span>Access Rights Hierarchy</span>
              </h5>
              <div className="space-y-2 text-xs">
                {ACCESS_LEVEL_DEFINITIONS.map((def, idx) => (
                  <div key={idx} className="p-2.5 bg-white rounded-xl border border-slate-200 space-y-1">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black inline-block ${def.badge}`}>
                      {def.level}
                    </span>
                    <p className="text-[11px] text-slate-600 leading-snug">{def.meaning}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Selected Role Comprehensive Charter */}
          <div className="lg:col-span-8 space-y-5">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
              {/* Role Title Bar */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-5">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[10px] font-black">
                      {activeRoleData.tier}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                      {activeRoleData.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-slate-900 mt-1.5">{activeRoleData.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{activeRoleData.summary}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 shrink-0 text-right space-y-1">
                  <div className="text-[10px] text-slate-500 font-medium">Reporting Line:</div>
                  <div className="text-xs font-black text-slate-900">{activeRoleData.reportsTo}</div>
                </div>
              </div>

              {/* 1. Core Responsibilities Section */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <CheckSquare className="w-4 h-4 text-emerald-600" />
                  <span>1. Core Duties & Field Responsibilities</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {activeRoleData.responsibilities.map((resp, i) => (
                    <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start space-x-2.5">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </div>
                      <p className="text-xs text-slate-700 font-medium leading-relaxed">{resp}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Key Performance Indicators (KPIs) */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <Target className="w-4 h-4 text-purple-600" />
                  <span>2. Deliverables & Key Performance Indicators (KPIs)</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {activeRoleData.kpis.map((kpi, i) => (
                    <div key={i} className="p-3 bg-purple-50/50 rounded-xl border border-purple-200/80 flex items-center space-x-2.5">
                      <Award className="w-4 h-4 text-purple-600 shrink-0" />
                      <span className="text-xs text-purple-950 font-bold leading-snug">{kpi}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Granular Access Rights & Permissions */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <Lock className="w-4 h-4 text-blue-600" />
                  <span>3. Granular System & Module Access Rights</span>
                </h4>
                <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                  {Object.entries(activeRoleData.accessRights).map(([key, value]) => {
                    const titles = {
                      directory: 'Volunteer Directory & Contacts',
                      tasks: 'Task Assignment & Progress Updates',
                      voters: 'Voter Registry & Canvassing Data',
                      booths: 'Polling Booth & GIS Maps',
                      attendance: 'Attendance & GPS Telemetry Check-in',
                      broadcast: 'Field Broadcasts & SMS Alerts',
                      aiTools: 'Candidate AI Speeches & Talking Points',
                      finances: 'Financial Ledgers & Donations',
                      adminSettings: 'System RBAC & Matrix Settings'
                    };

                    return (
                      <div key={key} className="p-3.5 bg-white hover:bg-slate-50/60 transition-colors flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <div className="space-y-0.5">
                          <strong className="text-xs font-bold text-slate-900 block">{titles[key] || key}</strong>
                          <p className="text-[11px] text-slate-500">{value.desc}</p>
                        </div>
                        {getAccessBadge(value.access)}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4. Authorized Tools & Kits */}
              <div className="p-4 bg-slate-900 rounded-2xl text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-black text-blue-400 uppercase tracking-wider">Authorized Toolset</span>
                  <div className="text-xs font-bold text-slate-200">Tools & Kits Provided for this Designation:</div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeRoleData.toolsGranted.map((tool, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold flex items-center space-x-1">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      <span>{tool}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODE 2: COMPARATIVE ACCESS MATRIX TABLE */}
      {viewMode === 'matrix' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
            <h3 className="font-extrabold text-slate-900 text-xs flex items-center space-x-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Full Volunteer Access Rights Cross-Comparison Matrix</span>
            </h3>
            <span className="text-[11px] text-slate-500 font-medium">6 Field Designations • 9 Functional Modules</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100/80 text-slate-700 uppercase font-black text-[10px] tracking-wider border-b border-slate-200">
                  <th className="py-3 px-4 min-w-[160px]">System Module</th>
                  {VOLUNTEER_ROLES_DATA.map((r) => (
                    <th key={r.id} className="py-3 px-3 text-center min-w-[130px]">
                      {r.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {[
                  { key: 'directory', title: 'Volunteer Directory & Contact List' },
                  { key: 'tasks', title: 'Task Dispatch & Status Updates' },
                  { key: 'voters', title: 'Voter Canvassing & Survey Forms' },
                  { key: 'booths', title: 'Polling Booth Demographics & Maps' },
                  { key: 'attendance', title: 'Attendance Log & GPS Check-In' },
                  { key: 'broadcast', title: 'Broadcast Alerts & Urgent Comms' },
                  { key: 'aiTools', title: 'Candidate AI Speeches & QA Hub' },
                  { key: 'finances', title: 'Financial Budget & Campaign Ledger' },
                  { key: 'adminSettings', title: 'System Administration & RBAC' }
                ].map((mod) => (
                  <tr key={mod.key} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{mod.title}</td>
                    {VOLUNTEER_ROLES_DATA.map((r) => {
                      const perm = r.accessRights[mod.key]?.access || 'Denied';
                      return (
                        <td key={r.id} className="py-3 px-3 text-center">
                          <div className="flex justify-center">{getAccessBadge(perm)}</div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW MODE 3: ECI CODE OF CONDUCT & ETHICS */}
      {viewMode === 'compliance' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>ECI Model Code of Conduct (MCC) Directives for Volunteers</span>
            </h3>
            <div className="space-y-3 text-xs text-slate-700">
              <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200 flex items-start space-x-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p><strong>Silence Period Compliance:</strong> Absolutely zero public campaigning, loud speakers, or door-to-door canvassing during the 48-hour pre-poll silence window.</p>
              </div>

              <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200 flex items-start space-x-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p><strong>100-Meter Perimeter Rule:</strong> On polling day, no campaign tables, badges, flags, or candidate symbol caps are allowed within 100 meters of the polling booth gate.</p>
              </div>

              <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200 flex items-start space-x-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p><strong>Plain Voter Assistance Slips:</strong> Voter guidance slips distributed outside the 100m perimeter must be on plain white paper without candidate photos or party symbols.</p>
              </div>

              <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200 flex items-start space-x-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p><strong>Prohibition on Inducements:</strong> Strict zero-tolerance ban on distributing cash, gifts, alcohol, or offering unauthorized voter transport vehicles.</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <span>Voter Data Privacy & Incident Escalation Protocol</span>
            </h3>
            <div className="space-y-3 text-xs text-slate-700">
              <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 flex items-start space-x-2.5">
                <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p><strong>Voter Privacy Guarantee:</strong> Voter contact numbers and survey inputs collected via VMS apps must never be leaked, sold, or shared outside the authorized campaign database.</p>
              </div>

              <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 flex items-start space-x-2.5">
                <PhoneCall className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p><strong>Instant Escalation Hotline:</strong> If volunteers encounter opposition harassment, bogus voting, or EVM breakdowns, immediately trigger the Emergency Alert button to notify the Legal War Room.</p>
              </div>

              <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 flex items-start space-x-2.5">
                <UserCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p><strong>Respectful Canvassing Protocol:</strong> Always introduce yourself by name, respect household privacy, and immediately withdraw if a resident declines to participate.</p>
              </div>

              <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200 flex items-start space-x-2.5">
                <Clock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <p><strong>Permitted Canvassing Hours:</strong> Field door-to-door visits must strictly take place between 8:00 AM and 8:00 PM to avoid disturbing family quiet hours.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default VolunteerRolesPermissionsCharter;
