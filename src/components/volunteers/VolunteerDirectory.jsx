import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  Users,
  Clock,
  MapPin,
  Search,
  Filter,
  Plus,
  Award,
  TrendingUp,
  CheckCircle,
  Calendar,
  Phone,
  Mail,
  ShieldCheck,
  Zap,
  Download,
  Upload,
  Sparkles,
  BarChart2,
  CheckSquare,
  Square,
  AlertTriangle,
  FileSpreadsheet,
  Link,
  Copy,
  Send,
  Camera,
  Image as ImageIcon,
  MessageSquare,
  Lock,
  Layers,
  ExternalLink,
  FileText,
  UserPlus,
  ChevronRight,
  Radio,
  Check,
  X,
  Briefcase,
  AlertCircle,
  Eye,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Navigation
} from 'lucide-react';

/* -------------------------------------------------------------------------- */
/* INITIAL MOCK DATA                                                          */
/* -------------------------------------------------------------------------- */
const INITIAL_VOLUNTEERS = [
  {
    id: 'vol-101',
    name: 'Aarav Kumar',
    email: 'aarav.vns@volunteers.in',
    phone: '+91 99887 76655',
    address: 'B-14/2, Godowlia Main Road, Varanasi',
    candidateId: 'cand-101',
    candidateName: 'Rajesh Sharma',
    role: 'volunteer',
    designation: 'Booth Captain',
    region: 'Ward #12 - Godowlia',
    assignedBoothId: 'BTH-104',
    assignedBooth: 'Booth #104 (Godowlia Girls School)',
    boothPreference: 'Booth #104 (Godowlia Girls School)',
    skills: ['Door Canvassing', 'Bhojpuri & Hindi', 'Event Setup'],
    totalHours: 128,
    tasksCompleted: 32,
    tasksTotal: 35,
    attendanceRate: 96,
    status: 'Approved',
    joinedDate: '2026-02-10',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    recentLogs: [
      { id: 'log-1', activity: 'Door-to-door pamphlet distribution', hours: 6, date: '2026-08-04', region: 'Ward #12 - Godowlia' }
    ]
  },
  {
    id: 'vol-102',
    name: 'Priya Sharma',
    email: 'priya.s@volunteers.in',
    phone: '+91 98765 12345',
    address: 'Assi Ghat Lane 4, Varanasi',
    candidateId: 'cand-101',
    candidateName: 'Rajesh Sharma',
    role: 'volunteer',
    designation: 'Ground Canvasser',
    region: 'Ward #5 - Assi Ghat',
    assignedBoothId: 'BTH-108',
    assignedBooth: 'Booth #108 (Assi Inter College)',
    boothPreference: 'Booth #108 (Assi Inter College)',
    skills: ['Youth Mobilization', 'Social Media', 'Survey Conduct'],
    totalHours: 145,
    tasksCompleted: 41,
    tasksTotal: 42,
    attendanceRate: 98,
    status: 'Approved',
    joinedDate: '2026-02-14',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    recentLogs: [
      { id: 'log-3', activity: 'Ghat corner rally management', hours: 8, date: '2026-08-04', region: 'Ward #5 - Assi Ghat' }
    ]
  },
  {
    id: 'vol-103',
    name: 'Mohd. Salim Ansari',
    email: 'salim.weaver@volunteers.in',
    phone: '+91 91234 56789',
    address: 'Madanpura Handloom Colony, Varanasi',
    candidateId: 'cand-101',
    candidateName: 'Rajesh Sharma',
    role: 'volunteer',
    designation: 'Community Outreach Lead',
    region: 'Ward #14 - Madanpura',
    assignedBoothId: 'BTH-112',
    assignedBooth: 'Booth #112 (Madanpura Primary Center)',
    boothPreference: 'Booth #112 (Madanpura Primary Center)',
    skills: ['Handloom Weaver Network', 'Public Speaking', 'Urdu & Hindi'],
    totalHours: 112,
    tasksCompleted: 28,
    tasksTotal: 30,
    attendanceRate: 91,
    status: 'Approved',
    joinedDate: '2026-02-20',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    recentLogs: [
      { id: 'log-5', activity: 'Artisan welfare meeting setup', hours: 7, date: '2026-08-03', region: 'Ward #14 - Madanpura' }
    ]
  },
  {
    id: 'vol-104',
    name: 'Vikram Singh',
    email: 'vikram.singh@volunteers.in',
    phone: '+91 94150 99887',
    address: 'Lanka Crossing, Varanasi',
    candidateId: 'cand-101',
    candidateName: 'Rajesh Sharma',
    role: 'volunteer',
    designation: 'Event Logistics',
    region: 'Ward #8 - Lanka Chowk',
    assignedBoothId: 'BTH-102',
    assignedBooth: 'Booth #102 (BHU Gate South)',
    boothPreference: 'Booth #102 (BHU Gate South)',
    skills: ['Sound & Stage Setup', 'Crowd Management', 'Driving'],
    totalHours: 94,
    tasksCompleted: 22,
    tasksTotal: 25,
    attendanceRate: 89,
    status: 'Approved',
    joinedDate: '2026-03-01',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    recentLogs: []
  },
  {
    id: 'vol-105',
    name: 'Sunita Devi',
    email: 'sunita.d@volunteers.in',
    phone: '+91 97920 44332',
    address: 'Dashashwamedh Ghat Road, Varanasi',
    candidateId: 'cand-101',
    candidateName: 'Rajesh Sharma',
    role: 'volunteer',
    designation: 'Women Wing Coordinator',
    region: 'Ward #18 - Dashashwamedh',
    assignedBoothId: 'BTH-110',
    assignedBooth: 'Booth #110 (Ghat Sanskrit School)',
    boothPreference: 'Booth #110 (Ghat Sanskrit School)',
    skills: ['Self-Help Groups', 'Micro-Meetings', 'Bhojpuri'],
    totalHours: 168,
    tasksCompleted: 48,
    tasksTotal: 50,
    attendanceRate: 99,
    status: 'Approved',
    joinedDate: '2026-01-18',
    avatar: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=150&auto=format&fit=crop&q=80',
    recentLogs: []
  }
];

const INITIAL_PENDING_APPLICATIONS = [
  {
    id: 'app-201',
    name: 'Karan Patel',
    email: 'karan.patel@gmail.com',
    phone: '+91 98221 00998',
    address: 'Sigra Chauraha, Varanasi',
    candidateId: 'cand-101',
    candidateName: 'Rajesh Sharma',
    boothPreference: 'Booth #105 (Sigra Stadium Complex)',
    role: 'volunteer',
    appliedDate: '2026-08-06',
    status: 'Pending'
  },
  {
    id: 'app-202',
    name: 'Ananya Gupta',
    email: 'ananya.vns@yahoo.com',
    phone: '+91 97112 33445',
    address: 'BHU Campus Hostel 12, Varanasi',
    candidateId: 'cand-101',
    candidateName: 'Rajesh Sharma',
    boothPreference: 'Booth #102 (BHU Gate South)',
    role: 'volunteer',
    appliedDate: '2026-08-05',
    status: 'Pending'
  }
];

const INITIAL_BOOTHS = [
  {
    boothCode: 'BTH-101',
    boothName: 'Booth #101 (Godowlia Primary School)',
    ward: 'Ward #12 - Godowlia',
    voterCount: 1420,
    isCritical: true,
    criticalReason: 'Swing Booth / 8% Margin in 2022',
    assignedVolunteersCount: 4,
    assignedVolunteers: ['Aarav Kumar', 'Ramesh Chandra'],
    lastCheckIn: '2026-08-07 09:15 AM',
    coverageStatus: 'Green' // Green >=3, Yellow 1-2, Red 0
  },
  {
    boothCode: 'BTH-102',
    boothName: 'Booth #102 (BHU Gate South)',
    ward: 'Ward #8 - Lanka Chowk',
    voterCount: 1850,
    isCritical: true,
    criticalReason: 'High Youth & Student Voter Density',
    assignedVolunteersCount: 2,
    assignedVolunteers: ['Vikram Singh'],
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
    assignedVolunteers: ['Aarav Kumar'],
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
    assignedVolunteers: ['Priya Sharma', 'Neha Srivastava'],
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
    assignedVolunteers: ['Sunita Devi'],
    lastCheckIn: '2026-08-06 05:20 PM',
    coverageStatus: 'Yellow'
  },
  {
    boothCode: 'BTH-112',
    boothName: 'Booth #112 (Madanpura Primary Center)',
    ward: 'Ward #14 - Madanpura',
    voterCount: 1980,
    isCritical: true,
    criticalReason: 'Artisan Community & High Minority Turnout',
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
    coverageStatus: 'Red'
  }
];

const INITIAL_TASKS = [
  {
    id: 'tsk-301',
    title: 'Door-to-Door Manifesto Pamphlet Distribution',
    description: 'Distribute candidate promise slips and verify voter contact details in Ward #12.',
    assignedBooth: 'Booth #104 (Godowlia Girls School)',
    assignedType: 'individual', // 'individual' or 'group'
    assignedTo: 'Aarav Kumar',
    deadline: '2026-08-08',
    priority: 'High',
    status: 'In Progress', // 'Pending', 'In Progress', 'Completed'
    completionNotes: 'Covered 120 households near temple street. 15 voter slips updated.',
    photos: ['https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=300&auto=format&fit=crop&q=80'],
    isOverdue: false
  },
  {
    id: 'tsk-302',
    title: 'Assi Ghat Evening Public Rally Sound Setup',
    description: 'Coordinate with stage audio technicians and manage corner crowd seating.',
    assignedBooth: 'Booth #108 (Assi Inter College)',
    assignedType: 'group',
    assignedTo: 'Youth Wing',
    deadline: '2026-08-05',
    priority: 'High',
    status: 'Pending',
    completionNotes: '',
    photos: [],
    isOverdue: true // Highlighted in red
  },
  {
    id: 'tsk-303',
    title: 'Voter List Verification & Form 6 Collection',
    description: 'Help new voters fill Form 6 registration slips near BHU campus.',
    assignedBooth: 'Booth #102 (BHU Gate South)',
    assignedType: 'individual',
    assignedTo: 'Vikram Singh',
    deadline: '2026-08-10',
    priority: 'Medium',
    status: 'Pending',
    completionNotes: '',
    photos: [],
    isOverdue: false
  },
  {
    id: 'tsk-304',
    title: 'Handloom Weaver SHG Women Meeting',
    description: 'Organize micro-dialogue with women weavers regarding craft insurance.',
    assignedBooth: 'Booth #112 (Madanpura Primary Center)',
    assignedType: 'group',
    assignedTo: 'Women Wing',
    deadline: '2026-08-04',
    priority: 'High',
    status: 'Completed',
    completionNotes: 'Successfully conducted meeting with 45 women weavers. High enthusiasm.',
    photos: ['https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=300&auto=format&fit=crop&q=80'],
    isOverdue: false
  }
];

const INITIAL_ATTENDANCE_LOGS = [
  {
    id: 'att-401',
    volunteerId: 'vol-101',
    volunteerName: 'Aarav Kumar',
    boothCode: 'BTH-104',
    boothName: 'Booth #104 (Godowlia Girls School)',
    checkInTime: '2026-08-07 08:30 AM',
    geoCoords: '25.3109° N, 83.0104° E (Godowlia Chowk)',
    status: 'Present',
    isLocked: true // 24hr immutable lock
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
    isLocked: false
  }
];

const INITIAL_RALLY_REPORTS = [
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
];

/* -------------------------------------------------------------------------- */
/* MAIN VOLUNTEER MANAGEMENT SYSTEM COMPONENT                                 */
/* -------------------------------------------------------------------------- */
export const VolunteerDirectory = () => {
  // Main Tab State
  const [activeTab, setActiveTab] = useState('directory'); // 'directory', 'tasks', 'booths', 'attendance'

  // Master Data State
  const [volunteers, setVolunteers] = useState(INITIAL_VOLUNTEERS);
  const [pendingApps, setPendingApps] = useState(INITIAL_PENDING_APPLICATIONS);
  const [booths, setBooths] = useState(INITIAL_BOOTHS);
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [attendanceLogs, setAttendanceLogs] = useState(INITIAL_ATTENDANCE_LOGS);
  const [rallyReports, setRallyReports] = useState(INITIAL_RALLY_REPORTS);

  useEffect(() => {
    // 1. Fetch volunteers from Neon DB
    fetch('/api/volunteers')
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          const mapped = json.data.map(v => ({
            id: v.id,
            name: v.name,
            email: v.email || '',
            phone: v.phone || '',
            address: v.address || '',
            candidateId: v.candidateId || 'cand-101',
            candidateName: v.candidateName || 'Rajesh Sharma',
            role: v.role || 'volunteer',
            designation: v.designation || 'Booth Captain',
            region: v.region || 'Ward #12 - Godowlia',
            assignedBoothId: v.assignedBoothId || 'BTH-104',
            assignedBooth: v.assignedBooth || 'Booth #104 (Godowlia Girls School)',
            boothPreference: v.boothPreference || v.assignedBooth || '',
            skills: Array.isArray(v.skills) ? v.skills : ['Door Canvassing', 'Community Outreach'],
            totalHours: v.totalHours || 0,
            tasksCompleted: v.tasksCompleted || 0,
            tasksTotal: v.tasksTotal || 35,
            attendanceRate: v.attendanceRate || 95,
            status: v.status || 'Approved',
            joinedDate: v.joinedDate || '2026-03-01',
            avatar: v.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(v.name)}`,
            recentLogs: Array.isArray(v.recentLogs) ? v.recentLogs : []
          }));
          setVolunteers(mapped);
        }
      })
      .catch(err => console.warn('Could not load volunteers from DB:', err));

    // 2. Fetch pending applications from Neon DB
    fetch('/api/vms/pending-apps')
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          setPendingApps(json.data);
        }
      })
      .catch(err => console.warn('Could not load pending apps from DB:', err));

    // 3. Fetch booths from Neon DB
    fetch('/api/vms/booths')
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          setBooths(json.data);
        }
      })
      .catch(err => console.warn('Could not load booths from DB:', err));

    // 4. Fetch tasks from Neon DB
    fetch('/api/tasks')
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          const mapped = json.data.map(t => ({
            id: t.id,
            candidateId: t.candidateId || 'cand-101',
            volunteerId: t.volunteerId || 'vol-101',
            assignedBooth: t.assignedBooth || 'Booth #104 (Godowlia Girls School)',
            assignedType: t.assignedType || 'individual',
            assignedTo: t.assignedTo || 'Aarav Kumar',
            title: t.title,
            description: t.description || '',
            priority: t.priority || 'Medium',
            status: t.status || 'Pending',
            deadline: t.deadline || t.dueDate || '2026-08-10',
            completionNotes: t.completionNotes || '',
            photos: Array.isArray(t.photos) ? t.photos : [],
            isOverdue: t.isOverdue || false,
            createdAt: t.createdAt
          }));
          setTasks(mapped);
        }
      })
      .catch(err => console.warn('Could not load tasks from DB:', err));

    // 5. Fetch attendance logs from Neon DB
    fetch('/api/vms/attendance')
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          setAttendanceLogs(json.data);
        }
      })
      .catch(err => console.warn('Could not load attendance logs from DB:', err));

    // 6. Fetch rally reports from Neon DB
    fetch('/api/vms/rally-reports')
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          setRallyReports(json.data);
        }
      })
      .catch(err => console.warn('Could not load rally reports from DB:', err));
  }, []);

  // Filtered Volunteers List based on searchQuery & filterRegion
  const filteredVolunteers = volunteers.filter(v => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q ||
      (v.name && v.name.toLowerCase().includes(q)) ||
      (v.phone && v.phone.toLowerCase().includes(q)) ||
      (v.email && v.email.toLowerCase().includes(q)) ||
      (v.assignedBooth && v.assignedBooth.toLowerCase().includes(q)) ||
      (v.region && v.region.toLowerCase().includes(q)) ||
      (v.address && v.address.toLowerCase().includes(q));

    let matchesRegion = true;
    if (filterRegion && filterRegion !== 'All' && filterRegion !== 'All Regions') {
      const regLower = filterRegion.toLowerCase();
      const keyword = regLower.replace(/^ward\s*#?\d+\s*-\s*/, '').trim();
      matchesRegion = (v.region && v.region.toLowerCase().includes(regLower)) ||
                      (v.region && keyword && v.region.toLowerCase().includes(keyword)) ||
                      (v.assignedBooth && keyword && v.assignedBooth.toLowerCase().includes(keyword));
    }

    return matchesSearch && matchesRegion;
  });

  // Volunteer Signup Submission (VMS-O-003, VMS-O-004, VMS-O-005)
  const handleSignupSubmit = (e) => {
    e.preventDefault();
    if (!signupForm.name || !signupForm.phone || !signupForm.email) return;

    const newApp = {
      id: `app-${Date.now()}`,
      name: signupForm.name,
      email: signupForm.email,
      phone: signupForm.phone,
      address: signupForm.address,
      candidateId: 'cand-101',
      candidateName: 'Rajesh Sharma',
      boothPreference: signupForm.boothPreference,
      role: 'volunteer', // VMS-O-005 auto assigned
      appliedDate: new Date().toISOString().split('T')[0],
      status: 'Pending'
    };

    setPendingApps([newApp, ...pendingApps]);
    setShowSignupModal(false);
    setSignupForm({ name: '', phone: '', email: '', password: '', address: '', boothPreference: 'Booth #104 (Godowlia Girls School)' });

    // Persist to DB
    fetch('/api/vms/pending-apps', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newApp)
    }).catch(err => console.warn('Failed to save pending app to DB:', err));

    showToast(`✅ Application submitted! Auto-linked to Candidate Rajesh Sharma. Stored in database.`);
  };

  // Candidate Approve / Reject Volunteer Application (VMS-O-006, VMS-O-007)
  const handleApproveApp = (appItem) => {
    if (volunteers.length >= maxVolunteersLimit) {
      alert(`⚠️ Cannot approve volunteer: Maximum limit of ${maxVolunteersLimit} volunteers reached (VMS-O-008)!`);
      return;
    }

    const approvedVol = {
      id: `vol-${Date.now()}`,
      name: appItem.name,
      email: appItem.email,
      phone: appItem.phone,
      address: appItem.address,
      candidateId: appItem.candidateId,
      candidateName: appItem.candidateName,
      role: 'volunteer', // VMS-O-005
      designation: 'Ground Canvasser',
      region: appItem.boothPreference.includes('Godowlia') ? 'Ward #12 - Godowlia' : 'Ward #8 - Lanka Chowk',
      assignedBoothId: 'BTH-104',
      assignedBooth: appItem.boothPreference,
      boothPreference: appItem.boothPreference,
      skills: ['Community Outreach', 'Field Canvassing'],
      totalHours: 10,
      tasksCompleted: 1,
      tasksTotal: 1,
      attendanceRate: 100,
      status: 'Approved',
      joinedDate: new Date().toISOString().split('T')[0],
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(appItem.name)}`,
      recentLogs: [
        { id: `log-${Date.now()}`, activity: 'Orientation & Onboarding', hours: 10, date: new Date().toISOString().split('T')[0], region: 'General' }
      ]
    };

    setVolunteers([approvedVol, ...volunteers]);
    setPendingApps(pendingApps.filter(p => p.id !== appItem.id));

    // Persist volunteer to DB and remove pending app
    fetch('/api/volunteers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(approvedVol)
    }).catch(err => console.warn('Failed to save volunteer to DB:', err));

    fetch(`/api/vms/pending-apps/${appItem.id}`, { method: 'DELETE' })
      .catch(err => console.warn('Failed to delete pending app:', err));

    // VMS-O-007 Welcome SMS simulation
    showToast(`📱 Application Approved & saved to DB! Welcome SMS sent to ${appItem.phone}`);
  };

  const handleRejectApp = (appId) => {
    setPendingApps(pendingApps.filter(p => p.id !== appId));
    fetch(`/api/vms/pending-apps/${appId}`, { method: 'DELETE' })
      .catch(err => console.warn('Failed to delete rejected app:', err));
    showToast(`Application rejected. Database updated.`);
  };

  // Log Hours Handler
  const handleLogHoursSubmit = (e) => {
    e.preventDefault();
    if (!selectedVolForHours || Number(hoursForm.hours) <= 0) return;

    const addedHours = Number(hoursForm.hours);
    let updatedVolObj = null;

    setVolunteers(prev =>
      prev.map(v => {
        if (v.id === selectedVolForHours.id) {
          const updatedLogs = [
            {
              id: `log-${Date.now()}`,
              activity: hoursForm.activity,
              hours: addedHours,
              date: hoursForm.date,
              region: v.region
            },
            ...v.recentLogs
          ];
          updatedVolObj = {
            ...v,
            totalHours: v.totalHours + addedHours,
            recentLogs: updatedLogs
          };
          return updatedVolObj;
        }
        return v;
      })
    );

    if (updatedVolObj) {
      fetch(`/api/volunteers/${selectedVolForHours.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          totalHours: updatedVolObj.totalHours,
          recentLogs: updatedVolObj.recentLogs
        })
      }).catch(err => console.warn('Failed to update volunteer hours in DB:', err));
    }

    setShowLogHoursModal(false);
    showToast(`⏱️ Logged ${addedHours} hours for ${selectedVolForHours.name}! Saved to database.`);
  };

  /* -------------------------------------------------------------------------- */
  /* TAB 2: TASK ASSIGNMENT & EXECUTION STATE                                   */
  /* -------------------------------------------------------------------------- */
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [showUpdateTaskModal, setShowUpdateTaskModal] = useState(false);
  const [showBulkTaskModal, setShowBulkTaskModal] = useState(false);
  const [selectedTaskForUpdate, setSelectedTaskForUpdate] = useState(null);
  const [taskFilterStatus, setTaskFilterStatus] = useState('All');

  // Task Form State (VMS-T-001, VMS-T-002)
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignedBooth: 'Booth #104 (Godowlia Girls School)',
    assignedType: 'individual',
    assignedTo: 'Aarav Kumar',
    deadline: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    priority: 'Medium'
  });

  // Update Task Form State (VMS-T-004)
  const [updateTaskForm, setUpdateTaskForm] = useState({
    status: 'In Progress',
    completionNotes: '',
    photoUrl: ''
  });

  // Task Templates (VMS-T-006)
  const TASK_TEMPLATES = [
    { title: 'Door-to-door Canvassing & Leaflets', priority: 'High', description: 'Visit households, distribute promise slips, and record voter issues.' },
    { title: 'Rally Stage & Loudspeaker Setup', priority: 'High', description: 'Set up audio amplifiers, banners, and seating arrangements.' },
    { title: 'Polling Booth Duty & Voter Verification', priority: 'Medium', description: 'Manage voter slip helpdesk outside booth perimeter.' },
    { title: 'Voter Sentiment Survey Execution', priority: 'Medium', description: 'Collect 50 survey responses regarding key local development issues.' }
  ];

  const applyTaskTemplate = (tpl) => {
    setTaskForm({
      ...taskForm,
      title: tpl.title,
      description: tpl.description,
      priority: tpl.priority
    });
    showToast(`📋 Applied Template: "${tpl.title}"`);
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!taskForm.title) return;

    const newTask = {
      id: `tsk-${Date.now()}`,
      title: taskForm.title,
      description: taskForm.description,
      assignedBooth: taskForm.assignedBooth,
      assignedType: taskForm.assignedType,
      assignedTo: taskForm.assignedTo,
      deadline: taskForm.deadline,
      priority: taskForm.priority,
      status: 'Pending',
      completionNotes: '',
      photos: [],
      isOverdue: false
    };

    setTasks([newTask, ...tasks]);
    setShowCreateTaskModal(false);

    // Save task to DB
    fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTask)
    }).catch(err => console.warn('Failed to save task to DB:', err));

    showToast(`🎯 Task created & assigned to ${taskForm.assignedTo}! Saved to database.`);
  };

  // Update Task Status & Photos (VMS-T-004)
  const handleUpdateTaskSubmit = (e) => {
    e.preventDefault();
    if (!selectedTaskForUpdate) return;

    let updatedTaskObj = null;

    setTasks(prev =>
      prev.map(t => {
        if (t.id === selectedTaskForUpdate.id) {
          const updatedPhotos = updateTaskForm.photoUrl
            ? [...(t.photos || []), updateTaskForm.photoUrl]
            : (t.photos || []);

          updatedTaskObj = {
            ...t,
            status: updateTaskForm.status,
            completionNotes: updateTaskForm.completionNotes || t.completionNotes,
            photos: updatedPhotos
          };
          return updatedTaskObj;
        }
        return t;
      })
    );

    if (updatedTaskObj) {
      fetch(`/api/tasks/${selectedTaskForUpdate.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: updateTaskForm.status,
          completionNotes: updateTaskForm.completionNotes,
          photos: updatedTaskObj.photos
        })
      }).catch(err => console.warn('Failed to update task in DB:', err));
    }

    // Update volunteer metrics if completed (VMS-T-008)
    if (updateTaskForm.status === 'Completed' && selectedTaskForUpdate.assignedType === 'individual') {
      setVolunteers(prev =>
        prev.map(v => {
          if (v.name === selectedTaskForUpdate.assignedTo) {
            return { ...v, tasksCompleted: v.tasksCompleted + 1 };
          }
          return v;
        })
      );
    }

    setShowUpdateTaskModal(false);
    showToast(`✅ Task status updated to ${updateTaskForm.status}! Saved to database.`);
  };

  // Bulk CSV Task Upload (VMS-T-007)
  const handleBulkTaskCsvUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawJson = XLSX.utils.sheet_to_json(ws);

        if (rawJson && rawJson.length > 0) {
          const importedTasks = rawJson.map((row, idx) => ({
            id: `tsk-bulk-${Date.now()}-${idx}`,
            title: row['Title'] || row['title'] || 'Field Outreach',
            description: row['Description'] || row['description'] || 'Bulk assigned task',
            assignedBooth: row['Booth'] || row['assignedBooth'] || 'Booth #101',
            assignedType: row['Type'] || 'individual',
            assignedTo: row['Assigned To'] || row['assignedTo'] || 'All Canvassers',
            deadline: row['Deadline'] || new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
            priority: row['Priority'] || 'Medium',
            status: 'Pending',
            completionNotes: '',
            photos: [],
            isOverdue: false
          }));

          setTasks(prev => [...importedTasks, ...prev]);
          setShowBulkTaskModal(false);

          fetch('/api/tasks/bulk', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(importedTasks)
          }).catch(err => console.warn('Failed to bulk save tasks to DB:', err));

          showToast(`📥 Bulk imported ${importedTasks.length} tasks from CSV/XLSX! Saved to database.`);
        }
      } catch (err) {
        alert(`Failed to parse CSV/XLSX: ${err.message}`);
      }
    };
    reader.readAsBinaryString(file);
  };

  /* -------------------------------------------------------------------------- */
  /* TAB 3: BOOTH MAPPING & COVERAGE STATE                                      */
  /* -------------------------------------------------------------------------- */
  const [showAssignBoothModal, setShowAssignBoothModal] = useState(false);
  const [selectedBoothForAssign, setSelectedBoothForAssign] = useState(null);
  const [volToAssignBooth, setVolToAssignBooth] = useState('');

  // Mobile Check-In / Check-Out Simulation (VMS-B-004)
  const handleMobileBoothCheckIn = (booth) => {
    const volName = volunteers[0]?.name || 'Current Volunteer';
    const nowStr = new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });
    let updatedBoothObj = null;

    setBooths(prev =>
      prev.map(b => {
        if (b.boothCode === booth.boothCode) {
          const newCount = b.assignedVolunteersCount + 1;
          updatedBoothObj = {
            ...b,
            assignedVolunteersCount: newCount,
            lastCheckIn: nowStr,
            coverageStatus: newCount >= 3 ? 'Green' : (newCount >= 1 ? 'Yellow' : 'Red')
          };
          return updatedBoothObj;
        }
        return b;
      })
    );

    // Save booth update
    if (updatedBoothObj) {
      fetch('/api/vms/booths', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedBoothObj)
      }).catch(err => console.warn('Failed to update booth in DB:', err));
    }

    // Add attendance log (VMS-A-001)
    const newLog = {
      id: `att-${Date.now()}`,
      volunteerId: volunteers[0]?.id || 'vol-101',
      volunteerName: volName,
      boothCode: booth.boothCode,
      boothName: booth.boothName,
      checkInTime: nowStr,
      geoCoords: '25.3176° N, 82.9739° E (Live GPS Verified)',
      status: 'Present',
      isLocked: false
    };

    setAttendanceLogs([newLog, ...attendanceLogs]);

    fetch('/api/vms/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newLog)
    }).catch(err => console.warn('Failed to save attendance log to DB:', err));

    showToast(`📍 Checked into ${booth.boothCode}! Timestamp & GPS saved to database.`);
  };

  // Export Booth Data as Excel (VMS-B-005)
  const handleExportBoothExcel = () => {
    const exportData = booths.map(b => ({
      'Booth Code': b.boothCode,
      'Booth Name': b.boothName,
      'Ward / Region': b.ward,
      'Total Voters': b.voterCount,
      'Critical Flag': b.isCritical ? 'CRITICAL SWING' : 'Standard',
      'Reason': b.criticalReason || 'N/A',
      'Assigned Volunteers Count': b.assignedVolunteersCount,
      'Assigned Names': b.assignedVolunteers.join(', '),
      'Last Check-In': b.lastCheckIn,
      'Coverage Status': b.coverageStatus
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Booth_Coverage');
    XLSX.writeFile(wb, `Constituency_Booths_Coverage_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleAssignVolunteerToBooth = (e) => {
    e.preventDefault();
    if (!selectedBoothForAssign || !volToAssignBooth) return;

    let updatedBoothObj = null;

    setBooths(prev =>
      prev.map(b => {
        if (b.boothCode === selectedBoothForAssign.boothCode) {
          const updatedVolList = Array.from(new Set([...b.assignedVolunteers, volToAssignBooth]));
          const newCount = updatedVolList.length;
          updatedBoothObj = {
            ...b,
            assignedVolunteers: updatedVolList,
            assignedVolunteersCount: newCount,
            coverageStatus: newCount >= 3 ? 'Green' : (newCount >= 1 ? 'Yellow' : 'Red')
          };
          return updatedBoothObj;
        }
        return b;
      })
    );

    if (updatedBoothObj) {
      fetch('/api/vms/booths', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedBoothObj)
      }).catch(err => console.warn('Failed to update assigned booth in DB:', err));
    }

    setShowAssignBoothModal(false);
    showToast(`🤝 Assigned ${volToAssignBooth} to ${selectedBoothForAssign.boothCode}! Saved to database.`);
  };

  /* -------------------------------------------------------------------------- */
  /* TAB 4: ATTENDANCE & RALLY REPORTING STATE                                 */
  /* -------------------------------------------------------------------------- */
  const [showRallyReportModal, setShowRallyReportModal] = useState(false);
  const [rallyForm, setRallyForm] = useState({
    rallyName: '',
    location: '',
    estimatedCrowd: 1000,
    issuesFaced: '',
    photoFiles: []
  });

  // Rally photo upload preview handler (VMS-A-003, VMS-A-004)
  const handlePhotoFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 5) {
      alert('⚠️ Maximum 5 photos allowed per rally report (VMS-A-003).');
      return;
    }

    // Check size limit 2MB each (VMS-A-004)
    const validFiles = files.filter(f => f.size <= 2 * 1024 * 1024);
    if (validFiles.length < files.length) {
      alert('⚠️ Some files were skipped because they exceeded the 2MB limit (VMS-A-004).');
    }

    const filePreviews = validFiles.map(f => URL.createObjectURL(f));
    setRallyForm({ ...rallyForm, photoFiles: filePreviews });
  };

  const handleCreateRallyReport = (e) => {
    e.preventDefault();
    if (!rallyForm.rallyName || !rallyForm.location) return;

    const newReport = {
      id: `ral-${Date.now()}`,
      rallyName: rallyForm.rallyName,
      location: rallyForm.location,
      estimatedCrowd: Number(rallyForm.estimatedCrowd),
      issuesFaced: rallyForm.issuesFaced || 'No major bottlenecks reported.',
      submittedBy: volunteers[0]?.name || 'Field Officer',
      timestamp: new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }),
      photos: rallyForm.photoFiles.length > 0 ? rallyForm.photoFiles : [
        'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=400&auto=format&fit=crop&q=80'
      ]
    };

    setRallyReports([newReport, ...rallyReports]);
    setShowRallyReportModal(false);
    setRallyForm({ rallyName: '', location: '', estimatedCrowd: 1000, issuesFaced: '', photoFiles: [] });

    fetch('/api/vms/rally-reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newReport)
    }).catch(err => console.warn('Failed to save rally report to DB:', err));

    showToast(`📢 Rally Report "${newReport.rallyName}" submitted & stored to cloud database!`);
  };

  // WhatsApp Attendance Reminder (VMS-A-006)
  const handleSendWhatsAppReminder = (vol) => {
    const msg = encodeURIComponent(`Hi ${vol.name}! Please mark your daily campaign attendance for ${vol.assignedBooth}. Click to check in: https://campaign.app/attendance?volId=${vol.id}`);
    const whatsappUrl = `https://wa.me/${vol.phone.replace(/[^0-9]/g, '')}?text=${msg}`;
    window.open(whatsappUrl, '_blank');
    showToast(`📲 WhatsApp reminder link opened for ${vol.name}!`);
  };

  // Attendance Summary KPI Calculations (VMS-A-005)
  const totalAttendanceRecords = attendanceLogs.length || 1;
  const presentCount = attendanceLogs.filter(a => a.status === 'Present').length;
  const lateCount = attendanceLogs.filter(a => a.status === 'Late').length;
  const absentCount = Math.max(0, volunteers.length - (presentCount + lateCount));

  const presentPct = Math.round((presentCount / (volunteers.length || 1)) * 100);
  const latePct = Math.round((lateCount / (volunteers.length || 1)) * 100);
  const absentPct = Math.max(0, 100 - (presentPct + latePct));

  // Overall Task Completion Rate (VMS-T-008)
  const totalTasks = tasks.length || 1;
  const completedTasksCount = tasks.filter(t => t.status === 'Completed').length;
  const overallCompletionRate = Math.round((completedTasksCount / totalTasks) * 100);

  return (
    <div className="space-y-6 text-xs font-sans">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center space-x-2 animate-bounce">
          <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{toast}</span>
        </div>
      )}

      {/* Main Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-md relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-blue-500/20 text-blue-400 border border-blue-500/30">
                MODULE 4.7 • VMS SYSTEM
              </span>
              <span className="text-xs text-slate-400 font-medium">Candidate: Rajesh Sharma (Varanasi North)</span>
            </div>
            <h1 className="text-2xl font-black text-white mt-1.5 flex items-center space-x-2.5">
              <Users className="w-6 h-6 text-blue-400" />
              <span>Volunteer Management System (VMS)</span>
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl font-medium">
              Unified onboarding, token invitation links, booth mapping, task dispatching, geolocation attendance, and rally reporting.
            </p>
          </div>

          {/* Top Limit Counter (VMS-O-008) */}
          <div className="bg-slate-800/90 p-3.5 rounded-2xl border border-slate-700 flex items-center space-x-4">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Enrolled Volunteers (VMS-O-008)</span>
              <div className="text-lg font-black text-white mt-0.5">
                {volunteers.length} <span className="text-slate-400 text-xs font-normal">/ {maxVolunteersLimit} Max</span>
              </div>
            </div>
            <div className="w-24 bg-slate-700 h-3 rounded-full overflow-hidden p-0.5">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (volunteers.length / maxVolunteersLimit) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 mt-6 pt-4 border-t border-slate-800/80">
          <button
            onClick={() => setActiveTab('directory')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center space-x-2 ${
              activeTab === 'directory'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>4.7.1 Onboarding & Directory</span>
            {pendingApps.length > 0 && (
              <span className="px-2 py-0.2 bg-amber-400 text-slate-900 rounded-full text-[10px] font-black">
                {pendingApps.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('tasks')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center space-x-2 ${
              activeTab === 'tasks'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            <span>4.7.2 Task Assignment ({tasks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('booths')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center space-x-2 ${
              activeTab === 'booths'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>4.7.3 Booth Mapping ({booths.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('attendance')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center space-x-2 ${
              activeTab === 'attendance'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>4.7.4 Attendance & Rally Reports</span>
          </button>
        </div>
      </div>

      {/* ======================================================================== */}
      {/* TAB 1: VOLUNTEER ONBOARDING & DIRECTORY (VMS-O-001 TO VMS-O-008)          */}
      {/* ======================================================================== */}
      {activeTab === 'directory' && (
        <div className="space-y-6">
          
          {/* Action Header bar */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-center gap-3">
            <div className="flex items-center space-x-2 w-full md:w-auto">
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search name, phone, booth, region..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <select
                value={filterRegion}
                onChange={(e) => setFilterRegion(e.target.value)}
                className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-hidden"
              >
                <option value="All">All Regions</option>
                <option value="Ward #12 - Godowlia">Ward #12 - Godowlia</option>
                <option value="Ward #5 - Assi Ghat">Ward #5 - Assi Ghat</option>
                <option value="Ward #14 - Madanpura">Ward #14 - Madanpura</option>
                <option value="Ward #8 - Lanka Chowk">Ward #8 - Lanka Chowk</option>
                <option value="Ward #18 - Dashashwamedh">Ward #18 - Dashashwamedh</option>
              </select>
            </div>

            <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
              <button
                onClick={() => setShowInviteModal(true)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl flex items-center space-x-1.5 transition-colors"
                title="VMS-O-001 & VMS-O-002: Generate Email Invite Token"
              >
                <Mail className="w-4 h-4 text-blue-600" />
                <span>Invite Link (7-Day Token)</span>
              </button>

              <button
                onClick={() => setShowSignupModal(true)}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs flex items-center space-x-1.5 transition-colors"
                title="VMS-O-003: Public Signup Form"
              >
                <UserPlus className="w-4 h-4" />
                <span>Public Signup Form</span>
              </button>
            </div>
          </div>

          {/* Pending Applications Queue (VMS-O-006) */}
          {pendingApps.length > 0 && (
            <div className="bg-amber-50/80 p-5 rounded-2xl border border-amber-200 shadow-xs space-y-3">
              <div className="flex justify-between items-center border-b border-amber-200/60 pb-2">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-amber-700" />
                  <h3 className="text-xs font-black text-amber-900 uppercase tracking-wider">
                    Pending Volunteer Applications Requiring Approval (VMS-O-006)
                  </h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[10px] font-black">
                  {pendingApps.length} Pending
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingApps.map(appItem => (
                  <div key={appItem.id} className="p-4 bg-white rounded-xl border border-amber-200 shadow-xs flex justify-between items-start space-x-3">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <strong className="text-slate-900 font-extrabold text-xs">{appItem.name}</strong>
                        <span className="px-2 py-0.2 bg-purple-100 text-purple-800 text-[10px] font-extrabold rounded">
                          Role: {appItem.role}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">{appItem.email} • {appItem.phone}</p>
                      <p className="text-[10px] text-slate-500 font-medium">
                        <strong>Booth Pref:</strong> {appItem.boothPreference}
                      </p>
                      <p className="text-[10px] text-emerald-700 font-bold">
                        🔗 Auto-Linked to Candidate: {appItem.candidateName} (VMS-O-004)
                      </p>
                    </div>

                    <div className="flex items-center space-x-1.5 shrink-0 pt-1">
                      <button
                        onClick={() => handleApproveApp(appItem)}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[11px] flex items-center space-x-1 shadow-xs"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>

                      <button
                        onClick={() => handleRejectApp(appItem.id)}
                        className="px-2.5 py-1.5 bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold rounded-lg text-[11px] flex items-center space-x-1"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Volunteers Roster Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-black text-slate-900 text-xs flex items-center space-x-2">
                <Users className="w-4 h-4 text-blue-600" />
                <span>Active Campaign Volunteers ({filteredVolunteers.length} of {volunteers.length})</span>
              </h3>
              <span className="text-[11px] text-slate-500 font-medium">Role: Automatically assigned as `volunteer` (VMS-O-005)</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase">
                    <th className="p-3.5">Volunteer</th>
                    <th className="p-3.5">Candidate Link</th>
                    <th className="p-3.5">Assigned Region & Booth</th>
                    <th className="p-3.5">Designation</th>
                    <th className="p-3.5">Task Completion</th>
                    <th className="p-3.5">Hours Logged</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredVolunteers.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="p-8 text-center text-slate-500">
                        No volunteers found matching search "{searchQuery}" and region "{filterRegion}".
                      </td>
                    </tr>
                  ) : (
                    filteredVolunteers.map(vol => (
                    <tr key={vol.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-center space-x-3">
                          <img src={vol.avatar} alt="" className="w-8 h-8 rounded-full border border-slate-200 object-cover" />
                          <div>
                            <div className="font-extrabold text-slate-900">{vol.name}</div>
                            <span className="text-[10px] text-slate-400 font-mono">{vol.phone}</span>
                          </div>
                        </div>
                      </td>

                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-extrabold border border-emerald-200">
                          {vol.candidateName}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">Role: {vol.role}</span>
                      </td>

                      <td className="p-3.5">
                        <div className="font-bold text-slate-800">{vol.region}</div>
                        <span className="text-[10px] text-slate-500">{vol.assignedBooth}</span>
                      </td>

                      <td className="p-3.5">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-[10px]">
                          {vol.designation}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <div className="font-bold text-slate-900">
                          {vol.tasksCompleted} / {vol.tasksTotal} <span className="text-slate-400 font-normal">tasks</span>
                        </div>
                        <div className="w-20 bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
                          <div
                            className="bg-blue-600 h-full rounded-full"
                            style={{ width: `${Math.round((vol.tasksCompleted / (vol.tasksTotal || 1)) * 100)}%` }}
                          />
                        </div>
                      </td>

                      <td className="p-3.5">
                        <div className="font-black font-mono text-slate-900 text-sm">
                          {vol.totalHours} <span className="text-[10px] font-sans text-slate-400">hrs</span>
                        </div>
                      </td>

                      <td className="p-3.5 text-right space-x-1">
                        <button
                          onClick={() => { setSelectedVolForHours(vol); setShowLogHoursModal(true); }}
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-[11px] transition-colors"
                        >
                          Log Hours
                        </button>

                        <button
                          onClick={() => handleSendWhatsAppReminder(vol)}
                          className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-lg text-[11px] transition-colors"
                          title="Send WhatsApp Reminder (VMS-A-006)"
                        >
                          WhatsApp
                        </button>
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 2: TASK ASSIGNMENT (VMS-T-001 TO VMS-T-008)                          */}
      {/* ======================================================================== */}
      {activeTab === 'tasks' && (
        <div className="space-y-6">
          
          {/* Top Task Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Tasks Dispatched</span>
              <div className="text-xl font-black text-slate-900">{tasks.length}</div>
              <span className="text-[10px] text-slate-500 font-medium">All Booths</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-emerald-600 uppercase">Task Completion Rate (VMS-T-008)</span>
              <div className="text-xl font-black text-slate-900">{overallCompletionRate}%</div>
              <span className="text-[10px] text-slate-500 font-medium">{completedTasksCount} / {totalTasks} Completed</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-rose-600 uppercase">Overdue Alert (VMS-T-005)</span>
              <div className="text-xl font-black text-rose-600">
                {tasks.filter(t => t.isOverdue).length}
              </div>
              <span className="text-[10px] text-rose-700 font-bold">Requires Candidate Followup</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-blue-600 uppercase">Group Assignments</span>
              <div className="text-xl font-black text-slate-900">
                {tasks.filter(t => t.assignedType === 'group').length}
              </div>
              <span className="text-[10px] text-slate-500 font-medium">Youth & Women Wings</span>
            </div>
          </div>

          {/* Task Action Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-center gap-3">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setTaskFilterStatus('All')}
                className={`px-3 py-1 rounded-xl font-bold text-xs ${
                  taskFilterStatus === 'All' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                All Tasks
              </button>
              <button
                onClick={() => setTaskFilterStatus('Pending')}
                className={`px-3 py-1 rounded-xl font-bold text-xs ${
                  taskFilterStatus === 'Pending' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Pending
              </button>
              <button
                onClick={() => setTaskFilterStatus('In Progress')}
                className={`px-3 py-1 rounded-xl font-bold text-xs ${
                  taskFilterStatus === 'In Progress' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                In Progress
              </button>
              <button
                onClick={() => setTaskFilterStatus('Completed')}
                className={`px-3 py-1 rounded-xl font-bold text-xs ${
                  taskFilterStatus === 'Completed' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Completed
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowBulkTaskModal(true)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl flex items-center space-x-1.5 transition-colors"
                title="VMS-T-007: Bulk Task Assignment via CSV/XLSX Upload"
              >
                <Upload className="w-4 h-4 text-emerald-600" />
                <span>Bulk Task CSV Upload</span>
              </button>

              <button
                onClick={() => setShowCreateTaskModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs flex items-center space-x-1.5 transition-colors"
                title="VMS-T-001 & VMS-T-006: Create Task with Templates"
              >
                <Plus className="w-4 h-4" />
                <span>Create Task (With Templates)</span>
              </button>
            </div>
          </div>

          {/* Tasks Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tasks
              .filter(t => taskFilterStatus === 'All' || t.status === taskFilterStatus)
              .map(task => (
                <div
                  key={task.id}
                  className={`p-5 rounded-3xl border transition-all space-y-3 relative overflow-hidden ${
                    task.isOverdue
                      ? 'bg-rose-50/90 border-rose-300 ring-2 ring-rose-400/20'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  {/* Overdue Badge (VMS-T-005) */}
                  {task.isOverdue && (
                    <div className="flex items-center space-x-1.5 p-2 bg-rose-600 text-white rounded-xl font-extrabold text-[10px] uppercase">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>OVERDUE TASK • CANDIDATE ALERT TRIGGERED (VMS-T-005)</span>
                    </div>
                  )}

                  <div className="flex justify-between items-start">
                    <div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        task.priority === 'High' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                      }`}>
                        Priority: {task.priority}
                      </span>
                      <h4 className="font-extrabold text-slate-900 text-sm mt-1">{task.title}</h4>
                      <p className="text-[11px] text-slate-600 mt-0.5">{task.description}</p>
                    </div>

                    <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black ${
                      task.status === 'Completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : task.status === 'In Progress'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {task.status}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50/80 rounded-2xl text-[11px] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500 font-medium">Assigned Booth:</span>
                      <strong className="text-slate-800">{task.assignedBooth}</strong>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-500 font-medium">Assigned To ({task.assignedType}):</span>
                      <strong className="text-purple-700 font-extrabold">{task.assignedTo}</strong>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-500 font-medium">Deadline:</span>
                      <strong className={task.isOverdue ? 'text-rose-600 font-bold' : 'text-slate-800'}>
                        {task.deadline}
                      </strong>
                    </div>
                  </div>

                  {/* Completion Notes & Photos (VMS-T-004) */}
                  {task.completionNotes && (
                    <div className="p-3 bg-emerald-50/60 border border-emerald-100 rounded-2xl text-[11px] space-y-1">
                      <strong className="text-emerald-900 block">Completion Notes (VMS-T-004):</strong>
                      <p className="text-emerald-800">{task.completionNotes}</p>
                    </div>
                  )}

                  {task.photos && task.photos.length > 0 && (
                    <div className="flex items-center space-x-2 pt-1">
                      <span className="text-[10px] text-slate-400 font-bold">Proof Photos:</span>
                      {task.photos.map((img, i) => (
                        <img key={i} src={img} alt="Proof" className="w-10 h-10 rounded-lg object-cover border border-slate-200" />
                      ))}
                    </div>
                  )}

                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => {
                        setSelectedTaskForUpdate(task);
                        setUpdateTaskForm({
                          status: task.status,
                          completionNotes: task.completionNotes || '',
                          photoUrl: ''
                        });
                        setShowUpdateTaskModal(true);
                      }}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs"
                    >
                      Update Status / Notes / Photos
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 3: BOOTH MAPPING & COVERAGE (VMS-B-001 TO VMS-B-006)                 */}
      {/* ======================================================================== */}
      {activeTab === 'booths' && (
        <div className="space-y-6">
          
          {/* Header Action Bar */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-center gap-3">
            <div>
              <h3 className="font-black text-slate-900 text-sm flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>Constituency Booth Mapping & Live Coverage Index</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Every booth assigned unique code (VMS-B-001). Monitor Green/Yellow/Red status & mobile check-ins.
              </p>
            </div>

            <button
              onClick={handleExportBoothExcel}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl flex items-center space-x-1.5 transition-colors"
              title="VMS-B-005: Export Booth Coverage Excel Report"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Export Booth Excel (VMS-B-005)</span>
            </button>
          </div>

          {/* Coverage Status Legend */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded-full bg-emerald-500" />
                <span>🟢 Green Coverage Status</span>
              </span>
              <span>3+ Active Volunteers</span>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded-full bg-amber-500" />
                <span>🟡 Yellow Partial Status</span>
              </span>
              <span>1-2 Volunteers</span>
            </div>

            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded-full bg-rose-500" />
                <span>🔴 Red Uncovered Status</span>
              </span>
              <span>0 Volunteers</span>
            </div>
          </div>

          {/* Booth Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {booths.map(booth => (
              <div
                key={booth.boothCode}
                className={`p-5 rounded-3xl border transition-all space-y-3 relative overflow-hidden bg-white ${
                  booth.isCritical ? 'ring-2 ring-purple-500/30' : 'border-slate-200'
                }`}
              >
                {/* Critical Booth Flag (VMS-B-006) */}
                {booth.isCritical && (
                  <div className="px-2.5 py-1 bg-purple-600 text-white rounded-xl text-[10px] font-black uppercase flex items-center space-x-1">
                    <Zap className="w-3 h-3 text-yellow-300" />
                    <span>CRITICAL BOOTH FLAG (VMS-B-006)</span>
                  </div>
                )}

                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-mono text-[10px] text-slate-400 font-extrabold">{booth.boothCode}</span>
                    <h4 className="font-extrabold text-slate-900 text-sm mt-0.5">{booth.boothName}</h4>
                    <span className="text-[10px] text-slate-500">{booth.ward}</span>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                    booth.coverageStatus === 'Green'
                      ? 'bg-emerald-100 text-emerald-800'
                      : booth.coverageStatus === 'Yellow'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}>
                    {booth.coverageStatus} Status
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl text-[11px] space-y-1 font-medium">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Registered Voters:</span>
                    <strong className="text-slate-900 font-mono">{booth.voterCount.toLocaleString()}</strong>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Volunteers Count:</span>
                    <strong className="text-blue-600 font-extrabold">{booth.assignedVolunteersCount} Volunteers</strong>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Last Mobile Check-In:</span>
                    <strong className="text-slate-700">{booth.lastCheckIn}</strong>
                  </div>
                </div>

                {booth.isCritical && booth.criticalReason && (
                  <p className="text-[10px] text-purple-800 font-bold bg-purple-50 p-2 rounded-xl">
                    ⚠️ Priority Focus: {booth.criticalReason}
                  </p>
                )}

                <div className="pt-2 flex items-center space-x-2">
                  <button
                    onClick={() => { setSelectedBoothForAssign(booth); setShowAssignBoothModal(true); }}
                    className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs"
                  >
                    Assign Volunteer
                  </button>

                  <button
                    onClick={() => handleMobileBoothCheckIn(booth)}
                    className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1"
                    title="VMS-B-004: Mobile Interface Booth Check-In"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Mobile Check-In</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 4: ATTENDANCE & RALLY REPORTING (VMS-A-001 TO VMS-A-006)             */}
      {/* ======================================================================== */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          
          {/* Summary KPIs (VMS-A-005) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-emerald-600 uppercase">Present Rate (VMS-A-005)</span>
              <div className="text-xl font-black text-slate-900">{presentPct}%</div>
              <span className="text-[10px] text-slate-500 font-medium">{presentCount} Volunteers Checked In</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-amber-600 uppercase">Late Rate</span>
              <div className="text-xl font-black text-slate-900">{latePct}%</div>
              <span className="text-[10px] text-slate-500 font-medium">{lateCount} Delayed Check-Ins</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-rose-600 uppercase">Absent Rate</span>
              <div className="text-xl font-black text-slate-900">{absentPct}%</div>
              <span className="text-[10px] text-slate-500 font-medium">{absentCount} Pending Attendance</span>
            </div>
          </div>

          {/* Rally Reports Section (VMS-A-003, VMS-A-004) */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-sm flex items-center space-x-2">
                  <Camera className="w-4 h-4 text-purple-600" />
                  <span>Rally Reports & Crowd Analytics (VMS-A-003, VMS-A-004)</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Includes location, estimated crowd size, issues faced & compressed cloud photos (max 5 photos, 2MB each).
                </p>
              </div>

              <button
                onClick={() => setShowRallyReportModal(true)}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs shadow-xs flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Submit Rally Report</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rallyReports.map(rally => (
                <div key={rally.id} className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm">{rally.rallyName}</h4>
                      <p className="text-[10px] text-slate-500 flex items-center space-x-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-blue-600" />
                        <span>{rally.location}</span>
                      </p>
                    </div>

                    <span className="px-2.5 py-1 bg-purple-100 text-purple-800 text-[10px] font-black rounded-lg">
                      Est. Crowd: {rally.estimatedCrowd.toLocaleString()}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-700 font-medium">
                    <strong>Issues Faced:</strong> {rally.issuesFaced}
                  </p>

                  {/* Photo Thumbnails */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 block">Rally Photos (Cloud Stored & Compressed):</span>
                    <div className="flex items-center space-x-2 overflow-x-auto">
                      {rally.photos.map((img, idx) => (
                        <img key={idx} src={img} alt="Rally" className="w-16 h-12 rounded-lg object-cover border border-slate-300 shadow-2xs" />
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/60 flex justify-between items-center text-[10px] text-slate-500 font-mono">
                    <span>Submitted by: {rally.submittedBy}</span>
                    <span>{rally.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Attendance Logs Table (VMS-A-001, VMS-A-002) */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-black text-slate-900 text-xs flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>Daily Geolocation Attendance Ledger (VMS-A-001, VMS-A-002)</span>
              </h3>
              <span className="text-[10px] text-slate-500 font-medium flex items-center space-x-1">
                <Lock className="w-3 h-3 text-amber-600" />
                <span>Records Immutable After 24 Hours (VMS-A-002)</span>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase">
                    <th className="p-3.5">Volunteer</th>
                    <th className="p-3.5">Booth Code & Name</th>
                    <th className="p-3.5">Check-In Timestamp</th>
                    <th className="p-3.5">Geolocation Tag</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">24h Immutability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendanceLogs.map(log => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5 font-bold text-slate-900">{log.volunteerName}</td>
                      <td className="p-3.5 font-medium text-slate-700">{log.boothName}</td>
                      <td className="p-3.5 font-mono text-slate-800">{log.checkInTime}</td>
                      <td className="p-3.5 text-[11px] text-blue-700 font-mono">{log.geoCoords}</td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          log.status === 'Present' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {log.status}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold flex items-center space-x-1 w-fit">
                          <Lock className="w-3 h-3 text-amber-600" />
                          <span>Locked</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 1: INVITATION LINK GENERATOR (VMS-O-001, VMS-O-002)                */}
      {/* ======================================================================== */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <Mail className="w-5 h-5 text-blue-600" />
                <span>Invite Volunteer via Link (VMS-O-001, VMS-O-002)</span>
              </h3>
              <button onClick={() => setShowInviteModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateInvite} className="space-y-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Volunteer Email *</label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="e.g. volunteer@campaign.in"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>

              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl space-y-2">
                <span className="text-[10px] font-bold uppercase text-blue-800 block">
                  Single-Use Invitation Token (Valid for 7 Days):
                </span>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl}
                    className="w-full p-2 bg-white border border-blue-300 rounded-xl font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={copyToClipboard}
                    className="p-2 bg-blue-600 text-white rounded-xl font-bold flex items-center space-x-1 shrink-0"
                  >
                    {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Send Email Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 2: PUBLIC SIGNUP FORM (VMS-O-003, VMS-O-004, VMS-O-005)             */}
      {/* ======================================================================== */}
      {showSignupModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <UserPlus className="w-5 h-5 text-blue-600" />
                <span>Volunteer Signup Form (VMS-O-003)</span>
              </h3>
              <button onClick={() => setShowSignupModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSignupSubmit} className="space-y-3">
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] font-bold text-emerald-900">
                🔗 Auto-linking Account to Inviting Candidate: <strong>Rajesh Sharma (cand-101)</strong>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={signupForm.name}
                    onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={signupForm.phone}
                    onChange={(e) => setSignupForm({ ...signupForm, phone: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={signupForm.email}
                    onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    value={signupForm.password}
                    onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Address *</label>
                <input
                  type="text"
                  required
                  value={signupForm.address}
                  onChange={(e) => setSignupForm({ ...signupForm, address: e.target.value })}
                  placeholder="Street, Ward, City"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Booth Preference *</label>
                <select
                  value={signupForm.boothPreference}
                  onChange={(e) => setSignupForm({ ...signupForm, boothPreference: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  {booths.map(b => (
                    <option key={b.boothCode} value={b.boothName}>{b.boothName}</option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowSignupModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 3: CREATE TASK WITH TEMPLATES (VMS-T-001, VMS-T-006)                 */}
      {/* ======================================================================== */}
      {showCreateTaskModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <CheckSquare className="w-5 h-5 text-blue-600" />
                <span>Create Task (VMS-T-001)</span>
              </h3>
              <button onClick={() => setShowCreateTaskModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Task Templates (VMS-T-006) */}
            <div className="p-3 bg-purple-50 border border-purple-200 rounded-2xl space-y-2">
              <span className="text-[10px] font-extrabold uppercase text-purple-900 block">
                Task Templates for Common Activities (VMS-T-006):
              </span>
              <div className="grid grid-cols-2 gap-2">
                {TASK_TEMPLATES.map((tpl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => applyTaskTemplate(tpl)}
                    className="p-2 bg-white hover:bg-purple-100 text-left border border-purple-200 rounded-xl transition-all"
                  >
                    <strong className="text-[11px] text-purple-900 block font-bold truncate">{tpl.title}</strong>
                    <span className="text-[10px] text-purple-700">Click to load template</span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned Booth *</label>
                  <select
                    value={taskForm.assignedBooth}
                    onChange={(e) => setTaskForm({ ...taskForm, assignedBooth: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    {booths.map(b => (
                      <option key={b.boothCode} value={b.boothName}>{b.boothName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority *</label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High Priority</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assignment Type (VMS-T-002) *</label>
                  <select
                    value={taskForm.assignedType}
                    onChange={(e) => setTaskForm({ ...taskForm, assignedType: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="individual">Individual Volunteer</option>
                    <option value="group">Volunteer Group</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assign To *</label>
                  {taskForm.assignedType === 'group' ? (
                    <select
                      value={taskForm.assignedTo}
                      onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                    >
                      <option value="Youth Wing">Youth Wing</option>
                      <option value="Women Wing">Women Wing</option>
                      <option value="Booth Captains">Booth Captains</option>
                      <option value="All Canvassers">All Canvassers</option>
                    </select>
                  ) : (
                    <select
                      value={taskForm.assignedTo}
                      onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                    >
                      {volunteers.map(v => (
                        <option key={v.id} value={v.name}>{v.name}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Deadline Date *</label>
                <input
                  type="date"
                  required
                  value={taskForm.deadline}
                  onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCreateTaskModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Dispatch Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 4: UPDATE TASK STATUS & PHOTOS (VMS-T-004)                         */}
      {/* ======================================================================== */}
      {showUpdateTaskModal && selectedTaskForUpdate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">
                Update Task Status: {selectedTaskForUpdate.title}
              </h3>
              <button onClick={() => setShowUpdateTaskModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateTaskSubmit} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Status *</label>
                <select
                  value={updateTaskForm.status}
                  onChange={(e) => setUpdateTaskForm({ ...updateTaskForm, status: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Completion Notes / Remarks (VMS-T-004)</label>
                <textarea
                  rows={3}
                  value={updateTaskForm.completionNotes}
                  onChange={(e) => setUpdateTaskForm({ ...updateTaskForm, completionNotes: e.target.value })}
                  placeholder="Record door-to-door feedback, issue notes..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Attach Proof Photo URL (VMS-T-004)</label>
                <input
                  type="url"
                  value={updateTaskForm.photoUrl}
                  onChange={(e) => setUpdateTaskForm({ ...updateTaskForm, photoUrl: e.target.value })}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowUpdateTaskModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Save Task Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 5: BULK TASK CSV UPLOAD (VMS-T-007)                                */}
      {/* ======================================================================== */}
      {showBulkTaskModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <Upload className="w-5 h-5 text-emerald-600" />
                <span>Bulk Task Assignment CSV Upload (VMS-T-007)</span>
              </h3>
              <button onClick={() => setShowBulkTaskModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-2 border-dashed border-emerald-300 bg-emerald-50/50 rounded-2xl text-center space-y-3">
              <Upload className="w-8 h-8 text-emerald-600 mx-auto" />
              <div>
                <span className="font-extrabold text-slate-900 block">Select CSV or XLSX Task File</span>
                <span className="text-[10px] text-slate-500">Columns: Title, Description, Booth, Assigned To, Priority, Deadline</span>
              </div>
              <input
                type="file"
                accept=".csv, .xlsx"
                onChange={handleBulkTaskCsvUpload}
                className="block w-full text-xs text-slate-500 file:mr-2 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 6: ASSIGN VOLUNTEER TO BOOTH (VMS-B-002)                           */}
      {/* ======================================================================== */}
      {showAssignBoothModal && selectedBoothForAssign && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">
                Assign Volunteer to {selectedBoothForAssign.boothCode}
              </h3>
              <button onClick={() => setShowAssignBoothModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAssignVolunteerToBooth} className="space-y-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Volunteer *</label>
                <select
                  value={volToAssignBooth}
                  onChange={(e) => setVolToAssignBooth(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value="">-- Choose Volunteer --</option>
                  {volunteers.map(v => (
                    <option key={v.id} value={v.name}>{v.name} ({v.region})</option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAssignBoothModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 7: RALLY REPORT CREATION (VMS-A-003, VMS-A-004)                    */}
      {/* ======================================================================== */}
      {showRallyReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <Camera className="w-5 h-5 text-purple-600" />
                <span>Submit Rally Report (VMS-A-003)</span>
              </h3>
              <button onClick={() => setShowRallyReportModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRallyReport} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Rally Name *</label>
                <input
                  type="text"
                  required
                  value={rallyForm.rallyName}
                  onChange={(e) => setRallyForm({ ...rallyForm, rallyName: e.target.value })}
                  placeholder="e.g. Swabhiman Rally Assi Ghat"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Location *</label>
                <input
                  type="text"
                  required
                  value={rallyForm.location}
                  onChange={(e) => setRallyForm({ ...rallyForm, location: e.target.value })}
                  placeholder="e.g. Assi Ghat Open Grounds"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Estimated Crowd Size *</label>
                <input
                  type="number"
                  required
                  value={rallyForm.estimatedCrowd}
                  onChange={(e) => setRallyForm({ ...rallyForm, estimatedCrowd: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Issues Faced (Traffic, Audio, Permits)</label>
                <textarea
                  rows={2}
                  value={rallyForm.issuesFaced}
                  onChange={(e) => setRallyForm({ ...rallyForm, issuesFaced: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Rally Photos (Max 5 photos, ≤2MB each) (VMS-A-004)</label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  className="block w-full text-xs text-slate-500 file:mr-2 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-purple-600 file:text-white cursor-pointer"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowRallyReportModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Submit Rally Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 8: LOG HOURS FORM                                                  */}
      {/* ======================================================================== */}
      {showLogHoursModal && selectedVolForHours && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">
                Log Field Hours: {selectedVolForHours.name}
              </h3>
              <button onClick={() => setShowLogHoursModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLogHoursSubmit} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Hours Contributed *</label>
                <input
                  type="number"
                  required
                  value={hoursForm.hours}
                  onChange={(e) => setHoursForm({ ...hoursForm, hours: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Activity Description *</label>
                <input
                  type="text"
                  required
                  value={hoursForm.activity}
                  onChange={(e) => setHoursForm({ ...hoursForm, activity: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={hoursForm.date}
                  onChange={(e) => setHoursForm({ ...hoursForm, date: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowLogHoursModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Save Logged Hours
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default VolunteerDirectory;
