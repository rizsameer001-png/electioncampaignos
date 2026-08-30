import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';

// Web Audio API Sound Synthesizer for Toasts
const playToastSound = (type = 'success', isMuted = false) => {
  if (isMuted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (type === 'success' || type === 'import-success' || type === 'backup-success') {
      // Cheerful ascending chord (C5 -> E5 -> G5)
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.07);
        gain.gain.setValueAtTime(0.08, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.35);
      });
    } else if (type === 'error') {
      // Low dual error tone
      [311.13, 293.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.1);
        gain.gain.setValueAtTime(0.12, now + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.1);
        osc.stop(now + i * 0.1 + 0.3);
      });
    } else if (type === 'warning') {
      // Quick alert pip
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'complete') {
      // Bright finishing chime
      [659.25, 1046.50].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0.1, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.4);
      });
    }
  } catch {
    // Ignore audio context errors if blocked by browser policy
  }
};

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [toastHistory, setToastHistory] = useState([]);
  const [isMuted, setIsMuted] = useState(() => {
    try {
      return localStorage.getItem('vms_toasts_muted') === 'true';
    } catch {
      return false;
    }
  });

  const toggleSound = useCallback(() => {
    setIsMuted(prev => {
      const next = !prev;
      try {
        localStorage.setItem('vms_toasts_muted', String(next));
      } catch {}
      return next;
    });
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const clearAllToasts = useCallback(() => {
    setToasts([]);
  }, []);

  const showToast = useCallback((toastOptions) => {
    const id = toastOptions.id || `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const type = toastOptions.type || 'info';
    const duration = toastOptions.duration !== undefined ? toastOptions.duration : (type === 'progress' ? 0 : 5000);

    const newToast = {
      id,
      type,
      title: toastOptions.title || '',
      message: toastOptions.message || '',
      meta: toastOptions.meta || {},
      progress: toastOptions.progress !== undefined ? toastOptions.progress : 0,
      stage: toastOptions.stage || '',
      duration,
      action: toastOptions.action || null,
      secondaryAction: toastOptions.secondaryAction || null,
      createdAt: new Date().toISOString(),
      timestamp: Date.now()
    };

    setToasts(prev => {
      // Replace existing toast if id matches (useful for progress updates)
      const existingIdx = prev.findIndex(t => t.id === id);
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = { ...next[existingIdx], ...newToast };
        return next;
      }
      // Limit to 5 simultaneous active toasts
      return [newToast, ...prev.slice(0, 4)];
    });

    // Save to history log
    setToastHistory(prev => [newToast, ...prev.slice(0, 49)]);

    // Play chime for newly created non-progress toasts
    if (type !== 'progress') {
      playToastSound(type, isMuted);
    }

    return id;
  }, [isMuted]);

  // Convenience methods
  const showSuccess = useCallback((title, message, options = {}) => {
    return showToast({ type: 'success', title, message, ...options });
  }, [showToast]);

  const showError = useCallback((title, message, options = {}) => {
    return showToast({ type: 'error', title, message, duration: 7000, ...options });
  }, [showToast]);

  const showInfo = useCallback((title, message, options = {}) => {
    return showToast({ type: 'info', title, message, ...options });
  }, [showToast]);

  const showWarning = useCallback((title, message, options = {}) => {
    return showToast({ type: 'warning', title, message, duration: 6000, ...options });
  }, [showToast]);

  /**
   * Rich Import Success Toast (for CSV/Excel uploads)
   */
  const showImportSuccess = useCallback(({
    fileName = 'electorate_data.xlsx',
    fileType = 'Excel',
    total = 0,
    saved = 0,
    updated = 0,
    autoBackupName = null,
    durationMs = null,
    onViewRecords = null
  }) => {
    return showToast({
      type: 'import-success',
      title: 'Spreadsheet Import Completed Successfully',
      message: `Processed ${total.toLocaleString()} elector records from "${fileName}".`,
      duration: 8000,
      meta: {
        fileName,
        fileType,
        total,
        saved,
        updated,
        autoBackupName,
        durationMs
      },
      action: onViewRecords ? {
        label: 'View Imported Electorate',
        onClick: onViewRecords
      } : null
    });
  }, [showToast]);

  /**
   * Rich Data Backup Success Toast (for Date-stamped snapshots)
   */
  const showBackupSuccess = useCallback(({
    fileName = 'Backup_Voters.xlsx',
    format = 'xlsx',
    totalRecords = 0,
    scope = 'All',
    backupDate = new Date().toISOString().slice(0, 10),
    onDownloadAgain = null,
    onViewArchives = null
  }) => {
    return showToast({
      type: 'backup-success',
      title: 'Date-Stamped Backup Snapshot Created',
      message: `Archived ${totalRecords.toLocaleString()} voter records for scope "${scope}".`,
      duration: 8000,
      meta: {
        fileName,
        format,
        totalRecords,
        scope,
        backupDate
      },
      action: onDownloadAgain ? {
        label: 'Download Again',
        onClick: onDownloadAgain
      } : null,
      secondaryAction: onViewArchives ? {
        label: 'View Archives',
        onClick: onViewArchives
      } : null
    });
  }, [showToast]);

  /**
   * Long-running Progress Toast API
   */
  const startProgressToast = useCallback(({
    id = `prog-${Date.now()}`,
    title = 'Processing...',
    stage = 'Initializing...',
    initialProgress = 5,
    cancelable = false,
    onCancel = null
  }) => {
    return showToast({
      id,
      type: 'progress',
      title,
      stage,
      progress: initialProgress,
      duration: 0, // Stay open until completed
      meta: { cancelable, onCancel }
    });
  }, [showToast]);

  const updateProgressToast = useCallback((id, { progress, stage, detail, title }) => {
    setToasts(prev => prev.map(t => {
      if (t.id === id) {
        return {
          ...t,
          progress: progress !== undefined ? Math.min(100, Math.max(0, progress)) : t.progress,
          stage: stage !== undefined ? stage : t.stage,
          message: detail !== undefined ? detail : t.message,
          title: title !== undefined ? title : t.title
        };
      }
      return t;
    }));
  }, []);

  const completeProgressToast = useCallback((id, {
    title = 'Process Completed',
    message = 'All tasks completed successfully.',
    type = 'success',
    duration = 6000,
    meta = {},
    action = null
  }) => {
    playToastSound('complete', isMuted);
    setToasts(prev => prev.map(t => {
      if (t.id === id) {
        return {
          ...t,
          type,
          title,
          message,
          progress: 100,
          stage: 'Complete',
          duration,
          meta: { ...t.meta, ...meta },
          action
        };
      }
      return t;
    }));
  }, [isMuted]);

  // Global event listener so external modules/utilities can trigger toasts via window event
  useEffect(() => {
    const handleCustomToastEvent = (e) => {
      if (e.detail) {
        showToast(e.detail);
      }
    };
    window.addEventListener('vms-show-toast', handleCustomToastEvent);
    return () => window.removeEventListener('vms-show-toast', handleCustomToastEvent);
  }, [showToast]);

  const value = {
    toasts,
    toastHistory,
    isMuted,
    toggleSound,
    showToast,
    showSuccess,
    showError,
    showInfo,
    showWarning,
    showImportSuccess,
    showBackupSuccess,
    startProgressToast,
    updateProgressToast,
    completeProgressToast,
    dismissToast,
    clearAllToasts
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // Return fallback dummy functions if used outside provider to prevent crashes
    return {
      toasts: [],
      toastHistory: [],
      isMuted: false,
      toggleSound: () => {},
      showToast: (opts) => {
        try {
          window.dispatchEvent(new CustomEvent('vms-show-toast', { detail: opts }));
        } catch {}
      },
      showSuccess: (title, message) => {
        try {
          window.dispatchEvent(new CustomEvent('vms-show-toast', { detail: { type: 'success', title, message } }));
        } catch {}
      },
      showError: (title, message) => {
        try {
          window.dispatchEvent(new CustomEvent('vms-show-toast', { detail: { type: 'error', title, message } }));
        } catch {}
      },
      showInfo: (title, message) => {
        try {
          window.dispatchEvent(new CustomEvent('vms-show-toast', { detail: { type: 'info', title, message } }));
        } catch {}
      },
      showWarning: (title, message) => {
        try {
          window.dispatchEvent(new CustomEvent('vms-show-toast', { detail: { type: 'warning', title, message } }));
        } catch {}
      },
      showImportSuccess: (opts) => {
        try {
          window.dispatchEvent(new CustomEvent('vms-show-toast', { detail: { type: 'import-success', ...opts } }));
        } catch {}
      },
      showBackupSuccess: (opts) => {
        try {
          window.dispatchEvent(new CustomEvent('vms-show-toast', { detail: { type: 'backup-success', ...opts } }));
        } catch {}
      },
      startProgressToast: () => 'fallback-id',
      updateProgressToast: () => {},
      completeProgressToast: () => {},
      dismissToast: () => {},
      clearAllToasts: () => {}
    };
  }
  return context;
}
