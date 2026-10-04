import React, { useState, useEffect } from 'react';
import {
  Search,
  Globe,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Shield,
  Layers,
  Filter,
  RotateCcw,
  ExternalLink,
  ChevronRight,
  UserCheck,
  Building,
  Landmark,
  Compass,
  FileText
} from 'lucide-react';
import VoterSlipModal from './VoterSlipModal.jsx';

export default function PublicCitizenBoothFinder() {
  const [voterName, setVoterName] = useState('');
  const [epicNo, setEpicNo] = useState('');
  const [selectedAc, setSelectedAc] = useState('All');
  const [selectedState, setSelectedState] = useState('All');

  const [filterOptions, setFilterOptions] = useState({
    assemblies: ['All'],
    states: ['All']
  });

  const [isLoadingFilters, setIsLoadingFilters] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedSlipVoter, setSelectedSlipVoter] = useState(null);

  // Load dynamic filter options from PostgreSQL
  useEffect(() => {
    async function loadFilterOptions() {
      setIsLoadingFilters(true);
      try {
        const res = await fetch('/api/electoral/citizen-booth-locator/filters');
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            setFilterOptions({
              assemblies: json.data.assemblies || ['All'],
              states: json.data.states || ['All']
            });
          }
        }
      } catch (err) {
        console.error('Failed to load booth locator filter options:', err);
      } finally {
        setIsLoadingFilters(false);
      }
    }
    loadFilterOptions();
  }, []);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();

    const cleanName = voterName.trim();
    const cleanEpic = epicNo.trim();

    if (!cleanName && !cleanEpic) {
      alert('Please enter a Voter Name or EPIC Card Number to search.');
      return;
    }

    setIsSearching(true);
    setHasSearched(true);

    try {
      const queryParams = new URLSearchParams();
      if (cleanName) queryParams.append('name', cleanName);
      if (cleanEpic) queryParams.append('epic', cleanEpic);
      if (selectedAc !== 'All') queryParams.append('assembly', selectedAc);
      if (selectedState !== 'All') queryParams.append('state', selectedState);

      const res = await fetch(`/api/electoral/citizen-booth-locator?${queryParams.toString()}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setSearchResult(json.data);
        } else {
          setSearchResult({ total: 0, matches: [], message: 'No authoritative electoral record found' });
        }
      } else {
        setSearchResult({ total: 0, matches: [], message: 'No authoritative electoral record found' });
      }
    } catch (err) {
      console.error('Citizen booth lookup error:', err);
      setSearchResult({ total: 0, matches: [], message: 'No authoritative electoral record found' });
    } finally {
      setIsSearching(false);
    }
  };

  const handleReset = () => {
    setVoterName('');
    setEpicNo('');
    setSelectedAc('All');
    setSelectedState('All');
    setSearchResult(null);
    setHasSearched(false);
  };

  return (
    <div className="space-y-3">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white p-3.5 sm:p-4 rounded-2xl border border-slate-800 shadow-md relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
          <Globe className="w-48 h-48 text-emerald-400" />
        </div>

        <div className="relative z-10 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-black rounded-full uppercase tracking-wider flex items-center space-x-1">
                <Shield className="w-3 h-3 text-emerald-400" />
                <span>SuperAdmin HQ</span>
              </span>
              <span className="px-2.5 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold rounded-full">
                Universal Electoral Roll
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              Universal Electoral Data Hub • Read-Only Public Service
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center space-x-2">
                <Compass className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Polling Booth Locator & Citizen Services</span>
              </h1>
            </div>

            {/* Hierarchy Indicator Rule */}
            <div className="px-2.5 py-1 bg-slate-800/80 rounded-xl border border-slate-700/80 text-[10px] text-slate-300 flex items-center gap-1.5">
              <span className="font-extrabold text-emerald-400 shrink-0 uppercase text-[9px]">
                8-Level Hierarchy:
              </span>
              <span className="text-slate-200 font-mono text-[10px]">
                Voter → Booth → Ward → AC → PC → District → State → India
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Search Input Form */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-emerald-600" />
            <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-tight">
              Electoral Roll Search Parameters
            </h2>
          </div>
          <span className="text-[10px] text-slate-500 font-medium">
            Universal ECI Hierarchy Lookup
          </span>
        </div>

        <form onSubmit={handleSearch} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Voter Name */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                Voter Name (or partial)
              </label>
              <input
                type="text"
                value={voterName}
                onChange={(e) => setVoterName(e.target.value)}
                placeholder="e.g. Sanjay Baburao Patil"
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              />
            </div>

            {/* EPIC Card No. */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-0.5 flex justify-between items-center">
                <span>EPIC / Voter ID No.</span>
                <span className="text-[9px] text-slate-400 font-mono">CARD-MH-10016</span>
              </label>
              <input
                type="text"
                value={epicNo}
                onChange={(e) => setEpicNo(e.target.value)}
                placeholder="e.g. CARD-MH-10016"
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono uppercase font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              />
            </div>

            {/* Assembly Constituency Filter */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                Assembly Constituency (AC)
              </label>
              <select
                value={selectedAc}
                onChange={(e) => setSelectedAc(e.target.value)}
                disabled={isLoadingFilters}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none transition-all disabled:opacity-50"
              >
                {filterOptions.assemblies.map((acOpt, idx) => (
                  <option key={idx} value={acOpt}>
                    {acOpt === 'All' ? 'All Assembly Constituencies' : acOpt}
                  </option>
                ))}
              </select>
            </div>

            {/* State Filter */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                State Filter
              </label>
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                disabled={isLoadingFilters}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none transition-all disabled:opacity-50"
              >
                {filterOptions.states.map((stOpt, idx) => (
                  <option key={idx} value={stOpt}>
                    {stOpt === 'All' ? 'All States (National Scope)' : stOpt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
            <div className="text-[11px] text-slate-500 flex items-center space-x-1">
              <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Read-Only Public Citizen Search</span>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              {hasSearched && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs flex items-center space-x-1 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}

              <button
                type="submit"
                disabled={isSearching}
                className="px-5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-lg text-xs shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{isSearching ? 'Searching...' : 'Search Electoral Roll'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Results Display */}
      {isSearching ? (
        <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center space-y-2 shadow-2xs">
          <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-700">
            Querying Universal Electoral Data Hub & Resolving 8-Level Hierarchy...
          </p>
        </div>
      ) : hasSearched && searchResult ? (
        searchResult.matches && searchResult.matches.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1 text-xs">
              <span className="font-extrabold text-slate-900 flex items-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Resolved {searchResult.matches.length} Authoritative Record(s)</span>
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                Universal Electoral Data Hub
              </span>
            </div>

            {searchResult.matches.map((item, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden hover:border-emerald-300 transition-all space-y-2.5 p-3.5 sm:p-4"
              >
                {/* Header Row with PROMINENT GET VOTER SLIP BUTTON */}
                <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-2.5 gap-2">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-8 h-8 bg-emerald-50 text-emerald-800 rounded-xl flex items-center justify-center font-black text-xs border border-emerald-200">
                      {idx + 1}
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                        <span>{item.voter.name}</span>
                        {item.voter.relativeName && (
                          <span className="text-[11px] font-normal text-slate-500">
                            (S/O, W/O: {item.voter.relativeName})
                          </span>
                        )}
                      </h3>
                      <div className="flex items-center space-x-1.5 text-[11px] text-slate-500">
                        <span>{item.voter.gender}</span>
                        <span>•</span>
                        <span>Age {item.voter.age}</span>
                        {item.voter.phone && (
                          <>
                            <span>•</span>
                            <span className="font-mono text-slate-700">{item.voter.phone}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <span className="px-2.5 py-1 bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-lg font-mono font-black text-xs">
                      {item.voter.epicNo}
                    </span>

                    {/* Prominent Get Voter Slip Action Button immediately in match header */}
                    <button
                      type="button"
                      onClick={() => setSelectedSlipVoter({ voterId: item.voter.id, epicNo: item.voter.epicNo })}
                      className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-lg text-xs flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Get Voter Slip</span>
                    </button>
                  </div>
                </div>

                {/* 8-Level Geographic Chain Breadcrumb */}
                <div className="p-2 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                  <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-wider block">
                    Authoritative Geographic Chain (Voter → India):
                  </span>
                  <div className="flex flex-wrap items-center gap-1 text-[10px]">
                    {item.resolvedChain.map((chainItem, cIdx) => (
                      <React.Fragment key={cIdx}>
                        <div className="flex items-center space-x-1 px-2 py-0.5 bg-white rounded border border-slate-200">
                          <span className="font-bold text-slate-400 uppercase text-[9px]">{chainItem.level}:</span>
                          <span className="font-extrabold text-slate-900">{chainItem.label}</span>
                        </div>
                        {cIdx < item.resolvedChain.length - 1 && (
                          <ChevronRight className="w-3 h-3 text-emerald-600 shrink-0" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                {/* Detailed Compact Grid: Booth & Jurisdiction */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                  {/* Polling Booth Card */}
                  <div className="p-2.5 bg-emerald-50/70 rounded-xl border border-emerald-200 space-y-1">
                    <div className="flex items-center space-x-1 font-extrabold text-emerald-900 text-[11px]">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Assigned Polling Booth</span>
                    </div>
                    <div>
                      <strong className="text-slate-900 font-bold block text-xs">
                        {item.booth.name}
                      </strong>
                      <span className="text-slate-600 text-[10px] block">
                        {item.booth.buildingName}
                      </span>
                    </div>
                  </div>

                  {/* Ward & AC Card */}
                  <div className="p-2.5 bg-blue-50/70 rounded-xl border border-blue-200 space-y-1">
                    <div className="flex items-center space-x-1 font-extrabold text-blue-900 text-[11px]">
                      <Landmark className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>Ward & Assembly (AC)</span>
                    </div>
                    <div className="text-[11px]">
                      <span className="text-slate-500">Ward: </span>
                      <strong className="text-slate-900 font-bold">{item.ward.name}</strong>
                    </div>
                    <div className="text-[11px]">
                      <span className="text-slate-500">AC: </span>
                      <strong className="text-slate-900 font-bold">{item.ac.name}</strong>
                    </div>
                  </div>

                  {/* PC, District & State Card */}
                  <div className="p-2.5 bg-purple-50/70 rounded-xl border border-purple-200 space-y-1">
                    <div className="flex items-center space-x-1 font-extrabold text-purple-900 text-[11px]">
                      <Globe className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                      <span>PC, District & State</span>
                    </div>
                    <div className="text-[11px]">
                      <span className="text-slate-500">PC: </span>
                      <strong className="text-slate-900 font-bold">{item.pc.name}</strong>
                    </div>
                    <div className="text-[10px] text-slate-600 flex justify-between">
                      <span>District: <strong>{item.district.name}</strong></span>
                      <span>State: <strong>{item.state.name}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Footer Action Bar */}
                <div className="flex flex-wrap items-center justify-between border-t border-slate-100 pt-2 gap-2 text-xs">
                  <div className="text-[10px] text-slate-500">
                    <span>Address: </span>
                    <strong className="text-slate-800">{item.voter.address}</strong>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(`${item.booth.buildingName}, ${item.ac.name}, ${item.state.name}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-xs flex items-center space-x-1 shadow-2xs transition-all"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Directions</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => setSelectedSlipVoter({ voterId: item.voter.id, epicNo: item.voter.epicNo })}
                      className="px-3.5 py-1 bg-slate-900 hover:bg-slate-800 text-white font-extrabold rounded-lg text-xs flex items-center space-x-1 shadow-2xs transition-all cursor-pointer"
                    >
                      <FileText className="w-3 h-3 text-emerald-400" />
                      <span>Get Voter Slip</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl text-center space-y-2 shadow-2xs">
            <div className="w-10 h-10 bg-amber-100 text-amber-800 rounded-xl flex items-center justify-center mx-auto">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-amber-950">
                No authoritative electoral record found
              </h3>
              <p className="text-xs text-amber-900 mt-0.5 max-w-md mx-auto">
                No active voter record matching the specified search parameters was found in the Universal Electoral Data Hub.
              </p>
            </div>
          </div>
        )
      ) : (
        <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-1">
          <Globe className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-xs font-bold text-slate-700">
            Ready to Search Universal Electoral Roll Data
          </h3>
          <p className="text-[11px] text-slate-500 max-w-md mx-auto">
            Enter a Voter Name or EPIC Card Number above to locate polling booth details and resolve the 8-level geographic hierarchy.
          </p>
        </div>
      )}

      {/* Voter Slip Modal */}
      {selectedSlipVoter && (
        <VoterSlipModal
          voterId={selectedSlipVoter.voterId}
          epicNo={selectedSlipVoter.epicNo}
          onClose={() => setSelectedSlipVoter(null)}
        />
      )}
    </div>
  );
}
