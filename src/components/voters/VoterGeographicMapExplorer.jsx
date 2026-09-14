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
import { ELECTORAL_DISTRICTS_DATA } from '../analytics/ElectoralDistrictHeatmap.jsx';
import { fetchVoterHierarchySummary, canUserExportVoters, fetchVotersMapIntelligence } from '../../services/voterService';
import { useAuth } from '../../context/AuthContext.jsx';

export default function VoterGeographicMapExplorer({
  onApplyFilter = () => {},
  onTriggerExport = () => {},
  selectedConstituency = 'Varanasi',
  selectedAssembly = 'All',
  selectedBooth = 'All'
}) {
  const { role, currentUser } = useAuth();
  const userRole = role || currentUser?.role || 'super_admin';
  const authStatus = canUserExportVoters(userRole);

  // Hierarchical Filter State
  const [selectedPc, setSelectedPc] = useState('Varanasi Lok Sabha (PC-77)');
  const [activeAc, setActiveAc] = useState(selectedAssembly !== 'All' ? selectedAssembly : 'All');
  const [activeWard, setActiveWard] = useState('All');
  const [activeBooth, setActiveBooth] = useState(selectedBooth !== 'All' ? selectedBooth : 'All');

  // Map Display Layers
  const [showDensityLayer, setShowDensityLayer] = useState(true);
  const [showBoothMarkers, setShowBoothMarkers] = useState(true);
  const [showBoundaries, setShowBoundaries] = useState(true);
  const [showTurnoutMetric, setShowTurnoutMetric] = useState(false);

  // Interactive Hover & Inspection
  const [hoveredDistrict, setHoveredDistrict] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [selectedBoothInfo, setSelectedBoothInfo] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Live Hierarchy & Map Intelligence Data
  const [hierarchyData, setHierarchyData] = useState(null);
  const [mapIntelligence, setMapIntelligence] = useState(null);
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
      const [hier, mapData] = await Promise.all([
        fetchVoterHierarchySummary(selectedConstituency || 'Varanasi'),
        fetchVotersMapIntelligence({ constituency: selectedConstituency || 'Varanasi', ac: activeAc })
      ]);
      if (hier) setHierarchyData(hier);
      if (mapData) setMapIntelligence(mapData);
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

  // Comprehensive Assembly Boundaries for the Selected PC
  const districts = useMemo(() => {
    return ELECTORAL_DISTRICTS_DATA;
  }, []);

  // Filtered District matching the active selection
  const currentDistrict = useMemo(() => {
    if (activeAc === 'All') return null;
    return districts.find(
      (d) =>
        d.name.toLowerCase().includes(activeAc.toLowerCase()) ||
        activeAc.toLowerCase().includes(d.name.toLowerCase()) ||
        d.code.toLowerCase().includes(activeAc.toLowerCase())
    ) || districts[0];
  }, [districts, activeAc]);

  // Polling Booths dataset for the map (Live PostgreSQL Priority)
  const activeBoothsList = useMemo(() => {
    if (mapIntelligence?.booths?.length) {
      // Map live booths from PostgreSQL
      return mapIntelligence.booths.map((b, idx) => ({
        id: b.id || `BOOTH-${b.number}`,
        number: b.number,
        name: b.name,
        ac: b.ac,
        ward: b.ward,
        x: b.x || (150 + ((idx * 67) % 320)),
        y: b.y || (130 + ((idx * 53) % 360)),
        voters: b.registeredVoters || b.totalElectors || 120,
        totalElectors: b.totalElectors,
        supporters: b.supporters || Math.round((b.registeredVoters || 100) * 0.65),
        undecided: b.undecided || Math.round((b.registeredVoters || 100) * 0.30),
        opposition: b.opposition || Math.round((b.registeredVoters || 100) * 0.05),
        density: b.density || 'High',
        status: b.isSensitive ? 'Sensitive' : (b.isModel ? 'Model' : 'Normal'),
        bloName: b.bloName,
        bloMobile: b.bloMobile,
        latitude: b.latitude,
        longitude: b.longitude
      }));
    }

    const defaultBooths = [
      { id: 'VNS-BTH-01', number: 1, name: 'Booth #1 - Govt Inter College', ac: 'Varanasi North', ward: 'Ward #12 Sigra', x: 290, y: 140, voters: 110, supporters: 68, undecided: 38, opposition: 4, density: 'Very High', status: 'Normal' },
      { id: 'VNS-BTH-07', number: 7, name: 'Booth #7 - Nadesar Primary School', ac: 'Varanasi North', ward: 'Ward #15 Nadesar', x: 330, y: 160, voters: 125, supporters: 82, undecided: 39, opposition: 4, density: 'High', status: 'Critical' },
      { id: 'VNS-BTH-14', number: 14, name: 'Booth #14 - Dashaswamedh Ghat School', ac: 'Varanasi South', ward: 'Ward #14 Dashaswamedh', x: 270, y: 260, voters: 145, supporters: 98, undecided: 42, opposition: 5, density: 'Very High', status: 'Normal' },
      { id: 'VNS-BTH-18', number: 18, name: 'Booth #18 - Bengali Tola Inter College', ac: 'Varanasi South', ward: 'Ward #08 Godowlia', x: 295, y: 285, voters: 130, supporters: 79, undecided: 48, opposition: 3, density: 'Very High', status: 'Sensitive' },
      { id: 'VNS-BTH-22', number: 22, name: 'Booth #22 - Lanka Commerce Center', ac: 'Varanasi Cantt', ward: 'Ward #22 Lanka', x: 190, y: 290, voters: 118, supporters: 62, undecided: 52, opposition: 4, density: 'High', status: 'Normal' },
      { id: 'VNS-BTH-42', number: 42, name: 'Booth #42 - BHU Campus School', ac: 'Varanasi Cantt', ward: 'Ward #31 Cantt', x: 160, y: 250, voters: 152, supporters: 94, undecided: 53, opposition: 5, density: 'High', status: 'Normal' },
      { id: 'VNS-BTH-55', number: 55, name: 'Booth #55 - Rohaniya Mandi Complex', ac: 'Rohaniya', ward: 'Ward #36 Shivpur', x: 130, y: 410, voters: 135, supporters: 71, undecided: 59, opposition: 5, density: 'Medium', status: 'Normal' },
      { id: 'VNS-BTH-68', number: 68, name: 'Booth #68 - Sevapuri Block Office', ac: 'Sevapuri', ward: 'Ward #48 Pandeypur', x: 380, y: 450, voters: 105, supporters: 58, undecided: 44, opposition: 3, density: 'Medium', status: 'Normal' }
    ];

    if (activeAc === 'All') return defaultBooths;
    return defaultBooths.filter(b => b.ac.toLowerCase().includes(activeAc.toLowerCase()) || activeAc.toLowerCase().includes(b.ac.toLowerCase()));
  }, [mapIntelligence, activeAc]);

  // Aggregate stats based on active boundaries
  const boundaryStats = useMemo(() => {
    if (currentDistrict) {
      return {
        name: currentDistrict.name,
        code: currentDistrict.code,
        type: currentDistrict.type,
        totalElectors: currentDistrict.registeredElectors || 398200,
        areaSqKm: currentDistrict.areaSqKm,
        densityPerKm: currentDistrict.voterDensityPerSqKm,
        densityTier: currentDistrict.densityTier,
        turnoutLikelihood: currentDistrict.turnoutLikelihood,
        totalBooths: currentDistrict.totalBooths,
        keyDemographics: currentDistrict.keyDemographics,
        topCivicIssues: currentDistrict.topCivicIssues
      };
    }
    return {
      name: selectedPc,
      code: 'PC-77',
      type: 'Parliamentary Constituency',
      totalElectors: hierarchyData?.totalVoters ? `${hierarchyData.totalVoters} Sampled (1.98M Total)` : '1,984,200',
      areaSqKm: 1535.2,
      densityPerKm: 1292,
      densityTier: 'High Composite',
      turnoutLikelihood: 68.9,
      totalBooths: hierarchyData?.totalBooths || 1850,
      keyDemographics: {
        youthPct: 42,
        workingClassPct: 48,
        seniorPct: 10,
        dominantGroup: 'Weavers, Traders, Service Class & Rural Farmers'
      },
      topCivicIssues: ['Handloom Power Subsidies', 'Ghat Cleanliness', 'Rural Road Connectivity', 'BHU Health Facility Access']
    };
  }, [currentDistrict, selectedPc, hierarchyData]);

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
              setSelectedPc(e.target.value);
              setActiveAc('All');
              setActiveWard('All');
              setActiveBooth('All');
              onApplyFilter({ constituency: 'Varanasi', ac: 'All', ward: 'All', booth: 'All' });
            }}
            className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="Varanasi Lok Sabha (PC-77)">Varanasi Lok Sabha (PC-77)</option>
            <option value="Lucknow Lok Sabha (PC-35)">Lucknow Lok Sabha (PC-35)</option>
            <option value="Gorakhpur Lok Sabha (PC-64)">Gorakhpur Lok Sabha (PC-64)</option>
            <option value="New Delhi (PC-04)">New Delhi (PC-04)</option>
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
                constituency: 'Varanasi',
                ac: val !== 'All' ? val : 'All',
                ward: 'All',
                booth: 'All'
              });
            }}
            className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="All">All Assembly Segments (5 ACs)</option>
            {districts.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name} ({d.code}) - {d.densityTier} Density
              </option>
            ))}
          </select>
        </div>

        {/* 3. Ward */}
        <div>
          <label className="text-[11px] font-bold text-slate-700 block mb-1 flex items-center gap-1">
            <Building className="w-3.5 h-3.5 text-slate-600" />
            <span>3. Municipal Ward</span>
          </label>
          <select
            value={activeWard}
            onChange={(e) => {
              const val = e.target.value;
              setActiveWard(val);
              onApplyFilter({
                constituency: 'Varanasi',
                ac: activeAc,
                ward: val !== 'All' ? val : 'All',
                booth: activeBooth
              });
            }}
            className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="All">All Municipal Wards</option>
            <option value="Ward #12 Sigra">Ward #12 Sigra</option>
            <option value="Ward #14 Dashaswamedh">Ward #14 Dashaswamedh</option>
            <option value="Ward #15 Nadesar">Ward #15 Nadesar</option>
            <option value="Ward #08 Godowlia">Ward #08 Godowlia</option>
            <option value="Ward #22 Lanka">Ward #22 Lanka</option>
            <option value="Ward #25 Sarnath">Ward #25 Sarnath</option>
            <option value="Ward #31 Cantt">Ward #31 Cantt</option>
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
                constituency: 'Varanasi',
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
                {b.name} ({b.voters} electors)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Breadcrumb Hierarchy Summary */}
      <div className="px-4 py-1.5 flex items-center justify-between text-xs text-slate-600 border-b border-slate-100">
        <div className="flex items-center space-x-1.5 overflow-x-auto">
          <span className="font-bold text-slate-900">{selectedPc}</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className={activeAc !== 'All' ? 'font-bold text-indigo-700' : 'text-slate-500'}>
            {activeAc === 'All' ? 'All 5 AC Segments' : activeAc}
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
              onApplyFilter({ constituency: 'Varanasi', ac: 'All', ward: 'All', booth: 'All' });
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
                            constituency: 'Varanasi',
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
                        {district.code} • {district.densityTier}
                      </text>
                    </g>
                  );
                })}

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
                          constituency: 'Varanasi',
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
                        fill={booth.status === 'Critical' ? '#ef4444' : booth.status === 'Sensitive' ? '#f59e0b' : '#a855f7'}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        className="transition-transform group-hover:scale-125"
                      />

                      {/* Hover Tooltip in SVG */}
                      <title>{`${booth.name}\nElectors: ${booth.voters}\nSupporters: ${booth.supporters} | Undecided: ${booth.undecided}`}</title>
                    </g>
                  );
                })}
            </svg>
          </div>

          {/* Density Heatmap Legend Bar */}
          <div className="px-4 py-2 bg-slate-900/90 border-t border-slate-800 flex flex-wrap items-center justify-between text-[11px] text-slate-300 gap-2">
            <div className="flex items-center space-x-3">
              <span className="font-bold text-white text-[10px] uppercase">Density Tiers:</span>
              <div className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                <span className="text-slate-300">Very High (&gt;11k/km²)</span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                <span className="text-slate-300">High (6-11k)</span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
                <span className="text-slate-300">Medium (3-6k)</span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                <span className="text-slate-300">Low (&lt;3k)</span>
              </div>
            </div>

            <span className="text-slate-400 font-mono text-[10px]">
              Click any AC sector on the map to filter
            </span>
          </div>
        </div>

        {/* Live Boundary Telemetry & Export Panel (5 cols on lg) */}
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
                  {boundaryStats.code} • {boundaryStats.type}
                </span>
              </div>
              <span className="px-2 py-1 bg-indigo-100 text-indigo-800 text-[11px] font-bold rounded-lg">
                {boundaryStats.densityTier} Density
              </span>
            </div>

            {/* Metric Grid */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Electorate</span>
                <p className="text-base font-black text-slate-900 font-mono mt-0.5">
                  {typeof boundaryStats.totalElectors === 'number'
                    ? boundaryStats.totalElectors.toLocaleString()
                    : boundaryStats.totalElectors}
                </p>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Voter Density</span>
                <p className="text-base font-black text-indigo-600 font-mono mt-0.5">
                  {boundaryStats.densityPerKm.toLocaleString()} /km²
                </p>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Polling Stations</span>
                <p className="text-base font-black text-purple-600 font-mono mt-0.5">
                  {boundaryStats.totalBooths} Booths
                </p>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Turnout Projected</span>
                <p className="text-base font-black text-emerald-600 font-mono mt-0.5">
                  {boundaryStats.turnoutLikelihood}%
                </p>
              </div>
            </div>

            {/* Demographics Bar */}
            <div className="pt-2 border-t border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Youth (18-24 Cohort)</span>
                <span className="text-indigo-600 font-mono">{boundaryStats.keyDemographics?.youthPct || 42}%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-indigo-600 h-1.5 rounded-full"
                  style={{ width: `${boundaryStats.keyDemographics?.youthPct || 42}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 font-medium pt-1">
                <strong>Dominant Groups:</strong> {boundaryStats.keyDemographics?.dominantGroup}
              </p>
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
