import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
  Search,
  Filter,
  Layers,
  Sparkles,
  Droplet,
  Zap,
  Briefcase,
  HeartPulse,
  Truck,
  Building,
  CheckSquare
} from 'lucide-react';

export const CandidateIssuesTab = ({
  candidate,
  issues = [],
  onUpdateIssueStatus
}) => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedPriority, setSelectedPriority] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = [
    'all',
    'Water',
    'Drainage',
    'Electricity',
    'Roads',
    'Healthcare',
    'Employment',
    'Education',
    'Transport',
    'Local Administration'
  ];

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'Water':
        return <Droplet className="w-4 h-4 text-blue-500" />;
      case 'Drainage':
        return <Droplet className="w-4 h-4 text-cyan-600" />;
      case 'Electricity':
        return <Zap className="w-4 h-4 text-amber-500" />;
      case 'Roads':
        return <Truck className="w-4 h-4 text-slate-600" />;
      case 'Healthcare':
        return <HeartPulse className="w-4 h-4 text-rose-500" />;
      case 'Employment':
        return <Briefcase className="w-4 h-4 text-emerald-600" />;
      default:
        return <Building className="w-4 h-4 text-indigo-500" />;
    }
  };

  const filteredIssues = issues.filter((issue) => {
    const matchCategory = selectedCategory === 'all' || issue.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchPriority = selectedPriority === 'all' || issue.priority.toLowerCase() === selectedPriority.toLowerCase();
    const matchStatus = selectedStatus === 'all' || issue.status.toLowerCase() === selectedStatus.toLowerCase();
    const matchSearch =
      issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchPriority && matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-issues-root">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              <span>Public Grievances & Constituency Issues Tracker</span>
            </h2>
            <p className="text-xs text-slate-500">
              Grassroots civic grievances logged by volunteers and citizens with real-time resolution monitoring
            </p>
          </div>

          <div className="flex items-center space-x-2 bg-slate-50 p-2 rounded-2xl border border-slate-200 text-xs">
            <div className="px-3 text-center">
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Total Issues</span>
              <span className="text-base font-black text-slate-900">{issues.length}</span>
            </div>
            <div className="h-6 w-px bg-slate-200" />
            <div className="px-3 text-center">
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Critical</span>
              <span className="text-base font-black text-rose-600">
                {issues.filter((i) => i.priority === 'Critical' && i.status !== 'Resolved').length}
              </span>
            </div>
          </div>
        </div>

        {/* Filters Row */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search issues or wards..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All Categories' : c}
                </option>
              ))}
            </select>

            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Priorities</option>
              <option value="critical">🚨 Critical</option>
              <option value="high">⚡ High</option>
              <option value="medium">Medium</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="in progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <span className="text-xs font-bold text-slate-500">
            Showing {filteredIssues.length} issues
          </span>
        </div>
      </div>

      {/* Issues Grid / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredIssues.map((issue) => (
          <div
            key={issue.id}
            className={`p-5 bg-white rounded-2xl border transition-all space-y-3 text-xs shadow-2xs flex flex-col justify-between ${
              issue.priority === 'Critical' && issue.status !== 'Resolved'
                ? 'border-rose-300 bg-rose-50/20'
                : issue.status === 'Resolved'
                ? 'border-emerald-200'
                : 'border-slate-200'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <div className="p-1.5 bg-slate-100 rounded-lg">{getCategoryIcon(issue.category)}</div>
                  <span className="font-bold text-slate-700 text-xs">{issue.category}</span>
                  <span
                    className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                      issue.priority === 'Critical'
                        ? 'bg-rose-100 text-rose-800'
                        : issue.priority === 'High'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {issue.priority}
                  </span>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full font-black text-[10px] uppercase ${
                    issue.status === 'Resolved'
                      ? 'bg-emerald-100 text-emerald-800'
                      : issue.status === 'In Progress'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {issue.status}
                </span>
              </div>

              <h3 className="font-black text-sm text-slate-900">{issue.title}</h3>

              <div className="flex items-center space-x-2 text-[11px] text-slate-500">
                <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="font-bold text-slate-700">{issue.location}</span>
                <span>•</span>
                <span>{issue.reportsCount} citizen reports</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-[11px] text-slate-700">
                <div>
                  <strong>Remedial Action:</strong> {issue.remedialAction}
                </div>
                <div className="text-[10px] text-slate-500">
                  Assigned Team: {issue.responsibleTeam} ({issue.leadContact})
                </div>
              </div>
            </div>

            {/* Quick Status Update Trigger for Candidate */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Target: {issue.estimatedResolution}</span>
              {issue.status !== 'Resolved' ? (
                <button
                  onClick={() => onUpdateIssueStatus(issue.id, 'Resolved')}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px] transition-colors cursor-pointer"
                >
                  ✓ Mark Resolved
                </button>
              ) : (
                <span className="text-emerald-700 font-bold flex items-center space-x-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Resolved & Closed</span>
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
