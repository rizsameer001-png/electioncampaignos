import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  getUsersApi,
  createUserApi,
  updateUserApi,
  deleteUserApi,
  sendEmailNotificationApi,
  forgotPasswordApi,
  verifyResetTokenApi,
  resetPasswordApi,
  changePasswordApi,
  loginApi,
  verifyOtpApi,
  clearSuperAdminLockoutApi,
  getCurrentUserApi,
  logoutApi,
  quickApproveCandidateApi,
  registerCandidatePublicApi
} from '../services/api.js';
import { applyFavicon } from '../utils/faviconManager.js';
import {
  validateEmail,
  validateIndianMobile,
  normalizeIndianMobile,
  formatIndianMobile,
  checkEmailUniqueness,
  checkMobileUniqueness,
  validateContactAndUniqueness
} from '../utils/validationUtils.js';
import { FEATURE_PERMISSIONS } from '../config/permissions.js';

const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
  // Helper to merge candidate onboarding CRM leads into users
  const syncCandidateLeadsIntoUsers = (currentUsersList) => {
    try {
      const savedLeads = JSON.parse(localStorage.getItem('campaign_os_crm_leads') || '[]');
      if (!Array.isArray(savedLeads) || savedLeads.length === 0) return currentUsersList;

      // 1. If an existing user has a matching lead in savedLeads that is 'Approved',
      // ensure that user's role is synchronized to 'candidate' and status to 'active'
      const modifiedUsers = currentUsersList.map(u => {
        const uEmail = (u.email || '').toLowerCase().trim();
        const uPhone10 = normalizeIndianMobile(u.phone || u.whatsapp);
        const matchingLead = savedLeads.find(l => {
          const lEmail = (l.email || '').toLowerCase().trim();
          const lPhone10 = normalizeIndianMobile(l.phone || l.whatsapp);
          return (lEmail && lEmail === uEmail) || (uPhone10 && lPhone10 && uPhone10 === lPhone10);
        });

        if (matchingLead && (matchingLead.status === 'Approved' || matchingLead.status === 'active')) {
          return {
            ...u,
            name: matchingLead.name || u.name,
            role: 'candidate',
            status: 'active',
            state: matchingLead.state || u.state || '',
            constituency: matchingLead.constituency || matchingLead.assemblyConstituency || matchingLead.parliamentaryConstituency || u.constituency || '',
            constituencyName: matchingLead.constituencyName || matchingLead.constituency || u.constituencyName || '',
            party: matchingLead.party || u.party || 'Independent',
            electionType: matchingLead.electionType || u.electionType || 'Vidhan Sabha (Assembly)'
          };
        }
        return u;
      });

      const existingEmails = new Set(modifiedUsers.map(u => (u.email || '').toLowerCase().trim()));
      const existingIds = new Set(modifiedUsers.map(u => u.id));

      const newCandidateUsers = [];

      for (const lead of savedLeads) {
        const leadEmail = (lead.email || '').toLowerCase().trim();
        if (!leadEmail || existingEmails.has(leadEmail) || existingIds.has(lead.id)) {
          continue;
        }

        const candidateUser = {
          id: lead.id || `usr-cand-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          leadId: lead.id,
          name: lead.name || 'Candidate',
          email: leadEmail,
          phone: lead.phone || lead.whatsapp || '',
          whatsapp: lead.whatsapp || lead.phone || '',
          role: 'candidate',
          status: lead.status === 'Approved' ? 'active' : lead.status === 'Rejected' ? 'rejected' : 'pending_approval',
          state: lead.state || '',
          stateId: lead.stateId || '',
          constituency: lead.constituency || lead.assemblyConstituency || lead.parliamentaryConstituency || '',
          constituencyName: lead.constituency || lead.assemblyConstituency || lead.parliamentaryConstituency || '',
          electionType: lead.electionType || 'Vidhan Sabha (Assembly)',
          parliamentaryConstituencyId: lead.parliamentaryConstituencyId || '',
          parliamentaryConstituency: lead.parliamentaryConstituency || '',
          assemblyConstituencyId: lead.assemblyConstituencyId || '',
          assemblyConstituency: lead.assemblyConstituency || '',
          districtId: lead.districtId || '',
          district: lead.district || '',
          municipalBodyType: lead.municipalBodyType || '',
          municipalBodyId: lead.municipalBodyId || '',
          municipalBody: lead.municipalBody || '',
          wardId: lead.wardId || '',
          ward: lead.ward || '',
          blockId: lead.blockId || '',
          block: lead.block || '',
          localBodyTier: lead.localBodyTier || '',
          localBodyId: lead.localBodyId || '',
          localBody: lead.localBody || '',
          affiliationType: lead.affiliationType || 'party',
          partyId: lead.partyId || '',
          party: lead.party || 'Independent',
          partyCode: lead.partyCode || '',
          isIndependent: lead.isIndependent || lead.affiliationType === 'independent',
          symbol: lead.symbol || '',
          candidateType: lead.candidateType || 'Challenger',
          budgetRange: lead.budgetRange || '₹ 25L - 1Cr',
          year: lead.year || '2026',
          volunteerCount: lead.volunteerCount || '100-500',
          socialMediaPresence: lead.socialMediaPresence || 'Moderate',
          selectedServices: lead.selectedServices || ['Social Media', 'Booth Management', 'WhatsApp', 'AI Campaign'],
          mainIssue: lead.mainIssue || '',
          opponent: lead.opponent || '',
          notes: lead.notes || '',
          uploadedAsset: lead.uploadedAsset || null,
          source: lead.source || 'Candidate Onboarding Form',
          password: lead.password || 'Password@123',
          emailVerified: true,
          phoneVerified: true,
          createdAt: lead.createdAt || new Date().toISOString()
        };

        newCandidateUsers.push(candidateUser);
        existingEmails.add(leadEmail);
      }

      if (newCandidateUsers.length > 0) {
        return [...newCandidateUsers, ...modifiedUsers];
      }
      return modifiedUsers;
    } catch (e) {
      console.warn('Could not sync candidate leads into allUsers:', e);
      return currentUsersList;
    }
  };

  const [allUsers, setAllUsers] = useState(() => {
    const saved = localStorage.getItem('campaign_os_users');
    const initialList = saved ? JSON.parse(saved) : [];
    return syncCandidateLeadsIntoUsers(initialList);
  });

  const refreshUsers = async () => {
    try {
      const res = await getUsersApi();
      if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
        setAllUsers(syncCandidateLeadsIntoUsers(res.data));
      } else {
        setAllUsers(prev => syncCandidateLeadsIntoUsers(prev));
      }
    } catch (e) {
      console.warn('Could not fetch users from Neon DB on mount:', e.message);
      setAllUsers(prev => syncCandidateLeadsIntoUsers(prev));
    }
  };

  useEffect(() => {
    refreshUsers();

    const handleCandidateSubmitted = () => {
      setAllUsers(prev => syncCandidateLeadsIntoUsers(prev));
    };

    window.addEventListener('campaign_os_candidate_submitted', handleCandidateSubmitted);
    window.addEventListener('storage', handleCandidateSubmitted);
    return () => {
      window.removeEventListener('campaign_os_candidate_submitted', handleCandidateSubmitted);
      window.removeEventListener('storage', handleCandidateSubmitted);
    };
  }, []);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const savedToken = localStorage.getItem('campaign_os_token');
      const savedUser = localStorage.getItem('campaign_os_current_user');
      if (!savedToken) {
        if (savedUser) localStorage.removeItem('campaign_os_current_user');
        return null;
      }
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (_) {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('campaign_os_token') || null;
  });

  // Restore & verify session with backend /api/auth/me on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('campaign_os_token');
    if (savedToken) {
      getCurrentUserApi(savedToken)
        .then((res) => {
          if (res && res.success && res.user) {
            setCurrentUser((prev) => ({
              ...res.user,
              scope: res.scope,
              sessions: prev?.sessions || [
                {
                  id: `sess-${Date.now()}`,
                  device: navigator.userAgent || 'Web Browser',
                  ip: '127.0.0.1',
                  loginTime: new Date().toISOString(),
                  current: true
                }
              ]
            }));
            localStorage.setItem('campaign_os_current_user', JSON.stringify(res.user));
          } else {
            localStorage.removeItem('campaign_os_token');
            localStorage.removeItem('auth_token');
            localStorage.removeItem('campaign_os_current_user');
            sessionStorage.removeItem('campaign_os_active_view');
            setCurrentUser(null);
            setToken(null);
          }
        })
        .catch((err) => {
          console.warn('Session restoration failed:', err.message);
          localStorage.removeItem('campaign_os_token');
          localStorage.removeItem('auth_token');
          localStorage.removeItem('campaign_os_current_user');
          sessionStorage.removeItem('campaign_os_active_view');
          setCurrentUser(null);
          setToken(null);
        });
    }
  }, []);

  const [platformBranding, setPlatformBranding] = useState(() => {
    const saved = localStorage.getItem('campaign_os_branding');
    const defaults = {
      brandName: 'AI Campaign OS',
      tagline: 'Empowering Leader',
      logoIcon: 'Vote',
      logoUrl: '',
      navbarLogoUrl: '',
      footerLogoUrl: '',
      faviconUrl: '',
      showFooterLogo: true,
      showNavBrandName: true,
      showNavTagline: true,
      primaryColor: '#2563eb',
      phone: '+91 (800) 246-8800',
      email: 'contact@aielection.in',
      address: '12th Floor, Express Towers, Nariman Point, Mumbai - 400021, India',
      showTopbar: true,
      showPhone: true,
      showEmail: true,
      heroBadge: '⚡ NEXT-GEN ELECTION CAMPAIGN ENGINE 2026',
      heroHeadline: 'Win Elections with Real-Time Data Intelligence & AI War Room',
      heroSubheadline: 'Empower your constituency campaign with booth-level AI analytics, automated voter sentiment tracking, targeted outreach, speech generation in 12 regional languages, and GPS volunteer management.',
      heroCtaText: 'Get Campaign Proposal',
      heroSecondaryCtaText: 'System Login (Admin & Volunteer)',
      heroBannerImage: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=2000&q=80',
      bannerImage: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=2000&q=80',
      socialLinks: {
        facebook: 'https://facebook.com',
        instagram: 'https://instagram.com',
        twitter: 'https://x.com',
        youtube: 'https://youtube.com',
        linkedin: 'https://linkedin.com'
      },
      showFacebook: true,
      showInstagram: true,
      showTwitter: true,
      showYoutube: true,
      showLinkedin: true,
      mobileAppConfig: {
        enabled: true,
        sectionTitle: 'Download Voterise App now!',
        punchline: 'Take your campaign management everywhere with the Voterise mobile app for field officers, booth captains, and volunteers.',
        description: 'Real-time GPS tracking, booth canvassing sync, door-to-door voter slips, and offline data sync in one powerful mobile application.',
        images: [
          {
            id: 'app-1',
            imageUrl: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=800&q=80',
            altText: 'Voterise Mobile App Interface',
            caption: 'Field Officer Dashboard & Voter Slip Scanning'
          }
        ],
        androidDownloadUrl: 'https://play.google.com/store/apps/details?id=in.voterise.app',
        iosDownloadUrl: 'https://apps.apple.com/app/voterise-election-os/id123456789',
        footerLinkEnabled: true,
        footerLinkText: 'Download App'
      }
    };
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...defaults, ...parsed };
      } catch (e) {
        return defaults;
      }
    }
    return defaults;
  });

  // Landing page banners state
  const [landingBanners, setLandingBanners] = useState(() => {
    const saved = localStorage.getItem('campaign_os_landing_banners');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  // Sync settings with backend on mount
  useEffect(() => {
    fetch('/api/system-settings')
      .then(res => res.json())
      .then(data => {
        if (data?.success && data?.data) {
          const remote = data.data;
          if (remote.branding && Object.keys(remote.branding).length > 0) {
            setPlatformBranding(prev => ({ ...prev, ...remote.branding }));
          }
          if (remote.mobile_app_config && Object.keys(remote.mobile_app_config).length > 0) {
            setPlatformBranding(prev => ({ ...prev, mobileAppConfig: remote.mobile_app_config }));
          }
          if (remote.landing_banners && Array.isArray(remote.landing_banners) && remote.landing_banners.length > 0) {
            setLandingBanners(remote.landing_banners);
          }
        }
      })
      .catch(err => console.warn('Could not load initial system-settings from server:', err));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('campaign_os_branding', JSON.stringify(platformBranding));
    } catch (_) {}
    window.dispatchEvent(new CustomEvent('campaign_os_branding_updated', { detail: platformBranding }));
    applyFavicon(platformBranding.faviconUrl, {
      icon: platformBranding.logoIcon || 'Vote',
      color: platformBranding.primaryColor || '#2563eb',
      brandName: platformBranding.brandName || 'AI Campaign OS'
    });
  }, [platformBranding]);

  useEffect(() => {
    try {
      localStorage.setItem('campaign_os_landing_banners', JSON.stringify(landingBanners));
    } catch (_) {}
    window.dispatchEvent(new CustomEvent('campaign_os_banners_updated', { detail: landingBanners }));
  }, [landingBanners]);

  const updatePlatformBranding = async (newBranding) => {
    const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
    const updated = { ...platformBranding, ...newBranding };

    try {
      const res = await fetch('/api/system-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ branding: updated })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data?.error || `HTTP ${res.status}: Failed to persist branding settings to database`);
      }

      const savedBranding = data.data?.branding || updated;
      setPlatformBranding(savedBranding);
      try {
        localStorage.setItem('campaign_os_branding', JSON.stringify(savedBranding));
      } catch (_) {}
      window.dispatchEvent(new CustomEvent('campaign_os_branding_updated', { detail: savedBranding }));

      return { success: true, message: data.message, data: data.data, branding: savedBranding };
    } catch (err) {
      console.warn('Could not sync branding to database:', err);
      throw err;
    }
  };

  const updateMobileAppConfig = (newMobileConfig) => {
    setPlatformBranding((prev) => {
      const updatedMobile = { ...prev.mobileAppConfig, ...newMobileConfig };
      const updatedBranding = { ...prev, mobileAppConfig: updatedMobile };
      fetch('/api/system-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobileAppConfig: updatedMobile })
      }).catch(err => console.warn('Could not sync mobile app config to server:', err));
      return updatedBranding;
    });
  };

  const updateLandingBanners = (newBanners) => {
    setLandingBanners(newBanners);
    fetch('/api/system-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ landingBanners: newBanners })
    }).catch(err => console.warn('Could not sync landing banners to server:', err));
  };

  useEffect(() => {
    try {
      localStorage.setItem('campaign_os_users', JSON.stringify(allUsers));
    } catch (e) {
      console.warn('localStorage quota exceeded while saving campaign_os_users:', e);
    }
  }, [allUsers]);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('campaign_os_current_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('campaign_os_current_user');
      }
    } catch (_) {}
  }, [currentUser]);

  const role = currentUser && currentUser.role ? currentUser.role.toLowerCase() : 'public';

  const [auditLogs, setAuditLogs] = useState(() => {
    const saved = localStorage.getItem('campaign_os_audit_logs');
    return saved ? JSON.parse(saved) : [
      { id: 'log-1', timestamp: new Date(Date.now() - 3600000).toISOString(), user: 'admin@aielection.in', role: 'admin', action: 'LOGIN_SUCCESS', ip: '192.168.1.1', userAgent: 'Chrome / macOS' },
      { id: 'log-2', timestamp: new Date(Date.now() - 7200000).toISOString(), user: 'ananya.verma@campaign.in', role: 'candidate', action: 'PROFILE_UPDATE', ip: '103.22.14.88', userAgent: 'Safari / iOS' }
    ];
  });

  const [failedAttempts, setFailedAttempts] = useState(() => {
    const saved = localStorage.getItem('campaign_os_failed_attempts');
    return saved ? JSON.parse(saved) : {};
  });

  const [lockouts, setLockouts] = useState(() => {
    const saved = localStorage.getItem('campaign_os_lockouts');
    if (!saved) return {};
    try {
      const parsed = JSON.parse(saved);
      const now = Date.now();
      const active = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'number' && v > now) {
          active[k] = v;
        }
      }
      return active;
    } catch (_) {
      return {};
    }
  });

  const [impersonator, setImpersonator] = useState(null);

  // System notifications state for SuperAdmin & Platform Alerts
  const [systemNotifications, setSystemNotifications] = useState(() => {
    const saved = localStorage.getItem('campaign_os_notifications');
    return saved ? JSON.parse(saved) : [
      {
        id: 'notif-init-1',
        type: 'candidate_signup',
        title: 'Candidate Registration',
        message: 'Dr. Ananya Verma registered for Varanasi (Independent)',
        time: '1 hour ago',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        unread: false,
        severity: 'info'
      }
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem('campaign_os_notifications', JSON.stringify(systemNotifications));
    } catch (_) {}
  }, [systemNotifications]);

  const addSystemNotification = (notif) => {
    const newNotif = {
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      time: 'Just now',
      unread: true,
      ...notif
    };
    setSystemNotifications((prev) => [newNotif, ...prev]);
    return newNotif;
  };

  const markNotificationRead = (notifId) => {
    setSystemNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, unread: false } : n))
    );
  };

  const clearAllNotifications = () => {
    setSystemNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  // Global Auth Modal State
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState('candidate-signin');

  const openAuthModal = (tab = 'candidate-signin') => {
    setAuthInitialTab(tab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  useEffect(() => {
    try {
      localStorage.setItem('campaign_os_audit_logs', JSON.stringify(auditLogs));
    } catch (_) {}
  }, [auditLogs]);

  useEffect(() => {
    try {
      localStorage.setItem('campaign_os_failed_attempts', JSON.stringify(failedAttempts));
    } catch (_) {}
  }, [failedAttempts]);

  useEffect(() => {
    try {
      localStorage.setItem('campaign_os_lockouts', JSON.stringify(lockouts));
    } catch (_) {}
  }, [lockouts]);

  // Dynamic Access Control Matrix initialized from localStorage or defaults
  const DEFAULT_ACCESS_MATRIX = [
    { id: 'user_management', label: 'User Management (All)', category: 'Core Administration', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'admin_management', label: 'Admin Management', category: 'Core Administration', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'candidate_approval', label: 'Candidate Approval & CRM', category: 'Core Administration', roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none' } },
    { id: 'constituency_crud', label: 'Constituency Management', category: 'Core Administration', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'view_all_campaigns', label: 'View All Campaigns', category: 'Core Administration', roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none' } },
    { id: 'system_settings', label: 'System Settings', category: 'Core Administration', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'cms_management', label: 'Public Pages CMS & Inquiries', category: 'Core Administration', roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none' } },
    { id: 'grievance_management', label: 'Citizen Grievances & Redressal', category: 'Core Administration', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'own_campaign_dashboard', label: 'Candidate Command Center', category: 'Campaign & AI Operations', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'campaign_admin_dashboard', label: 'Campaign Admin Dashboard', category: 'Campaign & AI Operations', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none', campaign_manager: 'none' } },
    { id: 'campaign_manager_access', label: 'Campaign Manager Hub', category: 'Campaign & AI Operations', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full', campaign_manager: 'full' } },
    { id: 'campaign_planner', label: 'AI Campaign Planner', category: 'Campaign & AI Operations', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'readiness', label: 'Readiness Score Engine', category: 'Campaign & AI Operations', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'ai_tools_access', label: 'AI Tools Hub (AIH)', category: 'Campaign & AI Operations', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'financial_dashboard', label: 'Campaign Financial Dashboard', category: 'Campaign & AI Operations', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'export_reports', label: 'Export Reports & Intelligence', category: 'Campaign & AI Operations', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'booth_map_intel', label: 'Booth Map & GIS Intel', category: 'Constituency & Telemetry', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'gps_tracking', label: 'Volunteer GPS Tracking', category: 'Constituency & Telemetry', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'field_telemetry', label: 'Field Telemetry & Heatmap', category: 'Constituency & Telemetry', roles: { super_admin: 'full', admin: 'full', candidate: 'full', campaign_manager: 'full', volunteer: 'none' } },
    { id: 'roll_ingestion', label: 'Roll Ingestion Center', category: 'Constituency & Telemetry', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'voter_bulk_import', label: 'Bulk CSV / Excel Upload', category: 'Constituency & Telemetry', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'electoral_data_hub', label: 'Electoral Data Hub', category: 'Constituency & Telemetry', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'party_lifecycle', label: 'Party & Candidate Lifecycle', category: 'Constituency & Telemetry', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'booth_canvassing', label: 'Turnout Forecast & Canvassing', category: 'Constituency & Telemetry', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'electoral_heatmap', label: 'Electoral District Heatmap', category: 'Constituency & Telemetry', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'action_task_assignments', label: 'Action & Task Assignments', category: 'Field Operations & Voters', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'voter_canvassing', label: 'Voter Database & Tags', category: 'Field Operations & Voters', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'campaign_roadmap', label: 'Electoral Roadmap & Timeline', category: 'Field Operations & Voters', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'volunteer_roster', label: 'Volunteer Directory & Roster', category: 'Field Operations & Voters', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'volunteer_import_export', label: 'Volunteer Import & Export (XLSX/CSV)', category: 'Field Operations & Voters', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'preview_public_site', label: 'Preview Public Site', category: 'Field Operations & Voters', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'task_management', label: 'Volunteer Task Operations', category: 'Field Operations & Voters', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'own' } },
    { id: 'user_manual', label: 'User Manual & Guides', category: 'Core Administration', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } }
  ];

  const [accessMatrix, setAccessMatrix] = useState(() => {
    const saved = localStorage.getItem('campaign_os_access_matrix');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const merged = [...parsed];
          DEFAULT_ACCESS_MATRIX.forEach((def) => {
            const existing = merged.find((m) => m.id === def.id);
            if (!existing) {
              merged.push(def);
            } else {
              // Ensure label and category metadata are preserved
              if (!existing.label) existing.label = def.label;
              if (!existing.category) existing.category = def.category;
              // Migrate legacy locked field_telemetry permission cache to role-scoped matrix
              if (
                def.id === 'field_telemetry' &&
                existing.roles &&
                existing.roles.candidate === 'none' &&
                existing.roles.campaign_manager === undefined
              ) {
                existing.roles = { ...def.roles };
              }
            }
          });
          return merged;
        }
        return DEFAULT_ACCESS_MATRIX;
      } catch (e) {
        return DEFAULT_ACCESS_MATRIX;
      }
    }
    return DEFAULT_ACCESS_MATRIX;
  });

  // Sync accessMatrix state with custom event & local storage across tabs/components
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === 'campaign_os_access_matrix' && e.newValue) {
        try {
          setAccessMatrix(JSON.parse(e.newValue));
        } catch (err) {}
      }
    };
    const handleCustomEvent = (e) => {
      if (e.detail) {
        setAccessMatrix(e.detail);
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('campaign_os_access_matrix_updated', handleCustomEvent);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('campaign_os_access_matrix_updated', handleCustomEvent);
    };
  }, []);

  const updateAccessMatrix = (newMatrix) => {
    setAccessMatrix(newMatrix);
    localStorage.setItem('campaign_os_access_matrix', JSON.stringify(newMatrix));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('campaign_os_access_matrix_updated', { detail: newMatrix }));
    }
  };

  // Permission Matrix check based on Super Admin configured policy from permissions.js
  const PERMISSION_MATRIX = FEATURE_PERMISSIONS;

  const hasPermission = (featureKey) => {
    if (role === 'super_admin' || role === 'superadmin') {
      return true;
    }

    if (!featureKey) return true;

    const normalizedKey = String(featureKey).trim().toLowerCase();
    const SUPER_ADMIN_ONLY_FEATURES = new Set([
      'constituency_crud',
      'electoral_data_hub',
      'electoral-data-hub',
      'electoral_data_admin',
      'roll_ingestion',
      'roll-ingestion',
      'electoral_import',
      'electoral-import',
      'electoral_bulk_import',
      'voter_bulk_import',
      'voter-bulk-import',
      'bulk_csv_upload',
      'bulk-csv-upload',
      'universal_data_importer',
      'party_lifecycle',
      'party-lifecycle'
    ]);
    if (SUPER_ADMIN_ONLY_FEATURES.has(normalizedKey)) {
      return false;
    }
    const underscoreKey = normalizedKey.replace(/-/g, '_');
    const hyphenKey = normalizedKey.replace(/_/g, '-');
    const strippedAllKey = underscoreKey.replace('_all', '');

    // Strict Canonical ID mapping matching DEFAULT_PERMISSIONS and DEFAULT_ACCESS_MATRIX
    let canonicalMatrixId = null;

    if (['campaign_manager', 'campaign-manager', 'campaign_manager_access', 'campaign-manager-hub', 'campaign_manager_os'].includes(normalizedKey)) {
      canonicalMatrixId = 'campaign_manager_access';
    } else if (['campaign_admin', 'campaign-admin', 'campaign_admin_dashboard'].includes(normalizedKey)) {
      canonicalMatrixId = 'campaign_admin_dashboard';
    }
    // Booth Map & GIS Intel (Constituency & Polling Booth GIS)
    else if (['booth_map_intel', 'booth-map-intel', 'constituency-intel', 'constituency_intel', 'constituencies', 'booth-mapping', 'booth_mapping', 'booth-intel', 'booths', 'constituency'].includes(normalizedKey)) {
      canonicalMatrixId = 'booth_map_intel';
    }
    // Field Telemetry & Heatmap
    else if (['field_telemetry', 'field-telemetry', 'telemetry', 'field-map', 'field_telemetry_access'].includes(normalizedKey)) {
      canonicalMatrixId = 'field_telemetry';
    }
    // Electoral Data Hub
    else if (['electoral_data_hub', 'electoral-data-hub', 'electoral-hub', 'electoral_data_admin'].includes(normalizedKey)) {
      canonicalMatrixId = 'electoral_data_hub';
    }
    // Party & Candidate Lifecycle
    else if (['party_lifecycle', 'party-lifecycle', 'candidate-lifecycle', 'nominations', 'candidate_management', 'candidate-management', 'candidates', 'candidate-roster'].includes(normalizedKey)) {
      canonicalMatrixId = 'party_lifecycle';
    }
    // Roll Ingestion Center
    else if (['roll_ingestion', 'roll-ingestion', 'electoral_import', 'electoral-import', 'electoral_bulk_import'].includes(normalizedKey)) {
      canonicalMatrixId = 'roll_ingestion';
    }
    // Bulk CSV Upload
    else if (['voter_bulk_import', 'voter-bulk-import', 'bulk_csv_upload', 'bulk-csv-upload', 'voters_bulk', 'voters-bulk'].includes(normalizedKey)) {
      canonicalMatrixId = 'voter_bulk_import';
    }
    // Booth Canvassing & Turnout Forecast
    else if (['booth_canvassing', 'booth-canvassing', 'turnout_forecast', 'turnout-forecast', 'booth-forecast', 'canvassing-run-sheets'].includes(normalizedKey)) {
      canonicalMatrixId = 'booth_canvassing';
    }
    // GPS Tracking
    else if (['gps_tracking', 'gps-tracking', 'volunteer-gps', 'field-tracking', 'live-gps'].includes(normalizedKey)) {
      canonicalMatrixId = 'gps_tracking';
    }
    // Electoral District Heatmap
    else if (['electoral_heatmap', 'electoral-heatmap', 'heatmap', 'district-heatmap'].includes(normalizedKey)) {
      canonicalMatrixId = 'electoral_heatmap';
    }
    // Action & Task Assignments
    else if (['action_task_assignments', 'action-task-assignments', 'volunteer-tasks', 'volunteer_tasks', 'volunteer-activity', 'volunteer_activity', 'field-activity', 'field_activity', 'campaign_actions', 'campaign-actions', 'task-assignment'].includes(normalizedKey)) {
      canonicalMatrixId = 'action_task_assignments';
    }
    // Voter Database & Canvassing
    else if (['voter_canvassing', 'voter-canvassing', 'voters', 'voter_database', 'voter-database', 'voter_status', 'voter-status', 'voter_canvassing_status'].includes(normalizedKey)) {
      canonicalMatrixId = 'voter_canvassing';
    }
    // Electoral Roadmap
    else if (['campaign_roadmap', 'campaign-roadmap', 'electoral_roadmap', 'electoral-roadmap', 'electoral_roadmap_timeline', 'roadmap'].includes(normalizedKey)) {
      canonicalMatrixId = 'campaign_roadmap';
    }
    // Volunteer Directory & Roster
    else if (['volunteer_roster', 'volunteer-roster', 'volunteers', 'volunteer_directory', 'log_activity_hours_roster', 'volunteer_hours', 'volunteer-roles'].includes(normalizedKey)) {
      canonicalMatrixId = 'volunteer_roster';
    }
    // Preview Public Site
    else if (['preview_public_site', 'preview-public-site', 'public_landing', 'public-landing', 'public_interface_view', 'public-services', 'public_services'].includes(normalizedKey)) {
      canonicalMatrixId = 'preview_public_site';
    }
    // CMS Management & Inquiries
    else if (['cms_management', 'cms-management', 'cms', 'public-pages-cms', 'contact-messages', 'contact_messages', 'subscribers', 'newsletter-subscribers'].includes(normalizedKey)) {
      canonicalMatrixId = 'cms_management';
    }
    // AI Tools Hub
    else if (['ai_tools_access', 'ai-hub', 'ai_hub', 'ai-tools'].includes(normalizedKey)) {
      canonicalMatrixId = 'ai_tools_access';
    }
    // Financial Dashboard & Fundraising
    else if (['financial_dashboard', 'financial-dashboard', 'campaign-finance', 'budget-finance', 'campaign-budget', 'fundraising'].includes(normalizedKey)) {
      canonicalMatrixId = 'financial_dashboard';
    }
    // Campaign Planner & Readiness
    else if (['campaign_planner', 'campaign-planner'].includes(normalizedKey)) {
      canonicalMatrixId = 'campaign_planner';
    } else if (['readiness', 'readiness-engine'].includes(normalizedKey)) {
      canonicalMatrixId = 'readiness';
    }
    // User & Admin Management
    else if (['user_management', 'user-management', 'admin-management', 'admin_management', 'users'].includes(normalizedKey)) {
      canonicalMatrixId = 'user_management';
    }
    // System Settings Hub
    else if (['system_settings', 'system-settings', 'settings'].includes(normalizedKey)) {
      canonicalMatrixId = 'system_settings';
    }
    // Candidate Approval & CRM
    else if (['candidate_approval', 'crm'].includes(normalizedKey)) {
      canonicalMatrixId = 'candidate_approval';
    }
    // Task Management
    else if (['task_management', 'tasks'].includes(normalizedKey)) {
      canonicalMatrixId = 'task_management';
    }
    // Dashboard aliases
    else if (['dashboard', 'main-dashboard', 'home'].includes(normalizedKey)) {
      canonicalMatrixId = role === 'volunteer' ? 'task_management' : 'own_campaign_dashboard';
    }
    // User Manual & Guides - strictly requires login and Super Admin allowance in Access Matrix
    else if (['user_manual', 'user-manual', 'manual', 'guide', 'documentation', 'user_manual_access'].includes(normalizedKey)) {
      if (!currentUser || role === 'public') {
        return false;
      }
      canonicalMatrixId = 'user_manual';
    }

    // Keys to search strictly in dynamic accessMatrix
    const keysToCheck = canonicalMatrixId
      ? [canonicalMatrixId, underscoreKey, hyphenKey, normalizedKey]
      : [underscoreKey, hyphenKey, normalizedKey, strippedAllKey];

    // Priority 1: Evaluate configured dynamic access matrix
    for (const key of keysToCheck) {
      const matrixItem = accessMatrix.find((item) => item.id === key);
      if (matrixItem && matrixItem.roles && matrixItem.roles[role] !== undefined) {
        const perm = matrixItem.roles[role];
        return perm === 'full' || perm === 'own';
      }
    }

    // Priority 2: Fallback to static PERMISSION_MATRIX
    const allowedRoles =
      (canonicalMatrixId && PERMISSION_MATRIX[canonicalMatrixId]) ||
      PERMISSION_MATRIX[underscoreKey] ||
      PERMISSION_MATRIX[normalizedKey] ||
      PERMISSION_MATRIX[hyphenKey] ||
      [];
    return allowedRoles.includes(role);
  };


  const logAudit = (userEmail, userRole, actionName) => {
    const newEntry = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      user: userEmail || 'unknown',
      role: userRole || 'public',
      action: actionName,
      ip: '103.44.180.22',
      userAgent: navigator.userAgent || 'Mozilla/5.0 Web Browser'
    };
    setAuditLogs((prev) => [newEntry, ...prev.slice(0, 99)]);
  };

  const login = async (email, requestedRole, password) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPassword = (password !== undefined && password !== null) ? password.toString().trim() : '';

    if (!cleanEmail) {
      throw new Error('Please enter your registered email address.');
    }

    if (!cleanPassword) {
      throw new Error('Please enter your password.');
    }

    // Check Lockout Status (AUTH-CL-004)
    const lockoutUntil = lockouts[cleanEmail];
    if (lockoutUntil && Date.now() < lockoutUntil) {
      const remainingMins = Math.ceil((lockoutUntil - Date.now()) / 60000);
      throw new Error(`Account locked due to consecutive failed login attempts. Try again in ${remainingMins} minute(s) or reset your password.`);
    }

    try {
      // Authenticate directly against the PostgreSQL-backed /api/auth/login endpoint
      const response = await loginApi({
        email: cleanEmail,
        password: cleanPassword,
        requestedRole
      });

      // 1. Handle OTP Challenge (2FA / Super Admin OTP enforcement)
      if (response && response.success && response.requireOtp) {
        // Clear any failure or lockout state since primary credentials verified successfully
        setFailedAttempts((prev) => ({ ...prev, [cleanEmail]: 0 }));
        setLockouts((prev) => {
          const copy = { ...prev };
          delete copy[cleanEmail];
          return copy;
        });
        try {
          const storedLockouts = JSON.parse(localStorage.getItem('campaign_os_lockouts') || '{}');
          delete storedLockouts[cleanEmail];
          localStorage.setItem('campaign_os_lockouts', JSON.stringify(storedLockouts));

          const storedAttempts = JSON.parse(localStorage.getItem('campaign_os_failed_attempts') || '{}');
          delete storedAttempts[cleanEmail];
          localStorage.setItem('campaign_os_failed_attempts', JSON.stringify(storedAttempts));
        } catch (_) {}

        return response;
      }

      if (!response || !response.success || !response.user) {
        throw new Error(response?.error || 'Authentication failed. Please check your credentials.');
      }

      const { token: authToken, user: serverUser, scope } = response;

      // Clear any lockout or failed attempt counts on successful login
      setFailedAttempts((prev) => ({ ...prev, [cleanEmail]: 0 }));
      setLockouts((prev) => {
        const copy = { ...prev };
        delete copy[cleanEmail];
        return copy;
      });
      try {
        const storedLockouts = JSON.parse(localStorage.getItem('campaign_os_lockouts') || '{}');
        delete storedLockouts[cleanEmail];
        localStorage.setItem('campaign_os_lockouts', JSON.stringify(storedLockouts));

        const storedAttempts = JSON.parse(localStorage.getItem('campaign_os_failed_attempts') || '{}');
        delete storedAttempts[cleanEmail];
        localStorage.setItem('campaign_os_failed_attempts', JSON.stringify(storedAttempts));
      } catch (_) {}

      const userWithSessions = {
        ...serverUser,
        scope,
        sessions: [
          {
            id: `sess-${Date.now()}`,
            device: navigator.userAgent || 'Web Browser',
            ip: '127.0.0.1',
            loginTime: new Date().toISOString(),
            current: true
          }
        ]
      };

      setToken(authToken);
      setCurrentUser(userWithSessions);
      localStorage.setItem('campaign_os_token', authToken);
      localStorage.setItem('auth_token', authToken);
      localStorage.setItem('token', authToken);
      localStorage.setItem('campaign_os_current_user', JSON.stringify(userWithSessions));

      logAudit(cleanEmail, serverUser.role, 'LOGIN_SUCCESS');
      return userWithSessions;
    } catch (err) {
      const isAlreadyLocked = err.message && (
        err.message.includes('Account locked') ||
        err.message.includes('Too many failed password attempts') ||
        err.message.includes('ACCOUNT_LOCKED')
      );

      let attempts = (failedAttempts[cleanEmail] || 0);
      if (!isAlreadyLocked) {
        attempts += 1;
        setFailedAttempts((prev) => ({ ...prev, [cleanEmail]: attempts }));
        logAudit(cleanEmail, requestedRole || 'unknown', `LOGIN_FAILED_${attempts}`);
      }

      if (attempts >= 5 || isAlreadyLocked) {
        const lockoutTime = Date.now() + 15 * 60 * 1000; // 15 min lockout
        setLockouts((prev) => ({ ...prev, [cleanEmail]: lockoutTime }));
        throw new Error('Too many failed password attempts. Account locked for 15 minutes. Use "Forgot Password?" to reset.');
      }

      throw err;
    }
  };

  const logout = () => {
    if (token) {
      logoutApi(token).catch(() => {});
    }
    setCurrentUser(null);
    setToken(null);
    localStorage.removeItem('campaign_os_token');
    localStorage.removeItem('campaign_os_current_user');
    sessionStorage.removeItem('campaign_os_active_view');
  };

  const switchRole = (newRole, targetCandidateContext = null) => {
    if (newRole === 'public') {
      setCurrentUser(null);
      setToken(null);
      localStorage.removeItem('campaign_os_token');
      localStorage.removeItem('campaign_os_current_user');
      sessionStorage.removeItem('campaign_os_active_view');
      sessionStorage.removeItem('campaign_os_active_candidate_id');
      return;
    }

    if (newRole === 'campaign_manager') {
      // 1. Resolve currently selected candidate/campaign
      let candId = null;
      let candName = null;

      if (targetCandidateContext) {
        if (typeof targetCandidateContext === 'object') {
          candId = targetCandidateContext.id || targetCandidateContext.user_code || targetCandidateContext.candidateId || targetCandidateContext.assigned_candidate_id;
          candName = targetCandidateContext.name || targetCandidateContext.candidate_name || targetCandidateContext.assigned_candidate_name;
        } else {
          candId = String(targetCandidateContext).trim();
        }
      }

      if (!candId) {
        // Derive from current user if currently candidate or campaign_manager
        if (currentUser?.role === 'candidate') {
          candId = currentUser.assigned_candidate_id || currentUser.user_code || currentUser.candidateId || currentUser.id;
          candName = currentUser.name || currentUser.candidate_name;
        } else if (currentUser?.role === 'campaign_manager') {
          candId = currentUser.assigned_candidate_id || currentUser.assignedCandidateId;
          candName = currentUser.assigned_candidate_name || currentUser.assignedCandidateName;
        }
      }

      if (!candId) {
        // Check session or local storage
        candId = sessionStorage.getItem('campaign_os_active_candidate_id') || localStorage.getItem('campaign_os_selected_candidate_id');
      }

      // 3, 4, 5. Never select arbitrary manager or another candidate's manager; return error if unselected
      if (!candId && !candName) {
        const errorMsg = 'Cannot switch to Campaign Manager: No active candidate or campaign is currently selected. Please select a candidate first.';
        console.warn('[AuthContext] switchRole rejected:', errorMsg);
        if (typeof addSystemNotification === 'function') {
          addSystemNotification({
            type: 'error',
            title: 'Campaign Manager Selection Error',
            message: errorMsg
          });
        }
        return { success: false, error: errorMsg, code: 'NO_CANDIDATE_SELECTED' };
      }

      // Find the candidate record in allUsers to gather all known aliases
      const candUser = allUsers.find(u => {
        if (u.role !== 'candidate') return false;
        if (candId && (
          String(u.id) === String(candId) ||
          (u.user_code && String(u.user_code).toLowerCase() === String(candId).toLowerCase()) ||
          (u.assigned_candidate_id && String(u.assigned_candidate_id).toLowerCase() === String(candId).toLowerCase()) ||
          (u.candidateId && String(u.candidateId).toLowerCase() === String(candId).toLowerCase())
        )) {
          return true;
        }
        if (candName && u.name && u.name.toLowerCase().trim() === candName.toLowerCase().trim()) {
          return true;
        }
        return false;
      });

      const candidateKeys = new Set();
      if (candId) candidateKeys.add(String(candId).trim().toLowerCase());
      if (candUser) {
        if (candUser.user_code) candidateKeys.add(String(candUser.user_code).trim().toLowerCase());
        if (candUser.assigned_candidate_id) candidateKeys.add(String(candUser.assigned_candidate_id).trim().toLowerCase());
        if (candUser.assignedCandidateId) candidateKeys.add(String(candUser.assignedCandidateId).trim().toLowerCase());
        if (candUser.id) candidateKeys.add(String(candUser.id).trim().toLowerCase());
        if (candUser.candidateId) candidateKeys.add(String(candUser.candidateId).trim().toLowerCase());
      }
      const targetNameNormalized = (candUser?.name || candName || '').trim().toLowerCase();

      // 2. Retrieve the Campaign Manager explicitly assigned to this candidate
      const assignedManager = allUsers.find(u => {
        if (u.role !== 'campaign_manager' || u.status !== 'active') return false;
        const mgrAssignedId = (u.assigned_candidate_id || u.assignedCandidateId || '').toString().trim().toLowerCase();
        if (mgrAssignedId && candidateKeys.has(mgrAssignedId)) return true;

        const mgrAssignedName = (u.assigned_candidate_name || u.assignedCandidateName || '').toString().trim().toLowerCase();
        if (targetNameNormalized && mgrAssignedName && mgrAssignedName === targetNameNormalized) return true;

        return false;
      });

      // 4 & 5. Never use another candidate's manager as fallback
      if (!assignedManager) {
        const errorMsg = `No active Campaign Manager is explicitly assigned to Candidate "${candUser?.name || candName || candId}".`;
        console.warn('[AuthContext] switchRole rejected:', errorMsg);
        if (typeof addSystemNotification === 'function') {
          addSystemNotification({
            type: 'error',
            title: 'No Assigned Campaign Manager',
            message: errorMsg
          });
        }
        return { success: false, error: errorMsg, code: 'NO_ASSIGNED_CAMPAIGN_MANAGER' };
      }

      // 6. Keep authenticated user identity and campaign assignment consistent
      setCurrentUser(assignedManager);
      localStorage.setItem('campaign_os_current_user', JSON.stringify(assignedManager));
      sessionStorage.setItem('campaign_os_active_candidate_id', candUser?.assigned_candidate_id || candUser?.user_code || String(candId));
      return { success: true, user: assignedManager };
    }

    if (newRole === 'candidate') {
      // 7. Ensure switching to candidate resolves the manager's assigned candidate or active candidate
      let targetCand = null;
      const assignedCandId = currentUser?.assigned_candidate_id || currentUser?.assignedCandidateId;
      const assignedCandName = (currentUser?.assigned_candidate_name || currentUser?.assignedCandidateName || '').toLowerCase().trim();

      if (assignedCandId || assignedCandName) {
        targetCand = allUsers.find(u => 
          u.role === 'candidate' && u.status === 'active' && (
            (assignedCandId && (
              String(u.id) === String(assignedCandId) ||
              (u.user_code && String(u.user_code).toLowerCase() === String(assignedCandId).toLowerCase()) ||
              (u.assigned_candidate_id && String(u.assigned_candidate_id).toLowerCase() === String(assignedCandId).toLowerCase())
            )) ||
            (assignedCandName && u.name && u.name.toLowerCase().trim() === assignedCandName)
          )
        );
      }

      if (!targetCand) {
        const sessionCandId = sessionStorage.getItem('campaign_os_active_candidate_id');
        if (sessionCandId) {
          targetCand = allUsers.find(u => 
            u.role === 'candidate' && u.status === 'active' && (
              String(u.id) === String(sessionCandId) ||
              (u.user_code && String(u.user_code).toLowerCase() === String(sessionCandId).toLowerCase()) ||
              (u.assigned_candidate_id && String(u.assigned_candidate_id).toLowerCase() === String(sessionCandId).toLowerCase())
            )
          );
        }
      }

      if (!targetCand) {
        targetCand = allUsers.find(u => u.role === 'candidate' && u.status === 'active');
      }

      if (targetCand) {
        setCurrentUser(targetCand);
        localStorage.setItem('campaign_os_current_user', JSON.stringify(targetCand));
        sessionStorage.setItem('campaign_os_active_candidate_id', targetCand.assigned_candidate_id || targetCand.user_code || String(targetCand.id));
        return { success: true, user: targetCand };
      }
    }

    // Default matching for other roles (admin, super_admin, volunteer, etc.)
    const match = allUsers.find((u) => u.role === newRole && u.status === 'active');
    if (match) {
      setCurrentUser(match);
      localStorage.setItem('campaign_os_current_user', JSON.stringify(match));
      return { success: true, user: match };
    } else {
      const isVol = newRole === 'volunteer';
      const isCM = newRole === 'campaign_manager';
      const isCand = newRole === 'candidate';
      const tempUser = {
        id: `usr-temp-${newRole}`,
        name: isVol ? 'Rahul Kumar' : isCM ? 'Rahul Kumar' : isCand ? 'Aftab Ahmad' : `Demo ${newRole.replace('_', ' ').toUpperCase()}`,
        email: isVol ? 'rahul.kumar@campaign.in' : isCM ? 'rahul.manager@campaign.in' : `${newRole}@aielection.in`,
        phone: '+91 98765 43210',
        role: newRole,
        designation: isVol ? 'Booth Field Volunteer & Canvasser' : isCM ? 'Ground Operations Manager' : undefined,
        status: 'active',
        state: '',
        constituencyName: '',
        ward: undefined,
        booth: undefined,
        profilePhotoUrl: isVol || isCM ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80' : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
        emailVerified: true,
        phoneVerified: true,
        createdAt: new Date().toISOString()
      };
      setCurrentUser(tempUser);
      localStorage.setItem('campaign_os_current_user', JSON.stringify(tempUser));
      return { success: true, user: tempUser };
    }
  };

  const registerCandidate = async (data) => {
    // 1. Strict Validation & Uniqueness Check for Email & Mobile Number
    const rawPhone = data.phone || data.whatsapp || '';
    const validationRes = validateContactAndUniqueness({
      email: data.email,
      phone: rawPhone,
      userPool: allUsers,
      isEmailRequired: true,
      isPhoneRequired: true
    });

    if (!validationRes.isValid) {
      const firstError = validationRes.errors.email || validationRes.errors.phone || 'Invalid contact information.';
      return {
        success: false,
        message: firstError,
        errors: validationRes.errors
      };
    }

    const cleanEmail = validationRes.cleanEmail;
    const formattedPhone = validationRes.formattedPhone || formatIndianMobile(rawPhone);
    const cleanPhone = validationRes.cleanPhone;

    const newUser = {
      id: data.id || `usr-cand-${Date.now()}`,
      leadId: data.leadId || data.id,
      name: data.name || 'New Candidate',
      email: cleanEmail,
      phone: formattedPhone,
      whatsapp: data.whatsapp ? formatIndianMobile(data.whatsapp) : formattedPhone,
      cleanPhone: cleanPhone,
      role: 'candidate',
      status: data.status || 'pending_approval', // Pending approval by default until SuperAdmin authorization
      state: data.state || data.stateName || '',
      stateId: data.stateId || '',
      constituency: data.constituency || data.constituencyName || data.assemblyConstituency || data.parliamentaryConstituency || '',
      constituencyName: data.constituency || data.constituencyName || data.assemblyConstituency || data.parliamentaryConstituency || '',
      
      // Electoral Scope & Hierarchy
      electionType: data.electionType || 'Vidhan Sabha (Assembly)',
      stateCode: data.stateCode || '',
      districtId: data.districtId || '',
      district: data.district || data.districtName || '',
      districtCode: data.districtCode || '',
      parliamentaryConstituencyId: data.parliamentaryConstituencyId || '',
      parliamentaryConstituency: data.parliamentaryConstituency || data.parliamentaryConstituencyName || '',
      pcCode: data.pcCode || '',
      pcNumber: data.pcNumber || '',
      assemblyConstituencyId: data.assemblyConstituencyId || '',
      assemblyConstituency: data.assemblyConstituency || data.assemblyConstituencyName || '',
      acCode: data.acCode || '',
      acNumber: data.acNumber || '',
      municipalBodyType: data.municipalBodyType || '',
      municipalBodyId: data.municipalBodyId || '',
      municipalBody: data.municipalBody || data.municipalBodyName || '',
      wardId: data.wardId || '',
      ward: data.ward || data.wardName || '',
      wardCode: data.wardCode || '',
      wardNumber: data.wardNumber || '',
      blockId: data.blockId || '',
      block: data.block || data.blockName || '',
      localBodyTier: data.localBodyTier || '',
      localBodyId: data.localBodyId || '',
      localBody: data.localBody || data.localBodyName || '',
      boothId: data.boothId || '',
      boothName: data.boothName || '',
      boothCode: data.boothCode || '',
      boothNumber: data.boothNumber || '',

      // Affiliation
      affiliationType: data.affiliationType || 'party',
      partyId: data.partyId || '',
      party: data.party || data.partyName || 'Independent',
      party_affiliation: data.party || data.partyName || 'Independent',
      partyCode: data.partyCode || '',
      isIndependent: Boolean(data.isIndependent || data.affiliationType === 'independent' || (data.party && data.party.toLowerCase() === 'independent')),
      symbol: data.symbol || data.symbolName || data.independentSymbolName || data.independentSymbolChoice || '',
      symbolName: data.symbolName || data.symbol || data.independentSymbolName || data.independentSymbolChoice || '',
      symbolUrl: data.symbolUrl || data.symbolLogo || data.independentSymbolLogo || '',
      independentSymbolName: data.independentSymbolName || data.symbolName || '',
      independentSymbolLogo: data.independentSymbolLogo || data.symbolUrl || '',
      submittedDocuments: data.submittedDocuments || (data.uploadedAsset ? [data.uploadedAsset] : []),
      dossierData: data.dossierData || {
        notes: data.notes || data.specialNotes || '',
        budgetRange: data.budgetRange || '',
        candidateType: data.candidateType || '',
        volunteerCount: data.volunteerCount || '',
        socialMediaPresence: data.socialMediaPresence || '',
        mainIssue: data.mainIssue || '',
        opponent: data.opponent || '',
        selectedServices: data.selectedServices || []
      },
      
      // Campaign details
      candidateType: data.candidateType || 'Challenger',
      budgetRange: data.budgetRange || '₹ 25L - 1Cr',
      year: data.year || '2026',
      volunteerCount: data.volunteerCount || '100-500',
      socialMediaPresence: data.socialMediaPresence || 'Moderate',
      selectedServices: data.selectedServices || ['Social Media', 'Booth Management', 'WhatsApp', 'AI Campaign'],
      mainIssue: data.mainIssue || '',
      opponent: data.opponent || '',
      notes: data.notes || data.specialNotes || '',
      uploadedAsset: data.uploadedAsset || null,
      source: data.source || 'Candidate Onboarding Form',

      assignedCandidateId: 'self',
      assignedCandidateName: data.name || 'Self Candidate',
      password: data.password || 'Password@123',
      emailVerified: true,
      phoneVerified: true,
      createdAt: data.createdAt || new Date().toISOString()
    };

    try {
      const dbSaveResult = await registerCandidatePublicApi(newUser);
      if (dbSaveResult && dbSaveResult.user) {
        newUser.dbId = dbSaveResult.user.id;
        newUser.id = dbSaveResult.user.userCode || dbSaveResult.user.id || newUser.id;
      }
    } catch (e) {
      console.error('Candidate registration database save error:', e.message);
      return {
        success: false,
        message: e.message || 'Failed to save candidate registration to PostgreSQL database.',
        code: e.code
      };
    }

    // Automatically trigger candidate signup confirmation email (explaining status is pending SuperAdmin review)
    try {
      sendEmailNotificationApi({
        type: 'candidate_signup',
        email: cleanEmail,
        candidateName: newUser.name,
        party: newUser.party,
        constituency: newUser.constituency,
        state: newUser.state,
        phone: newUser.phone
      }).catch(err => console.warn('Could not dispatch signup email:', err));
    } catch (mailErr) {
      console.warn('Signup email dispatch error:', mailErr);
    }

    // Trigger Notification for SuperAdmin
    addSystemNotification({
      type: 'candidate_signup',
      title: 'New Candidate Registration & Onboarding',
      message: `Candidate ${newUser.name} (${newUser.party}, ${newUser.constituency}) submitted onboarding and is awaiting SuperAdmin verification.`,
      time: 'Just now',
      severity: 'warning',
      candidateId: newUser.id,
      candidateEmail: newUser.email,
      actionRoute: 'approvals'
    });

    setAllUsers((prev) => [newUser, ...prev]);
    logAudit(cleanEmail, 'candidate', 'CANDIDATE_ONBOARDING_PENDING_APPROVAL');

    // Notify window components of update
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('campaign_os_candidate_submitted', { detail: newUser }));
    }

    return {
      success: true,
      user: newUser,
      status: 'pending_approval',
      message: 'Candidate onboarding submitted successfully! Your account is pending SuperAdmin verification and approval. An email has been sent to confirm receipt.'
    };
  };

  const impersonateUser = (targetUserId) => {
    if (role !== 'super_admin' && role !== 'admin') {
      throw new Error('Only administrators can impersonate accounts.');
    }
    const targetUser = allUsers.find((u) => u.id === targetUserId);
    if (!targetUser) throw new Error('Target user not found.');

    setImpersonator(currentUser);
    setCurrentUser(targetUser);
    logAudit(currentUser.email, currentUser.role, `IMPERSONATE_START_${targetUser.email}`);
  };

  const exitImpersonation = () => {
    if (impersonator) {
      logAudit(impersonator.email, impersonator.role, `IMPERSONATE_EXIT_${currentUser?.email}`);
      setCurrentUser(impersonator);
      setImpersonator(null);
    }
  };

  const inviteVolunteer = async (volunteerData) => {
    // Validate email & phone
    const validationRes = validateContactAndUniqueness({
      email: volunteerData.email,
      phone: volunteerData.phone,
      userPool: allUsers,
      isEmailRequired: true,
      isPhoneRequired: false
    });

    if (!validationRes.isValid) {
      const err = validationRes.errors.email || validationRes.errors.phone || 'Invalid contact details.';
      return { success: false, message: err, errors: validationRes.errors };
    }

    const newVol = {
      id: `usr-vol-${Date.now()}`,
      name: volunteerData.name,
      email: validationRes.cleanEmail,
      phone: validationRes.formattedPhone || volunteerData.phone || '',
      role: 'volunteer',
      candidateOwnerId: currentUser?.id,
      candidateOwnerName: currentUser?.name || 'Campaign Lead',
      assignedCandidateId: currentUser?.id || 'none',
      assignedCandidateName: currentUser?.name || 'Campaign Lead',
      status: 'active',
      state: currentUser?.state || '',
      constituency: currentUser?.constituencyName || currentUser?.constituency || '',
      emailVerified: true,
      phoneVerified: true,
      createdAt: new Date().toISOString()
    };
    try {
      await createUserApi(newVol);
    } catch (e) {
      console.warn('Could not save volunteer to Neon DB:', e.message);
    }
    setAllUsers((prev) => [...prev, newVol]);
    logAudit(currentUser?.email, role, `INVITE_VOLUNTEER_${volunteerData.email}`);
    return { success: true, message: `Volunteer invite sent to ${volunteerData.email}. Sub-account created.` };
  };

  const updateUserProfile = (profileData) => {
    // If updating email or phone, check uniqueness & format
    if (profileData.email || profileData.phone) {
      const val = validateContactAndUniqueness({
        email: profileData.email || currentUser?.email,
        phone: profileData.phone || currentUser?.phone,
        userPool: allUsers,
        excludeUserId: currentUser?.id,
        isEmailRequired: Boolean(profileData.email),
        isPhoneRequired: false
      });
      if (!val.isValid) {
        const errMsg = val.errors.email || val.errors.phone || 'Invalid profile contact details.';
        throw new Error(errMsg);
      }
      if (profileData.phone && val.formattedPhone) {
        profileData.phone = val.formattedPhone;
      }
      if (profileData.email && val.cleanEmail) {
        profileData.email = val.cleanEmail;
      }
    }

    setAllUsers((prev) =>
      prev.map((u) => (u.id === currentUser?.id ? { ...u, ...profileData } : u))
    );
    setCurrentUser((prev) => (prev ? { ...prev, ...profileData } : null));
    logAudit(currentUser?.email, role, 'PROFILE_UPDATE_SUCCESS');
  };

  const revokeSession = (sessionId) => {
    if (!currentUser) return;
    const updatedSessions = (currentUser.sessions || []).filter((s) => s.id !== sessionId);
    updateUserProfile({ sessions: updatedSessions });
    logAudit(currentUser.email, role, `REVOKE_SESSION_${sessionId}`);
  };

  const refreshTokens = (signedJwt) => {
    if (
      typeof signedJwt === 'string' &&
      signedJwt.split('.').length === 3 &&
      !signedJwt.startsWith('jwt-')
    ) {
      setToken(signedJwt);
      try {
        localStorage.setItem('campaign_os_token', signedJwt);
        localStorage.setItem('auth_token', signedJwt);
        localStorage.setItem('token', signedJwt);
      } catch (_) {}
      logAudit(currentUser?.email, role, 'TOKEN_REFRESH_ISSUED');
      return true;
    }
    return false;
  };

  const updateUserStatus = (userId, newStatus) => {
    setAllUsers((prev) =>
      prev.map((u) => (u.id === userId || u.dbId === userId ? { ...u, status: newStatus } : u))
    );
    if (currentUser && (currentUser.id === userId || currentUser.dbId === userId)) {
      setCurrentUser((prev) => (prev ? { ...prev, status: newStatus } : null));
    }
    // Also persist status update to backend DB
    updateUserApi(userId, { status: newStatus }).catch(err => {
      console.warn('Could not sync user status update to server DB:', err.message);
    });

    // Sync to CRM Leads localStorage
    try {
      const savedLeads = JSON.parse(localStorage.getItem('campaign_os_crm_leads') || '[]');
      if (Array.isArray(savedLeads) && savedLeads.length > 0) {
        const leadStatus = newStatus === 'active' ? 'Approved' : newStatus === 'rejected' ? 'Rejected' : 'New';
        const targetUser = allUsers.find(u => u.id === userId || u.dbId === userId);
        const updated = savedLeads.map(l => {
          if (l.id === userId || (targetUser && l.email?.toLowerCase() === targetUser.email?.toLowerCase())) {
            return { ...l, status: leadStatus };
          }
          return l;
        });
        localStorage.setItem('campaign_os_crm_leads', JSON.stringify(updated));
      }
    } catch (e) {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('campaign_os_users_updated'));
    }
  };

  const approveCandidate = async (userId) => {
    let targetUser = allUsers.find((u) => u.id === userId || u.dbId === userId);
    
    // If not found in allUsers by direct ID, check in CRM leads
    if (!targetUser) {
      try {
        const savedLeads = JSON.parse(localStorage.getItem('campaign_os_crm_leads') || '[]');
        const matchedLead = savedLeads.find(l => l.id === userId || l.leadId === userId || (l.email && String(l.email).toLowerCase() === String(userId).toLowerCase()));
        if (matchedLead) {
          const existingUserWithEmail = allUsers.find(u => u.email?.toLowerCase() === matchedLead.email?.toLowerCase());
          if (existingUserWithEmail) {
            targetUser = existingUserWithEmail;
            userId = existingUserWithEmail.id;
          } else {
            const newCand = {
              id: matchedLead.id || `usr-cand-${Date.now()}`,
              name: matchedLead.name || 'Candidate',
              email: matchedLead.email,
              phone: matchedLead.phone || matchedLead.whatsapp,
              role: 'candidate',
              status: 'active',
              state: matchedLead.state || '',
              constituency: matchedLead.constituency || '',
              constituencyName: matchedLead.constituency || '',
              party: matchedLead.party || 'Independent',
              password: matchedLead.password || 'Password@123'
            };
            targetUser = newCand;
            userId = newCand.id;
            setAllUsers(prev => [newCand, ...prev]);
          }
        }
      } catch (e) {}
    }

    if (targetUser) {
      targetUser.role = 'candidate';
      targetUser.status = 'active';
      setAllUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id || u.dbId === targetUser.id ? { ...u, role: 'candidate', status: 'active' } : u))
      );
    }
    updateUserStatus(userId, 'active');
    
    // Automatically fire SuperAdmin Approval Email & update Postgres candidates state
    let emailResult = {
      sentViaSmtp: false,
      smtpMessageId: null,
      smtpResponse: null,
      smtpError: null
    };

    if (targetUser) {
      let alreadyDispatched = false;

      try {
        const quickRes = await quickApproveCandidateApi({ email: targetUser.email, id: targetUser.id });
        if (quickRes) {
          alreadyDispatched = true;
          emailResult = {
            sentViaSmtp: !!quickRes.sentViaSmtp,
            smtpMessageId: quickRes.smtpMessageId || null,
            smtpResponse: quickRes.smtpResponse || '250 OK',
            smtpError: quickRes.smtpError || null
          };
        }
      } catch (quickErr) {
        console.warn('Backend quickApproveCandidateApi warning:', quickErr.message);
      }

      // If not already dispatched via quickApprove, send via unified communication dispatcher
      if (!alreadyDispatched) {
        try {
          const sendRes = await sendEmailNotificationApi({
            type: 'candidate_approval',
            email: targetUser.email,
            candidateName: targetUser.name,
            party: targetUser.party || 'Independent',
            constituency: targetUser.constituency || targetUser.constituencyName || 'Constituency',
            state: targetUser.state || 'State',
            phone: targetUser.phone
          });
          if (sendRes) {
            emailResult = {
              sentViaSmtp: !!sendRes.sentViaSmtp,
              smtpMessageId: sendRes.messageId || null,
              smtpResponse: '250 OK',
              smtpError: null
            };
          }
        } catch (err) {
          console.warn('Error firing candidate approval email:', err.message);
          emailResult.smtpError = err.message;
        }
      }

      addSystemNotification({
        type: 'candidate_approved',
        title: 'Candidate Approved',
        message: `Candidate ${targetUser.name} (${targetUser.constituency || targetUser.constituencyName || ''}) was APPROVED by SuperAdmin. Clearance email dispatched to ${targetUser.email}.${emailResult.smtpMessageId ? ` (Message ID: ${emailResult.smtpMessageId})` : ''}`,
        severity: 'success',
        candidateId: targetUser.id
      });
    }
    
    logAudit(currentUser?.email, role, `APPROVE_CANDIDATE_${targetUser?.email || userId}`);
    return {
      success: true,
      sentViaSmtp: emailResult.sentViaSmtp,
      smtpMessageId: emailResult.smtpMessageId,
      smtpResponse: emailResult.smtpResponse,
      smtpError: emailResult.smtpError,
      targetUser,
      message: `Candidate account approved and official clearance email dispatched to ${targetUser?.email || 'candidate'}.`
    };
  };

  const rejectCandidate = async (userId, reason) => {
    const targetUser = allUsers.find((u) => u.id === userId || u.dbId === userId);
    updateUserStatus(userId, 'rejected');
    if (targetUser) {
      try {
        await sendEmailNotificationApi({
          type: 'candidate_rejected',
          email: targetUser.email,
          candidateName: targetUser.name,
          party: targetUser.party,
          constituency: targetUser.constituency || targetUser.constituencyName,
          customSubject: `Update on your Candidate Registration - ${targetUser.constituency || 'Campaign OS'}`,
          customMessage: `Dear ${targetUser.name},\n\nYour candidate registration for ${targetUser.constituency || 'Campaign OS'} could not be approved at this time.\nReason: ${reason || 'Incomplete nomination documents or administrative restriction.'}\n\nPlease contact SuperAdmin HQ if you have any questions.`
        });
      } catch (err) {
        console.warn('Error firing candidate rejection email:', err);
      }
    }
    logAudit(currentUser?.email, role, `REJECT_CANDIDATE_${targetUser?.email || userId}`);
    return { success: true, message: `Candidate ${targetUser?.name || userId} registration rejected.` };
  };

  // Candidate Scoping & Access Control Helpers
  const authorizedConstituency = currentUser?.constituencyName || currentUser?.constituency || null;
  const authorizedState = currentUser?.state || null;
  const authorizedCampaignId = currentUser?.campaignId || currentUser?.assignedCandidateId || currentUser?.id || 'self';
  const isCandidateRestricted = role === 'candidate';

  const canAccessConstituency = (constituencyName) => {
    if (role === 'super_admin' || role === 'admin') return true;
    if (!constituencyName) return true;
    const authConst = (authorizedConstituency || '').trim().toLowerCase();
    const target = String(constituencyName).trim().toLowerCase();
    return target === authConst || target.includes(authConst) || authConst.includes(target);
  };

  const canAccessCampaign = (campaignId) => {
    if (role === 'super_admin' || role === 'admin') return true;
    if (!campaignId) return true;
    return campaignId === authorizedCampaignId || campaignId === currentUser?.id || campaignId === 'self';
  };

  // Password Reset & Authentication Recovery Handlers
  const forgotPassword = async (email, portalType = 'candidate') => {
    const cleanEmail = (email || '').trim().toLowerCase();
    logAudit('PASSWORD_RESET_REQUESTED', cleanEmail, portalType);
    const result = await forgotPasswordApi({ email: cleanEmail, portalType });
    return result;
  };

  const verifyResetToken = async (token) => {
    return await verifyResetTokenApi(token);
  };

  const resetPassword = async (token, newPassword, confirmPassword) => {
    const result = await resetPasswordApi({ token, newPassword, confirmPassword });
    if (result.success) {
      if (result.email) {
        const cleanEmail = (result.email || '').toLowerCase().trim();
        // Clear client-side lockout and failed attempt tracking for this email upon reset
        setFailedAttempts((prev) => {
          const copy = { ...prev };
          delete copy[cleanEmail];
          delete copy[result.email];
          return copy;
        });
        setLockouts((prev) => {
          const copy = { ...prev };
          delete copy[cleanEmail];
          delete copy[result.email];
          return copy;
        });
        try {
          const storedLockouts = JSON.parse(localStorage.getItem('campaign_os_lockouts') || '{}');
          delete storedLockouts[cleanEmail];
          delete storedLockouts[result.email];
          localStorage.setItem('campaign_os_lockouts', JSON.stringify(storedLockouts));

          const storedAttempts = JSON.parse(localStorage.getItem('campaign_os_failed_attempts') || '{}');
          delete storedAttempts[cleanEmail];
          delete storedAttempts[result.email];
          localStorage.setItem('campaign_os_failed_attempts', JSON.stringify(storedAttempts));
        } catch (_) {}

        logAudit('PASSWORD_RESET_COMPLETED', result.email, result.role || 'user');
        // Update user state and localStorage so that subsequent logins use new credentials
        setAllUsers((prevUsers) => {
          const updated = prevUsers.map((u) => {
            if ((u.email || '').toLowerCase() === result.email.toLowerCase()) {
              return {
                ...u,
                password: newPassword,
                passwordUpdated: new Date().toISOString()
              };
            }
            return u;
          });
          try {
            localStorage.setItem('campaign_os_users', JSON.stringify(updated));
          } catch (e) {}
          return updated;
        });
      }
    }
    return result;
  };

  const completeOtpLogin = async (challengeToken, otpCode, email) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const result = await verifyOtpApi({ challengeToken, otp: otpCode });
    if (!result || !result.success || !result.user) {
      throw new Error(result?.error || 'Invalid OTP code.');
    }
    const { token: authToken, user: serverUser, scope } = result;
    setFailedAttempts((prev) => ({ ...prev, [cleanEmail]: 0 }));
    setLockouts((prev) => {
      const copy = { ...prev };
      delete copy[cleanEmail];
      return copy;
    });
    try {
      const storedLockouts = JSON.parse(localStorage.getItem('campaign_os_lockouts') || '{}');
      delete storedLockouts[cleanEmail];
      localStorage.setItem('campaign_os_lockouts', JSON.stringify(storedLockouts));

      const storedAttempts = JSON.parse(localStorage.getItem('campaign_os_failed_attempts') || '{}');
      delete storedAttempts[cleanEmail];
      localStorage.setItem('campaign_os_failed_attempts', JSON.stringify(storedAttempts));
    } catch (_) {}

    const userWithSessions = {
      ...serverUser,
      scope,
      sessions: [
        {
          id: `sess-${Date.now()}`,
          device: navigator.userAgent || 'Web Browser',
          ip: '127.0.0.1',
          loginTime: new Date().toISOString(),
          current: true
        }
      ]
    };
    setToken(authToken);
    setCurrentUser(userWithSessions);
    localStorage.setItem('campaign_os_token', authToken);
    localStorage.setItem('auth_token', authToken);
    localStorage.setItem('token', authToken);
    localStorage.setItem('campaign_os_current_user', JSON.stringify(userWithSessions));
    logAudit(cleanEmail, serverUser.role, 'LOGIN_SUCCESS_OTP');
    return userWithSessions;
  };

  const changePassword = async (arg1, arg2, arg3, arg4) => {
    let email = currentUser?.email;
    let currentPassword, newPassword, confirmPassword;
    if (arg4 !== undefined) {
      email = arg1;
      currentPassword = arg2;
      newPassword = arg3;
      confirmPassword = arg4;
    } else {
      currentPassword = arg1;
      newPassword = arg2;
      confirmPassword = arg3;
    }

    const result = await changePasswordApi({ email, currentPassword, newPassword, confirmPassword });
    if (result && result.success) {
      if (result.token) {
        refreshTokens(result.token);
      }
      logAudit(email || currentUser?.email || 'user', role || 'user', 'PASSWORD_CHANGE_SUCCESS');
    }
    return result;
  };

  const clearSuperAdminLockout = async (targetEmail) => {
    const cleanEmail = (targetEmail || '').trim().toLowerCase();
    setFailedAttempts((prev) => {
      const copy = { ...prev };
      delete copy[cleanEmail];
      return copy;
    });
    setLockouts((prev) => {
      const copy = { ...prev };
      delete copy[cleanEmail];
      return copy;
    });
    try {
      const storedLockouts = JSON.parse(localStorage.getItem('campaign_os_lockouts') || '{}');
      delete storedLockouts[cleanEmail];
      localStorage.setItem('campaign_os_lockouts', JSON.stringify(storedLockouts));

      const storedAttempts = JSON.parse(localStorage.getItem('campaign_os_failed_attempts') || '{}');
      delete storedAttempts[cleanEmail];
      localStorage.setItem('campaign_os_failed_attempts', JSON.stringify(storedAttempts));
    } catch (_) {}

    return await clearSuperAdminLockoutApi(cleanEmail);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role,
        token,
        login,
        logout,
        switchRole,
        registerCandidate,
        allUsers,
        updateUserStatus,
        approveCandidate,
        rejectCandidate,
        systemNotifications,
        addSystemNotification,
        markNotificationRead,
        clearAllNotifications,
        platformBranding,
        updatePlatformBranding,
        updateMobileAppConfig,
        landingBanners,
        updateLandingBanners,
        hasPermission,
        accessMatrix,
        updateAccessMatrix,
        PERMISSION_MATRIX,
        auditLogs,
        impersonator,
        impersonateUser,
        exitImpersonation,
        inviteVolunteer,
        updateUserProfile,
        revokeSession,
        refreshTokens,
        isAuthModalOpen,
        setIsAuthModalOpen,
        authInitialTab,
        openAuthModal,
        closeAuthModal,
        forgotPassword,
        verifyResetToken,
        resetPassword,
        completeOtpLogin,
        clearSuperAdminLockout,
        changePassword,
        authorizedConstituency,
        authorizedState,
        authorizedCampaignId,
        isCandidateRestricted,
        canAccessConstituency,
        canAccessCampaign,
        refreshUsers,
        validateContactAndUniqueness: (params) => validateContactAndUniqueness({ ...params, userPool: allUsers }),
        checkEmailUniqueness: (email, excludeUserId) => checkEmailUniqueness(email, allUsers, excludeUserId),
        checkMobileUniqueness: (phone, excludeUserId) => checkMobileUniqueness(phone, allUsers, excludeUserId),
        validateEmail,
        validateIndianMobile,
        formatIndianMobile,
        normalizeIndianMobile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
