import { INITIAL_USERS } from '../data/mockData.js';

/**
 * Electoral & Campaign OS Contact & Identity Validation Utilities
 * 
 * Strict Validation Rules:
 * 1. Email: Standard RFC-compliant format, non-empty, proper domain structure.
 * 2. Mobile No: Indian mobile standard - 10 digits starting with 6, 7, 8, or 9,
 *    supporting standard formats with or without '+91' prefix (e.g., +91 98765 43210, +919876543210, 09876543210, 9876543210).
 * 3. Unique Email Check: Globally verifies against all registered user accounts (SuperAdmin, Admin, Candidate, Volunteer, Campaign Manager),
 *    candidate CRM leads, and team rosters to prevent role collisions or duplicate identities.
 * 4. Unique Mobile No Check: Normalizes and verifies against all existing accounts, CRM leads, and team members.
 */

// Email regex matching standard RFC format
export const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

// Indian Mobile 10-digit standard starting with 6, 7, 8, 9
export const INDIAN_MOBILE_10_REGEX = /^[6-9]\d{9}$/;

// Full Indian mobile pattern with optional +91 or 0 prefix
export const INDIAN_MOBILE_FULL_REGEX = /^(?:(?:\+|0{0,2})91[\s-]?)?[6-9]\d{9}$/;

/**
 * Normalizes an Indian phone number to clean 10-digit format (starting with 6-9)
 * @param {string|number} phone - Raw input phone number
 * @returns {string} 10-digit mobile string or empty string if invalid
 */
export function normalizeIndianMobile(phone) {
  if (!phone) return '';
  const str = String(phone).trim();
  // Remove all non-numeric characters except leading +
  const digitsOnly = str.replace(/[^\d]/g, '');

  if (digitsOnly.length === 10 && /^[6-9]/.test(digitsOnly)) {
    return digitsOnly;
  }
  // If starts with 91 and has 12 digits (e.g. 919876543210)
  if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
    const tenDigit = digitsOnly.substring(2);
    if (/^[6-9]/.test(tenDigit)) return tenDigit;
  }
  // If starts with 0 and has 11 digits (e.g. 09876543210)
  if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
    const tenDigit = digitsOnly.substring(1);
    if (/^[6-9]/.test(tenDigit)) return tenDigit;
  }

  return digitsOnly;
}

/**
 * Formats a 10-digit mobile number to standardized Indian display format: "+91 XXXXX XXXXX"
 * @param {string|number} phone - Phone number
 * @returns {string} Formatted phone string
 */
export function formatIndianMobile(phone) {
  const clean10 = normalizeIndianMobile(phone);
  if (clean10 && clean10.length === 10 && /^[6-9]/.test(clean10)) {
    return `+91 ${clean10.substring(0, 5)} ${clean10.substring(5)}`;
  }
  return phone ? String(phone).trim() : '';
}

/**
 * Validates Email Format
 * @param {string} email - Email address
 * @param {boolean} required - Whether the email is mandatory
 * @returns {{ isValid: boolean, error?: string, normalized: string }}
 */
export function validateEmail(email, required = true) {
  const normalized = (email || '').trim().toLowerCase();

  if (!normalized) {
    if (required) {
      return { isValid: false, error: 'Email address is required.', normalized: '' };
    }
    return { isValid: true, normalized: '' };
  }

  if (normalized.length > 254) {
    return { isValid: false, error: 'Email address exceeds maximum length of 254 characters.', normalized };
  }

  if (!EMAIL_REGEX.test(normalized)) {
    return { isValid: false, error: 'Please enter a valid email address (e.g. name@domain.com).', normalized };
  }

  // Check for invalid consecutive dots or trailing/leading dot in local part
  const parts = normalized.split('@');
  if (parts.length !== 2 || parts[0].startsWith('.') || parts[0].endsWith('.') || parts[0].includes('..')) {
    return { isValid: false, error: 'Email address contains invalid dot placement.', normalized };
  }

  return { isValid: true, normalized };
}

/**
 * Validates Indian Mobile Number (+91 and 10 digits starting with 6, 7, 8, 9)
 * @param {string|number} phone - Mobile number input
 * @param {boolean} required - Whether phone is mandatory
 * @returns {{ isValid: boolean, error?: string, clean10: string, formatted: string }}
 */
export function validateIndianMobile(phone, required = true) {
  const raw = (phone || '').toString().trim();

  if (!raw) {
    if (required) {
      return { isValid: false, error: 'Mobile number is required.', clean10: '', formatted: '' };
    }
    return { isValid: true, clean10: '', formatted: '' };
  }

  const clean10 = normalizeIndianMobile(raw);

  if (!clean10 || clean10.length !== 10) {
    return {
      isValid: false,
      error: 'Mobile number must be a valid 10-digit Indian number (e.g. 9876543210 or +91 98765 43210).',
      clean10,
      formatted: raw
    };
  }

  if (!/^[6-9]/.test(clean10)) {
    return {
      isValid: false,
      error: 'Indian mobile numbers must start with digit 6, 7, 8, or 9.',
      clean10,
      formatted: raw
    };
  }

  return {
    isValid: true,
    clean10,
    formatted: `+91 ${clean10.substring(0, 5)} ${clean10.substring(5)}`
  };
}

/**
 * Helper to get all registered users, candidate CRM leads, team members, and initial mock accounts combined.
 * Ensures that validation always checks across all roles (Admin, SuperAdmin, Candidate, Volunteer, Manager).
 * @param {Array} passedUsers - Optional users array from state or API
 * @returns {Array} Combined array of user & lead objects
 */
export function getRegisteredUsersAndLeads(passedUsers = []) {
  const pool = Array.isArray(passedUsers) && passedUsers.length > 0 ? [...passedUsers] : [];
  
  // 1. Always include INITIAL_USERS from mockData to ensure seed accounts are protected
  if (Array.isArray(INITIAL_USERS)) {
    INITIAL_USERS.forEach(u => {
      if (!pool.some(p => (p.id && u.id && p.id === u.id) || (p.email && u.email && p.email.toLowerCase() === u.email.toLowerCase()))) {
        pool.push(u);
      }
    });
  }

  // 2. Load stored registered users
  try {
    const savedUsers = JSON.parse(localStorage.getItem('campaign_os_users') || '[]');
    if (Array.isArray(savedUsers)) {
      savedUsers.forEach(u => {
        if (!pool.some(p => (p.id && u.id && p.id === u.id) || (p.email && u.email && p.email.toLowerCase() === u.email.toLowerCase()))) {
          pool.push(u);
        }
      });
    }
  } catch (e) {}

  // 3. Load stored candidate CRM leads
  try {
    const savedLeads = JSON.parse(localStorage.getItem('campaign_os_crm_leads') || '[]');
    if (Array.isArray(savedLeads)) {
      savedLeads.forEach(l => {
        if (!pool.some(p => (p.id && l.id && p.id === l.id) || (p.email && l.email && p.email.toLowerCase() === l.email.toLowerCase()))) {
          pool.push({
            ...l,
            role: l.role || 'candidate'
          });
        }
      });
    }
  } catch (e) {}

  // 4. Load campaign team members & staff rosters
  try {
    const savedTeam = JSON.parse(localStorage.getItem('campaign_team_members') || '[]');
    if (Array.isArray(savedTeam)) {
      savedTeam.forEach(t => {
        if (!pool.some(p => (p.id && t.id && p.id === t.id) || (p.email && t.email && p.email.toLowerCase() === t.email.toLowerCase()))) {
          pool.push(t);
        }
      });
    }
  } catch (e) {}

  return pool;
}

export function isAccountExcluded(account, excludeTarget) {
  if (!account || !excludeTarget) return false;

  const excludeSet = new Set();
  const addVal = (v) => {
    if (v !== null && v !== undefined && String(v).trim() !== '') {
      excludeSet.add(String(v).trim().toLowerCase());
    }
  };

  if (Array.isArray(excludeTarget)) {
    excludeTarget.forEach(item => {
      if (typeof item === 'object' && item !== null) {
        Object.values(item).forEach(addVal);
      } else {
        addVal(item);
      }
    });
  } else if (typeof excludeTarget === 'object' && excludeTarget !== null) {
    Object.values(excludeTarget).forEach(addVal);
  } else {
    addVal(excludeTarget);
  }

  if (excludeSet.size === 0) return false;

  const accountIds = [
    account.id,
    account.dbId,
    account.user_id,
    account.userId,
    account.member_id,
    account.memberId,
    account.user_code,
    account.userCode,
    account.leadId
  ];

  for (const aid of accountIds) {
    if (aid !== null && aid !== undefined && String(aid).trim() !== '') {
      if (excludeSet.has(String(aid).trim().toLowerCase())) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Checks if an email is already registered in the system (Uniqueness Check across ALL roles)
 * @param {string} email - Email to check
 * @param {Array} userPool - Array of existing user objects
 * @param {string|number|Array|object} excludeUserId - Optional user ID or identity object/array to exclude (for editing current user)
 * @param {string|number|Array|object} ignoreUserId - Alias for excludeUserId
 * @returns {{ isUnique: boolean, error?: string, matchingUser?: object }}
 */
export function checkEmailUniqueness(email, userPool = [], excludeUserId = null, ignoreUserId = null) {
  const emailVal = validateEmail(email, false);
  if (!emailVal.isValid || !emailVal.normalized) {
    return { isUnique: true }; // Format validator will handle format error
  }

  const cleanEmail = emailVal.normalized;
  const effectiveExcludeId = excludeUserId || ignoreUserId || null;

  // Always aggregate all known sources with userPool to ensure complete coverage across all roles
  const allAccounts = getRegisteredUsersAndLeads(userPool);

  const duplicate = allAccounts.find(u => {
    if (isAccountExcluded(u, effectiveExcludeId)) {
      return false;
    }
    const otherEmail = (u.email || '').trim().toLowerCase();
    return otherEmail === cleanEmail;
  });

  if (duplicate) {
    const rawRole = duplicate.role || (duplicate.candidateType ? 'candidate' : 'user');
    const roleLabel = rawRole.replace('_', ' ').toUpperCase();
    const nameLabel = duplicate.name ? ` belonging to ${duplicate.name}` : '';
    return {
      isUnique: false,
      error: `This email (${cleanEmail}) is already registered with an existing ${roleLabel} account${nameLabel}. Phone numbers and email IDs must be globally unique across all roles.`,
      matchingUser: duplicate
    };
  }

  return { isUnique: true };
}

/**
 * Checks if a mobile number is already registered in the system (Uniqueness Check across ALL roles)
 * @param {string|number} phone - Mobile number to check
 * @param {Array} userPool - Array of existing user objects
 * @param {string|number|Array|object} excludeUserId - Optional user ID or identity object/array to exclude (for editing current user)
 * @param {string|number|Array|object} ignoreUserId - Alias for excludeUserId
 * @returns {{ isUnique: boolean, error?: string, matchingUser?: object }}
 */
export function checkMobileUniqueness(phone, userPool = [], excludeUserId = null, ignoreUserId = null) {
  const phoneVal = validateIndianMobile(phone, false);
  if (!phoneVal.isValid || !phoneVal.clean10) {
    return { isUnique: true }; // Format validator will handle format error
  }

  const cleanPhone = phoneVal.clean10;
  const effectiveExcludeId = excludeUserId || ignoreUserId || null;

  // Always aggregate all known sources with userPool to ensure complete coverage across all roles
  const allAccounts = getRegisteredUsersAndLeads(userPool);

  const duplicate = allAccounts.find(u => {
    if (isAccountExcluded(u, effectiveExcludeId)) {
      return false;
    }
    const otherPhone = normalizeIndianMobile(u.phone || u.mobile || u.whatsapp || u.contact);
    const otherWhatsapp = normalizeIndianMobile(u.whatsapp);
    return (otherPhone && otherPhone === cleanPhone) || (otherWhatsapp && otherWhatsapp === cleanPhone);
  });

  if (duplicate) {
    const rawRole = duplicate.role || (duplicate.candidateType ? 'candidate' : 'account');
    const roleLabel = rawRole.replace('_', ' ').toUpperCase();
    const nameLabel = duplicate.name ? ` (${duplicate.name})` : '';
    return {
      isUnique: false,
      error: `This mobile number (+91 ${cleanPhone}) is already registered with an existing ${roleLabel} account${nameLabel}. Phone numbers and email IDs must be globally unique across all roles.`,
      matchingUser: duplicate
    };
  }

  return { isUnique: true };
}

/**
 * Comprehensive Contact & Uniqueness Validator
 * @param {object} params
 * @param {string} params.email
 * @param {string|number} params.phone
 * @param {Array} params.userPool
 * @param {string|number} params.excludeUserId
 * @param {string|number} params.ignoreUserId
 * @param {boolean} params.isEmailRequired
 * @param {boolean} params.isPhoneRequired
 * @returns {{ isValid: boolean, errors: { email?: string, phone?: string }, cleanEmail: string, cleanPhone: string, formattedPhone: string }}
 */
export function validateContactAndUniqueness({
  email,
  phone,
  userPool = [],
  excludeUserId = null,
  ignoreUserId = null,
  isEmailRequired = true,
  isPhoneRequired = true
}) {
  const errors = {};
  const effectiveExcludeId = excludeUserId || ignoreUserId || null;

  // 1. Email Format
  const emailRes = validateEmail(email, isEmailRequired);
  if (!emailRes.isValid) {
    errors.email = emailRes.error;
  } else if (emailRes.normalized) {
    // 2. Email Uniqueness across all roles
    const emailUnique = checkEmailUniqueness(emailRes.normalized, userPool, effectiveExcludeId);
    if (!emailUnique.isUnique) {
      errors.email = emailUnique.error;
    }
  }

  // 3. Mobile Format
  const phoneRes = validateIndianMobile(phone, isPhoneRequired);
  if (!phoneRes.isValid) {
    errors.phone = phoneRes.error;
  } else if (phoneRes.clean10) {
    // 4. Mobile Uniqueness across all roles
    const phoneUnique = checkMobileUniqueness(phoneRes.clean10, userPool, effectiveExcludeId);
    if (!phoneUnique.isUnique) {
      errors.phone = phoneUnique.error;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    cleanEmail: emailRes.normalized || '',
    cleanPhone: phoneRes.clean10 || '',
    formattedPhone: phoneRes.formatted || ''
  };
}
