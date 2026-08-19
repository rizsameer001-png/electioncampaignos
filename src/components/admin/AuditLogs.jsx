import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Search,
  Filter,
  Download,
  Calendar,
  Clock,
  User,
  Activity,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Eye,
  FileSpreadsheet
} from 'lucide-react';

export function AuditLogs() {
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('7d');

  useEffect(() => {
    fetch('/api/audit-logs-db')
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          setLogs(json.data);
        }
      })
      .catch(err => console.warn('Could not fetch audit logs from DB:', err));
  }, []);

  const [logs, setLogs] = useState([
    {
      id: 'log_101',
      action: 'APPROVE_USER',
      performedBy: 'admin.vikram@election.in',
      role: 'admin',
      target: 'Priya Sharma (Candidate ID: usr_002)',
      ipAddress: '103.24.12.88',
      timestamp: '2026-08-07 09:15:00',
      status: 'SUCCESS',
      details: 'Approved candidate application for Gorakhpur constituency.'
    },
    {
      id: 'log_102',
      action: 'UPDATE_CONSTITUENCY',
      performedBy: 'admin.vikram@election.in',
      role: 'admin',
      target: 'Varanasi North Ward #12',
      ipAddress: '103.24.12.88',
      timestamp: '2026-08-06 14:20:10',
      status: 'SUCCESS',
      details: 'Updated population census metrics from 1,10,000 to 1,20,000.'
    },
    {
      id: 'log_103',
      action: 'UPDATE_AI_QUOTA',
      performedBy: 'super.admin@election.in',
      role: 'super_admin',
      target: 'Global Candidate Monthly Quota',
      ipAddress: '157.34.19.11',
      timestamp: '2026-08-06 11:05:40',
      status: 'SUCCESS',
      details: 'Elevated candidate monthly limit to 50 AI requests.'
    },
    {
      id: 'log_104',
      action: 'SUSPEND_USER',
      performedBy: 'admin.vikram@election.in',
      role: 'admin',
      target: 'Kavita Singh (usr_005)',
      ipAddress: '103.24.12.88',
      timestamp: '2026-08-05 16:45:22',
      status: 'WARNING',
      details: 'Suspended candidate account due to pending credential verification.'
    },
    {
      id: 'log_105',
      action: 'LOGIN_FAILURE',
      performedBy: 'unknown@external-ip.com',
      role: 'unknown',
      target: 'Admin Auth Portal',
      ipAddress: '185.220.101.5',
      timestamp: '2026-08-05 03:12:09',
      status: 'FAILED',
      details: 'Failed password attempt from untrusted IP address.'
    },
    {
      id: 'log_106',
      action: 'EXPORT_VOLUNTEERS',
      performedBy: 'rajesh.kumar@election.in',
      role: 'candidate',
      target: 'Varanasi Ward Volunteer List (CSV)',
      ipAddress: '117.211.89.44',
      timestamp: '2026-08-04 18:30:15',
      status: 'SUCCESS',
      details: 'Downloaded volunteer database for Ward 12 canvassing.'
    }
  ]);

  const filteredLogs = logs.filter((l) => {
    const matchesSearch =
      l.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.performedBy.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.target.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.details.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesAction = actionFilter === 'ALL' || l.action === actionFilter;
    const matchesRole = roleFilter === 'ALL' || l.role === roleFilter;
    const matchesStatus = statusFilter === 'ALL' || l.status === statusFilter;

    return matchesSearch && matchesAction && matchesRole && matchesStatus;
  });

  const handleExportCSV = () => {
    const headers = ['Log ID', 'Timestamp', 'Action', 'Performed By', 'Role', 'Target', 'IP Address', 'Status', 'Details'];
    const rows = filteredLogs.map(l => [
      l.id,
      l.timestamp,
      l.action,
      l.performedBy,
      l.role,
      `"${l.target}"`,
      l.ipAddress,
      l.status,
      `"${l.details}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Audit_Logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-6 h-6 text-purple-600" />
            <h1 className="text-xl font-bold text-slate-900">System & Security Audit Logs (AD-R-008)</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Immutable system activity register tracking administrative updates, user status changes, and security events.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs transition-all flex items-center space-x-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Export Audit Log (CSV)</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by user, action, target or IP address..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Event Types</option>
              <option value="APPROVE_USER">User Approvals</option>
              <option value="UPDATE_CONSTITUENCY">Constituency Updates</option>
              <option value="UPDATE_AI_QUOTA">AI Quota Adjustments</option>
              <option value="SUSPEND_USER">User Suspensions</option>
              <option value="LOGIN_FAILURE">Security Alerts / Login Fails</option>
              <option value="EXPORT_VOLUNTEERS">Data Exports</option>
            </select>
          </div>

          <div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Roles</option>
              <option value="admin">System Admin</option>
              <option value="super_admin">Super Admin</option>
              <option value="candidate">Candidate</option>
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Statuses</option>
              <option value="SUCCESS">Success</option>
              <option value="WARNING">Warning</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold text-[11px] uppercase tracking-wider">
                <th className="p-3 pl-4">Timestamp & ID</th>
                <th className="p-3">Event Action</th>
                <th className="p-3">Performed By</th>
                <th className="p-3">Target Resource</th>
                <th className="p-3">IP Address</th>
                <th className="p-3">Status</th>
                <th className="p-3 pr-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 font-sans">
                    No audit logs matched your search filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  let badgeColor = 'bg-emerald-50 text-emerald-800 border-emerald-200';
                  if (log.status === 'WARNING') badgeColor = 'bg-amber-50 text-amber-800 border-amber-200';
                  if (log.status === 'FAILED') badgeColor = 'bg-rose-50 text-rose-800 border-rose-200';

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-all font-sans">
                      <td className="p-3 pl-4 whitespace-nowrap">
                        <div className="font-bold text-slate-800 font-mono text-[10px]">{log.timestamp}</div>
                        <span className="text-[10px] text-slate-400 font-mono">{log.id}</span>
                      </td>

                      <td className="p-3 whitespace-nowrap">
                        <span className="font-mono font-bold text-purple-900 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                          {log.action}
                        </span>
                      </td>

                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{log.performedBy}</div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">{log.role}</span>
                      </td>

                      <td className="p-3 font-medium text-slate-800">{log.target}</td>

                      <td className="p-3 font-mono text-[10px] text-slate-500">{log.ipAddress}</td>

                      <td className="p-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badgeColor}`}>
                          {log.status}
                        </span>
                      </td>

                      <td className="p-3 pr-4 text-slate-600 font-medium max-w-xs truncate" title={log.details}>
                        {log.details}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AuditLogs;
