import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  MapPin,
  Layers,
  Compass,
  Download,
  Filter,
  Users,
  BarChart3,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Eye,
  Sliders,
  ChevronRight,
  Info,
  ShieldCheck,
  FileSpreadsheet,
  FileText,
  Flame,
  Activity,
  Building,
  Vote
} from 'lucide-react';
import electoralHubService from '../../services/electoralHubService.js';
import { fetchVoterHierarchySummary, canUserExportVoters, fetchVotersMapIntelligence } from '../../services/voterService';
import { useAuth } from '../../context/AuthContext.jsx';

export default function VoterGeographicMapExplorer({
  onApplyFilter = () => {},
  onTriggerExport = () => {},
  selectedConstituency = '',
  selectedAssembly = 'All',
  selectedBooth = 'All'
}) {
  const { role, currentUser } = useAuth();
  const userRole = role || currentUser?.role || 'super_admin';
  const authStatus = canUserExportVoters(userRole);

  // Hierarchical Filter State
  const [selectedPc, setSelectedPc] = useState('All');
  const [activeAc, setActiveAc] = useState(selectedAssembly !== 'All' ? selectedAssembly : 'All');
  const [activeWard, setActiveWard] = useState('All');
  const [activeBooth, setActiveBooth] = useState(selectedBooth !== 'All' ? selectedBooth : 'All');

  // Map Display Layers
  const [showDensityLayer, setShowDensityLayer] = useState(true);
  const [showBoothMarkers, setShowBoothMarkers] = useState(true);
  const [showBoundaries, setShowBoundaries] = useState(true);

  // Interactive Hover & Inspection
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [selectedBoothInfo, setSelectedBoothInfo] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Live Hierarchy & Map Intelligence Data
  const [hierarchyData, setHierarchyData] = useState(null);
  const [mapIntelligence, setMapIntelligence] = useState(null);
  const [liveSummary, setLiveSummary] = useState(null);
  const [boothCoordsData, setBoothCoordsData] = useState([]);
  const [pcsOptions, setPcsOptions] = useState([]);
  const [acsOptions, setAcsOptions] = useState([]);
  const [wardsOptions, setWardsOptions] = useState([]);
  const [loadingMapData, setLoadingMapData] = useState(false);

  // Load Hierarchy & Live GIS Map Intelligence Meta
  useEffect(() => {
    loadHierarchyAndMapData();
  }, [selectedPc, selectedConstituency, activeAc]);

  // Real-time synchronization when voters are bulk ingested or saved
  useEffect(() => {
    const handleVotersUpdated = () => {
      loadHierarchyAndMapData();
    };
    window.addEventListener('voters_updated', handleVotersUpdated);
    return () => window.removeEventListener('voters_updated', handleVotersUpdated);
  }, [selectedPc, selectedConstituency, activeAc]);

  const loadHierarchyAndMapData = async () => {
    setLoadingMapData(true);
    try {
      const effectiveConstituency =
        selectedPc && selectedPc !== 'All'
          ? selectedPc
          : (selectedConstituency || '');

      const [hier, mapData, heatmapRes, coordsRes] = await Promise.all([
        fetchVoterHierarchySummary(effectiveConstituency).catch(() => null),
        fetchVotersMapIntelligence({
          constituency: effectiveConstituency,
          pc: selectedPc !== 'All' ? selectedPc : '',
          ac: activeAc
        }).catch(() => null),
        electoralHubService.getDistrictsHeatmap().catch(() => null),
        electoralHubService.getBoothCoordinates({ limit: 500 }).catch(() => null)
      ]);

      if (hier) {
        setHierarchyData(hier);
      }
      if (mapData) {
        setMapIntelligence(mapData);
      }
      if (heatmapRes?.summary) {
        setLiveSummary(heatmapRes.summary);
      }
      if (Array.isArray(coordsRes?.booths)) {
        setBoothCoordsData(coordsRes.booths);
      }

      // Derive PC, AC, and Ward lists dynamically from authoritative PostgreSQL data
      const acsFromHier = Array.isArray(hier?.assemblies) ? hier.assemblies : [];
      const acsFromHeatmap = Array.isArray(heatmapRes?.districts)
        ? heatmapRes.districts.flatMap((d) =>
            (d.assemblySegments || []).map((seg) => ({
              name: seg.name,
              code: seg.code || seg.acCode,
              pcName: seg.pcName || d.pcName || '',
              electors: seg.electors,
              booths: seg.booths
            }))
          )
        : [];
      const acsFromMap = Array.isArray(mapData?.booths)
        ? Array.from(
            new Set(mapData.booths.map((b) => b.ac).filter(Boolean))
          ).map((name) => ({ name }))
        : [];

      const mergedAcsMap = new Map();
      [...acsFromHeatmap, ...acsFromHier, ...acsFromMap].forEach((item) => {
        const name = item?.name || item?.assembly_name;
        if (!name) return;
        if (!mergedAcsMap.has(name)) {
          mergedAcsMap.set(name, {
            id: item.code || name,
            name,
            code: item.code || '',
            pcName: item.pcName || ''
          });
        }
      });
      setAcsOptions(Array.from(mergedAcsMap.values()));

      const pcSet = new Set();
      if (hier?.parliamentaryConstituency) pcSet.add(hier.parliamentaryConstituency);
      if (heatmapRes?.scopeName && heatmapRes?.scopeLevel === 'PC') pcSet.add(heatmapRes.scopeName);
      acsFromHeatmap.forEach((a) => {
        if (a.pcName) pcSet.add(a.pcName);
      });
      setPcsOptions(Array.from(pcSet));

      const wardSet = new Set();
      if (Array.isArray(mapData?.wards)) {
        mapData.wards.forEach((w) => {
          if (w?.name) wardSet.add(w.name);
        });
      }
      if (Array.isArray(mapData?.booths)) {
        mapData.booths.forEach((b) => {
          if (b?.ward) wardSet.add(b.ward);
        });
      }
      setWardsOptions(Array.from(wardSet));
    } catch (e) {
      console.warn('Hierarchy/Map fetch error:', e);
    } finally {
      setLoadingMapData(false);
    }
  };

  // Synchronize incoming props
  useEffect(() => {
    if (selectedAssembly && selectedAssembly !== 'All') {
      setActiveAc(selectedAssembly);
    }
  }, [selectedAssembly]);

  // Filtered District matching the active selection (polygons unavailable in PostgreSQL currently)
  const districts = useMemo(() => [], []);
  const currentDistrict = useMemo(() => {
    if (activeAc === 'All') return null;
    return acsOptions.find(
      (a) =>
        a.name.toLowerCase().includes(activeAc.toLowerCase()) ||
        activeAc.toLowerCase().includes(a.name.toLowerCase()) ||
        (a.code && a.code.toLowerCase().includes(activeAc.toLowerCase()))
    ) || null;
  }, [acsOptions, activeAc]);

  // Polling Booths dataset for the map (Live PostgreSQL Priority)
  const activeBoothsList = useMemo(() => {
    const rawBooths = mapIntelligence?.booths?.length
      ? mapIntelligence.booths
      : boothCoordsData;

    if (!rawBooths || rawBooths.length === 0) return [];

    // Filter by selected Ward/AC if needed
    const filtered = rawBooths.filter((b) => {
      if (activeAc !== 'All') {
        const bAc = (b.ac || b.acName || '').toLowerCase();
        if (bAc && !bAc.includes(activeAc.toLowerCase()) && !activeAc.toLowerCase().includes(bAc)) {
          return false;
        }
      }
      if (activeWard !== 'All') {
        const bWard = (b.ward || b.wardName || '').toLowerCase();
        if (bWard && bWard !== activeWard.toLowerCase()) return false;
      }
      return true;
    });

    // Compute dynamic lat/lng projection bounding box when x/y not supplied
    let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180, validCoords = 0;
    filtered.forEach((b) => {
      const lat = Number(b.latitude);
      const lng = Number(b.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        validCoords++;
      }
    });
    const latSpan = maxLat > minLat ? maxLat - minLat : 0.05;
    const lngSpan = maxLng > minLng ? maxLng - minLng : 0.05;

    return filtered.map((b, idx) => {
      const lat = Number(b.latitude);
      const lng = Number(b.longitude);
      const hasGps = Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0;
      const projX = b.x || (hasGps && validCoords > 0 ? Math.round(60 + ((lng - minLng) / lngSpan) * 420) : 80 + ((idx * 67) % 380));
      const projY = b.y || (hasGps && validCoords > 0 ? Math.round(60 + ((maxLat - lat) / latSpan) * 380) : 80 + ((idx * 53) % 380));

      return {
        id: b.id || `BOOTH-${b.number || b.boothNumber}`,
        number: b.number || b.boothNumber,
        name: b.name || b.boothName || `Booth #${b.number || b.boothNumber}`,
        ac: b.ac || b.acName || '',
        ward: b.ward || b.wardName || '',
        x: projX,
        y: projY,
        voters: b.registeredVoters ?? b.totalElectors ?? b.totalVoters ?? null,
        totalElectors: b.totalElectors ?? b.totalVoters ?? null,
        supporters: b.supporters ?? 0,
        undecided: b.undecided ?? 0,
        opposition: b.opposition ?? 0,
        status: b.isSensitive ? 'Sensitive' : (b.isModel || b.isModelBooth ? 'Model' : 'Normal'),
        latitude: hasGps ? lat : null,
        longitude: hasGps ? lng : null
      };
    });
  }, [mapIntelligence, boothCoordsData, activeAc, activeWard]);

  // Aggregate stats based on active authoritative data
  const boundaryStats = useMemo(() => {
    const scopeTitle =
      activeAc !== 'All'
        ? activeAc
        : (selectedPc !== 'All' ? selectedPc : (liveSummary?.scopeName || selectedConstituency || hierarchyData?.constituencyName || 'Authorized Scope'));

    return {
      name: scopeTitle,
      code: currentDistrict?.code || liveSummary?.scopeLevel || '',
      type: activeAc !== 'All' ? 'Assembly Constituency' : (selectedPc !== 'All' ? 'Parliamentary Constituency' : 'Electoral Scope'),
      totalElectors: liveSummary?.masterReportedElectors ?? liveSummary?.totalElectors ?? hierarchyData?.totalVoters ?? mapIntelligence?.summary?.totalElectors ?? null,
      ingestedVoters: liveSummary?.ingestedVoterRecords ?? hierarchyData?.totalVoters ?? mapIntelligence?.summary?.registeredDbVoters ?? null,
      areaSqKm: null,
      densityPerKm: null,
      densityTier: 'Area Unavailable',
      turnoutLikelihood: null,
      totalBooths: activeBoothsList.length || liveSummary?.ingestedBoothRecords || hierarchyData?.totalBooths || mapIntelligence?.summary?.totalStations || null,
      polygonBoundariesCount: liveSummary?.gisCoverage?.polygonBoundariesCount ?? 0,
      gpsBoothsCount: activeBoothsList.filter((b) => b.latitude != null && b.longitude != null).length
    };
  }, [currentDistrict, activeAc, selectedPc, selectedConstituency, hierarchyData, mapIntelligence, liveSummary, activeBoothsList]);

  // Helper for polygon SVG path
  const getPolygonPath = (coords) => {
    if (!coords || coords.length === 0) return '';
    return coords.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0]} ${pt[1]}`).join(' ') + ' Z';
  };

  // Color generator for density tier
  const getDensityFillColor = (tier, isHovered, isSelected) => {
    if (isSelected) return 'rgba(99, 102, 241, 0.45)'; // Indigo
    if (isHovered) return 'rgba(79, 70, 229, 0.35)';

    switch (tier) {
      case 'Very High':
        return 'rgba(239, 68, 68, 0.28)'; // Rose Red
      case 'High':
        return 'rgba(249, 115, 22, 0.25)'; // Amber Orange
      case 'Medium':
        return 'rgba(59, 130, 246, 0.22)'; // Blue
      case 'Low-Medium':
      case 'Low':
        return 'rgba(16, 185, 129, 0.20)'; // Emerald
      default:
        return 'rgba(148, 163, 184, 0.2)';
    }
  };

  const getDensityStrokeColor = (tier, isHovered, isSelected) => {
    if (isSelected) return '#4f46e5'; // Indigo 600
    if (isHovered) return '#6366f1'; // Indigo 500

    switch (tier) {
      case 'Very High':
        return '#dc2626';
      case 'High':
        return '#ea580c';
      case 'Medium':
        return '#2563eb';
      default:
        return '#059669';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col space-y-4">
      {/* Top Interactive Hierarchy & Control Header */}
      <div className="p-4 bg-slate-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 bg-indigo-500/30 border border-indigo-400/40 text-indigo-300 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
              <Compass className="w-3 h-3" />
              Geographic Electorate GIS
            </span>
            <span className="text-xs text-slate-400">• Real-Time Boundary Density Mapping</span>
          </div>
          <h2 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
            <span>Constituency Boundary & Electorate Density Explorer</span>
          </h2>
        </div>

        {/* Action Trigger for Bulk Export */}
        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => onTriggerExport({
              granularity: activeBooth !== 'All' ? 'BOOTH' : activeAc !== 'All' ? 'AC' : 'PC',
              pc: selectedPc,
              ac: activeAc !== 'All' ? activeAc : '',
              booth: activeBooth !== 'All' ? activeBooth : ''
            })}
            className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center space-x-1.5 transition-all cursor-pointer hover:shadow-emerald-500/25"
            title="Bulk Export filtered voters for this region"
          >
            <Download className="w-4 h-4" />
            <span>
              Export {activeBooth !== 'All' ? 'Booth' : activeAc !== 'All' ? 'AC' : 'PC'} Roll
            </span>
          </button>
        </div>
      </div>

      {/* Hierarchical Filter Dropdowns Bar */}
      <div className="px-4 pt-1 pb-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 border-b border-slate-200">
        {/* 1. Parliamentary Constituency (PC) */}
        <div>
          <label className="text-[11px] font-bold text-slate-700 block mb-1 flex items-center gap-1">
            <Compass className="w-3.5 h-3.5 text-indigo-600" />
            <span>1. Parliamentary Constituency (PC)</span>
          </label>
          <select
            value={selectedPc}
            onChange={(e) => {
              const pcVal = e.target.value;
              setSelectedPc(pcVal);
              setActiveAc('All');
              setActiveWard('All');
              setActiveBooth('All');
              onApplyFilter({ constituency: pcVal !== 'All' ? pcVal : selectedConstituency, ac: 'All', ward: 'All', booth: 'All' });
            }}
            className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="All">All Authorized Constituencies</option>
            {pcsOptions.map((pcName) => (
              <option key={pcName} value={pcName}>
                {pcName}
              </option>
            ))}
          </select>
        </div>

        {/* 2. Assembly Constituency (AC) */}
        <div>
          <label className="text-[11px] font-bold text-slate-700 block mb-1 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-blue-600" />
            <span>2. Assembly Constituency (AC)</span>
          </label>
          <select
            value={activeAc}
            onChange={(e) => {
              const val = e.target.value;
              setActiveAc(val);
              setActiveWard('All');
              setActiveBooth('All');
              onApplyFilter({
                constituency: selectedPc !== 'All' ? selectedPc : selectedConstituency,
                ac: val !== 'All' ? val : 'All',
                ward: 'All',
                booth: 'All'
              });
            }}
            className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="All">All Assembly Segments ({acsOptions.length} ACs)</option>
            {acsOptions.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}{d.code ? ` (${d.code})` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Ward */}
        <div>
          <label className="text-[11px] font-bold text-slate-700 block mb-1 flex items-center gap-1">
            <Building className="w-3.5 h-3.5 text-slate-600" />
            <span>3. Municipal / Electoral Ward</span>
          </label>
          <select
            value={activeWard}
            onChange={(e) => {
              const val = e.target.value;
              setActiveWard(val);
              onApplyFilter({
                constituency: selectedPc !== 'All' ? selectedPc : selectedConstituency,
                ac: activeAc,
                ward: val !== 'All' ? val : 'All',
                booth: activeBooth
              });
            }}
            className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="All">All Wards ({wardsOptions.length})</option>
            {wardsOptions.map((wName) => (
              <option key={wName} value={wName}>
                {wName}
              </option>
            ))}
          </select>
        </div>

        {/* 4. Polling Booth */}
        <div>
          <label className="text-[11px] font-bold text-slate-700 block mb-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-purple-600" />
            <span>4. Polling Booth</span>
          </label>
          <select
            value={activeBooth}
            onChange={(e) => {
              const val = e.target.value;
              setActiveBooth(val);
              onApplyFilter({
                constituency: selectedPc !== 'All' ? selectedPc : selectedConstituency,
                ac: activeAc,
                ward: activeWard,
                booth: val !== 'All' ? val : 'All'
              });
            }}
            className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="All">All Polling Booths ({activeBoothsList.length} mapped)</option>
            {activeBoothsList.map((b) => (
              <option key={b.id} value={b.name}>
                {b.name}{b.voters != null ? ` (${b.voters.toLocaleString()} electors)` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Breadcrumb Hierarchy Summary */}
      <div className="px-4 py-1.5 flex items-center justify-between text-xs text-slate-600 border-b border-slate-100">
        <div className="flex items-center space-x-1.5 overflow-x-auto">
          <span className="font-bold text-slate-900">{selectedPc === 'All' ? boundaryStats.name : selectedPc}</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className={activeAc !== 'All' ? 'font-bold text-indigo-700' : 'text-slate-500'}>
            {activeAc === 'All' ? `All ${acsOptions.length} AC Segments` : activeAc}
          </span>
          {activeWard !== 'All' && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-bold text-slate-800">{activeWard}</span>
            </>
          )}
          {activeBooth !== 'All' && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-bold text-purple-700">{activeBooth}</span>
            </>
          )}
        </div>

        {(activeAc !== 'All' || activeWard !== 'All' || activeBooth !== 'All') && (
          <button
            onClick={() => {
              setActiveAc('All');
              setActiveWard('All');
              setActiveBooth('All');
              setSelectedDistrict(null);
              onApplyFilter({ constituency: selectedPc !== 'All' ? selectedPc : selectedConstituency, ac: 'All', ward: 'All', booth: 'All' });
            }}
            className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Hierarchy
          </button>
        )}
      </div>

      {/* Main Map Viewport & Telemetry Panel */}
      <div className="px-4 pb-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Map Canvas (7 cols on lg) */}
        <div className="lg:col-span-8 bg-slate-950 rounded-2xl border border-slate-800 relative overflow-hidden flex flex-col min-h-[460px]">
          {/* Map Layer Toolbar */}
          <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 bg-slate-900/90 backdrop-blur-xs p-1.5 rounded-xl border border-slate-700/80 text-[11px] text-white">
            <button
              onClick={() => setShowDensityLayer(!showDensityLayer)}
              className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer ${
                showDensityLayer ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Flame className="w-3 h-3 text-amber-400" />
              Density Heat
            </button>
            <button
              onClick={() => setShowBoothMarkers(!showBoothMarkers)}
              className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer ${
                showBoothMarkers ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <MapPin className="w-3 h-3 text-purple-400" />
              Booth Pins
            </button>
            <button
              onClick={() => setShowBoundaries(!showBoundaries)}
              className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer ${
                showBoundaries ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3 h-3 text-blue-400" />
              Boundaries
            </button>
          </div>

          {/* Zoom Controls */}
          <div className="absolute top-3 right-3 z-20 flex flex-col gap-1 bg-slate-900/90 backdrop-blur-xs p-1 rounded-xl border border-slate-700 text-white">
            <button
              onClick={() => setZoomLevel((z) => Math.min(z + 0.2, 2.2))}
              className="p-1.5 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoomLevel((z) => Math.max(z - 0.2, 0.8))}
              className="p-1.5 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoomLevel(1)}
              className="p-1.5 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Reset Zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* SVG Map Container */}
          <div className="flex-1 flex items-center justify-center p-4 relative overflow-hidden">
            <svg
              viewBox="0 0 540 540"
              className="w-full h-full max-h-[480px] transition-transform duration-300"
              style={{ transform: `scale(${zoomLevel})` }}
            >
              {/* Background Grid Pattern */}
              <defs>
                <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(255, 255, 255, 0.04)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />

              {/* Assembly Constituency Boundaries Polygons */}
              {showBoundaries &&
                districts.map((district) => {
                  const isHovered = hoveredDistrict?.id === district.id;
                  const isSelected = activeAc.includes(district.name) || (selectedDistrict && selectedDistrict.id === district.id);
                  const fillColor = getDensityFillColor(district.densityTier, isHovered, isSelected);
                  const strokeColor = getDensityStrokeColor(district.densityTier, isHovered, isSelected);

                  return (
                    <g key={district.id} className="cursor-pointer">
                      <path
                        d={getPolygonPath(district.geoPolygon)}
                        fill={showDensityLayer ? fillColor : 'rgba(30, 41, 59, 0.5)'}
                        stroke={strokeColor}
                        strokeWidth={isSelected ? 3.5 : isHovered ? 2.5 : 1.5}
                        strokeDasharray={isSelected ? 'none' : 'none'}
                        className="transition-all duration-200"
                        onMouseEnter={() => setHoveredDistrict(district)}
                        onMouseLeave={() => setHoveredDistrict(null)}
                        onClick={() => {
                          setSelectedDistrict(district);
                          setActiveAc(district.name);
                          onApplyFilter({
                            constituency: selectedPc !== 'All' ? selectedPc : selectedConstituency,
                            ac: district.name,
                            ward: 'All',
                            booth: 'All'
                          });
                        }}
                      />

                      {/* District Centroid Label */}
                      <text
                        x={district.centroid[0]}
                        y={district.centroid[1]}
                        textAnchor="middle"
                        className="text-[11px] font-black fill-white pointer-events-none drop-shadow-md select-none"
                      >
                        {district.name}
                      </text>
                      <text
                        x={district.centroid[0]}
                        y={district.centroid[1] + 13}
                        textAnchor="middle"
                        className="text-[9px] font-mono font-bold fill-indigo-300 pointer-events-none select-none"
                      >
                        {district.code}
                      </text>
                    </g>
                  );
                })}

              {/* Honest No Polygon Boundaries Overlay when 0 GeoJSON/Polygon geometries exist in DB */}
              {districts.length === 0 && (
                <text
                  x="270"
                  y="38"
                  textAnchor="middle"
                  className="text-[10px] font-mono font-bold fill-slate-400 pointer-events-none select-none"
                >
                  {activeBoothsList.length > 0
                    ? `0 Polygon Boundaries in DB • Plotting ${boundaryStats.gpsBoothsCount} Real GPS Booth Pins`
                    : (loadingMapData ? 'Loading geospatial booth coordinates...' : 'No Booth Coordinates Available in Current Scope')}
                </text>
              )}

              {/* Polling Booth Markers */}
              {showBoothMarkers &&
                activeBoothsList.map((booth) => {
                  const isSelected = activeBooth === booth.name;
                  return (
                    <g
                      key={booth.id}
                      transform={`translate(${booth.x}, ${booth.y})`}
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedBoothInfo(booth);
                        setActiveBooth(booth.name);
                        onApplyFilter({
                          constituency: selectedPc !== 'All' ? selectedPc : selectedConstituency,
                          ac: activeAc,
                          ward: booth.ward,
                          booth: booth.name
                        });
                      }}
                    >
                      {/* Pulse Ring if Selected */}
                      {isSelected && (
                        <circle r="14" fill="none" stroke="#a855f7" strokeWidth="2" className="animate-ping opacity-75" />
                      )}

                      {/* Main Marker Pin */}
                      <circle
                        r={isSelected ? 7 : 5}
                        fill={booth.status === 'Sensitive' ? '#f59e0b' : booth.status === 'Model' ? '#10b981' : '#a855f7'}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        className="transition-transform group-hover:scale-125"
                      />

                      {/* Hover Tooltip in SVG */}
                      <title>{`${booth.name}\nElectors: ${booth.voters ?? 'Unavailable'}\n${booth.latitude != null ? `GPS: ${Number(booth.latitude).toFixed(4)}, ${Number(booth.longitude).toFixed(4)}` : 'GPS: Not recorded'}`}</title>
                    </g>
                  );
                })}
            </svg>
          </div>

          {/* Honest Booth Point Legend Bar */}
          <div className="px-4 py-2 bg-slate-900/90 border-t border-slate-800 flex flex-wrap items-center justify-between text-[11px] text-slate-300 gap-2">
            <div className="flex items-center space-x-3">
              <span className="font-bold text-white text-[10px] uppercase">Booth Markers:</span>
              <div className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block" />
                <span className="text-slate-300">Standard Booth</span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                <span className="text-slate-300">Sensitive Booth</span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                <span className="text-slate-300">Model Booth</span>
              </div>
            </div>

            <span className="text-slate-400 font-mono text-[10px]">
              Polygon boundaries: 0 in DB (Area N/A)
            </span>
          </div>
        </div>

        {/* Live Boundary Telemetry & Export Panel */}
        <div className="lg:col-span-4 space-y-4">
          {/* Active Boundary Overview Card */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Active Geographic Focus
                </span>
                <h3 className="text-base font-black text-slate-900 mt-0.5">
                  {boundaryStats.name}
                </h3>
                <span className="text-xs font-semibold text-indigo-700">
                  {[boundaryStats.code, boundaryStats.type].filter(Boolean).join(' • ')}
                </span>
              </div>
              <span className="px-2 py-1 bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg">
                {boundaryStats.polygonBoundariesCount} Polygons
              </span>
            </div>

            {/* Metric Grid */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Electorate</span>
                <p className="text-base font-black text-slate-900 font-mono mt-0.5">
                  {boundaryStats.totalElectors != null
                    ? Number(boundaryStats.totalElectors).toLocaleString()
                    : 'Unavailable'}
                </p>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Voter Density</span>
                <p className="text-xs font-bold text-slate-500 font-mono mt-1">
                  {boundaryStats.densityPerKm != null ? `${Number(boundaryStats.densityPerKm).toLocaleString()} /km²` : 'Unavailable (No Area)'}
                </p>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Polling Stations</span>
                <p className="text-base font-black text-purple-600 font-mono mt-0.5">
                  {boundaryStats.totalBooths != null ? `${Number(boundaryStats.totalBooths).toLocaleString()} Booths` : 'Unavailable'}
                </p>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Ingested Voters</span>
                <p className="text-base font-black text-emerald-600 font-mono mt-0.5">
                  {boundaryStats.ingestedVoters != null ? Number(boundaryStats.ingestedVoters).toLocaleString() : 'Unavailable'}
                </p>
              </div>
            </div>

            {/* Selected Booth / GPS Details */}
            <div className="pt-2 border-t border-slate-200 space-y-1 text-xs">
              <div className="flex items-center justify-between font-bold text-slate-700">
                <span>GIS GPS Booth Pins</span>
                <span className="text-indigo-600 font-mono">{boundaryStats.gpsBoothsCount} mapped</span>
              </div>
              {selectedBoothInfo ? (
                <p className="text-[11px] text-slate-600">
                  Selected: <strong>{selectedBoothInfo.name}</strong> • Electors: {selectedBoothInfo.voters ?? 'Unavailable'}
                </p>
              ) : (
                <p className="text-[11px] text-slate-500">
                  Click any GPS booth pin on the map to inspect station roll metrics.
                </p>
              )}
            </div>
          </div>

          {/* Quick Offline Roll Exporter Box */}
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white p-4 rounded-2xl border border-indigo-800 shadow-md space-y-3">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 bg-indigo-500/30 text-indigo-300 rounded-xl">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-indigo-200">
                  Offline Field Pack Exporter
                </h4>
                <p className="text-xs text-slate-300">
                  Bulk download for canvassers and BLA agents
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={() => onTriggerExport({
                  granularity: activeBooth !== 'All' ? 'BOOTH' : activeAc !== 'All' ? 'AC' : 'PC',
                  pc: selectedPc,
                  ac: activeAc !== 'All' ? activeAc : '',
                  booth: activeBooth !== 'All' ? activeBooth : '',
                  format: 'xlsx'
                })}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-2 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Export Active Boundary as Excel (.xlsx)</span>
              </button>

              <button
                onClick={() => onTriggerExport({
                  granularity: activeBooth !== 'All' ? 'BOOTH' : activeAc !== 'All' ? 'AC' : 'PC',
                  pc: selectedPc,
                  ac: activeAc !== 'All' ? activeAc : '',
                  booth: activeBooth !== 'All' ? activeBooth : '',
                  format: 'csv'
                })}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 flex items-center justify-center space-x-2 transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4 text-blue-400" />
                <span>Export Active Boundary as CSV (.csv)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
