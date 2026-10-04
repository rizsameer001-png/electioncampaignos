import React, { useState, useEffect } from 'react';
import { Clock, ShieldCheck, AlertCircle } from 'lucide-react';
import { electoralHubService } from '../../services/electoralHubService';

export default function UserElectionCountdown() {
  const [activeElection, setActiveElection] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    const fetchMyActiveElection = async () => {
      try {
        const res = await electoralHubService.getMyActiveElection();
        if (mounted && res.success && res.data) {
          setActiveElection(res.data);
          setRemainingSeconds(res.data.remainingSeconds || 0);
        } else if (mounted) {
          setActiveElection(null);
        }
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchMyActiveElection();
    const interval = setInterval(() => {
      setRemainingSeconds(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  if (loading) {
    return (
      <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 flex items-center space-x-3 text-xs animate-pulse">
        <Clock className="w-5 h-5 text-indigo-400 animate-spin" />
        <span>Resolving authorized election schedule from PostgreSQL...</span>
      </div>
    );
  }

  if (!activeElection) {
    return (
      <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-xl space-y-1">
        <div className="flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="text-xs font-black uppercase tracking-wider">No Active Election</span>
        </div>
        <p className="text-xs text-amber-800">No authorized election schedule is currently available for your user scope.</p>
      </div>
    );
  }

  const days = Math.floor(remainingSeconds / (3600 * 24));
  const hours = Math.floor((remainingSeconds % (3600 * 24)) / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;

  const isCompleted = remainingSeconds <= 0 || activeElection.milestoneType === 'Election Completed';

  return (
    <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 rounded-2xl border border-indigo-500/30 shadow-lg space-y-3 relative overflow-hidden">
      <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/20 via-transparent to-transparent pointer-events-none" />
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 relative z-10">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-full text-[10px] font-black uppercase tracking-wider border border-indigo-500/30">
              User-Scoped Election Countdown
            </span>
            <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-full text-[10px] font-bold border border-emerald-500/30">
              {activeElection.scope}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-black text-white mt-1">
            {activeElection.electionName}
          </h2>
          <p className="text-xs text-slate-300 mt-0.5 font-semibold">
            Next Milestone: <strong className="text-indigo-300">{activeElection.milestoneType}</strong> ({activeElection.milestoneDate || 'TBD'})
            {activeElection.phaseName && <span className="block text-[11px] text-slate-400 mt-0.5">{activeElection.phaseName}</span>}
          </p>
        </div>

        <div className="text-left md:text-right shrink-0 bg-slate-800/90 p-3.5 rounded-xl border border-slate-700/80">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
            {isCompleted ? 'Election Status' : 'Time Remaining'}
          </span>
          {isCompleted ? (
            <span className="text-sm font-black text-emerald-400 block mt-1">
              ✨ Election Completed / Concluded
            </span>
          ) : (
            <div className="text-sm sm:text-base font-black text-white font-mono tracking-tight mt-0.5">
              {days}d {hours}h {minutes}m {seconds}s
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
