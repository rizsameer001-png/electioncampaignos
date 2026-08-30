import React, { useState, useEffect } from 'react';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  RefreshCw,
  Database,
  ArrowRight,
  ShieldCheck,
  Table,
  Check,
  Download,
  Layers,
  AlertCircle,
  Eye,
  BarChart3,
  XCircle,
  FileText
} from 'lucide-react';
import electoralHubService from '../../services/electoralHubService';

export const ElectoralImportCenter = () => {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [staging, setStaging] = useState(false);
  const [stagedBatch, setStagedBatch] = useState(null);
  const [dataType, setDataType] = useState('ELECTORAL_ROLL');
  const [fileName, setFileName] = useState('Varanasi_Cantt_Voters_Part42_SSR2026.csv');
  const [activeStep, setActiveStep] = useState(1);
  const [selectedBatchForInspection, setSelectedBatchForInspection] = useState(null);

  // 8-step Pipeline stages
  const pipelineSteps = [
    { id: 1, name: 'Upload', desc: 'Secure payload upload' },
    { id: 2, name: 'Staging', desc: 'Isolated sandbox environment' },
    { id: 3, name: 'Validate', desc: 'Schema & EPIC checksum check' },
    { id: 4, name: 'Duplicate Detection', desc: 'Cross-roll duplicate check' },
    { id: 5, name: 'Reconciliation', desc: 'Hierarchy mapping verification' },
    { id: 6, name: 'Approval', desc: 'Returning Officer validation' },
    { id: 7, name: 'Import', desc: 'Commit to core database' },
    { id: 8, name: 'Statistics', desc: 'Roll stats update & telemetry' }
  ];

  useEffect(() => {
    loadBatches();
  }, []);

  const loadBatches = async () => {
    setLoading(true);
    try {
      const res = await electoralHubService.getImportBatches();
      if (res.success) setBatches(res.data);
    } catch (err) {
      console.error('Error fetching import batches:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateStage = async () => {
    setStaging(true);
    setActiveStep(1);
    
    // Simulate step progress
    setTimeout(() => setActiveStep(2), 400);
    setTimeout(() => setActiveStep(3), 800);
    setTimeout(() => setActiveStep(4), 1200);
    setTimeout(() => setActiveStep(5), 1600);
    setTimeout(() => setActiveStep(6), 2000);

    try {
      const simulatedData = {
        dataType,
        fileName,
        totalRecords: 1250,
        validRecords: 1242,
        invalidRecords: 8,
        duplicateRecords: 0,
        errorLog: [
          { row: 142, field: 'epic_number', error: 'Invalid EPIC format checksum: UP/42/123/XX' },
          { row: 418, field: 'age', error: 'Age 17 below statutory voting threshold' },
          { row: 890, field: 'booth_number', error: 'Booth 99 not mapped in AC #390' }
        ],
        reconciliationSummary: {
          assemblyConstituency: 'Varanasi Cantt (#390)',
          ward: 'Sigra Ward (#12)',
          totalVotersDetected: 1250,
          newVotersAdded: 1180,
          voterRecordsUpdated: 62,
          unmappedRecords: 8,
          checksumQualityPct: 99.36
        }
      };

      const res = await electoralHubService.stageImportBatch(simulatedData);
      if (res.success) {
        setStagedBatch(res.data);
        setBatches(prev => [res.data, ...prev]);
      }
    } catch (err) {
      console.error('Error staging batch:', err);
    } finally {
      setStaging(false);
    }
  };

  const handleCommitBatch = async (batchId) => {
    setActiveStep(7);
    try {
      const res = await electoralHubService.commitImportBatch(batchId);
      if (res.success) {
        setActiveStep(8);
        setBatches(prev => prev.map(b => b.id === batchId ? { ...b, status: 'COMMITTED', completed_at: new Date().toISOString() } : b));
        if (stagedBatch?.id === batchId) {
          setStagedBatch(prev => ({ ...prev, status: 'COMMITTED', completed_at: new Date().toISOString() }));
        }
      }
    } catch (err) {
      console.error('Error committing batch:', err);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 p-6 md:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[11px] font-extrabold uppercase rounded-full tracking-wider flex items-center gap-1.5">
                <Database className="w-3 h-3" />
                Universal 8-Step Electoral Import Pipeline
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <Upload className="w-7 h-7 text-blue-400" />
              <span>Electoral Roll & Staging Pipeline</span>
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl font-medium leading-relaxed">
              Strict multi-tier ingestion: Upload → Staging → Validate → Duplicate Detection → Reconciliation → Approval → Import → Statistics. Never directly inserts unvalidated files.
            </p>
          </div>
        </div>
      </div>

      {/* 8-Step Pipeline Indicator Visualizer */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>Strict Lifecycle Pipeline Compliance</span>
          </h3>
          <span className="text-xs text-slate-500 font-bold">Step {activeStep} of 8: {pipelineSteps[activeStep - 1]?.name}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {pipelineSteps.map((step) => (
            <div
              key={step.id}
              className={`p-3 rounded-2xl border transition-all text-center flex flex-col justify-between ${
                activeStep === step.id
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : activeStep > step.id
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-50 text-slate-500 border-slate-100'
              }`}
            >
              <div className="flex items-center justify-center mb-1">
                {activeStep > step.id ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                    activeStep === step.id ? 'bg-white text-indigo-600' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {step.id}
                  </span>
                )}
              </div>
              <div className="text-[11px] font-extrabold leading-tight">{step.name}</div>
              <div className={`text-[9px] mt-0.5 ${activeStep === step.id ? 'text-indigo-100' : 'text-slate-400'}`}>
                {step.desc}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stage New Batch Box */}
      <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-6">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-blue-600" />
            <span>Stage Electoral Roll CSV / Excel Dataset</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Parse records through schema validation and duplicate detection prior to database commit.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Data Feed Type</label>
            <select
              value={dataType}
              onChange={(e) => setDataType(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 cursor-pointer"
            >
              <option value="ELECTORAL_ROLL">ECI Electoral Roll (EPIC & Voters)</option>
              <option value="POLLING_BOOTHS">Polling Booths & Geo-Anchors (GIS)</option>
              <option value="WARD_DELIMITATION">Ward & Local Body Delimitation</option>
              <option value="CANDIDATE_AFFIDAVITS">Form 26 Candidate Affidavits</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Target Filename / Source Tag</label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={handleSimulateStage}
              disabled={staging}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {staging ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>Upload & Run Pipeline</span>
            </button>
          </div>
        </div>

        {/* Staged Diagnostics Preview */}
        {stagedBatch && (
          <div className="p-5 bg-blue-50/60 rounded-2xl border border-blue-200 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <span className="px-2 py-0.5 bg-blue-600 text-white text-[10px] font-black rounded-md uppercase">
                  STAGING VALIDATION & RECONCILIATION COMPLETE
                </span>
                <h4 className="text-base font-black text-slate-900 mt-1">Batch #{stagedBatch.batch_number}</h4>
                <p className="text-xs text-slate-600 font-medium">{stagedBatch.file_name} • {stagedBatch.data_type}</p>
              </div>

              {stagedBatch.status === 'STAGED' && (
                <button
                  onClick={() => handleCommitBatch(stagedBatch.id)}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Authorize & Commit Batch to Hub</span>
                </button>
              )}

              {stagedBatch.status === 'COMMITTED' && (
                <span className="px-3 py-1.5 bg-emerald-100 text-emerald-800 font-bold text-xs rounded-xl flex items-center gap-1.5 border border-emerald-200">
                  <CheckCircle2 className="w-4 h-4" /> Committed to Production Hub
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-white rounded-xl border border-blue-100 text-center">
                <span className="text-slate-400 block text-[10px] font-bold">TOTAL ROWS</span>
                <strong className="text-slate-900 text-base">{stagedBatch.total_records}</strong>
              </div>
              <div className="p-3 bg-white rounded-xl border border-blue-100 text-center">
                <span className="text-slate-400 block text-[10px] font-bold">VALID RECORDS</span>
                <strong className="text-emerald-700 text-base">{stagedBatch.valid_records}</strong>
              </div>
              <div className="p-3 bg-white rounded-xl border border-blue-100 text-center">
                <span className="text-slate-400 block text-[10px] font-bold">FLAGGED ERRORS</span>
                <strong className="text-rose-700 text-base">{stagedBatch.invalid_records}</strong>
              </div>
              <div className="p-3 bg-white rounded-xl border border-blue-100 text-center">
                <span className="text-slate-400 block text-[10px] font-bold">DUPLICATE EPICS</span>
                <strong className="text-amber-700 text-base">{stagedBatch.duplicate_records}</strong>
              </div>
            </div>

            {/* Error Log Breakdown */}
            {stagedBatch.error_log && stagedBatch.error_log.length > 0 && (
              <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-200 text-xs">
                <div className="font-bold text-rose-900 flex items-center gap-1.5 mb-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                  <span>Validation Error Diagnostic Log ({stagedBatch.error_log.length} records flagged for correction)</span>
                </div>
                <div className="space-y-1 text-slate-700">
                  {stagedBatch.error_log.map((err, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-[11px]">
                      <span className="px-1.5 py-0.5 bg-rose-200 text-rose-800 font-mono rounded font-bold">Row #{err.row}</span>
                      <span className="font-semibold text-slate-900">[{err.field}]</span>
                      <span className="text-rose-700">{err.error}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Historical Batches Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-blue-600" />
            <span>Ingestion Audit Log & Master Batches</span>
          </h3>
          <span className="text-xs text-slate-500 font-semibold">{batches.length} Ingestion Runs</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="py-3 px-4">Batch Number</th>
                <th className="py-3 px-4">File Name & Type</th>
                <th className="py-3 px-4">Records Breakdown</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{b.batch_number}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{b.file_name}</div>
                    <div className="text-[10px] text-blue-600 font-semibold">{b.data_type}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{b.valid_records} / {b.total_records} Valid</div>
                    <div className="text-[10px] text-slate-400">{b.invalid_records} flagged • {b.duplicate_records} duplicates</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-black ${
                      b.status === 'COMMITTED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {b.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                    {new Date(b.created_at || Date.now()).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {b.status === 'STAGED' && (
                      <button
                        onClick={() => handleCommitBatch(b.id)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-xs cursor-pointer"
                      >
                        Commit Now
                      </button>
                    )}
                    {b.status === 'COMMITTED' && (
                      <span className="text-emerald-700 font-bold flex items-center justify-end gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Authoritative
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ElectoralImportCenter;
