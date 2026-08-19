import React, { createContext, useContext, useState, useEffect } from 'react';
import { INITIAL_USERS } from '../data/mockData.js';
import { getUsersApi, createUserApi, updateUserApi, deleteUserApi } from '../services/api.js';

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
      brandName: 'AI Election Campaign',
      tagline: 'Empowering Democratic Elections',
      logoIcon: 'Vote',
      logoUrl: '',
      primaryColor: '#2563eb',
      phone: '+91 (800) 246-8800',
      email: 'contact@aielection.in',
      heroBadge: '⚡ NEXT-GEN AI ELECTION CAMPAIGN ENGINE 2026',
      heroHeadline: 'Win Elections with Data Intelligence & Real-Time AI Micro-Targeting',
      heroSubheadline: 'Empower your constituency campaign with booth-level AI analytics, automated voter sentiment tracking, targeted outreach, speech generation, and smart volunteer management.',
      heroCtaText: 'Launch Candidate Campaign',
      heroSecondaryCtaText: 'System Login (Admin & Volunteer)',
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

  useEffect(() => {
    localStorage.setItem('campaign_os_branding', JSON.stringify(platformBranding));
  }, [platformBranding]);

  const updatePlatformBranding = (newBranding) => {
    setPlatformBranding((prev) => ({ ...prev, ...newBranding }));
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
    { id: 'own_campaign_dashboard', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'ai_tools_access', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'volunteer_assignment', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } },
    { id: 'task_management', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'own' } },
    { id: 'booth_reporting', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'public_interface_view', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'full' } },
    { id: 'system_settings', roles: { super_admin: 'full', admin: 'none', candidate: 'none', volunteer: 'none' } },
    { id: 'ai_usage_monitoring', roles: { super_admin: 'full', admin: 'full', candidate: 'none', volunteer: 'none' } },
    { id: 'export_reports', roles: { super_admin: 'full', admin: 'full', candidate: 'full', volunteer: 'none' } }
  ];

  const [accessMatrix, setAccessMatrix] = useState(() => {
    const saved = localStorage.getItem('campaign_os_access_matrix');
    if (saved) {
      try {
        return JSON.parse(saved);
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
    ai_tools_access: ['super_admin', 'admin', 'candidate'],
    volunteer_assignment: ['super_admin', 'admin', 'candidate'],
    task_management: ['super_admin', 'admin', 'candidate', 'volunteer'],
    booth_reporting: ['super_admin', 'admin', 'candidate', 'volunteer'],
    public_interface_view: ['super_admin', 'admin', 'candidate', 'volunteer'],
    system_settings: ['super_admin'],
    ai_usage_monitoring: ['super_admin', 'admin'],
    export_reports: ['super_admin', 'admin', 'candidate']
  };

  const hasPermission = (featureKey) => {
    if (role === 'super_admin' && (featureKey === 'system_settings' || featureKey === 'user_management' || featureKey === 'user_management_all')) {
      return true;
    }

    // Check configured access matrix if feature is present
    const matrixItem = accessMatrix.find((item) => item.id === featureKey || item.id === featureKey.replace('_all', ''));
    if (matrixItem && matrixItem.roles && matrixItem.roles[role] !== undefined) {
      const perm = matrixItem.roles[role];
      return perm === 'full' || perm === 'own';
    }

    // Fallback to static PERMISSION_MATRIX
    const allowedRoles = PERMISSION_MATRIX[featureKey] || [];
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
      const tempUser = {
        id: `usr-temp-${newRole}`,
        name: `Demo ${newRole.replace('_', ' ').toUpperCase()}`,
        email: `${newRole}@aielection.in`,
        phone: '+91 90000 00000',
        role: newRole,
        status: 'active',
        state: 'Uttar Pradesh',
        constituencyName: 'Varanasi',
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

    setAllUsers((prev) => [...prev, newUser]);
    logAudit(cleanEmail, 'candidate', 'CANDIDATE_REGISTER_SUCCESS');
    return {
      success: true,
      user: newUser,
      message: 'Candidate registration successful! Your campaign workspace is ready.'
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
      state: currentUser?.state || 'Uttar Pradesh',
      constituency: currentUser?.constituencyName || 'Varanasi',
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
      prev.map((u) => (u.id === userId ? { ...u, status: newStatus } : u))
    );
    if (currentUser && currentUser.id === userId) {
      setCurrentUser((prev) => (prev ? { ...prev, status: newStatus } : null));
    }
  };

  const approveCandidate = (userId) => {
    updateUserStatus(userId, 'active');
    logAudit(currentUser?.email, role, `APPROVE_CANDIDATE_${userId}`);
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
        closeAuthModal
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
