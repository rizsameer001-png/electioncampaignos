// src/components/telemetry/GroundVoiceMemoTelemetryModal.jsx
import React, { useState } from 'react';
import {
  Mic,
  Play,
  Pause,
  Sparkles,
  MapPin,
  Clock,
  CheckCircle2,
  X,
  Volume2,
  Tag,
  Flame,
  Search,
  MessageSquare,
  Radio,
  FileText
} from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';

export const GroundVoiceMemoTelemetryModal = ({
  isOpen,
  onClose
}) => {
  const { showSuccess } = useToast();
  const [playingId, setPlayingId] = useState(null);
  const [searchFilter, setSearchFilter] = useState('');

  const [voiceMemos, setVoiceMemos] = useState([
    {
      id: 'memo-1',
      volunteerName: 'Aarav Kumar',
      wardName: 'Dashaswamedh Ghat (W-14)',
      boothCode: 'BTH-101',
      duration: '0:42',
      recordedAt: '8 mins ago',
      sentiment: 'Positive',
      keywords: ['Power Subsidies', 'Ghat Lighting', 'Elderly Pilgrims'],
      transcript: 'Met with the neighborhood committee head at Dashaswamedh. They appreciate the ghat solar lighting upgrades and expressed unanimous support for our party platform on power tariff caps for handloom units.',
      actionItem: 'Dispatch 50 campaign brochures to Dashaswamedh Vyapar Mandal office.'
    },
    {
      id: 'memo-2',
      volunteerName: 'Priya Sharma',
      wardName: 'Assi Ghat & BHU North (W-05)',
      boothCode: 'BTH-103',
      duration: '0:58',
      recordedAt: '24 mins ago',
      sentiment: 'Neutral / Inquiring',
      keywords: ['Exam Reforms', 'Hostel Security', 'Internships'],
      transcript: 'Group of 12 first-time student voters near BHU gate inquired specifically about our policy on university job placement drives and central exam calendar transparency. They are undecided but receptive.',
      actionItem: 'Schedule campus townhall with youth wing representative.'
    },
    {
      id: 'memo-3',
      volunteerName: 'Amit Mishra',
      wardName: 'Cantt Station & Nadesar (W-10)',
      boothCode: 'BTH-105',
      duration: '0:35',
      recordedAt: '45 mins ago',
      sentiment: 'Critical Concern',
      keywords: ['Traffic Congestion', 'Vendor Licensing', 'Drainage'],
      transcript: 'Auto drivers union representative expressed frustration with station flyover bottleneck during morning rush hours. Promised that candidate will include flyover bypass in immediate 100-day masterplan.',
      actionItem: 'Escalate to candidate campaign manifesto coordinator.'
    }
  ]);

  if (!isOpen) return null;

  const togglePlay = (id) => {
    if (playingId === id) {
      setPlayingId(null);
    } else {
      setPlayingId(id);
      setTimeout(() => {
        setPlayingId(null);
      }, 3000);
    }
  };

  const filteredMemos = voiceMemos.filter(m =>
    m.volunteerName.toLowerCase().includes(searchFilter.toLowerCase()) ||
    m.wardName.toLowerCase().includes(searchFilter.toLowerCase()) ||
    m.transcript.toLowerCase().includes(searchFilter.toLowerCase()) ||
    m.keywords.some(k => k.toLowerCase().includes(searchFilter.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl text-indigo-300">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                Ground Voice Memos & Audio Telemetry Intelligence
                <span className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full">
                  AI Speech-to-Text & Grievance Extractor
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Live audio dispatches transcribed directly from volunteer field door-knocks with automated sentiment tagging.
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

        {/* Filter Bar */}
        <div className="bg-slate-100/80 px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search transcript, ward, topic..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <span className="text-slate-500 font-bold">
            {filteredMemos.length} Audio Dispatches Logged
          </span>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 space-y-4">
          <div className="space-y-4">
            {filteredMemos.map((memo) => {
              const isPlaying = playingId === memo.id;
              return (
                <div key={memo.id} className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => togglePlay(memo.id)}
                        className={`p-3 rounded-xl transition-all flex items-center justify-center cursor-pointer ${
                          isPlaying
                            ? 'bg-indigo-600 text-white shadow-md'
                            : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                        }`}
                        title={isPlaying ? 'Pause' : 'Play Ground Recording'}
                      >
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                      </button>

                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-black text-slate-900">{memo.volunteerName}</h4>
                          <span className="text-[10px] font-bold text-slate-500">({memo.duration})</span>
                          <span className={`text-[9px] font-black uppercase px-2 py-0.2 rounded-full ${
                            memo.sentiment === 'Positive'
                              ? 'bg-emerald-100 text-emerald-800'
                              : memo.sentiment === 'Critical Concern'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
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
                    </div>

                    <span className="text-[11px] text-slate-400 font-medium">
                      {memo.recordedAt}
                    </span>
                  </div>

                  {/* AI Speech Transcript */}
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 leading-relaxed font-normal">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-1 text-[11px]">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      <span>AI Verified Transcript:</span>
                    </div>
                    "{memo.transcript}"
                  </div>

                  {/* Action Item & Keyword Chips */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {memo.keywords.map((kw, i) => (
                        <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[10px] font-bold">
                          #{kw}
                        </span>
                      ))}
                    </div>

                    <div className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{memo.actionItem}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs">
          <span className="text-slate-500">Audio Telemetry Streaming Active</span>
          <button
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
