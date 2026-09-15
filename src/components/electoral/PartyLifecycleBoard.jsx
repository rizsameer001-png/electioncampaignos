import React, { useState, useEffect } from 'react';
import {
  Users,
  Flag,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  AlertCircle,
  Plus,
  Search,
  Filter,
  ExternalLink,
  ChevronRight,
  Shield,
  Building,
  Vote,
  Sparkles,
  ArrowRight,
  Check,
  XCircle,
  HelpCircle,
  RefreshCw
} from 'lucide-react';
import electoralHubService from '../../services/electoralHubService';

const LIFECYCLE_STAGES = [
  { id: 'ASPIRANT_ENROLLED', label: '1. Aspirant Enrolled', color: 'bg-slate-100 text-slate-700 border-slate-300' },
  { id: 'PARTY_SCREENING', label: '2. Party Screening', color: 'bg-amber-50 text-amber-800 border-amber-300' },
  { id: 'NOMINATION_FILED', label: '3. Nomination Filed', color: 'bg-blue-50 text-blue-800 border-blue-300' },
  { id: 'ECI_SCRUTINIZED', label: '4. ECI Scrutinized', color: 'bg-indigo-50 text-indigo-800 border-indigo-300' },
  { id: 'SYMBOL_ALLOCATED', label: '5. Symbol Allocated', color: 'bg-purple-50 text-purple-800 border-purple-300' },
  { id: 'ACTIVE_CAMPAIGN', label: '6. Active Campaign', color: 'bg-emerald-50 text-emerald-800 border-emerald-300' },
  { id: 'POLLING_DAY', label: '7. Polling Day', color: 'bg-orange-50 text-orange-800 border-orange-300' },
  { id: 'RESULT_DECLARED', label: '8. Result Declared', color: 'bg-rose-50 text-rose-800 border-rose-300' }
];

export const PartyLifecycleBoard = ({ onNavigateToModule }) => {
  const [activeTab, setActiveTab] = useState('nominations'); // 'nominations' | 'parties' | 'enroll'
  const [loading, setLoading] = useState(true);
  const [parties, setParties] = useState([]);
  const [nominations, setNominations] = useState([]);
  const [states, setStates] = useState([]);
  const [selectedNomination, setSelectedNomination] = useState(null);

  // Filter States
  const [selectedPartyFilter, setSelectedPartyFilter] = useState('ALL');
  const [selectedStageFilter, setSelectedStageFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // New Nomination Form State
  const [enrollForm, setEnrollForm] = useState({
    candidateName: '',
    partyId: '',
    isIndependent: false,
    electionType: 'Assembly',
    electionYear: 2026,
    stateId: '',
    acId: '',
    nominationNumber: '',
    affidavitUrl: '',
    symbolAllocated: '',
    formAIssued: false,
    formBIssued: false
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [partiesRes, nomsRes, statesRes] = await Promise.all([
        electoralHubService.getParties(),
        electoralHubService.getNominations(),
        electoralHubService.getStates()
      ]);
      if (partiesRes.success) setParties(partiesRes.data);
      if (nomsRes.success) setNominations(nomsRes.data);
      if (statesRes.success) {
        setStates(statesRes.data);
        if (statesRes.data.length > 0 && !enrollForm.stateId) {
          setEnrollForm(prev => ({ ...prev, stateId: statesRes.data[0].id }));
        }
      }
    } catch (err) {
      console.error('Failed to load party/nomination data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStageTransition = async (nominationId, newStage, scrutinyStatus = 'Accepted') => {
    try {
      const res = await electoralHubService.updateNominationStage(nominationId, {
        stage: newStage,
        scrutinyStatus: scrutinyStatus,
        scrutinyNotes: `Updated to ${newStage} via statutory lifecycle pipeline.`
      });
      if (res.success) {
        setNominations(prev => prev.map(n => n.id === nominationId ? { ...n, ...res.data } : n));
        if (selectedNomination?.id === nominationId) {
          setSelectedNomination(res.data);
        }
      }
    } catch (err) {
      console.error('Error transitioning stage:', err);
    }
  };

  const handleEnrollSubmit = async (e) => {
    e.preventDefault();
    if (!enrollForm.candidateName) return;
    setSubmitting(true);
    try {
      const selectedParty = parties.find(p => p.id === parseInt(enrollForm.partyId, 10));
      const payload = {
        ...enrollForm,
        partyId: enrollForm.isIndependent ? null : enrollForm.partyId,
        partyName: enrollForm.isIndependent ? 'Independent Candidate' : selectedParty?.name,
        partyAbbr: enrollForm.isIndependent ? 'IND' : selectedParty?.abbr,
        nominationNumber: enrollForm.nominationNumber || `NOM-${Date.now().toString().slice(-6)}`
      };

      const res = await electoralHubService.createNomination(payload);
      if (res.success) {
        setNominations(prev => [res.data, ...prev]);
        setSubmitSuccess(true);
        setTimeout(() => {
          setSubmitSuccess(false);
          setActiveTab('nominations');
        }, 1200);
      }
    } catch (err) {
      console.error('Error enrolling candidate:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredNominations = nominations.filter(n => {
    const matchesParty = selectedPartyFilter === 'ALL' || n.party_id?.toString() === selectedPartyFilter;
    const matchesStage = selectedStageFilter === 'ALL' || n.lifecycle_stage === selectedStageFilter;
    const matchesSearch = n.candidate_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.party_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.nomination_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.ac_name?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesParty && matchesStage && matchesSearch;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 p-6 md:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[11px] font-extrabold uppercase rounded-full tracking-wider flex items-center gap-1.5">
                <Shield className="w-3 h-3" />
                Statutory Multi-Party Candidate Lifecycle
              </span>
              <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-extrabold uppercase rounded-full">
                ECI Form A/B & Scrutiny
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <Flag className="w-7 h-7 text-purple-400" />
              <span>Political Parties & Candidate Nominations</span>
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl font-medium leading-relaxed">
              End-to-end statutory orchestration from aspirant screening, Form A/B party authorization, ECI returning officer scrutiny, to final polling day vote tallying.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('enroll')}
              className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Enroll New Candidate</span>
            </button>
            <button
              onClick={loadData}
              className="px-3 py-2.5 bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 mt-6 pt-6 border-t border-slate-800/80">
          <button
            onClick={() => setActiveTab('nominations')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'nominations'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-white/5 hover:bg-white/10 text-slate-300'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Candidate Lifecycle Pipeline ({nominations.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('parties')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'parties'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-white/5 hover:bg-white/10 text-slate-300'
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            <span>ECI Recognized Party Registry ({parties.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('enroll')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'enroll'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-white/5 hover:bg-white/10 text-slate-300'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Enroll Nomination</span>
          </button>

          {onNavigateToModule && (
            <button
              onClick={() => onNavigateToModule('candidate-management')}
              className="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40"
              title="Open paginated Candidate Management Data Grid"
            >
              <Users className="w-3.5 h-3.5 text-indigo-400" />
              <span>Full Candidate Roster & Grid ↗</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. CANDIDATE NOMINATIONS & LIFECYCLE VIEW */}
      {/* ========================================================================= */}
      {activeTab === 'nominations' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by candidate name, party, AC, nomination #..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-1 focus:ring-purple-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold text-slate-600">Party:</span>
                <select
                  value={selectedPartyFilter}
                  onChange={(e) => setSelectedPartyFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                >
                  <option value="ALL">All Parties</option>
                  {parties.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.abbr})</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-600">Stage:</span>
                <select
                  value={selectedStageFilter}
                  onChange={(e) => setSelectedStageFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                >
                  <option value="ALL">All Stages</option>
                  {LIFECYCLE_STAGES.map(s => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Pipeline Stage Cards Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {LIFECYCLE_STAGES.map(stage => {
              const count = nominations.filter(n => n.lifecycle_stage === stage.id).length;
              return (
                <div
                  key={stage.id}
                  onClick={() => setSelectedStageFilter(selectedStageFilter === stage.id ? 'ALL' : stage.id)}
                  className={`p-3 rounded-2xl border text-center cursor-pointer transition-all ${
                    selectedStageFilter === stage.id
                      ? 'border-purple-600 ring-2 ring-purple-500/20 bg-purple-50'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-[10px] font-bold text-slate-500 truncate">{stage.label}</div>
                  <div className="text-base font-black text-slate-900 mt-1">{count}</div>
                </div>
              );
            })}
          </div>

          {/* Candidate List Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredNominations.map(nom => {
              const currentStageObj = LIFECYCLE_STAGES.find(s => s.id === nom.lifecycle_stage) || LIFECYCLE_STAGES[0];
              return (
                <div
                  key={nom.id}
                  onClick={() => setSelectedNomination(nom)}
                  className="bg-white p-5 rounded-3xl border border-slate-200 hover:border-purple-400 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-start">
                      <span className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border ${currentStageObj.color}`}>
                        {currentStageObj.label}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{nom.nomination_number}</span>
                    </div>

                    <div>
                      <h3 className="text-base font-black text-slate-900">{nom.candidate_name}</h3>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold mt-0.5">
                        <Flag className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span>{nom.party_name} ({nom.party_abbr})</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>Constituency:</span>
                        <strong className="text-slate-900">{nom.ac_name || 'Varanasi Cantt'} ({nom.election_type})</strong>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Symbol:</span>
                        <strong className="text-purple-700">{nom.symbol_allocated || 'Pending Allocation'}</strong>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>ECI Scrutiny:</span>
                        <span className={`font-bold ${nom.scrutiny_status === 'Accepted' ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {nom.scrutiny_status || 'Pending'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${nom.form_b_issued ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      <span className="text-slate-500 text-[11px]">Form A/B {nom.form_b_issued ? 'Issued' : 'Unsigned'}</span>
                    </div>
                    <span className="text-purple-600 font-bold text-[11px] flex items-center gap-1 hover:underline">
                      Manage Lifecycle <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Lifecycle State Modal Inspector */}
          {selectedNomination && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-3xl max-w-2xl w-full p-6 md:p-8 space-y-6 border border-slate-200 relative shadow-2xl my-8">
                <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                  <div>
                    <span className="px-2.5 py-1 bg-purple-50 text-purple-700 text-[10px] font-extrabold rounded-md uppercase">
                      Statutory Nomination Management
                    </span>
                    <h2 className="text-xl font-black text-slate-900 mt-1">{selectedNomination.candidate_name}</h2>
                    <p className="text-xs text-slate-500">{selectedNomination.party_name} • {selectedNomination.nomination_number}</p>
                  </div>
                  <button
                    onClick={() => setSelectedNomination(null)}
                    className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-700 transition-colors"
                  >
                    ✕
                  </button>
                </div>

                {/* Current Stage Stepper */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">Progress Candidate Through Statutory Pipeline:</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {LIFECYCLE_STAGES.map(stage => {
                      const isActive = selectedNomination.lifecycle_stage === stage.id;
                      return (
                        <button
                          key={stage.id}
                          onClick={() => handleStageTransition(selectedNomination.id, stage.id)}
                          className={`p-2.5 rounded-xl text-xs font-bold border transition-all text-left flex items-center justify-between ${
                            isActive
                              ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-purple-50'
                          }`}
                        >
                          <span className="truncate">{stage.label}</span>
                          {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Form A/B & Scrutiny Details */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 font-semibold block">Form A (Party Pres. Auth):</span>
                    <span className="font-bold text-slate-900">{selectedNomination.form_a_issued ? '✅ Authorized & Sealed' : '❌ Not Issued'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold block">Form B (Official Candidate Nom):</span>
                    <span className="font-bold text-slate-900">{selectedNomination.form_b_issued ? '✅ Authorized & Sealed' : '❌ Not Issued'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold block">Official Allocated Symbol:</span>
                    <span className="font-bold text-purple-700">{selectedNomination.symbol_allocated || 'Lotus / Hand / Cycle'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold block">ECI Scrutiny Decision:</span>
                    <span className="font-bold text-emerald-700">{selectedNomination.scrutiny_status || 'Accepted by RO'}</span>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setSelectedNomination(null)}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
                  >
                    Close Inspector
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. ECI RECOGNIZED PARTIES DIRECTORY VIEW */}
      {/* ========================================================================= */}
      {activeTab === 'parties' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {parties.map(p => (
              <div key={p.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex justify-between items-start">
                  <span className="px-2.5 py-1 bg-purple-50 text-purple-700 text-[10px] font-extrabold rounded-lg uppercase">
                    {p.eci_recognition_type}
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-400">Est. {p.founded_year || 1980}</span>
                </div>

                <div>
                  <h3 className="text-lg font-black text-slate-900">{p.name}</h3>
                  <div className="text-xs font-bold text-purple-600">{p.abbr} • Official Symbol: {p.symbol_name}</div>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Party President:</span>
                    <strong className="text-slate-900">{p.party_president || 'National President'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Gen. Secretary:</span>
                    <strong className="text-slate-900">{p.general_secretary || 'General Secretary'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Headquarters:</span>
                    <span className="text-slate-900 font-medium truncate max-w-[160px]">{p.headquarters_address || 'New Delhi'}</span>
                  </div>
                </div>

                {p.official_website && (
                  <a
                    href={p.official_website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                  >
                    <span>Visit Party Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. ENROLL CANDIDATE NOMINATION FORM VIEW */}
      {/* ========================================================================= */}
      {activeTab === 'enroll' && (
        <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-xs max-w-2xl mx-auto space-y-6">
          <div>
            <span className="px-2.5 py-1 bg-purple-50 text-purple-700 text-[10px] font-extrabold rounded-md uppercase">
              Statutory Nomination Enrollment
            </span>
            <h2 className="text-xl font-black text-slate-900 mt-1">Enroll New Candidate for Election</h2>
            <p className="text-xs text-slate-500">Add an aspirant into the statutory party screening and ECI returning officer workflow.</p>
          </div>

          {submitSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Candidate nomination successfully enrolled into the authoritative pipeline!</span>
            </div>
          )}

          <form onSubmit={handleEnrollSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Candidate Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Narendra Modi / Ajay Rai / Athar Jamal"
                value={enrollForm.candidateName}
                onChange={(e) => setEnrollForm({ ...enrollForm, candidateName: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-xs font-medium"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Affiliation / Party</label>
                <select
                  disabled={enrollForm.isIndependent}
                  value={enrollForm.partyId}
                  onChange={(e) => setEnrollForm({ ...enrollForm, partyId: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  <option value="">Select Party...</option>
                  {parties.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.abbr})</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center space-x-2 pt-6">
                <input
                  type="checkbox"
                  id="isInd"
                  checked={enrollForm.isIndependent}
                  onChange={(e) => setEnrollForm({ ...enrollForm, isIndependent: e.target.checked })}
                  className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                />
                <label htmlFor="isInd" className="font-bold text-slate-700 select-none">
                  Independent Candidate (No Party)
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Election Type</label>
                <select
                  value={enrollForm.electionType}
                  onChange={(e) => setEnrollForm({ ...enrollForm, electionType: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  <option value="Lok Sabha">Lok Sabha (Parliamentary)</option>
                  <option value="Assembly">Vidhan Sabha (Assembly)</option>
                  <option value="Municipal">Municipal / Ward Corporation</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">State / Jurisdiction</label>
                <select
                  value={enrollForm.stateId}
                  onChange={(e) => setEnrollForm({ ...enrollForm, stateId: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  {states.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.state_code})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Allocated Election Symbol</label>
                <input
                  type="text"
                  placeholder="e.g. Lotus / Hand / Rising Sun"
                  value={enrollForm.symbolAllocated}
                  onChange={(e) => setEnrollForm({ ...enrollForm, symbolAllocated: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Affidavit Link (ECI Form 26)</label>
                <input
                  type="url"
                  placeholder="https://eci.gov.in/affidavit/..."
                  value={enrollForm.affidavitUrl}
                  onChange={(e) => setEnrollForm({ ...enrollForm, affidavitUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
              <div>
                <strong className="text-slate-900 block">Form A & Form B Issuance</strong>
                <span className="text-slate-500 text-[11px]">Authorize candidate through party national signature</span>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={enrollForm.formAIssued}
                    onChange={(e) => setEnrollForm({ ...enrollForm, formAIssued: e.target.checked })}
                    className="rounded border-slate-300 text-purple-600"
                  />
                  Form A
                </label>
                <label className="flex items-center gap-1.5 font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={enrollForm.formBIssued}
                    onChange={(e) => setEnrollForm({ ...enrollForm, formBIssued: e.target.checked })}
                    className="rounded border-slate-300 text-purple-600"
                  />
                  Form B
                </label>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('nominations')}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center gap-2"
              >
                {submitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>Enroll into Statutory Pipeline</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default PartyLifecycleBoard;
