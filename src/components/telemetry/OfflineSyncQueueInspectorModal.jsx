// src/components/telemetry/OfflineSyncQueueInspectorModal.jsx
import React, { useState } from 'react';
import {
  WifiOff,
  RefreshCw,
  CheckCircle2,
  X,
  Database,
  Clock,
  Smartphone
} from 'lucide-react';

export const OfflineSyncQueueInspectorModal = ({
  isOpen,
  onClose,
  pendingSubmissions = [],
  onRefresh
}) => {
  const [isSyncing, setIsSyncing] = useState(false);

  if (!isOpen) return null;

  const totalQueuedRecords = pendingSubmissions.reduce((acc, p) => acc + Number(p.recordsCount || 0), 0);

  const handleRefreshQueue = async () => {
    if (!onRefresh) return;
    setIsSyncing(true);
    try {
      await onRefresh();
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-5 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-400/30 rounded-xl text-amber-300">
              <WifiOff className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                Field Sync & Pending Verification Queue
              </h2>
              <p className="text-xs text-slate-300">
                Real-time PostgreSQL queue of submitted volunteer field updates awaiting verification within your authorized scope.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-slate-100/80 px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-3">
            <span className="flex items-center gap-1.5 font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
              <Database className="w-3.5 h-3.5" />
              {totalQueuedRecords} Claimed Doors in Queue
            </span>
            <span className="text-slate-500 font-medium">
              {pendingSubmissions.length} Pending Submissions
            </span>
          </div>

          <button
            type="button"
            onClick={handleRefreshQueue}
            disabled={isSyncing}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>Refresh Queue</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 space-y-4">
          {pendingSubmissions.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">All Field Submissions Synchronized</h3>
              <p className="text-xs text-slate-500">
                Zero pending offline packets or unreviewed task submissions exist in this campaign scope.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingSubmissions.map(pkt => (
                <div key={pkt.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-start space-x-3">
                    <div className="p-2.5 bg-slate-100 rounded-xl text-slate-700">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-black text-slate-900">{pkt.volunteerName}</h4>
                        <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md border border-indigo-100">
                          {pkt.boothCode}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{pkt.locality}</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                        <Clock className="w-3 h-3" />
                        <span>{pkt.queuedAt || 'Logged'}</span>
                        <span>•</span>
                        <span className="text-amber-700 font-bold">{pkt.signalStatus}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-400 block">DOORS CLAIMED</span>
                      <strong className="text-sm font-black text-slate-900">{pkt.recordsCount || 0} Doors</strong>
                    </div>
                    <span className="px-2.5 py-1 bg-amber-50 text-amber-800 font-bold text-[10px] rounded-lg border border-amber-200 max-w-[180px] truncate">
                      {pkt.conflictStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs">
          <span className="text-slate-500">Backed by PostgreSQL Task Submissions Queue</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl transition-all cursor-pointer"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
};

export default OfflineSyncQueueInspectorModal;
