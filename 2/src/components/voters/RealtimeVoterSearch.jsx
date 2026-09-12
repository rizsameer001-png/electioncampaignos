import React from 'react';
import { Search, X, Filter, Zap, Check, Sparkles } from 'lucide-react';

/**
 * Real-Time Voter Search Component
 * Filters results dynamically by Voter Name, EPIC No., or Booth ID as the user types.
 */
export default function RealtimeVoterSearch({
  searchQuery,
  onSearchChange,
  searchTarget = 'all',
  onTargetChange,
  matchCount = 0,
  totalCount = 0,
  onClear
}) {
  const quickSearchChips = [
    { label: 'Booth #42', query: 'Booth #42', target: 'booth' },
    { label: 'UP/54/218', query: 'UP/54/218', target: 'epic' },
    { label: 'Rajesh', query: 'Rajesh', target: 'name' },
    { label: 'Kalka Ji', query: 'Kalka Ji', target: 'all' },
    { label: 'Ward #14', query: 'Ward #14', target: 'all' }
  ];

  return (
    <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Real-Time Input Container */}
        <div className="relative flex-1">
          <div className="absolute left-3.5 top-3 flex items-center space-x-1.5 text-blue-600">
            <Search className="w-4 h-4" />
            <Zap className="w-3 h-3 text-amber-500 animate-pulse" />
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              searchTarget === 'name'
                ? 'Type to search by Voter Name in real-time...'
                : searchTarget === 'epic'
                ? 'Type EPIC No. (e.g. UP/54/218/100001) in real-time...'
                : searchTarget === 'booth'
                ? 'Type Booth ID or name (e.g. Booth #42) in real-time...'
                : 'Type Voter Name, EPIC No., or Booth ID to filter in real-time...'
            }
            className="w-full pl-12 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-hidden transition-all placeholder:text-slate-400"
            autoFocus={false}
          />

          {searchQuery && (
            <button
              onClick={() => {
                if (onClear) onClear();
                else onSearchChange('');
              }}
              className="absolute right-3 top-2.5 p-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-full transition-all"
              title="Clear search query"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Realtime Match Indicator Badge */}
        <div className="flex items-center space-x-2 shrink-0">
          <div className="px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center space-x-2 text-xs font-bold text-blue-800">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>
              {matchCount} of {totalCount} Matches
            </span>
          </div>
        </div>
      </div>

      {/* Target Scope Pills & Quick Search Chips */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs">
        {/* Search Target Scope Selector */}
        <div className="flex items-center space-x-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase mr-1">Search In:</span>
          {[
            { id: 'all', label: 'All Fields' },
            { id: 'name', label: 'Name' },
            { id: 'epic', label: 'EPIC No.' },
            { id: 'booth', label: 'Booth ID' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onTargetChange && onTargetChange(t.id)}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                searchTarget === t.id
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Quick Filter Suggestion Chips */}
        <div className="flex items-center space-x-1.5 overflow-x-auto py-0.5">
          <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">Suggestions:</span>
          {quickSearchChips.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (onTargetChange && chip.target) onTargetChange(chip.target);
                onSearchChange(chip.query);
              }}
              className="px-2 py-0.5 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 rounded-md font-mono text-[10px] font-bold border border-slate-200 transition-colors shrink-0"
            >
              +{chip.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
