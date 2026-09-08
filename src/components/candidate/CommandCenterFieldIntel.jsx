import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  TrendingUp,
  ShieldAlert,
  Zap,
  MapPin
} from 'lucide-react';

export const CommandCenterFieldIntel = ({
  candidate,
  strategyData,
  onApplyRecommendation,
  onNavigateTab
}) => {
  const strongAreas = strategyData?.strongAreas || [
    { id: 'sa-1', title: 'Jamia Nagar & Batla House Core', metric: '94% Support', description: 'Strong community endorsement, high volunteer concentration & solid booth committees.' },
    { id: 'sa-2', title: 'Abul Fazal Enclave & Shaheen Bagh', metric: '91% Turnout Expected', description: 'Intensive door-to-door coverage; high recall of candidate welfare pledges.' }
  ];

  const weakAreas = strategyData?.weakAreas || [
    { id: 'wa-1', title: 'Sarita Vihar & Jasola Pockets', location: 'Wards 6 & 7', description: 'Gated colony RWAs require focused townhall on parking & green spaces.', recommendedAction: 'Schedule RWA Townhall with Candidate' },
    { id: 'wa-2', title: 'Madanpur Khadar J.J. Cluster', location: 'Ward 8', description: '12 polling booths lack verified resident booth captains; opposition canvassing observed.', recommendedAction: 'Deploy Zonal Taskforce for Rapid Booth Agent Onboarding' }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Strong Areas Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                High-Conversion Strongholds
              </h3>
              <p className="text-[11px] text-slate-500">
                Data-verified high-support sectors & high volunteer density
              </p>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800">
            {strongAreas.length} Zones Solid
          </span>
        </div>

        <div className="space-y-2.5">
          {strongAreas.map((item) => (
            <div
              key={item.id}
              className="p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-200/80 text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between font-bold text-emerald-950">
                <span className="text-xs">{item.title}</span>
                <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                  {item.metric}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Weak Areas & Critical Gaps Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Field Intelligence & Remediation Gaps
              </h3>
              <p className="text-[11px] text-slate-500">
                Critical coverage coldspots with 1-click tactical response triggers
              </p>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-100 text-rose-800">
            {weakAreas.length} Gaps Active
          </span>
        </div>

        <div className="space-y-2.5">
          {weakAreas.map((item) => (
            <div
              key={item.id}
              className="p-3.5 bg-rose-50/40 rounded-xl border border-rose-200/80 text-xs space-y-2"
            >
              <div className="flex items-center justify-between font-bold text-rose-950">
                <span className="flex items-center space-x-1.5 text-xs">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span>{item.title}</span>
                </span>
                <span className="text-[10px] font-bold text-slate-500">{item.location}</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {item.description}
              </p>

              <div className="p-2.5 bg-white rounded-xl border border-rose-200/80 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-700 font-medium truncate">
                  <strong>Trigger:</strong> {item.recommendedAction}
                </span>
                <button
                  onClick={() => onApplyRecommendation && onApplyRecommendation(item.id)}
                  className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-[10px] shrink-0 transition-colors cursor-pointer shadow-2xs"
                >
                  Apply Action
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
