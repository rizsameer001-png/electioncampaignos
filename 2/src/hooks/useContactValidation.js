import { useState, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  validateEmail,
  validateIndianMobile,
  formatIndianMobile,
  normalizeIndianMobile,
  checkEmailUniqueness,
  checkMobileUniqueness,
  validateContactAndUniqueness,
  getRegisteredUsersAndLeads
} from '../utils/validationUtils.js';

/**
 * Custom React Hook: useContactValidation
 * 
 * Provides reactive, real-time validation for:
 * 1. Email Format (Standard RFC compliant)
 * 2. Mobile Number Format (Indian standard: +91 prefix and 10-digit length starting with 6-9)
 * 3. Unique Email Check against registered user and lead database
 * 4. Unique Mobile Number Check against registered user and lead database
 * 
 * Supports:
 * - Candidate profile update & onboarding / signup
 * - Campaign Manager assignment, creation & profile editing
 * - Volunteer onboarding, registration & profile editing
 * 
 * @param {object} options
 * @param {string} [options.initialEmail='']
 * @param {string} [options.initialPhone='']
 * @param {string|number} [options.excludeUserId=null] - User ID to exclude during updates (prevents self-collision)
 * @param {boolean} [options.isEmailRequired=true]
 * @param {boolean} [options.isPhoneRequired=true]
 * @param {Array} [options.customUserPool=null] - Optional override of user pool
 * @returns {object} Validation state & helper methods
 */
export function useContactValidation({
  initialEmail = '',
  initialPhone = '',
  excludeUserId = null,
  isEmailRequired = true,
  isPhoneRequired = true,
  customUserPool = null
} = {}) {
  const { allUsers = [] } = useAuth() || {};

  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(initialPhone);
  const [errors, setErrors] = useState({ email: null, phone: null });
  const [touched, setTouched] = useState({ email: false, phone: false });

  // Combined pool of users for uniqueness checks
  const userPool = useMemo(() => {
    if (Array.isArray(customUserPool) && customUserPool.length > 0) {
      return customUserPool;
    }
    if (Array.isArray(allUsers) && allUsers.length > 0) {
      return allUsers;
    }
    return getRegisteredUsersAndLeads();
  }, [customUserPool, allUsers]);

  /**
   * Validate Email directly
   */
  const validateEmailValue = useCallback((val) => {
    const rawVal = val !== undefined ? val : email;
    const formatRes = validateEmail(rawVal, isEmailRequired);

    if (!formatRes.isValid) {
      return { isValid: false, error: formatRes.error, normalized: '' };
    }

    if (formatRes.normalized) {
      const uniqueRes = checkEmailUniqueness(formatRes.normalized, userPool, excludeUserId);
      if (!uniqueRes.isUnique) {
        return { isValid: false, error: uniqueRes.error, normalized: formatRes.normalized };
      }
    }

    return { isValid: true, error: null, normalized: formatRes.normalized };
  }, [email, isEmailRequired, userPool, excludeUserId]);

  /**
   * Validate Mobile Phone directly (+91 & 10-digit check)
   */
  const validatePhoneValue = useCallback((val) => {
    const rawVal = val !== undefined ? val : phone;
    const formatRes = validateIndianMobile(rawVal, isPhoneRequired);

    if (!formatRes.isValid) {
      return {
        isValid: false,
        error: formatRes.error,
        clean10: formatRes.clean10,
        formatted: formatRes.formatted
      };
    }

    if (formatRes.clean10) {
      const uniqueRes = checkMobileUniqueness(formatRes.clean10, userPool, excludeUserId);
      if (!uniqueRes.isUnique) {
        return {
          isValid: false,
          error: uniqueRes.error,
          clean10: formatRes.clean10,
          formatted: formatRes.formatted
        };
      }
    }

    return {
      isValid: true,
      error: null,
      clean10: formatRes.clean10,
      formatted: formatRes.formatted
    };
  }, [phone, isPhoneRequired, userPool, excludeUserId]);

  /**
   * Handlers for controlled inputs
   */
  const handleEmailChange = useCallback((eOrVal) => {
    const val = typeof eOrVal === 'string' ? eOrVal : eOrVal?.target?.value || '';
    setEmail(val);
    setTouched((prev) => ({ ...prev, email: true }));

    const res = validateEmailValue(val);
    setErrors((prev) => ({ ...prev, email: res.error }));
    return res;
  }, [validateEmailValue]);

  const handlePhoneChange = useCallback((eOrVal) => {
    const val = typeof eOrVal === 'string' ? eOrVal : eOrVal?.target?.value || '';
    setPhone(val);
    setTouched((prev) => ({ ...prev, phone: true }));

    const res = validatePhoneValue(val);
    setErrors((prev) => ({ ...prev, phone: res.error }));
    return res;
  }, [validatePhoneValue]);

  const handlePhoneBlur = useCallback(() => {
    setTouched((prev) => ({ ...prev, phone: true }));
    if (phone) {
      const formatted = formatIndianMobile(phone);
      if (formatted && formatted !== phone) {
        setPhone(formatted);
      }
    }
  }, [phone]);

  const handleEmailBlur = useCallback(() => {
    setTouched((prev) => ({ ...prev, email: true }));
    if (email) {
      const normalized = email.trim().toLowerCase();
      if (normalized !== email) {
        setEmail(normalized);
      }
    }
  }, [email]);

  /**
   * Validate both fields before form submission
   */
  const validateAll = useCallback((overrideValues = {}) => {
    const emailToTest = overrideValues.email !== undefined ? overrideValues.email : email;
    const phoneToTest = overrideValues.phone !== undefined ? overrideValues.phone : phone;

    setTouched({ email: true, phone: true });

    const emailRes = validateEmailValue(emailToTest);
    const phoneRes = validatePhoneValue(phoneToTest);

    const newErrors = {
      email: emailRes.error,
      phone: phoneRes.error
    };

    setErrors(newErrors);

    const isValid = emailRes.isValid && phoneRes.isValid;

    return {
      isValid,
      errors: newErrors,
      cleanEmail: emailRes.normalized || '',
      cleanPhone: phoneRes.clean10 || '',
      formattedPhone: phoneRes.formatted || (phoneToTest ? formatIndianMobile(phoneToTest) : '')
    };
  }, [email, phone, validateEmailValue, validatePhoneValue]);

  /**
   * Reset form and errors
   */
  const resetValidation = useCallback((newEmail = '', newPhone = '') => {
    setEmail(newEmail);
    setPhone(newPhone);
    setErrors({ email: null, phone: null });
    setTouched({ email: false, phone: false });
  }, []);

  const isEmailValid = useMemo(() => {
    if (!email && !isEmailRequired) return true;
    return !errors.email && email.length > 0;
  }, [email, isEmailRequired, errors.email]);

  const isPhoneValid = useMemo(() => {
    if (!phone && !isPhoneRequired) return true;
    return !errors.phone && phone.length > 0;
  }, [phone, isPhoneRequired, errors.phone]);

  return {
    // Values
    email,
    phone,
    setEmail,
    setPhone,

    // Errors & Touched
    errors,
    touched,
    setErrors,
    setTouched,

    // Validity flags
    isEmailValid,
    isPhoneValid,
    isValid: isEmailValid && isPhoneValid,

    // Handlers
    handleEmailChange,
    handlePhoneChange,
    handleEmailBlur,
    handlePhoneBlur,
    validateAll,
    validateEmailValue,
    validatePhoneValue,
    resetValidation,

    // Utilities
    formatIndianMobile,
    normalizeIndianMobile
  };
}

export default useContactValidation;
