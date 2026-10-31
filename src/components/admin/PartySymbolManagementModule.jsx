import React, { useState, useEffect } from 'react';
import SymbolUploadPicker from '../common/SymbolUploadPicker.jsx';
import { 
  Building2, Award, Link2, Plus, Search, Filter, Edit2, Archive, 
  RefreshCw, CheckCircle2, AlertCircle, ShieldCheck, FileText, Globe, 
  Check, X, Image as ImageIcon, Layers, Eye
} from 'lucide-react';

export default function PartySymbolManagementModule({ user }) {
  const [activeTab, setActiveTab] = useState('parties'); // 'parties' | 'symbols' | 'mapping'
  const [parties, setParties] = useState([]);
  const [symbols, setSymbols] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');

  // Modal states
  const [showPartyModal, setShowPartyModal] = useState(false);
  const [editingParty, setEditingParty] = useState(null);
  const [partyForm, setPartyForm] = useState({
    party_code: '',
    name: '',
    abbr: '',
    category: 'National Political Party',
    eci_recognition_type: 'National Recognized',
    registration_status: 'Verified',
    symbol_name: '',
    symbol_url: '',
    flag_url: '',
    headquarters_address: '',
    party_president: '',
    general_secretary: '',
    founded_year: new Date().getFullYear(),
    official_website: ''
  });

  const [showSymbolModal, setShowSymbolModal] = useState(false);
  const [editingSymbol, setEditingSymbol] = useState(null);
  const [symbolForm, setSymbolForm] = useState({
    symbol_name: '',
    symbol_icon_url: '',
    classification: 'Reserved',
    default_status: 'Active'
  });

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({
    party_id: '',
    symbol_id: '',
    election_type: 'Lok Sabha',
    election_year: new Date().getFullYear(),
    eci_verification_status: 'Verified'
  });

  const token = localStorage.getItem('voterise_auth_token') || localStorage.getItem('token') || 'jwt-super_admin-eyJpZCI6InN1cGVyLWFkbWluLTEiLCJyb2xlIjoic3VwZXJfYWRtaW4ifQ==';

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    let partiesLoaded = false;
    let symbolsLoaded = false;

    // 1. Fetch Political Parties independently
    try {
      const res = await fetch('/api/parties', { headers });
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const partiesRes = await res.json();
      if (partiesRes.success) {
        setParties(partiesRes.data || partiesRes.parties || []);
        partiesLoaded = true;
      } else {
        setError(partiesRes.error || 'Failed to load party registry.');
      }
    } catch (err) {
      console.error('Failed to load political parties:', err);
      setError('Failed to connect to backend services for political parties.');
    }

    // 2. Fetch Election Symbols independently
    try {
      const res = await fetch('/api/election-symbols', { headers });
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const symbolsRes = await res.json();
      if (symbolsRes.success) {
        setSymbols(symbolsRes.data || symbolsRes.symbols || []);
        symbolsLoaded = true;
      }
    } catch (err) {
      console.error('Failed to load election symbols registry:', err);
      // Non-fatal for parties, but record warning or notice if parties also failed
    }

    setLoading(false);
  };

  const handleSaveParty = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const url = editingParty ? `/api/parties/${editingParty.id}` : '/api/parties';
      const method = editingParty ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(partyForm)
      });
      const data = await res.json();

      if (data.success) {
        setSuccessMsg(editingParty ? 'Party updated successfully.' : 'Party registered successfully.');
        setShowPartyModal(false);
        setEditingParty(null);
        fetchData();
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        setError(data.error || 'Failed to save party record.');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleArchiveParty = async (partyId, isArchived) => {
    if (!confirm(isArchived ? 'Restore this political party?' : 'Archive this political party?')) return;
    try {
      const endpoint = isArchived ? `/api/parties/${partyId}/restore` : `/api/parties/${partyId}/archive`;
      const res = await fetch(endpoint, { method: 'POST', headers });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(isArchived ? 'Party restored successfully.' : 'Party archived safely.');
        fetchData();
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        setError(data.error || 'Failed to update party status.');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveSymbol = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const url = editingSymbol ? `/api/election-symbols/${editingSymbol.id}` : '/api/election-symbols';
      const method = editingSymbol ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(symbolForm)
      });
      const data = await res.json();

      if (data.success) {
        setSuccessMsg(editingSymbol ? 'Symbol updated successfully.' : 'Symbol added to registry.');
        setShowSymbolModal(false);
        setEditingSymbol(null);
        fetchData();
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        setError(data.error || 'Failed to save symbol.');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAssignSymbol = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch('/api/party-symbol-mappings', {
        method: 'POST',
        headers,
        body: JSON.stringify(assignForm)
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg('Reserved symbol assigned to party successfully with transaction sync.');
        setShowAssignModal(false);
        fetchData();
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        setError(data.error || 'Failed to assign symbol.');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredParties = parties.filter(p => {
    const matchesSearch = (p.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (p.abbr || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (p.party_code || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = filterCategory === 'all' || p.category === filterCategory || p.eci_recognition_type === filterCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-700 font-medium text-sm mb-1">
            <ShieldCheck className="w-4 h-4" /> SuperAdmin Operational Hub
          </div>
          <h1 className="text-2xl font-bold text-stone-900">Political Party Management & Election Symbol Registry</h1>
          <p className="text-stone-600 text-sm mt-0.5">Manage recognized political parties, ECI symbol inventories, and party-level reserved symbol assignments.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchData} 
            className="flex items-center gap-2 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-sm font-medium transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="text-sm font-medium">{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-stone-200 gap-6">
        <button
          onClick={() => setActiveTab('parties')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'parties' ? 'border-amber-600 text-amber-700' : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <Building2 className="w-4 h-4" /> Political Party Registry ({parties.length})
        </button>
        <button
          onClick={() => setActiveTab('symbols')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'symbols' ? 'border-amber-600 text-amber-700' : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <Award className="w-4 h-4" /> Election Symbol Registry ({symbols.length})
        </button>
        <button
          onClick={() => setActiveTab('mapping')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'mapping' ? 'border-amber-600 text-amber-700' : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <Link2 className="w-4 h-4" /> Party–Symbol Assignment
        </button>
      </div>

      {/* TAB 1: POLITICAL PARTY REGISTRY */}
      {activeTab === 'parties' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-stone-200">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              <input 
                type="text" 
                placeholder="Search parties by name, abbreviation or code..." 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div className="flex items-center gap-3">
              <select 
                value={filterCategory} 
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="all">All Categories</option>
                <option value="National Political Party">National Political Party</option>
                <option value="State / Regional Political Party">State / Regional Party</option>
                <option value="Registered Unrecognised Political Party">Unrecognized Party</option>
              </select>
              <button 
                onClick={() => {
                  setEditingParty(null);
                  setPartyForm({
                    party_code: '', name: '', abbr: '', category: 'National Political Party',
                    eci_recognition_type: 'National Recognized', registration_status: 'Verified',
                    symbol_name: '', symbol_url: '', flag_url: '', headquarters_address: '',
                    party_president: '', general_secretary: '', founded_year: new Date().getFullYear(), official_website: ''
                  });
                  setShowPartyModal(true);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold transition-colors shrink-0 shadow-xs"
              >
                <Plus className="w-4 h-4" /> Register New Party
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 text-xs uppercase font-semibold">
                    <th className="py-3 px-4">Party & Abbr</th>
                    <th className="py-3 px-4">Category / ECI Type</th>
                    <th className="py-3 px-4">Symbol</th>
                    <th className="py-3 px-4">President & HQ</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 text-sm text-stone-800">
                  {filteredParties.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="py-12 text-center text-stone-500">
                        <Building2 className="w-8 h-8 mx-auto text-stone-300 mb-2" />
                        No political parties found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredParties.map(party => (
                      <tr key={party.id} className="hover:bg-stone-50/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            {party.flag_url ? (
                              <img src={party.flag_url} alt="" className="w-8 h-6 object-cover rounded border border-stone-200" />
                            ) : (
                              <div className="w-8 h-6 bg-stone-100 rounded border border-stone-200 flex items-center justify-center text-xs font-bold text-stone-500">
                                {party.abbr?.slice(0, 3) || 'PTY'}
                              </div>
                            )}
                            <div>
                              <div className="font-bold text-stone-900">{party.name}</div>
                              <div className="text-xs text-stone-500">{party.party_code} • {party.abbr}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-stone-900">{party.category || 'National Political Party'}</div>
                          <div className="text-xs text-amber-700">{party.eci_recognition_type || 'State Recognized'}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {party.symbol_url ? (
                              <img src={party.symbol_url} alt="" className="w-6 h-6 object-contain rounded" />
                            ) : (
                              <Award className="w-4 h-4 text-amber-600" />
                            )}
                            <span className="text-xs font-medium text-stone-700">{party.symbol_name || 'Assigned Symbol'}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-stone-900">{party.party_president || '—'}</div>
                          <div className="text-xs text-stone-500 truncate max-w-xs">{party.headquarters_address || 'New Delhi'}</div>
                        </td>
                        <td className="py-3 px-4">
                          {party.archived_at ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-700">
                              Archived
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                              {party.status || 'Active'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button 
                            onClick={() => {
                              setEditingParty(party);
                              setPartyForm({
                                party_code: party.party_code || '',
                                name: party.name || '',
                                abbr: party.abbr || '',
                                category: party.category || 'National Political Party',
                                eci_recognition_type: party.eci_recognition_type || 'National Recognized',
                                registration_status: party.registration_status || 'Verified',
                                symbol_name: party.symbol_name || '',
                                symbol_url: party.symbol_url || '',
                                flag_url: party.flag_url || '',
                                headquarters_address: party.headquarters_address || '',
                                party_president: party.party_president || '',
                                general_secretary: party.general_secretary || '',
                                founded_year: party.founded_year || 2026,
                                official_website: party.official_website || ''
                              });
                              setShowPartyModal(true);
                            }}
                            className="p-1.5 text-stone-500 hover:text-amber-700 hover:bg-stone-100 rounded-lg transition-colors inline-block"
                            title="Edit Party"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleArchiveParty(party.id, Boolean(party.archived_at))}
                            className={`p-1.5 rounded-lg transition-colors inline-block ${party.archived_at ? 'text-emerald-600 hover:bg-emerald-50' : 'text-rose-600 hover:bg-rose-50'}`}
                            title={party.archived_at ? 'Restore Party' : 'Archive Party'}
                          >
                            <Archive className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ELECTION SYMBOL REGISTRY */}
      {activeTab === 'symbols' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-stone-200">
            <div className="text-sm text-stone-600">
              Manage authoritative ECI Election Symbols (Reserved vs Free classification).
            </div>
            <button 
              onClick={() => {
                setEditingSymbol(null);
                setSymbolForm({ symbol_name: '', symbol_icon_url: '', classification: 'Reserved', default_status: 'Active' });
                setShowSymbolModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Symbol to Registry
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {symbols.map(sym => (
              <div key={sym.id} className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${sym.classification === 'Reserved' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                      {sym.classification}
                    </span>
                    <span className="text-xs text-stone-400">ID: #{sym.id}</span>
                  </div>
                  <div className="flex items-center gap-3 mb-3">
                    {sym.symbol_icon_url ? (
                      <img src={sym.symbol_icon_url} alt="" className="w-12 h-12 object-contain bg-stone-50 rounded-lg p-1 border border-stone-200" />
                    ) : (
                      <div className="w-12 h-12 bg-amber-50 rounded-lg border border-amber-200 flex items-center justify-center text-amber-700 font-bold">
                        <Award className="w-6 h-6" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-stone-900">{sym.symbol_name}</h3>
                      <p className="text-xs text-stone-500">Status: {sym.default_status || 'Active'}</p>
                    </div>
                  </div>
                </div>
                <div className="pt-3 border-t border-stone-100 flex items-center justify-end">
                  <button 
                    onClick={() => {
                      setEditingSymbol(sym);
                      setSymbolForm({
                        symbol_name: sym.symbol_name || '',
                        symbol_icon_url: sym.symbol_icon_url || '',
                        classification: sym.classification || 'Reserved',
                        default_status: sym.default_status || 'Active'
                      });
                      setShowSymbolModal(true);
                    }}
                    className="text-xs font-medium text-amber-700 hover:underline flex items-center gap-1"
                  >
                    <Edit2 className="w-3 h-3" /> Edit Symbol
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PARTY-SYMBOL ASSIGNMENT */}
      {activeTab === 'mapping' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-stone-200">
            <div>
              <h2 className="text-base font-bold text-stone-900">Reserved Symbol Assignments</h2>
              <p className="text-xs text-stone-500">Associate ECI reserved symbols with recognized political parties with transaction-safe legacy synchronization.</p>
            </div>
            <button 
              onClick={() => setShowAssignModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-xs"
            >
              <Link2 className="w-4 h-4" /> Assign Reserved Symbol
            </button>
          </div>

          <div className="bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 text-xs uppercase font-semibold">
                  <th className="py-3 px-4">Political Party</th>
                  <th className="py-3 px-4">Assigned Symbol</th>
                  <th className="py-3 px-4">Classification</th>
                  <th className="py-3 px-4">Election Regime</th>
                  <th className="py-3 px-4">Verification Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-sm text-stone-800">
                {parties.filter(p => p.symbol_name).length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center text-stone-500">
                      <Link2 className="w-8 h-8 mx-auto text-stone-300 mb-2" />
                      No party-symbol mappings configured yet.
                    </td>
                  </tr>
                ) : (
                  parties.filter(p => p.symbol_name).map(p => (
                    <tr key={p.id} className="hover:bg-stone-50/50 transition-colors">
                      <td className="py-3 px-4 font-bold text-stone-900">{p.name} ({p.abbr})</td>
                      <td className="py-3 px-4 flex items-center gap-2">
                        {p.symbol_url && <img src={p.symbol_url} alt="" className="w-5 h-5 object-contain" />}
                        <span className="font-medium">{p.symbol_name}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">Reserved</span>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-600">Lok Sabha / General Elections</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">Verified</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PARTY MODAL */}
      {showPartyModal && (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-stone-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
              <h3 className="text-lg font-bold text-stone-900">{editingParty ? 'Edit Political Party' : 'Register New Political Party'}</h3>
              <button onClick={() => setShowPartyModal(false)} className="text-stone-400 hover:text-stone-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveParty} className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Party Code (Unique)*</label>
                  <input 
                    type="text" required 
                    value={partyForm.party_code} 
                    onChange={e => setPartyForm({...partyForm, party_code: e.target.value})}
                    placeholder="e.g. INC, BJP, AAP"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 uppercase"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Abbreviation*</label>
                  <input 
                    type="text" required 
                    value={partyForm.abbr} 
                    onChange={e => setPartyForm({...partyForm, abbr: e.target.value})}
                    placeholder="e.g. BJP"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 uppercase"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Full Party Name*</label>
                <input 
                  type="text" required 
                  value={partyForm.name} 
                  onChange={e => setPartyForm({...partyForm, name: e.target.value})}
                  placeholder="e.g. Bharatiya Janata Party"
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Party Category</label>
                  <select 
                    value={partyForm.category} 
                    onChange={e => setPartyForm({...partyForm, category: e.target.value})}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="National Political Party">National Political Party</option>
                    <option value="State / Regional Political Party">State / Regional Political Party</option>
                    <option value="Registered Unrecognised Political Party">Registered Unrecognised Political Party</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">ECI Recognition Type</label>
                  <input 
                    type="text" 
                    value={partyForm.eci_recognition_type} 
                    onChange={e => setPartyForm({...partyForm, eci_recognition_type: e.target.value})}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Party President</label>
                  <input 
                    type="text" 
                    value={partyForm.party_president} 
                    onChange={e => setPartyForm({...partyForm, party_president: e.target.value})}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Founded Year</label>
                  <input 
                    type="number" 
                    value={partyForm.founded_year} 
                    onChange={e => setPartyForm({...partyForm, founded_year: parseInt(e.target.value) || 2026})}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
              <div>
                <SymbolUploadPicker
                  symbolName={partyForm.symbol_name}
                  symbolUrl={partyForm.symbol_url}
                  isIndependent={false}
                  partyName={partyForm.name}
                  label="Party Symbol & Official Logo"
                  onSymbolChange={({ symbolName, symbolUrl }) => {
                    setPartyForm(prev => ({
                      ...prev,
                      symbol_name: symbolName,
                      symbol_url: symbolUrl
                    }));
                  }}
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Headquarters Address</label>
                <input 
                  type="text" 
                  value={partyForm.headquarters_address} 
                  onChange={e => setPartyForm({...partyForm, headquarters_address: e.target.value})}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
                <button type="button" onClick={() => setShowPartyModal(false)} className="px-4 py-2 border border-stone-300 rounded-lg text-stone-700 hover:bg-stone-50 font-medium">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold shadow-xs">Save Party Record</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SYMBOL MODAL */}
      {showSymbolModal && (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
              <h3 className="text-lg font-bold text-stone-900">{editingSymbol ? 'Edit Election Symbol' : 'Add Symbol to Registry'}</h3>
              <button onClick={() => setShowSymbolModal(false)} className="text-stone-400 hover:text-stone-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveSymbol} className="space-y-4 text-sm">
              <div>
                <label className="block font-medium text-stone-700 mb-1">Symbol Name*</label>
                <input 
                  type="text" required 
                  value={symbolForm.symbol_name} 
                  onChange={e => setSymbolForm({...symbolForm, symbol_name: e.target.value})}
                  placeholder="e.g. Elephant, Cycle, Arrow"
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Symbol Icon URL*</label>
                <input 
                  type="text" required 
                  value={symbolForm.symbol_icon_url} 
                  onChange={e => setSymbolForm({...symbolForm, symbol_icon_url: e.target.value})}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Classification</label>
                <select 
                  value={symbolForm.classification} 
                  onChange={e => setSymbolForm({...symbolForm, classification: e.target.value})}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                >
                  <option value="Reserved">Reserved</option>
                  <option value="Free">Free</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
                <button type="button" onClick={() => setShowSymbolModal(false)} className="px-4 py-2 border border-stone-300 rounded-lg text-stone-700 font-medium">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold">Save Symbol</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGN SYMBOL MODAL */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
              <h3 className="text-lg font-bold text-stone-900">Assign Reserved Symbol to Party</h3>
              <button onClick={() => setShowAssignModal(false)} className="text-stone-400 hover:text-stone-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAssignSymbol} className="space-y-4 text-sm">
              <div>
                <label className="block font-medium text-stone-700 mb-1">Select Political Party*</label>
                <select 
                  required 
                  value={assignForm.party_id} 
                  onChange={e => setAssignForm({...assignForm, party_id: e.target.value})}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">-- Choose Party --</option>
                  {parties.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.abbr})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Select Election Symbol*</label>
                <select 
                  required 
                  value={assignForm.symbol_id} 
                  onChange={e => setAssignForm({...assignForm, symbol_id: e.target.value})}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">-- Choose Symbol --</option>
                  {symbols.filter(s => s.classification === 'Reserved').map(s => (
                    <option key={s.id} value={s.id}>{s.symbol_name} ({s.classification})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Election Type</label>
                  <select 
                    value={assignForm.election_type} 
                    onChange={e => setAssignForm({...assignForm, election_type: e.target.value})}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Lok Sabha">Lok Sabha</option>
                    <option value="Vidhan Sabha">Vidhan Sabha</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Election Year</label>
                  <input 
                    type="number" 
                    value={assignForm.election_year} 
                    onChange={e => setAssignForm({...assignForm, election_year: parseInt(e.target.value) || 2026})}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
                <button type="button" onClick={() => setShowAssignModal(false)} className="px-4 py-2 border border-stone-300 rounded-lg text-stone-700 font-medium">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold">Confirm Assignment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
