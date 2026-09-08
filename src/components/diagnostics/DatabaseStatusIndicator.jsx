import React, { useState, useEffect } from 'react';
import { Database, Activity, AlertTriangle, Cloud, CloudOff } from 'lucide-react';
import { fetchDatabaseHealth, inspectLocalStorageCampaignData } from '../../services/diagnosticService.js';
import { DatabaseDiagnosticModal } from './DatabaseDiagnosticModal.jsx';

export const DatabaseStatusIndicator = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [status, setStatus] = useState({
    state: 'checking', // 'connected' | 'warning' | 'error' | 'checking'
    label: 'Checking DB...',
    tooltip: 'Checking database and sync connectivity'
  });

  const checkStatus = async () => {
    try {
      const health = await fetchDatabaseHealth();
      const local = inspectLocalStorageCampaignData();

      if (!health?.apiReachable) {
        setStatus({
          state: 'error',
          label: 'API Offline',
          tooltip: 'Backend server is unreachable.'
        });
        return;
      }

      if (!health?.database?.configured) {
        setStatus({
          state: 'warning',
          label: 'Local Only',
          tooltip: 'DATABASE_URL not configured. Data is stored in local browser memory only.'
        });
        return;
      }

      if (!health?.database?.connected) {
        setStatus({
          state: 'error',
          label: 'DB Error',
          tooltip: 'Database connection failed. Click to view diagnostics.'
        });
        return;
      }

      // If database is connected
      const pendingCount = health?.database?.stats?.pending || 0;
      const candidatesCount = health?.database?.stats?.candidates || 0;

      if (pendingCount > 0) {
        setStatus({
          state: 'warning',
          label: `${pendingCount} Pending`,
          tooltip: `Database connected. ${pendingCount} candidate registration(s) pending SuperAdmin approval.`
        });
      } else {
        setStatus({
          state: 'connected',
          label: 'DB Synced',
          tooltip: `Cloud PostgreSQL Connected. ${candidatesCount} candidate(s) live.`
        });
      }
    } catch (err) {
      setStatus({
        state: 'error',
        label: 'DB Check',
        tooltip: 'Unable to run connection check.'
      });
    }
  };

  useEffect(() => {
    checkStatus();
    // Re-check periodically or on custom sync events
    const interval = setInterval(checkStatus, 45000);

    const handleSyncEvent = () => checkStatus();
    window.addEventListener('campaign_os_candidate_submitted', handleSyncEvent);
    window.addEventListener('campaign_os_users_updated', handleSyncEvent);

    return () => {
      clearInterval(interval);
      window.removeEventListener('campaign_os_candidate_submitted', handleSyncEvent);
      window.removeEventListener('campaign_os_users_updated', handleSyncEvent);
    };
  }, []);

  const getPillStyles = () => {
    switch (status.state) {
      case 'connected':
        return {
          container: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300',
          dot: 'bg-emerald-500',
          icon: 'text-emerald-600'
        };
      case 'warning':
        return {
          container: 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300',
          dot: 'bg-amber-500 animate-pulse',
          icon: 'text-amber-600'
        };
      case 'error':
        return {
          container: 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300',
          dot: 'bg-rose-500',
          icon: 'text-rose-600'
        };
      default:
        return {
          container: 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300',
          dot: 'bg-slate-400 animate-pulse',
          icon: 'text-slate-500'
        };
    }
  };

  const styles = getPillStyles();

  return (
    <>
      <button
        id="open-database-diagnostics-btn"
        onClick={() => setIsModalOpen(true)}
        className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer shadow-2xs ${styles.container}`}
        title={status.tooltip}
      >
        <Database className={`w-3.5 h-3.5 ${styles.icon}`} />
        <span className={`w-2 h-2 rounded-full shrink-0 ${styles.dot}`} />
        <span className="hidden sm:inline tracking-tight font-bold">{status.label}</span>
      </button>

      <DatabaseDiagnosticModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
};
