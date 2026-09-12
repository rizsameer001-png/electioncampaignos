import React, { useState, useEffect } from 'react';
import { Database, RefreshCw, CheckCircle2, XCircle, Zap, Terminal, Clock, AlertCircle, Activity } from 'lucide-react';
import { checkDatabaseConnection, initializeDatabaseSchema } from '../../services/dbDiagnostic.js';
import { DatabaseDiagnosticModal } from '../diagnostics/DatabaseDiagnosticModal.jsx';

export function DbStatusWidget({ className = '' }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [initResult, setInitResult] = useState(null);
  const [showDeepModal, setShowDeepModal] = useState(false);

  const runDiagnostic = async () => {
    setLoading(true);
    const res = await checkDatabaseConnection();
    setStatus(res);
    setLoading(false);
  };

  const handleInit = async () => {
    setInitializing(true);
    setInitResult(null);
    const res = await initializeDatabaseSchema();
    if (res.success) {
      setInitResult({ type: 'success', message: res.message });
      runDiagnostic();
    } else {
      setInitResult({ type: 'error', message: res.message || res.error || 'Schema init failed' });
    }
    setInitializing(false);
  };

  useEffect(() => {
    runDiagnostic();
  }, []);

  return (
    <div className={`bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl">
            <Database className="w-5 h-5 text-emerald-700" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-slate-900">Neon Database Connection Diagnostics</h3>
              {status?.success ? (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
                  SELECT 1 SUCCESS
                </span>
              ) : loading || status === null ? (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                  <RefreshCw className="w-3 h-3 mr-1 animate-spin text-blue-600" />
                  TESTING...
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                  <XCircle className="w-3.5 h-3.5 mr-1 text-rose-600" />
                  DISCONNECTED
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live ping via <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px] font-mono text-slate-800">checkDatabaseConnection()</code> utility (Drizzle ORM + Neon)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            id="open-deep-diagnostics-btn"
            onClick={() => setShowDeepModal(true)}
            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer shadow-2xs"
            title="Inspect candidate data sync between localStorage & Cloud DB"
          >
            <Activity className="w-3.5 h-3.5 text-blue-600" />
            <span>Candidate Data Audit</span>
          </button>
          <button
            onClick={handleInit}
            disabled={initializing}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center space-x-1.5 disabled:opacity-50"
            title="Sync tables in Neon PostgreSQL"
          >
            <Terminal className="w-3.5 h-3.5 text-slate-600" />
            <span>{initializing ? 'Syncing...' : 'Sync Tables'}</span>
          </button>
          <button
            onClick={runDiagnostic}
            disabled={loading}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Run 'SELECT 1' Query</span>
          </button>
        </div>
      </div>

      {initResult && (
        <div className={`p-3 rounded-xl border text-xs flex items-center space-x-2 ${
          initResult.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {initResult.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <p className="font-medium">{initResult.message}</p>
        </div>
      )}

      {status?.success ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Query Executed</span>
            <div className="font-mono font-bold text-slate-900 bg-white px-2 py-1 rounded border border-slate-200 flex items-center space-x-1">
              <Zap className="w-3 h-3 text-amber-500 shrink-0" />
              <span>{status.query}</span>
            </div>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Ping Output</span>
            <p className="text-base font-black text-emerald-600 flex items-center">
              <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-500" />
              {status.pingResult ?? 1}
            </p>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Latency</span>
            <p className="text-base font-black text-slate-900 flex items-center space-x-1">
              <Clock className="w-3.5 h-3.5 text-blue-500 mr-1" />
              <span>{status.latencyMs} ms</span>
            </p>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Database</span>
            <p className="font-bold text-slate-800 truncate" title={status.database}>
              {status.database}
            </p>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Neon Host</span>
            <p className="font-mono text-[11px] font-bold text-slate-700 truncate" title={status.host}>
              {status.host}
            </p>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">ORM Engine</span>
            <p className="font-bold text-slate-800 truncate">
              Drizzle ORM
            </p>
          </div>
        </div>
      ) : status && !status.success ? (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl text-xs space-y-2">
          <div className="flex items-center space-x-2 text-rose-800 font-bold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Neon Database Diagnostic Failed</span>
          </div>
          <p className="text-rose-700">
            {status.message || status.error || 'Connection attempt failed. Check DATABASE_URL configuration.'}
          </p>
        </div>
      ) : null}

      {showDeepModal && (
        <DatabaseDiagnosticModal
          isOpen={showDeepModal}
          onClose={() => setShowDeepModal(false)}
        />
      )}
    </div>
  );
}
