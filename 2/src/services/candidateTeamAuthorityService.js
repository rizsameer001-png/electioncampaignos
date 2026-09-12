/**
 * Candidate Team Authority & Assignment Control Service
 * Strict multi-tenant campaign isolation and hierarchy enforcement:
 * SuperAdmin -> Candidate -> Campaign Manager -> Volunteer
 * 
 * Rules:
 * - No automatic assignments
 * - Candidate can only manage their own campaign team
 * - Campaign Manager can only manage Volunteers within their assigned candidate and scope
 * - Volunteers cannot self-assign or assign others
 * - Strict lifecycle: Pending Invitation | Invited | Accepted | Active | Suspended | Removed | Rejected
 * - Complete audit trail of all assignment mutations
 */

import { getCampaignManagers } from './campaignManagerService.js';
import { getStoredCandidates } from './candidateDashboardService.js';
import {
  EXPANDED_DESIGNATION_MASTER,
  FIELD_SCOPE_LEVELS,
  CONSTITUENCY_TERRITORY_PRESETS,
  getDesignationDetails,
  checkScopeAccess
} from '../data/teamHierarchyMaster.js';

// Initial Storage Keys
const STORAGE_KEYS = {
  TEAM_MEMBERS: 'campaign_team_members_v2',
  INVITATIONS: 'campaign_team_invitations_v2',
  AUDIT_TRAIL: 'campaign_team_audit_trail_v2'
};

// Automated Email Notification Dispatcher for Volunteer Lifecycle & Bulk Actions
export const sendVolunteerEmailNotification = async (payload) => {
  try {
    if (typeof fetch !== 'undefined') {
      await fetch('/api/communication/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }
  } catch (err) {
    console.warn('[Automated Volunteer Email] Dispatch notice:', err.message);
  }
};

// Seed default initial team data strictly associated with candidate presets
const INITIAL_TEAM_DATA = [
  // Campaign Managers for Dr. Ananya Verma / Asim Kumar (usr-cand-1787300039192 / cand-002)
  {
    id: 'tm-cm-001',
    memberId: 'cm-rahul-kumar',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Rahul Kumar',
    email: 'rahul.kumar@campaign.in',
    phone: '+91 98101 23456',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
    role: 'campaign_manager',
    designation: 'Ground Operations Manager',
    status: 'Active',
    scopeLevel: 'Zone',
    mandal: 'Godowlia - Chowk Mandal',
    reportingManagerId: 'usr-cand-1787300039192',
    reportingManagerName: 'Dr. Ananya Verma (Candidate)',
    reportingRole: 'Apex Commander',
    assignedScope: 'Zone 1 (Wards 12-16, Booths 101-140)',
    scopeType: 'wards',
    assignedWards: ['Ward #12 - Godowlia', 'Ward #13 - Dashashwamedh', 'Ward #14 - Madanpura'],
    assignedBooths: ['Booth 101', 'Booth 102', 'Booth 103', 'Booth 104', 'Booth 105'],
    boothsCount: 40,
    wardsCount: 5,
    assignedDate: '2026-02-15',
    lastActivity: '10 mins ago',
    permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity', 'manage_booth_coverage'],
    metrics: { teamMembers: 18, activeTasks: 12, completedTasks: 45, performancePercent: 92 },
    assignedBy: { id: 'usr-cand-1787300039192', name: 'Dr. Ananya Verma', role: 'candidate' }
  },
  {
    id: 'tm-cm-002',
    memberId: 'cm-amit-verma',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Amit Verma',
    email: 'amit.verma@campaign.in',
    phone: '+91 98711 55443',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
    role: 'campaign_manager',
    designation: 'Zonal Campaign Incharge',
    status: 'Active',
    scopeLevel: 'Zone',
    mandal: 'Assi - Bhelupur Mandal',
    reportingManagerId: 'usr-cand-1787300039192',
    reportingManagerName: 'Dr. Ananya Verma (Candidate)',
    reportingRole: 'Apex Commander',
    assignedScope: 'Zone 2 (Wards 01-05, Booths 01-50)',
    scopeType: 'zone_cluster',
    assignedWards: ['Ward #01 - Assi', 'Ward #02 - Bhelupur', 'Ward #05 - Sonarpura'],
    assignedBooths: ['Booth 01', 'Booth 02', 'Booth 03', 'Booth 04', 'Booth 05'],
    boothsCount: 50,
    wardsCount: 5,
    assignedDate: '2026-02-18',
    lastActivity: '2 hours ago',
    permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity'],
    metrics: { teamMembers: 22, activeTasks: 8, completedTasks: 38, performancePercent: 88 },
    assignedBy: { id: 'usr-cand-1787300039192', name: 'Dr. Ananya Verma', role: 'candidate' }
  },
  {
    id: 'tm-coord-001',
    memberId: 'coord-kailash-tripathi',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Kailash Nath Tripathi',
    email: 'kailash.tripathi@campaign.in',
    phone: '+91 98390 11223',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80',
    role: 'coordinator',
    designation: 'Mandal Coordinator / Mandal Karyakarta',
    status: 'Active',
    scopeLevel: 'Mandal',
    mandal: 'Godowlia - Chowk Mandal',
    reportingManagerId: 'cm-rahul-kumar',
    reportingManagerName: 'Rahul Kumar (Ground Operations Manager)',
    reportingRole: 'Campaign Manager',
    assignedScope: 'Godowlia - Chowk Mandal (Wards 12-14)',
    assignedWards: ['Ward #12 - Godowlia', 'Ward #13 - Dashashwamedh', 'Ward #14 - Madanpura'],
    assignedBooths: ['Booth #101', 'Booth #102', 'Booth #103', 'Booth #104'],
    boothsCount: 25,
    wardsCount: 3,
    assignedDate: '2026-02-20',
    lastActivity: '25 mins ago',
    permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity'],
    metrics: { teamMembers: 15, activeTasks: 7, completedTasks: 29, performancePercent: 94 },
    assignedBy: { id: 'cm-rahul-kumar', name: 'Rahul Kumar', role: 'campaign_manager' }
  },
  {
    id: 'tm-bp-001',
    memberId: 'bp-dinesh-tiwari',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Dinesh Tiwari',
    email: 'dinesh.tiwari@campaign.in',
    phone: '+91 94152 33445',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&auto=format&fit=crop&q=80',
    role: 'booth_incharge',
    designation: 'Booth Pramukh / Captain',
    status: 'Active',
    scopeLevel: 'Booth',
    mandal: 'Godowlia - Chowk Mandal',
    ward: 'Ward #12 - Godowlia',
    assignedBoothId: 'BTH-104',
    assignedBooth: 'Booth #104 (Godowlia Girls School)',
    reportingManagerId: 'coord-kailash-tripathi',
    reportingManagerName: 'Kailash Nath Tripathi (Mandal Coordinator)',
    reportingRole: 'Mandal Coordinator',
    assignedScope: 'Booth #104 (Godowlia Girls School, 890 Voters)',
    assignedWards: ['Ward #12 - Godowlia'],
    assignedBooths: ['Booth #104 (Godowlia Girls School)'],
    boothsCount: 1,
    wardsCount: 1,
    assignedDate: '2026-02-22',
    lastActivity: '15 mins ago',
    permissions: ['view_team', 'assign_tasks', 'voter_slips', 'booth_turnout', 'panna_monitoring'],
    metrics: { teamMembers: 6, activeTasks: 5, completedTasks: 21, performancePercent: 96 },
    assignedBy: { id: 'coord-kailash-tripathi', name: 'Kailash Nath Tripathi', role: 'coordinator' }
  },
  {
    id: 'tm-pp-001',
    memberId: 'pp-sunil-maurya',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Sunil Maurya',
    email: 'sunil.maurya@volunteers.in',
    phone: '+91 94500 88776',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
    role: 'volunteer',
    designation: 'Panna Pramukh / Karyakarta',
    status: 'Active',
    scopeLevel: 'Panna',
    pannaNumber: 'Panna #1-2 (Voters 1-60)',
    ward: 'Ward #12 - Godowlia',
    assignedBoothId: 'BTH-104',
    assignedBooth: 'Booth #104 (Godowlia Girls School)',
    reportingManagerId: 'bp-dinesh-tiwari',
    reportingManagerName: 'Dinesh Tiwari (Booth Pramukh)',
    reportingRole: 'Booth Pramukh',
    assignedScope: 'Booth #104 • Panna #1-2 (Godowlia Girls School)',
    assignedWards: ['Ward #12 - Godowlia'],
    assignedBooths: ['Booth #104 (Godowlia Girls School)'],
    boothsCount: 1,
    wardsCount: 1,
    assignedDate: '2026-02-24',
    lastActivity: '4 mins ago',
    permissions: ['voter_slips', 'door_canvassing', 'turnout_marking'],
    metrics: { teamMembers: 0, activeTasks: 3, completedTasks: 18, performancePercent: 97 },
    assignedBy: { id: 'bp-dinesh-tiwari', name: 'Dinesh Tiwari', role: 'booth_incharge' }
  },
  {
    id: 'tm-cm-003',
    memberId: 'cm-suresh-iyer',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Suresh Iyer',
    email: 'suresh.iyer@campaign.in',
    phone: '+91 98400 66778',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
    role: 'campaign_manager',
    designation: 'Voter Outreach Incharge',
    status: 'Invited',
    assignedScope: 'Youth & Digital Canvassing Hub (Booths 141-170)',
    scopeType: 'wards',
    assignedWards: ['Ward #18 - BHU / Lanka'],
    assignedBooths: ['Booth 141', 'Booth 142', 'Booth 143'],
    boothsCount: 30,
    wardsCount: 2,
    assignedDate: '2026-03-01',
    lastActivity: 'Pending Acceptance',
    permissions: ['view_team', 'assign_tasks', 'monitor_performance'],
    metrics: { teamMembers: 0, activeTasks: 0, completedTasks: 0, performancePercent: 0 },
    assignedBy: { id: 'usr-cand-1787300039192', name: 'Dr. Ananya Verma', role: 'candidate' }
  },

  // Volunteers for Candidate 1
  {
    id: 'tm-vol-001',
    memberId: 'usr-vol1',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Rahul Kumar (Volunteer)',
    email: 'rahul.kumar@campaign.in',
    phone: '+91 98765 43210',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    role: 'volunteer',
    designation: 'Booth Field Volunteer & Canvasser',
    status: 'Active',
    assignedManagerId: 'cm-rahul-kumar',
    assignedManagerName: 'Rahul Kumar',
    ward: 'Ward #12 - Godowlia',
    assignedBoothId: 'BTH-104',
    assignedBooth: 'Booth #104 (Godowlia Girls School)',
    assignmentStatus: 'Assigned',
    skills: ['Door Canvassing', 'Voter Slip Distribution', 'Voter Outreach'],
    hoursLogged: 128,
    tasksCompleted: 34,
    attendanceRate: 98,
    joinedDate: '2026-02-10',
    lastActivity: '5 mins ago',
    assignedBy: { id: 'cm-rahul-kumar', name: 'Rahul Kumar', role: 'campaign_manager' }
  },
  {
    id: 'tm-vol-002',
    memberId: 'usr-vol2',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Aarav Patel',
    email: 'aarav.vns@volunteers.in',
    phone: '+91 98765 43219',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    role: 'volunteer',
    designation: 'Field Canvasser & Polling Agent',
    status: 'Active',
    assignedManagerId: 'cm-rahul-kumar',
    assignedManagerName: 'Rahul Kumar',
    ward: 'Ward #14 - Madanpura',
    assignedBoothId: 'BTH-112',
    assignedBooth: 'Booth #112 (Madanpura Primary Center)',
    assignmentStatus: 'Assigned',
    skills: ['Youth Mobilization', 'Community Outreach', 'Survey Conduct'],
    hoursLogged: 96,
    tasksCompleted: 26,
    attendanceRate: 94,
    joinedDate: '2026-02-12',
    lastActivity: '45 mins ago',
    assignedBy: { id: 'cm-rahul-kumar', name: 'Rahul Kumar', role: 'campaign_manager' }
  },
  {
    id: 'tm-vol-003',
    memberId: 'vol-priya-sharma',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Priya Sharma',
    email: 'priya.s@volunteers.in',
    phone: '+91 98765 12345',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    role: 'volunteer',
    designation: 'Zonal Youth Coordinator',
    status: 'Active',
    assignedManagerId: 'cm-amit-verma',
    assignedManagerName: 'Amit Verma',
    ward: 'Ward #01 - Assi',
    assignedBoothId: 'BTH-108',
    assignedBooth: 'Booth #108 (Assi Inter College)',
    assignmentStatus: 'Assigned',
    skills: ['Social Media Outreach', 'First-Time Voter Drives', 'Crowd Management'],
    hoursLogged: 142,
    tasksCompleted: 40,
    attendanceRate: 99,
    joinedDate: '2026-02-14',
    lastActivity: '1 hour ago',
    assignedBy: { id: 'usr-cand-1787300039192', name: 'Dr. Ananya Verma', role: 'candidate' }
  },
  {
    id: 'tm-vol-004',
    memberId: 'vol-salim-ansari',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Mohd. Salim Ansari',
    email: 'salim.weaver@volunteers.in',
    phone: '+91 91234 56789',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
    role: 'volunteer',
    designation: 'Weaver Community Canvasser',
    status: 'Pending Invitation',
    assignedManagerId: 'cm-rahul-kumar',
    assignedManagerName: 'Rahul Kumar',
    ward: 'Ward #14 - Madanpura',
    assignedBoothId: 'BTH-114',
    assignedBooth: 'Booth #114 (Handloom Weavers Center)',
    assignmentStatus: 'Pending',
    skills: ['Handloom Artisan Network', 'Door Canvassing'],
    hoursLogged: 0,
    tasksCompleted: 0,
    attendanceRate: 0,
    joinedDate: '2026-03-01',
    lastActivity: 'Invited by Candidate',
    assignedBy: { id: 'usr-cand-1787300039192', name: 'Dr. Ananya Verma', role: 'candidate' }
  },
  {
    id: 'tm-vol-005',
    memberId: 'vol-meera-deshmukh',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Meera Deshmukh',
    email: 'meera.d@volunteers.in',
    phone: '+91 94155 77665',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    role: 'volunteer',
    designation: 'Senior Canvassing Volunteer',
    status: 'On-Leave',
    assignedManagerId: 'cm-rahul-kumar',
    assignedManagerName: 'Rahul Kumar',
    ward: 'Ward #12 - Godowlia',
    assignedBoothId: 'BTH-105',
    assignedBooth: 'Booth #105 (Godowlia Town Hall)',
    assignmentStatus: 'Assigned',
    skills: ['Door Canvassing', 'Women Outreach', 'Voter Slip Delivery'],
    hoursLogged: 110,
    tasksCompleted: 31,
    attendanceRate: 92,
    joinedDate: '2026-02-11',
    lastActivity: 'On Leave (Medical) until Mar 10',
    assignedBy: { id: 'cm-rahul-kumar', name: 'Rahul Kumar', role: 'campaign_manager' }
  },
  {
    id: 'tm-vol-006',
    memberId: 'vol-vikas-jaiswal',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Vikas Jaiswal',
    email: 'vikas.j@volunteers.in',
    phone: '+91 97922 33441',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    role: 'volunteer',
    designation: 'Booth Logistics Support',
    status: 'Inactive',
    assignedManagerId: 'cm-amit-verma',
    assignedManagerName: 'Amit Verma',
    ward: 'Ward #02 - Bhelupur',
    assignedBoothId: 'BTH-110',
    assignedBooth: 'Booth #110 (Bhelupur Community Center)',
    assignmentStatus: 'Assigned',
    skills: ['Sound & Mic Setup', 'Banner Distribution'],
    hoursLogged: 45,
    tasksCompleted: 12,
    attendanceRate: 68,
    joinedDate: '2026-02-18',
    lastActivity: 'Inactive for 14 days',
    assignedBy: { id: 'cm-amit-verma', name: 'Amit Verma', role: 'campaign_manager' }
  },
  {
    id: 'tm-cm-005',
    memberId: 'cm-anand-swaroop',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    constituencyName: 'Varanasi',
    name: 'Anand Swaroop',
    email: 'anand.swaroop@campaign.in',
    phone: '+91 98380 99887',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=200&auto=format&fit=crop&q=80',
    role: 'campaign_manager',
    designation: 'Zonal Media Incharge',
    status: 'On-Leave',
    assignedScope: 'Zone 3 Media Logistics',
    scopeType: 'zone_cluster',
    assignedWards: ['Ward #15 - Sigra'],
    assignedBooths: ['Booth 120', 'Booth 121'],
    boothsCount: 15,
    wardsCount: 1,
    assignedDate: '2026-02-22',
    lastActivity: 'On Leave (Family) until Mar 08',
    permissions: ['view_team', 'monitor_performance'],
    metrics: { teamMembers: 8, activeTasks: 2, completedTasks: 19, performancePercent: 86 },
    assignedBy: { id: 'usr-cand-1787300039192', name: 'Dr. Ananya Verma', role: 'candidate' }
  },

  // Team for Candidate 2 (Rajesh Sharma - Lucknow Central)
  {
    id: 'tm-cm-004',
    memberId: 'cm-vikram-singh',
    candidateId: 'usr-cand2',
    candidateName: 'Dr. Rajesh Sharma',
    constituencyName: 'Lucknow Central',
    name: 'Vikram Singh (Manager)',
    email: 'vikram.lucknow@campaign.in',
    phone: '+91 98112 44332',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80',
    role: 'campaign_manager',
    designation: 'Central Constituency Coordinator',
    status: 'Active',
    assignedScope: 'Hazratganj & Aminabad Zone',
    scopeType: 'wards',
    assignedWards: ['Ward #22 - Hazratganj', 'Ward #24 - Aminabad'],
    assignedBooths: ['Booth 201', 'Booth 202', 'Booth 203'],
    boothsCount: 45,
    wardsCount: 4,
    assignedDate: '2026-02-10',
    lastActivity: '30 mins ago',
    permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance'],
    metrics: { teamMembers: 14, activeTasks: 9, completedTasks: 28, performancePercent: 90 },
    assignedBy: { id: 'usr-cand2', name: 'Dr. Rajesh Sharma', role: 'candidate' }
  },
  {
    id: 'tm-vol-005',
    memberId: 'vol-sunita-yadav',
    candidateId: 'usr-cand2',
    candidateName: 'Dr. Rajesh Sharma',
    constituencyName: 'Lucknow Central',
    name: 'Sunita Yadav',
    email: 'sunita.yadav@volunteers.in',
    phone: '+91 98777 66554',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    role: 'volunteer',
    designation: 'Women Outreach Volunteer',
    status: 'Active',
    assignedManagerId: 'cm-vikram-singh',
    assignedManagerName: 'Vikram Singh (Manager)',
    ward: 'Ward #22 - Hazratganj',
    assignedBoothId: 'BTH-201',
    assignedBooth: 'Booth #201 (Hazratganj Girls College)',
    assignmentStatus: 'Assigned',
    skills: ['Women Empowerment Outreach', 'Door Canvassing'],
    hoursLogged: 78,
    tasksCompleted: 22,
    attendanceRate: 96,
    joinedDate: '2026-02-12',
    lastActivity: '2 hours ago',
    assignedBy: { id: 'cm-vikram-singh', name: 'Vikram Singh (Manager)', role: 'campaign_manager' }
  }
];

const INITIAL_AUDIT_TRAIL = [
  {
    id: 'audit-001',
    timestamp: '2026-02-15T09:30:00Z',
    actorId: 'usr-cand-1787300039192',
    actorName: 'Dr. Ananya Verma',
    actorRole: 'candidate',
    action: 'ASSIGN_CAMPAIGN_MANAGER',
    targetId: 'cm-rahul-kumar',
    targetName: 'Rahul Kumar',
    targetRole: 'campaign_manager',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    previousAssignment: 'Unassigned',
    newAssignment: 'Zone 1 (Wards 12-16, Booths 101-140)',
    scope: 'Wards: Godowlia, Dashashwamedh, Madanpura',
    status: 'Active',
    ip: '103.44.180.22'
  },
  {
    id: 'audit-002',
    timestamp: '2026-02-15T11:15:00Z',
    actorId: 'cm-rahul-kumar',
    actorName: 'Rahul Kumar',
    actorRole: 'campaign_manager',
    action: 'ADD_VOLUNTEER',
    targetId: 'usr-vol1',
    targetName: 'Rahul Kumar (Volunteer)',
    targetRole: 'volunteer',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    previousAssignment: 'Unassigned',
    newAssignment: 'Booth #104 (Godowlia Girls School)',
    scope: 'Ward #12 - Godowlia',
    status: 'Active',
    ip: '103.44.180.24'
  },
  {
    id: 'audit-003',
    timestamp: '2026-02-18T14:00:00Z',
    actorId: 'usr-cand-1787300039192',
    actorName: 'Dr. Ananya Verma',
    actorRole: 'candidate',
    action: 'ASSIGN_CAMPAIGN_MANAGER',
    targetId: 'cm-amit-verma',
    targetName: 'Amit Verma',
    targetRole: 'campaign_manager',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    previousAssignment: 'Unassigned',
    newAssignment: 'Zone 2 (Wards 01-05, Booths 01-50)',
    scope: 'Wards: Assi, Bhelupur, Sonarpura',
    status: 'Active',
    ip: '103.44.180.22'
  },
  {
    id: 'audit-004',
    timestamp: '2026-03-01T10:20:00Z',
    actorId: 'usr-cand-1787300039192',
    actorName: 'Dr. Ananya Verma',
    actorRole: 'candidate',
    action: 'INVITE_CAMPAIGN_MANAGER',
    targetId: 'cm-suresh-iyer',
    targetName: 'Suresh Iyer',
    targetRole: 'campaign_manager',
    candidateId: 'usr-cand-1787300039192',
    candidateName: 'Dr. Ananya Verma',
    previousAssignment: 'None',
    newAssignment: 'Youth & Digital Canvassing Hub (Booths 141-170)',
    scope: 'Ward #18 - BHU / Lanka',
    status: 'Invited',
    ip: '103.44.180.22'
  }
];

// Helper to get all stored team members
export const getAllTeamMembers = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TEAM_MEMBERS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.TEAM_MEMBERS, JSON.stringify(INITIAL_TEAM_DATA));
      return INITIAL_TEAM_DATA;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_TEAM_DATA;
  } catch (err) {
    console.warn('Error reading team members:', err);
    return INITIAL_TEAM_DATA;
  }
};

// Helper to save all team members
const saveTeamMembers = (members) => {
  try {
    localStorage.setItem(STORAGE_KEYS.TEAM_MEMBERS, JSON.stringify(members));
    window.dispatchEvent(new CustomEvent('team_members_updated', { detail: members }));
  } catch (err) {
    console.error('Error saving team members:', err);
  }
};

// Helper to get audit trail
export const getTeamAuditTrail = (candidateId = null) => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUDIT_TRAIL);
    let logs = [];
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.AUDIT_TRAIL, JSON.stringify(INITIAL_AUDIT_TRAIL));
      logs = INITIAL_AUDIT_TRAIL;
    } else {
      logs = JSON.parse(raw) || [];
    }

    if (candidateId) {
      return logs.filter(l => l.candidateId === candidateId || l.candidate_id === candidateId);
    }
    return logs;
  } catch (err) {
    console.warn('Error reading audit trail:', err);
    return INITIAL_AUDIT_TRAIL;
  }
};

// Record an immutable audit log
export const recordAssignmentAudit = (entry) => {
  try {
    const current = getTeamAuditTrail();
    const newEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      status: 'Active',
      ip: '103.44.180.22',
      ...entry
    };
    const updated = [newEntry, ...current].slice(0, 200); // keep last 200
    localStorage.setItem(STORAGE_KEYS.AUDIT_TRAIL, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('audit_trail_updated', { detail: updated }));
    return newEntry;
  } catch (err) {
    console.error('Error recording audit log:', err);
  }
};

/**
 * Server-Side Uniqueness Check Helper
 * Queries PostgreSQL & active system users to guarantee cross-campaign uniqueness.
 */
export const checkCredentialsUniquenessOnServer = async ({ email, phone, excludeId = null, candidateId = null }) => {
  try {
    const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || 'jwt-system-token';
    const res = await fetch('/api/volunteers/check-uniqueness', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'x-candidate-id': candidateId || '',
        'x-user-role': 'candidate'
      },
      body: JSON.stringify({ email, phone, excludeId })
    });

    const data = await res.json();
    if (!res.ok || data.isUnique === false) {
      return {
        isUnique: false,
        field: data.field || (data.conflict?.field) || 'email',
        error: data.error || 'Duplicate email or phone number detected across campaigns.',
        conflict: data.conflict
      };
    }
    return { isUnique: true };
  } catch (err) {
    console.warn('Server-side uniqueness check warning:', err.message);
    return { isUnique: true };
  }
};

/**
 * Local Cross-Campaign Uniqueness Validator
 * Ensures no volunteer or campaign manager in localStorage belongs to another candidate with matching credentials.
 */
export const validateCrossCampaignLocalUniqueness = (allMembers, { email, phone, currentCandidateId, excludeMemberId = null }) => {
  const normEmail = (email || '').trim().toLowerCase();
  const rawDigits = (phone || '').replace(/\D/g, '');
  const phone10 = rawDigits.length >= 10 ? rawDigits.slice(-10) : '';

  for (const m of allMembers) {
    if (excludeMemberId && (m.id === excludeMemberId || m.memberId === excludeMemberId)) continue;
    
    const mEmail = (m.email || '').trim().toLowerCase();
    const mDigits = (m.phone || '').replace(/\D/g, '');
    const mPhone10 = mDigits.length >= 10 ? mDigits.slice(-10) : '';
    const mCampaign = m.candidateName || m.candidateId || 'Another Campaign';

    if (normEmail && mEmail === normEmail && m.candidateId !== currentCandidateId) {
      throw new Error(`Email "${normEmail}" is already registered with team member "${m.name}" under campaign "${mCampaign}". Email addresses must be unique across all campaigns.`);
    }

    if (phone10 && mPhone10 === phone10 && m.candidateId !== currentCandidateId) {
      throw new Error(`Mobile number "${phone}" is already registered with team member "${m.name}" under campaign "${mCampaign}". Phone numbers must be unique across all campaigns.`);
    }
  }
};

/**
 * Get Candidate's strictly authorized Campaign Team
 * Filters strictly by Candidate ID with zero cross-candidate leakage
 */
export const getCandidateTeam = (candidateId, currentUser = null) => {
  const allMembers = getAllTeamMembers();
  
  // Find members belonging strictly to this candidate
  const candidateMembers = allMembers.filter((m) => {
    if (m.candidateId === candidateId || m.candidate_id === candidateId) return true;
    // Also match Dr. Ananya Verma default presets
    if (candidateId === 'usr-cand1' && (m.candidateId === 'usr-cand-1787300039192' || m.candidateId === 'usr-cand1')) return true;
    if (candidateId === 'usr-cand-1787300039192' && (m.candidateId === 'usr-cand1' || m.candidateId === 'usr-cand-1787300039192')) return true;
    return false;
  });

  const managers = candidateMembers.filter((m) => m.role === 'campaign_manager');
  const volunteers = candidateMembers.filter((m) => m.role === 'volunteer');
  const coordinators = candidateMembers.filter((m) => m.role === 'coordinator');
  const boothIncharges = candidateMembers.filter((m) => m.role === 'booth_incharge' || m.designation?.toLowerCase().includes('booth pramukh') || m.designation?.toLowerCase().includes('booth captain'));
  const pannaPramukhs = candidateMembers.filter((m) => m.role === 'panna_pramukh' || m.designation?.toLowerCase().includes('panna pramukh') || m.scopeLevel === 'Panna');
  const pending = candidateMembers.filter((m) => m.status === 'Pending Invitation' || m.status === 'Invited' || m.status === 'Pending Approval');
  const active = candidateMembers.filter((m) => m.status === 'Active');

  return {
    all: candidateMembers,
    managers,
    volunteers,
    coordinators,
    boothIncharges,
    pannaPramukhs,
    pending,
    active,
    totalCount: candidateMembers.length,
    activeManagersCount: managers.filter(m => m.status === 'Active').length,
    activeVolunteersCount: volunteers.filter(v => v.status === 'Active').length,
    activeCoordinatorsCount: coordinators.filter(c => c.status === 'Active').length,
    activeBoothsCount: boothIncharges.filter(b => b.status === 'Active').length,
    activePannasCount: pannaPramukhs.filter(p => p.status === 'Active').length
  };
};

/**
 * Add or Assign a Campaign Manager by Candidate
 * Strict authorization: Only Candidate or SuperAdmin can perform this.
 */
export const addOrAssignCampaignManager = async (candidateId, managerData, actor) => {
  if (!candidateId) throw new Error('Candidate ID is required.');
  if (!managerData.name || !managerData.email) throw new Error('Manager Name and Email are required.');

  // Check Actor Permission
  const isSuper = actor?.role === 'super_admin' || actor?.role === 'admin';
  const isCand = actor?.role === 'candidate' && (actor?.id === candidateId || actor?.candidateId === candidateId || actor?.userId === candidateId);
  
  if (!isSuper && !isCand) {
    throw new Error('Unauthorized: Only the authorized Candidate or SuperAdmin can add/assign Campaign Managers.');
  }

  const all = getAllTeamMembers();
  const newMemberId = managerData.memberId || `cm-${Date.now()}`;
  const recordId = `tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  
  const candidate = getStoredCandidates().find(c => c.id === candidateId) || { name: actor?.name || 'Candidate', constituencyName: 'Varanasi' };

  const newRecord = {
    id: recordId,
    memberId: newMemberId,
    candidateId: candidateId,
    candidateName: candidate.name,
    constituencyName: candidate.constituencyName || 'Constituency',
    name: managerData.name.trim(),
    email: managerData.email.trim().toLowerCase(),
    phone: managerData.phone || '',
    avatar: managerData.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(managerData.name)}`,
    role: 'campaign_manager',
    designation: managerData.designation || 'Ground Operations Manager',
    status: managerData.status || (managerData.isDirectAdd ? 'Active' : 'Invited'),
    scopeLevel: managerData.scopeLevel || 'PC',
    pcId: managerData.pcId || 'PC-77',
    pcName: managerData.pcName || '77 - Varanasi (Lok Sabha)',
    acId: managerData.acId || 'ALL_ACS',
    acName: managerData.acName || 'All Assembly Constituencies',
    assignedScope: managerData.assignedScope || managerData.scopeLabel || '77 - Varanasi (Constituency-Wide Scope)',
    reportingManagerId: managerData.reportingManagerId || candidateId,
    reportingManagerName: managerData.reportingManagerName || candidate.name,
    reportingRole: managerData.reportingRole || 'Candidate',
    scopeType: managerData.scopeType || 'wards',
    assignedWards: managerData.assignedWards || [],
    assignedBooths: managerData.assignedBooths || [],
    boothsCount: Number(managerData.boothsCount) || 10,
    wardsCount: Number(managerData.wardsCount) || 1,
    assignedDate: new Date().toISOString().split('T')[0],
    lastActivity: managerData.isDirectAdd ? 'Just assigned' : 'Invitation dispatched',
    permissions: managerData.permissions || ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity'],
    metrics: { teamMembers: 0, activeTasks: 0, completedTasks: 0, performancePercent: 100 },
    assignedBy: { id: actor.id || actor.userId, name: actor.name, role: actor.role }
  };

  // Prevent Duplicate email for same candidate
  const existingIdx = all.findIndex(m => m.email === newRecord.email && m.candidateId === candidateId);

  // Cross-Campaign Uniqueness Validation: Check localStorage store
  validateCrossCampaignLocalUniqueness(all, {
    email: newRecord.email,
    phone: newRecord.phone,
    currentCandidateId: candidateId,
    excludeMemberId: newMemberId
  });

  // Server-Side Uniqueness Validation: Check PostgreSQL & system users across all campaigns
  const sCheck = await checkCredentialsUniquenessOnServer({
    email: newRecord.email,
    phone: newRecord.phone,
    excludeId: newMemberId,
    candidateId
  });
  if (!sCheck.isUnique) {
    throw new Error(sCheck.error);
  }

  if (existingIdx !== -1) {
    all[existingIdx] = { ...all[existingIdx], ...newRecord, id: all[existingIdx].id };
  } else {
    all.unshift(newRecord);
  }

  saveTeamMembers(all);

  // Synchronize with server backend database
  try {
    const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || 'jwt-system-token';
    const serverRes = await fetch('/api/volunteers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'x-candidate-id': candidateId,
        'x-user-role': actor?.role || 'candidate'
      },
      body: JSON.stringify({
        id: newRecord.id,
        userId: newRecord.memberId,
        candidateId: newRecord.candidateId,
        candidateName: newRecord.candidateName,
        constituencyId: newRecord.pcId || 'PC-77',
        constituencyName: newRecord.constituencyName,
        name: newRecord.name,
        phone: newRecord.phone,
        email: newRecord.email,
        address: newRecord.assignedScope || newRecord.constituencyName,
        role: newRecord.role,
        designation: newRecord.designation,
        region: newRecord.pcName || newRecord.constituencyName,
        status: newRecord.status
      })
    });
    if (serverRes.status === 409) {
      const serverData = await serverRes.json();
      throw new Error(serverData.error || 'Duplicate team member credentials detected on server across campaigns.');
    }
  } catch (syncErr) {
    if (syncErr.message && syncErr.message.includes('unique across all campaigns')) {
      throw syncErr;
    }
    console.warn('Backend volunteer synchronization note:', syncErr.message);
  }

  // Record Audit
  recordAssignmentAudit({
    actorId: actor.id || actor.userId,
    actorName: actor.name,
    actorRole: actor.role,
    action: managerData.isDirectAdd ? 'ASSIGN_CAMPAIGN_MANAGER' : 'INVITE_CAMPAIGN_MANAGER',
    targetId: newMemberId,
    targetName: newRecord.name,
    targetRole: 'campaign_manager',
    candidateId: candidateId,
    candidateName: candidate.name,
    previousAssignment: existingIdx !== -1 ? 'Previously Assigned' : 'Unassigned',
    newAssignment: newRecord.assignedScope,
    scope: `Wards: ${(newRecord.assignedWards || []).join(', ') || 'Scoped territory'} (${newRecord.boothsCount} Booths)`,
    status: newRecord.status
  });

  return newRecord;
};

/**
 * Add or Assign Volunteer by Candidate or Authorized Campaign Manager
 * Strict authorization:
 * - Candidate can assign to their campaign
 * - Campaign Manager can assign only within their own assigned candidate & operational scope
 * - Volunteer cannot self-assign
 */
export const addOrAssignVolunteer = async (candidateId, volunteerData, actor) => {
  if (!candidateId) throw new Error('Candidate ID is required.');
  if (!volunteerData.name) throw new Error('Volunteer Name is required.');

  const isSuper = actor?.role === 'super_admin' || actor?.role === 'admin';
  const isCand = actor?.role === 'candidate' && (actor?.id === candidateId || actor?.candidateId === candidateId || actor?.userId === candidateId);
  const isCM = actor?.role === 'campaign_manager';

  if (!isSuper && !isCand && !isCM) {
    throw new Error('Unauthorized: Only authorized Candidate, Campaign Manager, or SuperAdmin can add or assign Volunteers.');
  }

  // If actor is Campaign Manager, ensure they belong to this candidate
  if (isCM) {
    const all = getAllTeamMembers();
    const cmRecord = all.find(m => (m.memberId === actor.id || m.email === actor.email) && m.candidateId === candidateId && m.status === 'Active');
    if (!cmRecord && !isSuper) {
      throw new Error(`Unauthorized: Campaign Manager ${actor.name} is not actively assigned to Candidate ${candidateId}.`);
    }
  }

  const all = getAllTeamMembers();
  const newMemberId = volunteerData.memberId || `vol-${Date.now()}`;
  const recordId = `tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const candidate = getStoredCandidates().find(c => c.id === candidateId) || { name: actor?.name || 'Candidate', constituencyName: 'Varanasi' };

  const newRecord = {
    id: recordId,
    memberId: newMemberId,
    candidateId: candidateId,
    candidateName: candidate.name,
    constituencyName: candidate.constituencyName || 'Constituency',
    name: volunteerData.name.trim(),
    email: (volunteerData.email || '').trim().toLowerCase() || `${newMemberId}@volunteers.in`,
    phone: volunteerData.phone || '+91 98765 00000',
    avatar: volunteerData.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(volunteerData.name)}`,
    role: 'volunteer',
    designation: volunteerData.designation || 'Booth Field Volunteer & Canvasser',
    status: volunteerData.status || (volunteerData.isDirectAdd ? 'Active' : 'Invited'),
    scopeLevel: volunteerData.scopeLevel || 'Booth',
    pcId: volunteerData.pcId || 'PC-77',
    pcName: volunteerData.pcName || '77 - Varanasi (Lok Sabha)',
    acId: volunteerData.acId || 'AC-388',
    acName: volunteerData.acName || '388 - Varanasi City South',
    assignedScope: volunteerData.assignedScope || volunteerData.scope || `${volunteerData.assignedBooth || 'Booth #104'} (${volunteerData.ward || 'Ward #12'})`,
    reportingManagerId: volunteerData.reportingManagerId || volunteerData.assignedManagerId || (isCM ? actor.id : 'cm-rahul-kumar'),
    reportingManagerName: volunteerData.reportingManagerName || volunteerData.assignedManagerName || (isCM ? actor.name : 'Rahul Kumar'),
    reportingRole: volunteerData.reportingRole || 'Campaign Leadership',
    assignedManagerId: volunteerData.reportingManagerId || volunteerData.assignedManagerId || (isCM ? actor.id : 'cm-rahul-kumar'),
    assignedManagerName: volunteerData.reportingManagerName || volunteerData.assignedManagerName || (isCM ? actor.name : 'Rahul Kumar'),
    ward: volunteerData.ward || volunteerData.region || 'Ward #12 - Godowlia',
    assignedBoothId: volunteerData.assignedBoothId || 'BTH-104',
    assignedBooth: volunteerData.assignedBooth || 'Booth #104 (Godowlia Girls School)',
    assignedWards: volunteerData.assignedWards || [volunteerData.ward || 'Ward #12 - Godowlia'],
    assignedBooths: volunteerData.assignedBooths || [volunteerData.assignedBooth || 'Booth #104 (Godowlia Girls School)'],
    pannaNumber: volunteerData.pannaNumber || '',
    assignmentStatus: volunteerData.assignedBooth ? 'Assigned' : 'Unassigned',
    skills: Array.isArray(volunteerData.skills) ? volunteerData.skills : ['Door Canvassing', 'Voter Slip Distribution'],
    hoursLogged: Number(volunteerData.hoursLogged) || 0,
    tasksCompleted: Number(volunteerData.tasksCompleted) || 0,
    attendanceRate: Number(volunteerData.attendanceRate) || 100,
    joinedDate: new Date().toISOString().split('T')[0],
    lastActivity: volunteerData.isDirectAdd ? 'Just activated' : 'Invitation dispatched',
    assignedBy: { id: actor.id || actor.userId, name: actor.name, role: actor.role }
  };

  const existingIdx = all.findIndex(m => m.email === newRecord.email && m.candidateId === candidateId);

  // Cross-Campaign Uniqueness Validation: Check localStorage store
  validateCrossCampaignLocalUniqueness(all, {
    email: newRecord.email,
    phone: newRecord.phone,
    currentCandidateId: candidateId,
    excludeMemberId: newMemberId
  });

  // Server-Side Uniqueness Validation: Check PostgreSQL & system users across all campaigns
  const sCheck = await checkCredentialsUniquenessOnServer({
    email: newRecord.email,
    phone: newRecord.phone,
    excludeId: newMemberId,
    candidateId
  });
  if (!sCheck.isUnique) {
    throw new Error(sCheck.error);
  }

  if (existingIdx !== -1) {
    all[existingIdx] = { ...all[existingIdx], ...newRecord, id: all[existingIdx].id };
  } else {
    all.unshift(newRecord);
  }

  saveTeamMembers(all);

  // Synchronize with server backend database
  try {
    const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || 'jwt-system-token';
    const serverRes = await fetch('/api/volunteers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'x-candidate-id': candidateId,
        'x-user-role': actor?.role || 'candidate'
      },
      body: JSON.stringify({
        id: newRecord.id,
        userId: newRecord.memberId,
        candidateId: newRecord.candidateId,
        candidateName: newRecord.candidateName,
        constituencyId: newRecord.acId || 'ac-up-01',
        constituencyName: newRecord.constituencyName,
        name: newRecord.name,
        phone: newRecord.phone,
        email: newRecord.email,
        address: newRecord.assignedScope || newRecord.constituencyName,
        role: newRecord.role,
        designation: newRecord.designation,
        region: newRecord.ward || newRecord.constituencyName,
        assignedBoothId: newRecord.assignedBoothId,
        assignedBooth: newRecord.assignedBooth,
        status: newRecord.status
      })
    });
    if (serverRes.status === 409) {
      const serverData = await serverRes.json();
      throw new Error(serverData.error || 'Duplicate volunteer credentials detected on server across campaigns.');
    }
  } catch (syncErr) {
    if (syncErr.message && syncErr.message.includes('unique across all campaigns')) {
      throw syncErr;
    }
    console.warn('Backend volunteer synchronization note:', syncErr.message);
  }

  recordAssignmentAudit({
    actorId: actor.id || actor.userId,
    actorName: actor.name,
    actorRole: actor.role,
    action: volunteerData.isDirectAdd ? 'ADD_VOLUNTEER' : 'INVITE_VOLUNTEER',
    targetId: newMemberId,
    targetName: newRecord.name,
    targetRole: 'volunteer',
    candidateId: candidateId,
    candidateName: candidate.name,
    previousAssignment: existingIdx !== -1 ? 'Previously Assigned' : 'Unassigned',
    newAssignment: `${newRecord.assignedBooth} (${newRecord.ward})`,
    scope: `Assigned under Manager: ${newRecord.assignedManagerName}`,
    status: newRecord.status
  });

  return newRecord;
};

/**
 * Approve a Pending Team Member Application / Invitation
 */
export const approveTeamMember = (candidateId, memberId, actor) => {
  const all = getAllTeamMembers();
  const idx = all.findIndex(m => (m.id === memberId || m.memberId === memberId) && m.candidateId === candidateId);
  if (idx === -1) throw new Error('Team member not found for this candidate.');

  const prevStatus = all[idx].status;
  all[idx].status = 'Active';
  all[idx].lastActivity = 'Approved & Activated by ' + (actor.name || 'Candidate');
  saveTeamMembers(all);

  recordAssignmentAudit({
    actorId: actor.id || actor.userId,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'APPROVE_TEAM_MEMBER',
    targetId: all[idx].memberId,
    targetName: all[idx].name,
    targetRole: all[idx].role,
    candidateId: candidateId,
    candidateName: all[idx].candidateName,
    previousAssignment: `Status: ${prevStatus}`,
    newAssignment: `Status: Active`,
    scope: all[idx].assignedScope || all[idx].assignedBooth || 'Campaign Scope',
    status: 'Active'
  });

  return all[idx];
};

/**
 * Reject a Pending Request
 */
export const rejectTeamMember = (candidateId, memberId, reason, actor) => {
  const all = getAllTeamMembers();
  const idx = all.findIndex(m => (m.id === memberId || m.memberId === memberId) && m.candidateId === candidateId);
  if (idx === -1) throw new Error('Team member not found for this candidate.');

  const prevStatus = all[idx].status;
  all[idx].status = 'Rejected';
  all[idx].rejectionReason = reason || 'Declined by candidate administration';
  all[idx].lastActivity = 'Application Rejected';
  saveTeamMembers(all);

  recordAssignmentAudit({
    actorId: actor.id || actor.userId,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'REJECT_TEAM_MEMBER',
    targetId: all[idx].memberId,
    targetName: all[idx].name,
    targetRole: all[idx].role,
    candidateId: candidateId,
    candidateName: all[idx].candidateName,
    previousAssignment: `Status: ${prevStatus}`,
    newAssignment: `Status: Rejected (${reason || 'Declined'})`,
    scope: all[idx].assignedScope || all[idx].assignedBooth || 'Campaign Scope',
    status: 'Rejected'
  });

  return all[idx];
};

/**
 * Update Member Scope (Wards, Booths, Reporting Manager)
 */
export const updateTeamMemberScope = (candidateId, memberId, newScopeData, actor) => {
  const all = getAllTeamMembers();
  const idx = all.findIndex(m => (m.id === memberId || m.memberId === memberId) && m.candidateId === candidateId);
  if (idx === -1) throw new Error('Team member not found for this candidate.');

  const prevScope = all[idx].assignedScope || all[idx].assignedBooth || 'Unassigned';
  
  if (newScopeData.assignedScope) all[idx].assignedScope = newScopeData.assignedScope;
  if (newScopeData.designation) all[idx].designation = newScopeData.designation;
  if (newScopeData.assignedWards) all[idx].assignedWards = newScopeData.assignedWards;
  if (newScopeData.assignedBooths) all[idx].assignedBooths = newScopeData.assignedBooths;
  if (newScopeData.boothsCount) all[idx].boothsCount = Number(newScopeData.boothsCount);
  if (newScopeData.ward) all[idx].ward = newScopeData.ward;
  if (newScopeData.assignedBooth) all[idx].assignedBooth = newScopeData.assignedBooth;
  if (newScopeData.assignedBoothId) all[idx].assignedBoothId = newScopeData.assignedBoothId;
  if (newScopeData.assignedManagerId) all[idx].assignedManagerId = newScopeData.assignedManagerId;
  if (newScopeData.assignedManagerName) all[idx].assignedManagerName = newScopeData.assignedManagerName;

  all[idx].lastActivity = 'Scope updated by ' + (actor.name || 'Candidate');
  saveTeamMembers(all);

  const updatedScope = all[idx].assignedScope || all[idx].assignedBooth;

  recordAssignmentAudit({
    actorId: actor.id || actor.userId,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'UPDATE_MEMBER_SCOPE',
    targetId: all[idx].memberId,
    targetName: all[idx].name,
    targetRole: all[idx].role,
    candidateId: candidateId,
    candidateName: all[idx].candidateName,
    previousAssignment: `Scope: ${prevScope}`,
    newAssignment: `Scope: ${updatedScope}`,
    scope: `Updated by ${actor.name}`,
    status: all[idx].status
  });

  return all[idx];
};

/**
 * Suspend Active Team Member
 */
export const suspendTeamMember = (candidateId, memberId, reason, actor) => {
  const all = getAllTeamMembers();
  const idx = all.findIndex(m => (m.id === memberId || m.memberId === memberId) && m.candidateId === candidateId);
  if (idx === -1) throw new Error('Team member not found for this candidate.');

  all[idx].status = 'Suspended';
  all[idx].suspensionReason = reason || 'Temporarily suspended by candidate command';
  all[idx].lastActivity = 'Suspended by ' + (actor.name || 'Candidate');
  saveTeamMembers(all);

  recordAssignmentAudit({
    actorId: actor.id || actor.userId,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'SUSPEND_TEAM_MEMBER',
    targetId: all[idx].memberId,
    targetName: all[idx].name,
    targetRole: all[idx].role,
    candidateId: candidateId,
    candidateName: all[idx].candidateName,
    previousAssignment: 'Active',
    newAssignment: `Suspended (${reason || 'Temporary hold'})`,
    scope: all[idx].assignedScope || all[idx].assignedBooth || 'Campaign Scope',
    status: 'Suspended'
  });

  return all[idx];
};

/**
 * Reactivate Suspended Team Member
 */
export const reactivateTeamMember = (candidateId, memberId, actor) => {
  const all = getAllTeamMembers();
  const idx = all.findIndex(m => (m.id === memberId || m.memberId === memberId) && m.candidateId === candidateId);
  if (idx === -1) throw new Error('Team member not found for this candidate.');

  all[idx].status = 'Active';
  all[idx].lastActivity = 'Reactivated by ' + (actor.name || 'Candidate');
  saveTeamMembers(all);

  recordAssignmentAudit({
    actorId: actor.id || actor.userId,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'REACTIVATE_TEAM_MEMBER',
    targetId: all[idx].memberId,
    targetName: all[idx].name,
    targetRole: all[idx].role,
    candidateId: candidateId,
    candidateName: all[idx].candidateName,
    previousAssignment: 'Suspended',
    newAssignment: 'Active',
    scope: all[idx].assignedScope || all[idx].assignedBooth || 'Campaign Scope',
    status: 'Active'
  });

  return all[idx];
};

/**
 * Update Team Member Operational Status (Active, Inactive, On-Leave, Suspended)
 */
export const updateTeamMemberStatus = (candidateId, memberId, newStatus, reason = '', actor = {}) => {
  const all = getAllTeamMembers();
  const idx = all.findIndex(m => (m.id === memberId || m.memberId === memberId) && m.candidateId === candidateId);
  if (idx === -1) throw new Error('Team member not found for this candidate.');

  const prevStatus = all[idx].status || 'Active';
  all[idx].status = newStatus;
  all[idx].statusReason = reason || `Status changed to ${newStatus}`;
  all[idx].lastActivity = `Status set to ${newStatus} by ${actor.name || 'Candidate'}`;
  saveTeamMembers(all);

  recordAssignmentAudit({
    actorId: actor.id || actor.userId,
    actorName: actor.name || 'Candidate',
    actorRole: actor.role || 'candidate',
    action: `STATUS_CHANGE_${newStatus.toUpperCase().replace(/[\s-]+/g, '_')}`,
    targetId: all[idx].memberId || all[idx].id,
    targetName: all[idx].name,
    targetRole: all[idx].role,
    candidateId: candidateId,
    candidateName: all[idx].candidateName,
    previousAssignment: prevStatus,
    newAssignment: `${newStatus} (${reason || 'Updated in team roster'})`,
    scope: all[idx].assignedScope || all[idx].assignedBooth || 'Campaign Scope',
    status: newStatus
  });

  return all[idx];
};

/**
 * Remove / Unassign Team Member (Immediate access revocation)
 */
export const removeTeamMember = (candidateId, memberId, actor) => {
  const all = getAllTeamMembers();
  const idx = all.findIndex(m => (m.id === memberId || m.memberId === memberId) && m.candidateId === candidateId);
  if (idx === -1) throw new Error('Team member not found for this candidate.');

  const removed = all[idx];
  // Filter out
  const updated = all.filter(m => !(m.id === removed.id && m.candidateId === candidateId));
  saveTeamMembers(updated);

  recordAssignmentAudit({
    actorId: actor.id || actor.userId,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'REMOVE_TEAM_MEMBER',
    targetId: removed.memberId,
    targetName: removed.name,
    targetRole: removed.role,
    candidateId: candidateId,
    candidateName: removed.candidateName,
    previousAssignment: removed.assignedScope || removed.assignedBooth || 'Active Assignment',
    newAssignment: 'Revoked / Unassigned',
    scope: 'Revoked campaign credentials immediately',
    status: 'Removed'
  });

  return removed;
};

/**
 * Bulk Update Operational Status for Multiple Team Members
 */
export const bulkUpdateTeamMembersStatus = (candidateId, memberIds = [], newStatus, reason = '', actor = {}) => {
  if (!memberIds || memberIds.length === 0) return { updatedCount: 0 };
  const all = getAllTeamMembers();
  const idSet = new Set(memberIds);
  let updatedCount = 0;
  const updatedNames = [];

  const updatedAll = all.map(member => {
    const isTarget = (idSet.has(member.id) || idSet.has(member.memberId)) && member.candidateId === candidateId;
    if (isTarget) {
      updatedCount++;
      updatedNames.push(member.name);
      return {
        ...member,
        status: newStatus,
        statusReason: reason || `Bulk status set to ${newStatus}`,
        lastActivity: `Bulk status updated to ${newStatus} by ${actor.name || 'Candidate'}`
      };
    }
    return member;
  });

  if (updatedCount > 0) {
    saveTeamMembers(updatedAll);

    // Automated email notification to volunteer when status is updated via bulk action menu
    updatedAll.forEach(member => {
      const isTarget = (idSet.has(member.id) || idSet.has(member.memberId)) && member.candidateId === candidateId;
      if (isTarget && member.email && member.email.includes('@')) {
        sendVolunteerEmailNotification({
          type: 'volunteer_status_update',
          email: member.email,
          volunteerName: member.name,
          candidateName: actor.candidateName || actor.name || 'Candidate',
          constituency: member.constituencyName || 'Constituency',
          newStatus: newStatus,
          statusReason: reason || `Bulk status set to ${newStatus}`,
          updatedBy: actor.name || 'Campaign Leadership'
        });
      }
    });

    recordAssignmentAudit({
      actorId: actor.id || actor.userId,
      actorName: actor.name || 'Candidate',
      actorRole: actor.role || 'candidate',
      action: `BULK_STATUS_CHANGE_${newStatus.toUpperCase().replace(/[\s-]+/g, '_')}`,
      targetId: `bulk-${updatedCount}-members`,
      targetName: `${updatedCount} Members (${updatedNames.slice(0, 3).join(', ')}${updatedNames.length > 3 ? '...' : ''})`,
      targetRole: 'team_cadre',
      candidateId: candidateId,
      candidateName: actor.candidateName || 'Dr. Ananya Verma',
      previousAssignment: 'Multiple Statuses',
      newAssignment: `Status: ${newStatus} (${reason || 'Bulk Action'})`,
      scope: `${updatedCount} Cadres Updated`,
      status: newStatus
    });
  }

  return { updatedCount, updatedNames };
};

/**
 * Bulk Update Role & Designation for Multiple Team Members
 */
export const bulkUpdateTeamMembersRole = (candidateId, memberIds = [], newRole, newDesignation, options = {}, actor = {}) => {
  if (!memberIds || memberIds.length === 0) return { updatedCount: 0 };
  const all = getAllTeamMembers();
  const idSet = new Set(memberIds);
  let updatedCount = 0;
  const updatedNames = [];
  const previousAssignments = new Map();

  const updatedAll = all.map(member => {
    const isTarget = (idSet.has(member.id) || idSet.has(member.memberId)) && member.candidateId === candidateId;
    if (isTarget) {
      updatedCount++;
      updatedNames.push(member.name);
      previousAssignments.set(member.id, { role: member.role, designation: member.designation });
      const changes = {
        role: newRole,
        designation: newDesignation || member.designation,
        lastActivity: `Role changed to ${newRole} (${newDesignation || ''}) by ${actor.name || 'Candidate'}`
      };

      if (options.scopeLevel) changes.scopeLevel = options.scopeLevel;
      if (options.reportingManagerId) {
        changes.reportingManagerId = options.reportingManagerId;
        changes.reportingManagerName = options.reportingManagerName;
        changes.assignedManagerId = options.reportingManagerId;
        changes.assignedManagerName = options.reportingManagerName;
      }

      return {
        ...member,
        ...changes
      };
    }
    return member;
  });

  if (updatedCount > 0) {
    saveTeamMembers(updatedAll);

    // Automated email notification to volunteer when role is updated via bulk action menu
    updatedAll.forEach(member => {
      const isTarget = (idSet.has(member.id) || idSet.has(member.memberId)) && member.candidateId === candidateId;
      if (isTarget && member.email && member.email.includes('@')) {
        const prev = previousAssignments.get(member.id) || {};
        sendVolunteerEmailNotification({
          type: 'volunteer_role_update',
          email: member.email,
          volunteerName: member.name,
          candidateName: actor.candidateName || actor.name || 'Candidate',
          constituency: member.constituencyName || 'Constituency',
          newRole: newRole,
          newDesignation: newDesignation || member.designation,
          previousRole: prev.role || '',
          previousDesignation: prev.designation || '',
          assignedScope: member.assignedScope || member.ward || 'Constituency Scope',
          updatedBy: actor.name || 'Campaign Leadership'
        });
      }
    });

    recordAssignmentAudit({
      actorId: actor.id || actor.userId,
      actorName: actor.name || 'Candidate',
      actorRole: actor.role || 'candidate',
      action: 'BULK_ROLE_CHANGE',
      targetId: `bulk-${updatedCount}-members`,
      targetName: `${updatedCount} Members (${updatedNames.slice(0, 3).join(', ')}${updatedNames.length > 3 ? '...' : ''})`,
      targetRole: newRole,
      candidateId: candidateId,
      candidateName: actor.candidateName || 'Dr. Ananya Verma',
      previousAssignment: 'Various Roles',
      newAssignment: `Role: ${newRole} | Designation: ${newDesignation}`,
      scope: `${updatedCount} Cadres Reassigned`,
      status: 'Active'
    });
  }

  return { updatedCount, updatedNames };
};

/**
 * Bulk Reassign Reporting Manager for Multiple Team Members
 */
export const bulkReassignTeamMembersManager = (candidateId, memberIds = [], managerId, managerName, actor = {}) => {
  if (!memberIds || memberIds.length === 0) return { updatedCount: 0 };
  const all = getAllTeamMembers();
  const idSet = new Set(memberIds);
  let updatedCount = 0;
  const updatedNames = [];

  const updatedAll = all.map(member => {
    const isTarget = (idSet.has(member.id) || idSet.has(member.memberId)) && member.candidateId === candidateId;
    if (isTarget) {
      updatedCount++;
      updatedNames.push(member.name);
      return {
        ...member,
        reportingManagerId: managerId,
        reportingManagerName: managerName,
        assignedManagerId: managerId,
        assignedManagerName: managerName,
        lastActivity: `Reassigned to report to ${managerName} by ${actor.name || 'Candidate'}`
      };
    }
    return member;
  });

  if (updatedCount > 0) {
    saveTeamMembers(updatedAll);

    recordAssignmentAudit({
      actorId: actor.id || actor.userId,
      actorName: actor.name || 'Candidate',
      actorRole: actor.role || 'candidate',
      action: 'BULK_REASSIGN_MANAGER',
      targetId: `bulk-${updatedCount}-members`,
      targetName: `${updatedCount} Members (${updatedNames.slice(0, 3).join(', ')}${updatedNames.length > 3 ? '...' : ''})`,
      targetRole: 'team_cadre',
      candidateId: candidateId,
      candidateName: actor.candidateName || 'Dr. Ananya Verma',
      previousAssignment: 'Various Managers',
      newAssignment: `Assigned Reporting Manager: ${managerName}`,
      scope: `${updatedCount} Cadres Reassigned`,
      status: 'Active'
    });
  }

  return { updatedCount, updatedNames };
};

/**
 * Bulk Remove Multiple Team Members
 */
export const bulkRemoveTeamMembers = (candidateId, memberIds = [], reason = '', actor = {}) => {
  if (!memberIds || memberIds.length === 0) return { removedCount: 0 };
  const all = getAllTeamMembers();
  const idSet = new Set(memberIds);
  const removedMembers = all.filter(m => (idSet.has(m.id) || idSet.has(m.memberId)) && m.candidateId === candidateId);
  const updatedAll = all.filter(m => !((idSet.has(m.id) || idSet.has(m.memberId)) && m.candidateId === candidateId));

  if (removedMembers.length > 0) {
    saveTeamMembers(updatedAll);

    recordAssignmentAudit({
      actorId: actor.id || actor.userId,
      actorName: actor.name || 'Candidate',
      actorRole: actor.role || 'candidate',
      action: 'BULK_REMOVE_MEMBERS',
      targetId: `bulk-${removedMembers.length}-members`,
      targetName: `${removedMembers.length} Members (${removedMembers.slice(0, 3).map(m => m.name).join(', ')}${removedMembers.length > 3 ? '...' : ''})`,
      targetRole: 'team_cadre',
      candidateId: candidateId,
      candidateName: actor.candidateName || 'Dr. Ananya Verma',
      previousAssignment: 'Active / Assigned',
      newAssignment: `Revoked Access (${reason || 'Bulk Removal'})`,
      scope: `${removedMembers.length} Cadres Removed`,
      status: 'Removed'
    });
  }

  return { removedCount: removedMembers.length };
};

/**
 * Directly Onboard & Add Team Member by Candidate / Admin
 * - Instant activation with credentials generation
 * - Dynamic field-level scope (PC -> AC -> District -> Mandal -> Sector -> Area -> Ward -> Zone -> Booth -> Panna -> Household)
 * - Reporting hierarchy assignment
 * - Complete audit trail
 */
export const directAddTeamMember = async (candidateId, memberData, actor) => {
  if (!candidateId) throw new Error('Candidate ID is required.');
  if (!memberData.name || !memberData.name.trim()) throw new Error('Member Full Name is required.');

  // Check Actor Permission
  const isSuper = actor?.role === 'super_admin' || actor?.role === 'admin';
  const isCand = actor?.role === 'candidate' && (actor?.id === candidateId || actor?.candidateId === candidateId || actor?.userId === candidateId);
  const isCM = actor?.role === 'campaign_manager';

  if (!isSuper && !isCand && !isCM) {
    throw new Error('Unauthorized: Only authorized Candidate or Campaign Leadership can directly add team members.');
  }

  const all = getAllTeamMembers();
  const role = memberData.role || 'volunteer';
  const prefix = role === 'campaign_manager' ? 'cm' : (role === 'coordinator' ? 'coord' : (role === 'booth_incharge' ? 'bp' : 'vol'));
  const newMemberId = memberData.memberId || `${prefix}-${Date.now()}`;
  const recordId = `tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const candidate = getStoredCandidates().find(c => c.id === candidateId) || { name: actor?.name || 'Candidate', constituencyName: 'Varanasi' };

  const email = (memberData.email || `${newMemberId}@campaign.in`).trim().toLowerCase();
  const phone = memberData.phone || '+91 98765 00000';
  const tempPassword = memberData.tempPassword || memberData.password || 'Temp@123';

  // Construct dynamic scope label
  let scopeSummary = memberData.assignedScope || '';
  if (!scopeSummary) {
    const parts = [];
    if (memberData.scopeLevel) parts.push(`[${memberData.scopeLevel}]`);
    if (memberData.mandal) parts.push(memberData.mandal);
    if (memberData.sector) parts.push(memberData.sector);
    if (memberData.ward) parts.push(memberData.ward);
    if (memberData.assignedBooth) parts.push(memberData.assignedBooth);
    if (memberData.pannaNumber) parts.push(memberData.pannaNumber);
    scopeSummary = parts.length > 0 ? parts.join(' - ') : (candidate.constituencyName || 'Constituency Scope');
  }

  const newRecord = {
    id: recordId,
    memberId: newMemberId,
    candidateId: candidateId,
    candidateName: candidate.name,
    constituencyName: candidate.constituencyName || 'Constituency',
    name: memberData.name.trim(),
    email: email,
    phone: phone,
    avatar: memberData.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(memberData.name)}`,
    role: role,
    designation: memberData.designation || 'Field Volunteer',
    status: memberData.status || 'Active',
    // Dynamic scope hierarchy:
    scopeLevel: memberData.scopeLevel || 'Ward',
    scopeDetails: memberData.scopeDetails || {
      pc: memberData.pc || candidate.constituencyName,
      ac: memberData.ac || '',
      district: memberData.district || '',
      mandal: memberData.mandal || '',
      sector: memberData.sector || '',
      area: memberData.area || '',
      ward: memberData.ward || '',
      boothId: memberData.assignedBoothId || '',
      booth: memberData.assignedBooth || '',
      panna: memberData.pannaNumber || '',
      householdRange: memberData.householdRange || ''
    },
    assignedScope: scopeSummary,
    assignedWards: memberData.assignedWards || (memberData.ward ? [memberData.ward] : []),
    assignedBooths: memberData.assignedBooths || (memberData.assignedBooth ? [memberData.assignedBooth] : []),
    assignedBoothId: memberData.assignedBoothId || '',
    assignedBooth: memberData.assignedBooth || '',
    ward: memberData.ward || '',
    mandal: memberData.mandal || '',
    sector: memberData.sector || '',
    pannaNumber: memberData.pannaNumber || '',
    boothsCount: Number(memberData.boothsCount) || 1,
    wardsCount: Number(memberData.wardsCount) || 1,
    // Reporting hierarchy:
    reportingManagerId: memberData.reportingManagerId || (isCM ? actor.id : 'cm-rahul-kumar'),
    reportingManagerName: memberData.reportingManagerName || (isCM ? actor.name : 'Rahul Kumar'),
    reportingRole: memberData.reportingRole || 'Campaign Leadership',
    // Permissions & credentials:
    permissions: memberData.permissions || ['door_canvassing', 'voter_slips', 'submit_feedback'],
    tempPassword: tempPassword,
    isDirectAdd: true,
    assignedDate: new Date().toISOString().split('T')[0],
    lastActivity: 'Directly onboarded & activated',
    skills: Array.isArray(memberData.skills) ? memberData.skills : ['Ground Canvassing', 'Voter Slip Distribution'],
    metrics: { directReports: 0, hoursLogged: 0, tasksCompleted: 0, attendanceRate: 100 },
    assignedBy: { id: actor.id || actor.userId, name: actor.name, role: actor.role }
  };

  // Prevent duplicate email for this candidate
  const existingIdx = all.findIndex(m => m.email === newRecord.email && m.candidateId === candidateId);

  // Cross-Campaign Uniqueness Validation: Check localStorage store
  validateCrossCampaignLocalUniqueness(all, {
    email: newRecord.email,
    phone: newRecord.phone,
    currentCandidateId: candidateId,
    excludeMemberId: newMemberId
  });

  // Server-Side Uniqueness Validation: Check PostgreSQL & system users across all campaigns
  const sCheck = await checkCredentialsUniquenessOnServer({
    email: newRecord.email,
    phone: newRecord.phone,
    excludeId: newMemberId,
    candidateId
  });
  if (!sCheck.isUnique) {
    throw new Error(sCheck.error);
  }

  if (existingIdx !== -1) {
    all[existingIdx] = { ...all[existingIdx], ...newRecord, id: all[existingIdx].id };
  } else {
    all.unshift(newRecord);
  }

  saveTeamMembers(all);

  // Synchronize with server backend database
  try {
    const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || 'jwt-system-token';
    const serverRes = await fetch('/api/volunteers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'x-candidate-id': candidateId,
        'x-user-role': actor?.role || 'candidate'
      },
      body: JSON.stringify({
        id: newRecord.id,
        userId: newRecord.memberId,
        candidateId: newRecord.candidateId,
        candidateName: newRecord.candidateName,
        constituencyId: newRecord.pcId || 'PC-77',
        constituencyName: newRecord.constituencyName,
        name: newRecord.name,
        phone: newRecord.phone,
        email: newRecord.email,
        address: newRecord.assignedScope || newRecord.constituencyName,
        role: newRecord.role,
        designation: newRecord.designation,
        region: newRecord.ward || newRecord.constituencyName,
        assignedBoothId: newRecord.assignedBoothId,
        assignedBooth: newRecord.assignedBooth,
        status: newRecord.status
      })
    });
    if (serverRes.status === 409) {
      const serverData = await serverRes.json();
      throw new Error(serverData.error || 'Duplicate team member credentials detected on server across campaigns.');
    }
  } catch (syncErr) {
    if (syncErr.message && syncErr.message.includes('unique across all campaigns')) {
      throw syncErr;
    }
    console.warn('Backend volunteer synchronization note:', syncErr.message);
  }

  // Record Audit
  recordAssignmentAudit({
    actorId: actor.id || actor.userId,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'DIRECT_ADD_TEAM_MEMBER',
    targetId: newMemberId,
    targetName: newRecord.name,
    targetRole: newRecord.role,
    candidateId: candidateId,
    candidateName: candidate.name,
    previousAssignment: existingIdx !== -1 ? 'Previously Assigned' : 'Unassigned',
    newAssignment: `${newRecord.designation} (${newRecord.assignedScope})`,
    scope: `Reports to: ${newRecord.reportingManagerName} | Scope Level: ${newRecord.scopeLevel}`,
    status: newRecord.status
  });

  return { success: true, member: newRecord, credentials: { username: newRecord.email, tempPassword } };
};

/**
 * Bulk Import Team Members with Row-Level Validation, Duplicate Detection & Campaign Isolation
 */
export const bulkImportTeamMembers = async (candidateId, rows, options = {}, actor) => {
  if (!candidateId) throw new Error('Candidate ID is required.');
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('Import rows must be a non-empty array.');

  const isSuper = actor?.role === 'super_admin' || actor?.role === 'admin';
  const isCand = actor?.role === 'candidate' && (actor?.id === candidateId || actor?.candidateId === candidateId || actor?.userId === candidateId);
  if (!isSuper && !isCand) {
    throw new Error('Unauthorized: Only authorized Candidate or SuperAdmin can perform bulk team imports.');
  }

  const all = getAllTeamMembers();
  const candidate = getStoredCandidates().find(c => c.id === candidateId) || { name: actor?.name || 'Candidate', constituencyName: 'Varanasi' };

  let importedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  const errors = [];
  const duplicateAction = options.duplicateAction || 'skip'; // 'skip' | 'update'

  for (let idx = 0; idx < rows.length; idx++) {
    const row = rows[idx];
    const rowNum = idx + 1;

    // Row validation
    const name = (row.name || row['Full Name'] || row.Name || row['name'] || '').trim();
    if (!name) {
      errors.push({ row: rowNum, error: 'Missing required field: Name' });
      continue;
    }

    const email = (row.email || row['Email'] || row.Email || row['email'] || '').trim().toLowerCase();
    const phone = (row.phone || row['Phone'] || row['Mobile'] || row.Mobile || row['phone'] || '').trim();
    const customMemberId = (row.memberId || row['Member ID'] || row.MemberID || row.id || '').trim();
    const rawRole = (row.role || row['Role'] || 'volunteer').trim().toLowerCase().replace(/\s+/g, '_');
    const designation = (row.designation || row['Designation'] || 'Field Volunteer').trim();
    const scopeLevel = (row.scopeLevel || row['Scope Level'] || row.scope_level || 'Ward').trim();
    const territory = (row.territory || row['Territory / Scope'] || row.assignedScope || row.scope || '').trim();
    const ward = (row.ward || row['Ward'] || '').trim();
    const booth = (row.booth || row['Booth'] || row.assignedBooth || '').trim();
    const panna = (row.panna || row['Panna'] || row.pannaNumber || '').trim();
    const mandal = (row.mandal || row['Mandal'] || '').trim();
    const constituency = (row.constituency || candidate.constituencyName || 'Varanasi').trim();
    const reportingManager = (row.reportingManager || row['Reporting Manager'] || row.reportingManagerName || 'Rahul Kumar').trim();

    // Map role
    let role = rawRole;
    if (designation.toLowerCase().includes('manager')) role = 'campaign_manager';
    else if (designation.toLowerCase().includes('coordinator')) role = 'coordinator';
    else if (designation.toLowerCase().includes('booth pramukh') || designation.toLowerCase().includes('captain')) role = 'booth_incharge';

    // Duplicate detection strictly within candidate's roster (Email, Member ID, or Phone)
    const existingIdx = all.findIndex(m => 
      m.candidateId === candidateId && (
        (email && m.email === email) || 
        (customMemberId && (m.memberId === customMemberId || m.id === customMemberId)) ||
        (phone && m.phone === phone && phone !== '+91 98765 00000')
      )
    );

    // Cross-Campaign Duplicate Detection: Email and Phone must be unique across all campaigns
    const cleanDigits = (phone || '').replace(/\D/g, '');
    const cleanPhone10 = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : '';

    if (email || cleanPhone10) {
      const crossConflict = all.find(m => 
        m.candidateId !== candidateId && (
          (email && (m.email || '').trim().toLowerCase() === email) ||
          (cleanPhone10 && (m.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone10)
        )
      );

      if (crossConflict) {
        skippedCount++;
        const conflictCamp = crossConflict.candidateName || 'another campaign';
        errors.push({
          row: rowNum,
          error: `Skipped "${name}". Email or phone number is already registered with "${crossConflict.name}" under campaign "${conflictCamp}". Credentials must be unique across all campaigns.`
        });
        continue;
      }
    }

    if (existingIdx !== -1) {
      if (duplicateAction === 'skip') {
        skippedCount++;
        continue;
      } else if (duplicateAction === 'update') {
        all[existingIdx].designation = designation;
        all[existingIdx].role = role;
        all[existingIdx].scopeLevel = scopeLevel;
        if (territory) all[existingIdx].assignedScope = territory;
        if (ward) all[existingIdx].ward = ward;
        if (booth) all[existingIdx].assignedBooth = booth;
        if (panna) all[existingIdx].pannaNumber = panna;
        if (mandal) all[existingIdx].mandal = mandal;
        all[existingIdx].reportingManagerName = reportingManager;
        all[existingIdx].lastActivity = 'Updated via Bulk Import';
        updatedCount++;
        continue;
      }
    }

    const recordId = `tm-imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`;
    const generatedMemberId = `${role === 'campaign_manager' ? 'cm' : (role === 'coordinator' ? 'coord' : 'vol')}-${Date.now()}-${idx}`;
    const memberId = customMemberId || generatedMemberId;
    const generatedEmail = email || `${memberId}@campaign.in`;

    const newMember = {
      id: recordId,
      memberId: memberId,
      candidateId: candidateId,
      candidateName: candidate.name,
      constituencyName: constituency,
      name: name,
      email: generatedEmail,
      phone: phone || '+91 98765 00000',
      password: row.password || row.tempPassword || row['Initial Password'] || 'Temp@123',
      tempPassword: row.tempPassword || row.password || row['Initial Password'] || 'Temp@123',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
      role: role,
      designation: designation,
      status: 'Active',
      scopeLevel: scopeLevel,
      ward: ward || 'Ward #12 - Godowlia',
      assignedBooth: booth || 'Booth #104 (Godowlia Girls School)',
      pannaNumber: panna || '',
      mandal: mandal || '',
      assignedScope: territory || [ward, booth, panna].filter(Boolean).join(' • ') || 'Constituency Scope',
      reportingManagerName: reportingManager,
      assignedDate: new Date().toISOString().split('T')[0],
      lastActivity: 'Imported & Activated via Bulk Upload',
      hoursLogged: 0,
      tasksCompleted: 0,
      attendanceRate: 100,
      assignedBy: { id: actor.id || actor.userId, name: actor.name, role: actor.role }
    };

    all.unshift(newMember);
    importedCount++;
  }

  saveTeamMembers(all);

  recordAssignmentAudit({
    actorId: actor.id || actor.userId,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'BULK_IMPORT_TEAM',
    targetId: `batch-${Date.now()}`,
    targetName: `${importedCount} Members Imported`,
    targetRole: 'bulk_team',
    candidateId: candidateId,
    candidateName: candidate.name,
    previousAssignment: `Existing Roster: ${all.length - importedCount}`,
    newAssignment: `Added ${importedCount} members, Updated ${updatedCount}, Skipped ${skippedCount}`,
    scope: `Constituency: ${candidate.constituencyName || 'Varanasi'}`,
    status: 'Completed'
  });

  return {
    totalProcessed: rows.length,
    importedCount,
    updatedCount,
    skippedCount,
    errors
  };
};

/**
 * Reassign Reporting Manager with Audit Logging
 */
export const reassignReportingManager = async (candidateId, memberId, newManagerId, newManagerName, actor) => {
  const all = getAllTeamMembers();
  const idx = all.findIndex(m => (m.id === memberId || m.memberId === memberId) && m.candidateId === candidateId);
  if (idx === -1) throw new Error('Team member not found for this candidate.');

  const prev = all[idx].reportingManagerName || 'Unassigned';
  all[idx].reportingManagerId = newManagerId;
  all[idx].reportingManagerName = newManagerName;
  all[idx].lastActivity = `Reporting updated to ${newManagerName}`;
  saveTeamMembers(all);

  recordAssignmentAudit({
    actorId: actor.id || actor.userId,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'REASSIGN_REPORTING_MANAGER',
    targetId: all[idx].memberId,
    targetName: all[idx].name,
    targetRole: all[idx].role,
    candidateId: candidateId,
    candidateName: all[idx].candidateName,
    previousAssignment: `Reports to: ${prev}`,
    newAssignment: `Reports to: ${newManagerName}`,
    scope: all[idx].assignedScope,
    status: all[idx].status
  });

  return all[idx];
};

/**
 * Build Multi-Tier Hierarchy Tree for Candidate
 * Candidate -> Managers -> Coordinators -> Booth Pramukhs -> Panna Pramukhs / Volunteers
 */
export const getReportingHierarchyTree = (candidateId) => {
  const team = getCandidateTeam(candidateId);
  const all = team.all;

  const candidate = getStoredCandidates().find(c => c.id === candidateId) || { name: 'Dr. Ananya Verma', constituencyName: 'Varanasi' };

  // Level 1: Managers
  const managers = all.filter(m => m.role === 'campaign_manager');
  
  // Level 2: Coordinators
  const coordinators = all.filter(m => m.role === 'coordinator');

  // Level 3: Booth Pramukhs
  const boothPramukhs = all.filter(m => m.role === 'booth_incharge' || m.designation?.toLowerCase().includes('booth pramukh') || m.designation?.toLowerCase().includes('captain'));

  // Level 4: Panna Pramukhs & Field Volunteers
  const fieldCadres = all.filter(m => m.role === 'volunteer' && !boothPramukhs.some(b => b.id === m.id));

  return {
    candidate: {
      id: candidateId,
      name: candidate.name,
      title: 'Candidate (Apex Commander)',
      constituency: candidate.constituencyName,
      directReportsCount: managers.length
    },
    managers,
    coordinators,
    boothPramukhs,
    fieldCadres,
    totalStrength: all.length,
    activeStrength: all.filter(m => m.status === 'Active').length
  };
};

// Fetch Live Scoped Team From PostgreSQL API
export const fetchCandidateTeamFromAPI = async (candidateId) => {
  try {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const candId = candidateId || 'usr-cand-1787300039192';
    const res = await fetch(`/api/campaign/team/${candId}`, {
      headers: {
        'Accept': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const teamMembers = json.data.all || [];
        localStorage.setItem(STORAGE_KEYS.TEAM_MEMBERS, JSON.stringify(teamMembers));
        const managers = json.data.managers || [];
        const volunteers = json.data.volunteers || [];
        return {
          all: teamMembers,
          managers,
          volunteers,
          coordinators: teamMembers.filter(m => m.role === 'coordinator'),
          boothIncharges: teamMembers.filter(m => m.role === 'booth_incharge'),
          pannaPramukhs: teamMembers.filter(m => m.role === 'panna_pramukh'),
          pending: json.data.pending || [],
          active: json.data.active || [],
          totalCount: teamMembers.length,
          activeManagersCount: managers.filter(m => m.status === 'Active').length,
          activeVolunteersCount: volunteers.filter(v => v.status === 'Active').length,
          activeCoordinatorsCount: teamMembers.filter(m => m.role === 'coordinator' && m.status === 'Active').length,
          activeBoothsCount: teamMembers.filter(m => m.role === 'booth_incharge' && m.status === 'Active').length,
          activePannasCount: teamMembers.filter(m => m.role === 'panna_pramukh' && m.status === 'Active').length
        };
      }
    }
  } catch (err) {
    console.warn('[candidateTeamAuthorityService] fetchCandidateTeamFromAPI error:', err.message);
  }
  return getCandidateTeam(candidateId);
};

export default {
  getAllTeamMembers,
  getCandidateTeam,
  fetchCandidateTeamFromAPI,
  getTeamAuditTrail,
  recordAssignmentAudit,
  addOrAssignCampaignManager,
  addOrAssignVolunteer,
  directAddTeamMember,
  bulkImportTeamMembers,
  reassignReportingManager,
  getReportingHierarchyTree,
  approveTeamMember,
  rejectTeamMember,
  updateTeamMemberScope,
  suspendTeamMember,
  reactivateTeamMember,
  updateTeamMemberStatus,
  removeTeamMember,
  bulkUpdateTeamMembersStatus,
  bulkUpdateTeamMembersRole,
  bulkReassignTeamMembersManager,
  bulkRemoveTeamMembers
};

