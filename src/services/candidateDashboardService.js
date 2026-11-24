/**
 * Candidate Dashboard - Service Engine & State Persistence
 * Handles:
 * - Candidate Profile, Cloudinary upload simulations, and Sensitive Edit Approval Workflow
 * - Scoped Constituency Data (Demographics, Electoral Structure, Historical Results)
 * - Candidate -> Campaign Manager Assignment (No duplicate accounts)
 * - Candidate Task Creation & Multi-Stage Lifecycle (Created -> CM -> Review -> Completed)
 * - My Personal Tasks
 * - Volunteer Strength & Booth Coverage Hierarchical Drilldown
 * - Campaign Activities (Today, Upcoming, Completed)
 * - Privacy-Safe Summarized Survey Intelligence
 * - Public Issues Tracker
 * - AI Recommendations & Triggers
 * - Read-Only Budget Visibility
 * - Scoped Notification Center
 */

import { uploadToCloudinary } from './cloudinaryService.js';
import { normalizeTaskStatus } from '../utils/canonicalTaskStatus.js';
import {
  CANDIDATE_PRESETS,
  CONSTITUENCY_DETAILS_MAP,
  SURVEY_INTELLIGENCE,
  STRATEGY_INSIGHTS
} from '../data/candidateDashboardData.js';

import { getCampaignManagers } from './campaignManagerService.js';

// Local storage key helpers
const STORAGE_KEYS = {
  CANDIDATES: 'campaign_os_candidate_profiles',
  CHANGE_REQUESTS: 'campaign_os_candidate_change_requests',
  PERSONAL_TASKS: 'campaign_os_candidate_personal_tasks',
  CM_TASKS: 'campaign_os_candidate_cm_tasks',
  PUBLIC_ISSUES: 'campaign_os_candidate_public_issues',
  ALERTS: 'campaign_os_candidate_alerts'
};

// Authoritative Party Name and Short Code Resolver
export const resolvePartyName = (partyInput) => {
  if (!partyInput) return 'Indian National Congress';
  const str = String(partyInput).trim();
  const lower = str.toLowerCase();
  
  if (str === '1' || lower === 'bjp' || lower.includes('bharatiya janata')) return 'Bharatiya Janata Party';
  if (str === '2' || lower === 'inc' || lower.includes('congress') || lower === 'indian national congress') return 'Indian National Congress';
  if (str === '3' || lower === 'aap' || lower.includes('aam aadmi')) return 'Aam Aadmi Party';
  if (str === '4' || lower === 'sp' || lower.includes('samajwadi')) return 'Samajwadi Party';
  if (str === '5' || lower === 'bsp' || lower.includes('bahujan')) return 'Bahujan Samaj Party';
  if (str === '6' || lower === 'ind' || lower.includes('independent')) return 'Independent Contenders & Alliances';
  
  if (/^\d+$/.test(str)) {
    return 'Indian National Congress';
  }
  return str;
};

// Authoritative Constituency Name Resolver
export const resolveConstituencyName = (constInput, electionType = 'assembly') => {
  if (!constInput) return '';
  const str = String(constInput).trim();
  if (/^\d+$/.test(str)) {
    return str;
  }
  return str;
};

// Helper to build candidate profile from dynamic database user
export const buildCandidateProfileFromUser = (u) => {
  if (!u) return null;
  const name = u.name || 'Candidate';
  const rawParty = u.party || u.party_affiliation || u.partyName || (u.isIndependent ? 'Independent' : 'Independent');
  const party = resolvePartyName(rawParty);
  const normParty = party.toUpperCase();
  const partyShort = normParty.includes('AAP') ? 'AAP' : 
                     normParty.includes('INC') || normParty.includes('CONGRESS') ? 'INC' : 
                     normParty.includes('BJP') ? 'BJP' : 
                     normParty.includes('BSP') || normParty.includes('BAHUJAN') ? 'BSP' : 
                     normParty.includes('SP') || normParty.includes('SAMAJWADI') ? 'SP' : 
                     normParty.includes('INDEPENDENT') ? 'IND' : party.slice(0, 4).toUpperCase();
  
  const rawConst = u.constituency || u.constituencyName || u.ward || u.wardName || '';
  const etRaw = String(u.electionType || u.election_type || (rawConst.toLowerCase().includes('ward') ? 'municipal' : 'assembly')).toLowerCase();
  
  let electionType = etRaw;
  let electionTypeName = 'Vidhan Sabha (Assembly Election)';
  let constituencyType = 'AC';

  if (etRaw.includes('parliament') || etRaw.includes('lok_sabha') || etRaw.includes('lok sabha') || etRaw.includes('lok')) {
    electionType = 'Lok Sabha (Parliament)';
    electionTypeName = 'Lok Sabha (Parliament)';
    constituencyType = 'PC';
  } else if (etRaw.includes('assembly') || etRaw.includes('vidhan_sabha') || etRaw.includes('vidhan sabha') || etRaw.includes('vidhan')) {
    electionType = 'Vidhan Sabha (Assembly)';
    electionTypeName = 'Vidhan Sabha (Assembly)';
    constituencyType = 'AC';
  } else if (etRaw.includes('municipal') || etRaw.includes('ward') || etRaw.includes('mc') || etRaw.includes('corporation')) {
    electionType = 'Municipal / Ward';
    electionTypeName = 'Municipal / Ward';
    constituencyType = 'Ward';
  } else if (etRaw.includes('panchayat') || etRaw.includes('zilla') || etRaw.includes('gram')) {
    electionType = 'Panchayat / Zilla Parishad';
    electionTypeName = 'Panchayat / Zilla Parishad';
    constituencyType = 'Panchayat';
  }

  let constituencyName = resolveConstituencyName(rawConst, electionType);
  if (electionType === 'assembly' && !constituencyName.toLowerCase().includes('assembly') && !constituencyName.toLowerCase().includes('constituency')) {
    constituencyName = `${constituencyName} Assembly Constituency`;
  }

  const state = (u.state && !/^\d+$/.test(String(u.state).trim())) ? u.state : (u.stateName || u.state_name || '');
  const constId = `const-${(rawConst || '').toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

  const resolvedSymbolUrl = u.symbolUrl || u.partySymbolUrl || u.symbol_url || (
    partyShort === 'AAP'
      ? 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Aam_Aadmi_Party_logo_%28English%29.svg/320px-Aam_Aadmi_Party_logo_%28English%29.svg.png'
      : partyShort === 'INC'
      ? 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6c/Indian_National_Congress_hand_logo.svg/300px-Indian_National_Congress_hand_logo.svg.png'
      : partyShort === 'BJP'
      ? 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Bharatiya_Janata_Party_logo.svg/300px-Bharatiya_Janata_Party_logo.svg.png'
      : partyShort === 'BSP'
      ? 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d2/Elephant_Bahujan_Samaj_Party.svg/320px-Elephant_Bahujan_Samaj_Party.svg.png'
      : `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(partyShort || name)}`
  );

  const rawCampaignId = u.campaignId ?? u.campaign_id ?? null;
  const resolvedCampaignId = rawCampaignId !== null && rawCampaignId !== undefined && String(rawCampaignId).trim() !== '' && String(rawCampaignId).trim() !== 'undefined' && String(rawCampaignId).trim() !== 'null'
    ? String(rawCampaignId).trim()
    : null;
  const resolvedCandidateId = u.candidateId || u.candidate_id || null;

  return {
    id: u.id || `usr-cand-${u.dbId || Date.now()}`,
    userId: u.id,
    dbId: u.dbId,
    candidateId: resolvedCandidateId,
    campaignId: resolvedCampaignId,
    name: name,
    title: `${name} (${partyShort} Candidate)`,
    party: party,
    party_affiliation: party,
    partyShort: partyShort,
    symbol: u.symbol || u.symbolName || u.symbol_name || (u.isIndependent ? 'Independent Symbol' : 'Party Symbol'),
    symbolName: u.symbolName || u.symbol || u.symbol_name || (u.isIndependent ? 'Independent Symbol' : 'Party Symbol'),
    symbolUrl: resolvedSymbolUrl,
    partySymbolUrl: resolvedSymbolUrl,
    isIndependent: Boolean(u.isIndependent || u.is_independent || party.toLowerCase() === 'independent'),
    submittedDocuments: u.submittedDocuments || u.submitted_documents || [],
    dossierData: u.dossierData || u.dossier_data || {},
    electionType: electionType,
    electionTypeName: electionTypeName,
    constituencyType: constituencyType,
    parliamentaryConstituency: u.parliamentaryConstituency || u.pc_name || u.pcName || '',
    pcName: u.parliamentaryConstituency || u.pc_name || u.pcName || '',
    pcId: u.pc_id || u.pcId || '',
    pcNumber: u.pc_number || u.pcNumber || '',
    assemblyConstituency: u.assemblyConstituency || u.ac_name || u.acName || (electionType.toLowerCase().includes('assembly') ? constituencyName : ''),
    acName: u.assemblyConstituency || u.ac_name || u.acName || (electionType.toLowerCase().includes('assembly') ? constituencyName : ''),
    acId: u.ac_id || u.acId || (/^\d+$/.test(String(u.constituencyId || '')) ? String(u.constituencyId) : '') || '',
    acNumber: u.ac_number || u.acNumber || '',
    district: u.district_name || u.districtName || u.district || '',
    districtName: u.district_name || u.districtName || u.district || '',
    districtId: u.district_id || u.districtId || '',
    municipalBody: u.municipalBody || u.municipal_body_name || '',
    wardName: u.wardName || u.ward || (electionType === 'municipal' ? constituencyName : ''),
    constituencyId: u.constituencyId || u.ac_id || (constId in CONSTITUENCY_DETAILS_MAP ? constId : ''),
    constituencyName: constituencyName,
    state: state,
    stateName: state,
    stateId: u.state_id || u.stateId || '',
    slogan: `Transforming ${constituencyName}: Clean Governance, Modern Infrastructure & Inclusive Public Welfare`,
    biography: `${name} is an active representative and candidate for ${party} in ${constituencyName}, ${state}.`,
    contact: {
      email: u.email || '',
      phone: u.phone || '',
      officeAddress: `Campaign Office, ${constituencyName}, ${state}`,
      website: 'https://campaign.in',
      social: {
        twitter: `@${name.replace(/\s+/g, '')}_Official`,
        facebook: `${name.replace(/\s+/g, '')}Official`,
        instagram: `@${name.toLowerCase().replace(/\s+/g, '_')}_campaign`,
        youtube: `${name.replace(/\s+/g, '')}Campaign`
      }
    },
    profilePhotoUrl: u.profilePhotoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
    cloudinaryPublicId: `candidates/${(name || 'candidate').toLowerCase().replace(/\s+/g, '_')}_v1`,
    readinessScore: u.readinessScore || 0,
    readinessBreakdown: u.readinessBreakdown || {
      overall: 0,
      organization: 0,
      booth: 0,
      volunteer: 0,
      budget: 0,
      digital: 0
    }
  };
};

// Initialize or get stored state
export const getStoredCandidates = () => {
  const data = localStorage.getItem(STORAGE_KEYS.CANDIDATES);
  let candidates = CANDIDATE_PRESETS;
  if (data) {
    try {
      candidates = JSON.parse(data);
    } catch (e) {
      console.error('Error parsing stored candidates', e);
    }
  }

  // Also dynamically merge database candidates from campaign_os_users
  const storedUsersRaw = localStorage.getItem('campaign_os_users');
  if (storedUsersRaw) {
    try {
      const storedUsers = JSON.parse(storedUsersRaw);
      const dbCandidates = storedUsers.filter(u => u.role === 'candidate');
      for (const dbCand of dbCandidates) {
        if (!candidates.find(c => c.id === dbCand.id || c.userId === dbCand.id || c.contact?.email === dbCand.email)) {
          const profile = buildCandidateProfileFromUser(dbCand);
          if (profile) {
            candidates.unshift(profile);
          }
        }
      }
    } catch (e) {}
  }

  return candidates;
};

export const getCandidateById = (candidateId, currentUser = null) => {
  const isSuper = currentUser && (
    currentUser.role === 'super_admin' || 
    currentUser.role === 'admin' || 
    currentUser.role === 'superadmin' || 
    currentUser.isSuperAdmin
  );

  // If currentUser is passed and is a candidate, return the dynamic candidate profile
  if (currentUser && currentUser.role === 'candidate') {
    if (!candidateId || candidateId === currentUser.id || candidateId === currentUser.candidateId || candidateId === currentUser.email || candidateId === 'self' || candidateId === currentUser.assignedCandidateId) {
      return buildCandidateProfileFromUser(currentUser);
    }
  }

  // Check stored candidates
  const candidates = getStoredCandidates();
  if (candidateId && candidateId !== 'all') {
    const match = candidates.find((c) => c.id === candidateId || c.userId === candidateId || c.contact?.email?.toLowerCase() === String(candidateId).toLowerCase());
    if (match) return match;
  }

  // Fallback to currentUser if candidate
  if (currentUser && currentUser.role === 'candidate') {
    return buildCandidateProfileFromUser(currentUser);
  }

  // For SuperAdmin or when no matching candidate exists, never fallback to candidates[0]
  return null;
};

// Helper to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
  };
};

// Fetch full candidate profile from PostgreSQL
export const fetchCandidateProfileFromBackend = async (candidateId) => {
  if (!candidateId) return null;
  try {
    const res = await fetch(`/api/candidates/${candidateId}`, {
      headers: getAuthHeaders()
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success && data?.data) {
      return data.data;
    }
  } catch (err) {
    console.warn('Error fetching candidate profile from backend:', err);
  }
  return null;
};

// Fetch Candidate Photo Gallery from PostgreSQL
export const fetchCandidatePhotosApi = async (candidateId) => {
  if (!candidateId) return [];
  try {
    const res = await fetch(`/api/candidates/${candidateId}/photos`, {
      headers: getAuthHeaders()
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success && Array.isArray(data?.data)) {
      return data.data;
    }
  } catch (err) {
    console.warn('Error fetching candidate photos:', err);
  }
  return [];
};

// Add photograph to gallery in PostgreSQL
export const addCandidatePhotoApi = async (candidateId, photoPayload) => {
  try {
    const res = await fetch(`/api/candidates/${candidateId}/photos`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(photoPayload)
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Failed to save photograph to database');
    }
    return data;
  } catch (err) {
    console.error('Error adding candidate photo:', err);
    throw err;
  }
};

// Set photo as primary in PostgreSQL
export const setPrimaryCandidatePhotoApi = async (candidateId, photoId) => {
  try {
    const res = await fetch(`/api/candidates/${candidateId}/photos/${photoId}/primary`, {
      method: 'PUT',
      headers: getAuthHeaders()
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Failed to set primary photograph');
    }
    return data;
  } catch (err) {
    console.error('Error setting primary photo:', err);
    throw err;
  }
};

// Delete photo from gallery in PostgreSQL
export const deleteCandidatePhotoApi = async (candidateId, photoId) => {
  try {
    const res = await fetch(`/api/candidates/${candidateId}/photos/${photoId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Failed to delete photograph');
    }
    return data;
  } catch (err) {
    console.error('Error deleting photo:', err);
    throw err;
  }
};

// Update Candidate Profile in PostgreSQL (Direct allowed fields: contact, bio, slogan, officialInfo)
export const updateCandidateDirectFields = async (candidateId, updatedFields) => {
  const candidates = getStoredCandidates();
  const index = candidates.findIndex((c) => c.id === candidateId);
  if (index !== -1) {
    candidates[index] = {
      ...candidates[index],
      ...updatedFields,
      contact: {
        ...candidates[index].contact,
        ...(updatedFields.contact || {})
      }
    };
    localStorage.setItem(STORAGE_KEYS.CANDIDATES, JSON.stringify(candidates));
  }

  // Persist directly to PostgreSQL
  try {
    const res = await fetch(`/api/candidates/${candidateId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updatedFields)
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('campaign_os_candidate_submitted', { detail: { candidateId } }));
      }
      return candidates[index] || updatedFields;
    } else {
      throw new Error(data?.error || `Failed to update candidate profile in PostgreSQL (HTTP ${res.status})`);
    }
  } catch (err) {
    console.error('Could not persist direct profile fields to PostgreSQL:', err);
    throw err;
  }
};

// Cloudinary Photo Upload Handler with PostgreSQL Persistence
export const uploadCandidatePhotoToCloudinary = async (candidateId, file, options = {}) => {
  try {
    const uploadRes = await uploadToCloudinary(file, { folder: 'election_os/candidates' });
    const photoUrl = uploadRes.url || uploadRes.secure_url;
    const publicId = uploadRes.public_id || `cloudinary_v2/candidate_${candidateId}_${Date.now()}`;
    const isPrimary = options.isPrimary !== undefined ? options.isPrimary : true;
    const category = options.category || 'campaign';
    const caption = options.caption || (isPrimary ? 'Official Campaign Portrait' : 'Campaign Photograph');

    // 1. Persist photo in candidate_photos table in PostgreSQL
    await addCandidatePhotoApi(candidateId, {
      url: photoUrl,
      cloudinary_public_id: publicId,
      category,
      caption,
      is_primary: isPrimary
    });

    // 2. If primary, also update candidate_profiles table
    if (isPrimary) {
      await updateCandidateDirectFields(candidateId, {
        profilePhotoUrl: photoUrl,
        cloudinaryPublicId: publicId
      });
    }

    return {
      success: true,
      photo_url: photoUrl,
      cloudinary_public_id: publicId,
      message: 'Photograph uploaded to Cloudinary CDN and permanently saved in PostgreSQL.'
    };
  } catch (err) {
    console.error('Candidate Cloudinary upload error:', err);
    throw err;
  }
};

// Profile Change Requests for Sensitive Edits (Admin Approval Workflow)
export const getProfileChangeRequests = async (candidateId) => {
  const url = candidateId ? `/api/candidates/change-requests?candidateId=${encodeURIComponent(candidateId)}` : '/api/candidates/change-requests';
  const res = await fetch(url, { headers: getAuthHeaders() });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success || !Array.isArray(data?.data)) {
    throw new Error(data?.error || `Failed to load change requests (${res.status})`);
  }
  return data.data.map(r => ({
    id: r.id,
    candidateId: r.candidate_id,
    candidateName: r.candidate_name,
    submittedAt: r.submitted_at,
    reviewedAt: r.reviewed_at,
    status: (r.status || 'pending').toLowerCase().replace(/\s+/g, '_'),
    rawStatus: r.status,
    fieldsChanged: r.fields_changed || {
      [r.field_name || 'profile']: {
        oldValue: r.old_value,
        newValue: r.new_value
      }
    },
    fieldName: r.field_name,
    fieldLabel: r.field_label,
    oldValue: r.old_value,
    newValue: r.new_value,
    submittedNotes: r.reason,
    reviewedBy: r.reviewed_by,
    rejectionReason: r.review_notes,
    reviewNotes: r.review_notes
  }));
};

export const submitProfileChangeRequest = async (candidateId, changePayload) => {
  const submitter = changePayload.submittedBy || 'Candidate';
  const notes = changePayload.notes || 'Routine profile refresh submitted by candidate.';

  // 1. Submit directly to PostgreSQL endpoint
  try {
    const res = await fetch(`/api/candidates/${candidateId}/change-requests`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        fieldsChanged: changePayload.fieldsChanged,
        notes: notes,
        reason: notes,
        submittedBy: submitter
      })
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) {
      // Refresh notifications/alerts
      addCandidateAlert({
        id: `alt-${Date.now()}`,
        category: 'approval',
        severity: 'info',
        title: 'Profile Change Request Submitted for Admin Review',
        message: 'Your requested changes to sensitive fields have been queued for System Admin clearance in PostgreSQL.',
        time: 'Just now',
        unread: true,
        actionLabel: 'View Profile',
        actionRoute: 'profile'
      });

      // Dispatch event for instant UI and SuperAdmin queue sync
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('campaign_os_change_request_submitted', {
          detail: { candidateId, requestIds: data.request_ids }
        }));
      }

      return {
        id: data.request_ids?.[0] || `pcr-${Date.now()}`,
        status: 'pending',
        fieldsChanged: changePayload.fieldsChanged,
        submittedAt: new Date().toISOString()
      };
    } else {
      const errorMsg = data?.error || `Server responded with HTTP ${res.status} when creating change request`;
      throw new Error(errorMsg);
    }
  } catch (err) {
    console.error('Error submitting change request to PostgreSQL:', err);
    throw err;
  }
};

// SuperAdmin review action for profile change request
export const processProfileChangeRequest = async (requestId, decision, reviewNotes = null) => {
  const statusStr = decision === 'approved' ? 'Approved' : decision === 'rejected' ? 'Rejected' : 'Revision Requested';
  try {
    const res = await fetch(`/api/candidates/change-requests/${requestId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        status: statusStr,
        reviewNotes: reviewNotes || (statusStr === 'Approved' ? 'Approved by SuperAdmin HQ' : 'Rejected')
      })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Failed to update change request in PostgreSQL');
    }
    return data;
  } catch (err) {
    console.error('Error processing change request in backend:', err);
    throw err;
  }
};

// Constituency Details for Candidate (Locked to Candidate's PC/AC)
export const getConstituencyDetails = (candidateId, candidateObj = null) => {
  const candidate = candidateObj || getCandidateById(candidateId);
  const constId = candidate?.constituencyId || candidate?.ac_id || candidate?.ac_code;
  const cName = candidate?.constituencyName || candidate?.assemblyConstituency || candidate?.ac_name || candidate?.wardName || candidate?.title || '';
  const cState = candidate?.state || candidate?.state_name || '';

  // Authoritative baseline with clean zeros (no synthetic/mock contamination)
  return {
    id: constId || 'const-custom',
    name: cName,
    state: cState,
    electionType: candidate?.electionType || 'Assembly',
    requiresVerification: false,
    verificationMessage: '',
    demographics: {
      totalPopulation: 0,
      registeredVoters: 0,
      maleVoters: 0,
      femaleVoters: 0,
      urbanPercent: 0,
      ruralPercent: 0,
      genderRatio: 0,
      ageGroups: [],
      majorCommunities: []
    },
    electoralStructure: {
      totalBooths: 0,
      coveredBooths: 0,
      partiallyCoveredBooths: 0,
      uncoveredBooths: 0,
      zones: []
    },
    historicalResults: [],
    dataSources: ['Universal Electoral Data Hub (PostgreSQL)']
  };
};

// Campaign Managers Assigned to Candidate (Fetches directly from PostgreSQL REST API)
export const fetchAssignedCampaignManagersFromAPI = async (candidateId) => {
  try {
    const candidate = getCandidateById(candidateId);
    const candId = candidate?.id || candidateId;
    if (!candId) return [];

    const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';

    const [mgrsRes, teamRes] = await Promise.all([
      fetch(`/api/campaign-managers?candidateId=${encodeURIComponent(candId)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      }).then(r => r.ok ? r.json() : { success: false, data: [] }).catch(() => ({ success: false, data: [] })),
      fetch(`/api/campaign/team/${encodeURIComponent(candId)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      }).then(r => r.ok ? r.json() : { success: false, data: [] }).catch(() => ({ success: false, data: [] }))
    ]);

    const managersList = [];
    const seenIds = new Set();

    const isEligibleRole = (role, designation, tier) => {
      const d = String(designation || '').toLowerCase();
      const r = String(role || '').toLowerCase();
      const t = Number(tier) || 4;
      
      // Explicitly reject ground volunteers and booth workers
      if (d.includes('pramukh') || d.includes('panna') || d.includes('karyakarta') || d.includes('canvasser') || d.includes('volunteer')) {
        return false;
      }
      if (r.includes('volunteer') || r.includes('canvasser') || r.includes('pramukh')) {
        return false;
      }
      
      // Must be Tier 1 or 2 (Apex / Segment / Zonal Management)
      if (t <= 2 && (r.includes('manager') || r.includes('coordinator') || d.includes('manager') || d.includes('coordinator') || d.includes('zonal') || d.includes('director'))) {
        return true;
      }
      if (r === 'campaign_manager' || r === 'coordinator' || r === 'zonal_manager' || r === 'zonal_operational_manager') {
        return true;
      }
      if (d.includes('campaign manager') || d.includes('constituency coordinator') || d.includes('zonal operational manager') || d.includes('zonal manager')) {
        return true;
      }
      return false;
    };

    // 1. Process /api/campaign-managers
    if (mgrsRes?.success && Array.isArray(mgrsRes.data)) {
      mgrsRes.data.forEach(m => {
        const mId = m.id || m.managerId;
        if (!mId) return;
        const cleanStatus = m.status === 'inactive' || m.status === 'suspended' ? 'Inactive' : 'Active';
        if (cleanStatus === 'Inactive') return;

        const firstAsg = (m.assignments && m.assignments[0]) || {};
        const cleanDesignation = m.designation || m.primaryDesignation || firstAsg.designation || 'Campaign Manager';
        const cleanScope = m.operationalScope || firstAsg.operationalScopeLabel || firstAsg.operationalScope || m.zone || 'Constituency Scope';
        const cleanScopeType = m.scopeType || m.scope_level || firstAsg.operationalScope || 'Zone';

        seenIds.add(mId);
        managersList.push({
          id: mId,
          managerId: mId,
          assignmentId: firstAsg.id || `asg-${mId}`,
          name: m.name,
          email: m.email || '',
          phone: m.phone || '',
          avatar: m.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(m.name || 'manager')}`,
          designation: cleanDesignation,
          status: cleanStatus,
          scopeType: cleanScopeType,
          zone: m.zone || cleanScope,
          operationalScope: cleanScope,
          operationalScopeDetails: firstAsg.operationalScopeDetails || `Assigned to ${cleanScope}`,
          assignedVolunteersCount: Number(firstAsg.teamCount) || 0,
          activeTasksCount: 0,
          completedTasksCount: 0,
          performanceScore: 0,
          boothsCount: Number(m.boothsCount || firstAsg.boothsCount) || 0,
          wardsCount: Number(m.wardsCount || firstAsg.wardsCount) || 0,
          candidateId: candId,
          purpose: firstAsg.purpose || 'Field Mobilization & Voter Outreach'
        });
      });
    }

    // 2. Process /api/campaign/team/:candidateId
    if (teamRes?.success && Array.isArray(teamRes.data)) {
      teamRes.data.forEach(tm => {
        const mId = tm.member_id || tm.id;
        if (!mId || seenIds.has(mId)) return;
        
        const cleanStatus = tm.status === 'Inactive' || tm.status === 'Suspended' ? 'Inactive' : 'Active';
        if (cleanStatus === 'Inactive') return;

        if (isEligibleRole(tm.role, tm.designation, tm.tier_level || tm.tierLevel)) {
          seenIds.add(mId);
          const cleanDesignation = tm.designation || 'Campaign Manager';
          const cleanScope = tm.assigned_scope || tm.assigned_area || tm.ward || tm.mandal || tm.zone || 'Constituency Scope';
          const cleanScopeType = tm.scope_level || 'Zone';

          managersList.push({
            id: mId,
            managerId: mId,
            assignmentId: `asg-${mId}`,
            name: tm.name,
            email: tm.email || '',
            phone: tm.phone || '',
            avatar: tm.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(tm.name || 'manager')}`,
            designation: cleanDesignation,
            status: cleanStatus,
            scopeType: cleanScopeType,
            zone: tm.zone || cleanScope,
            operationalScope: cleanScope,
            operationalScopeDetails: `Operational lead for ${cleanScope}`,
            assignedVolunteersCount: Number(tm.volunteers_count) || 0,
            activeTasksCount: 0,
            completedTasksCount: 0,
            performanceScore: 0,
            boothsCount: Number(tm.booths_count) || 0,
            wardsCount: Number(tm.wards_count) || 0,
            candidateId: candId,
            purpose: 'Zonal Campaign Execution'
          });
        }
      });
    }

    return managersList;
  } catch (err) {
    console.error('[CandidateDashboardService] Error fetching managers from API:', err.message);
    throw err;
  }
};

// Campaign Managers Assigned to Candidate (Synchronous reader with cache support)
export const getAssignedCampaignManagers = (candidateId) => {
  if (!candidateId) return [];
  const cached = localStorage.getItem(`campaign_os_live_managers_${candidateId}`);
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch (_) {}
  }

  const allManagers = getCampaignManagers();
  const assigned = [];

  for (const m of allManagers) {
    const matchingAssignments = (m.assignments || []).filter(
      (a) => (a.isActive !== false && a.is_active !== false) && a.candidateId === candidateId
    );

    if (matchingAssignments.length > 0) {
      for (const asg of matchingAssignments) {
        assigned.push({
          id: `${m.id}-${asg.id}`,
          managerId: m.id,
          assignmentId: asg.id,
          name: m.name,
          email: m.email,
          phone: m.phone,
          avatar: m.avatar,
          designation: asg.designation || m.primaryDesignation || 'Campaign Manager',
          operationalScope: asg.operationalScopeLabel || asg.operational_scope_label || 'Constituency Scope',
          operationalScopeDetails: asg.operationalScopeDetails || asg.operational_scope_details || '',
          assignedVolunteersCount: Number(asg.teamCount || asg.metrics?.teamMembers) || 0,
          activeTasksCount: Number(asg.metrics?.activeTasks) || 0,
          completedTasksCount: Number(asg.metrics?.completedTasks) || 0,
          performanceScore: Number(asg.metrics?.performancePercent) || 0,
          status: m.status || 'Active',
          scopeType: 'Zone',
          zone: asg.operationalScopeLabel || 'Zone 1',
          boothsCount: Number(asg.boothsCount || asg.booths_count) || 0,
          wardsCount: Number(asg.wardsCount || asg.wards_count) || 0,
          permissions: asg.permissions || ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity'],
          purpose: asg.purpose || 'Field Mobilization & Voter Outreach'
        });
      }
    }
  }

  return assigned;
};

// Assign Existing Campaign Manager to Candidate (With Backend API Sync & Audit Log)
export const assignExistingManagerToCandidate = async (candidateId, {
  managerId,
  designation,
  operationalScope,
  operationalScopeLabel,
  operationalScopeDetails,
  boothsCount,
  wardsCount,
  purpose,
  permissions,
  electionType,
  electionTypeName,
  campaignId
}) => {
  const candidate = getCandidateById(candidateId);
  const allManagers = getCampaignManagers();
  const managerIndex = allManagers.findIndex((m) => m.id === managerId);
  if (managerIndex === -1) return null;

  const assignmentId = `asg-${Date.now()}`;
  const newAssignment = {
    id: assignmentId,
    title: `${candidate?.name || 'Candidate'} - ${operationalScopeLabel || 'Operational Scope'}`,
    electionType: electionType || candidate?.electionType || 'assembly',
    electionTypeName: electionTypeName || candidate?.electionTypeName || 'Vidhan Sabha (Assembly)',
    candidateId: candidate?.id || candidateId,
    candidateName: candidate?.name || 'Candidate',
    candidateParty: candidate?.party || 'Party',
    constituencyId: candidate?.constituencyId || 'const-01',
    constituencyName: candidate?.constituencyName || 'Constituency',
    operationalScope: operationalScope || 'wards',
    operationalScopeLabel: operationalScopeLabel || 'Operational Scope',
    operationalScopeDetails: operationalScopeDetails || `Assigned ${boothsCount || 10} booths in ${operationalScopeLabel || 'territory'}`,
    designation: designation || 'Ground Operations Manager',
    purpose: purpose || 'Field Mobilization & Voter Outreach',
    boothsCount: Number(boothsCount) || 10,
    wardsCount: Number(wardsCount) || 1,
    teamCount: 18,
    permissions: permissions || ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity'],
    createdAt: new Date().toISOString(),
    isActive: true,
    metrics: {
      teamMembers: 18,
      activeTasks: 4,
      completedTasks: 0,
      pendingTasks: 4,
      booths: Number(boothsCount) || 10,
      volunteers: 18,
      performancePercent: 92,
      doorVisits: 0,
      surveysCompleted: 0
    }
  };

  // 1. Update local storage cache
  allManagers[managerIndex].assignments = [newAssignment, ...(allManagers[managerIndex].assignments || [])];
  localStorage.setItem('campaign_os_managers', JSON.stringify(allManagers));

  // 2. Dispatch to Backend API for PostgreSQL persistence & Audit Trail
  const token = getCandidateAuthToken();
  if (!token || token.startsWith('jwt-')) {
    throw new Error('Authentication required: valid session token missing.');
  }
  const syncRes = await fetch(`/api/campaign-managers/${managerId}/assignments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      id: assignmentId,
      managerId,
      managerName: allManagers[managerIndex].name,
      candidateId: candidate?.id || candidateId,
      candidateName: candidate?.name || 'Candidate',
      campaignId: campaignId || `camp-${candidate?.id || candidateId}`,
      electionType: electionType || candidate?.electionType || 'assembly',
      electionTypeName: electionTypeName || candidate?.electionTypeName || 'Vidhan Sabha',
      constituencyId: candidate?.constituencyId,
      constituencyName: candidate?.constituencyName,
      operationalScope,
      operationalScopeLabel,
      operationalScopeDetails: newAssignment.operationalScopeDetails,
      designation,
      purpose,
      boothsCount: Number(boothsCount) || 10,
      wardsCount: Number(wardsCount) || 1,
      permissions: permissions || ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity']
    })
  });
  if (!syncRes.ok) {
    const errBody = await syncRes.json().catch(() => ({}));
    throw new Error(errBody.error || `Failed to save campaign manager assignment (${syncRes.status})`);
  }

  // 3. Add Candidate Alert
  addCandidateAlert({
    id: `alt-${Date.now()}`,
    category: 'team',
    severity: 'info',
    title: `Campaign Manager Assigned: ${allManagers[managerIndex].name}`,
    message: `Assigned as ${designation} covering ${operationalScopeLabel}. Delegated permissions activated.`,
    time: 'Just now',
    unread: true,
    actionLabel: 'View Managers',
    actionRoute: 'managers'
  });

  return newAssignment;
};

// Update existing Campaign Manager Assignment
export const updateManagerAssignmentInService = async (candidateId, managerId, assignmentId, updatedData) => {
  const allManagers = getCampaignManagers();
  const managerIndex = allManagers.findIndex((m) => m.id === managerId);
  if (managerIndex !== -1) {
    const asgIndex = (allManagers[managerIndex].assignments || []).findIndex((a) => a.id === assignmentId);
    if (asgIndex !== -1) {
      allManagers[managerIndex].assignments[asgIndex] = {
        ...allManagers[managerIndex].assignments[asgIndex],
        ...updatedData
      };
      localStorage.setItem('campaign_os_managers', JSON.stringify(allManagers));
    }
  }

  // Backend Sync
  const token = getCandidateAuthToken();
  if (!token || token.startsWith('jwt-')) {
    throw new Error('Authentication required: valid session token missing.');
  }
  const updateRes = await fetch(`/api/campaign-managers/${managerId}/assignments/${assignmentId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(updatedData)
  });
  if (!updateRes.ok) {
    const errBody = await updateRes.json().catch(() => ({}));
    throw new Error(errBody.error || `Failed to update manager assignment (${updateRes.status})`);
  }

  return true;
};

// Deactivate / Unassign Campaign Manager Assignment
export const deactivateManagerAssignmentInService = async (candidateId, managerId, assignmentId) => {
  const allManagers = getCampaignManagers();
  const managerIndex = allManagers.findIndex((m) => m.id === managerId);
  if (managerIndex !== -1) {
    allManagers[managerIndex].assignments = (allManagers[managerIndex].assignments || []).filter((a) => a.id !== assignmentId);
    localStorage.setItem('campaign_os_managers', JSON.stringify(allManagers));
  }

  // Backend Sync
  const token = getCandidateAuthToken();
  if (!token || token.startsWith('jwt-')) {
    throw new Error('Authentication required: valid session token missing.');
  }
  const deleteRes = await fetch(`/api/campaign-managers/${managerId}/assignments/${assignmentId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  if (!deleteRes.ok) {
    const errBody = await deleteRes.json().catch(() => ({}));
    throw new Error(errBody.error || `Failed to deactivate manager assignment (${deleteRes.status})`);
  }

  return true;
};

// Tasks Engine: Personal Tasks & Delegated CM Tasks
export const getCandidatePersonalTasks = (candidateId) => {
  if (!candidateId) return [];
  const data = localStorage.getItem(`${STORAGE_KEYS.PERSONAL_TASKS}_${candidateId}`);
  if (data) {
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
      console.error(e);
    }
  }
  return [];
};

export const createCandidatePersonalTask = (candidateId, taskData) => {
  const tasks = getCandidatePersonalTasks(candidateId);
  const newTask = {
    id: `ct-${Date.now()}`,
    candidateId,
    type: 'personal',
    title: taskData.title,
    description: taskData.description || '',
    location: taskData.location || 'Constituency Field Area',
    priority: taskData.priority || 'Medium',
    status: 'Pending',
    dueDate: taskData.dueDate || new Date().toISOString(),
    assignedTo: 'Self (Candidate)',
    category: taskData.category || 'General'
  };

  const updated = [newTask, ...tasks];
  localStorage.setItem(`${STORAGE_KEYS.PERSONAL_TASKS}_${candidateId}`, JSON.stringify(updated));
  return newTask;
};

export const togglePersonalTaskStatus = (taskId, candidateId) => {
  const tasks = getCandidatePersonalTasks(candidateId);
  const index = tasks.findIndex((t) => t.id === taskId);
  if (index === -1) return null;

  tasks[index].status = tasks[index].status === 'Completed' ? 'Pending' : 'Completed';
  if (candidateId) {
    localStorage.setItem(`${STORAGE_KEYS.PERSONAL_TASKS}_${candidateId}`, JSON.stringify(tasks));
  }
  return tasks[index];
};

const getCandidateAuthToken = () => {
  if (typeof localStorage === 'undefined') return '';
  try {
    return (
      localStorage.getItem('campaign_os_token') ||
      localStorage.getItem('auth_token') ||
      localStorage.getItem('token') ||
      ''
    );
  } catch (_) {
    return '';
  }
};

const cleanIdValue = (val) => {
  if (val === undefined || val === null) return null;
  const str = String(val).trim();
  if (!str || str === 'undefined' || str === 'null') return null;
  return str;
};

const getSessionUserFallback = () => {
  if (typeof localStorage === 'undefined') return null;
  try {
    const rawUser = localStorage.getItem('campaign_os_current_user') || localStorage.getItem('user');
    if (!rawUser) return null;
    return JSON.parse(rawUser);
  } catch (_) {
    return null;
  }
};

const getSessionCandidateIdFallback = () => {
  const parsed = getSessionUserFallback();
  return parsed?.candidateId || parsed?.id || parsed?.userId || null;
};

const resolveCandidateScopeId = (candidateId) => {
  if (!candidateId) return getSessionCandidateIdFallback();
  const sessionUser = getSessionUserFallback();
  const candidate = getCandidateById(candidateId, sessionUser);
  return candidate?.id || candidateId;
};

const setScopedCMTasksCache = (candidateId, tasks) => {
  if (typeof localStorage === 'undefined' || !candidateId) return;
  try {
    localStorage.removeItem(STORAGE_KEYS.CM_TASKS);
    localStorage.setItem(`${STORAGE_KEYS.CM_TASKS}_${candidateId}`, JSON.stringify(Array.isArray(tasks) ? tasks : []));
  } catch (_) {}
};

// Campaign Manager Tasks delegated by Candidate (Authoritative PostgreSQL API only)
export const fetchCandidateCMTasksFromAPI = async (candidateId) => {
  const candId = resolveCandidateScopeId(candidateId);
  if (!candId) return [];

  const token = getCandidateAuthToken();
  if (!token) {
    throw new Error('Authentication required: Please log in to load candidate tasks.');
  }

  const res = await fetch(`/api/candidate/tasks?candidateId=${encodeURIComponent(candId)}`, {
    headers: {
      'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    }
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !Array.isArray(json.data)) {
    throw new Error(json?.error || `Failed to load candidate tasks (${res.status})`);
  }

  const normalized = json.data.map((t) => ({
    ...t,
    source: t.source || 'scoped_tasks',
    status: normalizeTaskStatus(t.status) || t.status
  }));
  return normalized;
};

export const getCandidateCMTasks = () => {
  return [];
};

export const createCandidateTaskForCM = async (candidateId, taskData) => {
  const sessionUser = getSessionUserFallback();
  const cleanTargetCandId = cleanIdValue(candidateId);
  const sessionUserMatches = Boolean(
    sessionUser && (
      !cleanTargetCandId ||
      [
        sessionUser.id,
        sessionUser.userId,
        sessionUser.candidateId,
        sessionUser.assignedCandidateId,
        sessionUser.dbId
      ]
        .map(cleanIdValue)
        .filter(Boolean)
        .includes(cleanTargetCandId)
    )
  );
  const candidate = getCandidateById(candidateId, sessionUserMatches ? sessionUser : null);
  const candId = cleanIdValue(candidate?.id) || resolveCandidateScopeId(candidateId);
  if (!candId) {
    throw new Error('Candidate context is required to create a campaign manager task.');
  }

  const token = getCandidateAuthToken();
  if (!token) {
    throw new Error('Authentication required: Please log in as a Candidate or Admin before assigning tasks.');
  }

  const canonicalStatus = normalizeTaskStatus(taskData.status) || 'Assigned';
  const verifiedCampaignId =
    cleanIdValue(taskData?.campaignId) ||
    cleanIdValue(candidate?.campaignId) ||
    (sessionUserMatches ? cleanIdValue(sessionUser?.campaignId ?? sessionUser?.campaign_id) : null);

  const res = await fetch('/api/candidate/tasks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    },
    body: JSON.stringify({
      id: taskData.id || undefined,
      candidateId: candId,
      ...(verifiedCampaignId ? { campaignId: verifiedCampaignId } : {}),
      managerId: taskData.assignedManagerId || taskData.managerId,
      assignedManagerName: taskData.assignedManagerName,
      managerDesignation: taskData.managerDesignation,
      ...(Array.isArray(taskData.volunteerIds) ? { volunteerIds: taskData.volunteerIds } : {}),
      title: taskData.title,
      description: taskData.description,
      operationalScope: taskData.operationalScope,
      state: taskData.state,
      district: taskData.district,
      pc: taskData.pc,
      ac: taskData.ac,
      acId: taskData.acId,
      zone: taskData.zone,
      zoneId: taskData.zoneId,
      boothsRelated: taskData.boothsRelated,
      priority: taskData.priority,
      status: canonicalStatus,
      dueDate: taskData.dueDate,
      startDate: taskData.startDate,
      instructions: taskData.instructions,
      taskRoute: taskData.taskRoute || (Array.isArray(taskData.volunteerIds) && taskData.volunteerIds.length > 0 && !taskData.assignedManagerId && !taskData.managerId ? 'direct_volunteer' : 'manager_mandate'),
      measurableTarget: taskData.measurableTarget,
      evidenceRequirements: taskData.evidenceRequirements,
      reviewRequirements: taskData.reviewRequirements,
      parentTaskId: taskData.parentTaskId
    })
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to create candidate task (HTTP ${res.status})`);
  }

  const rawCreated = json.data || { id: json.id, candidateId: candId, ...taskData, status: canonicalStatus };
  const createdTask = {
    ...rawCreated,
    source: rawCreated.source || 'scoped_tasks',
    status: normalizeTaskStatus(rawCreated.status) || canonicalStatus
  };

  addCandidateAlert({
    id: `alt-${Date.now()}`,
    category: 'task',
    severity: 'info',
    title: `Delegated Task: ${taskData.title}`,
    message: `Mandate assigned to ${taskData.assignedManagerName || 'Campaign Manager'} covering ${taskData.operationalScope || 'scope'}.`,
    time: 'Just now',
    unread: true,
    actionLabel: 'View Task',
    actionRoute: 'tasks'
  });

  return createdTask;
};

// Candidate Reviews Task Submitted by CM (Approve -> Completed, Reject, or Request Revision/Correction)
export const reviewCMTaskByCandidate = async (taskId, action, feedback, candidateId = null, options = {}) => {
  if (!taskId) {
    throw new Error('Task identifier is required to submit a review decision.');
  }

  const token = getCandidateAuthToken();
  if (!token) {
    throw new Error('Authentication required: Please log in before reviewing task submissions.');
  }

  const normalizedAction = String(action || '').toLowerCase().trim();
  const trimmedFeedback = String(feedback || '').trim();

  if (
    (normalizedAction === 'request_revision' || normalizedAction === 'request_correction' || normalizedAction === 'correction_required') &&
    !trimmedFeedback
  ) {
    throw new Error('Correction notes are mandatory when requesting revisions.');
  }

  let defaultFeedback = trimmedFeedback;
  if (!defaultFeedback) {
    if (normalizedAction === 'approve' || normalizedAction === 'approved') {
      defaultFeedback = 'Approved by Candidate. Direct operational sign-off completed.';
    } else if (normalizedAction === 'approve_only') {
      defaultFeedback = 'Approved by Candidate with review note logged.';
    } else if (normalizedAction === 'reject' || normalizedAction === 'rejected') {
      defaultFeedback = 'Rejected. Objectives not met.';
    }
  }

  const res = await fetch(`/api/candidate/tasks/${encodeURIComponent(taskId)}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    },
    body: JSON.stringify({
      action: normalizedAction,
      feedback: defaultFeedback,
      reviewFeedback: defaultFeedback,
      ...(options?.taskSource ? { taskSource: options.taskSource } : {})
    })
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to submit task review decision (HTTP ${res.status})`);
  }

  const resolvedCandId = resolveCandidateScopeId(candidateId || json.data?.candidateId);
  if (resolvedCandId) {
    await fetchCandidateCMTasksFromAPI(resolvedCandId);
  }

  return json.data || json;
};

// Update Task Status / Reassign / Deadline / Priority
export const updateCandidateCMTask = async (taskId, updateData, candidateId = null) => {
  if (!taskId) {
    throw new Error('Task identifier is required to update task.');
  }

  const token = getCandidateAuthToken();
  if (!token) {
    throw new Error('Authentication required: Please log in before updating candidate tasks.');
  }

  const res = await fetch(`/api/candidate/tasks/${encodeURIComponent(taskId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    },
    body: JSON.stringify(updateData || {})
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to update candidate task (HTTP ${res.status})`);
  }

  const resolvedCandId = resolveCandidateScopeId(candidateId || json.data?.candidateId);
  if (resolvedCandId) {
    await fetchCandidateCMTasksFromAPI(resolvedCandId);
  }

  return json.data || json;
};

// Delete Candidate Task
export const deleteCandidateCMTask = async (taskId, candidateId = null) => {
  if (!taskId) {
    throw new Error('Task identifier is required to delete task.');
  }

  const token = getCandidateAuthToken();
  if (!token) {
    throw new Error('Authentication required: Please log in before deleting candidate tasks.');
  }

  const res = await fetch(`/api/candidate/tasks/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
    headers: {
      'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    }
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to delete candidate task (HTTP ${res.status})`);
  }

  const resolvedCandId = resolveCandidateScopeId(candidateId);
  if (resolvedCandId) {
    await fetchCandidateCMTasksFromAPI(resolvedCandId);
  }

  return true;
};

// Public Issues Tracker
export const getPublicIssues = (candidateId) => {
  if (!candidateId) return [];
  const data = localStorage.getItem(`${STORAGE_KEYS.PUBLIC_ISSUES}_${candidateId}`);
  if (data) {
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
      console.error(e);
    }
  }
  return [];
};

export const updatePublicIssueStatus = (issueId, newStatus, candidateId) => {
  const issues = getPublicIssues(candidateId);
  const index = issues.findIndex((i) => i.id === issueId);
  if (index === -1) return null;

  issues[index].status = newStatus;
  if (candidateId) {
    localStorage.setItem(`${STORAGE_KEYS.PUBLIC_ISSUES}_${candidateId}`, JSON.stringify(issues));
  }
  return issues[index];
};

// Notification Alerts
export const getCandidateAlerts = (candidateId) => {
  if (!candidateId) return [];
  const data = localStorage.getItem(`${STORAGE_KEYS.ALERTS}_${candidateId}`);
  if (data) {
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
      console.error(e);
    }
  }
  return [];
};

export const markAlertAsRead = (alertId, candidateId) => {
  const alerts = getCandidateAlerts(candidateId);
  const index = alerts.findIndex((a) => a.id === alertId);
  if (index !== -1) {
    alerts[index].unread = false;
    if (candidateId) {
      localStorage.setItem(`${STORAGE_KEYS.ALERTS}_${candidateId}`, JSON.stringify(alerts));
    }
  }
  return alerts;
};

export const addCandidateAlert = (newAlert, candidateId) => {
  const cId = candidateId || newAlert?.candidateId;
  if (!cId) return [newAlert];
  const alerts = getCandidateAlerts(cId);
  const updated = [newAlert, ...alerts];
  localStorage.setItem(`${STORAGE_KEYS.ALERTS}_${cId}`, JSON.stringify(updated));
  return updated;
};

// AI Strategic Insights Actions (Apply Recommended Action)
export const applyAIRecommendedAction = (candidateId, weakAreaId) => {
  const insight = (STRATEGY_INSIGHTS?.weakAreas || []).find((w) => w.id === weakAreaId);
  if (!insight) return null;

  // Execute corresponding action
  if (insight.actionType === 'dispatch_volunteers') {
    createCandidateTaskForCM(candidateId, {
      title: `Urgent: Onboard Volunteers for Unmanned Booths (${insight.location})`,
      description: insight.recommendedAction,
      assignedManagerId: insight.actionPayload?.managerId,
      assignedManagerName: 'Campaign Manager',
      managerDesignation: 'Zonal Campaign Incharge',
      operationalScope: insight.location,
      priority: 'Urgent',
      dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      boothsRelated: 'Assigned Polling Stations'
    });
  } else if (insight.actionType === 'schedule_townhall') {
    createCandidatePersonalTask(candidateId, {
      title: `Emergency Townhall in ${insight.location}`,
      description: insight.recommendedAction,
      location: insight.actionPayload?.location || insight.location,
      priority: 'Urgent',
      category: 'Public Meeting',
      dueDate: new Date(Date.now() + 86400000).toISOString()
    });
  } else if (insight.actionType === 'escalate_tasks') {
    addCandidateAlert({
      id: `alt-${Date.now()}`,
      category: 'task',
      severity: 'warning',
      title: `Automated Task Escalation Nudge Dispatched`,
      message: `System pinged campaign manager and reassigned idle volunteers for ${insight.location}.`,
      time: 'Just now',
      unread: true,
      actionLabel: 'View CM Tasks',
      actionRoute: 'tasks'
    }, candidateId);
  }

  return { success: true, message: `Action "${insight.title}" successfully applied.` };
};

// ==========================================
// Phase 4E: Live Campaign Performance & Telemetry APIs
// ==========================================

const getPerformanceAuthHeaders = () => {
  const token = getCandidateAuthToken();
  if (!token || token.startsWith('jwt-')) {
    throw new Error('Authentication required: valid session token missing.');
  }
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };
};

/**
 * Fetch server-authoritative live campaign KPIs from PostgreSQL
 */
export const getCampaignPerformanceApi = async (candidateId, campaignId, timeRange = '7d', zone = 'all') => {
  try {
    const params = new URLSearchParams();
    if (candidateId) params.append('candidateId', candidateId);
    if (campaignId) params.append('campaignId', campaignId);
    if (timeRange) params.append('timeRange', timeRange);
    if (zone && zone !== 'all') params.append('zone', zone);

    const res = await fetch(`/api/performance/campaign?${params.toString()}`, {
      headers: getPerformanceAuthHeaders(candidateId)
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();
    return data.success ? data.data : null;
  } catch (err) {
    console.warn('[Performance API] Failed to fetch live campaign KPIs:', err.message);
    return null;
  }
};

/**
 * Fetch individual volunteer task and attendance performance from PostgreSQL
 */
export const getVolunteerPerformanceApi = async (candidateId) => {
  try {
    const params = new URLSearchParams();
    if (candidateId) params.append('candidateId', candidateId);

    const res = await fetch(`/api/performance/volunteers?${params.toString()}`, {
      headers: getPerformanceAuthHeaders(candidateId)
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();
    return data.success ? data.data : [];
  } catch (err) {
    console.warn('[Performance API] Failed to fetch volunteer performance:', err.message);
    return [];
  }
};

/**
 * Fetch team and cluster operational metrics from PostgreSQL
 */
export const getTeamPerformanceApi = async (candidateId) => {
  try {
    const params = new URLSearchParams();
    if (candidateId) params.append('candidateId', candidateId);

    const res = await fetch(`/api/performance/teams?${params.toString()}`, {
      headers: getPerformanceAuthHeaders(candidateId)
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();
    return data.success ? data.data : [];
  } catch (err) {
    console.warn('[Performance API] Failed to fetch team performance:', err.message);
    return [];
  }
};

/**
 * Fetch campaign manager supervision performance from PostgreSQL
 */
export const getManagerPerformanceApi = async (candidateId) => {
  try {
    const params = new URLSearchParams();
    if (candidateId) params.append('candidateId', candidateId);

    const res = await fetch(`/api/performance/managers?${params.toString()}`, {
      headers: getPerformanceAuthHeaders(candidateId)
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();
    return data.success ? data.data : [];
  } catch (err) {
    console.warn('[Performance API] Failed to fetch manager performance:', err.message);
    return [];
  }
};

/**
 * Fetch 7-day attendance trends from PostgreSQL
 */
export const getPerformanceTrendsApi = async (candidateId) => {
  try {
    const params = new URLSearchParams();
    if (candidateId) params.append('candidateId', candidateId);

    const res = await fetch(`/api/performance/trends?${params.toString()}`, {
      headers: getPerformanceAuthHeaders(candidateId)
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();
    return data.success ? data.data : [];
  } catch (err) {
    console.warn('[Performance API] Failed to fetch performance trends:', err.message);
    return [];
  }
};

/**
 * Fetch recent volunteers from PostgreSQL
 */
export const getPerformanceRecentVolunteersApi = async (candidateId, timeRange = '7d', zone = 'all') => {
  try {
    const params = new URLSearchParams();
    if (candidateId) params.append('candidateId', candidateId);
    if (timeRange) params.append('timeRange', timeRange);
    if (zone && zone !== 'all') params.append('zone', zone);

    const res = await fetch(`/api/performance/recent-volunteers?${params.toString()}`, {
      headers: getPerformanceAuthHeaders(candidateId)
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();
    return data.success ? data.data : [];
  } catch (err) {
    console.warn('[Performance API] Failed to fetch recent volunteers:', err.message);
    return [];
  }
};

/**
 * Fetch campaign activities from PostgreSQL
 */
export const getPerformanceActivitiesApi = async (candidateId, timeRange = '7d', zone = 'all') => {
  try {
    const params = new URLSearchParams();
    if (candidateId) params.append('candidateId', candidateId);
    if (timeRange) params.append('timeRange', timeRange);
    if (zone && zone !== 'all') params.append('zone', zone);

    const res = await fetch(`/api/performance/activities?${params.toString()}`, {
      headers: getPerformanceAuthHeaders(candidateId)
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();
    return data.success ? data.data : [];
  } catch (err) {
    console.warn('[Performance API] Failed to fetch campaign activities:', err.message);
    return [];
  }
};

/**
 * Multi-Candidacy Management API Services (PostgreSQL Source of Truth)
 */
export const fetchCandidateCandidaciesApi = async (candidateId) => {
  try {
    const params = new URLSearchParams();
    if (candidateId) params.append('candidateId', candidateId);

    const res = await fetch(`/api/candidate/candidacies?${params.toString()}`, {
      headers: getPerformanceAuthHeaders(candidateId)
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    return json.success ? json.data : [];
  } catch (err) {
    console.warn('[Candidacies API] Failed to fetch candidacies:', err.message);
    return [];
  }
};

export const createCandidateCandidacyApi = async (candidacyData) => {
  try {
    const res = await fetch('/api/candidate/candidacies', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getPerformanceAuthHeaders(candidacyData?.candidateId)
      },
      body: JSON.stringify(candidacyData)
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (err) {
    console.error('[Candidacies API] Failed to create candidacy:', err.message);
    throw err;
  }
};

export const updateCandidateCandidacyApi = async (id, candidacyData) => {
  try {
    const res = await fetch(`/api/candidate/candidacies/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getPerformanceAuthHeaders(candidacyData?.candidateId)
      },
      body: JSON.stringify(candidacyData)
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (err) {
    console.error('[Candidacies API] Failed to update candidacy:', err.message);
    throw err;
  }
};

export const deleteCandidateCandidacyApi = async (id, candidateId) => {
  try {
    const res = await fetch(`/api/candidate/candidacies/${id}`, {
      method: 'DELETE',
      headers: getPerformanceAuthHeaders(candidateId)
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    return json.success;
  } catch (err) {
    console.error('[Candidacies API] Failed to delete candidacy:', err.message);
    throw err;
  }
};

export const resolveMandateChangeRequestApi = async (taskId, reqId, decision, responseNote = '') => {
  const token = getCandidateAuthToken();
  if (!token) throw new Error('Authentication required');
  const res = await fetch(`/api/candidate/tasks/${encodeURIComponent(taskId)}/change-requests/${encodeURIComponent(reqId)}/resolve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    },
    body: JSON.stringify({ decision, responseNote })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to resolve change request (${res.status})`);
  }
  return json.data || json;
};

export const fetchTaskReviewHistoryApi = async (taskId) => {
  const token = getCandidateAuthToken();
  if (!token) throw new Error('Authentication required');
  const res = await fetch(`/api/candidate/tasks/${encodeURIComponent(taskId)}/review-history`, {
    headers: {
      'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    }
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to fetch review history (${res.status})`);
  }
  return Array.isArray(json.data) ? json.data : [];
};

export const fetchCommunicationConfigApi = async (candidateId, campaignId) => {
  const token = getCandidateAuthToken();
  if (!token) throw new Error('Authentication required');
  const params = new URLSearchParams();
  if (candidateId) params.set('candidateId', candidateId);
  if (campaignId) params.set('campaignId', campaignId);
  const res = await fetch(`/api/communication/config?${params.toString()}`, {
    headers: {
      'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    }
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to fetch communication config (${res.status})`);
  }
  return json.data;
};

export const saveCommunicationConfigApi = async (payload) => {
  const token = getCandidateAuthToken();
  if (!token) throw new Error('Authentication required');
  const res = await fetch('/api/communication/config', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    },
    body: JSON.stringify(payload || {})
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to save communication config (${res.status})`);
  }
  return json.data;
};

export const fetchCampaignAdminDataApi = async (candidateId) => {
  const token = getCandidateAuthToken();
  if (!token) throw new Error('Authentication required');
  const params = candidateId ? `?candidateId=${encodeURIComponent(candidateId)}` : '';
  const res = await fetch(`/api/campaign-admin/data${params}`, {
    headers: {
      'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    }
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to fetch campaign admin data (${res.status})`);
  }
  return json.data;
};

export const updateCampaignSetupApi = async (payload) => {
  const token = getCandidateAuthToken();
  if (!token) throw new Error('Authentication required');
  const res = await fetch('/api/campaign-admin/update', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    },
    body: JSON.stringify(payload || {})
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to update campaign setup (${res.status})`);
  }
  return json;
};
