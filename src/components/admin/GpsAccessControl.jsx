import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  CheckCircle, 
  MapPin, 
  Compass, 
  Database, 
  Clock, 
  RefreshCw, 
  Save, 
  ShieldCheck, 
  Search, 
  Eye, 
  FileText,
  AlertTriangle,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function GpsAccessControl() {
  const [activeTab, setActiveTab] = useState('policies'); // 'policies' | 'audit_logs'
  const [policies, setPolicies] = useState([]);
  const [logs, setLogs] = useState([]);
  const [isPoliciesLoading, setIsPoliciesLoading] = useState(false);
  const [isLogsLoading, setIsLogsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [saveStatus, setSaveStatus] = useState({}); // { id: 'saving' | 'success' | 'error' }
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  useEffect(() => {
    if (activeTab === 'policies') {
      fetchPolicies();
    } else {
      fetchAuditLogs();
    }
  }, [activeTab]);

  const getHeaders = () => {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  };

  const fetchPolicies = async () => {
    setIsPoliciesLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/gps/policies', { headers: getHeaders() });
      if (!res.ok) {
        throw new Error(`Failed to load policies (${res.status})`);
      }
      const data = await res.json();
      if (data.success) {
        setPolicies(data.data || []);
      } else {
        throw new Error(data.error || 'Unknown error');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsPoliciesLoading(false);
    }
  };

  const fetchAuditLogs = async () => {
    setIsLogsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/gps/audit-logs', { headers: getHeaders() });
      if (!res.ok) {
        throw new Error(`Failed to load audit logs (${res.status})`);
      }
      const data = await res.json();
      if (data.success) {
        setLogs(data.data || []);
      } else {
        throw new Error(data.error || 'Unknown error');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLogsLoading(false);
    }
  };

  const handleUpdatePolicy = async (id, updatedFields) => {
    setSaveStatus(prev => ({ ...prev, [id]: 'saving' }));
    
    const policyToUpdate = policies.find(p => p.id === id);
    if (!policyToUpdate) return;

    const payload = {
      role: policyToUpdate.role,
      designation: policyToUpdate.designation,
      is_granted: updatedFields.is_granted !== undefined ? updatedFields.is_granted : policyToUpdate.is_granted,
      geographic_scope: updatedFields.geographic_scope !== undefined ? updatedFields.geographic_scope : policyToUpdate.geographic_scope
    };

    try {
      const res = await fetch('/api/gps/policies', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error(`Failed to save policy (${res.status})`);
      }
      const json = await res.json();
      if (json.success) {
        // Update local state
        setPolicies(prev => prev.map(p => p.id === id ? { ...p, ...json.data } : p));
        setSaveStatus(prev => ({ ...prev, [id]: 'success' }));
        setTimeout(() => {
          setSaveStatus(prev => {
            const copy = { ...prev };
            delete copy[id];
            return copy;
          });
        }, 3000);
      } else {
        throw new Error(json.error || 'Server rejected policy update');
      }
    } catch (err) {
      console.error(err);
      setSaveStatus(prev => ({ ...prev, [id]: 'error' }));
    }
  };

  const handleToggleAccess = (id, currentVal) => {
    handleUpdatePolicy(id, { is_granted: !currentVal });
  };

  const handleScopeChange = (id, newScope) => {
    handleUpdatePolicy(id, { geographic_scope: newScope });
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      (log.user_email && log.user_email.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (log.action && log.action.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (log.details && log.details.toLowerCase().includes(searchQuery.toLowerCase()));

    if (actionFilter === 'ALL') return matchesSearch;
    return matchesSearch && log.action === actionFilter;
  });

  return (
    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
      {/* Tab Header & Action Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2">
            <Compass className="w-5 h-5 text-purple-600" />
            <h1 className="text-xl font-black text-slate-800">GPS Security & Access Control</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Enforce role, designation, and geographic restrictions for live volunteer location telemetry.
          </p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0 text-xs font-bold">
          <button
            onClick={() => setActiveTab('policies')}
            className={`px-4 py-2 rounded-lg transition-all flex items-center space-x-1.5 ${
              activeTab === 'policies'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-purple-600" />
            <span>Access Policies</span>
          </button>
          <button
            onClick={() => setActiveTab('audit_logs')}
            className={`px-4 py-2 rounded-lg transition-all flex items-center space-x-1.5 ${
              activeTab === 'audit_logs'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4 text-blue-600" />
            <span>GPS Audit Trail</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start space-x-3 text-rose-700 text-xs">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <div>
            <span className="font-bold">System Configuration Alert:</span> {error}
          </div>
        </div>
      )}

      {/* RENDER POLICIES TAB */}
      {activeTab === 'policies' && (
        <div className="space-y-4">
          <div className="bg-amber-50/50 border border-amber-200 p-4 rounded-2xl flex items-start space-x-3 text-xs text-amber-800">
            <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Authoritative Scope Enforcement Mode:</span> Changing a policy instantly revokes or re-evaluates API access for all live-connected and offline volunteers. Restricting scopes ensures strict multi-tenant candidate isolation.
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            {isPoliciesLoading ? (
              <div className="p-12 text-center text-xs text-slate-500 space-y-3">
                <RefreshCw className="w-6 h-6 text-purple-600 animate-spin mx-auto" />
                <span>Synchronizing permission rules from Neon PG...</span>
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500 tracking-wider">
                    <th className="p-4">App Role</th>
                    <th className="p-4">Cadre / Designation</th>
                    <th className="p-4 text-center">GPS Tracking Privilege</th>
                    <th className="p-4">Operational Geographic Scope</th>
                    <th className="p-4">Last Updated</th>
                    <th className="p-4 text-right">Sync Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {policies.map((p) => {
                    const status = saveStatus[p.id];
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-4 font-bold text-slate-700 uppercase tracking-wide">
                          {p.role}
                        </td>
                        <td className="p-4">
                          <span className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg text-slate-700 font-bold">
                            {p.designation}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <button
                            onClick={() => handleToggleAccess(p.id, p.is_granted)}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                              p.is_granted ? 'bg-purple-600' : 'bg-slate-300'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                                p.is_granted ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </td>
                        <td className="p-4">
                          <select
                            disabled={!p.is_granted}
                            value={p.geographic_scope}
                            onChange={(e) => handleScopeChange(p.id, e.target.value)}
                            className="bg-white border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-purple-500 disabled:opacity-40"
                          >
                            <option value="constituency">Entire Constituency</option>
                            <option value="ward">Specific Ward Level</option>
                            <option value="booth">Specific Booth Level</option>
                            <option value="none">Access Blocked (None)</option>
                          </select>
                        </td>
                        <td className="p-4 text-slate-400 font-normal">
                          {p.updated_by ? (
                            <div>
                              <div className="font-bold text-slate-600">{p.updated_by}</div>
                              <div className="text-[10px]">{new Date(p.updated_at).toLocaleString()}</div>
                            </div>
                          ) : (
                            <span className="italic text-slate-300">System default</span>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          {status === 'saving' && (
                            <span className="text-purple-600 flex items-center justify-end space-x-1 font-bold">
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Saving...</span>
                            </span>
                          )}
                          {status === 'success' && (
                            <span className="text-emerald-600 flex items-center justify-end space-x-1 font-bold">
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Synced</span>
                            </span>
                          )}
                          {status === 'error' && (
                            <span className="text-rose-600 flex items-center justify-end space-x-1 font-bold">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>Failed</span>
                            </span>
                          )}
                          {!status && (
                            <span className="text-slate-400 flex items-center justify-end space-x-1 font-normal">
                              <Save className="w-3.5 h-3.5" />
                              <span>Saved</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* RENDER AUDIT LOGS TAB */}
      {activeTab === 'audit_logs' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search audit trail by email, action, details..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-xs rounded-xl pl-9 pr-4 py-2 font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-2 shrink-0">
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-xs rounded-xl px-3 py-2 font-bold text-slate-700 focus:outline-none"
              >
                <option value="ALL">All Actions</option>
                <option value="GPS_SESSION_START">GPS Session Starts</option>
                <option value="GPS_POLICY_VIOLATION">Policy Violations</option>
                <option value="GPS_VOLUNTEER_DISPATCHED">Dispatches</option>
                <option value="GPS_POLICY_UPDATED">Policy Changes</option>
                <option value="CROSS_CANDIDATE_ACCESS_BLOCKED">Cross-Candidate Blocked</option>
              </select>

              <button
                onClick={fetchAuditLogs}
                disabled={isLogsLoading}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-slate-700 border border-slate-200 flex items-center gap-1.5 transition-all text-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLogsLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            {isLogsLoading ? (
              <div className="p-12 text-center text-xs text-slate-500 space-y-3">
                <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto" />
                <span>Retrieving telemetry audit log from Neon PG...</span>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                No GPS audit events match your search filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500 tracking-wider">
                      <th className="p-4">Timestamp</th>
                      <th className="p-4">User Identity</th>
                      <th className="p-4">Action</th>
                      <th className="p-4">Outcome</th>
                      <th className="p-4">IP / Access Point</th>
                      <th className="p-4">Log Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredLogs.map((log) => {
                      const isViolation = log.action === 'GPS_POLICY_VIOLATION' || log.outcome === 'DENIED' || log.outcome === 'BLOCKED';
                      const isPolicyChange = log.action === 'GPS_POLICY_UPDATED';
                      const isDispatch = log.action === 'GPS_VOLUNTEER_DISPATCHED';

                      let badgeClass = 'bg-slate-100 text-slate-700';
                      if (isViolation) badgeClass = 'bg-rose-50 text-rose-700 border border-rose-200/50';
                      else if (isPolicyChange) badgeClass = 'bg-amber-50 text-amber-700 border border-amber-200/50';
                      else if (isDispatch) badgeClass = 'bg-indigo-50 text-indigo-700 border border-indigo-200/50';
                      else if (log.outcome === 'ALLOWED' || log.outcome === 'SUCCESS') badgeClass = 'bg-emerald-50 text-emerald-700 border border-emerald-200/50';

                      let actionLabel = log.action.replace('GPS_', '').replace(/_/g, ' ');

                      return (
                        <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-4 text-slate-500 shrink-0 whitespace-nowrap">
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td className="p-4">
                            <div className="font-bold text-slate-700">{log.user_email}</div>
                            <div className="text-[10px] text-slate-400 capitalize">Role: {log.role}</div>
                          </td>
                          <td className="p-4 font-bold uppercase text-slate-600">
                            {actionLabel}
                          </td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide ${badgeClass}`}>
                              {log.outcome}
                            </span>
                          </td>
                          <td className="p-4 text-slate-500 whitespace-nowrap">
                            {log.ip || '127.0.0.1'}
                          </td>
                          <td className="p-4 max-w-xs truncate text-slate-600 font-normal" title={log.details}>
                            {log.details || <span className="italic text-slate-300">None</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
