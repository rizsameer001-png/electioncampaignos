import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  MapPin,
  Users,
  ShieldCheck,
  Zap,
  Radio,
  FileText
} from 'lucide-react';

export const CandidateCampaignReviewTab = ({
  candidate,
  strategyData,
  cmTasks = [],
  onReviewCMTask,
  onResolveChangeRequest,
  onApplyRecommendation,
  onNavigateTab
}) => {
  const [activeSubTab, setActiveSubTab] = useState('all'); // 'all', 'strong', 'weak'
  const [appliedActions, setAppliedActions] = useState({});
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewActionError, setReviewActionError] = useState('');

  const handleApply = (weakAreaId) => {
    onApplyRecommendation(weakAreaId);
    setAppliedActions({ ...appliedActions, [weakAreaId]: true });
  };

  const strong = strategyData?.strongAreas || [];
  const weak = strategyData?.weakAreas || [];
  const pendingSubmissions = (Array.isArray(cmTasks) ? cmTasks : []).filter((t) => String(t.status || '') === 'Submitted for Review');
  const pendingChangeRequests = (Array.isArray(cmTasks) ? cmTasks : []).flatMap((t) =>
    (Array.isArray(t.mandateChangeRequests) ? t.mandateChangeRequests : [])
      .filter((cr) => cr.status === 'Pending')
      .map((cr) => ({ ...cr, taskId: t.id, taskTitle: t.title }))
  );

  const handleQuickDecision = async (task, action) => {
    if (!onReviewCMTask) return;
    if (action === 'request_revision' && !reviewNotes.trim()) {
      setReviewActionError('Correction notes are mandatory when requesting revision.');
      return;
    }
    setReviewActionError('');
    setReviewingId(task.id);
    try {
      await onReviewCMTask(task.id, action, reviewNotes.trim(), { taskSource: task.source || 'scoped_tasks' });
      setReviewNotes('');
    } catch (err) {
      setReviewActionError(err?.message || 'Review submission failed');
    } finally {
      setReviewingId(null);
    }
  };

  if (strong.length === 0 && weak.length === 0 && pendingSubmissions.length === 0 && pendingChangeRequests.length === 0) {
    return (
      <div className="space-y-6 animate-in fade-in duration-200" id="candidate-review-root">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <span>Campaign Reports & Candidate Review Center</span>
            </h2>
            <p className="text-xs text-slate-500">
              Data-verified constituency strengths, task completion sign-offs, and mandate change approvals
            </p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-3 shadow-2xs">
          <Sparkles className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No performance data or pending reviews for your current constituency scope.</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Task sign-offs and strategic gap analytics will populate automatically once PostgreSQL campaign actions and task progress are recorded.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-review-root">
      {(pendingSubmissions.length > 0 || pendingChangeRequests.length > 0) && (
        <div className="bg-white rounded-2xl border border-amber-200 p-6 shadow-2xs space-y-4 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-amber-600" />
                <span>Pending Candidate Task Sign-Offs ({pendingSubmissions.length}) & Change Requests ({pendingChangeRequests.length})</span>
              </h3>
              <p className="text-slate-500">Authoritative PostgreSQL review queue</p>
            </div>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('tasks')}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl cursor-pointer"
              >
                Open Full Task Center →
              </button>
            )}
          </div>

          {reviewActionError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-bold">{reviewActionError}</div>
          )}

          <input
            type="text"
            placeholder="Optional approval note or mandatory correction reason..."
            value={reviewNotes}
            onChange={(e) => setReviewNotes(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
          />

          <div className="space-y-3">
            {pendingSubmissions.map((task) => (
              <div key={task.id} className="p-4 bg-amber-50/40 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-black text-slate-900 text-sm">{task.title}</span>
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                      task.taskRoute === 'direct_volunteer'
                        ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                        : 'bg-blue-50 text-blue-800 border-blue-200'
                    }`}>
                      {task.taskRoute === 'direct_volunteer' ? 'Direct Volunteer' : 'Manager Mandate'}
                    </span>
                  </div>
                  <div className="text-slate-600">
                    {task.taskRoute === 'direct_volunteer' ? (
                      <span>Assigned: <strong>{task.assignedTo || 'Field Volunteer'}</strong> • Scope: {task.operationalScope || 'Constituency'}</span>
                    ) : (
                      <span>Manager: <strong>{task.assignedManagerName || 'Campaign Manager'}</strong> • Scope: {task.operationalScope || 'Constituency'}</span>
                    )}
                  </div>
                  {(task.consolidatedReport || task.submissionNotes) && (
                    <p className="text-slate-700 font-medium">{task.consolidatedReport || task.submissionNotes}</p>
                  )}
                  {Array.isArray(task.evidence) && task.evidence.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {task.evidence.map((ev) => (
                        <span key={ev.id || ev.publicId} className="px-2 py-0.5 bg-white border border-amber-300 rounded text-[10px] font-semibold text-amber-900">
                          Proof: {ev.originalFilename || 'evidence.jpg'}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={reviewingId === task.id}
                    onClick={() => handleQuickDecision(task, 'approve')}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
                  >
                    ✓ Approve
                  </button>
                  <button
                    type="button"
                    disabled={reviewingId === task.id}
                    onClick={() => handleQuickDecision(task, 'request_revision')}
                    className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-lg cursor-pointer"
                  >
                    ↻ Request Revision
                  </button>
                  <button
                    type="button"
                    disabled={reviewingId === task.id}
                    onClick={() => handleQuickDecision(task, 'reject')}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer"
                  >
                    ✕ Reject
                  </button>
                </div>
              </div>
            ))}

            {pendingChangeRequests.map((cr) => (
              <div key={cr.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900">Change Request on: {cr.taskTitle}</div>
                  <div className="text-slate-600">[{cr.requestType}] {cr.notes}</div>
                </div>
                {typeof onResolveChangeRequest === 'function' && (
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => onResolveChangeRequest(cr.taskId, cr.id, 'approve', 'Approved by Candidate')}
                      className="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                    >
                      Approve Request
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveChangeRequest(cr.taskId, cr.id, 'reject', 'Mandate unchanged')}
                      className="px-3 py-1.5 bg-rose-600 text-white font-bold rounded-lg cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <span>Campaign Strategic Review & AI Gap Analysis</span>
            </h2>
            <p className="text-xs text-slate-500">
              Data-verified constituency strengths, critical vulnerabilities, and 1-click strategic remedial actions
            </p>
          </div>

          <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveSubTab('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Insights ({strong.length + weak.length})
            </button>
            <button
              onClick={() => setActiveSubTab('strong')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-emerald-700 ${
                activeSubTab === 'strong' ? 'bg-white shadow-xs' : 'hover:text-emerald-900'
              }`}
            >
              Strong Areas ({strong.length})
            </button>
            <button
              onClick={() => setActiveSubTab('weak')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-rose-700 ${
                activeSubTab === 'weak' ? 'bg-white shadow-xs' : 'hover:text-rose-900'
              }`}
            >
              Weak Areas & Gaps ({weak.length})
            </button>
          </div>
        </div>
      </div>

      {/* Grid: Strong Areas & Weak Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Strong Areas Section */}
        {(activeSubTab === 'all' || activeSubTab === 'strong') && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-emerald-800 font-black text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Verified Campaign Strengths (Dominance Areas)</span>
            </div>

            <div className="space-y-3">
              {strong.map((item) => (
                <div
                  key={item.id}
                  className="p-5 bg-white rounded-2xl border border-emerald-200/80 shadow-2xs space-y-2 text-xs hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        {item.badge}
                      </span>
                      <h4 className="font-black text-sm text-slate-900">{item.title}</h4>
                    </div>
                    <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-xl shrink-0">
                      {item.metric}
                    </span>
                  </div>

                  <p className="text-slate-600 leading-relaxed text-xs">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Weak Areas & Action Triggers Section */}
        {(activeSubTab === 'all' || activeSubTab === 'weak') && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-rose-800 font-black text-sm">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Critical Gaps & Recommended Actions</span>
            </div>

            <div className="space-y-3">
              {weak.map((item) => (
                <div
                  key={item.id}
                  className="p-5 bg-white rounded-2xl border border-rose-200/80 shadow-2xs space-y-3 text-xs hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        <span className="text-[10px] font-black uppercase text-rose-700">
                          {item.severity} severity gap
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="text-[11px] font-bold text-slate-600">{item.location}</span>
                      </div>
                      <h4 className="font-black text-sm text-slate-900">{item.title}</h4>
                    </div>
                  </div>

                  <p className="text-slate-600 leading-relaxed text-xs">{item.description}</p>

                  <div className="p-3.5 bg-rose-50/70 rounded-xl border border-rose-200 space-y-2">
                    <div className="text-[11px] text-slate-800 leading-relaxed">
                      <strong>AI Recommended Action:</strong> {item.recommendedAction}
                    </div>

                    <div className="flex items-center justify-end pt-1">
                      {appliedActions[item.id] ? (
                        <span className="text-emerald-700 font-bold text-xs flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Action Dispatched to Manager</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => handleApply(item.id)}
                          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer active:scale-95"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Apply Recommended Action</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
