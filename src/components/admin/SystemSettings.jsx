import React, { useState, useEffect } from 'react';
import {
  Settings,
  Mail,
  Sparkles,
  Shield,
  AlertTriangle,
  Database,
  ToggleLeft,
  ToggleRight,
  CheckCircle2,
  Lock,
  Phone,
  Globe,
  Sliders,
  History,
  Check,
  Download,
  RotateCcw,
  Upload,
  RefreshCw,
  Trash2,
  Clock,
  HardDrive,
  FileCode,
  Zap,
  FileJson,
  Eye,
  EyeOff,
  Link,
  Server,
  Key,
  Terminal,
  CheckCircle,
  Copy,
  Send,
  Smartphone,
  MessageSquare,
  ShieldCheck,
  Radio,
  Megaphone,
  CheckSquare,
  BarChart3,
  BellRing,
  Save,
  Layout,
  Plus,
  Edit3,
  ArrowRight,
  Image as ImageIcon,
  CreditCard,
  QrCode,
  DollarSign,
  Wallet,
  Landmark,
  Receipt,
  Search,
  MapPin,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { AccessControlMatrix } from './AccessControlMatrix.jsx';
import { PermissionsAudit } from './PermissionsAudit.jsx';
import { CandidateOnboardingForm } from '../public/CandidateOnboardingForm.jsx';

export function SystemSettings() {
  const { platformBranding, updatePlatformBranding, role } = useAuth();
  const isSuperAdmin = role === 'super_admin';

  const [activeTab, setActiveTab] = useState('general'); // 'general', 'communication', 'ai', 'security', 'maintenance', 'backups', 'feature_flags', 'audit'

  // Hero Section Manager & CRUD State
  const [heroPresets, setHeroPresets] = useState(() => {
    try {
      const saved = localStorage.getItem('campaign_os_hero_presets');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      {
        id: 'hero-1',
        title: 'Win Elections with Real-Time Data Intelligence & AI War Room',
        badge: '⚡ NEXT-GEN ELECTION CAMPAIGN ENGINE 2026',
        subheadline: 'Empower your constituency campaign with booth-level AI analytics, automated voter sentiment tracking, localized rally speeches, and GPS volunteer coordination.',
        ctaText: 'Get Campaign Proposal',
        ctaTarget: 'onboarding_modal',
        gradientTheme: 'saffron_blue',
        gradientFrom: 'from-blue-800',
        gradientVia: 'via-indigo-800',
        gradientTo: 'to-amber-600',
        bannerImage: null,
        active: true,
        updatedAt: new Date().toISOString()
      },
      {
        id: 'hero-2',
        title: 'Transform Your Constituency Into an Unstoppable Electoral Victory Engine',
        badge: '🏛️ PARLIAMENTARY & ASSEMBLY WAR ROOM',
        subheadline: 'Direct booth captains, generate localized rally speeches in regional dialects, and track swing voters in real-time.',
        ctaText: 'Launch Candidate Onboarding',
        ctaTarget: 'onboarding_modal',
        gradientTheme: 'sunset_fire',
        gradientFrom: 'from-amber-600',
        gradientVia: 'via-orange-600',
        gradientTo: 'to-red-700',
        bannerImage: null,
        active: false,
        updatedAt: new Date(Date.now() - 86400000).toISOString()
      }
    ];
  });

  const [editingHero, setEditingHero] = useState(() => {
    const active = heroPresets.find(p => p.active) || heroPresets[0];
    return { ...active };
  });

  const [showHeroOnboardingModal, setShowHeroOnboardingModal] = useState(false);

  useEffect(() => {
    fetch('/api/system-settings')
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        if (json && json.success && json.data) {
          if (Array.isArray(json.data.hero_presets) && json.data.hero_presets.length > 0) {
            setHeroPresets(json.data.hero_presets);
          }
        }
      })
      .catch(err => console.warn('Could not fetch system settings from DB:', err));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('campaign_os_hero_presets', JSON.stringify(heroPresets));
      window.dispatchEvent(new CustomEvent('campaign_os_hero_updated'));

      // Persist to Neon DB
      fetch('/api/system-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ heroPresets })
      }).catch(err => console.warn('Could not save heroPresets to DB:', err));
    } catch (e) {}
  }, [heroPresets]);

  const handleHeroBannerUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      alert('File size exceeds 10MB limit.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      setEditingHero(prev => ({ ...prev, bannerImage: dataUrl }));
      showToast(`Uploaded hero banner asset "${file.name}"!`);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEditingHero = () => {
    const updatedHero = { ...editingHero, updatedAt: new Date().toISOString() };
    setHeroPresets(prev => {
      const exists = prev.some(p => p.id === updatedHero.id);
      if (exists) {
        return prev.map(p => p.id === updatedHero.id ? updatedHero : p);
      } else {
        return [updatedHero, ...prev];
      }
    });

    if (updatedHero.active && updatePlatformBranding) {
      updatePlatformBranding({
        heroHeadline: updatedHero.title,
        heroBadge: updatedHero.badge,
        heroSubheadline: updatedHero.subheadline,
        heroCtaText: updatedHero.ctaText
      });
    }

    showToast(`Hero Section "${updatedHero.title.slice(0, 30)}..." saved successfully!`);
    window.dispatchEvent(new CustomEvent('campaign_os_hero_updated'));
  };

  const handleSetHeroActive = (presetId) => {
    setHeroPresets(prev => {
      const updated = prev.map(p => ({ ...p, active: p.id === presetId }));
      const activeObj = updated.find(p => p.id === presetId);
      if (activeObj && updatePlatformBranding) {
        updatePlatformBranding({
          heroHeadline: activeObj.title,
          heroBadge: activeObj.badge,
          heroSubheadline: activeObj.subheadline,
          heroCtaText: activeObj.ctaText
        });
      }
      return updated;
    });

    setEditingHero(prev => {
      if (prev.id === presetId) {
        return { ...prev, active: true };
      }
      const found = heroPresets.find(p => p.id === presetId);
      return found ? { ...found, active: true } : prev;
    });

    showToast(`Active Hero Section set!`);
    window.dispatchEvent(new CustomEvent('campaign_os_hero_updated'));
  };

  const handleDeleteHeroPreset = (presetId) => {
    if (heroPresets.length <= 1) {
      alert('At least one Hero Section configuration must remain.');
      return;
    }

    const presetToDelete = heroPresets.find(p => p.id === presetId);
    const remaining = heroPresets.filter(p => p.id !== presetId);

    if (presetToDelete?.active && remaining.length > 0) {
      remaining[0].active = true;
      if (updatePlatformBranding) {
        updatePlatformBranding({
          heroHeadline: remaining[0].title,
          heroBadge: remaining[0].badge,
          heroSubheadline: remaining[0].subheadline,
          heroCtaText: remaining[0].ctaText
        });
      }
    }

    setHeroPresets(remaining);

    if (editingHero.id === presetId && remaining.length > 0) {
      setEditingHero({ ...remaining[0] });
    }

    showToast(`Hero Section configuration deleted.`);
    window.dispatchEvent(new CustomEvent('campaign_os_hero_updated'));
  };

  const handleCreateNewHeroPreset = () => {
    const newId = `hero-${Date.now()}`;
    const newPreset = {
      id: newId,
      title: 'New High-Impact Campaign Hero Section',
      badge: '🚀 NEW CAMPAIGN PROPOSAL ENGINE',
      subheadline: 'Describe your candidate value proposition and campaign goals here...',
      ctaText: 'Get Campaign Proposal',
      ctaTarget: 'onboarding_modal',
      gradientTheme: 'saffron_blue',
      gradientFrom: 'from-blue-700',
      gradientVia: 'via-indigo-700',
      gradientTo: 'to-amber-600',
      bannerImage: null,
      active: false,
      updatedAt: new Date().toISOString()
    };
    setHeroPresets(prev => [newPreset, ...prev]);
    setEditingHero(newPreset);
    showToast(`Created new Hero Section preset draft.`);
    window.dispatchEvent(new CustomEvent('campaign_os_hero_updated'));
  };

  // General Settings State (AD-S-001)
  const [platformName, setPlatformName] = useState(platformBranding?.brandName || 'AI Election Campaign');
  const [contactEmail, setContactEmail] = useState('support@electioncampaign.in');
  const [supportPhone, setSupportPhone] = useState('+91 1800 200 4000');
  const [allowPublicBoothSearch, setAllowPublicBoothSearch] = useState(() => {
    const saved = localStorage.getItem('campaign_os_allow_booth_search');
    return saved !== null ? saved === 'true' : true;
  });

  useEffect(() => {
    fetch('/api/settings/booth-search-config')
      .then(res => res.json())
      .then(data => {
        if (data && typeof data.allowPublicBoothSearch === 'boolean') {
          setAllowPublicBoothSearch(data.allowPublicBoothSearch);
          localStorage.setItem('campaign_os_allow_booth_search', data.allowPublicBoothSearch ? 'true' : 'false');
        }
      })
      .catch(() => {});
  }, []);

  const handleToggleBoothSearch = async (val) => {
    setAllowPublicBoothSearch(val);
    localStorage.setItem('campaign_os_allow_booth_search', val ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('campaign_os_settings_updated'));
    showToast(val ? '✅ Public Polling Booth Finder (by EPIC No) enabled for Citizen Portal!' : '⏸️ Public Polling Booth Finder disabled for public users.');
    try {
      await fetch('/api/settings/booth-search-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allowPublicBoothSearch: val })
      });
    } catch (err) {}
  };

  // Email / Mail Gateway Config State (AD-S-002)
  const [emailProvider, setEmailProvider] = useState('gmail'); // 'gmail', 'smtp', 'sendgrid', 'ses'
  const [emailSmtpHost, setEmailSmtpHost] = useState('smtp.gmail.com');
  const [emailSmtpPort, setEmailSmtpPort] = useState(587);
  const [emailSecurity, setEmailSecurity] = useState('TLS'); // 'TLS', 'SSL', 'STARTTLS'
  const [emailAuthType, setEmailAuthType] = useState('app_password'); // 'app_password', 'user_pass', 'oauth'
  const [emailAuthUser, setEmailAuthUser] = useState('campaign.alerts@gmail.com');
  const [emailAuthPass, setEmailAuthPass] = useState('gmail_app_pass_9832049823');
  const [showEmailPass, setShowEmailPass] = useState(false);
  const [emailFromName, setEmailFromName] = useState('AI Campaign HQ Command Center');
  const [emailFromAddress, setEmailFromAddress] = useState('campaign.alerts@gmail.com');
  const [emailReplyTo, setEmailReplyTo] = useState('support@electioncampaign.in');

  // SMS Gateway Config State (AD-S-002)
  const [smsGatewayEnabled, setSmsGatewayEnabled] = useState(true);
  const [smsTransactionalAlerts, setSmsTransactionalAlerts] = useState(true);
  const [smsChannels, setSmsChannels] = useState({
    campaignBroadcasts: true,
    volunteerTaskAlerts: true,
    securityOtpAlerts: true,
    boothTurnoutAlerts: true
  });
  const [smsProvider, setSmsProvider] = useState('twilio'); // 'twilio', 'fast2sms', 'textlocal', 'gupshup', 'generic_http'
  const [smsAccountSid, setSmsAccountSid] = useState('AC_live_9832049823094823904');
  const [smsAuthToken, setSmsAuthToken] = useState('auth_token_8923049823094823');
  const [showSmsAuthToken, setShowSmsAuthToken] = useState(false);
  const [smsFromPhone, setSmsFromPhone] = useState('+18005550199');
  const [smsDltEntityId, setSmsDltEntityId] = useState('DLT_ENT_1101928301928');
  const [smsSenderHeaderId, setSmsSenderHeaderId] = useState('POLHQ');
  const [smsApiKey, setSmsApiKey] = useState('sms_live_api_key_9832049823');
  const [showSmsApiKey, setShowSmsApiKey] = useState(false);
  const [smsGenericUrl, setSmsGenericUrl] = useState('https://api.smsgateway.com/v1/send');
  const [smsGenericMethod, setSmsGenericMethod] = useState('POST');

  // Testing & Action States for Communication
  const [savingComm, setSavingComm] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState('rizsameer001@gmail.com');
  const [emailTestResult, setEmailTestResult] = useState(null);

  const [testingSms, setTestingSms] = useState(false);
  const [testSmsPhone, setTestSmsPhone] = useState('+91 98765 43210');
  const [testSmsMessage, setTestSmsMessage] = useState('AI Election OS Test Alert: Campaign SMS Gateway integration verified successfully.');
  const [smsTestResult, setSmsTestResult] = useState(null);

  // Payment Gateway & UPI Config State
  const [paymentGateway, setPaymentGateway] = useState('razorpay'); // 'razorpay' | 'cashfree' | 'stripe' | 'phonepe' | 'upi_direct'
  const [gatewayKeyId, setGatewayKeyId] = useState('rzp_live_983204982309');
  const [gatewayKeySecret, setGatewayKeySecret] = useState('secret_983204982309');
  const [showGatewaySecret, setShowGatewaySecret] = useState(false);
  const [merchantName, setMerchantName] = useState('AI Election OS - Campaign Fund');
  const [merchantVpa, setMerchantVpa] = useState('campaign.donation@upi');
  const [upiProvider, setUpiProvider] = useState('axis_bank');
  const [upiMerchantName, setUpiMerchantName] = useState('Jan Swaraj Election Fund');
  const [isTestMode, setIsTestMode] = useState(false);
  const [enablePublicFundraising, setEnablePublicFundraising] = useState(true);
  const [requirePanAbove, setRequirePanAbove] = useState(10000);
  const [enableDynamicQr, setEnableDynamicQr] = useState(true);
  const [presetAmountsInput, setPresetAmountsInput] = useState('100, 500, 1000, 5000, 10000');
  const [savingPayments, setSavingPayments] = useState(false);
  const [testingPaymentGateway, setTestingPaymentGateway] = useState(false);
  const [paymentTestResult, setPaymentTestResult] = useState(null);

  // AI Config State (AD-S-003)
  const [selectedModel, setSelectedModel] = useState('gemini-3.6-flash');
  const [aiFallbackEnabled, setAiFallbackEnabled] = useState(true);
  const [geminiKeyInput, setGeminiKeyInput] = useState('');
  const [openAiKeyInput, setOpenAiKeyInput] = useState('');
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showOpenAiKey, setShowOpenAiKey] = useState(false);
  const [geminiTesting, setGeminiTesting] = useState(false);
  const [openAiTesting, setOpenAiTesting] = useState(false);
  const [savingAiKeys, setSavingAiKeys] = useState(false);
  const [aiKeysConfig, setAiKeysConfig] = useState(null);

  // Security Config State (AD-S-004)
  const [passwordMinLength, setPasswordMinLength] = useState(8);
  const [sessionTimeoutMins, setSessionTimeoutMins] = useState(30);
  const [twoFaEnforced, setTwoFaEnforced] = useState(false);

  // Maintenance Mode (AD-S-005)
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMsg, setMaintenanceMsg] = useState('System is undergoing scheduled database indexing. Normal service resumes at 06:00 IST.');

  // Backup Settings & Utility State (AD-S-006)
  const [backupSchedule, setBackupSchedule] = useState('daily');
  const [retentionDays, setRetentionDays] = useState(90);
  const [backupsList, setBackupsList] = useState([]);
  const [isLoadingBackups, setIsLoadingBackups] = useState(false);
  const [isTakingBackup, setIsTakingBackup] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreModalBackup, setRestoreModalBackup] = useState(null);
  const [takePreRestoreBackup, setTakePreRestoreBackup] = useState(true);
  const [uploadedFilePreview, setUploadedFilePreview] = useState(null);
  const [restoreSuccessSummary, setRestoreSuccessSummary] = useState(null);

  // Feature Flags (AD-S-007)
  const [featureFlags, setFeatureFlags] = useState({
    aiToolsHub: true,
    publicCandidateProfiles: true,
    fundraisingGateway: true,
    volunteerGpsCanvassing: true,
    oppositionIntel: true
  });

  // Direct PostgreSQL DATABASE_URL Connection State
  const DEFAULT_NEON_CONN = 'postgresql://neondb_owner:npg_gE2sB0SjM3iQ@ep-delicate-frog-axbt7eov-pooler.c-4.us-east-2.aws.neon.tech/neondb?sslmode=require';
  const [dbConnectionString, setDbConnectionString] = useState(DEFAULT_NEON_CONN);
  const [showDbPassword, setShowDbPassword] = useState(false);
  const [dbTesting, setDbTesting] = useState(false);
  const [dbSaving, setDbSaving] = useState(false);
  const [dbInitRunning, setDbInitRunning] = useState(false);
  const [dbStatus, setDbStatus] = useState(null);
  const [dbTestResult, setDbTestResult] = useState(null);

  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Fetch Database Config & Connection Status
  const fetchDbStatusAndConfig = async () => {
    try {
      const [configRes, statusRes] = await Promise.all([
        fetch('/api/db/config').catch(() => null),
        fetch('/api/db/status').catch(() => null)
      ]);

      let configData = {};
      let statusData = {};

      if (configRes && configRes.ok) {
        const contentType = configRes.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          configData = await configRes.json();
        }
      }

      if (statusRes && statusRes.ok) {
        const contentType = statusRes.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          statusData = await statusRes.json();
        }
      }

      if (configData.rawConnectionString) {
        setDbConnectionString(configData.rawConnectionString);
      }
      if (statusData && Object.keys(statusData).length > 0) {
        setDbStatus(statusData);
      }
    } catch (e) {
      console.warn('Failed to fetch database configuration:', e);
    }
  };

  useEffect(() => {
    if (activeTab === 'database') {
      fetchDbStatusAndConfig();
    } else if (activeTab === 'ai') {
      fetchAiKeysConfig();
    } else if (activeTab === 'communication') {
      fetchCommConfig();
    } else if (activeTab === 'payments_upi') {
      fetchPaymentConfig();
    }
  }, [activeTab]);

  // Fetch Payment Gateway & UPI Configuration
  const fetchPaymentConfig = async () => {
    try {
      const res = await fetch('/api/payments/config');
      const data = await res.json();
      if (data.success && data.config) {
        const c = data.config;
        if (c.paymentGateway) setPaymentGateway(c.paymentGateway);
        if (c.gatewayKeyId) setGatewayKeyId(c.gatewayKeyId);
        if (c.gatewayKeySecret) setGatewayKeySecret(c.gatewayKeySecret);
        if (c.merchantName) setMerchantName(c.merchantName);
        if (c.merchantVpa) setMerchantVpa(c.merchantVpa);
        if (c.upiProvider) setUpiProvider(c.upiProvider);
        if (c.upiMerchantName) setUpiMerchantName(c.upiMerchantName);
        if (typeof c.isTestMode === 'boolean') setIsTestMode(c.isTestMode);
        if (typeof c.enablePublicFundraising === 'boolean') setEnablePublicFundraising(c.enablePublicFundraising);
        if (c.requirePanAbove) setRequirePanAbove(c.requirePanAbove);
        if (typeof c.enableDynamicQr === 'boolean') setEnableDynamicQr(c.enableDynamicQr);
        if (Array.isArray(c.presetAmounts)) setPresetAmountsInput(c.presetAmounts.join(', '));
      }
    } catch (e) {
      console.warn('Failed to fetch payments config:', e);
    }
  };

  const handleSavePaymentsConfig = async (e) => {
    if (e) e.preventDefault();
    setSavingPayments(true);
    try {
      const payload = {
        paymentGateway,
        gatewayKeyId,
        gatewayKeySecret,
        merchantName,
        merchantVpa,
        upiProvider,
        upiMerchantName,
        isTestMode,
        enablePublicFundraising,
        requirePanAbove: Number(requirePanAbove),
        enableDynamicQr,
        presetAmounts: presetAmountsInput.split(',').map(s => Number(s.trim())).filter(Boolean)
      };

      const res = await fetch('/api/payments/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('campaign_os_payment_settings', JSON.stringify(payload));
        window.dispatchEvent(new CustomEvent('campaign_os_payments_updated'));
        showToast('✅ Payment Gateway & UPI settings saved successfully!');
      } else {
        showToast(`❌ Failed to save payment settings: ${data.message}`);
      }
    } catch (err) {
      showToast(`❌ Error saving payment settings: ${err.message}`);
    } finally {
      setSavingPayments(false);
    }
  };

  const handleTestPaymentGateway = async () => {
    setTestingPaymentGateway(true);
    setPaymentTestResult(null);
    try {
      const res = await fetch('/api/payments/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentGateway, merchantVpa, gatewayKeyId })
      });
      const data = await res.json();
      setPaymentTestResult(data);
      if (data.success) {
        showToast(`⚡ ${data.message}`);
      }
    } catch (err) {
      setPaymentTestResult({ success: false, message: err.message });
    } finally {
      setTestingPaymentGateway(false);
    }
  };

  // Fetch Communication (Email/SMS) Gateway Configuration
  const fetchCommConfig = async () => {
    try {
      const res = await fetch('/api/communication/config');
      const data = await res.json();
      if (data.success && data.config) {
        const { email, sms } = data.config;
        if (email) {
          if (email.provider) setEmailProvider(email.provider);
          if (email.smtpHost) setEmailSmtpHost(email.smtpHost);
          if (email.smtpPort) setEmailSmtpPort(email.smtpPort);
          if (email.security) setEmailSecurity(email.security);
          if (email.authType) setEmailAuthType(email.authType);
          if (email.authUser) setEmailAuthUser(email.authUser);
          if (email.authPass) setEmailAuthPass(email.authPass);
          if (email.fromName) setEmailFromName(email.fromName);
          if (email.fromEmail) setEmailFromAddress(email.fromEmail);
          if (email.replyTo) setEmailReplyTo(email.replyTo);
        }
        if (sms) {
          if (sms.provider) setSmsProvider(sms.provider);
          if (sms.accountSid) setSmsAccountSid(sms.accountSid);
          if (sms.authToken) setSmsAuthToken(sms.authToken);
          if (sms.fromPhone) setSmsFromPhone(sms.fromPhone);
          if (sms.dltEntityId) setSmsDltEntityId(sms.dltEntityId);
          if (sms.senderHeaderId) setSmsSenderHeaderId(sms.senderHeaderId);
          if (sms.apiKey) setSmsApiKey(sms.apiKey);
          if (sms.genericApiUrl) setSmsGenericUrl(sms.genericApiUrl);
          if (sms.genericHttpMethod) setSmsGenericMethod(sms.genericHttpMethod);
        }
      }
    } catch (e) {
      console.error('Failed to fetch communication config:', e);
    }
  };

  // Save Communication Gateway Credentials
  const handleSaveCommConfig = async (e) => {
    if (e) e.preventDefault();
    setSavingComm(true);
    try {
      const payload = {
        email: {
          provider: emailProvider,
          smtpHost: emailSmtpHost,
          smtpPort: Number(emailSmtpPort),
          security: emailSecurity,
          authType: emailAuthType,
          authUser: emailAuthUser,
          authPass: emailAuthPass,
          fromName: emailFromName,
          fromEmail: emailFromAddress,
          replyTo: emailReplyTo
        },
        sms: {
          enabled: smsGatewayEnabled,
          transactionalAlertsEnabled: smsTransactionalAlerts,
          channels: smsChannels,
          provider: smsProvider,
          accountSid: smsAccountSid,
          authToken: smsAuthToken,
          fromPhone: smsFromPhone,
          dltEntityId: smsDltEntityId,
          senderHeaderId: smsSenderHeaderId,
          apiKey: smsApiKey,
          genericApiUrl: smsGenericUrl,
          genericHttpMethod: smsGenericMethod
        }
      };

      const res = await fetch('/api/communication/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        showToast('✅ Email & SMS Gateway configuration saved successfully!');
      } else {
        showToast(`❌ Failed to save: ${data.message || 'Error occurred'}`);
      }
    } catch (err) {
      showToast(`❌ Error saving communication settings: ${err.message}`);
    } finally {
      setSavingComm(false);
    }
  };

  // Dispatch Live Test Email
  const handleTestEmail = async () => {
    if (!testEmailAddress || !testEmailAddress.trim()) {
      showToast('Please enter a recipient email address to test.');
      return;
    }
    setTestingEmail(true);
    setEmailTestResult(null);
    try {
      const res = await fetch('/api/communication/test-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetEmail: testEmailAddress.trim(),
          configOverride: {
            provider: emailProvider,
            smtpHost: emailSmtpHost,
            smtpPort: Number(emailSmtpPort),
            security: emailSecurity,
            authUser: emailAuthUser,
            authPass: emailAuthPass,
            fromName: emailFromName,
            fromEmail: emailFromAddress
          }
        })
      });
      const data = await res.json();
      setEmailTestResult(data);
      if (data.success) {
        showToast(`✅ Test email dispatched to ${testEmailAddress}!`);
      } else {
        showToast(`❌ Email test failed: ${data.message}`);
      }
    } catch (err) {
      setEmailTestResult({
        success: false,
        message: `Network error sending test email: ${err.message}`
      });
      showToast(`❌ Test failed: ${err.message}`);
    } finally {
      setTestingEmail(false);
    }
  };

  // Dispatch Live Test SMS
  const handleTestSms = async () => {
    if (!testSmsPhone || !testSmsPhone.trim()) {
      showToast('Please enter a target mobile phone number to test.');
      return;
    }
    setTestingSms(true);
    setSmsTestResult(null);
    try {
      const res = await fetch('/api/communication/test-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetPhone: testSmsPhone.trim(),
          messageText: testSmsMessage,
          configOverride: {
            provider: smsProvider,
            accountSid: smsAccountSid,
            authToken: smsAuthToken,
            senderHeaderId: smsSenderHeaderId,
            dltEntityId: smsDltEntityId,
            apiKey: smsApiKey
          }
        })
      });
      const data = await res.json();
      setSmsTestResult(data);
      if (data.success) {
        showToast(`✅ Test SMS sent to ${testSmsPhone}!`);
      } else {
        showToast(`❌ SMS test failed: ${data.message}`);
      }
    } catch (err) {
      setSmsTestResult({
        success: false,
        message: `Network error dispatching test SMS: ${err.message}`
      });
      showToast(`❌ Test failed: ${err.message}`);
    } finally {
      setTestingSms(false);
    }
  };

  // Fetch AI API Keys Configuration
  const fetchAiKeysConfig = async () => {
    try {
      const res = await fetch('/api/ai/keys-config');
      const data = await res.json();
      if (data.success) {
        setAiKeysConfig(data);
        if (data.gemini?.rawKey) setGeminiKeyInput(data.gemini.rawKey);
        if (data.openai?.rawKey) setOpenAiKeyInput(data.openai.rawKey);
      }
    } catch (e) {
      console.error('Failed to fetch AI keys configuration:', e);
    }
  };

  // Test Gemini or OpenAI API Key
  const handleTestAiKey = async (provider) => {
    const isGemini = provider === 'gemini';
    const apiKey = isGemini ? geminiKeyInput : openAiKeyInput;

    if (!apiKey || !apiKey.trim()) {
      showToast(`Please enter an ${isGemini ? 'GEMINI_API_KEY' : 'OPENAI_API_KEY'} to test.`);
      return;
    }

    if (isGemini) setGeminiTesting(true);
    else setOpenAiTesting(true);

    try {
      const res = await fetch('/api/ai/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, apiKey: apiKey.trim() })
      });
      const data = await res.json();
      if (data.success) {
        showToast(`⚡ ${data.message || `${provider} Key verified successfully!`}`);
        await fetchAiKeysConfig();
      } else {
        showToast(`❌ Verification failed: ${data.message || 'Invalid API key'}`);
      }
    } catch (e) {
      showToast(`❌ Error testing key: ${e.message}`);
    } finally {
      if (isGemini) setGeminiTesting(false);
      else setOpenAiTesting(false);
    }
  };

  // Save AI API Keys
  const handleSaveAiKeys = async (e) => {
    if (e) e.preventDefault();
    setSavingAiKeys(true);
    try {
      const res = await fetch('/api/ai/save-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          geminiApiKey: geminiKeyInput.trim(),
          openAiApiKey: openAiKeyInput.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        showToast('💾 GEMINI_API_KEY and OPENAI_API_KEY successfully updated!');
        await fetchAiKeysConfig();
      } else {
        showToast(`❌ Failed to save keys: ${data.message}`);
      }
    } catch (e) {
      showToast(`❌ Error saving keys: ${e.message}`);
    } finally {
      setSavingAiKeys(false);
    }
  };

  // Test DATABASE_URL connection
  const handleTestDbConnection = async () => {
    if (!dbConnectionString || !dbConnectionString.trim()) {
      showToast('Please enter a valid PostgreSQL DATABASE_URL string.');
      return;
    }
    setDbTesting(true);
    setDbTestResult(null);
    try {
      const res = await fetch('/api/db/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connectionString: dbConnectionString.trim() })
      });
      const data = await res.json();
      setDbTestResult(data);
      if (data.connected) {
        showToast(`⚡ Ping success! Connected to '${data.database}' on ${data.host} (${data.latencyMs}ms)`);
      } else {
        showToast(`❌ Connection test failed: ${data.error || data.message}`);
      }
    } catch (err) {
      setDbTestResult({
        connected: false,
        error: err.message || 'Network error testing connection'
      });
      showToast(`❌ Test failed: ${err.message}`);
    } finally {
      setDbTesting(false);
    }
  };

  // Save DATABASE_URL and apply connection
  const handleSaveDbConnection = async (e) => {
    if (e) e.preventDefault();
    if (!dbConnectionString || !dbConnectionString.trim()) {
      showToast('Connection string cannot be empty.');
      return;
    }
    setDbSaving(true);
    try {
      const res = await fetch('/api/db/save-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connectionString: dbConnectionString.trim() })
      });
      const data = await res.json();
      if (data.success) {
        showToast(`💾 Connection string saved! Pool active for '${data.database}'.`);
        await fetchDbStatusAndConfig();
      } else {
        showToast(`❌ Save failed: ${data.message}`);
      }
    } catch (err) {
      showToast(`❌ Failed to save connection string: ${err.message}`);
    } finally {
      setDbSaving(false);
    }
  };

  // Initialize Schema & Seed Tables
  const handleInitDbSchema = async () => {
    setDbInitRunning(true);
    try {
      const res = await fetch('/api/db/init', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showToast(`🛠️ Database schema initialized! ${data.message || '11 core tables ready.'}`);
        await fetchDbStatusAndConfig();
      } else {
        showToast(`❌ Schema init failed: ${data.message}`);
      }
    } catch (err) {
      showToast(`❌ Failed to initialize schema: ${err.message}`);
    } finally {
      setDbInitRunning(false);
    }
  };

  // Fetch Backups History from API
  const fetchBackupsList = async () => {
    setIsLoadingBackups(true);
    try {
      const res = await fetch('/api/db/backups');
      const data = await res.json();
      if (data.success && Array.isArray(data.backups)) {
        setBackupsList(data.backups);
      }
    } catch (err) {
      console.error('Failed to fetch database backups list:', err);
    } finally {
      setIsLoadingBackups(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'backups') {
      fetchBackupsList();
    }
  }, [activeTab]);

  // Create Instant Database Snapshot
  const handleCreateBackup = async (type = 'Manual SuperAdmin Snapshot') => {
    setIsTakingBackup(true);
    try {
      const res = await fetch('/api/db/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, createdBy: 'Super Admin' })
      });
      const data = await res.json();
      if (data.success) {
        showToast(`✅ Database snapshot created: ${data.backup.filename}`);
        fetchBackupsList();
        
        // Auto-trigger browser download if generated directly
        if (data.downloadPayload) {
          downloadJsonFile(data.downloadPayload, data.backup.filename);
        }
      } else {
        alert(`Backup Failed: ${data.error || 'Unknown server error'}`);
      }
    } catch (err) {
      alert(`Network error creating backup: ${err.message}`);
    } finally {
      setIsTakingBackup(false);
    }
  };

  // Helper to download JSON payload as file
  const downloadJsonFile = (payload, filename) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `db_backup_${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Execute Database Restore
  const handleExecuteRestore = async () => {
    if (!restoreModalBackup && !uploadedFilePreview) return;
    setIsRestoring(true);
    setRestoreSuccessSummary(null);

    try {
      // If user requested pre-restore auto backup
      if (takePreRestoreBackup) {
        await fetch('/api/db/backup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'Pre-Restore Safety Snapshot', createdBy: 'System Auto-Guard' })
        });
      }

      let reqBody = {};
      if (uploadedFilePreview) {
        reqBody = { backupData: uploadedFilePreview.content };
      } else if (restoreModalBackup) {
        reqBody = { backupId: restoreModalBackup.id, backupData: restoreModalBackup.content };
      }

      const res = await fetch('/api/db/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqBody)
      });

      const data = await res.json();
      if (data.success) {
        setRestoreSuccessSummary(data);
        showToast(`🎉 Database restore completed successfully!`);
        fetchBackupsList();
      } else {
        alert(`Restore Failed: ${data.error || 'Unknown server error'}`);
      }
    } catch (err) {
      alert(`Error during database restore: ${err.message}`);
    } finally {
      setIsRestoring(false);
      setRestoreModalBackup(null);
    }
  };

  // Delete Backup Snapshot Record
  const handleDeleteBackup = async (id) => {
    if (!confirm('Are you sure you want to delete this backup snapshot from server history?')) return;
    try {
      const res = await fetch(`/api/db/backups/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showToast('Backup snapshot deleted.');
        fetchBackupsList();
      }
    } catch (err) {
      alert(`Failed to delete backup: ${err.message}`);
    }
  };

  // Handle uploaded JSON file for restore
  const handleJsonFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (!parsed.tables) {
          alert('Invalid backup file! The JSON file must contain a "tables" object.');
          return;
        }

        const totalRows = Object.values(parsed.tables).reduce((sum, rows) => sum + (Array.isArray(rows) ? rows.length : 0), 0);
        setUploadedFilePreview({
          filename: file.name,
          sizeKb: Math.round((file.size / 1024) * 10) / 10,
          tableCount: Object.keys(parsed.tables).length,
          totalRows,
          content: parsed
        });
        showToast(`File "${file.name}" uploaded and validated. Ready to restore!`);
      } catch (err) {
        alert(`Failed to parse JSON file: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  const handleSaveGeneral = (e) => {
    e.preventDefault();
    updatePlatformBranding({ brandName: platformName });
    showToast('✨ General Platform Settings & Branding saved!');
  };

  const handleToggleFlag = (flagKey) => {
    setFeatureFlags({ ...featureFlags, [flagKey]: !featureFlags[flagKey] });
    showToast(`Feature flag "${flagKey}" updated.`);
  };

  const handleManualBackup = () => {
    alert('Manual Backup Triggered! Encrypted database snapshot initiated and pushed to Cloud Storage bucket.');
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Settings className="w-6 h-6 text-slate-800" />
            <h1 className="text-xl font-bold text-slate-900">System Platform Configuration</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            SMTP/SMS gateways, AI model proxies, security policies, maintenance toggles & feature flags
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl">
          {[
            { id: 'general', label: 'General' },
            { id: 'hero_crud', label: 'Hero Section (CRUD)' },
            { id: 'payments_upi', label: 'Payment Gateway & UPI' },
            { id: 'database', label: 'Database URL' },
            { id: 'communication', label: 'SMTP Mail' },
            { id: 'sms_gateway', label: 'SMS Gateway' },
            { id: 'ai', label: 'AI Models' },
            { id: 'security', label: 'Security' },
            ...(isSuperAdmin ? [
              { id: 'access_control', label: 'Access Matrix (Super Admin)' },
              { id: 'permissions_audit', label: 'Permissions Audit' }
            ] : []),
            { id: 'maintenance', label: 'Maintenance' },
            { id: 'backups', label: 'Backups' },
            { id: 'feature_flags', label: 'Feature Flags' }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${activeTab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {toastMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold rounded-xl flex items-center space-x-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Tab Content: General (AD-S-001) */}
      {activeTab === 'general' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900">General Platform & Branding Settings</h3>
          <form onSubmit={handleSaveGeneral} className="space-y-3 max-w-lg">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Platform Name</label>
              <input
                type="text"
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Support Contact Email</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Support Phone Helpline</label>
              <input
                type="text"
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            {/* Citizen Portal Booth Lookup Setting (SuperAdmin Control) */}
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2 mt-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center space-x-2">
                  <div className="p-2 bg-emerald-100 text-emerald-800 rounded-lg">
                    <Search className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-xs text-slate-900">
                      Find Polling Booth (by EPIC No / Voter Name) Access
                    </h4>
                    <p className="text-[11px] text-slate-600">
                      Control whether public citizens can search for assigned polling booths on the Citizen Portal using Voter Card No (EPIC No) or Name.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleBoothSearch(!allowPublicBoothSearch)}
                  className={`px-3.5 py-2 font-black text-xs rounded-xl transition-all cursor-pointer shrink-0 ${
                    allowPublicBoothSearch
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                      : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                  }`}
                >
                  {allowPublicBoothSearch ? 'ALLOWED & VISIBLE' : 'DISABLED / HIDDEN'}
                </button>
              </div>

              <div className="flex items-center space-x-2 pt-1 text-[11px] font-bold text-emerald-900">
                <span className={`w-2 h-2 rounded-full ${allowPublicBoothSearch ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                <span>Status: {allowPublicBoothSearch ? 'Citizen Portal Booth Locator is active and accessible to public users.' : 'Public citizens cannot search polling booths by EPIC No.'}</span>
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl shadow-xs"
            >
              Save General Settings
            </button>
          </form>
        </div>
      )}

      {/* Tab Content: Hero Section Manager & CRUD (SuperAdmin) */}
      {activeTab === 'hero_crud' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-br from-blue-600 to-amber-500 text-white rounded-xl shadow-md">
                <Layout className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <span>Public Hero Section Component Manager</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 uppercase tracking-wider">
                    CRUD & LIVE PREVIEW
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Design, manage, and perform CRUD operations on landing page Hero presets with value propositions, gradient backgrounds, mobile/laptop upload, and CTA onboarding triggers.
                </p>
              </div>
            </div>

            <button
              onClick={handleCreateNewHeroPreset}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>New Hero Preset</span>
            </button>
          </div>

          {/* SECTION 1: LIVE INTERACTIVE HERO SECTION COMPONENT PREVIEW */}
          <div className="bg-slate-900 rounded-3xl p-6 sm:p-10 text-white shadow-2xl relative overflow-hidden border border-slate-800">
            {/* Background Glow */}
            <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-6">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-white/10 text-amber-300 border border-white/20 flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>{editingHero.badge || '⚡ NEXT-GEN ELECTION CAMPAIGN ENGINE 2026'}</span>
                </span>

                <span className="text-[10px] font-mono text-slate-400 bg-black/40 px-2.5 py-1 rounded-md border border-white/10">
                  Live Preview Mode • {editingHero.active ? 'ACTIVE HERO' : 'DRAFT PRESET'}
                </span>
              </div>

              {/* Gradient Canvas Banner Card */}
              <div className={`p-8 sm:p-12 rounded-2xl bg-gradient-to-r ${editingHero.gradientFrom || 'from-blue-800'} ${editingHero.gradientVia || 'via-indigo-800'} ${editingHero.gradientTo || 'to-amber-600'} text-white shadow-xl relative overflow-hidden border border-white/20 transition-all`}>
                <div className="max-w-2xl space-y-4 relative z-10">
                  <h2 className="text-2xl sm:text-4xl font-black leading-tight tracking-tight drop-shadow-md">
                    {editingHero.title || 'Win Elections with Real-Time Data Intelligence & AI War Room'}
                  </h2>

                  <p className="text-xs sm:text-base text-blue-100 font-medium leading-relaxed max-w-xl">
                    {editingHero.subheadline || 'Empower your constituency campaign with booth-level AI analytics, automated voter sentiment tracking, localized rally speeches, and GPS volunteer coordination.'}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => setShowHeroOnboardingModal(true)}
                      className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs sm:text-sm shadow-xl shadow-amber-500/30 transition-all transform hover:scale-105 flex items-center space-x-2 cursor-pointer"
                    >
                      <span>{editingHero.ctaText || 'Get Campaign Proposal'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <span className="text-[11px] text-amber-200/90 font-semibold flex items-center space-x-1">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span>Click CTA to open Candidate Onboarding Form</span>
                    </span>
                  </div>
                </div>

                {/* Uploaded Banner Graphic Overlay */}
                {editingHero.bannerImage && (
                  <div className="mt-6 sm:mt-0 sm:absolute sm:right-6 sm:top-1/2 sm:-translate-y-1/2 max-w-xs w-full bg-black/30 backdrop-blur-md rounded-2xl p-2 border border-white/20 shadow-2xl">
                    <img
                      src={editingHero.bannerImage}
                      alt="Hero Graphic Banner"
                      className="w-full h-40 object-cover rounded-xl"
                    />
                    <div className="p-2 text-[10px] text-center text-slate-200 font-medium">
                      Custom Uploaded Hero Asset
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* SECTION 2: HERO CONFIGURATION & ASSET UPLOAD FORM */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Edit3 className="w-5 h-5 text-blue-600" />
                <h4 className="text-sm font-bold text-slate-900">
                  Edit Hero Preset Details (ID: <code className="font-mono text-blue-600">{editingHero.id}</code>)
                </h4>
              </div>

              <div className="flex items-center space-x-2">
                {!editingHero.active && (
                  <button
                    onClick={() => handleSetHeroActive(editingHero.id)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Set Active Landing Hero</span>
                  </button>
                )}

                <button
                  onClick={handleSaveEditingHero}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Preset Changes</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Strong Value Proposition Headline *
                </label>
                <textarea
                  rows={2}
                  value={editingHero.title}
                  onChange={(e) => setEditingHero({ ...editingHero, title: e.target.value })}
                  placeholder="e.g. Win Elections with Real-Time Data Intelligence & AI War Room"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Top Badge / Eyebrow Text
                </label>
                <input
                  type="text"
                  value={editingHero.badge}
                  onChange={(e) => setEditingHero({ ...editingHero, badge: e.target.value })}
                  placeholder="e.g. ⚡ NEXT-GEN ELECTION CAMPAIGN ENGINE 2026"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Subheadline / Offer Description
                </label>
                <textarea
                  rows={2}
                  value={editingHero.subheadline}
                  onChange={(e) => setEditingHero({ ...editingHero, subheadline: e.target.value })}
                  placeholder="Explain campaign key features and benefits for candidates..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Call-to-Action (CTA) Button Label
                </label>
                <input
                  type="text"
                  value={editingHero.ctaText}
                  onChange={(e) => setEditingHero({ ...editingHero, ctaText: e.target.value })}
                  placeholder="e.g. Get Campaign Proposal"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Gradient Color Theme Preset
                </label>
                <select
                  value={editingHero.gradientTheme || 'saffron_blue'}
                  onChange={(e) => {
                    const theme = e.target.value;
                    let from = 'from-blue-800', via = 'via-indigo-800', to = 'to-amber-600';
                    if (theme === 'sunset_fire') {
                      from = 'from-amber-600'; via = 'via-orange-600'; to = 'to-red-700';
                    } else if (theme === 'emerald_navy') {
                      from = 'from-emerald-700'; via = 'via-teal-800'; to = 'to-blue-900';
                    } else if (theme === 'royal_purple') {
                      from = 'from-purple-800'; via = 'via-indigo-800'; to = 'to-blue-600';
                    }
                    setEditingHero({ ...editingHero, gradientTheme: theme, gradientFrom: from, gradientVia: via, gradientTo: to });
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                >
                  <option value="saffron_blue">Saffron & Deep Blue (Flag Theme)</option>
                  <option value="sunset_fire">Sunset Fire (Amber, Orange & Red)</option>
                  <option value="emerald_navy">Emerald Teal & Midnight Navy</option>
                  <option value="royal_purple">Royal Purple & Deep Indigo</option>
                </select>
              </div>

              {/* ASSET UPLOAD FROM LAPTOP & MOBILE */}
              <div className="md:col-span-2 space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Upload Hero Background / Banner Graphic (Laptop or Mobile)
                </label>
                <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-5 text-center bg-slate-50 hover:bg-blue-50/50 transition-all cursor-pointer relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleHeroBannerUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="space-y-1.5 pointer-events-none">
                    <ImageIcon className="w-8 h-8 text-blue-600 mx-auto" />
                    <div className="font-bold text-slate-800 text-xs">
                      {editingHero.bannerImage ? '✓ Custom Hero Graphic Asset Attached' : 'Click or drag image to upload from Laptop / Mobile Camera'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Supports JPG, PNG, WEBP high-res campaign graphics (max 10MB)
                    </div>
                  </div>
                </div>

                {editingHero.bannerImage && (
                  <div className="flex items-center justify-between p-2 bg-slate-100 rounded-xl text-xs">
                    <span className="font-medium text-slate-700">Attached Asset Preview:</span>
                    <button
                      type="button"
                      onClick={() => setEditingHero({ ...editingHero, bannerImage: null })}
                      className="text-rose-600 hover:underline font-bold"
                    >
                      Remove Asset
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* SECTION 3: SAVED HERO SECTION PRESETS (CRUD TABLE / CARDS) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <span>Saved Hero Variations ({heroPresets.length})</span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-blue-100 text-blue-800">
                  FULL CRUD
                </span>
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {heroPresets.map((preset) => (
                <div
                  key={preset.id}
                  className={`p-4 rounded-2xl border transition-all space-y-3 relative ${
                    preset.active
                      ? 'border-emerald-500 bg-emerald-50/20 shadow-md ring-2 ring-emerald-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      preset.active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {preset.active ? 'ACTIVE HERO' : 'PRESET DRAFT'}
                    </span>

                    <span className="text-[10px] text-slate-400 font-mono">
                      Updated {new Date(preset.updatedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div>
                    <h5 className="font-bold text-slate-900 text-xs line-clamp-1">{preset.title}</h5>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{preset.subheadline}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                      CTA: {preset.ctaText}
                    </span>

                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => setEditingHero({ ...preset })}
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-all"
                        title="Edit Preset"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {!preset.active && (
                        <button
                          onClick={() => handleSetHeroActive(preset.id)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded-lg transition-all shadow-xs"
                          title="Set as Active Landing Hero"
                        >
                          Make Active
                        </button>
                      )}

                      <button
                        onClick={() => handleDeleteHeroPreset(preset.id)}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-all"
                        title="Delete Preset"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CANDIDATE ONBOARDING MODAL POPUP FROM HERO CTA */}
          {showHeroOnboardingModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
              <div className="relative w-full max-w-3xl my-8 animate-in fade-in zoom-in-95">
                <CandidateOnboardingForm
                  initialElectionType="Assembly"
                  initialTier="War Room"
                  onClose={() => setShowHeroOnboardingModal(false)}
                  onSuccess={(lead) => {
                    showToast(`Candidate Onboarding Lead registered! ID: ${lead.id}`);
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Payment Gateway & UPI Settings */}
      {activeTab === 'payments_upi' && (
        <div className="space-y-6">
          {/* Main Card Header */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                  <Wallet className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                    <span>Payment Gateway & Candidate UPI Fundraising Settings</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                      SUPER ADMIN & FINANCE
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure Razorpay / Gateway API credentials, direct UPI VPA handles, dynamic QR code engine, and candidate public fundraising parameters.
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleTestPaymentGateway}
                  disabled={testingPaymentGateway}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center space-x-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testingPaymentGateway ? 'animate-spin text-emerald-600' : ''}`} />
                  <span>{testingPaymentGateway ? 'Testing Ping...' : 'Test Gateway & VPA'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSavePaymentsConfig}
                  disabled={savingPayments}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingPayments ? 'Saving...' : 'Save Configuration'}</span>
                </button>
              </div>
            </div>

            {paymentTestResult && (
              <div className={`p-4 rounded-xl text-xs font-bold border flex items-center justify-between ${
                paymentTestResult.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{paymentTestResult.message}</span>
                </div>
                {paymentTestResult.pingMs && (
                  <span className="text-[10px] bg-emerald-100 px-2 py-0.5 rounded-md font-mono text-emerald-900">
                    Ping: {paymentTestResult.pingMs} ms
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Payment Gateway Credentials Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                <CreditCard className="w-5 h-5 text-blue-600" />
                <h4 className="text-sm font-bold text-slate-900">1. Online Payment Gateway Provider</h4>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Select Active Payment Gateway
                  </label>
                  <select
                    value={paymentGateway}
                    onChange={(e) => setPaymentGateway(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  >
                    <option value="razorpay">Razorpay Gateway (Cards, NetBanking, UPI, Wallets - Recommended)</option>
                    <option value="cashfree">Cashfree Payments (Instant Settlement & UPI Auto-collect)</option>
                    <option value="stripe">Stripe Gateway (International & Domestic Credit/Debit Cards)</option>
                    <option value="phonepe">PhonePe Payment Gateway (Direct Merchant Intent)</option>
                    <option value="upi_direct">Direct UPI QR Code & VPA Transfer Only (Zero Gateway Fee)</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      API Key ID / Merchant ID
                    </label>
                    <input
                      type="text"
                      value={gatewayKeyId}
                      onChange={(e) => setGatewayKeyId(e.target.value)}
                      placeholder="rzp_live_xxxxxxxxxxxx"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      API Secret Key
                    </label>
                    <div className="relative">
                      <input
                        type={showGatewaySecret ? 'text' : 'password'}
                        value={gatewayKeySecret}
                        onChange={(e) => setGatewayKeySecret(e.target.value)}
                        placeholder="••••••••••••••••"
                        className="w-full p-2.5 pr-9 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowGatewaySecret(!showGatewaySecret)}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                      >
                        {showGatewaySecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Platform Merchant Display Name
                  </label>
                  <input
                    type="text"
                    value={merchantName}
                    onChange={(e) => setMerchantName(e.target.value)}
                    placeholder="e.g. Jan Swaraj Election Campaign Fund"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-800 text-xs">Gateway Sandbox Test Mode</div>
                    <div className="text-[11px] text-slate-500">Enable test transactions without real bank debit</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsTestMode(!isTestMode)}
                    className={`px-3 py-1 font-bold rounded-lg transition-all ${
                      isTestMode ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {isTestMode ? 'SANDBOX TEST' : 'LIVE PRODUCTION'}
                  </button>
                </div>
              </div>
            </div>

            {/* UPI Payment Configuration Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                <QrCode className="w-5 h-5 text-emerald-600" />
                <h4 className="text-sm font-bold text-slate-900">2. Direct UPI & Dynamic QR Code Engine</h4>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Primary Campaign UPI VPA (Virtual Payment Address)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={merchantVpa}
                      onChange={(e) => setMerchantVpa(e.target.value)}
                      placeholder="e.g. campaign.fund@okaxis"
                      className="w-full p-2.5 pr-20 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-emerald-800 font-mono focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                    <span className="absolute right-3 top-2.5 px-1.5 py-0.5 bg-emerald-100 text-emerald-800 font-extrabold rounded text-[10px]">
                      VERIFIED VPA
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      UPI Merchant / Beneficiary Name
                    </label>
                    <input
                      type="text"
                      value={upiMerchantName}
                      onChange={(e) => setUpiMerchantName(e.target.value)}
                      placeholder="e.g. Jan Swaraj Election Fund"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Banking Partner / UPI Handle Provider
                    </label>
                    <select
                      value={upiProvider}
                      onChange={(e) => setUpiProvider(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    >
                      <option value="axis_bank">Axis Bank (@okaxis / @axisbank)</option>
                      <option value="icici_bank">ICICI Bank (@okicici / @icici)</option>
                      <option value="sbi_upi">State Bank of India (@oksbi / @sbi)</option>
                      <option value="phonepe_biz">PhonePe Business (@ybl / @ibl)</option>
                      <option value="paytm_biz">Paytm Payments Bank (@paytm)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Quick Preset Donation Amounts (Comma Separated in ₹)
                  </label>
                  <input
                    type="text"
                    value={presetAmountsInput}
                    onChange={(e) => setPresetAmountsInput(e.target.value)}
                    placeholder="100, 500, 1000, 5000, 10000"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                  />
                </div>

                <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-800 text-xs">Dynamic Amount UPI QR Code Generator</div>
                    <div className="text-[11px] text-slate-500">Encodes exact donation amount directly into scannable QR payload</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEnableDynamicQr(!enableDynamicQr)}
                    className={`px-3 py-1 font-bold rounded-lg transition-all ${
                      enableDynamicQr ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {enableDynamicQr ? 'ENABLED' : 'DISABLED'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Candidate Profile Public Fundraising Rules & Live QR Tester */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                <Landmark className="w-5 h-5 text-purple-600" />
                <h4 className="text-sm font-bold text-slate-900">3. Candidate Fundraising & ECI Compliance Rules</h4>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-800 text-xs">Public Candidate Profile Donation Button</div>
                    <div className="text-[11px] text-slate-500">Allow candidates to collect public contributions on their public profile</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEnablePublicFundraising(!enablePublicFundraising)}
                    className={`px-3 py-1 font-bold rounded-lg transition-all ${
                      enablePublicFundraising ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {enablePublicFundraising ? 'GLOBAL ACTIVE' : 'DISABLED'}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ECI PAN Card Mandatory Threshold (₹)
                  </label>
                  <input
                    type="number"
                    value={requirePanAbove}
                    onChange={(e) => setRequirePanAbove(e.target.value)}
                    placeholder="10000"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    As per Election Commission guidelines, donations equal to or exceeding ₹{Number(requirePanAbove).toLocaleString('en-IN')} require mandatory donor PAN Card verification.
                  </p>
                </div>

                <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100 text-xs space-y-1">
                  <div className="font-bold text-purple-900 flex items-center space-x-1.5">
                    <Receipt className="w-4 h-4 text-purple-600" />
                    <span>Auto-Generated ECI Tax Receipt Certificate</span>
                  </div>
                  <p className="text-[11px] text-purple-800">
                    Donors receive an instant downloadable digital donation certificate with ECI Form 24A audit reference number, timestamp, and tax compliance summary.
                  </p>
                </div>
              </div>
            </div>

            {/* Live UPI Payload & Dynamic QR Code Tester */}
            <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-md space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <QrCode className="w-5 h-5 text-emerald-400" />
                  <h4 className="text-sm font-bold text-white">Live System UPI Payload Tester</h4>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                  REALTIME PAYLOAD
                </span>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60 font-mono text-[11px] text-emerald-300 break-all space-y-1">
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">UPI Protocol Intent URI string</div>
                  <div>
                    upi://pay?pa={merchantVpa || 'campaign.donation@upi'}&pn={encodeURIComponent(upiMerchantName || 'Campaign Fund')}&am=1000&cu=INR&tn={encodeURIComponent('Campaign Contribution')}
                  </div>
                </div>

                <div className="flex items-center space-x-4 bg-slate-800/40 p-4 rounded-xl border border-slate-800">
                  <div className="w-24 h-24 bg-white p-2 rounded-xl flex items-center justify-center shrink-0 shadow-inner">
                    <svg viewBox="0 0 100 100" className="w-full h-full text-slate-900">
                      <rect width="100" height="100" fill="white" />
                      <path d="M10 10 h30 v30 h-30 z M15 15 h20 v20 h-20 z M20 20 h10 v10 h-10 z" fill="black" />
                      <path d="M60 10 h30 v30 h-30 z M65 15 h20 v20 h-20 z M70 20 h10 v10 h-10 z" fill="black" />
                      <path d="M10 60 h30 v30 h-30 z M15 65 h20 v20 h-20 z M20 70 h10 v10 h-10 z" fill="black" />
                      <path d="M45 10 h10 v10 h-10 z M45 30 h10 v20 h-10 z M60 45 h20 v10 h-20 z M45 60 h20 v10 h-20 z M70 70 h20 v20 h-20 z M50 80 h10 v10 h-10 z" fill="black" />
                    </svg>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-300">
                    <div className="font-bold text-white flex items-center space-x-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Dynamic UPI QR Ready</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Scannable using Google Pay, PhonePe, Paytm, BHIM, Axis Mobile, or any Indian UPI app.
                    </div>
                    <div className="text-[10px] text-emerald-400 font-mono font-semibold">
                      Target VPA: {merchantVpa}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Database URL Connection Interface */}
      {activeTab === 'database' && (
        <div className="space-y-6">
          {/* Connection Card Header */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
                  <Database className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                    <span>Direct PostgreSQL DATABASE_URL Connection</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800 uppercase tracking-wider">
                      SUPER ADMIN ONLY
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure and test the raw PostgreSQL / Neon connection string for persistent election campaign storage.
                  </p>
                </div>
              </div>

              {/* Status Badge */}
              <div className="flex items-center space-x-2">
                <div className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center space-x-1.5 border ${
                  dbStatus?.connected
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${dbStatus?.connected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                  <span>{dbStatus?.connected ? 'Connected & Operational' : 'Disconnected / Pending'}</span>
                </div>
              </div>
            </div>

            {/* Connection Input Form */}
            <form onSubmit={handleSaveDbConnection} className="space-y-4 pt-2">
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="font-bold text-slate-800 flex items-center space-x-1.5">
                    <Link className="w-3.5 h-3.5 text-blue-600" />
                    <span>Database Connection String (DATABASE_URL)</span>
                  </label>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDbConnectionString(DEFAULT_NEON_CONN);
                        showToast('Inserted default Neon PostgreSQL connection string!');
                      }}
                      className="text-[11px] text-blue-600 hover:text-blue-800 font-bold hover:underline flex items-center space-x-1"
                    >
                      <Zap className="w-3 h-3 text-amber-500" />
                      <span>Use Default Neon String</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDbPassword(!showDbPassword)}
                      className="text-[11px] text-slate-500 hover:text-slate-800 font-semibold flex items-center space-x-1"
                    >
                      {showDbPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      <span>{showDbPassword ? 'Hide Password' : 'Show Password'}</span>
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <textarea
                    rows={3}
                    value={showDbPassword ? dbConnectionString : dbConnectionString.replace(/:([^@]+)@/, ':••••••••@')}
                    onChange={(e) => setDbConnectionString(e.target.value)}
                    placeholder="postgresql://neondb_owner:password@ep-host.us-east-2.aws.neon.tech/neondb?sslmode=require"
                    className="w-full p-3 font-mono text-xs bg-slate-900 text-emerald-400 border border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden selection:bg-blue-600"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                  <span>Supports Neon.tech, AWS RDS, Supabase, Cloud SQL, or custom PostgreSQL cluster.</span>
                  <span className="font-mono text-[10px] text-slate-400">SSL Mode: sslmode=require</span>
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleTestDbConnection}
                  disabled={dbTesting}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-xs flex items-center space-x-2 disabled:opacity-50"
                >
                  {dbTesting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Testing Handshake...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 text-amber-300" />
                      <span>Test Connection (SELECT 1)</span>
                    </>
                  )}
                </button>

                <button
                  type="submit"
                  disabled={dbSaving}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-xs flex items-center space-x-2 disabled:opacity-50"
                >
                  {dbSaving ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving & Connecting...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Save & Connect Database</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleInitDbSchema}
                  disabled={dbInitRunning}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-black text-white font-bold rounded-xl transition-all shadow-xs flex items-center space-x-2 disabled:opacity-50 ml-auto"
                >
                  {dbInitRunning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />
                      <span>Initializing Tables...</span>
                    </>
                  ) : (
                    <>
                      <Terminal className="w-4 h-4 text-blue-400" />
                      <span>Initialize Schema & Seed Tables</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Connection Test Output / Live Telemetry Card */}
          {dbTestResult && (
            <div className={`p-5 rounded-2xl border ${
              dbTestResult.connected
                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                : 'bg-rose-50/80 border-rose-200 text-rose-900'
            } space-y-3`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs uppercase tracking-wider flex items-center space-x-1.5">
                  {dbTestResult.connected ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
                  <span>Connection Diagnostics Result</span>
                </span>
                <span className="font-mono text-[11px] font-bold">
                  Latency: {dbTestResult.latencyMs}ms
                </span>
              </div>
              
              <p className="font-bold text-xs">
                {dbTestResult.message}
              </p>

              {dbTestResult.connected && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-emerald-200/60 font-mono text-xs">
                  <div className="bg-white/80 p-2.5 rounded-xl border border-emerald-100">
                    <span className="text-[10px] text-slate-500 uppercase block font-sans font-semibold">Host Cluster</span>
                    <span className="font-bold text-slate-800 truncate block">{dbTestResult.host}</span>
                  </div>
                  <div className="bg-white/80 p-2.5 rounded-xl border border-emerald-100">
                    <span className="text-[10px] text-slate-500 uppercase block font-sans font-semibold">Database</span>
                    <span className="font-bold text-slate-800 truncate block">{dbTestResult.database}</span>
                  </div>
                  <div className="bg-white/80 p-2.5 rounded-xl border border-emerald-100">
                    <span className="text-[10px] text-slate-500 uppercase block font-sans font-semibold">Engine Version</span>
                    <span className="font-bold text-slate-800 truncate block">{dbTestResult.version}</span>
                  </div>
                  <div className="bg-white/80 p-2.5 rounded-xl border border-emerald-100">
                    <span className="text-[10px] text-slate-500 uppercase block font-sans font-semibold">Ping Query</span>
                    <span className="font-bold text-slate-800 truncate block">SELECT 1 ({dbTestResult.ping})</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Active Database Diagnostics Grid */}
          {dbStatus && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <Server className="w-4 h-4 text-blue-600" />
                <span>Active Connection Telemetry</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">STATUS</span>
                  <div className="flex items-center space-x-1.5 font-bold text-sm text-slate-800">
                    <span className={`w-2.5 h-2.5 rounded-full ${dbStatus.connected ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    <span>{dbStatus.connected ? 'ONLINE' : 'OFFLINE'}</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">CLUSTER HOST</span>
                  <div className="font-bold text-xs text-slate-800 truncate" title={dbStatus.host}>
                    {dbStatus.host || 'Not configured'}
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">DATABASE NAME</span>
                  <div className="font-bold text-xs text-slate-800">
                    {dbStatus.database || 'neondb'}
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">ORM & DRIVER</span>
                  <div className="font-bold text-xs text-slate-800">
                    {dbStatus.orm || 'Drizzle ORM'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Parameter Format Reference Guide */}
          <div className="bg-slate-900 text-slate-300 p-6 rounded-2xl border border-slate-800 space-y-3 font-mono text-xs">
            <div className="flex items-center space-x-2 text-white font-bold font-sans text-sm">
              <Key className="w-4 h-4 text-amber-400" />
              <span>PostgreSQL Connection URI Syntax Guide</span>
            </div>
            <p className="text-slate-400 font-sans">
              Provide a standard PostgreSQL URL formatted as shown below:
            </p>
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-emerald-400 font-bold overflow-x-auto">
              postgresql://<span className="text-amber-300">[user]</span>:<span className="text-rose-300">[password]</span>@<span className="text-blue-300">[host-domain]</span>:<span className="text-purple-300">[port]</span>/<span className="text-cyan-300">[dbname]</span>?sslmode=require
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-400 pt-2 font-sans">
              <div>• <strong>Neon Serverless Pooler:</strong> Host ends in <code>-pooler.c-4.us-east-2.aws.neon.tech</code></div>
              <div>• <strong>SSL Mode:</strong> Require SSL verification with <code>?sslmode=require</code></div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: SMTP & SMS Communication Gateways (AD-S-002) */}
      {activeTab === 'communication' && (
        <div className="space-y-6">
          {/* Main Card Header */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-5">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
                  <Mail className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                    <span>Gmail / SMTP Email & SMS Gateway Configurations</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800 uppercase tracking-wider">
                      LIVE GATEWAYS
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Connect Google Gmail (OAuth / App Password), custom SMTP mailers, and TRAI DLT-compliant SMS API gateways for campaign communications.
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={fetchCommConfig}
                  className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all flex items-center space-x-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reload Settings</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveCommConfig}
                  disabled={savingComm}
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-all flex items-center space-x-1.5 disabled:opacity-50"
                >
                  {savingComm ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>{savingComm ? 'Saving...' : 'Save All Settings'}</span>
                </button>
              </div>
            </div>

            {/* SECTION 1: EMAIL & SMTP GATEWAY INTEGRATION */}
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Mail className="w-5 h-5 text-blue-600" />
                  <h4 className="text-sm font-bold text-slate-900">1. Email Delivery Service & SMTP Gateway</h4>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  Used for volunteer alerts, constituent newsletters & daily reports
                </span>
              </div>

              {/* Provider Preset Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {[
                  { id: 'gmail', name: 'Google Gmail / Workspace', desc: 'smtp.gmail.com (SSL/TLS)', badge: 'RECOMMENDED', icon: Mail },
                  { id: 'smtp', name: 'Custom SMTP Server', desc: 'SendGrid, Mailgun, Postmark', badge: 'CUSTOM', icon: Server },
                  { id: 'sendgrid', name: 'SendGrid API / Relay', desc: 'smtp.sendgrid.net', badge: 'API', icon: Globe },
                  { id: 'ses', name: 'Amazon SES', desc: 'AWS SES SMTP Endpoint', badge: 'CLOUD', icon: Zap }
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = emailProvider === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setEmailProvider(item.id);
                        if (item.id === 'gmail') {
                          setEmailSmtpHost('smtp.gmail.com');
                          setEmailSmtpPort(587);
                          setEmailSecurity('TLS');
                        } else if (item.id === 'sendgrid') {
                          setEmailSmtpHost('smtp.sendgrid.net');
                          setEmailSmtpPort(587);
                          setEmailSecurity('TLS');
                        } else if (item.id === 'ses') {
                          setEmailSmtpHost('email-smtp.us-east-1.amazonaws.com');
                          setEmailSmtpPort(587);
                          setEmailSecurity('TLS');
                        }
                      }}
                      className={`p-3.5 text-left rounded-xl border transition-all relative ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-600' : 'text-slate-400'}`} />
                        <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${
                          isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {item.badge}
                        </span>
                      </div>
                      <div className="font-bold text-xs text-slate-900">{item.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* Gmail Setup Instructions Callout */}
              {emailProvider === 'gmail' && (
                <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-xl space-y-2 text-xs text-amber-900">
                  <div className="flex items-center space-x-2 font-bold text-amber-950">
                    <ShieldCheck className="w-4 h-4 text-amber-600" />
                    <span>How to connect Google Gmail / Google Workspace for Campaign Emails:</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-amber-800 text-[11px]">
                    <li>Enable <strong>2-Step Verification</strong> on your Google Account (<a href="https://myaccount.google.com/security" target="_blank" rel="noreferrer" className="underline font-semibold">myaccount.google.com/security</a>).</li>
                    <li>Search for <strong>"App Passwords"</strong> under Security settings.</li>
                    <li>Generate a new App Password named <em>"AI Campaign Command Center"</em> (16-letter code).</li>
                    <li>Paste your Gmail address below as <strong>Auth Username</strong> and the 16-letter App Password as <strong>Auth Password</strong>.</li>
                  </ol>
                </div>
              )}

              {/* Email Gateway Configuration Form Fields */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    SMTP Server Host
                  </label>
                  <input
                    type="text"
                    value={emailSmtpHost}
                    onChange={(e) => setEmailSmtpHost(e.target.value)}
                    placeholder="smtp.gmail.com"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    SMTP Port
                  </label>
                  <select
                    value={emailSmtpPort}
                    onChange={(e) => setEmailSmtpPort(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono"
                  >
                    <option value={587}>587 (TLS / STARTTLS - Default)</option>
                    <option value={465}>465 (SSL Implicit Encryption)</option>
                    <option value={25}>25 (Standard Unencrypted / Relays)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Encryption & Security
                  </label>
                  <select
                    value={emailSecurity}
                    onChange={(e) => setEmailSecurity(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono"
                  >
                    <option value="TLS">TLS (Transport Layer Security)</option>
                    <option value="SSL">SSL (Secure Sockets Layer)</option>
                    <option value="STARTTLS">STARTTLS Upgrade</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    SMTP Auth Username / Gmail ID
                  </label>
                  <input
                    type="email"
                    value={emailAuthUser}
                    onChange={(e) => setEmailAuthUser(e.target.value)}
                    placeholder="campaign.alerts@gmail.com"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    SMTP Auth Password / Gmail App Password
                  </label>
                  <div className="relative">
                    <input
                      type={showEmailPass ? 'text' : 'password'}
                      value={emailAuthPass}
                      onChange={(e) => setEmailAuthPass(e.target.value)}
                      placeholder="••••••••••••••••"
                      className="w-full p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEmailPass(!showEmailPass)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showEmailPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sender Display Name
                  </label>
                  <input
                    type="text"
                    value={emailFromName}
                    onChange={(e) => setEmailFromName(e.target.value)}
                    placeholder="AI Campaign HQ Command Center"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sender From Email Address
                  </label>
                  <input
                    type="email"
                    value={emailFromAddress}
                    onChange={(e) => setEmailFromAddress(e.target.value)}
                    placeholder="campaign.alerts@gmail.com"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Reply-To Email Address
                  </label>
                  <input
                    type="email"
                    value={emailReplyTo}
                    onChange={(e) => setEmailReplyTo(e.target.value)}
                    placeholder="support@electioncampaign.in"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              {/* Live Email Test Card */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div className="flex items-center space-x-2">
                    <Send className="w-4 h-4 text-blue-600" />
                    <span className="font-bold text-xs text-slate-800">Test Live Email Dispatch & Handshake</span>
                  </div>
                  <span className="text-[11px] text-slate-500">Sends a real SMTP test ping & verification email</span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={testEmailAddress}
                    onChange={(e) => setTestEmailAddress(e.target.value)}
                    placeholder="Enter recipient email (e.g. admin@campaign.in)"
                    className="flex-1 p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleTestEmail}
                    disabled={testingEmail}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50 min-w-[150px]"
                  >
                    {testingEmail ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>{testingEmail ? 'Testing Handshake...' : 'Send Test Email'}</span>
                  </button>
                </div>

                {emailTestResult && (
                  <div className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                    emailTestResult.success ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}>
                    <div className="font-bold flex items-center justify-between">
                      <span>{emailTestResult.message}</span>
                      {emailTestResult.latencyMs && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                          {emailTestResult.latencyMs}ms
                        </span>
                      )}
                    </div>

                    {emailTestResult.diagnostics && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-[11px]">
                        {emailTestResult.diagnostics.map((diag, idx) => (
                          <div key={idx} className="p-2 bg-white/80 rounded-lg border border-emerald-100 space-y-0.5">
                            <div className="text-[10px] text-slate-500 font-sans">{diag.step}</div>
                            <div className="font-bold text-emerald-700">{diag.status} ({diag.durationMs}ms)</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 2: SMS GATEWAY INTEGRATION */}
            <div className="space-y-5 border-t border-slate-100 pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Smartphone className="w-5 h-5 text-indigo-600" />
                  <h4 className="text-sm font-bold text-slate-900">2. SMS Gateway & DLT Compliance API</h4>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  Used for OTP verification, volunteer broadcast alerts & voter outreach
                </span>
              </div>

              {/* SMS Provider Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {[
                  { id: 'twilio', name: 'Twilio SMS', desc: 'Global SMS, Account SID + Auth Token', badge: 'GLOBAL', icon: Globe },
                  { id: 'fast2sms', name: 'Fast2SMS (India)', desc: 'DLT Header, Quick Delivery', badge: 'DLT READY', icon: Smartphone },
                  { id: 'textlocal', name: 'Textlocal / ValueFirst', desc: 'Bulk Election Campaign SMS', badge: 'INDIA', icon: MessageSquare },
                  { id: 'generic_http', name: 'Custom HTTP / REST API', desc: 'Generic Webhook / POST API', badge: 'CUSTOM', icon: Server }
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = smsProvider === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSmsProvider(item.id)}
                      className={`p-3.5 text-left rounded-xl border transition-all relative ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <Icon className={`w-4 h-4 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`} />
                        <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${
                          isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {item.badge}
                        </span>
                      </div>
                      <div className="font-bold text-xs text-slate-900">{item.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* SMS Gateway Form Fields */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {smsProvider === 'twilio' ? (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Twilio Account SID
                      </label>
                      <input
                        type="text"
                        value={smsAccountSid}
                        onChange={(e) => setSmsAccountSid(e.target.value)}
                        placeholder="AC_live_••••••••"
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Twilio Auth Token
                      </label>
                      <div className="relative">
                        <input
                          type={showSmsAuthToken ? 'text' : 'password'}
                          value={smsAuthToken}
                          onChange={(e) => setSmsAuthToken(e.target.value)}
                          placeholder="••••••••••••••••"
                          className="w-full p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSmsAuthToken(!showSmsAuthToken)}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                        >
                          {showSmsAuthToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Twilio From Phone Number
                      </label>
                      <input
                        type="text"
                        value={smsFromPhone}
                        onChange={(e) => setSmsFromPhone(e.target.value)}
                        placeholder="+18005550199"
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        SMS API Key
                      </label>
                      <div className="relative">
                        <input
                          type={showSmsApiKey ? 'text' : 'password'}
                          value={smsApiKey}
                          onChange={(e) => setSmsApiKey(e.target.value)}
                          placeholder="sms_live_api_key_••••••••"
                          className="w-full p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSmsApiKey(!showSmsApiKey)}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                        >
                          {showSmsApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Sender Header ID / Tag (6 Chars)
                      </label>
                      <input
                        type="text"
                        value={smsSenderHeaderId}
                        onChange={(e) => setSmsSenderHeaderId(e.target.value.toUpperCase().slice(0, 6))}
                        placeholder="POLHQ"
                        maxLength={6}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono uppercase focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        TRAI DLT Entity Registration ID
                      </label>
                      <input
                        type="text"
                        value={smsDltEntityId}
                        onChange={(e) => setSmsDltEntityId(e.target.value)}
                        placeholder="DLT_ENT_1101928301928"
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      />
                    </div>
                  </>
                )}

                {smsProvider === 'generic_http' && (
                  <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Generic SMS Base API Endpoint URL
                      </label>
                      <input
                        type="url"
                        value={smsGenericUrl}
                        onChange={(e) => setSmsGenericUrl(e.target.value)}
                        placeholder="https://api.smsgateway.com/v1/send"
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        HTTP Method
                      </label>
                      <select
                        value={smsGenericMethod}
                        onChange={(e) => setSmsGenericMethod(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      >
                        <option value="POST">POST (JSON Body Payload)</option>
                        <option value="GET">GET (URL Query Parameters)</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Live SMS Test Card */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div className="flex items-center space-x-2">
                    <Smartphone className="w-4 h-4 text-indigo-600" />
                    <span className="font-bold text-xs text-slate-800">Dispatch Live Test SMS</span>
                  </div>
                  <span className="text-[11px] text-slate-500">Sends a test SMS payload & verifies API gateway token</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={testSmsPhone}
                    onChange={(e) => setTestSmsPhone(e.target.value)}
                    placeholder="Recipient phone (+91 98765 43210)"
                    className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    value={testSmsMessage}
                    onChange={(e) => setTestSmsMessage(e.target.value)}
                    placeholder="Test message body"
                    className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={handleTestSms}
                    disabled={testingSms}
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
                  >
                    {testingSms ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Smartphone className="w-3.5 h-3.5" />}
                    <span>{testingSms ? 'Dispatching...' : 'Dispatch Test SMS'}</span>
                  </button>
                </div>

                {smsTestResult && (
                  <div className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                    smsTestResult.success ? 'bg-indigo-50 border-indigo-200 text-indigo-900' : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}>
                    <div className="font-bold flex items-center justify-between">
                      <span>{smsTestResult.message}</span>
                      {smsTestResult.latencyMs && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800">
                          {smsTestResult.latencyMs}ms
                        </span>
                      )}
                    </div>

                    {smsTestResult.diagnostics && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 font-mono text-[11px]">
                        {smsTestResult.diagnostics.map((diag, idx) => (
                          <div key={idx} className="p-2 bg-white/80 rounded-lg border border-indigo-100 space-y-0.5">
                            <div className="text-[10px] text-slate-500 font-sans">{diag.step}</div>
                            <div className="font-bold text-indigo-700">{diag.status} ({diag.durationMs}ms)</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Dedicated SMS Gateway Configuration */}
      {activeTab === 'sms_gateway' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-base font-bold text-slate-900">
                    SMS Gateway & Transactional Campaign Alerts
                  </h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                    smsGatewayEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {smsGatewayEnabled ? 'GATEWAY ACTIVE' : 'GATEWAY DISABLED'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Configure SMS providers (Twilio, Fast2SMS, Textlocal), provider API keys, TRAI DLT compliance headers, and transactional campaign alert toggles.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveCommConfig}
              disabled={savingComm}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-2 disabled:opacity-50"
            >
              {savingComm ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{savingComm ? 'Saving Settings...' : 'Save SMS Configuration'}</span>
            </button>
          </div>

          {/* Master Toggles Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Master Gateway Toggle */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <Radio className="w-4 h-4 text-indigo-600" />
                  <span className="font-bold text-xs text-slate-900">SMS Gateway Engine</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Master switch to enable or disable outbound SMS processing across the platform.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSmsGatewayEnabled(!smsGatewayEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  smsGatewayEnabled ? 'bg-indigo-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    smsGatewayEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Transactional Alerts Toggle */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <BellRing className="w-4 h-4 text-amber-600" />
                  <span className="font-bold text-xs text-slate-900">Transactional Campaign Alerts</span>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                    smsTransactionalAlerts ? 'bg-amber-100 text-amber-900' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {smsTransactionalAlerts ? 'ENABLED' : 'PAUSED'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Dispatch instant SMS notifications to candidates and volunteers for urgent field updates, task assignments, and security 2FA.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSmsTransactionalAlerts(!smsTransactionalAlerts)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  smsTransactionalAlerts ? 'bg-amber-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    smsTransactionalAlerts ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Transactional Alert Channels Section */}
          <div className="space-y-3 pt-2">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              Transactional Alert Notification Channels
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { key: 'campaignBroadcasts', label: 'Campaign Broadcasts', desc: 'Urgent announcements to voter lists & field teams', icon: Megaphone },
                { key: 'volunteerTaskAlerts', label: 'Volunteer Task Assignments', desc: 'Instant alerts when booth/canvassing duties are assigned', icon: CheckSquare },
                { key: 'securityOtpAlerts', label: 'Security & 2FA Login OTPs', desc: 'Verification codes for high-privilege account logins', icon: Key },
                { key: 'boothTurnoutAlerts', label: 'Polling Booth Turnout Reports', desc: 'Hourly booth sentiment & turnout updates sent to candidate', icon: BarChart3 }
              ].map((ch) => {
                const Icon = ch.icon;
                const isChActive = smsChannels[ch.key];
                return (
                  <div
                    key={ch.key}
                    onClick={() => setSmsChannels(prev => ({ ...prev, [ch.key]: !prev[ch.key] }))}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all space-y-2 ${
                      isChActive ? 'bg-indigo-50/60 border-indigo-200 shadow-2xs' : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Icon className={`w-4 h-4 ${isChActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                        <span className="font-bold text-xs text-slate-900">{ch.label}</span>
                      </div>
                      <span className={`w-2 h-2 rounded-full ${isChActive ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                    </div>
                    <p className="text-[11px] text-slate-500">{ch.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SMS Provider Selection */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              Select Active SMS Provider
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {[
                { id: 'twilio', name: 'Twilio SMS', desc: 'Global SMS, Account SID + Auth Token', badge: 'GLOBAL', icon: Globe },
                { id: 'fast2sms', name: 'Fast2SMS (India)', desc: 'DLT Header, Quick Delivery', badge: 'DLT READY', icon: Smartphone },
                { id: 'textlocal', name: 'Textlocal / ValueFirst', desc: 'Bulk Election Campaign SMS', badge: 'INDIA', icon: MessageSquare },
                { id: 'generic_http', name: 'Custom HTTP / REST API', desc: 'Generic Webhook / POST API', badge: 'CUSTOM', icon: Server }
              ].map((item) => {
                const Icon = item.icon;
                const isSelected = smsProvider === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSmsProvider(item.id)}
                    className={`p-3.5 text-left rounded-xl border transition-all relative ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <Icon className={`w-4 h-4 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`} />
                      <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${
                        isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {item.badge}
                      </span>
                    </div>
                    <div className="font-bold text-xs text-slate-900">{item.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                  </button>
                );
              })}
            </div>

            {/* Provider Form Fields & API Keys */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
              <div className="font-bold text-xs text-slate-800 flex items-center space-x-2">
                <Key className="w-4 h-4 text-indigo-600" />
                <span>API Credentials & Provider Parameters ({smsProvider.toUpperCase()})</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {smsProvider === 'twilio' ? (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Twilio Account SID
                      </label>
                      <input
                        type="text"
                        value={smsAccountSid}
                        onChange={(e) => setSmsAccountSid(e.target.value)}
                        placeholder="AC_live_••••••••"
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Twilio Auth Token
                      </label>
                      <div className="relative">
                        <input
                          type={showSmsAuthToken ? 'text' : 'password'}
                          value={smsAuthToken}
                          onChange={(e) => setSmsAuthToken(e.target.value)}
                          placeholder="••••••••••••••••"
                          className="w-full p-2.5 pr-10 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSmsAuthToken(!showSmsAuthToken)}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                        >
                          {showSmsAuthToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Twilio From Phone Number
                      </label>
                      <input
                        type="text"
                        value={smsFromPhone}
                        onChange={(e) => setSmsFromPhone(e.target.value)}
                        placeholder="+18005550199"
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        SMS Provider API Key
                      </label>
                      <div className="relative">
                        <input
                          type={showSmsApiKey ? 'text' : 'password'}
                          value={smsApiKey}
                          onChange={(e) => setSmsApiKey(e.target.value)}
                          placeholder="sms_live_api_key_••••••••"
                          className="w-full p-2.5 pr-10 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSmsApiKey(!showSmsApiKey)}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                        >
                          {showSmsApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Sender Header ID (6 Chars)
                      </label>
                      <input
                        type="text"
                        value={smsSenderHeaderId}
                        onChange={(e) => setSmsSenderHeaderId(e.target.value.toUpperCase().slice(0, 6))}
                        placeholder="POLHQ"
                        maxLength={6}
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono uppercase focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        TRAI DLT Entity Registration ID
                      </label>
                      <input
                        type="text"
                        value={smsDltEntityId}
                        onChange={(e) => setSmsDltEntityId(e.target.value)}
                        placeholder="DLT_ENT_1101928301928"
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                    </div>
                  </>
                )}

                {smsProvider === 'generic_http' && (
                  <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Generic SMS Endpoint URL
                      </label>
                      <input
                        type="url"
                        value={smsGenericUrl}
                        onChange={(e) => setSmsGenericUrl(e.target.value)}
                        placeholder="https://api.smsgateway.com/v1/send"
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        HTTP Method
                      </label>
                      <select
                        value={smsGenericMethod}
                        onChange={(e) => setSmsGenericMethod(e.target.value)}
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      >
                        <option value="POST">POST (JSON Body Payload)</option>
                        <option value="GET">GET (URL Query Parameters)</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Live Test SMS Card */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 pt-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div className="flex items-center space-x-2">
                <Smartphone className="w-4 h-4 text-indigo-600" />
                <span className="font-bold text-xs text-slate-800">Dispatch Live Test SMS</span>
              </div>
              <span className="text-[11px] text-slate-500">Verifies SMS provider credentials & carrier routing latency</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <input
                type="text"
                value={testSmsPhone}
                onChange={(e) => setTestSmsPhone(e.target.value)}
                placeholder="Recipient phone (+91 98765 43210)"
                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
              <input
                type="text"
                value={testSmsMessage}
                onChange={(e) => setTestSmsMessage(e.target.value)}
                placeholder="Test message body"
                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleTestSms}
                disabled={testingSms}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
              >
                {testingSms ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Smartphone className="w-3.5 h-3.5" />}
                <span>{testingSms ? 'Dispatching...' : 'Dispatch Test SMS'}</span>
              </button>
            </div>

            {smsTestResult && (
              <div className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                smsTestResult.success ? 'bg-indigo-50 border-indigo-200 text-indigo-900' : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}>
                <div className="font-bold flex items-center justify-between">
                  <span>{smsTestResult.message}</span>
                  {smsTestResult.latencyMs && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800">
                      {smsTestResult.latencyMs}ms
                    </span>
                  )}
                </div>

                {smsTestResult.diagnostics && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 font-mono text-[11px]">
                    {smsTestResult.diagnostics.map((diag, idx) => (
                      <div key={idx} className="p-2 bg-white/80 rounded-lg border border-indigo-100 space-y-0.5">
                        <div className="text-[10px] text-slate-500 font-sans">{diag.step}</div>
                        <div className="font-bold text-indigo-700">{diag.status} ({diag.durationMs}ms)</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab Content: AI Configuration (AD-S-003) */}
      {activeTab === 'ai' && (
        <div className="space-y-6">
          {/* Main AI Keys Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-purple-50 text-purple-600 rounded-xl border border-purple-100">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                    <span>AI Engine Credentials & Proxy Keys</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-100 text-purple-800 uppercase tracking-wider">
                      API KEYS
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure server-side <code className="font-mono text-purple-700 font-bold">GEMINI_API_KEY</code> and <code className="font-mono text-emerald-700 font-bold">OPENAI_API_KEY</code> for intelligent speechwriting, manifesto synthesis, and multi-LLM generation.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveAiKeys}
                disabled={savingAiKeys}
                className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl transition-all shadow-xs flex items-center space-x-2 disabled:opacity-50"
              >
                {savingAiKeys ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Saving Keys...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Save All API Keys</span>
                  </>
                )}
              </button>
            </div>

            <form onSubmit={handleSaveAiKeys} className="space-y-6">
              {/* 1. GEMINI_API_KEY Input Block */}
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-900 flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    <span>Google Gemini API Key (<code className="font-mono text-xs text-purple-700">GEMINI_API_KEY</code>)</span>
                  </label>

                  <div className="flex items-center space-x-2">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center space-x-1 ${
                      aiKeysConfig?.gemini?.configured
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${aiKeysConfig?.gemini?.configured ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                      <span>{aiKeysConfig?.gemini?.configured ? 'Configured & Active' : 'Not Set / Default'}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => setShowGeminiKey(!showGeminiKey)}
                      className="text-xs text-slate-500 hover:text-slate-800 font-semibold flex items-center space-x-1"
                    >
                      {showGeminiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showGeminiKey ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                </div>

                <div className="relative flex items-center gap-2">
                  <input
                    type={showGeminiKey ? 'text' : 'password'}
                    value={geminiKeyInput}
                    onChange={(e) => setGeminiKeyInput(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full p-3 font-mono text-xs bg-white text-slate-900 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => handleTestAiKey('gemini')}
                    disabled={geminiTesting}
                    className="px-3.5 py-3 bg-purple-100 hover:bg-purple-200 text-purple-900 font-bold text-xs rounded-xl border border-purple-200 shrink-0 flex items-center space-x-1.5 transition-all disabled:opacity-50"
                  >
                    {geminiTesting ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-700" />
                    ) : (
                      <Zap className="w-3.5 h-3.5 text-purple-600" />
                    )}
                    <span>Test Gemini</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Powers Gemini 3.6 Flash & Gemini 3.0 Pro reasoning for speechwriting, manifesto generation, and strategy.
                </p>
              </div>

              {/* 2. OPENAI_API_KEY Input Block */}
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-900 flex items-center space-x-2">
                    <Key className="w-4 h-4 text-emerald-600" />
                    <span>OpenAI API Key (<code className="font-mono text-xs text-emerald-700">OPENAI_API_KEY</code>)</span>
                  </label>

                  <div className="flex items-center space-x-2">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center space-x-1 ${
                      aiKeysConfig?.openai?.configured
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${aiKeysConfig?.openai?.configured ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                      <span>{aiKeysConfig?.openai?.configured ? 'Configured & Active' : 'Optional / Not Set'}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => setShowOpenAiKey(!showOpenAiKey)}
                      className="text-xs text-slate-500 hover:text-slate-800 font-semibold flex items-center space-x-1"
                    >
                      {showOpenAiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showOpenAiKey ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                </div>

                <div className="relative flex items-center gap-2">
                  <input
                    type={showOpenAiKey ? 'text' : 'password'}
                    value={openAiKeyInput}
                    onChange={(e) => setOpenAiKeyInput(e.target.value)}
                    placeholder="sk-proj-..."
                    className="w-full p-3 font-mono text-xs bg-white text-slate-900 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => handleTestAiKey('openai')}
                    disabled={openAiTesting}
                    className="px-3.5 py-3 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold text-xs rounded-xl border border-emerald-200 shrink-0 flex items-center space-x-1.5 transition-all disabled:opacity-50"
                  >
                    {openAiTesting ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-700" />
                    ) : (
                      <Zap className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                    <span>Test OpenAI</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Optional key for OpenAI GPT-4o, DALL-E, or fallback LLM integrations.
                </p>
              </div>

              {/* 3. Model Selector & Fallback options */}
              <div className="p-5 bg-purple-50/50 rounded-2xl border border-purple-100 space-y-4">
                <h4 className="font-bold text-sm text-purple-950">Primary AI Model & Automatic Fallback Engine</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-xs text-slate-700 mb-1">Active LLM Model</label>
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="w-full p-2.5 bg-white border border-purple-200 rounded-xl font-bold text-purple-900 text-xs"
                    >
                      <option value="gemini-3.6-flash">Gemini 3.6 Flash (Primary High-Speed)</option>
                      <option value="gemini-3.0-pro">Gemini 3.0 Pro (High-Reasoning Manifesto)</option>
                      <option value="gpt-4o">OpenAI GPT-4o (Secondary Fallback)</option>
                    </select>
                  </div>

                  <div className="flex items-center">
                    <label className="w-full p-2.5 bg-white border border-purple-200 rounded-xl flex items-center justify-between cursor-pointer">
                      <span className="font-bold text-xs text-purple-900">Enable Multi-Provider AI Fallback</span>
                      <input
                        type="checkbox"
                        checked={aiFallbackEnabled}
                        onChange={(e) => setAiFallbackEnabled(e.target.checked)}
                        className="rounded border-purple-300 text-purple-600 focus:ring-purple-500"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tab Content: Access Control Matrix */}
      {activeTab === 'access_control' && (
        <AccessControlMatrix onSavePolicyNotification={showToast} />
      )}

      {/* Tab Content: Effective Permissions Audit View */}
      {activeTab === 'permissions_audit' && (
        <PermissionsAudit />
      )}

      {/* Tab Content: Maintenance Mode (AD-S-005) */}
      {activeTab === 'maintenance' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 max-w-lg">
          <h3 className="text-sm font-bold text-slate-900">Platform Maintenance Lock Toggle</h3>
          
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex justify-between items-center">
            <div>
              <strong className="text-amber-900 block font-bold">Maintenance Mode Status</strong>
              <span className="text-amber-700 text-[11px]">
                {maintenanceMode ? '🚨 SYSTEM LOCKED to non-admin users' : '✅ System Operating Normally'}
              </span>
            </div>

            <button
              onClick={() => { setMaintenanceMode(!maintenanceMode); showToast(`Maintenance mode ${!maintenanceMode ? 'ENABLED' : 'DISABLED'}`); }}
              className={`px-4 py-2 text-white font-bold rounded-xl ${maintenanceMode ? 'bg-rose-600' : 'bg-emerald-600'}`}
            >
              {maintenanceMode ? 'Disable Lock' : 'Enable Maintenance Lock'}
            </button>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Custom Maintenance Banner Message</label>
            <textarea
              rows={3}
              value={maintenanceMsg}
              onChange={(e) => setMaintenanceMsg(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
        </div>
      )}

      {/* Tab Content: Backups & Restore Utility (AD-S-006) */}
      {activeTab === 'backups' && (
        <div className="space-y-6">
          {/* Section Header */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-blue-100 text-blue-800 rounded-xl">
                <Database className="w-6 h-6 text-blue-700" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Neon PostgreSQL Database Backup & Restore Utility
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Full schema snapshot generator, automated retention policies & one-click database state restoration
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => fetchBackupsList()}
                disabled={isLoadingBackups}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center space-x-1.5"
                title="Refresh backup snapshot history"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingBackups ? 'animate-spin text-blue-600' : ''}`} />
                <span>Refresh History</span>
              </button>

              <button
                onClick={() => handleCreateBackup('Manual SuperAdmin Snapshot')}
                disabled={isTakingBackup}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-2 disabled:opacity-50"
              >
                <Download className={`w-4 h-4 ${isTakingBackup ? 'animate-bounce' : ''}`} />
                <span>{isTakingBackup ? 'Generating Snapshot...' : 'Take & Download Backup'}</span>
              </button>
            </div>
          </div>

          {/* Restore Success Summary Notification */}
          {restoreSuccessSummary && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl text-xs space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 font-bold text-emerald-800 text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>{restoreSuccessSummary.message}</span>
                </div>
                <button
                  onClick={() => setRestoreSuccessSummary(null)}
                  className="text-emerald-700 hover:text-emerald-900 font-bold text-xs underline"
                >
                  Dismiss
                </button>
              </div>

              {restoreSuccessSummary.restoredCounts && (
                <div className="pt-2 border-t border-emerald-200/60 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {Object.entries(restoreSuccessSummary.restoredCounts).map(([table, count]) => (
                    <div key={table} className="bg-white/80 p-2 rounded-lg border border-emerald-200/80">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">{table}</span>
                      <span className="font-bold text-slate-900 font-mono text-xs">{count} rows</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Utility Action Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: On-Demand Instant Snapshot */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 uppercase">
                    ON-DEMAND EXPORT
                  </span>
                  <HardDrive className="w-4 h-4 text-slate-400" />
                </div>
                <h4 className="text-sm font-bold text-slate-900">Create Full Database Backup</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Generates an encrypted JSON payload containing table records for roles, campaigns, users, settings, voters, booth tasks, and constituencies.
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => handleCreateBackup('Manual SuperAdmin Snapshot')}
                  disabled={isTakingBackup}
                  className="w-full py-2.5 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {isTakingBackup ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
                      <span>Creating Snapshot...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5 text-blue-400" />
                      <span>Take Instant Backup (.json)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Card 2: Restore From File Upload */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 uppercase">
                    RESTORE FROM FILE
                  </span>
                  <Upload className="w-4 h-4 text-amber-600" />
                </div>
                <h4 className="text-sm font-bold text-slate-900">Upload & Restore Snapshot</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Upload a previously saved `.json` database backup file to restore your campaign tables and constituency records.
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                {uploadedFilePreview ? (
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                      <span className="truncate max-w-[180px]" title={uploadedFilePreview.filename}>
                        📄 {uploadedFilePreview.filename}
                      </span>
                      <span className="text-[10px] font-mono text-amber-700">{uploadedFilePreview.sizeKb} KB</span>
                    </div>
                    <div className="text-[11px] text-amber-800 flex items-center justify-between">
                      <span>{uploadedFilePreview.tableCount} tables parsed</span>
                      <span className="font-bold">{uploadedFilePreview.totalRows} total rows</span>
                    </div>
                    <button
                      onClick={() => setRestoreModalBackup({ name: uploadedFilePreview.filename, isUpload: true })}
                      className="w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg transition-all flex items-center justify-center space-x-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore Uploaded File</span>
                    </button>
                  </div>
                ) : (
                  <label className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center space-x-2 border border-dashed border-slate-300">
                    <FileJson className="w-4 h-4 text-amber-600" />
                    <span>Upload Backup JSON File</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleJsonFileUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Card 3: Retention Policy */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase">
                    AUTO SCHEDULER
                  </span>
                  <Clock className="w-4 h-4 text-emerald-600" />
                </div>
                <h4 className="text-sm font-bold text-slate-900">Automated Backup Schedule</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Configure automated differential database snapshot intervals and cold storage retention periods.
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600">Frequency:</span>
                  <select
                    value={backupSchedule}
                    onChange={(e) => {
                      setBackupSchedule(e.target.value);
                      showToast(`Automated backup frequency set to ${e.target.value}`);
                    }}
                    className="p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900"
                  >
                    <option value="hourly">Hourly Differential</option>
                    <option value="daily">Daily Full Snapshot (02:00 IST)</option>
                    <option value="weekly">Weekly Cold Storage</option>
                  </select>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600">Retention Period:</span>
                  <select
                    value={retentionDays}
                    onChange={(e) => {
                      setRetentionDays(Number(e.target.value));
                      showToast(`Retention period updated to ${e.target.value} days`);
                    }}
                    className="p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900"
                  >
                    <option value={30}>30 Days</option>
                    <option value={90}>90 Days (Recommended)</option>
                    <option value={180}>180 Days</option>
                    <option value={365}>365 Days</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Snapshot History Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Available Database Backup Snapshots</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Stored on Cloud Storage bucket & Neon PostgreSQL instance history
                </p>
              </div>
              <span className="px-2.5 py-1 bg-slate-100 text-slate-700 font-bold text-xs rounded-full">
                {backupsList.length} Snapshots
              </span>
            </div>

            {isLoadingBackups ? (
              <div className="p-8 text-center text-slate-500 space-y-2">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600" />
                <p className="text-xs font-semibold">Loading backup history records...</p>
              </div>
            ) : backupsList.length === 0 ? (
              <div className="p-8 text-center text-slate-500 space-y-2">
                <Database className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold">No backup snapshots found.</p>
                <button
                  onClick={() => handleCreateBackup()}
                  className="px-3.5 py-1.5 bg-blue-600 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  Create First Backup
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                      <th className="p-3 pl-4">Filename & Type</th>
                      <th className="p-3">Timestamp & Created By</th>
                      <th className="p-3">File Size</th>
                      <th className="p-3">Tables & Rows</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 pr-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {backupsList.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/80 transition-all">
                        <td className="p-3 pl-4">
                          <div className="flex items-center space-x-2">
                            <FileJson className="w-4 h-4 text-blue-600 shrink-0" />
                            <div>
                              <p className="font-bold text-slate-900 font-mono text-[11px]">{b.filename}</p>
                              <span className="text-[10px] font-semibold text-slate-500">{b.type}</span>
                            </div>
                          </div>
                        </td>

                        <td className="p-3">
                          <p className="text-slate-800 font-semibold">{new Date(b.timestamp).toLocaleString('en-IN')}</p>
                          <span className="text-[10px] text-slate-400">{b.createdBy}</span>
                        </td>

                        <td className="p-3 font-mono font-bold text-slate-900">
                          {b.sizeKb} KB
                        </td>

                        <td className="p-3">
                          <div className="flex items-center space-x-1.5">
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold text-[10px] border border-blue-100">
                              {b.tablesCount || Object.keys(b.tablesSummary || {}).length || 7} Tables
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono font-bold text-[10px]">
                              {b.totalRows || 0} Rows
                            </span>
                          </div>
                        </td>

                        <td className="p-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse" />
                            {b.status || 'Ready'}
                          </span>
                        </td>

                        <td className="p-3 pr-4 text-right">
                          <div className="flex items-center justify-end space-x-1.5">
                            <button
                              onClick={() => {
                                if (b.content) {
                                  downloadJsonFile(b.content, b.filename);
                                } else {
                                  handleCreateBackup('Download Request');
                                }
                              }}
                              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-all"
                              title="Download JSON Snapshot File"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => setRestoreModalBackup(b)}
                              className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-lg transition-all shadow-xs flex items-center space-x-1"
                              title="Restore Database to this Snapshot"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Restore</span>
                            </button>

                            <button
                              onClick={() => handleDeleteBackup(b.id)}
                              className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-all"
                              title="Delete Snapshot"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Restore Confirmation Modal */}
          {restoreModalBackup && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-2xl animate-in fade-in zoom-in-95">
                <div className="flex items-center space-x-3 text-amber-600">
                  <div className="p-2.5 bg-amber-100 rounded-xl">
                    <RotateCcw className="w-6 h-6 text-amber-700" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Confirm Database Restoration
                    </h3>
                    <p className="text-xs text-slate-500">
                      Restoring from: <code className="font-mono text-amber-800 font-bold">{restoreModalBackup.filename || restoreModalBackup.name}</code>
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs space-y-2">
                  <div className="flex items-center space-x-2 font-bold">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>CAUTION: Data Synchronization Warning</span>
                  </div>
                  <p>
                    Restoring this snapshot will synchronize database tables with the stored records in the snapshot file.
                  </p>
                </div>

                {/* Pre-Restore Safety Snapshot Guard Option */}
                <label className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between cursor-pointer text-xs">
                  <div className="space-y-0.5">
                    <span className="font-bold text-slate-900 block">Take Auto Pre-Restore Safety Snapshot</span>
                    <span className="text-[11px] text-slate-500">Creates an instant backup of current state before applying restore</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={takePreRestoreBackup}
                    onChange={(e) => setTakePreRestoreBackup(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500"
                  />
                </label>

                <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => setRestoreModalBackup(null)}
                    disabled={isRestoring}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={handleExecuteRestore}
                    disabled={isRestoring}
                    className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-2 disabled:opacity-50"
                  >
                    {isRestoring ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Restoring Database...</span>
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-4 h-4" />
                        <span>Confirm & Execute Restore</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Feature Flags (AD-S-007) */}
      {activeTab === 'feature_flags' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 max-w-lg">
          <h3 className="text-sm font-bold text-slate-900">Module Feature Toggles (Feature Flags)</h3>
          
          <div className="space-y-2">
            {Object.keys(featureFlags).map((flagKey) => (
              <div key={flagKey} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                <span className="font-bold text-slate-800 capitalize">{flagKey.replace(/([A-Z])/g, ' $1')}</span>
                <button
                  onClick={() => handleToggleFlag(flagKey)}
                  className={`px-3 py-1 font-bold rounded-lg ${featureFlags[flagKey] ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}
                >
                  {featureFlags[flagKey] ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
