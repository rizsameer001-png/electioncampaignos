import { campaignFinanceService } from '../../services/campaignFinanceService.js';
import React, { useState, useEffect } from 'react';
import electoralHubService from '../../services/electoralHubService.js';
import { getConstituenciesApi, getConstituencyByIdApi } from '../../services/api.js';

import {
  getStoredCandidates,
  getCandidateById,
  resolvePartyName,
  resolveConstituencyName,
  updateCandidateDirectFields,
  uploadCandidatePhotoToCloudinary,
  getProfileChangeRequests,
  submitProfileChangeRequest,
  fetchCandidateProfileFromBackend,
  fetchCandidatePhotosApi,
  setPrimaryCandidatePhotoApi,
  deleteCandidatePhotoApi,
  getConstituencyDetails,
  getAssignedCampaignManagers,
  fetchAssignedCampaignManagersFromAPI,
  assignExistingManagerToCandidate,
  getCandidatePersonalTasks,
  createCandidatePersonalTask,
  togglePersonalTaskStatus,
  getCandidateCMTasks,
  fetchCandidateCMTasksFromAPI,
  createCandidateTaskForCM,
  reviewCMTaskByCandidate,
  updateCandidateCMTask,
  deleteCandidateCMTask,
  getPublicIssues,
  updatePublicIssueStatus,
  getCandidateAlerts,
  markAlertAsRead,
  applyAIRecommendedAction,
  fetchCandidateCandidaciesApi,
  resolveMandateChangeRequestApi
} from '../../services/candidateDashboardService.js';

import { SuperAdminCandidacyScopeModal } from './SuperAdminCandidacyScopeModal.jsx';


import { CandidateNavigation } from './CandidateNavigation.jsx';
import { CandidateOverviewTab } from './CandidateOverviewTab.jsx';
import { CandidateProfileTab } from './CandidateProfileTab.jsx';
import { CandidateConstituencyTab } from './CandidateConstituencyTab.jsx';
import { CandidateCampaignManagersTab } from './CandidateCampaignManagersTab.jsx';
import { CandidateVolunteersTab } from './CandidateVolunteersTab.jsx';
import { CandidateTeamTab } from './CandidateTeamTab.jsx';
import { CandidateTasksTab } from './CandidateTasksTab.jsx';
import { CandidateCampaignActivitiesTab } from './CandidateCampaignActivitiesTab.jsx';
import { CandidateSurveysTab } from './CandidateSurveysTab.jsx';
import { CandidateIssuesTab } from './CandidateIssuesTab.jsx';
import { CandidateBudgetTab } from './CandidateBudgetTab.jsx';
import { CandidateCampaignReviewTab } from './CandidateCampaignReviewTab.jsx';
import { CandidateNotificationsModal } from './CandidateNotificationsModal.jsx';
import { CreateCandidateTaskModal } from './CreateCandidateTaskModal.jsx';
import { CentralDashboard } from '../dashboard/CentralDashboard.jsx';
import { FieldTelemetryDashboard } from '../telemetry/FieldTelemetryDashboard.jsx';
import UserElectionCountdown from '../roadmap/UserElectionCountdown.jsx';

import { useAuth } from '../../context/AuthContext.jsx';
import {
  User,
  ShieldCheck,
  Building,
  MapPin,
  CheckSquare,
  Bell,
  RefreshCw,
  Layers,
  Lock,
  AlertTriangle
} from 'lucide-react';
import { normalizeTaskStatus, isTaskOverdue } from '../../utils/canonicalTaskStatus.js';

export const CandidateDashboardRoot = ({ setActiveView, requestedTab, onClearRequestedTab }) => {
  const { currentUser, updateUserProfile } = useAuth();

  // Determine active candidate id strictly from authenticated user / session
  const authorizedCandidateId = currentUser?.role === 'candidate'
    ? (currentUser?.id || currentUser?.candidateId || currentUser?.userId || currentUser?.dbId || '')
    : (currentUser?.candidateId || currentUser?.id || '');

  const [activeTab, setActiveTab] = useState(requestedTab?.tab || 'overview');
  const [cameFromCampaignAdmin, setCameFromCampaignAdmin] = useState(Boolean(requestedTab?.fromCampaignAdmin));
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (requestedTab?.tab) {
      setActiveTab(requestedTab.tab);
      if (requestedTab.fromCampaignAdmin) {
        setCameFromCampaignAdmin(true);
      }
      if (typeof onClearRequestedTab === 'function') {
        onClearRequestedTab();
      }
    }
  }, [requestedTab?.nonce, requestedTab?.tab]);
  const [isAlertsModalOpen, setIsAlertsModalOpen] = useState(false);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [taskPreselectedManager, setTaskPreselectedManager] = useState(null);
  const [isScopeModalOpen, setIsScopeModalOpen] = useState(false);

  // Multi-Candidacy state loaded from PostgreSQL
  const [candidacies, setCandidacies] = useState([]);
  const [activeCandidacyId, setActiveCandidacyId] = useState(null);

  // Core Data States strictly derived from authorized candidate
  const [candidate, setCandidate] = useState(getCandidateById(authorizedCandidateId, currentUser));
  const [constituency, setConstituency] = useState(getConstituencyDetails(authorizedCandidateId, candidate));
  const [managers, setManagers] = useState(getAssignedCampaignManagers(authorizedCandidateId));
  const [personalTasks, setPersonalTasks] = useState(getCandidatePersonalTasks(authorizedCandidateId));
  const [cmTasks, setCmTasks] = useState([]);
  const [tasksLoadError, setTasksLoadError] = useState(null);
  const [changeRequests, setChangeRequests] = useState([]);
  const [publicIssues, setPublicIssues] = useState(getPublicIssues(authorizedCandidateId));
  const [alerts, setAlerts] = useState(getCandidateAlerts(authorizedCandidateId));
  const [budgetData, setBudgetData] = useState(null);
  const [surveyData, setSurveyData] = useState(null);

  // Sync state when authenticated user or active candidacy changes
  const refreshAllData = async (candId, selectedCandidacyId = null) => {
    if (!candId) return;
    let activeCand = getCandidateById(candId, currentUser);

    // Fetch real candidacies from PostgreSQL
    const fetchedCandidacies = await fetchCandidateCandidaciesApi(candId);
    const seen = new Set();
    const uniqueCandidacies = (fetchedCandidacies || []).filter(c => {
      const sig = `${c.candidate_id || ''}_${c.election_type || ''}_${c.ac_id || ''}_${c.pc_id || ''}_${c.ward_id || ''}_${c.constituency_name || c.title || ''}`;
      if (seen.has(sig)) return false;
      seen.add(sig);
      return true;
    });
    setCandidacies(uniqueCandidacies);

    let activeCandScope = null;
    if (uniqueCandidacies && uniqueCandidacies.length > 0) {
      if (selectedCandidacyId) {
        activeCandScope = uniqueCandidacies.find(c => String(c.id) === String(selectedCandidacyId));
      }
      if (!activeCandScope) {
        activeCandScope = uniqueCandidacies.find(c => c.is_primary) || uniqueCandidacies[0];
      }
      setActiveCandidacyId(activeCandScope?.id);

      // Mutate candidate profile in view to match active candidacy scope
      const etLower = String(activeCandScope.election_type_id || activeCandScope.election_type || '').toLowerCase();
      const resolvedConstituencyType = etLower.includes('parliament') || etLower.includes('lok') ? 'PC' :
                                       etLower.includes('assembly') || etLower.includes('vidhan') ? 'AC' :
                                       etLower.includes('municipal') || etLower.includes('ward') ? 'Ward' : 'Panchayat';

      activeCand = {
        ...activeCand,
        candidateId: activeCand?.candidateId || activeCandScope.candidate_id || currentUser?.candidateId || null,
        campaignId: activeCand?.campaignId || activeCandScope.campaign_id || currentUser?.campaignId || null,
        electionType: activeCandScope.election_type_id || activeCandScope.election_type,
        electionTypeName: activeCandScope.election_type_name || activeCandScope.election_type,
        constituencyType: resolvedConstituencyType,
        constituencyName: activeCandScope.constituency_name || activeCandScope.title || activeCandScope.ward_name || activeCandScope.ac_name || activeCandScope.pc_name || activeCandScope.municipal_body_name,
        parliamentaryConstituency: activeCandScope.pc_name || '',
        pcName: activeCandScope.pc_name || '',
        pcId: activeCandScope.pc_id || '',
        assemblyConstituency: activeCandScope.ac_name || '',
        acName: activeCandScope.ac_name || '',
        acId: activeCandScope.ac_id || '',
        district: activeCandScope.district_name || activeCandScope.district || '',
        districtName: activeCandScope.district_name || activeCandScope.district || '',
        districtId: activeCandScope.district_id || '',
        stateId: activeCandScope.state_id || '',
        municipalBody: activeCandScope.municipal_body_name || '',
        wardName: activeCandScope.ward_name || '',
        gramPanchayat: activeCandScope.gram_panchayat_name || '',
        panchayatWard: activeCandScope.panchayat_ward || '',
        party: activeCandScope.party_name,
        partyShort: activeCandScope.party_code || activeCandScope.party_name,
        state: activeCandScope.state_name || activeCandScope.state || '',
        stateName: activeCandScope.state_name || activeCandScope.state || '',
        symbol: activeCandScope.symbol_name,
        symbolName: activeCandScope.symbol_name,
        symbolUrl: activeCandScope.party_symbol || activeCandScope.symbol_url,
        partySymbolUrl: activeCandScope.party_symbol || activeCandScope.symbol_url
      };

      // Keep currentUser in context perfectly synced with the resolved database properties to prevent raw IDs
      if (currentUser && currentUser.role === 'candidate' && updateUserProfile) {
        if (currentUser.party !== activeCandScope.party_name ||
            currentUser.constituencyName !== activeCandScope.constituency_name ||
            currentUser.state !== activeCandScope.state_name ||
            currentUser.electionType !== activeCandScope.election_type_name) {
          updateUserProfile({
            party: activeCandScope.party_name,
            constituencyName: activeCandScope.constituency_name,
            state: activeCandScope.state_name,
            electionType: activeCandScope.election_type_name,
            election_type: activeCandScope.election_type_name,
            party_affiliation: activeCandScope.party_name
          });
        }
      }
    }

    const baseConst = getConstituencyDetails(candId, activeCand);

    // Fetch authoritative profile, photos, and change requests from PostgreSQL
    try {
      const [backendProfile, liveChangeRequests, livePhotos] = await Promise.all([
        fetchCandidateProfileFromBackend(candId),
        getProfileChangeRequests(candId),
        fetchCandidatePhotosApi(candId)
      ]);

      if (backendProfile) {
        activeCand = {
          ...activeCand,
          ...backendProfile,
          name: backendProfile.name || activeCand.name,
          party: backendProfile.party || activeCand.party,
          profilePhotoUrl: backendProfile.profile_photo_url || activeCand.profilePhotoUrl,
          cloudinaryPublicId: backendProfile.cloudinary_public_id || activeCand.cloudinaryPublicId,
          slogan: backendProfile.slogan || activeCand.slogan,
          biography: backendProfile.biography || activeCand.biography,
          officialInfo: backendProfile.official_info || activeCand.officialInfo || {},
          contact: {
            ...activeCand.contact,
            ...(backendProfile.contact || {})
          },
          photos: (livePhotos && livePhotos.length > 0) ? livePhotos : (backendProfile.photos || [])
        };
      } else if (livePhotos && livePhotos.length > 0) {
        activeCand.photos = livePhotos;
      }

      if (Array.isArray(liveChangeRequests)) {
        setChangeRequests(liveChangeRequests);
      }
    } catch (profErr) {
      console.warn('Authoritative candidate profile sync notice:', profErr.message);
    }

    setCandidate(activeCand);
    setConstituency(baseConst);
    setPersonalTasks(getCandidatePersonalTasks(candId));
    setPublicIssues(getPublicIssues(candId));
    setAlerts(getCandidateAlerts(candId));

    // Fetch authoritative candidate financial summary from PostgreSQL API
    try {
      const financeRes = await campaignFinanceService.getSummary({ candidateId: candId });
      if (financeRes && financeRes.success) {
        setBudgetData({
          allocated: financeRes.reconciliation?.totalBudgetAllocated ?? null,
          spent: financeRes.expenditure?.totalSpent ?? 0,
          remaining: financeRes.reconciliation?.remainingBudgetBuffer ?? null,
          utilizationPercentage: financeRes.reconciliation?.overallUtilizationPct ?? 0,
          totalRaised: financeRes.fundraising?.totalRaised ?? 0,
          pendingRaised: financeRes.fundraising?.pendingRaised ?? 0,
          categories: financeRes.expenditure?.categories ?? [],
          isConfigured: Boolean(financeRes.reconciliation?.totalBudgetAllocated > 0)
        });
      }
    } catch (fErr) {
      console.warn("Authoritative candidate finance sync error:", fErr.message);
      setBudgetData({
        allocated: null,
        spent: 0,
        remaining: null,
        utilizationPercentage: 0,
        totalRaised: 0,
        pendingRaised: 0,
        categories: [],
        isConfigured: false,
        error: fErr.message
      });
    }


    // Fetch live managers and tasks asynchronously from PostgreSQL API
    setTasksLoadError(null);
    try {
      const liveManagers = await fetchAssignedCampaignManagersFromAPI(candId);
      setManagers(Array.isArray(liveManagers) ? liveManagers : []);
    } catch (err) {
      console.warn('Error syncing PostgreSQL managers:', err);
      setManagers([]);
    }

    try {
      const liveCmTasks = await fetchCandidateCMTasksFromAPI(candId);
      const normalized = (Array.isArray(liveCmTasks) ? liveCmTasks : []).map((t) => ({
        ...t,
        status: normalizeTaskStatus(t.status) || t.status,
        isOverdue: Boolean(t.isOverdue) || isTaskOverdue(t)
      }));
      setCmTasks(normalized);
    } catch (err) {
      console.warn('Error syncing PostgreSQL delegated tasks:', err);
      setCmTasks([]);
      setTasksLoadError(err?.message || 'Failed to load delegated tasks from PostgreSQL.');
    }

    // Fetch real-time live metrics from PostgreSQL database tables
    try {
      const isMunicipal = activeCand?.electionType === 'municipal' || activeCandScope?.election_type === 'municipal';
      const [liveMetricsRes, analyticsSummaryRes, partiesRes] = await Promise.all([
        electoralHubService.getLiveMetricsDashboard(),
        electoralHubService.getElectoralAnalyticsSummary().catch(() => null),
        electoralHubService.getParties()
      ]);

      let matchedAc = null;
      let constResMatched = false;

      if (liveMetricsRes && liveMetricsRes.success) {
        if (!isMunicipal) {
          const candConstId = activeCand?.constituencyId || activeCand?.ac_id || '';
          const candConstName = (activeCand?.constituencyName || activeCand?.assemblyConstituency || activeCand?.parliamentaryConstituency || '').toLowerCase();
          
          // Find matching AC from database rows using authoritative IDs/codes first, NOT loose text matching alone
          matchedAc = (liveMetricsRes.acs || []).find(a => 
            (candConstId && (String(a.id) === String(candConstId) || String(a.ac_code) === String(candConstId) || String(a.ac_number) === String(candConstId))) ||
            (candConstName && a.name && (a.name.toLowerCase() === candConstName || a.name.toLowerCase() === candConstName.replace(' assembly constituency', '').trim()))
          );

          if (matchedAc) {
            const electors = matchedAc.total_electors != null ? Number(matchedAc.total_electors) : null;
            const booths = (matchedAc.total_booths != null || matchedAc.booth_count != null)
              ? Number(matchedAc.total_booths ?? matchedAc.booth_count)
              : null;
            setCandidate(prev => ({
              ...prev,
              acId: matchedAc.id || prev?.acId,
              ac_id: matchedAc.id || prev?.ac_id,
              acNumber: matchedAc.ac_number || prev?.acNumber,
              acName: matchedAc.name || prev?.acName,
              pcId: matchedAc.pc_id || prev?.pcId,
              districtId: matchedAc.district_id || prev?.districtId,
              stateId: matchedAc.state_id || prev?.stateId
            }));
            setConstituency(prev => ({
              ...prev,
              id: matchedAc.id || prev?.id,
              name: matchedAc.name || prev?.name,
              state: matchedAc.state_name || prev?.state,
              demographics: {
                ...prev?.demographics,
                registeredVoters: electors,
                totalPopulation: matchedAc.population != null ? Number(matchedAc.population) : (prev?.demographics?.totalPopulation ?? null),
                maleVoters: matchedAc.male_voters != null ? Number(matchedAc.male_voters) : (prev?.demographics?.maleVoters ?? null),
                femaleVoters: matchedAc.female_voters != null ? Number(matchedAc.female_voters) : (prev?.demographics?.femaleVoters ?? null),
                urbanPercent: matchedAc.urban_pct != null ? Number(matchedAc.urban_pct) : null,
                ruralPercent: matchedAc.rural_pct != null ? Number(matchedAc.rural_pct) : null
              },
              electoralStructure: {
                ...prev?.electoralStructure,
                totalBooths: booths,
                coveredBooths: prev?.electoralStructure?.coveredBooths ?? null,
                partiallyCoveredBooths: prev?.electoralStructure?.partiallyCoveredBooths ?? null,
                uncoveredBooths: booths != null ? booths : (prev?.electoralStructure?.uncoveredBooths ?? null)
              },
              analyticsSummary: analyticsSummaryRes?.summary || liveMetricsRes?.analyticsSummary || null,
              liveMetricsSummary: liveMetricsRes?.summary || null,
              boothToVoterIntegrity: liveMetricsRes?.boothToVoterIntegrity || analyticsSummaryRes?.boothToVoterIntegrity || null,
              gisCoverage: liveMetricsRes?.gisCoverage || analyticsSummaryRes?.gisCoverage || null,
              campaignActivitySummary: liveMetricsRes?.campaignActivitySummary || analyticsSummaryRes?.campaignActivitySummary || null,
              lastUpdatedAt: liveMetricsRes?.lastUpdatedAt || analyticsSummaryRes?.lastUpdatedAt || null,
              isVerified: !liveMetricsRes?.requiresVerification && !liveMetricsRes?.hasScopeConflict,
              requiresVerification: Boolean(liveMetricsRes?.requiresVerification || liveMetricsRes?.hasScopeConflict || analyticsSummaryRes?.requiresVerification)
            }));
          } else {
            setConstituency(prev => ({
              ...prev,
              analyticsSummary: analyticsSummaryRes?.summary || liveMetricsRes?.analyticsSummary || null,
              liveMetricsSummary: liveMetricsRes?.summary || null,
              boothToVoterIntegrity: liveMetricsRes?.boothToVoterIntegrity || analyticsSummaryRes?.boothToVoterIntegrity || null,
              gisCoverage: liveMetricsRes?.gisCoverage || analyticsSummaryRes?.gisCoverage || null,
              campaignActivitySummary: liveMetricsRes?.campaignActivitySummary || analyticsSummaryRes?.campaignActivitySummary || null,
              lastUpdatedAt: liveMetricsRes?.lastUpdatedAt || analyticsSummaryRes?.lastUpdatedAt || null,
              requiresVerification: true,
              verificationMessage: liveMetricsRes?.unmappedReason || analyticsSummaryRes?.unmappedReason || prev?.verificationMessage
            }));
          }
        } else {
          // Municipal Contest: strictly isolated to Ward scope with null unrecorded metrics
          setConstituency(prev => ({
            ...prev,
            name: activeCand?.wardName || activeCand?.constituencyName || 'Municipal Ward',
            electionType: 'Municipal',
            requiresVerification: false,
            verificationMessage: '',
            demographics: {
              ...prev?.demographics,
              registeredVoters: null,
              totalPopulation: null,
              maleVoters: null,
              femaleVoters: null,
              urbanPercent: null,
              ruralPercent: null
            },
            electoralStructure: {
              ...prev?.electoralStructure,
              totalBooths: null,
              coveredBooths: null,
              partiallyCoveredBooths: null,
              uncoveredBooths: null
            }
          }));
        }

        // Dynamically match party symbol and president if found in real party database table
        if (partiesRes && partiesRes.success && partiesRes.data) {
          const matchedParty = partiesRes.data.find(p => 
            p.name?.toLowerCase().includes((activeCand?.party || '').toLowerCase()) ||
            (activeCand?.party || '').toLowerCase().includes(p.name?.toLowerCase()) ||
            p.abbr?.toLowerCase() === (activeCand?.partyShort || '').toLowerCase()
          );
          if (matchedParty && matchedParty.symbol_url) {
            setCandidate(prev => ({
              ...prev,
              partySymbolUrl: matchedParty.symbol_url || prev?.partySymbolUrl,
              partyPresident: matchedParty.party_president || prev?.partyPresident
            }));
          }
        }
      }

      // 3. Fetch 20-field PostgreSQL constituency intelligence & real electoral hierarchy
      try {
        const isLockedUnmapped = Boolean(liveMetricsRes?.requiresVerification || liveMetricsRes?.hasScopeConflict || analyticsSummaryRes?.requiresVerification);
        const targetQ = isLockedUnmapped ? '' : (activeCand?.assemblyConstituency || activeCand?.constituencyName || activeCandScope?.ac_name || '');
        const constRes = targetQ ? await getConstituenciesApi({ q: targetQ }).catch(() => null) : null;
        if (constRes && constRes.success && Array.isArray(constRes.data) && constRes.data.length > 0) {
          const matched = constRes.data.find(c =>
            targetQ && (c.name?.toLowerCase() === targetQ.toLowerCase() || c.name?.toLowerCase().includes(targetQ.toLowerCase()) || targetQ.toLowerCase().includes(c.name?.toLowerCase()))
          ) || constRes.data[0];

          if (matched) {
            constResMatched = true;
            const detailRes = await getConstituencyByIdApi(matched.id).catch(() => null);
            const hierarchy = detailRes?.electoralHierarchy || null;

            const voterNum = matchedAc
              ? (matchedAc.total_electors != null ? Number(matchedAc.total_electors) : null)
              : (matched.voterCount != null ? Number(matched.voterCount) : null);
            const popNum = matched.population != null ? Number(matched.population) : null;
            const boothsNum = matchedAc && (matchedAc.total_booths != null || matchedAc.booth_count != null)
              ? Number(matchedAc.total_booths ?? matchedAc.booth_count)
              : (hierarchy?.boothsCount != null
                  ? Number(hierarchy.boothsCount)
                  : (matched.totalBooths != null ? Number(matched.totalBooths) : null));
            const mappedBooths = hierarchy?.mappedBoothsCount != null ? Number(hierarchy.mappedBoothsCount) : 0;
            const wardsList = Array.isArray(hierarchy?.wards) ? hierarchy.wards : [];

            const dynamicZones = wardsList.map((w) => {
              const wBooths = w.boothsCount != null ? Number(w.boothsCount) : null;
              const wCovered = w.coveredBooths != null ? Number(w.coveredBooths) : null;
              return {
                id: `zone-${w.id}`,
                name: w.name,
                wardsCount: 1,
                boothsCount: wBooths,
                coveredBooths: wCovered,
                voterCount: w.voters != null ? Number(w.voters) : null,
                leadManager: w.leadManager || 'Not Assigned',
                coveragePercent: (wBooths != null && wBooths > 0 && wCovered != null)
                  ? Math.min(100, Math.round((wCovered / wBooths) * 100))
                  : null
              };
            });

            setConstituency(prev => ({
              ...prev,
              id: matchedAc?.id || matched.id || prev?.id,
              name: matchedAc?.name || matched.name || prev?.name,
              state: matchedAc?.state_name || matched.state || prev?.state,
              demographics: {
                ...prev?.demographics,
                totalPopulation: popNum ?? prev?.demographics?.totalPopulation ?? null,
                registeredVoters: voterNum ?? prev?.demographics?.registeredVoters ?? null,
                maleVoters: matched.maleVoters ?? prev?.demographics?.maleVoters ?? null,
                femaleVoters: matched.femaleVoters ?? prev?.demographics?.femaleVoters ?? null,
                genderRatio: matched.genderRatio ?? prev?.demographics?.genderRatio ?? null,
                literacyRate: matched.literacyRate ?? prev?.demographics?.literacyRate ?? null,
                urbanPercent: (matched.urbanPct !== undefined && matched.urbanPct !== null) ? matched.urbanPct : (prev?.demographics?.urbanPercent ?? null),
                ruralPercent: (matched.ruralPct !== undefined && matched.ruralPct !== null) ? matched.ruralPct : (prev?.demographics?.ruralPercent ?? null),
                youthPercent: matched.youthPct ?? null,
                agriculturePercent: matched.agriculturePct ?? null,
                workingClassPercent: matched.workingClassPct ?? null,
                ageGroups: matched.demographicsData?.agePyramid?.map(a => ({
                  label: a.ageGroup,
                  count: a.count ?? null,
                  percentage: a.percentage ?? null
                })) || prev?.demographics?.ageGroups || [],
                communitySegments: matched.demographicsData?.majorCommunities?.map(m => ({
                  name: m.name,
                  percentage: m.percentage ?? null,
                  count: m.count ?? null
                })) || prev?.demographics?.communitySegments || []
              },
              electoralStructure: {
                ...prev?.electoralStructure,
                totalBooths: boothsNum ?? prev?.electoralStructure?.totalBooths ?? null,
                totalZones: dynamicZones.length,
                totalWards: wardsList.length,
                coveredBooths: mappedBooths,
                uncoveredBooths: boothsNum != null ? Math.max(0, boothsNum - mappedBooths) : null,
                zones: dynamicZones
              },
              historicalResults: (matched.electionHistory && matched.electionHistory.length > 0)
                ? matched.electionHistory.map(h => ({
                    year: h.year,
                    winner: `${h.winner} (${h.party || '—'})`,
                    winnerVotes: h.votes != null ? Number(h.votes) : null,
                    winnerVoteShare: h.voteShare ?? null,
                    runnerUp: h.runnerUp ? `${h.runnerUp}${h.runnerUpParty ? ` (${h.runnerUpParty})` : ''}` : '—',
                    runnerUpVotes: h.runnerUpVotes != null ? Number(h.runnerUpVotes) : null,
                    runnerUpVoteShare: h.runnerUpVoteShare ?? null,
                    margin: h.margin != null ? Number(h.margin) : null,
                    turnout: h.turnoutPct ?? null
                  }))
                : prev?.historicalResults || [],
              topIssues: matched.topKeyLocalIssues || prev?.topIssues || []
            }));

            // Sync surveyData topVoterConcerns with real issues from PostgreSQL without fabricated percentages
            if (matched.topKeyLocalIssues && matched.topKeyLocalIssues.length > 0) {
              setSurveyData(prev => ({
                ...(prev || { zoneBreakdown: [], sentimentDistribution: null, totalSurveysConducted: null, coveragePercent: null, latestTrend: null }),
                topVoterConcerns: matched.topKeyLocalIssues.map((iss) => ({
                  issue: iss,
                  percentage: null,
                  trend: null
                }))
              }));
            }
            setConstituency(prev => ({
              ...prev,
              isVerified: !isLockedUnmapped,
              requiresVerification: isLockedUnmapped,
              analyticsSummary: analyticsSummaryRes?.summary || liveMetricsRes?.analyticsSummary || prev?.analyticsSummary || null
            }));
          }
        }
        if (!isMunicipal && ((!matchedAc && !constResMatched) || isLockedUnmapped)) {
          setConstituency(prev => ({
            ...prev,
            isVerified: false,
            requiresVerification: true,
            analyticsSummary: analyticsSummaryRes?.summary || liveMetricsRes?.analyticsSummary || prev?.analyticsSummary || null
          }));
        }
      } catch (err) {
        console.warn('Error fetching 20-field constituency data:', err);
      }
    } catch (err) {
      console.warn('Real-time database electorate fetch fallback:', err);
    } finally {
      setIsLoaded(true);
    }
  };

  useEffect(() => {
    refreshAllData(authorizedCandidateId);

    const handleUpdate = () => {
      if (authorizedCandidateId) {
        refreshAllData(authorizedCandidateId);
      }
    };

    window.addEventListener('campaign_os_change_request_submitted', handleUpdate);
    window.addEventListener('campaign_os_candidate_submitted', handleUpdate);
    return () => {
      window.removeEventListener('campaign_os_change_request_submitted', handleUpdate);
      window.removeEventListener('campaign_os_candidate_submitted', handleUpdate);
    };
  }, [currentUser, authorizedCandidateId]);

  const handleSelectCandidacy = (candScopeId) => {
    setActiveCandidacyId(candScopeId);
    refreshAllData(authorizedCandidateId, candScopeId);
  };


  // Handler functions
  const handlePhotoUpload = async (file, options = {}) => {
    const res = await uploadCandidatePhotoToCloudinary(candidate.id, file, options);
    await refreshAllData(candidate.id);
    return res;
  };

  const handleSetPrimaryPhoto = async (photoId) => {
    const res = await setPrimaryCandidatePhotoApi(candidate.id, photoId);
    await refreshAllData(candidate.id);
    return res;
  };

  const handleDeletePhoto = async (photoId) => {
    const res = await deleteCandidatePhotoApi(candidate.id, photoId);
    await refreshAllData(candidate.id);
    return res;
  };

  const handleUpdateDirectProfile = async (fields) => {
    const res = await updateCandidateDirectFields(candidate.id, fields);
    await refreshAllData(candidate.id);
    return res;
  };

  const handleSubmitChangeRequest = async (payload) => {
    const res = await submitProfileChangeRequest(candidate.id, payload);
    await refreshAllData(candidate.id);
    return res;
  };

  const handleAssignManager = async (assignmentData) => {
    await assignExistingManagerToCandidate(candidate.id, assignmentData);
    refreshAllData(candidate.id);
  };

  const handleCreatePersonalTask = (taskData) => {
    createCandidatePersonalTask(candidate.id, taskData);
    refreshAllData(candidate.id);
  };

  const handleTogglePersonalTask = (taskId) => {
    togglePersonalTaskStatus(taskId);
    refreshAllData(candidate.id);
  };

  const handleCreateCMTask = async (taskData) => {
    const resolvedCampaignId = taskData?.campaignId || candidate?.campaignId || currentUser?.campaignId || undefined;
    await createCandidateTaskForCM(candidate.id, {
      ...taskData,
      ...(resolvedCampaignId ? { campaignId: resolvedCampaignId } : {})
    });
    await refreshAllData(candidate.id);
  };

  const handleReviewCMTask = async (taskId, action, feedback, options = {}) => {
    await reviewCMTaskByCandidate(taskId, action, feedback, candidate.id, options);
    await refreshAllData(candidate.id);
  };

  const handleUpdateCMTask = async (taskId, updateData) => {
    await updateCandidateCMTask(taskId, updateData, candidate.id);
    await refreshAllData(candidate.id);
  };

  const handleDeleteCMTask = async (taskId) => {
    await deleteCandidateCMTask(taskId, candidate.id);
    await refreshAllData(candidate.id);
  };

  const handleResolveChangeRequest = async (taskId, reqId, decision, responseNote) => {
    await resolveMandateChangeRequestApi(taskId, reqId, decision, responseNote);
    await refreshAllData(candidate.id);
  };

  const handleUpdateIssueStatus = (issueId, status) => {
    updatePublicIssueStatus(issueId, status);
    refreshAllData(candidate.id);
  };

  const handleMarkAlertRead = (alertId) => {
    const updated = markAlertAsRead(alertId);
    setAlerts([...updated]);
  };

  const handleApplyRecommendation = (weakAreaId) => {
    applyAIRecommendedAction(candidate.id, weakAreaId);
    refreshAllData(candidate.id);
  };

  const handleOpenCreateTaskForManager = (mgr) => {
    setTaskPreselectedManager(mgr);
    setIsCreateTaskModalOpen(true);
  };

  const pendingReviewsCount = cmTasks.filter((t) => normalizeTaskStatus(t.status) === 'Submitted for Review').length;
  const unreadAlertsCount = alerts.filter((a) => a.unread).length;

  const completedCount = cmTasks.filter((t) => ['Completed', 'Approved'].includes(normalizeTaskStatus(t.status))).length;
  const pendingOrOverdueCount = cmTasks.filter((t) =>
    ['Pending', 'Assigned'].includes(normalizeTaskStatus(t.status)) || Boolean(t.isOverdue) || isTaskOverdue(t)
  ).length;

  const strategyData = cmTasks.length === 0 ? { strongAreas: [], weakAreas: [] } : {
    strongAreas: completedCount > 0 ? [
      {
        id: 'str-pg-1',
        title: 'PostgreSQL Verified Task Execution',
        badge: 'Verified Execution',
        metric: `${completedCount} Completed`,
        description: 'Completed ground actions and proof of work successfully recorded in PostgreSQL.'
      }
    ] : [],
    weakAreas: pendingOrOverdueCount > 0 ? [
      {
        id: 'weak-pg-1',
        title: 'Pending & Overdue Campaign Actions',
        severity: 'High',
        location: constituency?.name || 'Constituency',
        description: `${pendingOrOverdueCount} tasks require immediate volunteer deployment and follow-up.`,
        recommendedAction: 'Deploy field campaign units to complete pending operational tasks.'
      }
    ] : []
  };

  const todayActivities = cmTasks
    .filter((t) => ['Pending', 'Assigned', 'In Progress', 'Correction Required'].includes(normalizeTaskStatus(t.status)))
    .map(t => ({
      id: t.id,
      time: t.dueTime || 'Scheduled',
      status: normalizeTaskStatus(t.status) === 'In Progress' ? 'in_progress' : 'pending',
      type: t.actionType || 'Ground Action',
      title: t.title,
      location: t.ward || constituency?.name || 'Constituency Ward',
      attendance: `${t.completedMetric || 0} / ${t.targetMetric || 100}`,
      volunteersInvolved: t.volunteersInvolved ?? 0,
      outcome: t.volunteerNotes || t.description || 'Dispatched via PostgreSQL REST API.',
      photos: t.proofPhotos || []
    }));

  const completedLog = cmTasks
    .filter((t) => ['Completed', 'Approved'].includes(normalizeTaskStatus(t.status)))
    .map(t => ({
      id: t.id,
      date: t.updatedAt ? new Date(t.updatedAt).toLocaleDateString() : 'Today',
      title: t.title,
      location: t.ward || constituency?.name || 'Constituency Ward',
      attendance: `${t.completedMetric || 0} Achieved`,
      outcome: t.volunteerNotes || t.completionNotes || 'Successfully completed.',
      photoUrl: t.proofPhotos?.[0] || null
    }));

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-slate-100/70 flex flex-col items-center justify-center p-6 space-y-4">
        <div className="flex items-center space-x-3 bg-white px-5 py-4 rounded-2xl border border-slate-200 shadow-sm animate-pulse">
          <RefreshCw className="w-5 h-5 text-blue-600 animate-spin" />
          <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
            Loading server-authoritative candidate environment...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 p-3 sm:p-6 lg:p-8 space-y-6">
      {/* Top Scoped Bar: Election-Aware Active Candidacy Command Scope */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <img
            src={candidate?.profilePhotoUrl}
            alt={candidate?.name}
            className="w-11 h-11 rounded-2xl object-cover border-2 border-slate-100 shadow-xs shrink-0"
          />
          <div>
            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
              <h2 className="font-black text-slate-900 text-base">{candidate?.name}</h2>
              <span className={`px-2 py-0.5 font-black text-[10px] uppercase rounded-full ${
                String(candidate?.electionType || '').toLowerCase().includes('parliament') || String(candidate?.electionType || '').toLowerCase().includes('lok') ? 'bg-purple-100 text-purple-800' :
                String(candidate?.electionType || '').toLowerCase().includes('assembly') || String(candidate?.electionType || '').toLowerCase().includes('vidhan') ? 'bg-blue-100 text-blue-800' :
                String(candidate?.electionType || '').toLowerCase().includes('municipal') || String(candidate?.electionType || '').toLowerCase().includes('ward') ? 'bg-emerald-100 text-emerald-800' :
                'bg-amber-100 text-amber-800'
              }`}>
                {candidate?.electionTypeName || candidate?.electionType || 'Assembly'} Contest
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              {resolvePartyName(candidate?.party)} • {resolveConstituencyName(candidate?.constituencyName, candidate?.electionType)}
            </p>
          </div>
        </div>

        {/* Active Candidacy Switcher & Scope Manager */}
        <div className="flex items-center space-x-3 flex-wrap gap-y-2">
          {typeof setActiveView === 'function' && (cameFromCampaignAdmin || activeTab === 'team') && (
            <button
              onClick={() => {
                setCameFromCampaignAdmin(false);
                setActiveView('campaign-admin');
              }}
              className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-xl font-bold text-xs flex items-center space-x-1.5 transition-colors cursor-pointer shrink-0"
            >
              <span>← Back to Campaign Admin Dashboard</span>
            </button>
          )}

          {candidacies && candidacies.length > 0 && (
            <div className="flex items-center space-x-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <Layers className="w-4 h-4 text-blue-600 shrink-0" />
              <div className="text-left">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
                  Active Candidacy Scope
                </span>
                <select
                  value={activeCandidacyId || ''}
                  onChange={(e) => handleSelectCandidacy(e.target.value)}
                  className="bg-transparent font-bold text-slate-900 text-xs focus:outline-hidden cursor-pointer"
                >
                  {candidacies.map((c) => (
                    <option key={c.id} value={c.id}>
                      [{c.election_type?.toUpperCase()}] {c.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {currentUser?.role === 'super_admin' && (
            <button
              onClick={() => setIsScopeModalOpen(true)}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs flex items-center space-x-1.5 shadow-xs transition-colors shrink-0"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Manage Candidacy Scope</span>
            </button>
          )}
        </div>
      </div>

      {/* User-scoped active election countdown */}
      <UserElectionCountdown
        campaignId={candidate?.campaignId || null}
        candidateId={candidate?.id || authorizedCandidateId || null}
      />


      {/* Primary Sub-Navigation Bar */}
      <CandidateNavigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pendingReviewsCount={pendingReviewsCount}
        unreadAlertsCount={unreadAlertsCount}
        onOpenAlerts={() => setIsAlertsModalOpen(true)}
      />

      {/* Dynamic Tab Views Rendering */}
      {activeTab === 'team' && (
        <CandidateTeamTab
          candidate={candidate}
        />
      )}

      {activeTab === 'overview' && (
        <CandidateOverviewTab
          candidate={candidate}
          constituency={constituency}
          managers={managers}
          personalTasks={personalTasks}
          cmTasks={cmTasks}
          todayActivities={todayActivities}
          upcomingPrograms={[]}
          surveyData={surveyData}
          publicIssues={publicIssues}
          budgetData={budgetData}
          alerts={alerts}
          strategyData={strategyData}
          onNavigateTab={setActiveTab}
          onOpenProfileModal={() => setActiveTab('profile')}
          onOpenCreateTask={() => {
            setTaskPreselectedManager(null);
            setIsCreateTaskModalOpen(true);
          }}
          onOpenNotifications={() => setIsAlertsModalOpen(true)}
          onApplyRecommendation={handleApplyRecommendation}
        />
      )}

      {activeTab === 'kpis' && (
        <CentralDashboard
          candidate={candidate}
          constituency={constituency}
          onNavigateTab={setActiveTab}
        />
      )}

      {activeTab === 'profile' && (
        <CandidateProfileTab
          candidate={candidate}
          changeRequests={changeRequests}
          onUploadPhoto={handlePhotoUpload}
          onSetPrimaryPhoto={handleSetPrimaryPhoto}
          onDeletePhoto={handleDeletePhoto}
          onSubmitChangeRequest={handleSubmitChangeRequest}
          onUpdateDirectFields={handleUpdateDirectProfile}
          onRefresh={() => refreshAllData(authorizedCandidateId)}
        />
      )}

      {activeTab === 'constituency' && (
        <CandidateConstituencyTab
          candidate={candidate}
          constituency={constituency}
          surveyData={surveyData}
        />
      )}

      {activeTab === 'campaign' && (
        <CandidateCampaignActivitiesTab
          candidate={candidate}
          todayActivities={todayActivities}
          upcomingPrograms={[]}
          completedLog={completedLog}
        />
      )}

      {activeTab === 'telemetry' && (
        <FieldTelemetryDashboard
          embeddedMode
          scopedCandidateId={authorizedCandidateId}
          scopedConstituencyName={constituency?.name || candidate?.constituency || ''}
          onNavigateToTasks={() => setActiveTab('tasks')}
          onNavigateToVoters={() => (setActiveView ? setActiveView('voters') : setActiveTab('constituency'))}
        />
      )}

      {activeTab === 'managers' && (
        <CandidateCampaignManagersTab
          candidate={candidate}
          managers={managers}
          onAssignManager={handleAssignManager}
          onOpenCreateTaskForManager={handleOpenCreateTaskForManager}
          onNavigateTab={setActiveTab}
          onRefreshManagers={() => refreshAllData(candidate.id)}
        />
      )}

      {activeTab === 'volunteers' && (
        <CandidateVolunteersTab
          candidate={candidate}
          constituency={constituency}
          managers={managers}
          onAssignManager={() => setActiveTab('managers')}
          onOpenCreateTask={() => {
            setTaskPreselectedManager(null);
            setIsCreateTaskModalOpen(true);
          }}
        />
      )}

      {activeTab === 'tasks' && (
        <CandidateTasksTab
          candidate={candidate}
          managers={managers}
          personalTasks={personalTasks}
          cmTasks={cmTasks}
          tasksLoadError={tasksLoadError}
          onRetryTasks={() => refreshAllData(authorizedCandidateId, activeCandidacyId)}
          onCreatePersonalTask={handleCreatePersonalTask}
          onTogglePersonalTask={handleTogglePersonalTask}
          onCreateCMTask={handleCreateCMTask}
          onReviewCMTask={handleReviewCMTask}
          onUpdateCMTask={handleUpdateCMTask}
          onDeleteCMTask={handleDeleteCMTask}
          onResolveChangeRequest={handleResolveChangeRequest}
        />
      )}

      {activeTab === 'surveys' && (
        <CandidateSurveysTab
          candidate={candidate}
          surveyData={surveyData}
        />
      )}

      {activeTab === 'issues' && (
        <CandidateIssuesTab
          candidate={candidate}
          issues={publicIssues}
          onUpdateIssueStatus={handleUpdateIssueStatus}
        />
      )}

      {activeTab === 'budget' && (
        <CandidateBudgetTab
          candidate={candidate}
          budgetData={budgetData}
        />
      )}

      {activeTab === 'review' && (
        <CandidateCampaignReviewTab
          candidate={candidate}
          strategyData={strategyData}
          cmTasks={cmTasks}
          onReviewCMTask={handleReviewCMTask}
          onResolveChangeRequest={handleResolveChangeRequest}
          onApplyRecommendation={handleApplyRecommendation}
          onNavigateTab={setActiveTab}
        />
      )}

      {/* Notifications Modal */}
      <CandidateNotificationsModal
        isOpen={isAlertsModalOpen}
        onClose={() => setIsAlertsModalOpen(false)}
        alerts={alerts}
        onMarkRead={handleMarkAlertRead}
        onNavigateTab={setActiveTab}
      />

      {/* Create Task Modal */}
      <CreateCandidateTaskModal
        isOpen={isCreateTaskModalOpen}
        onClose={() => {
          setIsCreateTaskModalOpen(false);
          setTaskPreselectedManager(null);
        }}
        candidate={candidate}
        managers={managers}
        preselectedManager={taskPreselectedManager}
        onCreateTask={handleCreateCMTask}
      />

      {/* Super Admin Candidacy Scope Manager Modal */}
      <SuperAdminCandidacyScopeModal
        isOpen={isScopeModalOpen}
        onClose={() => setIsScopeModalOpen(false)}
        candidacies={candidacies}
        activeCandidacyId={activeCandidacyId}
        candidateId={authorizedCandidateId}
        candidateEmail={currentUser?.email || candidate?.contact?.email}
        candidateName={candidate?.name}
        onCandidacyUpdated={() => refreshAllData(authorizedCandidateId, activeCandidacyId)}
      />
    </div>
  );
};

