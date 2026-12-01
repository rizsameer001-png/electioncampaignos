import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import {
  Layers,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Navigation,
  MapPin,
  Maximize2,
  Minimize2,
  Compass,
  Radio,
  Battery,
  Footprints,
  Eye,
  EyeOff,
  Flame,
  ShieldAlert,
  Users,
  LocateFixed,
  Filter,
  CheckCircle2,
  Clock,
  ChevronRight,
  AlertTriangle,
  Building
} from 'lucide-react';

import { getConstituencyGisApi } from '../../services/api';

export const CandidateCommandCenterMap = ({
  candidate,
  constituency,
  volunteers: propsVolunteers = [],
  selectedVolunteer = null,
  onSelectVolunteer,
  onSelectWard,
  onSelectBooth
}) => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const zoomBehaviorRef = useRef(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapTheme, setMapTheme] = useState('tactical'); // 'tactical' | 'clean' | 'satellite'
  const [activeLayer, setActiveLayer] = useState('all'); // 'all' | 'volunteers' | 'booths' | 'wards' | 'heatmap'
  const [selectedEntity, setSelectedEntity] = useState(null);

  // Real backend loaded state
  const [loading, setLoading] = useState(true);
  const [booths, setBooths] = useState([]);
  const [wards, setWards] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [gisBoundaryStatus, setGisBoundaryStatus] = useState({ available: true, message: '' });
  const [constituencyName, setConstituencyName] = useState(
    candidate?.constituencyName || candidate?.assemblyConstituency || constituency?.name || 'Authorized Constituency'
  );

  // Fetch real PostgreSQL geospatial data
  useEffect(() => {
    let isMounted = true;
    async function loadGeospatialData() {
      setLoading(true);
      const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const targetConst = candidate?.constituencyName || candidate?.assemblyConstituency || constituency?.name || '';

      try {
        // 1. Fetch real map intelligence (booths with GPS lat/lng)
        const mapUrl = targetConst
          ? `/api/voters/map-intelligence?constituency=${encodeURIComponent(targetConst)}`
          : '/api/voters/map-intelligence';
        const mapRes = await fetch(mapUrl, { headers })
          .then(r => r.ok ? r.json() : { success: false, pollingStations: [] })
          .catch(() => ({ success: false, pollingStations: [] }));

        // 2. Fetch hierarchy (wards and aggregate electors)
        const hierUrl = targetConst
          ? `/api/voters/hierarchy?constituency=${encodeURIComponent(targetConst)}`
          : '/api/voters/hierarchy';
        const hierRes = await fetch(hierUrl, { headers })
          .then(r => r.ok ? r.json() : { success: false, hierarchy: {} })
          .catch(() => ({ success: false, hierarchy: {} }));

        // 3. Fetch real live GPS volunteers
        const gpsRes = await fetch('/api/gps/volunteers', { headers })
          .then(r => r.ok ? r.json() : { success: false, data: [] })
          .catch(() => ({ success: false, data: [] }));

        // 4. Fetch authoritative constituency GIS boundary status if ID present
        if (constituency?.id) {
          const gisRes = await getConstituencyGisApi(constituency.id).catch(() => null);
          if (isMounted && gisRes && gisRes.success) {
            setGisBoundaryStatus({
              available: Boolean(gisRes.boundaryAvailable),
              message: gisRes.boundaryMessage || ''
            });
          }
        }

        if (!isMounted) return;

        const rawStations = mapRes.data || mapRes.pollingStations || [];
        const realBooths = rawStations.map(b => {
          const rawElectorate = b.totalElectorate ?? b.total_voters ?? b.totalVoters;
          return {
            id: b.id || `bth-${b.number || b.booth_number}`,
            boothNo: String(b.number || b.booth_number || b.boothNumber || ''),
            name: b.name || b.booth_name || `Booth #${b.number || b.booth_number}`,
            buildingName: b.buildingName || b.building_name || '',
            wardName: b.ward || b.ward_name || b.wardName || 'Unassigned Ward',
            wardId: b.wardId || b.ward_id,
            electors: rawElectorate != null ? Number(rawElectorate) : null,
            lat: b.latitude ? parseFloat(b.latitude) : null,
            lng: b.longitude ? parseFloat(b.longitude) : null,
            isSensitive: Boolean(b.isCritical || b.isCriticalSwing || b.is_sensitive),
            isModelBooth: Boolean(b.isModelBooth || b.is_model_booth),
            bloName: b.bloName || b.blo_name || 'Not Recorded',
            bloPhone: b.bloPhone || b.blo_phone || '',
            covered: Boolean(b.covered),
            status: (b.isCritical || b.is_sensitive) ? 'Sensitive Vigil' : 'Recorded'
          };
        });

        setBooths(realBooths);

        // Group into real wards
        const wardMap = new Map();
        realBooths.forEach(b => {
          const wName = b.wardName || 'Unassigned Ward';
          if (!wardMap.has(wName)) {
            wardMap.set(wName, {
              id: `wrd-${wName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
              name: wName,
              booths: [],
              voters: 0,
              coords: []
            });
          }
          const w = wardMap.get(wName);
          w.booths.push(b);
          w.voters += (b.electors || 0);
          if (b.lat != null && b.lng != null) {
            w.coords.push([b.lng, b.lat]);
          }
        });

        // Compute centroid for each ward
        const computedWards = Array.from(wardMap.values()).map((w, idx) => {
          let centerLng = 0;
          let centerLat = 0;
          if (w.coords.length > 0) {
            centerLng = w.coords.reduce((sum, c) => sum + c[0], 0) / w.coords.length;
            centerLat = w.coords.reduce((sum, c) => sum + c[1], 0) / w.coords.length;
          }
          const coveredCount = w.booths.filter(b => b.covered).length;
          const covPct = w.booths.length > 0 ? Math.round((coveredCount / w.booths.length) * 100) : null;
          return {
            id: w.id,
            code: `W-${String(idx + 1).padStart(2, '0')}`,
            name: w.name,
            voters: w.voters,
            boothCount: w.booths.length,
            coverage: covPct,
            status: covPct != null && covPct >= 75 ? 'Covered' : 'Active',
            center: [centerLng, centerLat],
            coords: w.coords
          };
        });

        setWards(computedWards);

        // Real volunteer GPS pings
        const rawVolunteers = (gpsRes.data && Array.isArray(gpsRes.data) && gpsRes.data.length > 0)
          ? gpsRes.data
          : propsVolunteers;

        const mappedVolunteers = rawVolunteers.map(v => ({
          id: v.id || v.volunteerId || v.user_code,
          name: v.name || v.volunteerName || 'Field Volunteer',
          designation: v.designation || 'Booth Canvasser',
          wardName: v.currentWard || v.ward_name || v.wardName || 'Not Recorded',
          wardCode: v.wardCode || '',
          assignedBooth: v.assignedBooth || v.boothName || 'Unassigned',
          lat: v.latitude ? parseFloat(v.latitude) : (v.lat ? parseFloat(v.lat) : null),
          lng: v.longitude ? parseFloat(v.longitude) : (v.lng ? parseFloat(v.lng) : null),
          batteryLevel: v.batteryLevel !== undefined && v.batteryLevel !== null ? v.batteryLevel : null,
          speedKmh: v.speedKmh ?? null,
          doorsKnocked: v.doorsKnocked ?? v.voters_contacted ?? 0,
          votersSurveyed: v.votersSurveyed ?? 0,
          status: v.status || 'Active',
          lastPing: v.lastPing || 'Live'
        }));

        setVolunteers(mappedVolunteers);
        setConstituencyName(targetConst || 'Authorized Constituency');
      } catch (err) {
        console.warn('[CommandCenterMap] Error loading real telemetry:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadGeospatialData();
    return () => { isMounted = false; };
  }, [candidate?.constituencyName, candidate?.assemblyConstituency, constituency?.name, constituency?.id, propsVolunteers]);

  // Dimensions & Dynamic Coordinate Scaling
  const width = 640;
  const height = 540;

  // D3 Render Effect
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');

    // Glow Gradients
    const activeCoverageGlow = defs.append('radialGradient')
      .attr('id', 'vol-coverage-glow')
      .attr('cx', '50%').attr('cy', '50%').attr('r', '50%');
    activeCoverageGlow.append('stop').attr('offset', '0%').attr('stop-color', '#3b82f6').attr('stop-opacity', 0.4);
    activeCoverageGlow.append('stop').attr('offset', '70%').attr('stop-color', '#2563eb').attr('stop-opacity', 0.15);
    activeCoverageGlow.append('stop').attr('offset', '100%').attr('stop-color', '#1d4ed8').attr('stop-opacity', 0.0);

    // Tactical Grid Pattern
    const gridPattern = defs.append('pattern')
      .attr('id', 'command-grid-pattern')
      .attr('width', 24)
      .attr('height', 24)
      .attr('patternUnits', 'userSpaceOnUse');
    gridPattern.append('path')
      .attr('d', 'M 24 0 L 0 0 0 24')
      .attr('fill', 'none')
      .attr('stroke', mapTheme === 'tactical' ? 'rgba(59, 130, 246, 0.08)' : 'rgba(148, 163, 184, 0.15)')
      .attr('stroke-width', 0.7);

    // Collect all valid real coordinates to compute dynamic projection bounds
    const validCoords = [];
    booths.forEach(b => {
      if (b.lat != null && b.lng != null && !isNaN(b.lat) && !isNaN(b.lng)) {
        validCoords.push([b.lng, b.lat]);
      }
    });
    volunteers.forEach(v => {
      if (v.lat != null && v.lng != null && !isNaN(v.lat) && !isNaN(v.lng)) {
        validCoords.push([v.lng, v.lat]);
      }
    });

    const zoomGroup = svg.append('g').attr('class', 'zoom-root-group');

    const zoom = d3.zoom()
      .scaleExtent([0.8, 5])
      .on('zoom', (event) => {
        zoomGroup.attr('transform', event.transform);
      });

    svg.call(zoom);
    zoomBehaviorRef.current = zoom;

    // Background Canvas
    const bgFill = mapTheme === 'tactical'
      ? '#090d16'
      : mapTheme === 'satellite'
      ? '#0b1320'
      : '#f8fafc';

    zoomGroup.append('rect')
      .attr('width', width * 3)
      .attr('height', height * 3)
      .attr('x', -width)
      .attr('y', -height)
      .attr('fill', bgFill);

    zoomGroup.append('rect')
      .attr('width', width * 3)
      .attr('height', height * 3)
      .attr('x', -width)
      .attr('y', -height)
      .attr('fill', 'url(#command-grid-pattern)');

    // If no valid coordinates in database, render empty state on canvas
    if (validCoords.length === 0) {
      zoomGroup.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2 - 10)
        .attr('text-anchor', 'middle')
        .attr('fill', mapTheme === 'tactical' ? '#64748b' : '#94a3b8')
        .attr('font-size', '13px')
        .attr('font-weight', 'bold')
        .text('Insufficient telemetry data or unmapped coordinates');

      zoomGroup.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2 + 16)
        .attr('text-anchor', 'middle')
        .attr('fill', mapTheme === 'tactical' ? '#475569' : '#cbd5e1')
        .attr('font-size', '11px')
        .text(`No GIS polling booth coordinates recorded for ${constituencyName}`);

      return;
    }

    // Dynamic projection scales based on actual bounding box
    const lngExtent = d3.extent(validCoords, d => d[0]);
    const latExtent = d3.extent(validCoords, d => d[1]);

    const lngMargin = Math.max(0.005, (lngExtent[1] - lngExtent[0]) * 0.15 || 0.01);
    const latMargin = Math.max(0.005, (latExtent[1] - latExtent[0]) * 0.15 || 0.01);

    const minLng = lngExtent[0] - lngMargin;
    const maxLng = lngExtent[1] + lngMargin;
    const minLat = latExtent[0] - latMargin;
    const maxLat = latExtent[1] + latMargin;

    const pad = 40;
    const xScale = d3.scaleLinear().domain([minLng, maxLng]).range([pad, width - pad]);
    const yScale = d3.scaleLinear().domain([maxLat, minLat]).range([pad, height - pad]);

    const project = (lng, lat) => [xScale(lng), yScale(lat)];

    // 1. Wards Layer
    if (activeLayer === 'all' || activeLayer === 'wards' || activeLayer === 'heatmap') {
      const wardsGroup = zoomGroup.append('g').attr('class', 'wards-layer');

      wards.forEach((ward) => {
        if (ward.center[0] && ward.center[1]) {
          const [cx, cy] = project(ward.center[0], ward.center[1]);
          const radius = Math.max(38, Math.min(80, ward.boothCount * 18));

          // Ward territory perimeter
          wardsGroup.append('circle')
            .attr('cx', cx)
            .attr('cy', cy)
            .attr('r', radius)
            .attr('fill', activeLayer === 'heatmap'
              ? (ward.voters > 44000 ? 'rgba(239, 68, 68, 0.18)' : ward.voters > 40000 ? 'rgba(245, 158, 11, 0.18)' : 'rgba(16, 185, 129, 0.18)')
              : (mapTheme === 'tactical' ? 'rgba(30, 41, 59, 0.45)' : 'rgba(241, 245, 249, 0.75)'))
            .attr('stroke', mapTheme === 'tactical' ? '#38bdf8' : '#0284c7')
            .attr('stroke-width', 1.2)
            .attr('stroke-dasharray', '4,3')
            .attr('class', 'cursor-pointer hover:stroke-amber-400')
            .on('click', () => {
              setSelectedEntity({ type: 'ward', data: ward });
              if (onSelectWard) onSelectWard(ward);
            });

          // Ward center tag
          wardsGroup.append('text')
            .attr('x', cx)
            .attr('y', cy - 4)
            .attr('text-anchor', 'middle')
            .attr('fill', mapTheme === 'tactical' ? '#f8fafc' : '#0f172a')
            .attr('font-size', '10px')
            .attr('font-weight', '900')
            .attr('pointer-events', 'none')
            .text(ward.name.replace(/Ward #\d+\s*/i, ''));

          wardsGroup.append('text')
            .attr('x', cx)
            .attr('y', cy + 9)
            .attr('text-anchor', 'middle')
            .attr('fill', mapTheme === 'tactical' ? '#38bdf8' : '#0284c7')
            .attr('font-size', '8.5px')
            .attr('font-weight', 'bold')
            .attr('pointer-events', 'none')
            .text(`${ward.voters.toLocaleString()} Electors • ${ward.boothCount} Booths`);
        }
      });
    }

    // 2. Booths Layer
    if (activeLayer === 'all' || activeLayer === 'booths') {
      const boothsGroup = zoomGroup.append('g').attr('class', 'booths-layer');

      booths.forEach((booth) => {
        if (booth.lat != null && booth.lng != null) {
          const [bx, by] = project(booth.lng, booth.lat);

          const boothNode = boothsGroup.append('g')
            .attr('class', 'booth-marker cursor-pointer')
            .attr('transform', `translate(${bx}, ${by})`)
            .on('click', () => {
              setSelectedEntity({ type: 'booth', data: booth });
              if (onSelectBooth) onSelectBooth(booth);
            });

          // Sensitivity alert halo
          if (booth.isSensitive) {
            boothNode.append('circle')
              .attr('r', 10)
              .attr('fill', 'rgba(239, 68, 68, 0.25)')
              .attr('stroke', '#ef4444')
              .attr('stroke-width', 1)
              .attr('stroke-dasharray', '2,2');
          }

          // Polling station icon
          boothNode.append('rect')
            .attr('x', -6)
            .attr('y', -6)
            .attr('width', 12)
            .attr('height', 12)
            .attr('rx', 3)
            .attr('fill', booth.isSensitive ? '#ef4444' : mapTheme === 'tactical' ? '#3b82f6' : '#2563eb')
            .attr('stroke', '#ffffff')
            .attr('stroke-width', 1.5)
            .attr('class', 'transition-transform hover:scale-125');

          // Booth number label
          boothNode.append('text')
            .attr('x', 0)
            .attr('y', 3.5)
            .attr('text-anchor', 'middle')
            .attr('fill', '#ffffff')
            .attr('font-size', '7.5px')
            .attr('font-weight', '900')
            .attr('pointer-events', 'none')
            .text(booth.boothNo);
        }
      });
    }

    // 3. Live Volunteers Layer
    if (activeLayer === 'all' || activeLayer === 'volunteers') {
      const volGroup = zoomGroup.append('g').attr('class', 'volunteers-layer');

      volunteers.forEach((vol) => {
        // If volunteer coordinates exist, plot real GPS coordinate; otherwise locate near assigned ward
        let vx, vy;
        if (vol.lat != null && vol.lng != null && !isNaN(vol.lat) && !isNaN(vol.lng)) {
          [vx, vy] = project(vol.lng, vol.lat);
        } else {
          // Find matching ward center
          const matchingWard = wards.find(w => w.name.toLowerCase().includes(vol.wardName.toLowerCase()));
          if (matchingWard && matchingWard.center[0] && matchingWard.center[1]) {
            [vx, vy] = project(matchingWard.center[0], matchingWard.center[1]);
          } else {
            return;
          }
        }

        const volNode = volGroup.append('g')
          .attr('class', 'volunteer-marker cursor-pointer')
          .attr('transform', `translate(${vx}, ${vy})`)
          .on('click', () => {
            setSelectedEntity({ type: 'volunteer', data: vol });
            if (onSelectVolunteer) onSelectVolunteer(vol);
          });

        // Pulsing radar glow
        volNode.append('circle')
          .attr('r', 16)
          .attr('fill', 'url(#vol-coverage-glow)');

        volNode.append('circle')
          .attr('r', 6)
          .attr('fill', '#10b981')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 2);

        // Direction / Pulse dot
        volNode.append('circle')
          .attr('r', 2)
          .attr('fill', '#ffffff');

        // Name badge
        volNode.append('rect')
          .attr('x', 10)
          .attr('y', -9)
          .attr('width', Math.min(100, vol.name.length * 6.5 + 8))
          .attr('height', 16)
          .attr('rx', 4)
          .attr('fill', mapTheme === 'tactical' ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.95)')
          .attr('stroke', mapTheme === 'tactical' ? '#334155' : '#cbd5e1')
          .attr('stroke-width', 0.8);

        volNode.append('text')
          .attr('x', 14)
          .attr('y', 2)
          .attr('fill', mapTheme === 'tactical' ? '#e2e8f0' : '#1e293b')
          .attr('font-size', '8.5px')
          .attr('font-weight', 'bold')
          .text(vol.name.split(' ')[0]);
      });
    }

  }, [booths, wards, volunteers, activeLayer, mapTheme, constituencyName]);

  // Zoom handlers
  const handleZoomIn = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current).transition().duration(250).call(zoomBehaviorRef.current.scaleBy, 1.3);
    }
  };

  const handleZoomOut = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current).transition().duration(250).call(zoomBehaviorRef.current.scaleBy, 0.7);
    }
  };

  const handleResetZoom = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current).transition().duration(350).call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm transition-all duration-300 ${
        isFullscreen ? 'fixed inset-4 z-50 bg-slate-900' : 'w-full bg-slate-900'
      }`}
    >
      {/* Top Map HUD Bar */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Left: Scoped Territory Identity */}
        <div className="flex items-center space-x-2 bg-slate-900/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 text-white pointer-events-auto shadow-md">
          <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
          <div className="flex flex-col">
            <span className="text-[11px] font-black tracking-wide flex items-center space-x-1.5">
              <span>{constituencyName}</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                POSTGRESQL GIS
              </span>
            </span>
            <span className="text-[9px] text-slate-400 font-medium">
              {booths.length} Polling Booths • {wards.length} Wards • {volunteers.length} Active GPS Cadre
            </span>
          </div>
        </div>

        {/* Right: Layer Toggles & View Controls */}
        <div className="flex items-center space-x-1.5 bg-slate-900/85 backdrop-blur-md p-1 rounded-xl border border-slate-800 pointer-events-auto shadow-md">
          {/* Layer Selector */}
          <div className="flex items-center space-x-1 mr-1 pr-1 border-r border-slate-800 text-[11px]">
            <button
              onClick={() => setActiveLayer('all')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                activeLayer === 'all' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setActiveLayer('booths')}
              className={`px-2 py-1 rounded-lg font-bold transition-colors cursor-pointer flex items-center space-x-1 ${
                activeLayer === 'booths' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Building className="w-3 h-3" />
              <span>Booths ({booths.length})</span>
            </button>
            <button
              onClick={() => setActiveLayer('volunteers')}
              className={`px-2 py-1 rounded-lg font-bold transition-colors cursor-pointer flex items-center space-x-1 ${
                activeLayer === 'volunteers' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Navigation className="w-3 h-3" />
              <span>GPS Cadre</span>
            </button>
            <button
              onClick={() => setActiveLayer('heatmap')}
              className={`px-2 py-1 rounded-lg font-bold transition-colors cursor-pointer flex items-center space-x-1 ${
                activeLayer === 'heatmap' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Flame className="w-3 h-3" />
              <span>Elector Load</span>
            </button>
          </div>

          {/* Theme selector */}
          <select
            value={mapTheme}
            onChange={(e) => setMapTheme(e.target.value)}
            className="px-2 py-1 bg-slate-800 border border-slate-700 rounded-lg text-[10px] font-bold text-slate-200 outline-none cursor-pointer"
          >
            <option value="tactical">Tactical Dark</option>
            <option value="clean">Clean Light</option>
            <option value="satellite">Night Ops</option>
          </select>

          {/* Zoom controls */}
          <button
            onClick={handleZoomIn}
            className="p-1.5 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-1.5 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleResetZoom}
            className="p-1.5 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
            title="Reset View"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

        {/* Main D3 SVG Canvas */}
      <div className="relative w-full h-[480px]">
        {!loading && !gisBoundaryStatus.available && gisBoundaryStatus.message && (
          <div className="absolute bottom-14 left-3 right-3 sm:right-auto sm:max-w-md z-10 bg-amber-950/90 border border-amber-500/40 text-amber-200 px-3 py-1.5 rounded-lg text-[10px] font-semibold">
            {gisBoundaryStatus.message}
          </div>
        )}
        {loading && (
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-10 text-white text-xs font-bold space-x-2">
            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <span>Synchronizing PostgreSQL GIS Polling Booths...</span>
          </div>
        )}
        <svg
          ref={svgRef}
          className="w-full h-full block select-none"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMidYMid meet"
        />

        {/* Bottom Legend */}
        <div className="absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-3 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800 text-[10px] text-slate-300 pointer-events-none">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded bg-blue-500" />
            <span>Polling Station</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded bg-rose-500" />
            <span>Sensitive Booth</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>Active Field Volunteer</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full border border-sky-400 border-dashed" />
            <span>Ward Territory Perimeter</span>
          </div>
        </div>

        {/* Selected Entity Inspector Modal / Popover */}
        {selectedEntity && (
          <div className="absolute top-16 left-4 max-w-xs bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl p-4 text-white shadow-2xl z-30 space-y-2.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-[10px] font-black uppercase text-blue-400 tracking-wider">
                {selectedEntity.type === 'volunteer' ? 'Field Volunteer Telemetry' : selectedEntity.type === 'ward' ? 'Ward Intelligence' : 'Polling Station'}
              </span>
              <button
                onClick={() => setSelectedEntity(null)}
                className="text-slate-400 hover:text-white text-xs font-bold px-1.5 py-0.5 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>

            {selectedEntity.type === 'volunteer' && (
              <div className="space-y-2 text-xs">
                <div className="font-black text-slate-100 text-sm">{selectedEntity.data.name}</div>
                <div className="text-[11px] text-slate-400">{selectedEntity.data.designation}</div>
                <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-800/80 p-2 rounded-xl border border-slate-700">
                  <div>
                    <span className="text-slate-500 block">Ward:</span>
                    <span className="font-bold text-white">{selectedEntity.data.wardName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Assigned Booth:</span>
                    <span className="font-bold text-emerald-400">{selectedEntity.data.assignedBooth}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Knocked Today:</span>
                    <span className="font-bold text-blue-400">{selectedEntity.data.doorsKnocked ?? 0} Households</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Battery / Signal:</span>
                    <span className="font-bold text-white">
                      {selectedEntity.data.batteryLevel != null ? `${selectedEntity.data.batteryLevel}%` : 'Not Recorded'} • {selectedEntity.data.status}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {selectedEntity.type === 'ward' && (
              <div className="space-y-2 text-xs">
                <div className="font-black text-slate-100 text-sm">{selectedEntity.data.name}</div>
                <div className="text-[11px] text-emerald-400 font-bold">
                  {selectedEntity.data.status}{selectedEntity.data.coverage != null ? ` • ${selectedEntity.data.coverage}% Coverage` : ''}
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-800/80 p-2 rounded-xl border border-slate-700">
                  <div>
                    <span className="text-slate-500 block">Registered Electors:</span>
                    <span className="font-bold text-white">{selectedEntity.data.voters?.toLocaleString() || 'Not Recorded'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Polling Booths:</span>
                    <span className="font-bold text-blue-400">{selectedEntity.data.boothCount} Polling Stations</span>
                  </div>
                </div>
              </div>
            )}

            {selectedEntity.type === 'booth' && (
              <div className="space-y-2 text-xs">
                <div className="font-black text-slate-100 text-sm">{selectedEntity.data.name}</div>
                <div className="text-[11px] text-slate-400">{selectedEntity.data.buildingName}</div>
                <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-800/80 p-2 rounded-xl border border-slate-700">
                  <div>
                    <span className="text-slate-500 block">Registered Electors:</span>
                    <span className="font-bold text-white">
                      {selectedEntity.data.electors != null ? `${selectedEntity.data.electors.toLocaleString()} Voters` : 'Not Recorded'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Security Status:</span>
                    <span className={`font-bold ${selectedEntity.data.isSensitive ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {selectedEntity.data.isSensitive ? 'Sensitive' : 'Normal'}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 block">Booth Level Officer (BLO):</span>
                    <span className="font-bold text-slate-200">
                      {selectedEntity.data.bloName}{selectedEntity.data.bloPhone ? ` (${selectedEntity.data.bloPhone})` : ''}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
