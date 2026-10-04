import React, { useState, useEffect } from 'react';
import {
  Database,
  Download,
  FileCode,
  FileSpreadsheet,
  FileJson,
  Table,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  CheckSquare,
  Square,
  Copy,
  Check,
  Eye,
  X,
  Play,
  ShieldCheck,
  Lock,
  Layers,
  ArrowRight,
  HardDrive,
  Clock,
  Sparkles,
  Server,
  Zap,
  Activity,
  Terminal,
  RotateCcw,
  GitFork,
  CheckCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import databaseMigrationService, { triggerBrowserDownload } from '../../services/databaseMigrationService.js';

export function DatabaseMigrationHub() {
  const { role, user, switchRole } = useAuth();
  const isSuperAdmin = role === 'super_admin' || role === 'admin' || role === 'superadmin';

  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingTables, setLoadingTables] = useState(true);
  const [overview, setOverview] = useState(null);
  const [tables, setTables] = useState([]);
  const [dbError, setDbError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTables, setSelectedTables] = useState(new Set());
  const [exportingFormat, setExportingFormat] = useState(null); // 'sql', 'xlsx', 'json', 'schema', 'csv'
  const [statusMessage, setStatusMessage] = useState(null);
  const [copiedText, setCopiedText] = useState(false);

  // Export options
  const [includeDrop, setIncludeDrop] = useState(false);
  const [includeTransactions, setIncludeTransactions] = useState(true);

  // Table Data Inspection Modal
  const [inspectTable, setInspectTable] = useState(null);
  const [tableDataLoading, setTableDataLoading] = useState(false);
  const [tableData, setTableData] = useState(null);
  const [tablePage, setTablePage] = useState(1);

  // Schema DDL Preview Modal
  const [schemaDdlModal, setSchemaDdlModal] = useState(null);
  const [schemaDdlText, setSchemaDdlText] = useState('');
  const [loadingDdl, setLoadingDdl] = useState(false);

  // Migration Generator Studio State
  const [migrationDesc, setMigrationDesc] = useState('');
  const [migrationType, setMigrationType] = useState('FULL_RELOAD');
  const [generatedMigration, setGeneratedMigration] = useState(null);
  const [sqlEditorText, setSqlEditorText] = useState('');
  const [validatingSql, setValidatingSql] = useState(false);
  const [sqlValidationResult, setSqlValidationResult] = useState(null);
  const [executingMigration, setExecutingMigration] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);

  // Export History Tracker
  const [exportHistory, setExportHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('campaign_os_migration_exports_history');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    if (isSuperAdmin) {
      loadDatabaseState();
    }
  }, [isSuperAdmin]);

  const loadDatabaseState = async () => {
    setLoadingOverview(true);
    setLoadingTables(true);
    setDbError(null);
    setStatusMessage(null);

    try {
      const [overviewRes, tablesRes] = await Promise.all([
        databaseMigrationService.getOverview(),
        databaseMigrationService.getTables()
      ]);

      if (!overviewRes || !overviewRes.success || !overviewRes.data) {
        throw new Error(overviewRes?.error || 'Database overview introspection failed.');
      }
      if (!tablesRes || !tablesRes.success || !Array.isArray(tablesRes.data)) {
        throw new Error(tablesRes?.error || 'Database tables introspection failed.');
      }

      setOverview(overviewRes.data);
      setTables(tablesRes.data);
      // All discovered tables selected by default
      setSelectedTables(new Set(tablesRes.data.map(t => t.name)));
    } catch (err) {
      console.error('Failed to load database state:', err);
      setDbError(err.message || 'PostgreSQL schema introspection failed.');
      setStatusMessage({ type: 'error', text: `Introspection Failed: ${err.message}` });
    } finally {
      setLoadingOverview(false);
      setLoadingTables(false);
    }
  };

  const showToast = (text, type = 'success') => {
    setStatusMessage({ type, text });
    setTimeout(() => {
      setStatusMessage(null);
    }, 6000);
  };

  const addExportHistory = (format, count, details) => {
    const item = {
      id: `exp-${Date.now()}`,
      format: format.toUpperCase(),
      tablesCount: count,
      details,
      timestamp: new Date().toLocaleTimeString(),
      date: new Date().toLocaleDateString(),
      user: user?.email || 'super_admin'
    };
    const updated = [item, ...exportHistory.slice(0, 19)];
    setExportHistory(updated);
    try {
      localStorage.setItem('campaign_os_migration_exports_history', JSON.stringify(updated));
    } catch (e) {}
  };

  // Selection handlers
  const handleToggleTable = (tableName) => {
    const next = new Set(selectedTables);
    if (next.has(tableName)) {
      next.delete(tableName);
    } else {
      next.add(tableName);
    }
    setSelectedTables(next);
  };

  // Select All selects EVERY discovered table globally
  const handleSelectAll = () => {
    const all = new Set(tables.map(t => t.name));
    setSelectedTables(all);
  };

  const handleDeselectAll = () => {
    setSelectedTables(new Set());
  };

  // Export handlers
  const handleExportFullSql = async () => {
    setExportingFormat('sql');
    try {
      const targetTables = selectedTables.size === tables.length ? null : Array.from(selectedTables);
      await databaseMigrationService.exportFullDatabase({
        format: 'sql',
        tables: targetTables,
        includeDrop,
        includeTransactions,
        download: true
      });
      addExportHistory('SQL Dump', targetTables ? targetTables.length : tables.length, 'Full SQL DDL & INSERT batch dump');
      showToast(`✅ Successfully exported ${targetTables ? targetTables.length : tables.length} tables as Full SQL Dump (.sql)!`);
    } catch (err) {
      showToast(`❌ SQL Export Failed: ${err.message}`, 'error');
    } finally {
      setExportingFormat(null);
    }
  };

  const handleExportExcel = async () => {
    setExportingFormat('xlsx');
    try {
      const targetTables = selectedTables.size === tables.length ? null : Array.from(selectedTables);
      await databaseMigrationService.exportFullDatabase({
        format: 'xlsx',
        tables: targetTables,
        download: true
      });
      addExportHistory('Excel Workbook', targetTables ? targetTables.length : tables.length, 'Multi-worksheet .xlsx workbook');
      showToast(`✅ Successfully exported ${targetTables ? targetTables.length : tables.length} tables to Excel Workbook (.xlsx)!`);
    } catch (err) {
      showToast(`❌ Excel Export Failed: ${err.message}`, 'error');
    } finally {
      setExportingFormat(null);
    }
  };

  const handleExportJson = async () => {
    setExportingFormat('json');
    try {
      const targetTables = selectedTables.size === tables.length ? null : Array.from(selectedTables);
      await databaseMigrationService.exportFullDatabase({
        format: 'json',
        tables: targetTables,
        download: true
      });
      addExportHistory('JSON Archive', targetTables ? targetTables.length : tables.length, 'Full database JSON dump');
      showToast(`✅ Successfully exported ${targetTables ? targetTables.length : tables.length} tables as JSON archive (.json)!`);
    } catch (err) {
      showToast(`❌ JSON Export Failed: ${err.message}`, 'error');
    } finally {
      setExportingFormat(null);
    }
  };

  const handleExportSchemaOnly = async () => {
    setExportingFormat('schema');
    try {
      const targetTables = selectedTables.size === tables.length ? null : Array.from(selectedTables);
      await databaseMigrationService.exportSchema({
        format: 'sql',
        tables: targetTables,
        download: true
      });
      addExportHistory('Schema DDL', targetTables ? targetTables.length : tables.length, 'DDL migration script (no data)');
      showToast(`✅ Successfully exported Schema Migration DDL (.sql) for ${targetTables ? targetTables.length : tables.length} tables!`);
    } catch (err) {
      showToast(`❌ Schema Export Failed: ${err.message}`, 'error');
    } finally {
      setExportingFormat(null);
    }
  };

  const handleExportSingleCsv = async (tableName) => {
    setExportingFormat(`csv-${tableName}`);
    try {
      await databaseMigrationService.exportFullDatabase({
        format: 'csv',
        tables: [tableName],
        download: true
      });
      addExportHistory('CSV Table', 1, `Single table export: ${tableName}`);
      showToast(`✅ Exported CSV for table "${tableName}"!`);
    } catch (err) {
      showToast(`❌ CSV Export Failed: ${err.message}`, 'error');
    } finally {
      setExportingFormat(null);
    }
  };

  // Inspect Table Data Modal
  const openInspectTable = async (tableName, page = 1) => {
    setInspectTable(tableName);
    setTablePage(page);
    setTableDataLoading(true);
    try {
      const data = await databaseMigrationService.getTableData(tableName, page, 25);
      setTableData(data);
    } catch (err) {
      showToast(`Failed to load data for ${tableName}: ${err.message}`, 'error');
    } finally {
      setTableDataLoading(false);
    }
  };

  // View Table Schema DDL Modal
  const openSchemaDdlModal = async (tableName = null) => {
    const target = tableName || 'ALL';
    setSchemaDdlModal(target);
    setLoadingDdl(true);
    setSchemaDdlText('');
    try {
      const ddl = await databaseMigrationService.exportSchema({
        format: 'sql',
        tables: tableName ? [tableName] : (selectedTables.size > 0 ? Array.from(selectedTables) : null),
        download: false
      });
      setSchemaDdlText(ddl);
    } catch (err) {
      showToast(`Failed to generate DDL: ${err.message}`, 'error');
    } finally {
      setLoadingDdl(false);
    }
  };

  const handleDownloadCurrentDdl = async () => {
    if (schemaDdlText && schemaDdlText.trim()) {
      const cleanName = (schemaDdlModal || 'all').toLowerCase().replace(/[^a-z0-9_]/g, '_');
      const filename = `campaign_os_schema_ddl_${cleanName}_${new Date().toISOString().slice(0, 10)}.sql`;
      databaseMigrationService.downloadSqlFile(schemaDdlText, filename);
      addExportHistory('Schema DDL', schemaDdlModal === 'ALL' ? (selectedTables.size || tables.length) : 1, `DDL Download: ${schemaDdlModal}`);
      showToast(`✅ Downloaded SQL DDL file: ${filename}`);
    } else {
      await handleExportSchemaOnly();
    }
  };

  const handleDownloadCustomMigrationSql = () => {
    if (!sqlEditorText || !sqlEditorText.trim()) {
      showToast('No SQL script to download in editor', 'error');
      return;
    }
    const filename = generatedMigration?.filename || `custom_migration_${new Date().toISOString().slice(0, 10)}.sql`;
    databaseMigrationService.downloadSqlFile(sqlEditorText, filename);
    showToast(`✅ Downloaded migration SQL: ${filename}`);
  };

  // Migration Studio Handlers
  const handleGenerateMigration = async () => {
    try {
      const targetTables = Array.from(selectedTables);
      const desc = migrationDesc.trim() || (migrationType === 'FULL_RELOAD' ? 'full_database_reload' : 'schema_migration');
      const res = await databaseMigrationService.generateMigrationScript(desc, migrationType, targetTables);
      setGeneratedMigration(res);
      setSqlEditorText(res.sql);
      setSqlValidationResult(null);
      setVerificationResult(null);
      showToast(`✨ Generated migration file: ${res.filename}`);
    } catch (err) {
      showToast(`Failed to generate migration: ${err.message}`, 'error');
    }
  };

  const handleValidateSql = async () => {
    if (!sqlEditorText.trim()) return;
    setValidatingSql(true);
    setSqlValidationResult(null);
    try {
      const res = await databaseMigrationService.validateDdl(sqlEditorText);
      setSqlValidationResult(res);
      if (res.valid) {
        showToast('✅ SQL script passed PostgreSQL transactional dry-run validation!');
      } else {
        showToast(`❌ SQL validation error: ${res.error}`, 'error');
      }
    } catch (err) {
      setSqlValidationResult({ valid: false, error: err.message });
      showToast(`❌ SQL validation error: ${err.message}`, 'error');
    } finally {
      setValidatingSql(false);
    }
  };

  const handleExecuteMigration = async () => {
    if (!sqlEditorText.trim()) return;
    const confirmRun = window.confirm(
      '⚠️ SUPERADMIN CONFIRMATION REQUIRED:\n\nYou are about to execute a database schema migration directly on the PostgreSQL database.\n\nAll statements will run inside an ACID transaction block with automatic rollback on error.\n\nDo you wish to proceed?'
    );
    if (!confirmRun) return;

    setExecutingMigration(true);
    try {
      const res = await databaseMigrationService.executeMigration(sqlEditorText, generatedMigration?.filename || 'Manual Migration');
      showToast('🚀 Migration executed successfully on PostgreSQL database!');
      
      // Perform Live Post-Migration Verification
      const verifyRes = await databaseMigrationService.verifyMigration();
      if (verifyRes && verifyRes.verification) {
        setVerificationResult(verifyRes.verification);
      }
      loadDatabaseState();
    } catch (err) {
      showToast(`❌ Migration execution failed: ${err.message}`, 'error');
    } finally {
      setExecutingMigration(false);
    }
  };

  const handleCopySql = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
    showToast('Copied SQL to clipboard!');
  };

  // Filtered tables by search
  const filteredTables = tables.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Security Barrier: Non-SuperAdmin access restriction
  if (!isSuperAdmin) {
    return (
      <div className="bg-white p-8 rounded-3xl border border-rose-200 shadow-sm max-w-2xl mx-auto text-center space-y-4 my-8">
        <div className="w-14 h-14 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <span className="px-3 py-1 bg-rose-100 text-rose-800 text-[10px] font-black rounded-full uppercase tracking-wider">
            SuperAdmin Access Only
          </span>
          <h2 className="text-xl font-bold text-slate-900 mt-2">Restricted Schema Migration & Database Export Suite</h2>
        </div>
        <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
          Security Policy: Database schema migration tools and full database exports contain sensitive architectural definitions and voter records. Only <strong>Super Admin</strong> accounts have authorization to export or modify schemas.
        </p>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-left text-xs space-y-1 text-slate-700 max-w-md mx-auto">
          <div className="flex justify-between">
            <span className="font-bold text-slate-500">Current Role:</span>
            <span className="font-mono uppercase font-black text-rose-600">{role || 'Public / Guest'}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-bold text-slate-500">Required Role:</span>
            <span className="font-mono uppercase font-black text-purple-700">SUPER_ADMIN</span>
          </div>
        </div>

        <div className="pt-2 flex justify-center space-x-3 text-xs">
          <button
            onClick={() => switchRole('super_admin')}
            className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center space-x-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Switch Role to Super Admin</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Security Header */}
      <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-80 h-80 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-purple-950/80 border border-purple-500/50 text-purple-300 text-[11px] font-extrabold shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
              <span>POSTGRESQL INTROSPECTION & COMPLETE EXPORT ENGINE</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center space-x-3">
              <Database className="w-7 h-7 text-purple-400" />
              <span>Schema Migration & Full Database Export Suite</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed">
              Live PostgreSQL database introspection, foreign-key dependency ordered SQL dumps, multi-worksheet Excel workbooks, JSON archives, and ACID migration studio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={loadDatabaseState}
              disabled={loadingOverview || loadingTables}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl border border-slate-700 flex items-center space-x-2 transition-all cursor-pointer shadow-xs disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loadingOverview ? 'animate-spin' : ''}`} />
              <span>Refresh Introspection</span>
            </button>
            <button
              onClick={() => openSchemaDdlModal()}
              disabled={loadingTables || tables.length === 0}
              className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl flex items-center space-x-2 transition-all shadow-md cursor-pointer disabled:opacity-50"
            >
              <FileCode className="w-4 h-4" />
              <span>View Full Schema DDL</span>
            </button>
          </div>
        </div>
      </div>

      {/* Database Error State Banner */}
      {dbError && (
        <div className="p-6 bg-rose-50 border-2 border-rose-300 rounded-3xl text-xs space-y-3 animate-in fade-in">
          <div className="flex items-center space-x-3 text-rose-900 font-extrabold text-sm">
            <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0" />
            <span>Database Introspection Failed</span>
          </div>
          <p className="text-rose-700 font-medium leading-relaxed">
            Unable to introspect the connected PostgreSQL database schema: <code className="bg-rose-100 px-2 py-0.5 rounded font-mono text-rose-950">{dbError}</code>
          </p>
          <div className="pt-2">
            <button
              onClick={loadDatabaseState}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs flex items-center space-x-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry Introspection</span>
            </button>
          </div>
        </div>
      )}

      {/* Toast / Notification Banner */}
      {statusMessage && !dbError && (
        <div className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between shadow-sm animate-in fade-in ${
          statusMessage.type === 'error'
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          <div className="flex items-center space-x-2">
            {statusMessage.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* DATABASE HEALTH & LIVE METRICS BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
            <span>DB Status</span>
            <Server className="w-3.5 h-3.5 text-blue-500" />
          </div>
          <div className="text-base font-black text-slate-900 flex items-center space-x-1.5">
            <span className={`w-2 h-2 rounded-full ${overview?.connected ? 'bg-emerald-500' : dbError ? 'bg-rose-500' : 'bg-amber-500 animate-pulse'}`} />
            <span>{overview?.connected ? 'CONNECTED' : dbError ? 'ERROR' : 'CONNECTING...'}</span>
          </div>
          <div className="text-[10px] text-slate-400 truncate font-mono">{overview?.host || 'PostgreSQL Host'}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
            <span>Total Tables</span>
            <Table className="w-3.5 h-3.5 text-purple-500" />
          </div>
          <div className="text-base font-black text-purple-900">
            {loadingTables ? '...' : tables.length}
          </div>
          <div className="text-[10px] text-slate-400">All live PostgreSQL tables</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
            <span>Total Records</span>
            <Layers className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-base font-black text-emerald-900">
            {loadingOverview ? '...' : (overview?.totalRows !== undefined ? overview.totalRows.toLocaleString() : '—')}
          </div>
          <div className="text-[10px] text-slate-400">Rows across database</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
            <span>Estimated Size</span>
            <HardDrive className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-base font-black text-amber-900">
            {loadingOverview ? '...' : (overview?.totalSizeFormatted || '—')}
          </div>
          <div className="text-[10px] text-slate-400">Disk allocation</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
            <span>Engine Version</span>
            <Terminal className="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <div className="text-base font-black text-slate-900 truncate">
            {overview?.version ? overview.version.slice(0, 16) : 'PostgreSQL'}
          </div>
          <div className="text-[10px] text-slate-400 font-mono">{overview?.database || 'neondb'}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
            <span>Ping Latency</span>
            <Activity className="w-3.5 h-3.5 text-rose-500" />
          </div>
          <div className="text-base font-black text-slate-900">
            {overview?.latencyMs !== undefined ? `${overview.latencyMs} ms` : '—'}
          </div>
          <div className="text-[10px] text-emerald-600 font-bold">Optimal Speed</div>
        </div>
      </div>

      {/* MASTER ONE-CLICK DATABASE EXPORT STATION */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-gradient-to-br from-purple-600 to-indigo-600 text-white rounded-xl shadow-md">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <span>Master Database Export Station</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 uppercase">
                  {selectedTables.size} of {tables.length} tables selected
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                Full PostgreSQL export with dependency-ordered DDL and batched transactional INSERT statements.
              </p>
            </div>
          </div>

          {/* Export Configurations Toggle */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center space-x-1.5 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={includeDrop}
                onChange={(e) => setIncludeDrop(e.target.checked)}
                className="rounded border-slate-300 text-purple-600 focus:ring-purple-500 w-3.5 h-3.5"
              />
              <span>Include DROP TABLE IF EXISTS CASCADE</span>
            </label>

            <label className="flex items-center space-x-1.5 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={includeTransactions}
                onChange={(e) => setIncludeTransactions(e.target.checked)}
                className="rounded border-slate-300 text-purple-600 focus:ring-purple-500 w-3.5 h-3.5"
              />
              <span>Wrap in BEGIN...COMMIT Transaction</span>
            </label>
          </div>
        </div>

        {/* 4 Primary Export Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Full SQL Dump */}
          <div className="bg-gradient-to-b from-purple-50/60 to-white p-5 rounded-2xl border border-purple-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-purple-300 transition-all">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-purple-600 text-white rounded-xl shadow-xs">
                  <FileCode className="w-5 h-5" />
                </div>
                <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded-md font-extrabold text-[10px] uppercase">
                  RECOMMENDED
                </span>
              </div>
              <h4 className="font-extrabold text-sm text-slate-900">Complete SQL Dump (.sql)</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Dependency-ordered schema DDL with batched transactional INSERT statements for all table records.
              </p>
            </div>

            <button
              onClick={handleExportFullSql}
              disabled={exportingFormat !== null || selectedTables.size === 0}
              className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              {exportingFormat === 'sql' ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Dumping SQL...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Export SQL Dump ({selectedTables.size})</span>
                </>
              )}
            </button>
          </div>

          {/* Card 2: Excel Multi-Sheet Workbook */}
          <div className="bg-gradient-to-b from-emerald-50/60 to-white p-5 rounded-2xl border border-emerald-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-300 transition-all">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-extrabold text-[10px] uppercase">
                  ALL TABLES
                </span>
              </div>
              <h4 className="font-extrabold text-sm text-slate-900">Excel Workbook (.xlsx)</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Exports all database tables into separate worksheets inside a single multi-sheet Excel file.
              </p>
            </div>

            <button
              onClick={handleExportExcel}
              disabled={exportingFormat !== null || selectedTables.size === 0}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              {exportingFormat === 'xlsx' ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Generating Excel...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Export Excel Workbook</span>
                </>
              )}
            </button>
          </div>

          {/* Card 3: JSON Complete Archive */}
          <div className="bg-gradient-to-b from-blue-50/60 to-white p-5 rounded-2xl border border-blue-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-300 transition-all">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-blue-600 text-white rounded-xl shadow-xs">
                  <FileJson className="w-5 h-5" />
                </div>
                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-md font-extrabold text-[10px] uppercase">
                  JSON ARCHIVE
                </span>
              </div>
              <h4 className="font-extrabold text-sm text-slate-900">JSON Database Archive (.json)</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Complete machine-readable archive containing column types, metadata, primary keys, and raw rows.
              </p>
            </div>

            <button
              onClick={handleExportJson}
              disabled={exportingFormat !== null || selectedTables.size === 0}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              {exportingFormat === 'json' ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Archiving JSON...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Export JSON Archive</span>
                </>
              )}
            </button>
          </div>

          {/* Card 4: Schema DDL Only */}
          <div className="bg-gradient-to-b from-amber-50/60 to-white p-5 rounded-2xl border border-amber-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-300 transition-all">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-amber-600 text-white rounded-xl shadow-xs">
                  <Layers className="w-5 h-5" />
                </div>
                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded-md font-extrabold text-[10px] uppercase">
                  DDL ONLY
                </span>
              </div>
              <h4 className="font-extrabold text-sm text-slate-900">Schema Migration DDL (.sql)</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Zero-data CREATE TABLE, constraints, and index definitions for spinning up fresh database instances.
              </p>
            </div>

            <button
              onClick={handleExportSchemaOnly}
              disabled={exportingFormat !== null || selectedTables.size === 0}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              {exportingFormat === 'schema' ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Generating DDL...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Export Schema DDL</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* GRANULAR DATA TABLES INSPECTOR & SELECTION DIRECTORY */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-slate-100 text-slate-700 rounded-xl">
              <Table className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Database Tables Directory ({tables.length})</h3>
              <p className="text-xs text-slate-500">
                Inspect columns, primary keys, records, dependencies, and export individual tables or subsets.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search table name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 font-medium"
              />
            </div>

            <button
              onClick={handleSelectAll}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              Select All ({tables.length})
            </button>

            <button
              onClick={handleDeselectAll}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              Deselect All
            </button>
          </div>
        </div>

        {/* Table Listing */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-black text-[10px] tracking-wider">
              <tr>
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={tables.length > 0 && selectedTables.size === tables.length}
                    onChange={(e) => e.target.checked ? handleSelectAll() : handleDeselectAll()}
                    className="rounded border-slate-300 text-purple-600 focus:ring-purple-500 w-3.5 h-3.5 cursor-pointer"
                  />
                </th>
                <th className="p-3">Table Name</th>
                <th className="p-3">Columns</th>
                <th className="p-3">Primary Key</th>
                <th className="p-3">Records</th>
                <th className="p-3">Est. Size</th>
                <th className="p-3">Dependencies</th>
                <th className="p-3 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingTables ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500 space-y-2">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-purple-600 mb-2" />
                    <div className="font-bold text-xs text-slate-700">Introspecting live PostgreSQL database catalog...</div>
                    <div className="text-[11px] text-slate-400">Discovering tables, columns, constraints, foreign keys, and live row counts</div>
                  </td>
                </tr>
              ) : filteredTables.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500 space-y-2">
                    <div className="font-bold text-xs text-slate-700">{searchTerm ? `No tables matching "${searchTerm}"` : 'No database tables discovered.'}</div>
                    {searchTerm && (
                      <button onClick={() => setSearchTerm('')} className="text-purple-600 hover:underline text-xs font-bold cursor-pointer pt-1">
                        Clear Search Filter
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredTables.map((tbl) => {
                  const isSelected = selectedTables.has(tbl.name);
                  const hasDeps = tbl.dependsOn && tbl.dependsOn.length > 0;
                  return (
                    <tr
                      key={tbl.name}
                      className={`transition-all hover:bg-slate-50/80 ${
                        isSelected ? 'bg-purple-50/30' : ''
                      }`}
                    >
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleTable(tbl.name)}
                          className="rounded border-slate-300 text-purple-600 focus:ring-purple-500 w-3.5 h-3.5 cursor-pointer"
                        />
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-slate-900 font-mono text-xs flex items-center space-x-1.5">
                          <Table className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                          <span>{tbl.name}</span>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-extrabold text-[10px]">
                          {tbl.columnCount || tbl.columns?.length || 0} Cols
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="font-mono text-slate-600 text-[11px]">
                          {tbl.primaryKeys && tbl.primaryKeys.length > 0 ? tbl.primaryKeys.join(', ') : 'id'}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="font-extrabold text-slate-800 text-xs">
                          {tbl.rowCount !== undefined ? tbl.rowCount.toLocaleString() : '—'}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="text-slate-500 font-mono text-[11px]">
                          {tbl.sizeFormatted || '—'}
                        </span>
                      </td>
                      <td className="p-3">
                        {hasDeps ? (
                          <span className="inline-flex items-center space-x-1 text-[10px] text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded font-mono" title={`Depends on: ${tbl.dependsOn.join(', ')}`}>
                            <GitFork className="w-3 h-3" />
                            <span>{tbl.dependsOn.length} FK</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-mono">Root</span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end space-x-1.5">
                          <button
                            onClick={() => openInspectTable(tbl.name, 1)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-purple-100 hover:text-purple-700 text-slate-700 font-bold rounded-lg transition-all flex items-center space-x-1 cursor-pointer text-[11px]"
                            title="Inspect table live data"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Data</span>
                          </button>
                          <button
                            onClick={() => openSchemaDdlModal(tbl.name)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-blue-100 hover:text-blue-700 text-slate-700 font-bold rounded-lg transition-all flex items-center space-x-1 cursor-pointer text-[11px]"
                            title="View table DDL SQL"
                          >
                            <FileCode className="w-3 h-3" />
                            <span>DDL</span>
                          </button>
                          <button
                            onClick={() => handleExportSingleCsv(tbl.name)}
                            disabled={exportingFormat === `csv-${tbl.name}`}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-emerald-100 hover:text-emerald-700 text-slate-700 font-bold rounded-lg transition-all flex items-center space-x-1 cursor-pointer text-[11px]"
                            title="Download single table CSV"
                          >
                            <Download className="w-3 h-3" />
                            <span>CSV</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SCHEMA MIGRATION STUDIO & VERSIONED SCRIPT GENERATOR */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Schema Migration Generator & SQL Execution Studio</h3>
            <p className="text-xs text-slate-500">
              Generate versioned timestamped migration files, run dry-run validation checks, and execute safe transactional migrations.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Migration Generator Form */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Migration Description / Change Identifier
              </label>
              <input
                type="text"
                value={migrationDesc}
                onChange={(e) => setMigrationDesc(e.target.value)}
                placeholder="e.g. full_database_reload"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Migration Direction / Type
              </label>
              <select
                value={migrationType}
                onChange={(e) => setMigrationType(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
              >
                <option value="FULL_RELOAD">FULL RELOAD (Complete PostgreSQL Database)</option>
                <option value="UP">UP Migration (Apply New Schema Changes)</option>
                <option value="DOWN">DOWN Migration (Rollback Script)</option>
              </select>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="font-bold text-slate-800">Target Tables Included:</div>
              <div className="text-indigo-700 font-extrabold text-xs">
                {selectedTables.size} of {tables.length} tables
              </div>
              <div className="text-slate-500 text-[11px] pt-1 space-y-0.5 font-medium">
                <div>✓ Complete PostgreSQL Schema (DDL)</div>
                <div>✓ Primary Keys & Unique Constraints</div>
                <div>✓ Indexes & Identity Sequences</div>
                <div>✓ Foreign Key Constraints</div>
              </div>
            </div>

            <button
              onClick={handleGenerateMigration}
              disabled={tables.length === 0}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate Migration Template</span>
            </button>
          </div>

          {/* Right Column: SQL Editor & Validation Area */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 flex items-center space-x-2">
                <span>SQL Migration Script (PostgreSQL DDL/DML)</span>
                {generatedMigration && (
                  <span className="font-mono text-[10px] text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                    {generatedMigration.filename}
                  </span>
                )}
              </label>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleCopySql(sqlEditorText)}
                  disabled={!sqlEditorText}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] rounded-lg transition-all flex items-center space-x-1 cursor-pointer disabled:opacity-50"
                >
                  {copiedText ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedText ? 'Copied' : 'Copy SQL'}</span>
                </button>
                <button
                  onClick={handleDownloadCustomMigrationSql}
                  disabled={!sqlEditorText}
                  className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-[11px] rounded-lg transition-all flex items-center space-x-1 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3 h-3" />
                  <span>Download .sql</span>
                </button>
              </div>
            </div>

            <textarea
              rows={8}
              value={sqlEditorText}
              onChange={(e) => setSqlEditorText(e.target.value)}
              placeholder="-- Click 'Generate Migration Template' or enter custom PostgreSQL DDL/DML script here...&#10;BEGIN;&#10;-- DDL statements&#10;COMMIT;"
              className="w-full p-3 bg-slate-950 text-emerald-400 font-mono text-xs rounded-2xl border border-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden leading-relaxed shadow-inner"
            />

            {/* Validation Feedback */}
            {sqlValidationResult && (
              <div className={`p-3.5 rounded-xl border text-xs flex items-center space-x-2 ${
                sqlValidationResult.valid
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {sqlValidationResult.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>
                  {sqlValidationResult.valid
                    ? `Validation Passed: ${sqlValidationResult.message || `${sqlValidationResult.statementCount} statements verified.`}`
                    : `Validation Failed: ${sqlValidationResult.error}`}
                </span>
              </div>
            )}

            {/* Post-Migration Verification Output */}
            {verificationResult && (
              <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl space-y-2 text-xs text-emerald-950 animate-in fade-in">
                <div className="flex items-center space-x-2 font-black text-emerald-900">
                  <CheckCheck className="w-4 h-4 text-emerald-600" />
                  <span>Migration Verification Status: {verificationResult.status}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-[11px]">
                  <div>Total Tables: <strong className="text-emerald-800">{verificationResult.tableCount}</strong> ({verificationResult.details.tables})</div>
                  <div>Total Records: <strong className="text-emerald-800">{verificationResult.totalRecords?.toLocaleString()}</strong> ({verificationResult.details.records})</div>
                  <div>Constraints: <strong className="text-emerald-800">{verificationResult.constraintsCount}</strong> ({verificationResult.details.constraints})</div>
                  <div>Indexes: <strong className="text-emerald-800">{verificationResult.indexesCount}</strong> ({verificationResult.details.indexes})</div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                onClick={handleValidateSql}
                disabled={validatingSql || !sqlEditorText.trim()}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckSquare className="w-4 h-4 text-indigo-600" />
                <span>{validatingSql ? 'Checking Syntax...' : 'Dry-Run Validate SQL'}</span>
              </button>

              <button
                onClick={handleExecuteMigration}
                disabled={executingMigration || !sqlEditorText.trim()}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                {executingMigration ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Executing Inside Transaction...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Execute Migration (SuperAdmin)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* EXPORT ACTIVITY & AUDIT TRAIL */}
      {exportHistory.length > 0 && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-slate-500" />
              <h4 className="text-sm font-bold text-slate-900">Recent SuperAdmin Export Activity</h4>
            </div>
            <button
              onClick={() => {
                setExportHistory([]);
                localStorage.removeItem('campaign_os_migration_exports_history');
              }}
              className="text-[11px] text-slate-400 hover:text-slate-600 font-medium cursor-pointer"
            >
              Clear Log
            </button>
          </div>

          <div className="space-y-2">
            {exportHistory.map((item) => (
              <div key={item.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-3">
                  <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded font-black text-[10px]">
                    {item.format}
                  </span>
                  <span className="font-bold text-slate-800">{item.details}</span>
                  <span className="text-slate-400 text-[11px]">({item.tablesCount} Tables)</span>
                </div>
                <div className="text-slate-400 text-[11px] font-mono">
                  {item.date} {item.timestamp}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL 1: INSPECT TABLE LIVE DATA (z-[99999]) */}
      {inspectTable && (
        <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-slate-300 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-purple-100 text-purple-700 rounded-xl">
                  <Table className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <span>Live Table Data Browser:</span>
                    <span className="font-mono text-purple-700 font-black">{inspectTable}</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Showing Page {tablePage} • Total Records: {tableData?.totalCount || 0}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleExportSingleCsv(inspectTable)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5 cursor-pointer shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Table CSV</span>
                </button>
                <button
                  onClick={() => setInspectTable(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: Table Records */}
            <div className="p-5 overflow-auto flex-1 bg-slate-50/50">
              {tableDataLoading ? (
                <div className="py-16 text-center space-y-2">
                  <RefreshCw className="w-6 h-6 text-purple-600 animate-spin mx-auto" />
                  <p className="text-xs text-slate-500">Reading records from PostgreSQL database...</p>
                </div>
              ) : tableData?.rows && tableData.rows.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 border-b border-slate-200 font-bold text-slate-700 text-[11px]">
                      <tr>
                        {Object.keys(tableData.rows[0]).map((col) => (
                          <th key={col} className="p-2.5 font-mono">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      {tableData.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50">
                          {Object.keys(tableData.rows[0]).map((col) => {
                            const val = row[col];
                            return (
                              <td key={col} className="p-2.5 max-w-xs truncate text-slate-700">
                                {val === null ? (
                                  <span className="text-slate-400 italic">null</span>
                                ) : typeof val === 'object' ? (
                                  <span className="text-indigo-600">{JSON.stringify(val)}</span>
                                ) : (
                                  String(val)
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-16 text-center text-slate-400 text-xs">
                  No records found in table "{inspectTable}".
                </div>
              )}
            </div>

            {/* Modal Footer: Pagination */}
            {tableData && tableData.totalPages > 1 && (
              <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs shrink-0">
                <span className="text-slate-500">
                  Page {tablePage} of {tableData.totalPages}
                </span>
                <div className="flex space-x-1.5">
                  <button
                    disabled={tablePage <= 1}
                    onClick={() => openInspectTable(inspectTable, tablePage - 1)}
                    className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    disabled={tablePage >= tableData.totalPages}
                    onClick={() => openInspectTable(inspectTable, tablePage + 1)}
                    className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: SCHEMA DDL VIEWER (z-[99999]) */}
      {schemaDdlModal && (
        <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-300 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-100 text-blue-700 rounded-xl">
                  <FileCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <span>PostgreSQL Schema DDL Preview:</span>
                    <span className="font-mono text-blue-700 font-extrabold">{schemaDdlModal}</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    PostgreSQL 14+ DDL CREATE TABLE, Data Types, Constraints, Sequences & Indexes
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleCopySql(schemaDdlText)}
                  disabled={loadingDdl || !schemaDdlText}
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl flex items-center space-x-1 cursor-pointer transition-all disabled:opacity-50"
                >
                  {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedText ? 'Copied' : 'Copy DDL'}</span>
                </button>
                <button
                  onClick={handleDownloadCurrentDdl}
                  disabled={loadingDdl}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5 cursor-pointer shadow-md transition-all disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .sql</span>
                </button>
                <button
                  onClick={() => setSchemaDdlModal(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: DDL Code Terminal */}
            <div className="p-5 overflow-auto flex-1 bg-slate-950 text-emerald-400 font-mono text-xs leading-relaxed selection:bg-purple-900 selection:text-white">
              {loadingDdl ? (
                <div className="py-24 text-center text-slate-400 space-y-3">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-500" />
                  <p className="text-xs font-sans">Introspecting catalog & generating PostgreSQL schema DDL script...</p>
                </div>
              ) : (
                <pre className="whitespace-pre-wrap">{schemaDdlText}</pre>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 bg-slate-900 text-slate-400 border-t border-slate-800 flex items-center justify-between text-xs shrink-0">
              <div className="flex items-center space-x-2 text-[11px]">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Dialect: PostgreSQL 14+ / Neon / Cloud SQL / Supabase</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleCopySql(schemaDdlText)}
                  className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg cursor-pointer"
                >
                  Copy All
                </button>
                <button
                  onClick={handleDownloadCurrentDdl}
                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg flex items-center space-x-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>Download SQL File</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DatabaseMigrationHub;
