import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  BellRing,
  AlertTriangle,
  Flame,
  Clock,
  User,
  Phone,
  MapPin,
  ExternalLink,
  X,
  Volume2,
  VolumeX,
  Sparkles,
  ChevronRight,
  ShieldAlert,
  Send,
  RefreshCw,
  CheckCircle2,
  Footprints,
  PhoneCall,
  UserCheck,
  Megaphone,
  FileText,
  ClipboardList,
  Share2,
  ShieldCheck
} from 'lucide-react';

// Web Audio API Gentle Push Notification Sound Synthesizer
const playPushChime = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    // High tech two-tone chime (E5 -> B5)
    const now = ctx.currentTime;
    
    // First tone
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(659.25, now); // E5
    gain1.gain.setValueAtTime(0.12, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    // Second harmonic tone
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(987.77, now + 0.08); // B5
    gain2.gain.setValueAtTime(0.15, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.5);
  } catch {
    // AudioContext blocked or not supported - silently ignore
  }
};

// Helper for rendering action type icon
const renderActionIcon = (iconName, className = 'w-4 h-4') => {
  switch (iconName) {
    case 'Footprints':
      return <Footprints className={className} />;
    case 'PhoneCall':
      return <PhoneCall className={className} />;
    case 'UserCheck':
      return <UserCheck className={className} />;
    case 'Megaphone':
      return <Megaphone className={className} />;
    case 'FileText':
      return <FileText className={className} />;
    case 'ClipboardList':
      return <ClipboardList className={className} />;
    case 'Share2':
      return <Share2 className={className} />;
    case 'ShieldCheck':
    default:
      return <ShieldCheck className={className} />;
  }
};

/**
 * Computes urgency metadata for a task
 */
export const getTaskUrgencyMeta = (task) => {
  if (!task) return null;
  const isCompleted = task.status === 'Completed' || task.status === 'Cancelled';
  if (isCompleted) return null;

  const now = new Date();
  const deadlineDate = task.deadline ? new Date(`${task.deadline}T${task.dueTime || '23:59'}:00`) : null;
  const diffHours = deadlineDate ? (deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60) : null;

  const isOverdue = task.isOverdue || (diffHours !== null && diffHours < 0);
  const isImmediate = diffHours !== null && diffHours >= 0 && diffHours <= 48; // within 48 hours
  const isHighPriority = task.priority === 'High' || task.priority === 'Urgent';

  if (!isHighPriority && !isImmediate && !isOverdue) {
    return null;
  }

  let urgencyType = 'high_priority';
  let badgeLabel = 'High Priority Action';
  let badgeColor = 'bg-rose-500 text-white';
  let bannerBorder = 'border-rose-500/40 ring-2 ring-rose-500/20';
  let timeLabel = '';

  if (isOverdue) {
    urgencyType = 'overdue';
    badgeLabel = 'Critical Overdue';
    badgeColor = 'bg-red-600 text-white animate-pulse';
    bannerBorder = 'border-red-600 ring-2 ring-red-500/30';
    timeLabel = `Overdue by ${Math.abs(Math.round(diffHours || 24))} hrs`;
  } else if (diffHours !== null && diffHours <= 12) {
    urgencyType = 'immediate_deadline';
    badgeLabel = '⚡ Immediate Deadline (Due Today)';
    badgeColor = 'bg-amber-500 text-slate-950 font-black animate-pulse';
    bannerBorder = 'border-amber-500/60 ring-2 ring-amber-400/30';
    timeLabel = `Due in ${Math.max(1, Math.round(diffHours))} hours`;
  } else if (diffHours !== null && diffHours <= 48) {
    urgencyType = 'urgent_deadline';
    badgeLabel = '⚡ Urgent Deadline';
    badgeColor = 'bg-amber-600 text-white';
    bannerBorder = 'border-amber-500/40 ring-2 ring-amber-400/20';
    timeLabel = `Due in ${Math.round(diffHours / 24)} day(s)`;
  } else if (task.priority === 'Urgent') {
    urgencyType = 'urgent_priority';
    badgeLabel = '🔥 Urgent Priority';
    badgeColor = 'bg-rose-600 text-white';
    bannerBorder = 'border-rose-500/50 ring-2 ring-rose-500/20';
    timeLabel = `Target: ${task.deadline}`;
  } else {
    urgencyType = 'high_priority';
    badgeLabel = '🚨 High Priority';
    badgeColor = 'bg-blue-600 text-white';
    bannerBorder = 'border-blue-500/40 ring-2 ring-blue-500/20';
    timeLabel = `Target: ${task.deadline}`;
  }

  return {
    isOverdue,
    isImmediate,
    isHighPriority,
    urgencyType,
    badgeLabel,
    badgeColor,
    bannerBorder,
    timeLabel,
    diffHours
  };
};

export default function TaskPushNotificationToasts({
  tasks = [],
  onOpenTaskDetail,
  onOpenProgressModal,
  onFilterTask
}) {
  // Active Toasts Queue
  const [activeToasts, setActiveToasts] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [snoozedIds, setSnoozedIds] = useState(new Set());
  const [showNotificationCenter, setShowNotificationCenter] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Track task IDs we already alerted for in this session
  const alertedTaskIdsRef = useRef(new Set());
  const initialScanDoneRef = useRef(false);

  // Scan tasks for urgent alerts
  const scanUrgentTasks = (forceBroadcast = false) => {
    const candidates = tasks.filter(task => {
      if (snoozedIds.has(task.id)) return false;
      const urgency = getTaskUrgencyMeta(task);
      return Boolean(urgency);
    });

    setUnreadCount(candidates.length);

    if (candidates.length === 0) return;

    // Pick top urgent tasks that haven't been shown recently
    const newToasts = [];
    candidates.forEach(task => {
      if (forceBroadcast || !alertedTaskIdsRef.current.has(task.id)) {
        alertedTaskIdsRef.current.add(task.id);
        const meta = getTaskUrgencyMeta(task);
        newToasts.push({
          id: `toast-${task.id}-${Date.now()}`,
          taskId: task.id,
          task,
          meta,
          timestamp: new Date(),
          duration: 9000 // 9 seconds auto-dismiss
        });
      }
    });

    if (newToasts.length > 0) {
      // Limit to showing 2 active toasts simultaneously to avoid UI flooding
      setActiveToasts(prev => {
        const combined = [...newToasts.slice(0, 2), ...prev];
        return combined.slice(0, 3);
      });

      if (soundEnabled) {
        playPushChime();
      }
    }
  };

  // Initial scan on mount and when tasks list updates
  useEffect(() => {
    if (!initialScanDoneRef.current && tasks.length > 0) {
      initialScanDoneRef.current = true;
      // Slight delay for smooth UI entrance
      const timer = setTimeout(() => {
        scanUrgentTasks(false);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [tasks]);

  // Periodic check every 45 seconds for deadlines moving closer
  useEffect(() => {
    const interval = setInterval(() => {
      scanUrgentTasks(false);
    }, 45000);
    return () => clearInterval(interval);
  }, [tasks, snoozedIds, soundEnabled]);

  // Dismiss Toast
  const handleDismissToast = (toastId) => {
    setActiveToasts(prev => prev.filter(t => t.id !== toastId));
  };

  // Snooze Toast for 10 minutes
  const handleSnoozeToast = (toastId, taskId) => {
    setSnoozedIds(prev => new Set(prev).add(taskId));
    handleDismissToast(toastId);
    setTimeout(() => {
      setSnoozedIds(prev => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
    }, 10 * 60 * 1000);
  };

  // Manual Trigger: Simulate/Broadcast Urgent Alert
  const handleTriggerManualPush = () => {
    // Find the most urgent task
    const urgentTask = tasks.find(t => {
      const u = getTaskUrgencyMeta(t);
      return u && (u.isOverdue || u.isImmediate || u.isHighPriority);
    }) || tasks[0];

    if (!urgentTask) return;

    const meta = getTaskUrgencyMeta(urgentTask) || {
      isOverdue: false,
      isImmediate: true,
      isHighPriority: true,
      urgencyType: 'high_priority',
      badgeLabel: '🚨 High Priority Alert',
      badgeColor: 'bg-rose-500 text-white',
      bannerBorder: 'border-rose-500/50 ring-2 ring-rose-500/20',
      timeLabel: `Due: ${urgentTask.deadline || 'Today'}`
    };

    const newToast = {
      id: `toast-${urgentTask.id}-${Date.now()}`,
      taskId: urgentTask.id,
      task: urgentTask,
      meta,
      timestamp: new Date(),
      duration: 10000
    };

    setActiveToasts(prev => [newToast, ...prev.filter(t => t.taskId !== urgentTask.id)].slice(0, 3));
    if (soundEnabled) playPushChime();
  };

  // Urgent candidate list for Notification Center
  const urgentTasksList = tasks.filter(t => Boolean(getTaskUrgencyMeta(t)));

  return (
    <>
      {/* ========================================================================= */}
      {/* PUSH NOTIFICATION FLOATING TOAST STACK (Top-Right)                        */}
      {/* ========================================================================= */}
      <div
        id="task-push-notification-stack"
        className="fixed top-5 right-5 z-[9999] flex flex-col gap-3 max-w-md w-full pointer-events-none px-3 sm:px-0"
      >
        {activeToasts.map((toastItem) => {
          const { task, meta } = toastItem;
          const target = Number(task.targetMetric) || 1;
          const completed = Number(task.completedMetric) || 0;
          const pct = Math.min(100, Math.round((completed / target) * 100));

          return (
            <SinglePushToastCard
              key={toastItem.id}
              toastItem={toastItem}
              task={task}
              meta={meta}
              progressPct={pct}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled(!soundEnabled)}
              onDismiss={() => handleDismissToast(toastItem.id)}
              onSnooze={() => handleSnoozeToast(toastItem.id, task.id)}
              onInspect={() => {
                handleDismissToast(toastItem.id);
                if (onOpenTaskDetail) onOpenTaskDetail(task);
              }}
              onProgress={() => {
                handleDismissToast(toastItem.id);
                if (onOpenProgressModal) onOpenProgressModal(task);
              }}
              onFilter={() => {
                handleDismissToast(toastItem.id);
                if (onFilterTask) onFilterTask(task.id);
              }}
            />
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* PUSH NOTIFICATION BAR CONTROLS & STATUS BADGE                             */}
      {/* ========================================================================= */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-indigo-950 text-white p-3.5 rounded-2xl border border-slate-700/80 shadow-md flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2.5">
          <div className="relative p-2 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-xl">
            <BellRing className="w-4 h-4 animate-bounce" />
            {urgentTasksList.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white text-[9px] font-black rounded-full flex items-center justify-center border-2 border-slate-900 animate-pulse">
                {urgentTasksList.length}
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-black text-white tracking-wide">Volunteer Dispatch Push Engine</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-rose-500/20 text-rose-300 border border-rose-500/30">
                {urgentTasksList.length} Immediate / High Priority Active
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Live push notification toasts broadcast high-priority tasks and urgent volunteer deadlines in real time.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            type="button"
            onClick={handleTriggerManualPush}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-extrabold rounded-xl shadow-xs flex items-center space-x-1.5 transition-all cursor-pointer"
            title="Simulate push notification toast"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Test Push Toast</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNotificationCenter(true)}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5 text-amber-400" />
            <span>Urgent Queue ({urgentTasksList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              soundEnabled
                ? 'bg-blue-600/20 text-blue-300 border-blue-500/30 hover:bg-blue-600/30'
                : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
            }`}
            title={soundEnabled ? 'Push Chime Sound: ON' : 'Push Chime Sound: MUTED'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* NOTIFICATION CENTER SLIDE-OVER MODAL                                      */}
      {/* ========================================================================= */}
      {showNotificationCenter && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-end p-0">
          <div className="bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 flex flex-col animate-slideLeft">
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm">Urgent Push Notification Hub</h3>
                  <p className="text-[11px] text-slate-400">{urgentTasksList.length} High Priority & Due Tasks</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowNotificationCenter(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold shrink-0">
              <span className="text-slate-600">Pending Volunteer Deadlines</span>
              <button
                type="button"
                onClick={() => {
                  scanUrgentTasks(true);
                  setShowNotificationCenter(false);
                }}
                className="text-blue-600 hover:underline flex items-center space-x-1 cursor-pointer font-bold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Re-broadcast All</span>
              </button>
            </div>

            <div className="p-4 space-y-3 overflow-y-auto flex-1 text-xs">
              {urgentTasksList.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                  <p className="font-bold text-slate-700">All High-Priority Tasks on Track</p>
                  <p className="text-[11px]">No immediate deadlines or overdue actions found.</p>
                </div>
              ) : (
                urgentTasksList.map((task) => {
                  const meta = getTaskUrgencyMeta(task);
                  return (
                    <div
                      key={task.id}
                      className={`p-3.5 rounded-2xl border bg-white shadow-xs space-y-2.5 transition-all hover:border-blue-400 ${
                        meta?.isOverdue ? 'border-rose-300 ring-1 ring-rose-300/50' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase inline-block ${meta?.badgeColor}`}>
                            {meta?.badgeLabel}
                          </span>
                          <h4 className="font-extrabold text-slate-900 leading-snug">{task.title}</h4>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 whitespace-nowrap">
                          {meta?.timeLabel}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2 rounded-xl text-slate-600">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Volunteer</span>
                          <strong className="text-slate-800 font-bold">{task.assignedToName}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Booth / Ward</span>
                          <strong className="text-slate-800 font-bold">{task.ward}</strong>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <div className="text-[11px] font-bold text-indigo-700">
                          {task.completedMetric || 0} / {task.targetMetric} {task.metricUnit}
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setShowNotificationCenter(false);
                              if (onOpenTaskDetail) onOpenTaskDetail(task);
                            }}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg cursor-pointer"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowNotificationCenter(false);
                              if (onOpenProgressModal) onOpenProgressModal(task);
                            }}
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg cursor-pointer"
                          >
                            Update
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShowNotificationCenter(false)}
                className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Close Hub
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Single Push Notification Toast Component with Animated Progress Bar and Quick Actions
 */
function SinglePushToastCard({
  toastItem,
  task,
  meta,
  progressPct,
  soundEnabled,
  onToggleSound,
  onDismiss,
  onSnooze,
  onInspect,
  onProgress,
  onFilter
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [progressWidth, setProgressWidth] = useState(100);
  const duration = toastItem.duration || 9000;
  const startTimeRef = useRef(Date.now());
  const remainingTimeRef = useRef(duration);
  const animationFrameRef = useRef(null);

  // Auto-dismiss countdown loop that pauses on hover
  useEffect(() => {
    if (isHovered) {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      return;
    }

    const start = Date.now();
    const totalRemaining = remainingTimeRef.current;

    const step = () => {
      const elapsed = Date.now() - start;
      const currentRemaining = Math.max(0, totalRemaining - elapsed);
      remainingTimeRef.current = currentRemaining;
      const pct = (currentRemaining / duration) * 100;
      setProgressWidth(pct);

      if (currentRemaining <= 0) {
        onDismiss();
      } else {
        animationFrameRef.current = requestAnimationFrame(step);
      }
    };

    animationFrameRef.current = requestAnimationFrame(step);

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isHovered, duration, onDismiss]);

  const isOverdue = meta?.isOverdue;
  const isImmediate = meta?.isImmediate;

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`pointer-events-auto w-full bg-slate-950/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border ${
        meta?.bannerBorder || 'border-slate-700'
      } overflow-hidden transition-all duration-300 transform translate-y-0 hover:scale-[1.01] animate-slideDown`}
      style={{
        boxShadow: isOverdue
          ? '0 20px 35px -5px rgba(225, 29, 72, 0.4), 0 0 15px rgba(225, 29, 72, 0.2)'
          : '0 20px 35px -5px rgba(15, 23, 42, 0.6), 0 0 15px rgba(59, 130, 246, 0.2)'
      }}
    >
      {/* Push Notification Header Meta */}
      <div className="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-[11px]">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
          <span className="font-extrabold uppercase tracking-wider text-slate-300 text-[10px]">
            CAMPAIGN OS • VOLUNTEER PUSH DISPATCH
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-slate-400 text-[10px]">Just now</span>
          <button
            type="button"
            onClick={onDismiss}
            className="text-slate-400 hover:text-white transition-colors cursor-pointer p-0.5 rounded hover:bg-slate-800"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Toast Content Body */}
      <div className="p-4 space-y-3 text-xs">
        {/* Urgency Badge & Title */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase flex items-center space-x-1 ${meta?.badgeColor}`}>
              {isOverdue ? <AlertTriangle className="w-3 h-3" /> : <Flame className="w-3 h-3" />}
              <span>{meta?.badgeLabel}</span>
            </span>

            <span className="text-[11px] font-extrabold text-amber-400 flex items-center space-x-1">
              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{meta?.timeLabel}</span>
            </span>
          </div>

          <h4 className="font-extrabold text-sm text-white leading-snug line-clamp-2">
            {task.title}
          </h4>
        </div>

        {/* Assigned Volunteer & Location Pill */}
        <div className="bg-slate-900/80 rounded-xl p-2.5 border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded-full bg-indigo-600/40 text-indigo-300 border border-indigo-500/40 flex items-center justify-center font-bold text-[10px]">
                {task.assignedToName ? task.assignedToName.charAt(0) : 'V'}
              </div>
              <div>
                <span className="text-white font-bold block leading-tight">{task.assignedToName}</span>
                <span className="text-slate-400 text-[10px]">{task.ward}</span>
              </div>
            </div>

            {task.assignedToPhone && (
              <a
                href={`tel:${task.assignedToPhone}`}
                className="px-2 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded-lg text-[10px] font-bold border border-emerald-500/30 flex items-center space-x-1"
                title={`Call ${task.assignedToName}`}
              >
                <Phone className="w-3 h-3" />
                <span>Call</span>
              </a>
            )}
          </div>

          {/* Progress Goal */}
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-bold text-slate-300">
              <span>Goal: {task.completedMetric || 0} / {task.targetMetric} {task.metricUnit}</span>
              <span className="text-blue-400">{progressPct}%</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isOverdue ? 'bg-rose-500' : 'bg-blue-500'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Action Button Pills */}
        <div className="flex items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={onInspect}
            className="flex-1 py-1.5 px-2.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl transition-all flex items-center justify-center space-x-1 cursor-pointer text-xs"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Details</span>
          </button>

          <button
            type="button"
            onClick={onProgress}
            className="flex-1 py-1.5 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl transition-all flex items-center justify-center space-x-1 cursor-pointer text-xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Update Proof</span>
          </button>

          <button
            type="button"
            onClick={onSnooze}
            className="py-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl border border-slate-700 transition-colors cursor-pointer text-[11px]"
            title="Snooze for 10 minutes"
          >
            Snooze
          </button>
        </div>
      </div>

      {/* Auto-Dismiss Countdown Bar */}
      <div className="w-full bg-slate-900 h-1 relative overflow-hidden">
        <div
          className={`h-full transition-all linear ${
            isOverdue ? 'bg-rose-500' : 'bg-amber-400'
          }`}
          style={{ width: `${progressWidth}%` }}
        />
      </div>
    </div>
  );
}
