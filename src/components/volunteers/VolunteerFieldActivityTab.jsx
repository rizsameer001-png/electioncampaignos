// src/components/volunteers/VolunteerFieldActivityTab.jsx

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Navigation,
  MapPin,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Link2,
  Loader2,
  Clock,
  Camera,
  FileText,
  Trash2,
  RotateCcw,
  Radio,
  Pause,
  Play,
  Square,
  Search,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  X,
  ShieldCheck,
  LocateFixed,
  Upload,
  PlusCircle,
  ClipboardList
} from 'lucide-react';
import {
  getFieldActivitiesPage,
  getVolunteerGpsTrackingStatus,
  updateVolunteerGpsConsent,
  sendVolunteerLiveGpsPing
} from '../../services/volunteerDashboardService.js';
import {
  getMediaConfigStatus,
  validateFieldActivityEvidenceFile,
  uploadAndVerifyFieldActivityEvidence
} from '../../services/cloudinaryService.js';
import {
  getDeviceBatteryStatus,
  logCanvassInteraction,
  fetchCanvassLogs
} from '../../services/gpsTrackingService.js';
import DoorKnockCanvassModal from '../gps/DoorKnockCanvassModal.jsx';

const FIELD_ACTIVITY_TYPES = [
  { id: 'door-to-door', label: 'Door-to-Door Visit' },
  { id: 'voter-contact', label: 'Voter Contact' },
  { id: 'booth-mobilization', label: 'Booth Mobilization' },
  { id: 'public-meeting', label: 'Public Meeting' },
  { id: 'grievance-collection', label: 'Grievance Collection' },
  { id: 'leaflet-distribution', label: 'Leaflet / Material Distribution' },
  { id: 'booth-coordination', label: 'Booth Coordination' }
];

const EMPTY_LOGS_TEXT = 'No recent field activity logs recorded yet. Use the form above to record field activity.';

function makeClientRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `fa_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function formatShortDateTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatBytes(bytes) {
  const num = Number(bytes || 0);
  if (!num) return '—';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export const VolunteerFieldActivityTab = ({
  profile = null,
  activities = [],
  tasks = [],
  onRecordActivity,
  currentLocation = 'Assigned Ward / Booth Territory'
}) => {
  const safeTasks = Array.isArray(tasks) ? tasks : [];

  // Resolved identity & territory state
  const [volunteerScope, setVolunteerScope] = useState(null);

  // Form state
  const [selectedType, setSelectedType] = useState('Door-to-Door Visit');
  const [notes, setNotes] = useState('');
  const [locationName, setLocationName] = useState(currentLocation);
  const [relatedTaskKey, setRelatedTaskKey] = useState('');
  const [evidenceUrlInput, setEvidenceUrlInput] = useState('');
  const [clientRequestId, setClientRequestId] = useState(makeClientRequestId);

  // One-time GPS capture state
  const [gpsCapture, setGpsCapture] = useState({
    latitude: null,
    longitude: null,
    accuracy: null,
    capturedAt: null,
    error: null,
    isCapturing: false
  });

  // Cloudinary config + multi-file upload state
  const [mediaConfig, setMediaConfig] = useState({
    checked: false,
    configured: false,
    missing: [],
    maxImageBytes: 10 * 1024 * 1024,
    maxPdfBytes: 15 * 1024 * 1024
  });
  const [evidenceQueue, setEvidenceQueue] = useState([]);
  const fileInputRef = useRef(null);

  // Submit feedback
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  // Live consent-based GPS sharing state
  const [trackingState, setTrackingState] = useState(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState(null);
  const watchIdRef = useRef(null);
  const lastPingSentAtRef = useRef(0);

  // Paginated, filterable field activity logs state
  const [logFilters, setLogFilters] = useState({
    page: 1,
    limit: 10,
    type: 'all',
    taskLink: 'all',
    gpsStatus: 'all',
    dateFrom: '',
    dateTo: '',
    q: ''
  });
  const [logsData, setLogsData] = useState({
    activities: Array.isArray(activities) ? activities : [],
    pagination: { page: 1, limit: 10, total: Array.isArray(activities) ? activities.length : 0, totalPages: 1 },
    summary: { totalLogs: 0, gpsCapturedCount: 0, evidenceCount: 0, linkedTaskCount: 0 },
    loading: false,
    error: null
  });
  const [selectedActivityModal, setSelectedActivityModal] = useState(null);

  // Door Knock & Voter Sentiment modal + persisted logs state
  const [canvassModalOpen, setCanvassModalOpen] = useState(false);
  const [isSubmittingCanvass, setIsSubmittingCanvass] = useState(false);
  const [canvassError, setCanvassError] = useState(null);
  const [canvassSuccessMessage, setCanvassSuccessMessage] = useState(null);
  const [canvassLogs, setCanvassLogs] = useState([]);
  const [canvassLogsLoading, setCanvassLogsLoading] = useState(false);
  const [canvassForm, setCanvassForm] = useState({
    voterName: '',
    houseNo: '',
    address: '',
    sentiment: 'Supporter',
    feedbackNotes: '',
    issuesNoted: []
  });

  useEffect(() => {
    setLocationName((prev) => (!prev || prev === 'Assigned Ward / Booth Territory' ? currentLocation : prev));
  }, [currentLocation]);

  // Load media configuration status and consent tracking state
  useEffect(() => {
    let cancelled = false;
    getMediaConfigStatus()
      .then((res) => {
        if (!cancelled) {
          setMediaConfig({
            checked: true,
            configured: Boolean(res.configured),
            missing: Array.isArray(res.missing) ? res.missing : [],
            maxImageBytes: res.maxImageBytes || 10 * 1024 * 1024,
            maxPdfBytes: res.maxPdfBytes || 15 * 1024 * 1024
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMediaConfig((prev) => ({ ...prev, checked: true, configured: false }));
        }
      });

    getVolunteerGpsTrackingStatus()
      .then((trk) => {
        if (!cancelled && trk) {
          setTrackingState(trk);
          setConsentChecked(Boolean(trk.consentGranted ?? trk.consentAccepted));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // Load paginated & filtered activity logs
  const loadActivitiesPage = useCallback(async (overrideFilters = null) => {
    const activeFilters = overrideFilters || logFilters;
    setLogsData((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await getFieldActivitiesPage(activeFilters);
      setLogsData({
        activities: res.activities,
        pagination: res.pagination,
        summary: res.summary,
        loading: false,
        error: null
      });
      if (res.volunteerScope) {
        setVolunteerScope(res.volunteerScope);
      }
    } catch (err) {
      setLogsData((prev) => ({
        ...prev,
        loading: false,
        error: err?.message || 'Unable to load field activity logs.'
      }));
    }
  }, [logFilters]);

  useEffect(() => {
    loadActivitiesPage(logFilters);
  }, [logFilters, loadActivitiesPage]);

  const loadDoorstepLogs = useCallback(async () => {
    setCanvassLogsLoading(true);
    try {
      const rows = await fetchCanvassLogs();
      setCanvassLogs(Array.isArray(rows) ? rows : []);
    } catch (_) {
      setCanvassLogs([]);
    } finally {
      setCanvassLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDoorstepLogs();
  }, [loadDoorstepLogs]);

  // Clear geolocation watchPosition on unmount or whenever sharing stops/pauses
  const stopBrowserWatch = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    const canWatch =
      trackingState?.consentSchemaReady !== false &&
      Boolean(trackingState?.consentGranted ?? trackingState?.consentAccepted) &&
      trackingState?.trackingState === 'active';

    if (!canWatch) {
      stopBrowserWatch();
      return undefined;
    }
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setTrackingError('Browser geolocation is unavailable on this device.');
      return undefined;
    }

    const pushPing = async (position) => {
      const now = Date.now();
      if (now - lastPingSentAtRef.current < 12000) return;
      lastPingSentAtRef.current = now;

      const lat = Number(position.coords.latitude.toFixed(6));
      const lng = Number(position.coords.longitude.toFixed(6));
      const acc = position.coords.accuracy ? Number(position.coords.accuracy.toFixed(1)) : null;
      const speedKmh = position.coords.speed && position.coords.speed > 0 ? Number((position.coords.speed * 3.6).toFixed(1)) : 0;

      let batteryLevel = null;
      try {
        const bat = await getDeviceBatteryStatus();
        if (bat.supported && typeof bat.level === 'number') {
          batteryLevel = bat.level;
        }
      } catch (_) {}

      try {
        const updated = await sendVolunteerLiveGpsPing({
          latitude: lat,
          longitude: lng,
          accuracy: acc,
          speedKmh,
          batteryLevel,
          activityStatus: 'Active Canvassing',
          capturedAt: new Date(position.timestamp || Date.now()).toISOString()
        });
        if (updated) {
          setTrackingState(updated);
          setTrackingError(null);
        }
      } catch (err) {
        if (
          err?.code === 'TRACKING_NOT_ACTIVE' ||
          err?.code === 'CONSENT_REQUIRED' ||
          err?.code === 'CONSENT_SCHEMA_MIGRATION_REQUIRED'
        ) {
          stopBrowserWatch();
          setTrackingError(err?.message || 'Live GPS sharing stopped.');
          getVolunteerGpsTrackingStatus()
            .then((s) => {
              if (s) {
                setTrackingState(s);
                setConsentChecked(Boolean(s.consentGranted ?? s.consentAccepted));
              }
            })
            .catch(() => {});
        } else {
          setTrackingError(err?.message || 'Unable to transmit GPS ping.');
        }
      }
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        pushPing(pos);
      },
      (err) => {
        if (err?.code === 1) {
          setTrackingError('Location permission denied. Live sharing paused.');
          stopBrowserWatch();
        } else if (err?.code === 2) {
          setTrackingError('GPS position temporarily unavailable.');
        } else if (err?.code === 3) {
          setTrackingError('GPS signal timed out while refreshing live position.');
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );

    return () => {
      stopBrowserWatch();
    };
  }, [trackingState?.trackingState, trackingState?.consentGranted, trackingState?.consentSchemaReady, stopBrowserWatch]);

  // Consent action handler
  const handleTrackingAction = async (action) => {
    setTrackingError(null);
    if ((action === 'start' || action === 'grant') && !consentChecked) {
      setTrackingError('Please accept the GPS location sharing consent notice first.');
      return;
    }
    setTrackingLoading(true);
    try {
      const isStopping = action === 'stop' || action === 'withdraw';
      const sendConsentFlag = isStopping ? false : (action === 'start' || action === 'grant' ? true : consentChecked);
      const updated = await updateVolunteerGpsConsent(action, sendConsentFlag);
      setTrackingState(updated);
      if (isStopping) {
        setConsentChecked(false);
        stopBrowserWatch();
      } else if (updated) {
        setConsentChecked(Boolean(updated.consentGranted ?? updated.consentAccepted));
      }

      if (
        (action === 'start' || action === 'resume') &&
        updated?.consentSchemaReady !== false &&
        Boolean(updated?.consentGranted) &&
        updated?.trackingState === 'active'
      ) {
        lastPingSentAtRef.current = 0;
        if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              const lat = Number(pos.coords.latitude.toFixed(6));
              const lng = Number(pos.coords.longitude.toFixed(6));
              const acc = pos.coords.accuracy ? Number(pos.coords.accuracy.toFixed(1)) : null;
              try {
                const pinged = await sendVolunteerLiveGpsPing({
                  latitude: lat,
                  longitude: lng,
                  accuracy: acc,
                  activityStatus: 'Active Canvassing',
                  capturedAt: new Date(pos.timestamp || Date.now()).toISOString()
                });
                if (pinged) setTrackingState(pinged);
              } catch (pingErr) {
                setTrackingError(pingErr?.message || 'Unable to transmit initial GPS ping.');
              }
            },
            () => {},
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
          );
        }
      }
    } catch (err) {
      setTrackingError(err?.message || 'Failed to update live location sharing state.');
    } finally {
      setTrackingLoading(false);
    }
  };

  // One-time device GPS capture handler
  const handleCaptureGps = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsCapture((prev) => ({
        ...prev,
        isCapturing: false,
        error: 'Geolocation is not supported in this browser. Enter your location name manually.'
      }));
      return;
    }

    setGpsCapture((prev) => ({ ...prev, isCapturing: true, error: null }));

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const acc = pos.coords.accuracy !== undefined && pos.coords.accuracy !== null
          ? Number(pos.coords.accuracy.toFixed(1))
          : null;
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || (Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001)) {
          setGpsCapture({
            latitude: null,
            longitude: null,
            accuracy: null,
            capturedAt: null,
            error: 'Device returned invalid (0, 0) coordinates. Move outdoors and retry GPS capture.',
            isCapturing: false
          });
          return;
        }
        setGpsCapture({
          latitude: lat,
          longitude: lng,
          accuracy: acc,
          capturedAt: new Date(pos.timestamp || Date.now()).toISOString(),
          error: null,
          isCapturing: false
        });
      },
      (err) => {
        let msg = 'Device GPS unavailable. Please enter your location name manually.';
        if (err?.code === 1) {
          msg = 'Location permission was denied. Allow browser location access in site settings and click Retry GPS.';
        } else if (err?.code === 2) {
          msg = 'GPS position unavailable. Check device location services or move outdoors and retry.';
        } else if (err?.code === 3) {
          msg = 'GPS signal acquisition timed out. Try again outdoors for a satellite fix.';
        } else if (err?.message) {
          msg = err.message;
        }
        setGpsCapture((prev) => ({
          ...prev,
          isCapturing: false,
          error: msg
        }));
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleClearGps = () => {
    setGpsCapture({
      latitude: null,
      longitude: null,
      accuracy: null,
      capturedAt: null,
      error: null,
      isCapturing: false
    });
  };

  // Evidence multi-file upload helpers
  const uploadSingleEvidenceItem = async (itemId, file) => {
    setEvidenceQueue((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, status: 'uploading', progress: 5, error: null } : item
      )
    );
    try {
      const verified = await uploadAndVerifyFieldActivityEvidence(file, {
        onProgress: (pct) => {
          setEvidenceQueue((prev) =>
            prev.map((item) => (item.id === itemId ? { ...item, progress: pct } : item))
          );
        }
      });
      setEvidenceQueue((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? { ...item, status: 'uploaded', progress: 100, error: null, verified }
            : item
        )
      );
    } catch (err) {
      setEvidenceQueue((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? { ...item, status: 'failed', progress: 0, error: err?.message || 'Upload failed' }
            : item
        )
      );
    }
  };

  const handleSelectFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const newEntries = files.map((file) => {
      const check = validateFieldActivityEvidenceFile(file);
      const id = `ev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const previewUrl = !check.isPdf && check.valid ? URL.createObjectURL(file) : null;
      return {
        id,
        file,
        name: file.name,
        size: file.size,
        isPdf: Boolean(check.isPdf),
        previewUrl,
        status: check.valid ? 'uploading' : 'failed',
        progress: 0,
        error: check.valid ? null : check.error,
        verified: null,
        valid: check.valid
      };
    });

    setEvidenceQueue((prev) => [...prev, ...newEntries]);
    newEntries.forEach((entry) => {
      if (entry.valid) {
        uploadSingleEvidenceItem(entry.id, entry.file);
      }
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveEvidence = (itemId) => {
    setEvidenceQueue((prev) => {
      const target = prev.find((i) => i.id === itemId);
      if (target?.previewUrl) {
        try { URL.revokeObjectURL(target.previewUrl); } catch (_) {}
      }
      return prev.filter((i) => i.id !== itemId);
    });
  };

  // Form submit handler
  const uploadedEvidence = evidenceQueue.filter((i) => i.status === 'uploaded' && i.verified);
  const hasActiveUploads = evidenceQueue.some((i) => i.status === 'uploading');
  const trimmedNotes = notes.trim();
  const notesValid = trimmedNotes.length >= 5 && trimmedNotes.length <= 2000;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!notesValid) {
      setErrorMessage('Activity notes must be between 5 and 2000 characters.');
      return;
    }
    if (!locationName.trim()) {
      setErrorMessage('Location name is required.');
      return;
    }
    if (hasActiveUploads) {
      setErrorMessage('Please wait for active file uploads to complete before submitting.');
      return;
    }
    if (evidenceUrlInput.trim() && !/^https:\/\//i.test(evidenceUrlInput.trim())) {
      setErrorMessage('Optional evidence URL must start with https://.');
      return;
    }

    setIsSubmitting(true);
    try {
      let relatedTaskId = null;
      let relatedTaskSource = null;
      if (relatedTaskKey) {
        const sepIdx = relatedTaskKey.indexOf('::');
        if (sepIdx > -1) {
          relatedTaskSource = relatedTaskKey.slice(0, sepIdx);
          relatedTaskId = relatedTaskKey.slice(sepIdx + 2);
        }
      }

      const evidenceItems = uploadedEvidence.map((item) => ({
        publicId: item.verified.publicId,
        secureUrl: item.verified.secureUrl,
        resourceType: item.verified.resourceType || (item.isPdf ? 'raw' : 'image'),
        format: item.verified.format,
        bytes: item.verified.bytes || item.size,
        originalFilename: item.verified.originalFilename || item.name
      }));

      const primaryEvidenceUrl =
        evidenceItems[0]?.secureUrl || (evidenceUrlInput.trim() || null);

      const hasCoords = gpsCapture.latitude !== null && gpsCapture.longitude !== null;
      await onRecordActivity({
        type: selectedType,
        notes: trimmedNotes,
        locationName: locationName.trim(),
        location: locationName.trim(),
        latitude: hasCoords ? gpsCapture.latitude : null,
        longitude: hasCoords ? gpsCapture.longitude : null,
        gpsAccuracy: hasCoords ? gpsCapture.accuracy : null,
        evidenceUrl: primaryEvidenceUrl,
        evidenceItems,
        relatedTaskId,
        relatedTaskSource,
        clientRequestId,
        activityTimestamp: new Date().toISOString()
      });

      setSuccessMessage('Field activity recorded and synced to campaign operations.');
      setNotes('');
      setRelatedTaskKey('');
      setEvidenceUrlInput('');
      setEvidenceQueue([]);
      setClientRequestId(makeClientRequestId());
      await loadActivitiesPage({ ...logFilters, page: 1 });
      setLogFilters((prev) => ({ ...prev, page: 1 }));
    } catch (err) {
      if (err?.code === 'DUPLICATE_ACTIVITY_SUBMISSION') {
        setErrorMessage('This field activity was already submitted.');
      } else {
        setErrorMessage(err?.message || 'Failed to log field activity.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Resolved volunteer header details
  const resolvedName = volunteerScope?.name || profile?.name || 'Field Volunteer';
  const resolvedDesignation = volunteerScope?.designation || profile?.designation || 'Field Volunteer';
  const resolvedWard = volunteerScope?.ward || profile?.ward || (profile?.wardNumber ? `Ward #${profile.wardNumber}` : null);
  const resolvedBooth = volunteerScope?.booth || profile?.booth || (profile?.boothNumber ? `Booth #${profile.boothNumber}` : null);
  const resolvedTerritory = [resolvedWard, resolvedBooth].filter(Boolean).join(' • ') || currentLocation;
  
  const rawManager = volunteerScope?.reportingManagerName || profile?.reportingManagerName || profile?.reportingManager || null;
  const resolvedManager = typeof rawManager === 'object' && rawManager !== null
    ? (rawManager.name || rawManager.role || 'Campaign Command')
    : (rawManager || 'Campaign Command');

  const rawCandidate = volunteerScope?.candidateName || profile?.candidate?.name || profile?.candidate || null;
  const resolvedCandidate = typeof rawCandidate === 'object' && rawCandidate !== null
    ? (rawCandidate.name || rawCandidate.party || 'Assigned Campaign')
    : (rawCandidate || 'Assigned Campaign');

  const handleOpenCanvassModal = () => {
    setCanvassError(null);
    setCanvassForm((prev) => ({
      ...prev,
      address: prev.address || resolvedBooth || resolvedWard || currentLocation || ''
    }));
    setCanvassModalOpen(true);
  };

  const handleSaveCanvassLog = async (e) => {
    e?.preventDefault();
    if (isSubmittingCanvass) return;

    setCanvassError(null);
    setCanvassSuccessMessage(null);

    if (!canvassForm.voterName?.trim() && !canvassForm.houseNo?.trim()) {
      setCanvassError('Please enter Voter / Resident Name or House / Door #.');
      return;
    }

    const parsedBoothNum = parseInt(
      String(profile?.boothNumber || volunteerScope?.booth || resolvedBooth || '').replace(/\D/g, ''),
      10
    );
    const liveGpsEligible =
      Boolean(trackingState?.consentGranted) &&
      trackingState?.trackingState === 'active' &&
      gpsCapture.latitude !== null &&
      gpsCapture.longitude !== null;

    const payload = {
      volunteerId: profile?.id || volunteerScope?.id || null,
      volunteerName: resolvedName,
      voterName: canvassForm.voterName.trim(),
      houseNo: canvassForm.houseNo.trim(),
      address: (canvassForm.address || resolvedBooth || resolvedWard || '').trim(),
      wardName: resolvedWard || '',
      boothNumber: Number.isFinite(parsedBoothNum) ? parsedBoothNum : null,
      sentiment: canvassForm.sentiment || 'Supporter',
      issuesNoted: Array.isArray(canvassForm.issuesNoted) ? canvassForm.issuesNoted : [],
      feedbackNotes: canvassForm.feedbackNotes.trim(),
      latitude: liveGpsEligible ? gpsCapture.latitude : null,
      longitude: liveGpsEligible ? gpsCapture.longitude : null
    };

    setIsSubmittingCanvass(true);
    try {
      const res = await logCanvassInteraction(payload);
      if (res?.success) {
        setCanvassModalOpen(false);
        setCanvassSuccessMessage(
          `Doorstep sentiment recorded for ${payload.voterName || payload.houseNo} (${payload.sentiment}).`
        );
        setCanvassForm({
          voterName: '',
          houseNo: '',
          address: resolvedBooth || resolvedWard || '',
          sentiment: 'Supporter',
          feedbackNotes: '',
          issuesNoted: []
        });
        await loadDoorstepLogs();
      } else {
        setCanvassError(res?.error || 'Failed to save doorstep sentiment log.');
      }
    } catch (err) {
      setCanvassError(err?.message || 'Failed to save doorstep sentiment log.');
    } finally {
      setIsSubmittingCanvass(false);
    }
  };

  const hasActiveFilters =
    logFilters.type !== 'all' ||
    logFilters.taskLink !== 'all' ||
    logFilters.gpsStatus !== 'all' ||
    Boolean(logFilters.dateFrom) ||
    Boolean(logFilters.dateTo) ||
    Boolean(logFilters.q.trim());

  const resetLogFilters = () => {
    setLogFilters({
      page: 1,
      limit: 10,
      type: 'all',
      taskLink: 'all',
      gpsStatus: 'all',
      dateFrom: '',
      dateTo: '',
      q: ''
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. RESOLVED TERRITORY IDENTITY & CONSENT-BASED LIVE GPS SHARING */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-300">
              Verified Field Assignment
            </div>
            <h2 className="text-lg font-black tracking-tight text-white">
              {resolvedName}
            </h2>
            <p className="text-xs font-semibold text-slate-300">
              {resolvedDesignation}
            </p>
            <div className="pt-2 flex items-start gap-2 text-xs text-slate-200">
              <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span className="font-bold">{resolvedTerritory}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 grid grid-cols-2 gap-3 text-[11px]">
            <div>
              <span className="text-slate-400 block">Candidate</span>
              <span className="font-bold text-slate-100">{resolvedCandidate || 'Assigned Campaign'}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Reporting Manager</span>
              <span className="font-bold text-slate-100">{resolvedManager || 'Campaign Command'}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Radio
                className={`w-4 h-4 ${
                  trackingState?.trackingState === 'active'
                    ? (trackingState?.isStale ? 'text-amber-600' : 'text-emerald-600')
                    : 'text-slate-400'
                }`}
              />
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Consent-Based Live Location Sharing
                </h3>
                <p className="text-[11px] text-slate-500">
                  Opt-in real-time field GPS visibility for your Campaign Manager and Candidate
                </p>
              </div>
            </div>

            <span
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                trackingState?.trackingState === 'active'
                  ? trackingState?.isStale
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : trackingState?.trackingState === 'paused'
                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {trackingState?.statusLabel || 'Stopped'}
            </span>
          </div>

          {trackingState?.consentSchemaReady === false && (
            <div className="p-2.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs font-semibold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>
                Consent tracking schema migration is pending approval. Live GPS sharing remains disabled for privacy protection until migration is applied.
              </span>
            </div>
          )}

          {trackingError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{trackingError}</span>
            </div>
          )}

          {trackingState?.trackingState === 'active' && trackingState?.isStale && (
            <div className="p-2.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Signal is stale (&gt;5 minutes since last GPS ping). Keep this tab open outdoors to refresh.</span>
            </div>
          )}

          {(!trackingState || trackingState.trackingState === 'stopped') && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 rounded text-blue-600 focus:ring-blue-500 w-4 h-4 shrink-0"
              />
              <span>
                I consent to share my real-time device GPS position with my authorized Campaign Manager and Candidate while active in the field. I can pause or withdraw consent at any time.
              </span>
            </label>
          )}

          {Boolean(trackingState?.consentGranted) && trackingState?.latitude !== null && trackingState?.latitude !== undefined && (
            <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-[11px] tabular-nums">
              <div>
                <span className="text-slate-500 block">Coordinates</span>
                <span className="font-mono font-bold text-slate-900">
                  {Number(trackingState.latitude).toFixed(5)}, {Number(trackingState.longitude).toFixed(5)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Accuracy</span>
                <span className="font-bold text-slate-900">
                  {(trackingState.gpsAccuracyMeters ?? trackingState.accuracy) != null
                    ? `±${trackingState.gpsAccuracyMeters ?? trackingState.accuracy}m`
                    : '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Last Ping</span>
                <span className="font-bold text-slate-900">
                  {formatShortDateTime(trackingState.lastPingAt)}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {(!trackingState || trackingState.trackingState === 'stopped') && (
              <>
                <button
                  type="button"
                  disabled={trackingLoading || !trackingState?.consentGranted || trackingState?.consentSchemaReady === false}
                  onClick={() => handleTrackingAction('start')}
                  title={!trackingState?.consentGranted ? 'Grant consent first before starting live sharing.' : ''}
                  className="min-h-[44px] px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>{trackingLoading ? 'Starting...' : 'Start Live Sharing'}</span>
                </button>
                {!trackingState?.consentGranted && (
                  <button
                    type="button"
                    disabled={trackingLoading || !consentChecked || trackingState?.consentSchemaReady === false}
                    onClick={() => handleTrackingAction('grant')}
                    title={trackingState?.consentSchemaReady === false ? 'Consent tracking schema migration approval is pending.' : ''}
                    className="min-h-[44px] px-4 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 border border-slate-300 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span>Grant Consent Only</span>
                  </button>
                )}
                {trackingState?.consentGranted && (
                  <button
                    type="button"
                    disabled={trackingLoading}
                    onClick={() => handleTrackingAction('stop')}
                    className="min-h-[44px] px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-4 h-4" />
                    <span>Withdraw Consent</span>
                  </button>
                )}
              </>
            )}

            {trackingState?.trackingState === 'active' && (
              <>
                <button
                  type="button"
                  disabled={trackingLoading}
                  onClick={() => handleTrackingAction('pause')}
                  className="min-h-[44px] px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                  <span>Pause</span>
                </button>
                <button
                  type="button"
                  disabled={trackingLoading}
                  onClick={() => handleTrackingAction('stop')}
                  className="min-h-[44px] px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="w-4 h-4" />
                  <span>Stop &amp; Withdraw Consent</span>
                </button>
              </>
            )}

            {trackingState?.trackingState === 'paused' && (
              <>
                <button
                  type="button"
                  disabled={trackingLoading || trackingState?.consentSchemaReady === false}
                  onClick={() => handleTrackingAction('resume')}
                  className="min-h-[44px] px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>Resume Sharing</span>
                </button>
                <button
                  type="button"
                  disabled={trackingLoading}
                  onClick={() => handleTrackingAction('stop')}
                  className="min-h-[44px] px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="w-4 h-4" />
                  <span>Stop &amp; Withdraw Consent</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2. RECORD FIELD ACTIVITY FORM */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        <div className="border-b border-slate-100 pb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Navigation className="w-5 h-5 text-blue-600" />
              <span>Record Ground Field Activity</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Log household visits, voter contacts, booth mobilization, or grievance collection with verified GPS and evidence.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCanvassModal}
            className="min-h-[42px] px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Log Door Knock &amp; Voter Sentiment</span>
          </button>
        </div>

        {canvassSuccessMessage && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{canvassSuccessMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setCanvassSuccessMessage(null)}
              className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {successMessage && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* Activity Type Selector */}
          <div>
            <label className="block font-bold text-slate-800 mb-2">
              1. Activity Type *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FIELD_ACTIVITY_TYPES.map((act) => {
                const isSelected = selectedType === act.label;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => setSelectedType(act.label)}
                    className={`min-h-[46px] px-3 py-2.5 rounded-xl border text-left font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    {act.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Standalone vs Assigned Task Link */}
          <div>
            <label className="block font-bold text-slate-800 mb-1 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-blue-600" />
              <span>2. Standalone vs Linked Assigned Task (Optional)</span>
            </label>
            <select
              value={relatedTaskKey}
              onChange={(e) => setRelatedTaskKey(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Standalone Field Activity (Not linked to an assigned task)</option>
              {safeTasks.map((t) => {
                const src = t.source || 'tasks';
                return (
                  <option key={`${src}::${t.id}`} value={`${src}::${t.id}`}>
                    {t.title} ({t.status || 'Assigned'})
                  </option>
                );
              })}
            </select>
            <p className="text-[11px] text-slate-500 mt-1">
              Linking a task associates this field log for campaign audit visibility and does not automatically mark the task completed.
            </p>
          </div>

          {/* Activity Notes */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-800">
                3. Activity Notes & Summary *
              </label>
              <span
                className={`text-[11px] tabular-nums font-bold ${
                  trimmedNotes.length > 0 && !notesValid ? 'text-rose-600' : 'text-slate-400'
                }`}
              >
                {trimmedNotes.length} / 2000 chars
              </span>
            </div>
            <textarea
              required
              rows={3}
              maxLength={2000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Summarize households visited, voter feedback, booth observations, or materials distributed (min 5 characters)..."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden font-medium"
            />
          </div>

          {/* Location Name & Device GPS Capture */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <label className="block font-bold text-slate-800">
                4. Location Name & Device GPS Fix *
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative grow">
                  <input
                    type="text"
                    required
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    placeholder="Ward / Booth / Street landmark"
                    className="w-full min-h-[44px] p-2.5 pl-8 bg-white border border-slate-200 rounded-xl text-slate-800 outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-2.5 top-3" />
                </div>
                <button
                  type="button"
                  onClick={handleCaptureGps}
                  disabled={gpsCapture.isCapturing}
                  className="min-h-[44px] px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shrink-0 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {gpsCapture.isCapturing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LocateFixed className="w-4 h-4" />
                  )}
                  <span>
                    {gpsCapture.isCapturing
                      ? 'Locating...'
                      : gpsCapture.latitude !== null
                      ? 'Retry GPS'
                      : 'Capture Device GPS'}
                  </span>
                </button>
              </div>

              {gpsCapture.error && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-[11px] font-semibold">
                  {gpsCapture.error}
                </div>
              )}

              {gpsCapture.latitude !== null && gpsCapture.longitude !== null && (
                <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-emerald-700 font-bold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span className="font-mono tabular-nums">
                        {gpsCapture.latitude.toFixed(6)}, {gpsCapture.longitude.toFixed(6)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearGps}
                      className="text-[11px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      Clear GPS
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 tabular-nums">
                    <span>
                      Accuracy: <strong>{gpsCapture.accuracy !== null ? `±${gpsCapture.accuracy} m` : 'Reported by device'}</strong>
                    </span>
                    <span>Captured: {formatShortDateTime(gpsCapture.capturedAt)}</span>
                  </div>

                  {gpsCapture.accuracy !== null && gpsCapture.accuracy > 100 && (
                    <div className="p-2 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-[11px] font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Low GPS accuracy (±{Math.round(gpsCapture.accuracy)}m). Move outdoors and tap Retry GPS for better precision.</span>
                    </div>
                  )}

                  {/* Lightweight SVG Coordinate Preview & Map Link */}
                  <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <svg width="36" height="36" viewBox="0 0 36 36" className="rounded-lg bg-slate-900 shrink-0">
                        <circle cx="18" cy="18" r="14" fill="none" stroke="#334155" strokeWidth="1" />
                        <circle cx="18" cy="18" r="7" fill="#3b82f6" fillOpacity="0.25" stroke="#60a5fa" strokeWidth="1" />
                        <circle cx="18" cy="18" r="3" fill="#34d399" />
                      </svg>
                      <span className="text-[11px] text-slate-600 font-medium">Device WGS84 pin verified</span>
                    </div>
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${gpsCapture.latitude}&mlon=${gpsCapture.longitude}#map=17/${gpsCapture.latitude}/${gpsCapture.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800"
                    >
                      <span>Open Map</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* 5. Multiple Evidence Photo / Document Uploader */}
            <div className="space-y-2.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-blue-600" />
                  <span>5. Evidence Photos & Documents (Optional)</span>
                </label>
                <span className="text-[11px] text-slate-500">JPG, PNG, WEBP ≤10MB • PDF ≤15MB</span>
              </div>

              {mediaConfig.checked && !mediaConfig.configured ? (
                <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-[11px] space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Cloud media storage is not configured on this server</span>
                  </div>
                  <p className="text-amber-800">
                    Direct Cloudinary upload requires server environment credentials. You can submit without media or provide a verified HTTPS evidence link below.
                  </p>
                </div>
              ) : (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                    onChange={handleSelectFiles}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={!mediaConfig.checked}
                    className="w-full min-h-[44px] px-4 py-2.5 bg-white hover:bg-blue-50 text-blue-700 border border-dashed border-blue-300 rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Select Photos or PDF Documents</span>
                  </button>
                </div>
              )}

              {/* Evidence Upload Queue */}
              {evidenceQueue.length > 0 && (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {evidenceQueue.map((item) => (
                    <div key={item.id} className="p-2.5 bg-white rounded-xl border border-slate-200 flex items-center gap-2.5">
                      {item.previewUrl ? (
                        <img src={item.previewUrl} alt={item.name} className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-slate-600">
                          <FileText className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-800 truncate">{item.name}</span>
                          <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">{formatBytes(item.size)}</span>
                        </div>
                        {item.status === 'uploading' && (
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-blue-600 h-full transition-all" style={{ width: `${item.progress}%` }} />
                          </div>
                        )}
                        {item.status === 'uploaded' && (
                          <span className="text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Verified on Cloudinary</span>
                          </span>
                        )}
                        {item.status === 'failed' && (
                          <div className="flex items-center justify-between gap-2 text-[11px] text-rose-700">
                            <span className="truncate">{item.error}</span>
                            {item.valid && (
                              <button
                                type="button"
                                onClick={() => uploadSingleEvidenceItem(item.id, item.file)}
                                className="font-bold text-blue-600 hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Retry</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveEvidence(item.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                        title="Remove file"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Optional HTTPS Evidence Link
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={evidenceUrlInput}
                  onChange={(e) => setEvidenceUrlInput(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <span className="text-[11px] text-slate-500">
              {uploadedEvidence.length > 0
                ? `${uploadedEvidence.length} verified evidence file(s) attached`
                : 'No media files required unless requested by manager'}
            </span>
            <button
              type="submit"
              disabled={isSubmitting || hasActiveUploads || !notesValid}
              className="min-h-[46px] px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{isSubmitting ? 'Submitting Activity...' : 'Submit Field Activity'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* 3. PAGINATED, FILTERABLE RECENT FIELD ACTIVITY LOGS */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-black text-slate-900">
              Recent Field Activity Logs ({logsData.pagination.total})
            </h3>
            <p className="text-xs text-slate-500">
              Audit trail of your recorded field activities, GPS locks, and verified evidence
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold tabular-nums">
            <span className="px-2.5 py-1 bg-slate-100 rounded-lg text-slate-700">
              Total: {logsData.summary.totalLogs}
            </span>
            <span className="px-2.5 py-1 bg-emerald-50 rounded-lg text-emerald-700 border border-emerald-200">
              GPS Fixed: {logsData.summary.gpsCapturedCount}
            </span>
            <span className="px-2.5 py-1 bg-blue-50 rounded-lg text-blue-700 border border-blue-200">
              Evidence: {logsData.summary.evidenceCount}
            </span>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={logFilters.q}
              onChange={(e) => setLogFilters((prev) => ({ ...prev, page: 1, q: e.target.value }))}
              placeholder="Search notes, location..."
              className="w-full min-h-[40px] pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={logFilters.type}
            onChange={(e) => setLogFilters((prev) => ({ ...prev, page: 1, type: e.target.value }))}
            className="min-h-[40px] px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-semibold outline-hidden"
          >
            <option value="all">All Types</option>
            {FIELD_ACTIVITY_TYPES.map((t) => (
              <option key={t.id} value={t.label}>{t.label}</option>
            ))}
          </select>

          <select
            value={logFilters.taskLink}
            onChange={(e) => setLogFilters((prev) => ({ ...prev, page: 1, taskLink: e.target.value }))}
            className="min-h-[40px] px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-semibold outline-hidden"
          >
            <option value="all">All Task Links</option>
            <option value="linked">Linked to Task</option>
            <option value="standalone">Standalone</option>
          </select>

          <select
            value={logFilters.gpsStatus}
            onChange={(e) => setLogFilters((prev) => ({ ...prev, page: 1, gpsStatus: e.target.value }))}
            className="min-h-[40px] px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-semibold outline-hidden"
          >
            <option value="all">All GPS States</option>
            <option value="captured">GPS Captured</option>
            <option value="manual">Manual Location Only</option>
          </select>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={logFilters.dateFrom}
              onChange={(e) => setLogFilters((prev) => ({ ...prev, page: 1, dateFrom: e.target.value }))}
              className="w-full min-h-[40px] px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 text-[11px]"
              title="From date"
            />
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetLogFilters}
                className="min-h-[40px] px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl shrink-0 cursor-pointer"
                title="Reset filters"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {logsData.error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold">
            {logsData.error}
          </div>
        )}

        {/* Log List */}
        {logsData.loading ? (
          <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            <span>Loading field activity logs...</span>
          </div>
        ) : logsData.activities.length === 0 ? (
          <div className="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-600 space-y-2">
            <p className="font-semibold">
              {hasActiveFilters
                ? 'No field activity logs matched your active filters.'
                : EMPTY_LOGS_TEXT}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetLogFilters}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-lg cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {logsData.activities.map((act) => {
              const ts = act.activityTimestamp || act.timestamp;
              const loc = act.locationName || act.location || resolvedTerritory;
              const evList = Array.isArray(act.evidenceItems) && act.evidenceItems.length > 0
                ? act.evidenceItems
                : (act.evidenceUrl ? [{ secureUrl: act.evidenceUrl, resourceType: 'image' }] : []);
              const firstThumb = evList.find((ev) => ev.resourceType !== 'raw' && !String(ev.secureUrl || '').toLowerCase().endsWith('.pdf'));

              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => setSelectedActivityModal(act)}
                  className="w-full text-left p-4 bg-slate-50 hover:bg-blue-50/40 rounded-2xl border border-slate-200 hover:border-blue-300 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs cursor-pointer"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 font-extrabold rounded-md text-[11px]">
                        {act.type}
                      </span>
                      {ts && (
                        <span className="text-slate-500 font-medium inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          <span>{formatShortDateTime(ts)}</span>
                        </span>
                      )}
                      {act.relatedTaskId && (
                        <span className="text-[11px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-200">
                          Task: {act.relatedTaskTitle || `#${act.relatedTaskId}`}
                        </span>
                      )}
                      {act.gps ? (
                        <span className="text-emerald-700 font-bold inline-flex items-center gap-1 font-mono tabular-nums">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{act.gps}</span>
                        </span>
                      ) : (
                        <span className="text-slate-500 font-medium">Manual Location</span>
                      )}
                      {evList.length > 0 && (
                        <span className="text-blue-700 font-bold inline-flex items-center gap-1">
                          <Camera className="w-3 h-3" />
                          <span>{evList.length} Evidence</span>
                        </span>
                      )}
                    </div>
                    <p className="text-slate-800 font-medium line-clamp-2">{act.notes}</p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{loc}</span>
                    </p>
                  </div>

                  {firstThumb && (
                    <img
                      src={firstThumb.secureUrl}
                      alt="Activity proof"
                      className="w-14 h-14 rounded-xl object-cover ring-1 ring-slate-200 shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        {logsData.pagination.totalPages > 1 && (
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium tabular-nums">
              Page {logsData.pagination.page} of {logsData.pagination.totalPages} ({logsData.pagination.total} logs)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={logsData.pagination.page <= 1}
                onClick={() => setLogFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-bold flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={logsData.pagination.page >= logsData.pagination.totalPages}
                onClick={() => setLogFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3B. RECENT DOOR KNOCK & VOTER SENTIMENT LOGS */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-indigo-600" />
              <span>Recent Doorstep Sentiment Logs</span>
              <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-full text-xs font-extrabold tabular-nums">
                {canvassLogs.length}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Door knock &amp; voter sentiment interactions recorded for your assigned booth ({resolvedBooth || resolvedTerritory})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenCanvassModal}
              className="min-h-[38px] px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Doorstep Log</span>
            </button>
            <button
              type="button"
              onClick={loadDoorstepLogs}
              disabled={canvassLogsLoading}
              className="min-h-[38px] px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs rounded-xl flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${canvassLogsLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {canvassLogsLoading && canvassLogs.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
            <span>Loading doorstep sentiment logs...</span>
          </div>
        ) : canvassLogs.length === 0 ? (
          <div className="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
            No doorstep voter sentiment logs recorded yet. Click &ldquo;Log Door Knock &amp; Voter Sentiment&rdquo; to submit your first entry.
          </div>
        ) : (
          <div className="space-y-2.5">
            {canvassLogs.map((log, idx) => {
              const sentRaw = String(log.response_type || log.sentiment || 'Supporter');
              const sentLower = sentRaw.toLowerCase();
              const badgeCls = sentLower.includes('supporter')
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : sentLower.includes('opposition')
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-amber-50 text-amber-800 border-amber-200';
              const boothText = log.booth_label || (log.booth_number ? `Booth #${log.booth_number}` : resolvedBooth || 'Assigned Booth');
              const ts = log.activity_timestamp || log.created_at;

              return (
                <div
                  key={log.id || idx}
                  className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-slate-900">{log.voter_name || 'Resident'}</span>
                      <span className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${badgeCls}`}>
                        {sentRaw}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600">{boothText}</span>
                    </div>
                    {log.notes && (
                      <p className="text-slate-600 text-[11px] line-clamp-2">{log.notes}</p>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums shrink-0">
                    {formatShortDateTime(ts)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. ACTIVITY DETAIL MODAL */}
      {selectedActivityModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedActivityModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="space-y-1">
                <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 font-extrabold rounded-md text-[11px] inline-block">
                  {selectedActivityModal.type}
                </span>
                <h4 className="text-base font-black text-slate-900">Field Activity Detail</h4>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  Logged {formatShortDateTime(selectedActivityModal.activityTimestamp || selectedActivityModal.timestamp)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedActivityModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-slate-700">Field Notes</div>
              <p className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-800 whitespace-pre-wrap leading-relaxed">
                {selectedActivityModal.notes}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-700">Location & Territory</div>
                <div className="text-slate-800 font-semibold">
                  {selectedActivityModal.locationName || selectedActivityModal.location || resolvedTerritory}
                </div>
                {selectedActivityModal.wardName && (
                  <div className="text-[11px] text-slate-500">{selectedActivityModal.wardName}</div>
                )}
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-700">GPS Coordinates</div>
                {selectedActivityModal.latitude !== null && selectedActivityModal.latitude !== undefined ? (
                  <>
                    <div className="font-mono font-bold text-emerald-700 tabular-nums">
                      {Number(selectedActivityModal.latitude).toFixed(6)}, {Number(selectedActivityModal.longitude).toFixed(6)}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {selectedActivityModal.gpsAccuracy ? `Accuracy: ±${selectedActivityModal.gpsAccuracy}m` : 'GPS verified'}
                      </span>
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${selectedActivityModal.latitude}&mlon=${selectedActivityModal.longitude}#map=17/${selectedActivityModal.latitude}/${selectedActivityModal.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 font-bold hover:underline inline-flex items-center gap-1"
                      >
                        <span>Map</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </>
                ) : (
                  <div className="text-slate-500">Manual location entry (no GPS fix attached)</div>
                )}
              </div>
            </div>

            {selectedActivityModal.relatedTaskId && (
              <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-200 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase text-indigo-600 block">Linked Assigned Task</span>
                  <span className="font-bold text-indigo-950">
                    {selectedActivityModal.relatedTaskTitle || `Task #${selectedActivityModal.relatedTaskId}`}
                  </span>
                </div>
                <span className="px-2 py-0.5 bg-white rounded text-[11px] font-bold text-indigo-700 border border-indigo-200">
                  {selectedActivityModal.relatedTaskStatus || 'Linked'}
                </span>
              </div>
            )}

            {(() => {
              const items = Array.isArray(selectedActivityModal.evidenceItems) && selectedActivityModal.evidenceItems.length > 0
                ? selectedActivityModal.evidenceItems
                : (selectedActivityModal.evidenceUrl ? [{ secureUrl: selectedActivityModal.evidenceUrl, originalFilename: 'Evidence Attachment' }] : []);
              if (items.length === 0) return null;
              return (
                <div className="space-y-2">
                  <div className="font-bold text-slate-700">Evidence Attachments ({items.length})</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {items.map((ev, idx) => {
                      const isPdf = ev.resourceType === 'raw' || String(ev.secureUrl || '').toLowerCase().endsWith('.pdf');
                      return (
                        <a
                          key={ev.id || idx}
                          href={ev.secureUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2.5 bg-slate-50 hover:bg-blue-50 rounded-xl border border-slate-200 flex items-center gap-2.5"
                        >
                          {!isPdf ? (
                            <img src={ev.secureUrl} alt={ev.originalFilename || 'Evidence'} className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-200" />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                              <FileText className="w-6 h-6" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-slate-900 truncate">
                              {ev.originalFilename || `Evidence #${idx + 1}`}
                            </div>
                            <div className="text-[11px] text-blue-600 font-semibold inline-flex items-center gap-1">
                              <span>Open File</span>
                              <ExternalLink className="w-3 h-3" />
                            </div>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* 5. LOG DOOR KNOCK & VOTER SENTIMENT MODAL */}
      <DoorKnockCanvassModal
        isOpen={canvassModalOpen}
        onClose={() => setCanvassModalOpen(false)}
        canvasserName={resolvedName}
        assignedBoothLabel={resolvedBooth || resolvedWard || ''}
        form={canvassForm}
        onChangeForm={setCanvassForm}
        onSubmit={handleSaveCanvassLog}
        isSubmitting={isSubmittingCanvass}
        errorMessage={canvassError}
      />
    </div>
  );
};
