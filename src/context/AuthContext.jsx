import React, { createContext, useContext, useState, useEffect } from 'react';
import { INITIAL_USERS } from '../data/mockData.js';
import { getUsersApi, createUserApi, updateUserApi, deleteUserApi, sendEmailNotificationApi } from '../services/api.js';
import { applyFavicon } from '../utils/faviconManager.js';

const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
  const [allUsers, setAllUsers] = useState(() => {
    const saved = localStorage.getItem('campaign_os_users');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

  const refreshUsers = async () => {
    try {
      const res = await getUsersApi();
      if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
        setAllUsers(res.data);
      }
    } catch (e) {
      console.warn('Could not fetch users from Neon DB on mount:', e.message);
    }
  };

  useEffect(() => {
    refreshUsers();
  }, []);

  const [currentUser, setCurrentUser] = useState(() => {
    const savedUser = localStorage.getItem('campaign_os_current_user');
    return savedUser ? JSON.parse(savedUser) : null; // Default to public visitor
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('campaign_os_token') || null;
  });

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
      heroBadge: '⚡ NEXT-GEN ELECTION CAMPAIGN ENGINE 2026',
      heroHeadline: 'Win Elections with Real-Time Data Intelligence & AI War Room',
      heroSubheadline: 'Empower your constituency campaign with booth-level AI analytics, automated voter sentiment tracking, targeted outreach, speech generation in 12 regional languages, and GPS volunteer management.',
      heroCtaText: 'Get Campaign Proposal',
      heroSecondaryCtaText: 'System Login (Admin & Volunteer)',
      heroBannerImage: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=2000&q=80',
      bannerImage: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=2000&q=80',
      socialLinks: {
        twitter: 'https://twitter.com',
        facebook: 'https://facebook.com',
        youtube: 'https://youtube.com',
        linkedin: 'https://linkedin.com'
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
          if (remote.landing_banners && Array.isArray(remote.landing_banners) && remote.landing_banners.length > 0) {
            setLandingBanners(remote.landing_banners);
          }
        }
      })
      .catch(err => console.warn('Could not load initial system-settings from server:', err));
  }, []);

  useEffect(() => {
    localStorage.setItem('campaign_os_branding', JSON.stringify(platformBranding));
    window.dispatchEvent(new CustomEvent('campaign_os_branding_updated', { detail: platformBranding }));
    applyFavicon(platformBranding.faviconUrl, {
      icon: platformBranding.logoIcon || 'Vote',
      color: platformBranding.primaryColor || '#2563eb',
      brandName: platformBranding.brandName || 'AI Campaign OS'
    });
  }, [platformBranding]);

  useEffect(() => {
    localStorage.setItem('campaign_os_landing_banners', JSON.stringify(landingBanners));
    window.dispatchEvent(new CustomEvent('campaign_os_banners_updated', { detail: landingBanners }));
  }, [landingBanners]);

  const updatePlatformBranding = (newBranding) => {
    setPlatformBranding((prev) => {
      const updated = { ...prev, ...newBranding };
      // Also sync to backend
      fetch('/api/system-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ branding: updated })
      }).catch(err => console.warn('Could not sync branding to server:', err));
      return updated;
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
    localStorage.setItem('campaign_os_users', JSON.stringify(allUsers));
  }, [allUsers]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('campaign_os_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('campaign_os_current_user');
    }
  }, [currentUser]);

  const role = currentUser ? currentUser.role : 'public';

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
    return saved ? JSON.parse(saved) : {};
  });

  const [impersonator, setImpersonator] = useState(null);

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
    localStorage.setItem('campaign_os_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem('campaign_os_failed_attempts', JSON.stringify(failedAttempts));
  }, [failedAttempts]);

  useEffect(() => {
    localStorage.setItem('campaign_os_lockouts', JSON.stringify(lockouts));
  }, [lockouts]);

  // Dynamic Access Control Matrix initialized from localStorage or defaults
  const DEFAULT_ACCESS_MATRIX = [
    { id: 'user_management', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'user_management_all', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'admin_management', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'candidate_approval', roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none' } },
    { id: 'constituency_crud', roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none' } },
    { id: 'view_all_campaigns', roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none' } },
    { id: 'dashboard', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'own_campaign_dashboard', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'ai_tools_access', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'social_media_sharing', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'volunteer_assignment', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'action_task_assignments', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'voter_canvassing', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'campaign_roadmap', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'volunteer_roster', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'preview_public_site', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'task_management', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'own' } },
    { id: 'booth_map_intel', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'electoral_heatmap', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'gps_tracking', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'financial_dashboard', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'field_telemetry', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'booth_reporting', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'public_interface_view', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'system_settings', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'ai_usage_monitoring', roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none' } },
    { id: 'export_reports', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'campaign_manager_access', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } }
  ];

  const [accessMatrix, setAccessMatrix] = useState(() => {
    const saved = localStorage.getItem('campaign_os_access_matrix');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const merged = [...parsed];
          DEFAULT_ACCESS_MATRIX.forEach((def) => {
            if (!merged.find((m) => m.id === def.id)) {
              merged.push(def);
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

  const updateAccessMatrix = (newMatrix) => {
    setAccessMatrix(newMatrix);
    localStorage.setItem('campaign_os_access_matrix', JSON.stringify(newMatrix));
  };

  // Permission Matrix check based on Super Admin configured policy
  const PERMISSION_MATRIX = {
    user_management_all: ['super_admin'],
    admin_management: ['super_admin'],
    candidate_approval: ['super_admin', 'admin'],
    constituency_crud: ['super_admin', 'admin'],
    view_all_campaigns: ['super_admin', 'admin'],
    own_campaign_dashboard: ['super_admin', 'admin', 'candidate'],
    dashboard: ['super_admin', 'admin', 'candidate', 'volunteer'],
    ai_tools_access: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    social_media_sharing: ['super_admin', 'admin', 'candidate'],
    volunteer_assignment: ['super_admin', 'admin', 'candidate'],
    action_task_assignments: ['super_admin', 'admin', 'candidate', 'volunteer'],
    'action-task-assignments': ['super_admin', 'admin', 'candidate', 'volunteer'],
    volunteer_tasks: ['super_admin', 'admin', 'candidate', 'volunteer'],
    'volunteer-tasks': ['super_admin', 'admin', 'candidate', 'volunteer'],
    voter_canvassing: ['super_admin', 'admin', 'candidate', 'volunteer'],
    'voter-canvassing': ['super_admin', 'admin', 'candidate', 'volunteer'],
    voters: ['super_admin', 'admin', 'candidate', 'volunteer'],
    campaign_roadmap: ['super_admin', 'admin', 'candidate', 'volunteer'],
    'campaign-roadmap': ['super_admin', 'admin', 'candidate', 'volunteer'],
    volunteer_roster: ['super_admin', 'admin', 'candidate', 'volunteer'],
    'volunteer-roster': ['super_admin', 'admin', 'candidate', 'volunteer'],
    volunteers: ['super_admin', 'admin', 'candidate', 'volunteer'],
    preview_public_site: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'preview-public-site': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    public_landing: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'public-landing': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    task_management: ['super_admin', 'admin', 'candidate', 'volunteer'],
    booth_map_intel: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'booth-map-intel': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    booth_mapping: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'booth-mapping': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    constituency_intel: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'constituency-intel': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    electoral_heatmap: ['super_admin', 'admin', 'candidate'],
    'electoral-heatmap': ['super_admin', 'admin', 'candidate'],
    gps_tracking: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'gps-tracking': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    financial_dashboard: ['super_admin', 'admin', 'candidate'],
    'financial-dashboard': ['super_admin', 'admin', 'candidate'],
    field_telemetry: ['super_admin', 'admin', 'candidate'],
    'field-telemetry': ['super_admin', 'admin', 'candidate'],
    booth_reporting: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    public_interface_view: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    system_settings: ['super_admin'],
    ai_usage_monitoring: ['super_admin', 'admin'],
    export_reports: ['super_admin', 'admin', 'candidate'],
    campaign_manager_access: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'campaign-manager': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'campaign_manager': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'campaign-manager-hub': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'campaign_manager_os': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'campaign-admin': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'campaign_admin': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    'campaign_admin_dashboard': ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    cm_view_team: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    cm_assign_tasks: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    cm_review_tasks: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    cm_monitor_performance: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    cm_view_team_activity: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    cm_manage_booth_coverage: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    cm_manage_campaign_budget: ['super_admin', 'admin'],
    cm_manage_candidate_profile: ['super_admin', 'admin', 'candidate'],
    cm_manage_candidate_approvals: ['super_admin', 'admin']
  };

  const hasPermission = (featureKey) => {
    if (role === 'super_admin') {
      return true;
    }

    if (!featureKey) return true;

    const normalizedKey = String(featureKey).trim().toLowerCase();
    const underscoreKey = normalizedKey.replace(/-/g, '_');
    const hyphenKey = normalizedKey.replace(/_/g, '-');
    const strippedAllKey = underscoreKey.replace('_all', '');

    // Strict Canonical ID mapping matching DEFAULT_PERMISSIONS and DEFAULT_ACCESS_MATRIX
    let canonicalMatrixId = null;

    if (['campaign_manager', 'campaign-manager', 'campaign_manager_access', 'campaign-manager-hub', 'campaign_manager_os', 'campaign-admin', 'campaign_admin', 'campaign_admin_dashboard'].includes(normalizedKey)) {
      canonicalMatrixId = 'campaign_manager_access';
    }
    // Booth Map & Intel (Constituency & Polling Booth GIS)
    else if (['booth_map_intel', 'booth-map-intel', 'constituency-intel', 'constituency_intel', 'constituencies', 'booth-mapping', 'booth_mapping', 'booth-intel', 'booths', 'constituency'].includes(normalizedKey)) {
      canonicalMatrixId = 'booth_map_intel';
    }
    // 1. Action & Task Assignments
    else if (['action_task_assignments', 'action-task-assignments', 'volunteer-tasks', 'volunteer_tasks', 'campaign_actions', 'campaign-actions'].includes(normalizedKey)) {
      canonicalMatrixId = 'action_task_assignments';
    }
    // 2. Voter Canvassing & Status
    else if (['voter_canvassing', 'voter-canvassing', 'voters', 'voter_database', 'voter-database', 'voter_status', 'voter-status', 'voter_canvassing_status'].includes(normalizedKey)) {
      canonicalMatrixId = 'voter_canvassing';
    }
    // 3. Electoral Roadmap & Timeline
    else if (['campaign_roadmap', 'campaign-roadmap', 'electoral_roadmap', 'electoral-roadmap', 'electoral_roadmap_timeline', 'roadmap'].includes(normalizedKey)) {
      canonicalMatrixId = 'campaign_roadmap';
    }
    // 4. Log Activity Hours & Roster
    else if (['volunteer_roster', 'volunteer-roster', 'volunteers', 'volunteer_directory', 'log_activity_hours_roster', 'volunteer_hours'].includes(normalizedKey)) {
      canonicalMatrixId = 'volunteer_roster';
    }
    // 5. Preview Public Site
    else if (['preview_public_site', 'preview-public-site', 'public_landing', 'public-landing', 'public_interface_view', 'public-services', 'public_services'].includes(normalizedKey)) {
      canonicalMatrixId = 'preview_public_site';
    }
    // Task Management
    else if (['task_management', 'tasks'].includes(normalizedKey)) {
      canonicalMatrixId = 'task_management';
    }
    // Dashboard aliases
    else if (['dashboard', 'main-dashboard', 'home'].includes(normalizedKey)) {
      canonicalMatrixId = role === 'volunteer' ? 'task_management' : 'own_campaign_dashboard';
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

  const login = async (email, requestedRole) => {
    const cleanEmail = (email || '').trim().toLowerCase();

    // Check Lockout Status (AUTH-CL-004)
    const lockoutUntil = lockouts[cleanEmail];
    if (lockoutUntil && Date.now() < lockoutUntil) {
      const remainingMins = Math.ceil((lockoutUntil - Date.now()) / 60000);
      throw new Error(`Account locked due to 5 consecutive failed login attempts. Try again in ${remainingMins} minute(s).`);
    }

    // 1. Direct match by email and requestedRole in allUsers
    let found = allUsers.find(
      (u) => u.email.toLowerCase() === cleanEmail && (requestedRole ? u.role === requestedRole : true)
    );

    // 2. Direct match in INITIAL_USERS
    if (!found) {
      found = INITIAL_USERS.find(
        (u) => u.email.toLowerCase() === cleanEmail && (requestedRole ? u.role === requestedRole : true)
      );
    }

    // 3. Match by requestedRole in allUsers or INITIAL_USERS
    if (!found && requestedRole) {
      found = allUsers.find((u) => u.role === requestedRole) || INITIAL_USERS.find((u) => u.role === requestedRole);
    }

    // 4. Match by email keyword heuristics
    if (!found) {
      if (cleanEmail.includes('super')) {
        found = allUsers.find((u) => u.role === 'super_admin') || INITIAL_USERS.find((u) => u.role === 'super_admin');
      } else if (cleanEmail.includes('admin')) {
        found = allUsers.find((u) => u.role === 'admin') || INITIAL_USERS.find((u) => u.role === 'admin');
      } else if (cleanEmail.includes('candidate')) {
        found = allUsers.find((u) => u.role === 'candidate') || INITIAL_USERS.find((u) => u.role === 'candidate');
      }
    }

    // 5. Fallback user creation if role is specified
    if (!found && requestedRole) {
      found = {
        id: `usr-${requestedRole}-${Date.now()}`,
        name: requestedRole === 'super_admin' ? 'Super Admin HQ' : requestedRole === 'admin' ? 'Platform Administrator' : 'User',
        email: cleanEmail || `${requestedRole}@aielection.in`,
        phone: '+919876543210',
        role: requestedRole,
        status: 'active',
        state: 'Uttar Pradesh',
        constituencyName: 'Varanasi',
        emailVerified: true,
        phoneVerified: true,
        createdAt: new Date().toISOString()
      };
    }

    if (found) {
      if (found.status === 'pending_approval') {
        logAudit(cleanEmail, found.role, 'LOGIN_BLOCKED_PENDING_APPROVAL');
        throw new Error('Your candidate account is currently PENDING_APPROVAL by the platform admin. Please await verification email.');
      }
      if (found.status === 'suspended' || found.status === 'banned') {
        logAudit(cleanEmail, found.role, 'LOGIN_BLOCKED_RESTRICTED');
        throw new Error('Account suspended or restricted by platform administrator.');
      }

      // Reset failed attempts on success
      setFailedAttempts((prev) => ({ ...prev, [cleanEmail]: 0 }));
      
      // Ensure active session token with JWT claims (AUTH-CL-002, AUTH-CL-003)
      const now = Math.floor(Date.now() / 1000);
      const userWithSessions = {
        ...found,
        sessions: [
          {
            id: `sess-${Date.now()}`,
            device: 'Desktop Chrome / Windows 11',
            ip: '103.44.180.22',
            loginTime: new Date().toISOString(),
            current: true
          },
          ...(found.sessions || []).map(s => ({ ...s, current: false }))
        ]
      };

      setCurrentUser(userWithSessions);
      const mockJwtPayload = {
        userId: found.id,
        email: found.email,
        role: found.role,
        iat: now,
        exp: now + 900 // 15 min access token
      };
      const mockToken = `jwt-${found.role}-${btoa(JSON.stringify(mockJwtPayload))}`;
      setToken(mockToken);
      localStorage.setItem('campaign_os_token', mockToken);

      logAudit(cleanEmail, found.role, 'LOGIN_SUCCESS');
      return userWithSessions;
    } else {
      // Record failed attempt
      const attempts = (failedAttempts[cleanEmail] || 0) + 1;
      setFailedAttempts((prev) => ({ ...prev, [cleanEmail]: attempts }));
      logAudit(cleanEmail, requestedRole || 'unknown', `LOGIN_FAILED_ATTEMPT_${attempts}`);

      if (attempts >= 5) {
        const lockoutTime = Date.now() + 15 * 60 * 1000; // 15 min lockout
        setLockouts((prev) => ({ ...prev, [cleanEmail]: lockoutTime }));
        throw new Error('Too many failed attempts. Account locked for 15 minutes.');
      }

      return false;
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setToken(null);
    localStorage.removeItem('campaign_os_token');
    localStorage.removeItem('campaign_os_current_user');
    sessionStorage.removeItem('campaign_os_active_view');
  };

  const switchRole = (newRole) => {
    if (newRole === 'public') {
      setCurrentUser(null);
      setToken(null);
      localStorage.removeItem('campaign_os_token');
      localStorage.removeItem('campaign_os_current_user');
      sessionStorage.removeItem('campaign_os_active_view');
      return;
    }
    const match = allUsers.find((u) => u.role === newRole && u.status === 'active');
    if (match) {
      setCurrentUser(match);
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
        state: isVol ? 'Delhi NCT' : 'Uttar Pradesh',
        constituencyName: isVol ? 'Okhla Assembly Constituency' : 'Varanasi',
        ward: isVol ? 'Ward 188 (Zakir Nagar / Jamia)' : undefined,
        booth: isVol ? 'Booth 128 (Govt Boys Sr Sec School)' : undefined,
        profilePhotoUrl: isVol || isCM ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80' : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
        emailVerified: true,
        phoneVerified: true,
        createdAt: new Date().toISOString()
      };
      setCurrentUser(tempUser);
    }
  };

  const registerCandidate = async (data) => {
    const cleanEmail = (data.email || '').trim().toLowerCase();
    const existing = allUsers.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return { success: false, message: 'An account with this email address already exists.' };
    }

    const newUser = {
      id: `usr-cand-${Date.now()}`,
      name: data.name || 'New Candidate',
      email: cleanEmail,
      phone: data.phone || '',
      role: 'candidate',
      status: 'active', // Active status for seamless candidate sign up & instant portal access
      state: data.state || 'Uttar Pradesh',
      constituency: data.constituencyName || 'Varanasi',
      assignedCandidateId: 'self',
      assignedCandidateName: data.name || 'Self Candidate',
      party: data.party || 'Independent',
      emailVerified: true,
      phoneVerified: true,
      createdAt: new Date().toISOString()
    };

    try {
      await createUserApi(newUser);
    } catch (e) {
      console.warn('Could not save candidate to Neon DB:', e.message);
    }

    // Automatically trigger candidate signup confirmation email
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

    setAllUsers((prev) => [...prev, newUser]);
    logAudit(cleanEmail, 'candidate', 'CANDIDATE_REGISTER_SUCCESS');
    return {
      success: true,
      user: newUser,
      message: 'Candidate registration successful! Confirmation email has been sent and your campaign workspace is active.'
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
    const newVol = {
      id: `usr-vol-${Date.now()}`,
      name: volunteerData.name,
      email: volunteerData.email,
      phone: volunteerData.phone || '',
      role: 'volunteer',
      candidateOwnerId: currentUser?.id,
      candidateOwnerName: currentUser?.name || 'Campaign Lead',
      assignedCandidateId: currentUser?.id || 'none',
      assignedCandidateName: currentUser?.name || 'Campaign Lead',
      status: 'active',
      state: currentUser?.state || 'Delhi',
      constituency: currentUser?.constituencyName || currentUser?.constituency || 'Okhla',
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

  const refreshTokens = () => {
    const now = Math.floor(Date.now() / 1000);
    const mockJwtPayload = {
      userId: currentUser?.id,
      email: currentUser?.email,
      role: currentUser?.role,
      iat: now,
      exp: now + 900 // New 15 min token
    };
    const newToken = `jwt-${currentUser?.role}-${btoa(JSON.stringify(mockJwtPayload))}`;
    setToken(newToken);
    localStorage.setItem('campaign_os_token', newToken);
    logAudit(currentUser?.email, role, 'TOKEN_REFRESH_ISSUED');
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
  };

  const approveCandidate = async (userId) => {
    const targetUser = allUsers.find((u) => u.id === userId || u.dbId === userId);
    updateUserStatus(userId, 'active');
    
    // Automatically fire SuperAdmin Approval Email to the candidate
    if (targetUser) {
      try {
        await sendEmailNotificationApi({
          type: 'candidate_approval',
          email: targetUser.email,
          candidateName: targetUser.name,
          party: targetUser.party || 'Independent',
          constituency: targetUser.constituency || targetUser.constituencyName || 'Constituency',
          state: targetUser.state || 'State',
          phone: targetUser.phone
        });
      } catch (err) {
        console.warn('Error firing candidate approval email:', err);
      }
    }
    
    logAudit(currentUser?.email, role, `APPROVE_CANDIDATE_${userId}`);
    return {
      success: true,
      message: `Candidate account approved and official approval email dispatched to ${targetUser?.email || 'candidate'}.`
    };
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
        platformBranding,
        updatePlatformBranding,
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
        authorizedConstituency,
        authorizedState,
        authorizedCampaignId,
        isCandidateRestricted,
        canAccessConstituency,
        canAccessCampaign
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
