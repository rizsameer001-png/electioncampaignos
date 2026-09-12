import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
  FileSpreadsheet,
  FileText,
  Archive,
  Download,
  ExternalLink,
  Volume2,
  VolumeX,
  Loader2,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  Database,
  ArrowRight,
  Clock,
  Layers,
  CheckCheck
} from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';

/**
 * Individual Toast Item with auto-dismiss timer bar and hover-pause
 */
function ToastItem({ toast, onDismiss }) {
  const [isHovered, setIsHovered] = useState(false);
  const duration = toast.duration || 5000;
  const [remainingTime, setRemainingTime] = useState(duration);
  const remainingTimeRef = useRef(duration);
  remainingTimeRef.current = remainingTime;

  const isProgress = toast.type === 'progress';
  const hasAutoDismiss = duration > 0 && !isProgress;

  useEffect(() => {
    if (!hasAutoDismiss || isHovered) return;

    const timeoutId = setTimeout(() => {
      onDismiss(toast.id);
    }, remainingTimeRef.current);

    const startTime = Date.now();
    const initialRemaining = remainingTimeRef.current;

    const intervalId = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const current = Math.max(0, initialRemaining - elapsed);
      setRemainingTime(current);
    }, 50);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
    };
  }, [hasAutoDismiss, isHovered, toast.id, onDismiss]);

  const autoDismissPercent = toast.duration > 0 
    ? Math.max(0, Math.min(100, (remainingTime / toast.duration) * 100))
    : 100;

  // Render content based on toast type
  const renderContent = () => {
    switch (toast.type) {
      case 'import-success': {
        const { fileName, fileType, total, saved, updated, autoBackupName, durationMs } = toast.meta || {};
        const isCsv = (fileType && fileType.toLowerCase().includes('csv')) || (fileName && fileName.endsWith('.csv'));
        return (
          <div className="space-y-2.5">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 shrink-0 mt-0.5">
                {isCsv ? <FileText className="w-5 h-5" /> : <FileSpreadsheet className="w-5 h-5" />}
              </div>
              <div className="flex-1 min-w-0 pr-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="text-sm font-bold text-slate-900 leading-tight">
                    {toast.title || 'Spreadsheet Import Complete'}
                  </h4>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {isCsv ? 'CSV 2.0' : 'Excel .xlsx'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {toast.message || `Successfully processed records from "${fileName}".`}
                </p>
              </div>
            </div>

            {/* Metrics Chips */}
            <div className="grid grid-cols-3 gap-1.5 bg-slate-50 p-2 rounded-xl border border-slate-200/80 text-[11px]">
              <div className="text-center bg-white p-1.5 rounded-lg border border-slate-100 shadow-xs">
                <span className="block text-[10px] text-slate-500 font-medium">Total Parsed</span>
                <span className="font-bold text-slate-900 text-xs">{(total || 0).toLocaleString()}</span>
              </div>
              <div className="text-center bg-emerald-50/60 p-1.5 rounded-lg border border-emerald-100 shadow-xs">
                <span className="block text-[10px] text-emerald-700 font-medium">New Saved</span>
                <span className="font-bold text-emerald-800 text-xs">{(saved || 0).toLocaleString()}</span>
              </div>
              <div className="text-center bg-blue-50/60 p-1.5 rounded-lg border border-blue-100 shadow-xs">
                <span className="block text-[10px] text-blue-700 font-medium">Updated</span>
                <span className="font-bold text-blue-800 text-xs">{(updated || 0).toLocaleString()}</span>
              </div>
            </div>

            {/* Auto backup tag if captured */}
            {autoBackupName && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-50/80 border border-indigo-100 rounded-lg text-[11px] text-indigo-800">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="truncate font-medium">
                  Auto-Snapshot: <span className="font-mono text-[10px] font-bold text-indigo-900">{autoBackupName}</span>
                </span>
              </div>
            )}

            {/* Actions */}
            {toast.action && (
              <div className="pt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    toast.action.onClick?.();
                    onDismiss(toast.id);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                >
                  <span>{toast.action.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        );
      }

      case 'backup-success': {
        const { fileName, format, totalRecords, scope, backupDate } = toast.meta || {};
        return (
          <div className="space-y-2.5">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 shrink-0 mt-0.5">
                <Archive className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0 pr-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="text-sm font-bold text-slate-900 leading-tight">
                    {toast.title || 'Date-Stamped Backup Created'}
                  </h4>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-100 text-indigo-800 border border-indigo-200 uppercase">
                    {format || 'xlsx'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {toast.message || `Archived snapshot for scope "${scope || 'All'}".`}
                </p>
              </div>
            </div>

            {/* Metadata Summary Banner */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs">
              <div className="flex items-center gap-2">
                <Database className="w-3.5 h-3.5 text-slate-500" />
                <span className="font-semibold text-slate-800">
                  {(totalRecords || 0).toLocaleString()} <span className="font-normal text-slate-500 text-[11px]">electors</span>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                <Clock className="w-3 h-3" />
                <span>{backupDate || 'Today'}</span>
              </div>
            </div>

            {/* Actions */}
            {(toast.action || toast.secondaryAction) && (
              <div className="pt-1 flex items-center gap-2">
                {toast.action && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.action.onClick?.();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{toast.action.label}</span>
                  </button>
                )}
                {toast.secondaryAction && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.secondaryAction.onClick?.();
                      onDismiss(toast.id);
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                  >
                    <span>{toast.secondaryAction.label}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        );
      }

      case 'progress': {
        const progress = Math.min(100, Math.max(0, toast.progress || 0));
        return (
          <div className="space-y-2.5">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 shrink-0 mt-0.5">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
              <div className="flex-1 min-w-0 pr-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 leading-tight truncate">
                    {toast.title || 'Process in Progress'}
                  </h4>
                  <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                    {Math.round(progress)}%
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5 truncate">
                  {toast.stage || toast.message || 'Processing dataset...'}
                </p>
              </div>
            </div>

            {/* Visual Animated Progress Bar */}
            <div className="space-y-1">
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/80 p-0.5 relative">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500 rounded-full transition-all duration-300 ease-out shadow-xs relative overflow-hidden"
                  style={{ width: `${progress}%` }}
                >
                  <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.2)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.2)_50%,rgba(255,255,255,0.2)_75%,transparent_75%,transparent)] bg-[length:16px_16px] animate-[progress-bar-stripes_1s_linear_infinite]" />
                </div>
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-400 font-medium px-0.5">
                <span>Working in background</span>
                <span>{progress === 100 ? 'Finalizing...' : 'Please keep window open'}</span>
              </div>
            </div>

            {/* Cancel option if provided */}
            {toast.meta?.cancelable && toast.meta?.onCancel && (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    toast.meta.onCancel?.();
                    onDismiss(toast.id);
                  }}
                  className="text-xs text-red-600 hover:text-red-700 font-medium underline"
                >
                  Cancel Process
                </button>
              </div>
            )}
          </div>
        );
      }

      case 'success':
        return (
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 shrink-0 mt-0.5">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0 pr-2">
              <h4 className="text-sm font-bold text-slate-900 leading-tight">{toast.title || 'Success'}</h4>
              {toast.message && <p className="text-xs text-slate-600 mt-1 leading-relaxed">{toast.message}</p>}
              {toast.action && (
                <button
                  type="button"
                  onClick={() => {
                    toast.action.onClick?.();
                    onDismiss(toast.id);
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                >
                  {toast.action.label}
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        );

      case 'error':
        return (
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 shrink-0 mt-0.5">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0 pr-2">
              <h4 className="text-sm font-bold text-slate-900 leading-tight">{toast.title || 'Action Failed'}</h4>
              {toast.message && <p className="text-xs text-slate-600 mt-1 leading-relaxed">{toast.message}</p>}
            </div>
          </div>
        );

      case 'warning':
        return (
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0 pr-2">
              <h4 className="text-sm font-bold text-slate-900 leading-tight">{toast.title || 'Notice'}</h4>
              {toast.message && <p className="text-xs text-slate-600 mt-1 leading-relaxed">{toast.message}</p>}
            </div>
          </div>
        );

      case 'info':
      default:
        return (
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 shrink-0 mt-0.5">
              <Info className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0 pr-2">
              <h4 className="text-sm font-bold text-slate-900 leading-tight">{toast.title || 'Information'}</h4>
              {toast.message && <p className="text-xs text-slate-600 mt-1 leading-relaxed">{toast.message}</p>}
            </div>
          </div>
        );
    }
  };

  // Card border & accent colors
  const getCardBorder = () => {
    switch (toast.type) {
      case 'import-success':
        return 'border-emerald-200/90 shadow-emerald-950/10';
      case 'backup-success':
        return 'border-indigo-200/90 shadow-indigo-950/10';
      case 'progress':
        return 'border-blue-300 shadow-blue-950/10 ring-1 ring-blue-400/20';
      case 'error':
        return 'border-red-200/90 shadow-red-950/10';
      case 'warning':
        return 'border-amber-200/90 shadow-amber-950/10';
      case 'success':
        return 'border-emerald-200/90 shadow-emerald-950/10';
      default:
        return 'border-slate-200 shadow-slate-900/10';
    }
  };

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative w-full max-w-md bg-white rounded-2xl shadow-xl border overflow-hidden p-4 transition-all duration-300 ease-out transform translate-y-0 ${getCardBorder()}`}
      role="alert"
    >
      {/* Dismiss Button */}
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="absolute top-3 right-3 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors z-10"
        title="Dismiss notification"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Main Toast Content */}
      {renderContent()}

      {/* Auto-dismiss countdown bar at bottom */}
      {hasAutoDismiss && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-100 overflow-hidden">
          <div
            className={`h-full transition-all duration-75 ease-linear ${
              toast.type === 'import-success' || toast.type === 'success'
                ? 'bg-emerald-500'
                : toast.type === 'backup-success'
                ? 'bg-indigo-500'
                : toast.type === 'error'
                ? 'bg-red-500'
                : toast.type === 'warning'
                ? 'bg-amber-500'
                : 'bg-blue-500'
            }`}
            style={{ width: `${autoDismissPercent}%` }}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Toast Container mounted at app root
 */
export default function ToastContainer() {
  const { toasts, toastHistory, isMuted, toggleSound, dismissToast, clearAllToasts } = useToast();
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  if (toasts.length === 0 && !showHistoryModal) {
    return null;
  }

  return (
    <>
      {/* Floating Active Toasts Stack in Bottom-Right */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-atomic="true"
          className="fixed bottom-5 right-5 z-[9999] flex flex-col items-end space-y-3 pointer-events-none max-w-[calc(100vw-2.5rem)]"
        >
          {/* Header Controls when multiple toasts or sound is toggled */}
          <div className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 bg-slate-900/90 text-white backdrop-blur-md rounded-full shadow-lg border border-slate-700/60 text-[11px]">
            <span className="font-semibold text-slate-300">
              {toasts.length} active {toasts.length === 1 ? 'alert' : 'alerts'}
            </span>
            <span className="text-slate-600">|</span>
            <button
              type="button"
              onClick={toggleSound}
              className="p-1 text-slate-300 hover:text-white rounded transition-colors"
              title={isMuted ? 'Unmute notification chime' : 'Mute notification chime'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            </button>
            <span className="text-slate-600">|</span>
            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
              className="p-1 text-slate-300 hover:text-white rounded transition-colors flex items-center gap-1"
              title="View notification logs"
            >
              <Clock className="w-3.5 h-3.5" />
            </button>
            {toasts.length > 1 && (
              <>
                <span className="text-slate-600">|</span>
                <button
                  type="button"
                  onClick={clearAllToasts}
                  className="px-1.5 py-0.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors text-[10px]"
                >
                  Clear All
                </button>
              </>
            )}
          </div>

          {/* Toast List */}
          <div className="w-full flex flex-col items-end space-y-2.5 pointer-events-auto">
            {toasts.map(toast => (
              <ToastItem
                key={toast.id}
                toast={toast}
                onDismiss={dismissToast}
              />
            ))}
          </div>
        </div>
      )}

      {/* History Modal / Drawer */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden max-h-[85vh] flex flex-col">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-bold">Recent Import & Backup Activity Logs</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto divide-y divide-slate-100 flex-1">
              {toastHistory.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs">
                  No recent notifications logged yet.
                </div>
              ) : (
                toastHistory.map((item, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                    <div className="mt-0.5">
                      {item.type === 'import-success' && <FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
                      {item.type === 'backup-success' && <Archive className="w-4 h-4 text-indigo-600" />}
                      {item.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                      {item.type === 'error' && <AlertCircle className="w-4 h-4 text-red-600" />}
                      {item.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-600" />}
                      {item.type === 'progress' && <Loader2 className="w-4 h-4 text-blue-600" />}
                      {item.type === 'info' && <Info className="w-4 h-4 text-blue-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 truncate">{item.title}</span>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap">
                          {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{item.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold"
              >
                Close Logs
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
