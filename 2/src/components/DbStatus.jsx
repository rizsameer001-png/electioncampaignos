import React, { useState, useEffect } from 'react';
import { Database, RefreshCw, CheckCircle2, XCircle, Zap, Activity } from 'lucide-react';
import { checkConnection } from '../services/dbDiagnostic.js';

export function DbStatus({ className = '', showDetails = true, compact = false }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const testConnection = async () => {
    setLoading(true);
    try {
      const res = await checkConnection();
      setStatus(res);
    } catch (err) {
      setStatus({
        success: false,
        error: err.message || 'Connection check failed'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    testConnection();
  }, []);

  const isConnected = status?.success;

  if (compact) {
    return (
      <button
        onClick={testConnection}
        disabled={loading}
        title={isConnected ? `Neon Database Connected (${status?.latencyMs || 0}ms)` : 'Neon Database Disconnected - Click to Retry'}
        className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-bold border transition-all ${
          loading
            ? 'bg-slate-100 text-slate-600 border-slate-200'
            : isConnected
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
            : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
        } ${className}`}
      >
        <span className={`w-2 h-2 rounded-full ${loading ? 'bg-slate-400 animate-pulse' : isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
        <Database className="w-3.5 h-3.5" />
        <span>{loading ? 'Testing...' : isConnected ? 'DB Connected' : 'DB Offline'}</span>
        {isConnected && status?.latencyMs && (
          <span className="text-[10px] opacity-75 font-mono ml-0.5">{status.latencyMs}ms</span>
        )}
      </button>
    );
  }

  return (
    <div className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-semibold shadow-2xs transition-all ${
      loading
        ? 'bg-slate-50 text-slate-700 border-slate-200'
        : isConnected
        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
        : 'bg-rose-50 text-rose-800 border-rose-200'
    } ${className}`}>
      <div className="flex items-center space-x-2">
        <span className={`w-2.5 h-2.5 rounded-full ${
          loading ? 'bg-blue-500 animate-ping' : isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
        }`} />
        
        <div className="flex items-center space-x-1.5">
          <Database className={`w-4 h-4 ${isConnected ? 'text-emerald-600' : 'text-rose-600'}`} />
          <span className="font-bold">
            {loading ? 'Verifying Neon DB...' : isConnected ? 'Neon PostgreSQL Connected' : 'Neon DB Connection Failed'}
          </span>
        </div>

        {isConnected && status?.latencyMs && (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-100/80 text-emerald-900 font-mono text-[10px] font-bold">
            <Zap className="w-2.5 h-2.5 mr-0.5 text-amber-600 fill-amber-500" />
            {status.latencyMs}ms
          </span>
        )}
      </div>

      <button
        onClick={testConnection}
        disabled={loading}
        title="Re-run SELECT 1 database ping"
        className={`p-1 rounded-lg hover:bg-black/5 transition-all text-slate-600 ${loading ? 'animate-spin' : ''}`}
      >
        <RefreshCw className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default DbStatus;
