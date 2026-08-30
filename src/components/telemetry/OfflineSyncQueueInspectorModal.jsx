// src/components/telemetry/OfflineSyncQueueInspectorModal.jsx
import React, { useState } from 'react';
import {
  WifiOff,
  Wifi,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Database,
  ArrowDownCircle,
  Radio,
  Clock,
  Layers,
  Sparkles,
  ShieldCheck,
  Smartphone
} from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';

export const OfflineSyncQueueInspectorModal = ({
  isOpen,
  onClose
}) => {
  const { showSuccess, showError } = useToast();
  const [isSyncing, setIsSyncing] = useState(false);

  // Simulated offline queue buffer
  const [queuedPackets, setQueuedPackets] = useState([
    {
      id: 'pkt-101',
      volunteerName: 'Aarav Kumar',
      boothCode: 'BTH-101',
      locality: 'Dashaswamedh Narrow Lane #4',
      recordsCount: 14,
      signalStatus: 'Zero Coverage (Ghat Alley)',
      queuedAt: '18 mins ago',
      conflictStatus: 'Clean'
    },
    {
      id: 'pkt-102',
      volunteerName: 'Priya Sharma',
      boothCode: 'BTH-104',
      locality: 'Madanpura Handloom Quarters',
      recordsCount: 22,
      signalStatus: 'Weak 2G (Mesh Relayed)',
      queuedAt: '7 mins ago',
      conflictStatus: '1 Duplicate Resolved'
    },
    {
      id: 'pkt-103',
      volunteerName: 'Rohan Das',
      boothCode: 'BTH-107',
      locality: 'Kashi Vishwanath Underground Bazar',
      recordsCount: 9,
      signalStatus: 'Offline Cache (IndexedDB)',
      queuedAt: '2 mins ago',
      conflictStatus: 'Clean'
    }
  ]);

  if (!isOpen) return null;

  const totalQueuedRecords = queuedPackets.reduce((acc, p) => acc + p.recordsCount, 0);

  const handleForceFlushQueue = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      setQueuedPackets([]);
      showSuccess(`Successfully synchronized ${totalQueuedRecords} offline constituent records to central database.`);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-400/30 rounded-xl text-amber-300">
              <WifiOff className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                Field Offline Sync Queue & Mesh Buffer Monitor
                <span className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full">
                  Zero-Connectivity Resilient
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Guarantees zero data loss in narrow alleys and low-signal booths with client-side IndexedDB queue & opportunistic sync.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sync Status Banner */}
        <div className="bg-slate-100/80 px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-3">
            <span className="flex items-center gap-1.5 font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
              <Database className="w-3.5 h-3.5" />
              {totalQueuedRecords} Pending Interactions
            </span>
            <span className="text-slate-500 font-medium">
              {queuedPackets.length} Local Packet Buffers Active
            </span>
          </div>

          <button
            onClick={handleForceFlushQueue}
            disabled={isSyncing || queuedPackets.length === 0}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isSyncing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ArrowDownCircle className="w-3.5 h-3.5" />}
            <span>Flush & Reconcile Live DB</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 space-y-4">
          {queuedPackets.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">All Field Packets Synchronized</h3>
              <p className="text-xs text-slate-500">Every ground interaction has been committed to the central electoral database.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {queuedPackets.map(pkt => (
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
                      <p className="text-xs text-slate-500 mt-0.5">{pkt.locality}</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                        <Clock className="w-3 h-3" />
                        <span>Buffered {pkt.queuedAt}</span>
                        <span>•</span>
                        <span className="text-amber-700 font-bold">{pkt.signalStatus}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-400 block">RECORDS BUFFERED</span>
                      <strong className="text-sm font-black text-slate-900">{pkt.recordsCount} Doors</strong>
                    </div>
                    <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-bold text-[10px] rounded-lg border border-emerald-100">
                      {pkt.conflictStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs">
          <span className="text-slate-500">IndexedDB Local Buffer Protocol v3.2</span>
          <button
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
