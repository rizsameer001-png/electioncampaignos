import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Bot,
  MessageSquare,
  PhoneCall,
  Share2,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  Users,
  Search,
  RefreshCw,
  Sliders,
  ChevronRight,
  TrendingUp,
  Tag,
  ThumbsUp,
  ThumbsDown,
  MinusCircle,
  FileText,
  Volume2,
  Mic,
  Copy,
  ExternalLink,
  ShieldCheck,
  Zap,
  HelpCircle
} from 'lucide-react';
import { analyzeVoterSentimentApi, batchAnalyzeVotersApi } from '../../services/api';
import {
  fetchVotersPaginated,
  saveVoterInteraction,
  fetchCanvassHistory,
  saveCanvassLogToDb,
  SAMPLE_INTERACTION_PRESETS,
  KEY_INTERESTS_LIST,
  STATUS_TAG_OPTIONS
} from '../../services/voterService';

export default function AiVoterSentimentAnalyzer({
  selectedVoter = null,
  onVoterUpdated = null,
  onNavigateToVoter = null,
  candidateName = '',
  constituency = ''
}) {
  const [activeTab, setActiveTab] = useState('single'); // 'single' | 'batch' | 'history'
  const [votersList, setVotersList] = useState(selectedVoter ? [selectedVoter] : []);
  const [liveCanvassLogs, setLiveCanvassLogs] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Load real canvass history & voter list from PostgreSQL
  const loadLiveCanvassHistory = async () => {
    setLoadingHistory(true);
    try {
      const [logs, paginated] = await Promise.all([
        fetchCanvassHistory().catch(() => []),
        fetchVotersPaginated({ limit: 50, constituency: constituency !== 'All' ? constituency : '' }).catch(() => null)
      ]);
      if (Array.isArray(logs)) {
        setLiveCanvassLogs(logs);
      }
      if (paginated?.voters && Array.isArray(paginated.voters)) {
        setVotersList(paginated.voters);
        if (!selectedVoter && paginated.voters.length > 0) {
          setSelectedVoterId(paginated.voters[0].id);
        }
      }
    } catch (e) {
      console.warn('Canvass history fetch notice:', e);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadLiveCanvassHistory();
  }, [constituency]);

  // Single Analyzer State
  const [selectedVoterId, setSelectedVoterId] = useState(selectedVoter?.id || '');
  const [channel, setChannel] = useState('Phone Call Transcript');
  const [interactionText, setInteractionText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [appliedSuccess, setAppliedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Audio Recording Simulation State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  // Batch Analyzer State
  const [batchRawInput, setBatchRawInput] = useState('');
  const [batchAnalyzing, setBatchAnalyzing] = useState(false);
  const [batchResults, setBatchResults] = useState(null);

  // History Filter
  const [historySearch, setHistorySearch] = useState('');
  const [historySentimentFilter, setHistorySentimentFilter] = useState('All');
  const [historyChannelFilter, setHistoryChannelFilter] = useState('All');

  // Currently selected voter object
  const activeVoterObj = useMemo(() => {
    return votersList.find(v => v.id === selectedVoterId) || votersList[0] || null;
  }, [votersList, selectedVoterId]);

  // Aggregate all interaction logs across all voters + live PostgreSQL canvass logs
  const allInteractionLogs = useMemo(() => {
    const logs = [];

    // 1. Live PostgreSQL logs
    liveCanvassLogs.forEach(cl => {
      logs.push({
        id: cl.id,
        voterId: cl.voterId || cl.epicNumber,
        voterName: cl.voterName || 'Voter',
        voterWard: cl.voterWard || 'Ward #12',
        voterBooth: cl.voterBooth || 'Booth #1',
        voterStatusTag: cl.supportLikelihood || 'Undecided',
        date: cl.timestamp || new Date().toISOString(),
        channel: cl.contactChannel || 'Door-to-door Canvass',
        sentiment: cl.sentiment || 'Neutral',
        confidenceScore: 0.92,
        keyInterests: Array.isArray(cl.issuesDiscussed) ? cl.issuesDiscussed : [cl.issuesDiscussed || 'Civic Services'],
        emotionalTone: cl.sentiment === 'Positive' ? 'Supportive' : (cl.sentiment === 'Negative' ? 'Concerned' : 'Neutral'),
        suggestedNextAction: 'Follow up before election day',
        raw_text: cl.notes || 'Canvass feedback logged to cloud database'
      });
    });

    // 2. Local voter interaction history
    votersList.forEach(v => {
      if (Array.isArray(v.interaction_history)) {
        v.interaction_history.forEach(intLog => {
          logs.push({
            ...intLog,
            voterId: v.id,
            voterName: v.name,
            voterWard: v.ward,
            voterBooth: v.booth_id,
            voterStatusTag: v.status_tag
          });
        });
      }
    });
    return logs.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  }, [votersList, liveCanvassLogs]);

  // Filtered logs
  const filteredLogs = useMemo(() => {
    return allInteractionLogs.filter(log => {
      if (historySentimentFilter !== 'All' && log.sentiment !== historySentimentFilter) return false;
      if (historyChannelFilter !== 'All' && log.channel !== historyChannelFilter) return false;
      if (historySearch.trim()) {
        const q = historySearch.toLowerCase().trim();
        const voterMatch = (log.voterName || '').toLowerCase().includes(q);
        const textMatch = (log.raw_text || '').toLowerCase().includes(q);
        const toneMatch = (log.emotionalTone || '').toLowerCase().includes(q);
        return voterMatch || textMatch || toneMatch;
      }
      return true;
    });
  }, [allInteractionLogs, historySentimentFilter, historyChannelFilter, historySearch]);

  // Telemetry statistics
  const sentimentStats = useMemo(() => {
    const total = allInteractionLogs.length;
    const supportive = allInteractionLogs.filter(l => l.sentiment === 'Supportive').length;
    const neutral = allInteractionLogs.filter(l => l.sentiment === 'Neutral').length;
    const opposed = allInteractionLogs.filter(l => l.sentiment === 'Opposed').length;

    return {
      total,
      supportive,
      supportivePct: total > 0 ? Math.round((supportive / total) * 100) : 0,
      neutral,
      neutralPct: total > 0 ? Math.round((neutral / total) * 100) : 0,
      opposed,
      opposedPct: total > 0 ? Math.round((opposed / total) * 100) : 0,
      avgConfidence: 89
    };
  }, [allInteractionLogs]);

  // Load Preset
  const handleLoadPreset = (preset) => {
    setInteractionText(preset.text);
    setChannel(preset.channel);
    setAnalysisResult(null);
    setAppliedSuccess(false);
    setErrorMessage('');

    // Try to match voter by preset name if exists
    const match = votersList.find(v => v.name.toLowerCase().includes(preset.voterName.toLowerCase()));
    if (match) {
      setSelectedVoterId(match.id);
    }
  };

  // Run AI Sentiment Analysis
  const handleRunAnalysis = async () => {
    if (!interactionText.trim()) {
      setErrorMessage('Please enter or select interaction text / call transcript to analyze.');
      return;
    }

    setAnalyzing(true);
    setErrorMessage('');
    setAnalysisResult(null);
    setAppliedSuccess(false);

    try {
      const payload = {
        interactionText,
        voterName: activeVoterObj ? activeVoterObj.name : 'Constituent',
        channel,
        candidateName,
        constituency,
        existingStatus: activeVoterObj ? activeVoterObj.status_tag : 'Unknown',
        contextNotes: activeVoterObj ? `Constituent of ${activeVoterObj.ward || constituency}, prior concerns: ${activeVoterObj.key_demands || 'None'}` : ''
      };

      const res = await analyzeVoterSentimentApi(payload);
      if (res.success && res.analysis) {
        setAnalysisResult(res.analysis);
      } else {
        throw new Error(res.error || 'Unable to complete sentiment analysis');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Error executing AI sentiment analysis');
    } finally {
      setAnalyzing(false);
    }
  };

  // Apply Tag to Voter Record (Syncs to local state + PostgreSQL Cloud Database)
  const handleApplyToVoter = async () => {
    if (!analysisResult || !activeVoterObj) return;

    // 1. Update local reactive state
    const res = saveVoterInteraction(activeVoterObj.id, {
      ...analysisResult,
      channel,
      rawText: interactionText
    });

    // 2. Persist real canvass log to PostgreSQL cloud database
    try {
      await saveCanvassLogToDb({
        voterId: activeVoterObj.id,
        canvasserName: candidateName ? `${candidateName}'s Field Officer` : 'Field Canvasser',
        contactChannel: channel,
        sentiment: analysisResult.detectedSentiment || 'Neutral',
        supportLikelihood: analysisResult.recommendedStatus || 'Undecided',
        issuesDiscussed: analysisResult.primaryIssues || [],
        notes: interactionText || 'Analyzed interaction'
      });
      // Refresh live history list
      loadLiveCanvassHistory();
    } catch (dbErr) {
      console.warn('Live PostgreSQL canvass sync notice:', dbErr);
    }

    if (res.success) {
      setVotersList(res.allVoters);
      setAppliedSuccess(true);
      if (onVoterUpdated) {
        onVoterUpdated(res.record);
      }
      setTimeout(() => setAppliedSuccess(false), 4000);
    }
  };

  // Start / Stop Microphone Simulation
  const handleToggleRecord = () => {
    if (!isRecording) {
      setIsRecording(true);
      setRecordingSeconds(0);
      const timer = setInterval(() => {
        setRecordingSeconds(prev => {
          if (prev >= 6) {
            clearInterval(timer);
            setIsRecording(false);
            setInteractionText(
              "Volunteer: Hello, calling from Rajesh Kumar Sharma's election team. How do you evaluate the candidate's work on ward cleanliness and roads?\nVoter: Honestly, I have seen garbage collection improve, but road potholes in lane 4 are still terrible. If you fix the drainage before monsoon, I will happily vote for you. Right now I am on the fence."
            );
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      setIsRecording(false);
    }
  };

  // Run Batch Analysis
  const handleRunBatch = async () => {
    let itemsToProcess = [];
    if (batchRawInput.trim()) {
      // Split by double newline or json
      try {
        if (batchRawInput.trim().startsWith('[')) {
          itemsToProcess = JSON.parse(batchRawInput);
        } else {
          const lines = batchRawInput.split(/\n\s*\n/);
          itemsToProcess = lines.filter(l => l.trim()).map((t, idx) => ({
            id: `RAW-${idx + 1}`,
            text: t.trim(),
            channel: 'Social Media Feed'
          }));
        }
      } catch (e) {
        const lines = batchRawInput.split('\n').filter(l => l.trim().length > 10);
        itemsToProcess = lines.map((t, idx) => ({
          id: `LINE-${idx + 1}`,
          text: t.trim(),
          channel: 'Public Comment'
        }));
      }
    } else {
      // Use standard sample batch
      itemsToProcess = SAMPLE_INTERACTION_PRESETS.map(p => ({
        id: p.id,
        voterName: p.voterName,
        text: p.text,
        channel: p.channel
      }));
    }

    setBatchAnalyzing(true);
    try {
      const res = await batchAnalyzeVotersApi(itemsToProcess, candidateName, constituency);
      if (res.success) {
        setBatchResults(res);
      }
    } catch (e) {
      setErrorMessage(e.message || 'Batch analysis failed');
    } finally {
      setBatchAnalyzing(false);
    }
  };

  // Helper for Sentiment Pill Styling
  const getSentimentBadge = (sentiment) => {
    if (sentiment === 'Supportive') {
      return (
        <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-full text-xs font-black uppercase tracking-wider shadow-2xs">
          <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" />
          <span>Supportive</span>
        </span>
      );
    }
    if (sentiment === 'Opposed') {
      return (
        <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-rose-100 text-rose-800 border border-rose-300 rounded-full text-xs font-black uppercase tracking-wider shadow-2xs">
          <ThumbsDown className="w-3.5 h-3.5 text-rose-600" />
          <span>Opposed</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-xs font-black uppercase tracking-wider shadow-2xs">
        <MinusCircle className="w-3.5 h-3.5 text-amber-600" />
        <span>Neutral / Undecided</span>
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toast Notification */}
      {appliedSuccess && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-700 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center space-x-3 text-sm font-semibold border border-emerald-500 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
          <span>Voter status tag & interaction audit log successfully updated!</span>
        </div>
      )}

      {errorMessage && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage('')} className="text-rose-600 hover:text-rose-800 text-xs font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* Top Banner & Control Deck */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl border border-indigo-900/50 shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-0 right-1/4 w-40 h-40 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-full text-xs font-bold uppercase tracking-wider border border-indigo-500/30">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
              <span>Gemini 3.7 Flash • AI Voter Sentiment Classifier</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-black text-white tracking-tight">
              Constituent Sentiment & Interaction Intelligence
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              Analyze public social media comments, canvassing call transcripts, and doorstep interaction logs with the Gemini API. Automatically classifies voters into <strong className="text-emerald-400">Supportive</strong>, <strong className="text-amber-300">Neutral</strong>, or <strong className="text-rose-400">Opposed</strong> status tags with actionable campaign follow-up talking points.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex flex-wrap items-center bg-slate-800/80 p-1.5 rounded-xl border border-slate-700/80 shrink-0">
            <button
              onClick={() => setActiveTab('single')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                activeTab === 'single'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Single Transcript Deep-Scan</span>
            </button>

            <button
              onClick={() => setActiveTab('batch')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                activeTab === 'batch'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Batch Social & Call Feed</span>
            </button>

            <button
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                activeTab === 'history'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Audit Log ({allInteractionLogs.length})</span>
            </button>
          </div>
        </div>

        {/* Real-time Telemetry Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-800/80">
          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Logged Interactions</span>
            <p className="text-xl font-black text-white font-mono mt-0.5">{sentimentStats.total}</p>
            <span className="text-[10px] text-slate-400">Across voter database</span>
          </div>

          <div className="bg-slate-800/60 p-3 rounded-xl border border-emerald-500/30">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">Supportive Base</span>
              <span className="text-xs font-mono font-bold text-emerald-400">{sentimentStats.supportivePct}%</span>
            </div>
            <p className="text-xl font-black text-emerald-400 font-mono mt-0.5">{sentimentStats.supportive}</p>
            <span className="text-[10px] text-emerald-300/80">Favorable interactions</span>
          </div>

          <div className="bg-slate-800/60 p-3 rounded-xl border border-amber-500/30">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">Neutral / Swing</span>
              <span className="text-xs font-mono font-bold text-amber-400">{sentimentStats.neutralPct}%</span>
            </div>
            <p className="text-xl font-black text-amber-400 font-mono mt-0.5">{sentimentStats.neutral}</p>
            <span className="text-[10px] text-amber-300/80">Key conversion targets</span>
          </div>

          <div className="bg-slate-800/60 p-3 rounded-xl border border-rose-500/30">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-rose-300 uppercase tracking-wider">Opposed / Critical</span>
              <span className="text-xs font-mono font-bold text-rose-400">{sentimentStats.opposedPct}%</span>
            </div>
            <p className="text-xl font-black text-rose-400 font-mono mt-0.5">{sentimentStats.opposed}</p>
            <span className="text-[10px] text-rose-300/80">Opposition leanings</span>
          </div>
        </div>
      </div>

      {/* TAB 1: SINGLE INTERACTION DEEP ANALYZER */}
      {activeTab === 'single' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Input Form & Presets (7 Cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Presets Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  <span>1-Click Real-World Political Presets:</span>
                </span>
                <span className="text-[10px] text-slate-500 font-semibold">Click to preload</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SAMPLE_INTERACTION_PRESETS.map(preset => (
                  <button
                    key={preset.id}
                    onClick={() => handleLoadPreset(preset)}
                    className="p-2.5 bg-slate-50 hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-300 rounded-xl text-left transition-all cursor-pointer group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-900 group-hover:text-indigo-700 truncate">
                          {preset.title}
                        </span>
                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-black uppercase tracking-wider ${
                          preset.expectedSentiment === 'Supportive' ? 'bg-emerald-100 text-emerald-800' :
                          preset.expectedSentiment === 'Opposed' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {preset.expectedSentiment}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-600 line-clamp-2 mt-1 italic">
                        "{preset.text}"
                      </p>
                    </div>
                    <span className="text-[9px] text-slate-600 font-semibold mt-1 block">
                      Source: {preset.channel} • Voter: {preset.voterName}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Interaction Input Form */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Voter Link Selector */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 flex items-center space-x-1">
                    <User className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Link to Constituent Database:</span>
                  </label>
                  <select
                    value={selectedVoterId}
                    onChange={e => {
                      setSelectedVoterId(e.target.value);
                      setAnalysisResult(null);
                      setAppliedSuccess(false);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                  >
                    {votersList.map((v, idx) => (
                      <option key={`${v.id || 'vtr'}-${v.epic_No || idx}`} value={v.id}>
                        {v.name} ({v.ward || 'Ward'} • {v.status_tag || 'Undecided'}) - {v.phone || v.epic_No}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Interaction Source Channel */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 flex items-center space-x-1">
                    <Share2 className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Interaction Source Channel:</span>
                  </label>
                  <select
                    value={channel}
                    onChange={e => setChannel(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                  >
                    <option value="Phone Call Transcript">📞 Phone Call Transcript (Canvasser / Volunteer)</option>
                    <option value="Social Media (Twitter/X)">🐦 Social Media (Twitter / X Public Post & Reply)</option>
                    <option value="Social Media (Facebook)">📘 Social Media (Facebook Community / Live Comments)</option>
                    <option value="Social Media (Instagram/YouTube)">📸 Social Media (Instagram / YouTube Feedback)</option>
                    <option value="Doorstep Canvass Notes">🚪 Doorstep Canvassing & Survey Notes</option>
                    <option value="WhatsApp Voice Note">💬 WhatsApp Voice Note Transcript</option>
                    <option value="Townhall Question">🏛️ Townhall / Corner Meeting Question</option>
                  </select>
                </div>
              </div>

              {/* Active Voter Quick Bar */}
              {activeVoterObj && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="font-black text-slate-900">{activeVoterObj.name}</span>
                      <span className="text-[11px] text-slate-500 font-mono">({activeVoterObj.gender}, {activeVoterObj.age}y)</span>
                      <span className="text-[10px] font-mono bg-slate-200 px-1.5 py-0.2 rounded font-bold">
                        {activeVoterObj.epic_No || activeVoterObj.id}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      📍 {activeVoterObj.ward || 'Ward'} • {activeVoterObj.booth_id || 'Booth'}
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-[11px] text-slate-500 font-semibold">Current Tag:</span>
                    <span className={`px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider ${
                      activeVoterObj.status_tag === 'Supporter' ? 'bg-emerald-100 text-emerald-800' :
                      activeVoterObj.status_tag === 'Opposition' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {activeVoterObj.status_tag || 'Undecided'}
                    </span>
                  </div>
                </div>
              )}

              {/* Textarea for Transcript */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
                    <FileText className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Raw Comment / Call Audio Transcript:</span>
                  </label>

                  {/* Dictation Simulation Button */}
                  <button
                    type="button"
                    onClick={handleToggleRecord}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center space-x-1 cursor-pointer ${
                      isRecording
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <Mic className="w-3 h-3 text-rose-500" />
                    <span>{isRecording ? `Listening (${recordingSeconds}s)...` : 'Simulate Voice Dictation'}</span>
                  </button>
                </div>

                <textarea
                  rows={6}
                  value={interactionText}
                  onChange={e => setInteractionText(e.target.value)}
                  placeholder="Paste or type social media comments, telephone dialogue transcript, WhatsApp feedback, or canvassing notes here..."
                  className="w-full p-3.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden leading-relaxed shadow-inner"
                />
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setInteractionText('');
                    setAnalysisResult(null);
                  }}
                  className="px-3.5 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                >
                  Clear Form
                </button>

                <button
                  type="button"
                  disabled={analyzing || !interactionText.trim()}
                  onClick={handleRunAnalysis}
                  className={`px-6 py-2.5 rounded-xl text-xs font-black text-white shadow-lg transition-all flex items-center space-x-2 cursor-pointer ${
                    analyzing || !interactionText.trim()
                      ? 'bg-slate-400 cursor-not-allowed opacity-60'
                      : 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 hover:shadow-indigo-500/25'
                  }`}
                >
                  {analyzing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-white" />
                      <span>Classifying with Gemini 3.7 Flash...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>Analyze Sentiment & Classify Voter</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: AI Analysis Result Inspector (5 Cols) */}
          <div className="lg:col-span-5 space-y-5">
            {analysisResult ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden space-y-0 animate-scale-up">
                {/* Result Card Header */}
                <div className={`p-5 text-white ${
                  analysisResult.sentiment === 'Supportive' ? 'bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800' :
                  analysisResult.sentiment === 'Opposed' ? 'bg-gradient-to-r from-rose-800 via-rose-700 to-red-800' :
                  'bg-gradient-to-r from-amber-700 via-amber-600 to-orange-700'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                      Gemini Classification Output
                    </span>
                    <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-mono font-bold">
                      Confidence: {analysisResult.confidenceScore}%
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-black tracking-tight">
                        {analysisResult.sentiment}
                      </h3>
                      <p className="text-xs text-white/90 font-medium">
                        Likelihood: <strong>{analysisResult.granularLikelihood}</strong>
                      </p>
                    </div>

                    <div className="p-3 bg-white/15 rounded-2xl backdrop-blur-xs text-center min-w-[70px]">
                      <span className="text-[10px] font-bold uppercase block opacity-80">Polarity</span>
                      <span className="text-lg font-black font-mono">
                        {Number(analysisResult.sentimentScore || 0) > 0 ? `+${(Number(analysisResult.sentimentScore) || 0).toFixed(2)}` : (Number(analysisResult.sentimentScore) || 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Details Section */}
                <div className="p-5 space-y-4">
                  {/* Emotional Tone & Urgency */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Emotional Tone</span>
                      <p className="text-xs font-bold text-slate-900 mt-0.5">{analysisResult.emotionalTone}</p>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Urgency Level</span>
                      <p className={`text-xs font-bold mt-0.5 ${
                        analysisResult.urgencyLevel === 'High' || analysisResult.urgencyLevel === 'Critical' ? 'text-rose-600' : 'text-slate-900'
                      }`}>
                        {analysisResult.urgencyLevel || 'Medium'}
                      </p>
                    </div>
                  </div>

                  {/* AI Rationale Summary */}
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-800">AI Linguistic Rationale:</span>
                    <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed italic">
                      "{analysisResult.rationaleSummary}"
                    </p>
                  </div>

                  {/* Detected Key Concerns */}
                  {Array.isArray(analysisResult.keyConcerns) && analysisResult.keyConcerns.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-slate-800">Detected Policy Issues & Interests:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {analysisResult.keyConcerns.map((issue, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-lg text-xs font-bold"
                          >
                            {issue}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Specific Voter Demands */}
                  {analysisResult.voterDemands && (
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-slate-800">Extracted Voter Grievance / Demand:</span>
                      <p className="text-xs text-slate-700 bg-amber-50/70 p-2.5 rounded-xl border border-amber-200 font-semibold">
                        💡 {analysisResult.voterDemands}
                      </p>
                    </div>
                  )}

                  {/* Actionable Talking Points for Volunteers */}
                  {Array.isArray(analysisResult.suggestedTalkingPoints) && analysisResult.suggestedTalkingPoints.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-slate-800 flex items-center space-x-1">
                        <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Recommended Canvasser Follow-up Points:</span>
                      </span>
                      <ul className="space-y-1 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                        {analysisResult.suggestedTalkingPoints.map((point, idx) => (
                          <li key={idx} className="flex items-start space-x-2">
                            <span className="text-indigo-600 font-bold">•</span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Recommended Ground Action */}
                  {analysisResult.recommendedAction && (
                    <div className="p-3 bg-blue-50/80 rounded-xl border border-blue-200 text-xs text-blue-900 space-y-0.5">
                      <span className="font-bold block uppercase tracking-wider text-[10px] text-blue-700">
                        Next Recommended Campaign Action
                      </span>
                      <p className="font-medium">{analysisResult.recommendedAction}</p>
                    </div>
                  )}

                  {/* 1-Click Action to Update Voter Status Tag */}
                  <div className="pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={handleApplyToVoter}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl shadow-md flex items-center justify-center space-x-2 transition-all cursor-pointer hover:shadow-emerald-500/25"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        Apply Tag "{analysisResult.sentiment === 'Supportive' ? 'Supporter' : analysisResult.sentiment === 'Opposed' ? 'Opposition' : 'Undecided'}" to {activeVoterObj ? activeVoterObj.name : 'Voter'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xs text-center space-y-3 h-full flex flex-col items-center justify-center min-h-[420px]">
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Bot className="w-8 h-8" />
                </div>
                <div className="space-y-1 max-w-sm">
                  <h3 className="text-sm font-black text-slate-800">Awaiting Interaction Input</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Select a preset or paste a social media comment or canvassing call transcript on the left to view deep Gemini sentiment classification and volunteer talking points.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: BATCH STREAM & SOCIAL SCRAPER SIMULATOR */}
      {activeTab === 'batch' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center space-x-2">
                  <Zap className="w-4 h-4 text-indigo-600" />
                  <span>Batch Sentiment Feed & Social Scraper Simulator</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Process up to 50 social media comments or call transcripts in a single high-throughput batch.
                </p>
              </div>

              <button
                onClick={handleRunBatch}
                disabled={batchAnalyzing}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl shadow-md flex items-center space-x-2 transition-all cursor-pointer disabled:opacity-60"
              >
                {batchAnalyzing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing Batch...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Run Batch Sentiment Analysis</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700">
                Paste Multiple Comments / Call Transcripts (Separated by blank lines, or leave blank to test default campaign dataset):
              </label>
              <textarea
                rows={5}
                value={batchRawInput}
                onChange={e => setBatchRawInput(e.target.value)}
                placeholder="Comment 1: Great speech at Dashaswamedh! Support 100%&#10;&#10;Comment 2: Water pressure is still very low in ward 14, nothing has been done...&#10;&#10;Comment 3: What is the plan for youth coaching centers?"
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-hidden"
              />
            </div>
          </div>

          {/* Batch Results Output */}
          {batchResults && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-sm font-black text-slate-900">
                  Batch Output ({batchResults.count} Interactions Classified)
                </h3>
                <div className="flex items-center space-x-2 text-xs font-bold">
                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    Supportive: {batchResults.summary.supportiveCount}
                  </span>
                  <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                    Neutral: {batchResults.summary.neutralCount}
                  </span>
                  <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
                    Opposed: {batchResults.summary.opposedCount}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {batchResults.results.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border transition-all text-xs space-y-2 ${
                      item.sentiment === 'Supportive' ? 'bg-emerald-50/40 border-emerald-200' :
                      item.sentiment === 'Opposed' ? 'bg-rose-50/40 border-rose-200' : 'bg-amber-50/40 border-amber-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 truncate max-w-[140px]">
                        {item.voterName || `Item #${idx + 1}`}
                      </span>
                      {getSentimentBadge(item.sentiment)}
                    </div>

                    <p className="text-slate-700 italic line-clamp-3 bg-white/70 p-2 rounded-lg border border-slate-200/60">
                      "{item.rawText}"
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold pt-1">
                      <span>Tone: {item.emotionalTone}</span>
                      <span className="font-mono">Score: {Number(item.sentimentScore || 0) > 0 ? `+${(Number(item.sentimentScore) || 0).toFixed(2)}` : (Number(item.sentimentScore) || 0).toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AUDIT LOGS & HISTORICAL TRAJECTORY */}
      {activeTab === 'history' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                <span>Interaction & Sentiment Audit History</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Full chronological ledger of all voter calls, social media mentions, and doorstep canvassing logs.
              </p>
            </div>

            {/* Filter Controls */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search voter or transcript..."
                  value={historySearch}
                  onChange={e => setHistorySearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:bg-white focus:outline-hidden"
                />
              </div>

              <select
                value={historySentimentFilter}
                onChange={e => setHistorySentimentFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
              >
                <option value="All">All Sentiments</option>
                <option value="Supportive">Supportive Only</option>
                <option value="Neutral">Neutral / Undecided Only</option>
                <option value="Opposed">Opposed Only</option>
              </select>

              <select
                value={historyChannelFilter}
                onChange={e => setHistoryChannelFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
              >
                <option value="All">All Channels</option>
                <option value="Phone Call Transcript">Phone Calls</option>
                <option value="Social Media (Twitter/X)">Twitter / X</option>
                <option value="Social Media (Facebook)">Facebook</option>
                <option value="Doorstep Canvass Notes">Doorstep Canvass</option>
                <option value="WhatsApp Voice Note">WhatsApp</option>
              </select>
            </div>
          </div>

          {/* Interaction Logs Table */}
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs font-medium">
              No matching interaction records found.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredLogs.map((log, idx) => (
                <div key={`${log.id || 'log'}-${idx}`} className="py-4 hover:bg-slate-50/80 transition-colors rounded-xl p-3 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-black text-slate-900 text-xs">{log.voterName}</span>
                      <span className="text-[10px] text-slate-500 font-mono">({log.voterWard || 'Ward'})</span>
                      <span className="text-[10px] px-2 py-0.5 bg-slate-100 rounded-full font-semibold text-slate-600">
                        {log.channel}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] text-slate-400 font-mono">{log.date}</span>
                      {getSentimentBadge(log.sentiment)}
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 italic bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    "{log.raw_text}"
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-slate-500 font-semibold">Tone: <strong>{log.emotionalTone}</strong></span>
                      {log.confidenceScore && (
                        <span className="text-slate-400 font-mono">Confidence: {log.confidenceScore}%</span>
                      )}
                    </div>

                    {log.demands && (
                      <span className="text-indigo-700 font-semibold">
                        Grievance: {log.demands}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
