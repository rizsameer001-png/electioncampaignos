import React from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Clock,
  ShieldCheck,
  ChevronRight,
  CheckCircle2,
  MapPin,
  TrendingDown
} from 'lucide-react';

export const CampaignAdminAlertsView = ({ campaign, onNavigateTab }) => {
  const alerts = campaign.issuesAndAlerts || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div>
          <div className="text-[11px] font-bold text-amber-600 uppercase tracking-wider flex items-center space-x-1.5">
            <span>Operational Warnings</span>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
            <span className="text-slate-500 font-normal">Action Required</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Alerts Center</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Urgent warnings regarding booth volunteer deficits, statutory expense thresholds, and overdue action items.
          </p>
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-3">
        {alerts.map((al) => (
          <div
            key={al.id}
            onClick={() => onNavigateTab && onNavigateTab(al.linkTab || 'dashboard')}
            className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-amber-400 hover:shadow-xs transition-all cursor-pointer flex items-start justify-between gap-4"
          >
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-amber-100 text-amber-800 rounded-xl mt-0.5 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-bold text-amber-800 uppercase tracking-wider">
                  {al.category} • Severity: {al.severity}
                </div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">{al.text}</h3>
                <p className="text-xs text-slate-500">
                  Click to jump directly to the relevant resolution workspace.
                </p>
              </div>
            </div>

            <ChevronRight className="w-5 h-5 text-slate-400 shrink-0 self-center" />
          </div>
        ))}
      </div>
    </div>
  );
};
