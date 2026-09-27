import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext.jsx';

// Default role-specific theme archetypes and styling tokens
export const DEFAULT_ROLE_THEMES = {
  super_admin: {
    role: 'super_admin',
    name: 'Royal Violet',
    primary: '#7c3aed',
    primaryHover: '#6d28d9',
    primaryLight: '#ede9fe',
    accent: '#8b5cf6',
    scrollbarClass: 'role-scrollbar-super_admin',
    scrollbarThumb: '#7c3aed',
    scrollbarTrack: 'rgba(245, 243, 255, 0.8)',
    accentColor: 'text-purple-700',
    pulseBg: 'bg-purple-600',
    cardBg: 'bg-purple-50/70 border-purple-200/80',
    activeBtn: 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xs shadow-purple-500/25',
    badgeBg: 'bg-purple-100 text-purple-800 border-purple-200',
    tagText: 'SUPER ADMIN HQ',
    progressColor: 'bg-gradient-to-r from-purple-600 to-indigo-600',
    scrollGlow: 'from-purple-500/10'
  },
  admin: {
    role: 'admin',
    name: 'Command Blue',
    primary: '#2563eb',
    primaryHover: '#1d4ed8',
    primaryLight: '#eff6ff',
    accent: '#3b82f6',
    scrollbarClass: 'role-scrollbar-admin',
    scrollbarThumb: '#2563eb',
    scrollbarTrack: 'rgba(239, 246, 255, 0.8)',
    accentColor: 'text-blue-700',
    pulseBg: 'bg-blue-600',
    cardBg: 'bg-blue-50/70 border-blue-200/80',
    activeBtn: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs shadow-blue-500/25',
    badgeBg: 'bg-blue-100 text-blue-800 border-blue-200',
    tagText: 'PLATFORM ADMIN',
    progressColor: 'bg-gradient-to-r from-blue-600 to-indigo-600',
    scrollGlow: 'from-blue-500/10'
  },
  campaign_manager: {
    role: 'campaign_manager',
    name: 'Command Blue',
    primary: '#2563eb',
    primaryHover: '#1d4ed8',
    primaryLight: '#eff6ff',
    accent: '#3b82f6',
    scrollbarClass: 'role-scrollbar-admin',
    scrollbarThumb: '#2563eb',
    scrollbarTrack: 'rgba(239, 246, 255, 0.8)',
    accentColor: 'text-blue-700',
    pulseBg: 'bg-blue-600',
    cardBg: 'bg-blue-50/70 border-blue-200/80',
    activeBtn: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs shadow-blue-500/25',
    badgeBg: 'bg-blue-100 text-blue-800 border-blue-200',
    tagText: 'CAMPAIGN MANAGER',
    progressColor: 'bg-gradient-to-r from-blue-600 to-indigo-600',
    scrollGlow: 'from-blue-500/10'
  },
  candidate: {
    role: 'candidate',
    name: 'Victory Emerald',
    primary: '#059669',
    primaryHover: '#047857',
    primaryLight: '#ecfdf5',
    accent: '#10b981',
    scrollbarClass: 'role-scrollbar-candidate',
    scrollbarThumb: '#059669',
    scrollbarTrack: 'rgba(236, 253, 245, 0.8)',
    accentColor: 'text-emerald-700',
    pulseBg: 'bg-emerald-600',
    cardBg: 'bg-emerald-50/70 border-emerald-200/80',
    activeBtn: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs shadow-emerald-500/25',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    tagText: 'CANDIDATE NOMINEE',
    progressColor: 'bg-gradient-to-r from-emerald-600 to-teal-600',
    scrollGlow: 'from-emerald-500/10'
  },
  volunteer: {
    role: 'volunteer',
    name: 'Saffron Field',
    primary: '#d97706',
    primaryHover: '#b45309',
    primaryLight: '#fef3c7',
    accent: '#f59e0b',
    scrollbarClass: 'role-scrollbar-volunteer',
    scrollbarThumb: '#d97706',
    scrollbarTrack: 'rgba(254, 243, 199, 0.8)',
    accentColor: 'text-amber-700',
    pulseBg: 'bg-amber-600',
    cardBg: 'bg-amber-50/70 border-amber-200/80',
    activeBtn: 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-xs shadow-amber-500/25',
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
    tagText: 'FIELD VOLUNTEER',
    progressColor: 'bg-amber-600',
    scrollGlow: 'from-amber-500/10'
  },
  public: {
    role: 'public',
    name: 'Civic Slate',
    primary: '#2563eb',
    primaryHover: '#1d4ed8',
    primaryLight: '#f1f5f9',
    accent: '#64748b',
    scrollbarClass: 'role-scrollbar-public custom-scrollbar',
    scrollbarThumb: '#94a3b8',
    scrollbarTrack: 'rgba(241, 245, 249, 0.6)',
    accentColor: 'text-slate-700',
    pulseBg: 'bg-slate-600',
    cardBg: 'bg-slate-50 border-slate-200',
    activeBtn: 'bg-slate-800 text-white shadow-xs',
    badgeBg: 'bg-slate-100 text-slate-700 border-slate-200',
    tagText: 'PUBLIC VISITOR',
    progressColor: 'bg-slate-700',
    scrollGlow: 'from-slate-500/10'
  }
};

const ThemeContext = createContext(undefined);

/**
 * Converts a hex color string to rgb components (r, g, b)
 */
function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return '37, 99, 235';
  const cleanHex = hex.replace('#', '');
  if (cleanHex.length === 3) {
    const r = parseInt(cleanHex[0] + cleanHex[0], 16);
    const g = parseInt(cleanHex[1] + cleanHex[1], 16);
    const b = parseInt(cleanHex[2] + cleanHex[2], 16);
    return `${r}, ${g}, ${b}`;
  }
  if (cleanHex.length === 6) {
    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);
    return `${r}, ${g}, ${b}`;
  }
  return '37, 99, 235';
}

export const ThemeProvider = ({ children }) => {
  const auth = useAuth() || {};
  const currentRole = auth.role || 'public';
  const platformBranding = auth.platformBranding || {};

  // Custom overrides stored in localStorage for role palettes & scrollbar modes
  const [themeOverrides, setThemeOverrides] = useState(() => {
    try {
      const saved = localStorage.getItem('campaign_os_theme_overrides');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Global scrollbar mode preference ('role-default', 'minimal', 'hidden', 'high-contrast')
  const [scrollbarMode, setScrollbarMode] = useState(() => {
    try {
      return localStorage.getItem('campaign_os_scrollbar_mode') || 'role-default';
    } catch {
      return 'role-default';
    }
  });

  // Persist overrides
  useEffect(() => {
    try {
      localStorage.setItem('campaign_os_theme_overrides', JSON.stringify(themeOverrides));
    } catch (e) {
      console.warn('Failed to persist theme overrides:', e);
    }
  }, [themeOverrides]);

  // Persist scrollbar mode
  useEffect(() => {
    try {
      localStorage.setItem('campaign_os_scrollbar_mode', scrollbarMode);
    } catch (e) {
      console.warn('Failed to persist scrollbar mode:', e);
    }
  }, [scrollbarMode]);

  // Compute merged themes dictionary
  const roleThemes = useMemo(() => {
    const merged = {};
    Object.keys(DEFAULT_ROLE_THEMES).forEach((roleKey) => {
      merged[roleKey] = {
        ...DEFAULT_ROLE_THEMES[roleKey],
        ...(themeOverrides[roleKey] || {})
      };
    });
    return merged;
  }, [themeOverrides]);

  // Active theme based on current authenticated role
  const activeTheme = useMemo(() => {
    const base = roleThemes[currentRole] || roleThemes.public || DEFAULT_ROLE_THEMES.public;
    // If branding configured a custom primaryColor on platform level, public/admin can respect it
    if (platformBranding?.primaryColor && (currentRole === 'public' || currentRole === 'admin') && !themeOverrides[currentRole]?.primary) {
      return {
        ...base,
        primary: platformBranding.primaryColor,
        scrollbarThumb: platformBranding.primaryColor
      };
    }
    return base;
  }, [roleThemes, currentRole, platformBranding?.primaryColor, themeOverrides]);

  // Determine active scrollbar class based on role and scrollbar mode
  const currentScrollbarClass = useMemo(() => {
    if (scrollbarMode === 'hidden') return 'scrollbar-none';
    if (scrollbarMode === 'minimal') return 'custom-scrollbar';
    return activeTheme.scrollbarClass || 'role-scrollbar-public custom-scrollbar';
  }, [scrollbarMode, activeTheme.scrollbarClass]);

  // Dynamically inject theme CSS variables and role attributes on document root
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;

    const primaryHex = activeTheme.primary;
    const primaryRgb = hexToRgb(primaryHex);
    const accentHex = activeTheme.accent;
    const accentRgb = hexToRgb(accentHex);
    const thumbColor = activeTheme.scrollbarThumb || primaryHex;
    const trackColor = activeTheme.scrollbarTrack || 'rgba(241, 245, 249, 0.6)';

    // Set CSS custom properties
    root.style.setProperty('--theme-role', currentRole);
    root.style.setProperty('--theme-primary', primaryHex);
    root.style.setProperty('--theme-primary-hover', activeTheme.primaryHover);
    root.style.setProperty('--theme-primary-light', activeTheme.primaryLight);
    root.style.setProperty('--theme-primary-rgb', primaryRgb);
    root.style.setProperty('--theme-accent', accentHex);
    root.style.setProperty('--theme-accent-rgb', accentRgb);
    root.style.setProperty('--theme-scrollbar-thumb', thumbColor);
    root.style.setProperty('--theme-scrollbar-track', trackColor);

    // Set dataset attributes for global CSS styling hooks
    root.setAttribute('data-theme-role', currentRole);
    body.setAttribute('data-theme-role', currentRole);
    root.setAttribute('data-scrollbar-mode', scrollbarMode);
  }, [activeTheme, currentRole, scrollbarMode]);

  /**
   * Update theme properties for a specific role
   * @param {string} targetRole - 'super_admin' | 'admin' | 'candidate' | 'volunteer' | 'public'
   * @param {object} newConfig - { primary, accent, name, ... }
   */
  const updateRoleTheme = (targetRole, newConfig) => {
    setThemeOverrides((prev) => ({
      ...prev,
      [targetRole]: {
        ...(prev[targetRole] || {}),
        ...newConfig
      }
    }));
  };

  /**
   * Update primary color for the currently active role
   * @param {string} colorHex - e.g. '#2563eb'
   */
  const updateCurrentPrimaryColor = (colorHex) => {
    if (!colorHex) return;
    updateRoleTheme(currentRole, {
      primary: colorHex,
      scrollbarThumb: colorHex
    });
  };

  /**
   * Reset theme overrides back to default archetype specifications
   */
  const resetThemeDefaults = () => {
    setThemeOverrides({});
    setScrollbarMode('role-default');
    try {
      localStorage.removeItem('campaign_os_theme_overrides');
      localStorage.removeItem('campaign_os_scrollbar_mode');
    } catch {}
  };

  const value = {
    // Current computed theme
    activeTheme,
    currentTheme: activeTheme, // Alias for component ergonomics
    currentRole,
    primaryColor: activeTheme.primary,
    accentColor: activeTheme.accent,
    scrollbarClass: currentScrollbarClass,
    scrollbarMode,
    
    // Theme registry
    roleThemes,
    defaultRoleThemes: DEFAULT_ROLE_THEMES,
    
    // Mutation methods
    updateRoleTheme,
    updateCurrentPrimaryColor,
    setScrollbarMode,
    resetThemeDefaults
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    // Graceful fallback if consumed outside ThemeProvider
    return {
      activeTheme: DEFAULT_ROLE_THEMES.public,
      currentTheme: DEFAULT_ROLE_THEMES.public,
      currentRole: 'public',
      primaryColor: '#2563eb',
      accentColor: '#64748b',
      scrollbarClass: 'role-scrollbar-public custom-scrollbar',
      scrollbarMode: 'role-default',
      roleThemes: DEFAULT_ROLE_THEMES,
      defaultRoleThemes: DEFAULT_ROLE_THEMES,
      updateRoleTheme: () => {},
      updateCurrentPrimaryColor: () => {},
      setScrollbarMode: () => {},
      resetThemeDefaults: () => {}
    };
  }
  return context;
};

export default ThemeContext;
