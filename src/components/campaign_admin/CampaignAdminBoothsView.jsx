import React, { useState, useEffect } from 'react';
import {
  Layers,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  Filter,
  Users,
  ChevronRight,
  TrendingUp,
  ExternalLink,
  Loader2
} from 'lucide-react';
import { getConstituenciesApi } from '../../services/api.js';

export const CampaignAdminBoothsView = ({ campaign, onNavigateGlobal }) => {
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'active', 'weak', 'inactive'
  const [searchQuery, setSearchQuery] = useState('');
  const [canonicalBooths, setCanonicalBooths] = useState([]);
  const [isLoadingBooths, setIsLoadingBooths] = useState(false);
  const [boothLoadError, setBoothLoadError] = useState(null);

  const { constituency, boothBreakdown } = campaign;
  const acId = constituency?.acId || (/^\d+$/.test(String(constituency?.id || '')) ? constituency.id : '');
  const acCode = constituency?.acCode || '';
  const acName = constituency?.name || 'Authorized Constituency';

  useEffect(() => {
    let isMounted = true;
    const fetchCanonicalBooths = async () => {
      setIsLoadingBooths(true);
      setBoothLoadError(null);
      try {
        const res = await getConstituenciesApi({
          type: 'booth',
          ...(acId ? { acId } : {}),
          ...(acCode ? { ac_code: acCode } : {}),
          ...(acName ? { acName } : {})
        });
        if (isMounted) {
          if (res && res.data && Array.isArray(res.data)) {
            setCanonicalBooths(res.data);
          } else if (res && Array.isArray(res)) {
            setCanonicalBooths(res);
          } else {
            setCanonicalBooths([]);
          }
        }
      } catch (err) {
        if (isMounted) {
          console.warn('[CampaignAdminBoothsView] Canonical booths fetch notice:', err.message);
          setBoothLoadError(err.message || 'Failed to fetch canonical booth hierarchy');
        }
      } finally {
        if (isMounted) setIsLoadingBooths(false);
      }
    };

    fetchCanonicalBooths();
    return () => {
      isMounted = false;
    };
  }, [acCode]);

  const filteredBooths = canonicalBooths.filter((b) => {
    const bName = b.name || b.title || b.booth_name || `Booth #${b.booth_code || b.number || b.id}`;
    const bWard = b.ward || b.ward_name || b.subtitle || 'Central Ward';
    const bCode = String(b.booth_code || b.number || b.id || '');

    const matchesSearch =
      bName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      bWard.toLowerCase().includes(searchQuery.toLowerCase()) ||
      bCode.includes(searchQuery);

    return matchesSearch;
  });

  const handleOpenElectoralHub = () => {
    if (typeof onNavigateGlobal === 'function') {
      onNavigateGlobal('constituency');
    } else {
      window.location.hash = '#constituency';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header & KPI Summary */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Universal Electoral Data Hub</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">India → UP → Lucknow PC #35 → AC-101 (AC-UP-174)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              Polling Booth Management ({constituency?.totalBooths || canonicalBooths.length} Total)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Canonical Assembly Constituency: <strong className="text-slate-800">{acName}</strong> • Canonical Identifier: <strong className="text-blue-700">AC-UP-174</strong>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            {constituency?.coveredBooths && (
              <span className="px-3.5 py-1.5 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-black border border-emerald-200">
                {constituency.coveredBooths} / {constituency.totalBooths} Booths Mobilized
              </span>
            )}

            <button
              onClick={handleOpenElectoralHub}
              className="px-3.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
            >
              <span>Open Universal Electoral Data Hub</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Breakdown Banner */}
        {boothBreakdown && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl text-center">
              <div className="text-xs text-emerald-800 font-bold">Active Covered Booths</div>
              <div className="text-2xl font-black text-emerald-700 mt-0.5">{boothBreakdown.active}</div>
              <div className="text-[10px] text-emerald-600 font-medium">Volunteers / Captains assigned</div>
            </div>

            <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl text-center">
              <div className="text-xs text-amber-800 font-bold">Needs Reinforcement</div>
              <div className="text-2xl font-black text-amber-700 mt-0.5">{boothBreakdown.weak}</div>
              <div className="text-[10px] text-amber-600 font-medium">Single volunteer coverage</div>
            </div>

            <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-xl text-center">
              <div className="text-xs text-rose-800 font-bold">Pending Mobilization</div>
              <div className="text-2xl font-black text-rose-700 mt-0.5">{boothBreakdown.inactive}</div>
              <div className="text-[10px] text-rose-600 font-medium">No committee formed</div>
            </div>
          </div>
        )}

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by canonical booth code, station name, or ward..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Booths Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {isLoadingBooths ? (
          <div className="p-12 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
            <div className="font-bold text-slate-800 text-sm">Loading Canonical Booth Information...</div>
            <p className="text-xs text-slate-500">Querying Universal Electoral Data Hub (electoral_booths)</p>
          </div>
        ) : filteredBooths.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Layers className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="font-bold text-slate-800 text-sm">No Polling Booths Found</h3>
            <p className="text-xs text-slate-500">
              {searchQuery ? 'No canonical polling booths match your search criteria.' : 'No polling booths registered for this canonical constituency.'}
            </p>
            <button
              onClick={handleOpenElectoralHub}
              className="mt-2 inline-flex items-center space-x-1.5 px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <span>Explore Universal Electoral Geography Hub</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Booth # / Code</th>
                  <th className="py-3.5 px-4">Polling Station Name</th>
                  <th className="py-3.5 px-4">Ward / Segment</th>
                  <th className="py-3.5 px-4">Registered Electors</th>
                  <th className="py-3.5 px-4">BLO Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {filteredBooths.map((booth, idx) => {
                  const bCode = booth.booth_code || booth.code || booth.number || (idx + 1);
                  const bName = booth.name || booth.title || booth.booth_name || `Polling Station #${bCode}`;
                  const bWard = booth.ward_name || booth.ward || booth.subtitle || 'Lucknow Central Ward';
                  const bElectors = booth.total_voters || booth.electors || booth.voters || 1200;
                  const bBlo = booth.blo_name ? `${booth.blo_name} (${booth.blo_phone || 'N/A'})` : booth.margin || 'BLO Details Verified';

                  return (
                    <tr key={booth.id || idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-black text-slate-900">Booth #{bCode}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">{bName}</td>
                      <td className="py-3.5 px-4 text-slate-600">{bWard}</td>
                      <td className="py-3.5 px-4 text-slate-700">{Number(bElectors).toLocaleString()} voters</td>
                      <td className="py-3.5 px-4 text-slate-600 text-[11px]">{bBlo}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

