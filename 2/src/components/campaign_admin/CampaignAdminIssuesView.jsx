import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Filter,
  Search,
  MapPin,
  Clock,
  User,
  Plus,
  ArrowUpRight
} from 'lucide-react';

export const CampaignAdminIssuesView = ({ campaign }) => {
  const [filterSeverity, setFilterSeverity] = useState('all');

  const mockIssues = [
    { id: 'iss-1', title: 'Low volunteer coverage in Booths 135-145', category: 'Booths', location: 'Madanpur Khadar', severity: 'Critical', reportedBy: 'Zubair Ansari', status: 'Pending', time: '2 hours ago' },
    { id: 'iss-2', title: 'Drinking water pipeline leakage complaint signed by 85 residents', category: 'Civic Grievance', location: 'Abul Fazal Enclave Block B', severity: 'High', reportedBy: 'Ali Raza', status: 'In Progress', time: '5 hours ago' },
    { id: 'iss-3', title: 'Delay in delivery of Urdu manifesto booklets', category: 'Logistics', location: 'Central Campaign Office', severity: 'Medium', reportedBy: 'Faizan Sheikh', status: 'Pending', time: '1 day ago' },
    { id: 'iss-4', title: 'Opposition banner placed within 50m of Polling Station 45', category: 'ECI Code', location: 'Zakir Nagar', severity: 'High', reportedBy: 'Rahul Kumar', status: 'Resolved', time: '2 days ago' }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-rose-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Ground Grievances & Bottlenecks</span>
              <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
              <span className="text-slate-500 font-normal">Civic & Operational Issues</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Issues & Ground Alerts ({campaign.metrics?.issuesCount || 23} Total)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Reported field bottlenecks, civic complaints, and volunteer shortages requiring resolution.
            </p>
          </div>
        </div>

        {/* Severity Filters */}
        <div className="flex items-center space-x-2 pt-2 border-t border-slate-100 text-xs">
          <button
            onClick={() => setFilterSeverity('all')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
              filterSeverity === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            All Issues (23)
          </button>
          <button
            onClick={() => setFilterSeverity('critical')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
              filterSeverity === 'critical' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-800'
            }`}
          >
            🔴 Critical (3)
          </button>
          <button
            onClick={() => setFilterSeverity('high')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
              filterSeverity === 'high' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-800'
            }`}
          >
            🟡 High (7)
          </button>
        </div>
      </div>

      {/* Issues List */}
      <div className="space-y-3">
        {mockIssues.map((issue) => (
          <div key={issue.id} className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-bold">
                  {issue.category}
                </span>
                <h3 className="font-black text-slate-900 text-sm sm:text-base mt-1">{issue.title}</h3>
                <div className="text-xs text-slate-500 flex items-center space-x-2 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{issue.location}</span>
                  <span>• Reported by {issue.reportedBy} ({issue.time})</span>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                  issue.severity === 'Critical'
                    ? 'bg-rose-100 text-rose-800'
                    : issue.severity === 'High'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {issue.severity}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-600">Status: {issue.status}</span>
              <button className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg cursor-pointer transition-colors">
                Resolve Issue
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
