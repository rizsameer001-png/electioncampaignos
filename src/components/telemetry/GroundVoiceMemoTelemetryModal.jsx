// src/components/telemetry/GroundVoiceMemoTelemetryModal.jsx
import React, { useState } from 'react';
import {
  Mic,
  MapPin,
  X,
  Search,
  MessageSquare,
  ExternalLink
} from 'lucide-react';

export const GroundVoiceMemoTelemetryModal = ({
  isOpen,
  onClose,
  voiceMemos = []
}) => {
  const [searchFilter, setSearchFilter] = useState('');

  if (!isOpen) return null;

  const filteredMemos = voiceMemos.filter(m =>
    (m.volunteerName || '').toLowerCase().includes(searchFilter.toLowerCase()) ||
    (m.wardName || '').toLowerCase().includes(searchFilter.toLowerCase()) ||
    (m.transcript || '').toLowerCase().includes(searchFilter.toLowerCase()) ||
    (m.keywords || []).some(k => String(k).toLowerCase().includes(searchFilter.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-5 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl text-indigo-300">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                Field Voice Memos & Ground Canvass Notes
              </h2>
              <p className="text-xs text-slate-300">
                Verified audio evidence and qualitative doorstep notes captured in PostgreSQL for your authorized scope.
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
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search note, ward, topic..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <span className="text-slate-500 font-bold">
            {filteredMemos.length} Field Notes / Audio Records
          </span>
        </div>

        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 space-y-4">
          {filteredMemos.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 space-y-2">
              <Mic className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">No Field Voice Memos or Qualitative Notes Found</h3>
              <p className="text-xs text-slate-500">
                When field volunteers log canvass notes or upload audio evidence in this scope, they will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMemos.map((memo) => (
                <div key={memo.id} className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-black text-slate-900">{memo.volunteerName}</h4>
                        <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-100">
                          {memo.sentiment}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{memo.wardName}</span>
                        <span>•</span>
                        <span className="font-mono text-indigo-600 font-bold">{memo.boothCode}</span>
                      </p>
                    </div>

                    <span className="text-[11px] text-slate-400 font-medium">
                      {memo.recordedAt}
                    </span>
                  </div>

                  {memo.transcript && (
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 leading-relaxed">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-1 text-[11px]">
                        <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Field Note / Transcript:</span>
                      </div>
                      "{memo.transcript}"
                    </div>
                  )}

                  {memo.evidenceUrl && (
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <audio controls className="h-8 flex-1" src={memo.evidenceUrl} preload="none" />
                      <a
                        href={memo.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 shrink-0"
                      >
                        <span>Open Media</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}

                  {Array.isArray(memo.keywords) && memo.keywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {memo.keywords.map((kw, i) => (
                        <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[10px] font-bold">
                          #{kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs">
          <span className="text-slate-500">PostgreSQL Verified Canvass Evidence Feed</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl transition-all cursor-pointer"
          >
            Close Voice Intel
          </button>
        </div>
      </div>
    </div>
  );
};

export default GroundVoiceMemoTelemetryModal;
