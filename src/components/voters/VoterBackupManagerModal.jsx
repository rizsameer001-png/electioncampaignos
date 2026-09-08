import React, { useState, useEffect } from 'react';
import {
  Archive,
  Download,
  Trash2,
  Calendar,
  FileSpreadsheet,
  FileText,
  Clock,
  ShieldCheck,
  Plus,
  RefreshCw,
  X,
  Layers,
  Database,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';
import {
  fetchVoterBackups,
  createVoterBackupRecord,
  deleteVoterBackupRecord,
  fetchAllVotersForExport,
  exportVotersToExcel,
  exportVotersToCsv
} from '../../services/voterService';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function VoterBackupManagerModal({
  isOpen,
  onClose,
  currentConstituency = 'All',
  onNotification
}) {
  const { role, isCandidateRestricted } = useAuth();
  const isRestrictedRole = role === 'candidate' || role === 'campaign_manager' || role === 'volunteer' || isCandidateRestricted || (role !== 'super_admin' && role !== 'admin');

  const {
    showBackupSuccess,
    showSuccess,
    showError,
    showInfo,
    startProgressToast,
    updateProgressToast,
    completeProgressToast
  } = useToast();

  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [takingBackup, setTakingBackup] = useState(false);
  const [backupProgress, setBackupProgress] = useState(0);
  const [backupStage, setBackupStage] = useState('');
  const [backupFormat, setBackupFormat] = useState('xlsx'); // 'xlsx' | 'csv'
  const [backupScope, setBackupScope] = useState(currentConstituency || 'All');
  const [backupDate, setBackupDate] = useState(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (isOpen) {
      loadBackups();
    }
  }, [isOpen]);

  const loadBackups = async () => {
    setLoading(true);
    try {
      const data = await fetchVoterBackups();
      setBackups(data);
    } catch (e) {
      console.warn('Backup fetch error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDateBackup = async () => {
    setTakingBackup(true);
    setBackupProgress(15);
    setBackupStage('Fetching electorate voter records...');

    const sanitizedScope = backupScope === 'All' ? 'All_Constituencies' : backupScope.replace(/\s+/g, '_');
    const fileName = `Voter_Electorate_Backup_${sanitizedScope}_${backupDate}.${backupFormat}`;

    const toastId = startProgressToast({
      title: 'Creating Date-Stamped Backup Snapshot',
      stage: `Querying electorate for scope "${backupScope}"...`,
      initialProgress: 20
    });

    try {
      // 1. Fetch voters within scope for snapshot
      const queryParams = backupScope !== 'All' ? { constituency: backupScope } : {};
      const votersToArchive = await fetchAllVotersForExport(queryParams);

      setBackupProgress(50);
      setBackupStage(`Formatting ${votersToArchive.length} records into ${backupFormat.toUpperCase()}...`);
      updateProgressToast(toastId, {
        progress: 55,
        stage: `Generating formatted ${backupFormat.toUpperCase()} spreadsheet...`,
        detail: `Preparing ${votersToArchive.length.toLocaleString()} voter records with metadata`
      });

      // 2. Generate and download file immediately
      if (backupFormat === 'xlsx') {
        exportVotersToExcel(votersToArchive, fileName);
      } else {
        exportVotersToCsv(votersToArchive, fileName);
      }

      setBackupProgress(80);
      setBackupStage('Archiving backup entry into Neon PostgreSQL database...');
      updateProgressToast(toastId, {
        progress: 85,
        stage: 'Registering date snapshot in database...',
        detail: 'Writing backup archive audit entry'
      });

      // 3. Register backup record in PostgreSQL database
      const newRecord = await createVoterBackupRecord({
        fileName,
        format: backupFormat,
        totalRecords: votersToArchive.length,
        constituencyScope: backupScope,
        backupDate,
        createdBy: 'SuperAdmin',
        meta: {
          timestamp: new Date().toISOString(),
          source: 'Manual SuperAdmin Date Snapshot',
          totalSupporters: votersToArchive.filter(v => v.status_tag === 'Supporter').length
        }
      });

      setBackupProgress(100);
      setBackupStage('Snapshot Archived Successfully');

      // Complete floating progress toast
      completeProgressToast(toastId, {
        title: 'Date-Stamped Backup Created',
        message: `Saved ${votersToArchive.length} voters to "${fileName}".`,
        type: 'backup-success',
        meta: {
          fileName,
          format: backupFormat,
          totalRecords: votersToArchive.length,
          scope: backupScope,
          backupDate
        }
      });

      // Show rich visual notification toast
      showBackupSuccess({
        fileName,
        format: backupFormat,
        totalRecords: votersToArchive.length,
        scope: backupScope,
        backupDate,
        onDownloadAgain: () => {
          if (backupFormat === 'xlsx') {
            exportVotersToExcel(votersToArchive, fileName);
          } else {
            exportVotersToCsv(votersToArchive, fileName);
          }
        }
      });

      if (onNotification) {
        onNotification(`Date snapshot saved: ${fileName} (${votersToArchive.length} records)`, 'success');
      }

      await loadBackups();
    } catch (err) {
      console.error('Failed to take backup:', err);
      completeProgressToast(toastId, {
        title: 'Backup Failed',
        message: err.message || 'Could not create voter backup snapshot',
        type: 'error'
      });
      showError('Backup Snapshot Failed', err.message || 'Error occurred while creating archive');
      if (onNotification) {
        onNotification(`Failed to create date backup: ${err.message}`, 'error');
      }
    } finally {
      setTakingBackup(false);
    }
  };

  const handleDeleteBackup = async (id, fileName) => {
    if (!window.confirm(`Are you sure you want to remove the backup record for "${fileName}"?`)) return;
    try {
      await deleteVoterBackupRecord(id);
      setBackups(prev => prev.filter(b => b.id !== id && b.backup_code !== id));
      showInfo('Backup Deleted', `Removed archive record for "${fileName}"`);
      if (onNotification) {
        onNotification(`Backup record deleted`, 'info');
      }
    } catch (e) {
      console.error('Delete backup error:', e);
      showError('Delete Failed', e.message);
    }
  };

  const handleDownloadHistorical = async (bk) => {
    const toastId = startProgressToast({
      title: 'Preparing Download',
      stage: `Fetching records for backup from ${bk.backup_date || 'archive'}...`,
      initialProgress: 30
    });

    try {
      const queryParams = bk.constituency_scope && bk.constituency_scope !== 'All' ? { constituency: bk.constituency_scope } : {};
      const voters = await fetchAllVotersForExport(queryParams);
      
      updateProgressToast(toastId, {
        progress: 80,
        stage: `Generating ${bk.format ? bk.format.toUpperCase() : 'Spreadsheet'} file...`
      });

      if (bk.format === 'xlsx') {
        exportVotersToExcel(voters, bk.file_name || `Backup_${bk.backup_date}.xlsx`);
      } else {
        exportVotersToCsv(voters, bk.file_name || `Backup_${bk.backup_date}.csv`);
      }

      completeProgressToast(toastId, {
        title: 'Download Ready',
        message: `Downloaded ${voters.length} records from archive "${bk.file_name}".`,
        type: 'success'
      });
    } catch (err) {
      completeProgressToast(toastId, {
        title: 'Download Failed',
        message: err.message,
        type: 'error'
      });
    }
  };

  if (!isOpen) return null;

  if (isRestrictedRole) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
        <div className="relative w-full max-w-lg bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-800 p-6 text-center space-y-4">
          <div className="w-14 h-14 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-2xl flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-rose-500/20 text-rose-300 rounded-full text-xs font-black uppercase tracking-wider border border-rose-500/30">
              <span>Super Admin Restricted</span>
            </span>
            <h2 className="text-lg font-black text-white">Date-Stamped Voter Backups Prohibited</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Date-stamped voter backups, system snapshots, and archive operations are strictly prohibited for Candidate, Campaign Manager, and Volunteer roles. Backup management is reserved exclusively for Super Admin.
            </p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700 text-xs text-slate-400 text-left font-mono space-y-1">
            <div className="flex justify-between"><span>User Role:</span><strong className="text-amber-400 capitalize">{role || 'Candidate'}</strong></div>
            <div className="flex justify-between"><span>Backups & Archives:</span><strong className="text-rose-400">Strictly Prohibited</strong></div>
          </div>
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4.5 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl text-indigo-300">
              <Archive className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Date-Stamped Voter Backups & Archives
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full">
                  PostgreSQL Managed
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Take date-wise snapshots of electorate voter database in CSV and Excel (.xlsx) formats.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Panel: Take New Backup */}
        <div className="p-5 bg-slate-50 border-b border-slate-200">
          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-indigo-600" />
              Create New Date Backup Snapshot
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Backup Date
                </label>
                <input
                  type="date"
                  value={backupDate}
                  onChange={e => setBackupDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Format
                </label>
                <select
                  value={backupFormat}
                  onChange={e => setBackupFormat(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-hidden"
                >
                  <option value="xlsx">📊 Excel Spreadsheet (.xlsx)</option>
                  <option value="csv">📄 Comma-Separated (.csv)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Constituency Scope
                </label>
                <select
                  value={backupScope}
                  onChange={e => setBackupScope(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-hidden"
                >
                  <option value="All">All Constituencies (Entire Database)</option>
                  <option value="Varanasi">Varanasi (PC-77)</option>
                  <option value="Lucknow">Lucknow (PC-35)</option>
                  <option value="Gorakhpur">Gorakhpur (PC-64)</option>
                  <option value="South Delhi">South Delhi (PC-07)</option>
                  <option value="Kalyan West">Kalyan West (PC-24)</option>
                  <option value="Guwahati East">Guwahati East (PC-07)</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={handleCreateDateBackup}
                  disabled={takingBackup}
                  className="w-full py-2 px-3.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {takingBackup ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Archiving...
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      Take Date Backup
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* In-Modal Progress Indicator when creating backup */}
            {takingBackup && (
              <div className="mt-3.5 bg-indigo-50 border border-indigo-200 rounded-xl p-3.5 space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 text-indigo-600 animate-spin" />
                    <span className="font-bold text-indigo-900">{backupStage || 'Archiving database...'}</span>
                  </div>
                  <span className="font-mono font-bold text-indigo-700 bg-white px-2 py-0.5 rounded border border-indigo-200 text-[11px]">
                    {Math.round(backupProgress)}%
                  </span>
                </div>
                <div className="h-2 w-full bg-indigo-100 rounded-full overflow-hidden p-0.5">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-600 via-blue-600 to-emerald-500 rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${backupProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Backups List */}
        <div className="p-5 overflow-y-auto flex-1">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Database className="w-4 h-4 text-slate-500" />
              Historical Date Snapshots ({backups.length})
            </h3>
            <button
              onClick={loadBackups}
              disabled={loading}
              className="text-xs text-slate-600 hover:text-indigo-600 font-medium flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="py-12 text-center text-slate-400">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
              <p className="text-xs">Loading backup archive log...</p>
            </div>
          ) : backups.length === 0 ? (
            <div className="py-10 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <Archive className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="text-xs font-bold text-slate-600">No date backups logged yet</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Click "Take Date Backup" above to generate your first dated snapshot.
              </p>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/90 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3.5">Backup Code</th>
                    <th className="py-2.5 px-3.5">File Name & Scope</th>
                    <th className="py-2.5 px-3.5">Date Stamp</th>
                    <th className="py-2.5 px-3.5">Format</th>
                    <th className="py-2.5 px-3.5 text-right">Voters Archived</th>
                    <th className="py-2.5 px-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {backups.map(bk => (
                    <tr key={bk.id || bk.backup_code} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3.5 font-mono text-[11px] font-bold text-slate-700">
                        {bk.backup_code || `VBK-${bk.id}`}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          {bk.format === 'xlsx' ? (
                            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          )}
                          <span className="truncate max-w-[260px]" title={bk.file_name}>
                            {bk.file_name}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500">
                          Scope: <span className="font-medium text-slate-700">{bk.constituency_scope || 'All'}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600">
                        <div className="flex items-center gap-1 font-medium">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {bk.backup_date}
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            bk.format === 'xlsx'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}
                        >
                          {bk.format || 'xlsx'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-bold text-slate-800">
                        {Number(bk.total_records || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3.5 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          <button
                            onClick={() => handleDownloadHistorical(bk)}
                            title="Download this backup file"
                            className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-md transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteBackup(bk.id, bk.file_name)}
                            title="Delete backup entry"
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Encrypted server storage with audit timestamps</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
