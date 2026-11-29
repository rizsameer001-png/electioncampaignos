import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Radio,
  MapPin
} from 'lucide-react';

const LAYER_META = {
  activity: { title: 'ENGAGEMENT SCORE', minLabel: 'Low', maxLabel: 'High', scale: ['#ef4444', '#f59e0b', '#10b981', '#047857'] },
  volunteers: { title: 'VOLUNTEER DENSITY', minLabel: '0 Vol', maxLabel: 'Dense', scale: ['#dc2626', '#f59e0b', '#3b82f6', '#4338ca'] },
  sentiment: { title: 'SUPPORTER RATIO %', minLabel: '0%', maxLabel: '100%', scale: ['#f43f5e', '#fbbf24', '#34d399', '#059669'] },
  coverage: { title: 'CONTACT COVERAGE %', minLabel: '0%', maxLabel: '100%', scale: ['#e11d48', '#f59e0b', '#0ea5e9', '#047857'] }
};

export default function FieldTelemetryD3Map({
  wards = [],
  booths = [],
  volunteers = [],
  interactionPoints = [],
  geoCoverage = null,
  selectedWard = null,
  selectedBooth = null,
  selectedVolunteer = null,
  activeLayerMode = 'activity', // 'activity' | 'volunteers' | 'sentiment' | 'coverage'
  layerVisibility = {
    wards: true,
    heatmap: true,
    interactions: true,
    volunteers: true,
    booths: true
  },
  onSelectWard,
  onSelectBooth,
  onSelectVolunteer,
  constituencyName = 'Constituency'
}) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const gRef = useRef(null);
  const zoomBehaviorRef = useRef(null);
  const tooltipRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  const width = 520;
  const height = 500;

  // Dynamic D3 Projection from verified lat/lng coordinates
  const projection = useMemo(() => {
    const coords = [];
    booths.forEach(b => {
      const lat = Number(b.latitude ?? b.lat);
      const lon = Number(b.longitude ?? b.lng);
      if (Number.isFinite(lat) && Number.isFinite(lon) && lat !== 0 && lon !== 0) coords.push([lon, lat]);
    });
    volunteers.forEach(v => {
      const lat = Number(v.latitude ?? v.lat);
      const lon = Number(v.longitude ?? v.lng);
      if (Number.isFinite(lat) && Number.isFinite(lon) && lat !== 0 && lon !== 0) coords.push([lon, lat]);
    });
    wards.forEach(w => {
      if (Array.isArray(w.geoCoords) && w.geoCoords.length === 2) {
        const lat = Number(w.geoCoords[0]);
        const lon = Number(w.geoCoords[1]);
        if (Number.isFinite(lat) && Number.isFinite(lon) && lat !== 0 && lon !== 0) coords.push([lon, lat]);
      }
    });
    interactionPoints.forEach(pt => {
      const lat = Number(pt.latitude ?? pt.lat);
      const lon = Number(pt.longitude ?? pt.lng);
      if (Number.isFinite(lat) && Number.isFinite(lon) && lat !== 0 && lon !== 0) coords.push([lon, lat]);
    });

    if (coords.length === 0) {
      return {
        x: () => width / 2,
        y: () => height / 2,
        hasData: false
      };
    }

    const lons = coords.map(c => c[0]);
    const lats = coords.map(c => c[1]);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);

    const padLon = (maxLon - minLon) * 0.16 || 0.02;
    const padLat = (maxLat - minLat) * 0.16 || 0.02;

    const xScale = d3.scaleLinear()
      .domain([minLon - padLon, maxLon + padLon])
      .range([54, width - 54]);

    const yScale = d3.scaleLinear()
      .domain([minLat - padLat, maxLat + padLat])
      .range([height - 58, 58]);

    return {
      x: (lon) => xScale(lon),
      y: (lat) => yScale(lat),
      hasData: true
    };
  }, [wards, booths, volunteers, interactionPoints, width, height]);

  // D3 Color Scales mapped to activeLayerMode
  const colorScales = useMemo(() => {
    return {
      activity: d3.scaleThreshold().domain([30, 60, 80]).range(LAYER_META.activity.scale),
      volunteers: d3.scaleThreshold().domain([1, 3, 6]).range(LAYER_META.volunteers.scale),
      sentiment: d3.scaleThreshold().domain([35, 55, 75]).range(LAYER_META.sentiment.scale),
      coverage: d3.scaleThreshold().domain([30, 55, 75]).range(LAYER_META.coverage.scale)
    };
  }, []);

  const getWardMetricValue = (ward) => {
    switch (activeLayerMode) {
      case 'volunteers':
        return Number(ward.activeVolunteers || 0);
      case 'sentiment':
        return Number(ward.supportRate || 0);
      case 'coverage':
        return Number(ward.coverageRate || 0);
      case 'activity':
      default:
        return Number(ward.engagementScore || 0);
    }
  };

  // Safe DOM tooltip builder (never injects raw HTML strings)
  const showTooltip = (event, title, lines = []) => {
    if (!tooltipRef.current || !containerRef.current) return;
    const tip = tooltipRef.current;
    while (tip.firstChild) tip.removeChild(tip.firstChild);

    const heading = document.createElement('div');
    heading.className = 'font-black text-xs text-white mb-1';
    heading.textContent = title;
    tip.appendChild(heading);

    lines.forEach((line) => {
      const p = document.createElement('div');
      p.className = 'text-[11px] text-slate-300 leading-snug';
      p.textContent = line;
      tip.appendChild(p);
    });

    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.min(Math.max(12, event.clientX - rect.left + 12), rect.width - 220);
    const y = Math.min(Math.max(52, event.clientY - rect.top - 12), rect.height - 96);

    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
    tip.style.opacity = '1';
  };

  const hideTooltip = () => {
    if (tooltipRef.current) {
      tooltipRef.current.style.opacity = '0';
    }
  };

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');

    // Dynamic palette glow gradients
    const activeColors = (LAYER_META[activeLayerMode] || LAYER_META.activity).scale;
    activeColors.forEach((hex, idx) => {
      const grad = defs.append('radialGradient')
        .attr('id', `layer-glow-${activeLayerMode}-${idx}`)
        .attr('cx', '50%').attr('cy', '50%').attr('r', '50%');
      grad.append('stop').attr('offset', '0%').attr('stop-color', hex).attr('stop-opacity', 0.72);
      grad.append('stop').attr('offset', '100%').attr('stop-color', hex).attr('stop-opacity', 0.0);
    });

    const pattern = defs.append('pattern')
      .attr('id', 'telemetry-grid')
      .attr('width', 20).attr('height', 20)
      .attr('patternUnits', 'userSpaceOnUse');
    pattern.append('path')
      .attr('d', 'M 20 0 L 0 0 0 20')
      .attr('fill', 'none')
      .attr('stroke', 'rgba(255, 255, 255, 0.04)')
      .attr('stroke-width', 1);

    const g = svg.append('g').attr('class', 'map-root-group');
    gRef.current = g.node();

    g.append('rect')
      .attr('width', width * 1.5).attr('height', height * 1.5)
      .attr('x', -width * 0.25).attr('y', -height * 0.25)
      .attr('fill', '#090d16');
    g.append('rect')
      .attr('width', width * 1.5).attr('height', height * 1.5)
      .attr('x', -width * 0.25).attr('y', -height * 0.25)
      .attr('fill', 'url(#telemetry-grid)');

    if (!projection.hasData) {
      g.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2 - 8)
        .attr('text-anchor', 'middle')
        .attr('fill', '#cbd5e1')
        .attr('font-size', '13px')
        .attr('font-weight', 'bold')
        .text(
          wards.length > 0 || booths.length > 0
            ? 'No GPS coordinates or consented beacons mapped for this scope yet'
            : 'No telemetry records found in the selected authorized scope'
        );
      g.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2 + 14)
        .attr('text-anchor', 'middle')
        .attr('fill', '#64748b')
        .attr('font-size', '11px')
        .text('Sector analytics and pagination matrix below remain fully active.');
      return;
    }

    const activeScale = colorScales[activeLayerMode] || colorScales.activity;

    // 1. HEATMAP RADIAL CONTOURS
    if (layerVisibility.heatmap && wards.length > 0) {
      const heatGroup = g.append('g').attr('class', 'heatmap-layer');
      wards.forEach(ward => {
        const lat = Number(ward.geoCoords?.[0] || 0);
        const lon = Number(ward.geoCoords?.[1] || 0);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat === 0 || lon === 0) return;

        const cx = projection.x(lon);
        const cy = projection.y(lat);
        const metricVal = getWardMetricValue(ward);
        const fillHex = activeScale(metricVal);
        const colorIdx = Math.max(0, activeColors.indexOf(fillHex));
        const radius = 44 + Math.min(26, Math.round((Number(ward.coverageRate || 0) / 100) * 26));

        heatGroup.append('circle')
          .attr('cx', cx)
          .attr('cy', cy)
          .attr('r', radius)
          .attr('fill', `url(#layer-glow-${activeLayerMode}-${colorIdx})`)
          .attr('pointer-events', 'none');
      });
    }

    // 2. WARD CENTROID NODES
    if (layerVisibility.wards && wards.length > 0) {
      const wardsGroup = g.append('g').attr('class', 'wards-layer');
      wards.forEach(ward => {
        const lat = Number(ward.geoCoords?.[0] || 0);
        const lon = Number(ward.geoCoords?.[1] || 0);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat === 0 || lon === 0) return;

        const cx = projection.x(lon);
        const cy = projection.y(lat);
        const isSelected = selectedWard?.id === ward.id;
        const metricVal = getWardMetricValue(ward);
        const nodeColor = activeScale(metricVal);

        const wNode = wardsGroup.append('g')
          .attr('transform', `translate(${cx}, ${cy})`)
          .attr('class', 'cursor-pointer')
          .on('click', () => { if (onSelectWard) onSelectWard(ward); })
          .on('mousemove', (event) => showTooltip(event, `${ward.name} (${ward.code})`, [
            `Coverage: ${ward.coverageRate}% (${ward.contactedVoters}/${ward.totalVoters})`,
            `Supporters: ${ward.supportRate}% | Volunteers: ${ward.activeVolunteers}`,
            `Doors Knocked: ${ward.doorsKnocked}`
          ]))
          .on('mouseleave', hideTooltip);

        wNode.append('circle')
          .attr('r', isSelected ? 13 : 10)
          .attr('fill', nodeColor)
          .attr('fill-opacity', 0.85)
          .attr('stroke', isSelected ? '#ffffff' : '#e2e8f0')
          .attr('stroke-width', isSelected ? 2.5 : 1.2);

        wNode.append('text')
          .attr('text-anchor', 'middle')
          .attr('y', 3)
          .attr('fill', '#ffffff')
          .attr('font-size', '7.5px')
          .attr('font-weight', 'bold')
          .text(ward.code || ward.name?.slice(0, 4) || 'W');
      });
    }

    // 3. INTERACTION SCATTER POINTS (ONLY VALID GPS)
    if (layerVisibility.interactions && interactionPoints.length > 0) {
      const intGroup = g.append('g').attr('class', 'interactions-layer');
      interactionPoints.forEach(pt => {
        const lon = Number(pt.longitude ?? pt.lng);
        const lat = Number(pt.latitude ?? pt.lat);
        if (!Number.isFinite(lon) || !Number.isFinite(lat) || lon === 0 || lat === 0) return;
        const px = projection.x(lon);
        const py = projection.y(lat);

        intGroup.append('circle')
          .attr('cx', px)
          .attr('cy', py)
          .attr('r', 3.5)
          .attr('fill', '#34d399')
          .attr('opacity', 0.85)
          .attr('class', 'cursor-pointer')
          .on('mousemove', (event) => showTooltip(event, pt.voterName || 'Voter Interaction', [
            `Logged by: ${pt.volunteerName || 'Volunteer'}`,
            `Response: ${pt.sentiment || 'Canvassed'}`
          ]))
          .on('mouseleave', hideTooltip);
      });
    }

    // 4. POLLING BOOTHS
    if (layerVisibility.booths && booths.length > 0) {
      const boothsGroup = g.append('g').attr('class', 'booths-layer');
      booths.forEach(booth => {
        const lat = Number(booth.latitude ?? booth.lat ?? 0);
        const lon = Number(booth.longitude ?? booth.lng ?? 0);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat === 0 || lon === 0) return;

        const bx = projection.x(lon);
        const by = projection.y(lat);
        const isSelected = selectedBooth?.id === booth.id;

        const bGroup = boothsGroup.append('g')
          .attr('transform', `translate(${bx}, ${by})`)
          .attr('class', 'cursor-pointer')
          .on('click', () => { if (onSelectBooth) onSelectBooth(booth); })
          .on('mousemove', (event) => showTooltip(event, `${booth.code || ''} — ${booth.name}`, [
            `Ward: ${booth.wardName || 'Unassigned'}`,
            `Coverage: ${booth.coveragePct}% | Support: ${booth.supporterPct}%`,
            `Volunteers: ${booth.volunteerCount ?? 0}`
          ]))
          .on('mouseleave', hideTooltip);

        bGroup.append('circle')
          .attr('r', isSelected ? 8 : 5.5)
          .attr('fill', booth.isCritical ? '#f97316' : '#3b82f6')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 1.5);

        bGroup.append('circle').attr('r', 1.8).attr('fill', '#ffffff');
      });
    }

    // 5. CONSENTED VOLUNTEER GPS BEACONS (LIVE vs STALE)
    if (layerVisibility.volunteers && volunteers.length > 0) {
      const volGroup = g.append('g').attr('class', 'volunteers-gps-layer');
      volunteers.forEach(vol => {
        const lat = Number(vol.latitude ?? vol.lat ?? 0);
        const lon = Number(vol.longitude ?? vol.lng ?? 0);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat === 0 || lon === 0) return;

        const vx = projection.x(lon);
        const vy = projection.y(lat);
        const isSelected = selectedVolunteer?.id === vol.id;
        const isLive = Boolean(vol.isLive);

        const vGroup = volGroup.append('g')
          .attr('transform', `translate(${vx}, ${vy})`)
          .attr('class', 'cursor-pointer')
          .on('click', () => { if (onSelectVolunteer) onSelectVolunteer(vol); })
          .on('mousemove', (event) => showTooltip(event, `${vol.volunteerName} (${isLive ? 'LIVE GPS' : 'STALE GPS'})`, [
            `Sector: ${vol.wardName || 'Assigned'}`,
            `Doors: ${vol.doorsKnocked ?? 0} | Last Ping: ${vol.lastPing || 'Unknown'}`,
            vol.batteryLevel != null ? `Battery: ${vol.batteryLevel}%` : 'GPS Telemetry Verified'
          ]))
          .on('mouseleave', hideTooltip);

        if (isLive) {
          vGroup.append('circle')
            .attr('r', 12)
            .attr('fill', 'none')
            .attr('stroke', '#818cf8')
            .attr('stroke-width', 1.5)
            .attr('opacity', 0.75)
            .attr('class', 'animate-ping origin-center');
        }

        vGroup.append('circle')
          .attr('r', isSelected ? 8.5 : 6.5)
          .attr('fill', isLive ? '#4f46e5' : '#d97706')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 1.5);

        vGroup.append('text')
          .attr('text-anchor', 'middle')
          .attr('y', 3)
          .attr('font-size', '8px')
          .attr('font-weight', 'bold')
          .attr('fill', '#ffffff')
          .text(vol.volunteerName ? vol.volunteerName.charAt(0).toUpperCase() : 'V');
      });
    }

    const zoom = d3.zoom().scaleExtent([0.7, 5.0]).on('zoom', (event) => {
      g.attr('transform', event.transform);
      setZoomLevel(event.transform.k);
    });
    zoomBehaviorRef.current = zoom;
    svg.call(zoom);
    svg.call(zoom.transform, d3.zoomIdentity.translate(0, 0).scale(1.0));
  }, [wards, booths, volunteers, interactionPoints, selectedWard, selectedBooth, selectedVolunteer, activeLayerMode, layerVisibility, projection, colorScales]);

  const handleZoomIn = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current).transition().duration(300).call(zoomBehaviorRef.current.scaleBy, 1.3);
    }
  };
  const handleZoomOut = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current).transition().duration(300).call(zoomBehaviorRef.current.scaleBy, 0.75);
    }
  };
  const handleResetZoom = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current).transition().duration(400).call(zoomBehaviorRef.current.transform, d3.zoomIdentity.translate(0, 0).scale(1.0));
    }
  };

  const legend = LAYER_META[activeLayerMode] || LAYER_META.activity;

  return (
    <div ref={containerRef} className={`relative w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl flex flex-col ${isFullscreen ? 'fixed inset-4 z-50 h-[calc(100vh-2rem)]' : 'h-[520px]'}`}>
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700/80 shadow-lg pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="flex items-center space-x-2">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span className="text-xs font-black text-white uppercase tracking-wider">
              {constituencyName} SECTOR MAP
            </span>
          </div>
          <div className="h-3.5 w-px bg-slate-700" />
          <span className="text-[11px] font-bold text-slate-300">
            Layer: <strong className="text-amber-400 capitalize">{activeLayerMode}</strong>
          </span>
          {geoCoverage && (geoCoverage.unmappedBoothsCount > 0 || geoCoverage.mappedBoothsCount > 0) && (
            <>
              <div className="h-3.5 w-px bg-slate-700" />
              <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-sky-400" />
                {geoCoverage.mappedBoothsCount}/{geoCoverage.mappedBoothsCount + geoCoverage.unmappedBoothsCount} Booths Geocoded
              </span>
            </>
          )}
        </div>
        <div className="flex items-center space-x-1.5 pointer-events-auto">
          <button type="button" onClick={() => setIsFullscreen(!isFullscreen)} className="p-1.5 bg-slate-900/90 text-slate-300 hover:text-white border border-slate-700 rounded-xl shadow-md transition-colors cursor-pointer" title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Map'}>
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="w-full h-full select-none cursor-grab active:cursor-grabbing" />
      <div ref={tooltipRef} className="absolute z-30 pointer-events-none px-3.5 py-2.5 bg-slate-900/95 text-slate-100 rounded-xl border border-slate-700 shadow-2xl backdrop-blur-md opacity-0 transition-opacity duration-150 max-w-xs" />

      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-end justify-between gap-2 pointer-events-none">
        <div className="bg-slate-900/90 backdrop-blur-md p-2.5 rounded-xl border border-slate-800 shadow-lg pointer-events-auto text-[10px] space-y-1.5">
          <div className="flex items-center justify-between gap-4 text-slate-400 font-bold">
            <span>{legend.title}</span>
            <span className="text-slate-300">Live Beacon: <span className="text-indigo-400">●</span> Stale: <span className="text-amber-400">●</span></span>
          </div>
          <div className="flex items-center space-x-1">
            <span className="text-slate-400 text-[9px]">{legend.minLabel}</span>
            <div className="flex h-2 w-32 rounded-full overflow-hidden border border-slate-700">
              {legend.scale.map((hex) => (
                <div key={hex} className="flex-1" style={{ backgroundColor: hex }} />
              ))}
            </div>
            <span className="text-emerald-400 text-[9px] font-bold">{legend.maxLabel}</span>
          </div>
        </div>

        <div className="bg-slate-900/90 backdrop-blur-md p-1.5 rounded-xl border border-slate-800 shadow-lg pointer-events-auto flex items-center space-x-1">
          <button type="button" onClick={handleZoomIn} className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer" title="Zoom In"><ZoomIn className="w-4 h-4" /></button>
          <button type="button" onClick={handleZoomOut} className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer" title="Zoom Out"><ZoomOut className="w-4 h-4" /></button>
          <button type="button" onClick={handleResetZoom} className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer" title="Reset View"><RotateCcw className="w-4 h-4" /></button>
          <div className="h-4 w-px bg-slate-700 mx-1" />
          <span className="text-[10px] font-mono text-slate-400 px-1 font-bold">{Math.round(zoomLevel * 100)}%</span>
        </div>
      </div>
    </div>
  );
}
