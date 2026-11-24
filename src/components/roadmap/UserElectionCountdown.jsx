import React, { useState, useEffect } from 'react';
import { Clock, ShieldCheck, AlertCircle, CalendarClock } from 'lucide-react';
import { electoralHubService } from '../../services/electoralHubService';
import { useAuth } from '../../context/AuthContext.jsx';

export default function UserElectionCountdown({
  assignmentId = null,
  campaignId = null,
  candidateId = null,
  electionId = null,
  stateId = null
}) {
  const { currentUser, role, token } = useAuth();
  const [countdownPayload, setCountdownPayload] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const authKey = `${currentUser?.id || ''}|${currentUser?.user_code || ''}|${role || ''}|${token ? 'auth' : 'anon'}|${assignmentId || ''}|${campaignId || ''}|${candidateId || ''}|${electionId || ''}|${stateId || ''}`;

  useEffect(() => {
    let cancelled = false;

    // Immediately clear stale state when authenticated user, role, assignment, or campaign changes
    setCountdownPayload(null);
    setRemainingSeconds(0);
    setError(null);

    if (!currentUser || !token) {
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setLoading(true);

    const fetchMyActiveElection = async () => {
      try {
        const res = await electoralHubService.getMyActiveElection({
          assignmentId,
          campaignId,
          candidateId,
          electionId,
          stateId
        });
        if (cancelled) return;

        if (res && res.success && res.data) {
          setCountdownPayload(res.data);
          setRemainingSeconds(res.data.available && typeof res.data.remainingSeconds === 'number' ? res.data.remainingSeconds : 0);
        } else {
          setCountdownPayload(null);
          setRemainingSeconds(0);
        }
      } catch (err) {
        if (!cancelled) {
          setCountdownPayload(null);
          setRemainingSeconds(0);
          setError(err.message || 'Unable to resolve election schedule.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchMyActiveElection();

    const interval = setInterval(() => {
      setRemainingSeconds(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [authKey]);

  if (loading) {
    return (
      <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 flex items-center space-x-3 text-xs animate-pulse">
        <Clock className="w-5 h-5 text-indigo-400 animate-spin" />
        <span>Resolving authorized election schedule from PostgreSQL...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-900 p-4 rounded-xl space-y-1">
        <div className="flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span className="text-xs font-black uppercase tracking-wider">Election Schedule Unavailable</span>
        </div>
        <p className="text-xs text-rose-800">{error}</p>
      </div>
    );
  }

  if (!countdownPayload || countdownPayload.available !== true) {
    const isInvalidSchedule = countdownPayload?.unavailableCode === 'INVALID_ELECTION_SCHEDULE';
    const isProposedPending =
      countdownPayload?.lifecycleStatus === 'PROPOSED' ||
      countdownPayload?.publicationStatus === 'UNPUBLISHED_PROPOSED' ||
      countdownPayload?.publicationStatus === 'UNPUBLISHED_DRAFT';

    return (
      <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-xl space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            {isInvalidSchedule || isProposedPending ? (
              <CalendarClock className="w-4 h-4 text-amber-700 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            )}
            <span className="text-xs font-black uppercase tracking-wider">
              {isInvalidSchedule
                ? 'Schedule Verification Required'
                : isProposedPending
                  ? 'Schedule Pending Official Notification'
                  : 'No Active Election'}
            </span>
          </div>
          {countdownPayload?.jurisdiction?.label && (
            <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded-md text-[10px] font-bold border border-amber-200">
              {countdownPayload.jurisdiction.label}
            </span>
          )}
        </div>
        {countdownPayload?.electionName && (
          <p className="text-xs font-bold text-amber-950">{countdownPayload.electionName}</p>
        )}
        <p className="text-xs text-amber-800">
          {countdownPayload?.unavailableReason || 'No authorized election schedule is currently available for your user scope.'}
        </p>
      </div>
    );
  }

  const days = Math.floor(remainingSeconds / (3600 * 24));
  const hours = Math.floor((remainingSeconds % (3600 * 24)) / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;

  const isCompleted = remainingSeconds <= 0 || countdownPayload.milestoneType === 'Election Completed';
  const isOfficialEci =
    countdownPayload.isOfficialEci === true &&
    countdownPayload.classification === 'OFFICIAL_ELECTION_COUNTDOWN' &&
    countdownPayload.scheduleConsistency?.consistent !== false;

  const isProposedPlanning =
    !isOfficialEci &&
    (countdownPayload.lifecycleStatus === 'PROPOSED' ||
      countdownPayload.publicationStatus === 'PROPOSED_AWAITING_NOTIFICATION');

  const planningBadgeLabel =
    countdownPayload.classificationLabel ||
    (isProposedPlanning ? 'Proposed — Awaiting Official Notification' : 'Internal Planning Estimate');

  const jurisdictionBadge = countdownPayload.jurisdiction?.label || countdownPayload.scope;
  const hasConsistencyWarning =
    countdownPayload.scheduleConsistency && countdownPayload.scheduleConsistency.consistent === false;

  return (
    <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 rounded-2xl border border-indigo-500/30 shadow-lg space-y-3 relative overflow-hidden">
      <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/20 via-transparent to-transparent pointer-events-none" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 relative z-10">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {isOfficialEci ? (
              <>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-md text-[10px] font-black uppercase tracking-wider border border-emerald-500/30">
                  <ShieldCheck className="w-3 h-3" />
                  Official Election Countdown
                </span>
                {countdownPayload.allowEciMandatoryBadge === true && (
                  <span className="px-2 py-0.5 bg-rose-500/20 text-rose-200 rounded-md text-[10px] font-bold border border-rose-500/30">
                    ECI Mandatory
                  </span>
                )}
              </>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-500/20 text-amber-300 rounded-md text-[10px] font-black uppercase tracking-wider border border-amber-500/30">
                <CalendarClock className="w-3 h-3" />
                {planningBadgeLabel}
              </span>
            )}
            {jurisdictionBadge && (
              <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-200 rounded-md text-[10px] font-bold border border-indigo-500/30">
                {jurisdictionBadge}
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-black text-white mt-1.5">
            {countdownPayload.electionName}
          </h2>
          <p className="text-xs text-slate-300 mt-0.5 font-semibold">
            Next Milestone: <strong className="text-indigo-300">{countdownPayload.milestoneType}</strong> ({countdownPayload.milestoneDate || 'TBD'})
            {countdownPayload.timesAvailable && countdownPayload.startTime && countdownPayload.endTime ? (
              <span className="text-emerald-300"> • {countdownPayload.startTime}–{countdownPayload.endTime} ({countdownPayload.timezone || 'Asia/Kolkata'})</span>
            ) : (
              <span className="text-slate-400"> • Polling hours unavailable — awaiting official schedule times ({countdownPayload.timezone || 'Asia/Kolkata'})</span>
            )}
            {countdownPayload.phaseName && (
              <span className="block text-[11px] text-slate-400 mt-0.5">{countdownPayload.phaseName}</span>
            )}
          </p>
          {hasConsistencyWarning && (
            <p className="text-[11px] text-amber-300/90 mt-1.5 font-medium">
              Schedule Variance Notice: {countdownPayload.scheduleConsistency.summary || 'Parent and phase schedule metadata differ; displayed strictly as provisional planning until verified.'}
            </p>
          )}
        </div>

        <div className="text-left md:text-right shrink-0 bg-slate-800/90 p-3.5 rounded-xl border border-slate-700/80">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
            {isCompleted ? 'Milestone Status' : (isOfficialEci ? 'Official Countdown (IST)' : 'Planning Countdown (IST)')}
          </span>
          {isCompleted ? (
            <span className="text-sm font-black text-emerald-400 block mt-1">
              {countdownPayload.milestoneType || 'Completed'}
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
