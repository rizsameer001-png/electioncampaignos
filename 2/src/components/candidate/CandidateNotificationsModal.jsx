import React from 'react';
import {
  X,
  Bell,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Building,
  BarChart3,
  Calendar,
  DollarSign,
  UserCheck,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

export const CandidateNotificationsModal = ({
  isOpen,
  onClose,
  alerts = [],
  onMarkRead,
  onNavigateTab
}) => {
  if (!isOpen) return null;

  const getAlertIcon = (category) => {
    switch (category) {
      case 'booth':
        return <Building className="w-4 h-4 text-rose-600" />;
      case 'survey':
        return <BarChart3 className="w-4 h-4 text-amber-600" />;
      case 'campaign':
        return <Calendar className="w-4 h-4 text-blue-600" />;
      case 'task':
        return <Clock className="w-4 h-4 text-rose-600" />;
      case 'budget':
        return <DollarSign className="w-4 h-4 text-emerald-600" />;
      case 'approval':
        return <ShieldCheck className="w-4 h-4 text-purple-600" />;
      default:
        return <Bell className="w-4 h-4 text-blue-600" />;
    }
  };

  const handleActionClick = (alert) => {
    onMarkRead(alert.id);
    if (alert.actionRoute) {
      onNavigateTab(alert.actionRoute);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-xs z-10">
          <div className="space-y-0.5">
            <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <Bell className="w-5 h-5 text-amber-600" />
              <span>Candidate Alert & Intelligence Center</span>
            </h3>
            <p className="text-xs text-slate-500">
              Critical field notices, approvals, survey shifts, and budget notifications
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List of Alerts */}
        <div className="p-6 space-y-3 text-xs">
          {alerts.map((alt) => (
            <div
              key={alt.id}
              className={`p-4 rounded-2xl border transition-all space-y-2.5 ${
                alt.unread
                  ? 'bg-amber-50/40 border-amber-300'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <div className="p-1.5 bg-white rounded-lg border border-slate-200 shadow-xs">
                    {getAlertIcon(alt.category)}
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 text-xs">{alt.title}</h4>
                    <span className="text-[10px] text-slate-400 font-bold">{alt.time}</span>
                  </div>
                </div>

                {alt.unread && (
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 animate-pulse" />
                )}
              </div>

              <p className="text-slate-600 leading-relaxed text-xs">{alt.message}</p>

              <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                <button
                  onClick={() => onMarkRead(alt.id)}
                  className="text-[11px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {alt.unread ? 'Mark as Read' : 'Read'}
                </button>

                <button
                  onClick={() => handleActionClick(alt)}
                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-[11px] transition-colors flex items-center space-x-1 cursor-pointer"
                >
                  <span>{alt.actionLabel || 'View Details'}</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
