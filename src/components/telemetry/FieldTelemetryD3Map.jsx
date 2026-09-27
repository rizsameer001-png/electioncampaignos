import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import {
  Layers,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Eye,
  EyeOff,
  Flame,
  AlertTriangle,
  Users,
  Navigation,
  MapPin,
  Maximize2,
  Minimize2,
  Sparkles,
  Info,
  Compass,
  Radio
} from 'lucide-react';

export default function FieldTelemetryD3Map({
  wards = [],
  booths = [],
  volunteers = [],
  interactionPoints = [],
  selectedWard = null,
  selectedBooth = null,
  selectedVolunteer = null,
  activeLayerMode = 'activity', // 'activity' | 'volunteers' | 'sentiment' | 'coverage'
  layerVisibility = {
    wards: true,
    heatmap: true,
    interactions: true,
    volunteers: true,
    booths: true,
    flowVectors: true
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

  // Map viewport dimensions
  const width = 520;
  const height = 500;

  // Dynamic D3 Projection from real lat/lng coordinates
  const projection = useMemo(() => {
    const coords = [];
    booths.forEach(b => {
      const lat = Number(b.latitude || b.lat);
      const lon = Number(b.longitude || b.lng);
      if (!isNaN(lat) && !isNaN(lon) && lat !== 0 && lon !== 0) coords.push([lon, lat]);
    });
    volunteers.forEach(v => {
      const lat = Number(v.latitude || v.lat);
      const lon = Number(v.longitude || v.lng);
      if (!isNaN(lat) && !isNaN(lon) && lat !== 0 && lon !== 0) coords.push([lon, lat]);
    });
    wards.forEach(w => {
      if (w.geoCoords && w.geoCoords.length === 2) {
        coords.push([w.geoCoords[1], w.geoCoords[0]]);
      } else if (w.centroid && w.centroid.length === 2) {
        coords.push([w.centroid[1], w.centroid[0]]);
      }
    });

    if (coords.length === 0) {
      return {
        x: (lon) => width / 2,
        y: (lat) => height / 2,
        hasData: false
      };
    }

    const lons = coords.map(c => c[0]);
    const lats = coords.map(c => c[1]);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);

    const padLon = (maxLon - minLon) * 0.15 || 0.02;
    const padLat = (maxLat - minLat) * 0.15 || 0.02;

    const xScale = d3.scaleLinear()
      .domain([minLon - padLon, maxLon + padLon])
      .range([50, width - 50]);

    const yScale = d3.scaleLinear()
      .domain([minLat - padLat, maxLat + padLat])
      .range([height - 50, 50]);

    return {
      x: (lon) => xScale(lon),
      y: (lat) => yScale(lat),
      hasData: true
    };
  }, [wards, booths, volunteers, width, height]);

  // D3 Color Scales
  const colorScales = useMemo(() => {
    return {
      activity: d3.scaleThreshold()
        .domain([35, 65, 80])
        .range(['#ef4444', '#f59e0b', '#10b981', '#047857']),
      volunteers: d3.scaleThreshold()
        .domain([5, 12, 18])
        .range(['#dc2626', '#f59e0b', '#10b981', '#059669']),
      sentiment: d3.scaleThreshold()
        .domain([45, 58, 68])
        .range(['#f43f5e', '#fbbf24', '#34d399', '#059669']),
      coverage: d3.scaleThreshold()
        .domain([30, 60, 75])
        .range(['#e11d48', '#f59e0b', '#10b981', '#047857'])
    };
  }, []);

  // Main D3 Rendering Effect
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');

    // Glow Gradients
    const hotGradient = defs.append('radialGradient').attr('id', 'hotspot-glow').attr('cx', '50%').attr('cy', '50%').attr('r', '50%');
    hotGradient.append('stop').attr('offset', '0%').attr('stop-color', '#10b981').attr('stop-opacity', 0.8);
    hotGradient.append('stop').attr('offset', '100%').attr('stop-color', '#047857').attr('stop-opacity', 0.0);

    const coldGradient = defs.append('radialGradient').attr('id', 'coldspot-glow').attr('cx', '50%').attr('cy', '50%').attr('r', '50%');
    coldGradient.append('stop').attr('offset', '0%').attr('stop-color', '#ef4444').attr('stop-opacity', 0.85);
    coldGradient.append('stop').attr('offset', '100%').attr('stop-color', '#991b1b').attr('stop-opacity', 0.0);

    // Grid Pattern
    const pattern = defs.append('pattern').attr('id', 'telemetry-grid').attr('width', 20).attr('height', 20).attr('patternUnits', 'userSpaceOnUse');
    pattern.append('path').attr('d', 'M 20 0 L 0 0 0 20').attr('fill', 'none').attr('stroke', 'rgba(255, 255, 255, 0.04)').attr('stroke-width', 1);

    const g = svg.append('g').attr('class', 'map-root-group');
    gRef.current = g.node();

    // Background
    g.append('rect').attr('width', width * 1.5).attr('height', height * 1.5).attr('x', -width * 0.25).attr('y', -height * 0.25).attr('fill', '#090d16');
    g.append('rect').attr('width', width * 1.5).attr('height', height * 1.5).attr('x', -width * 0.25).attr('y', -height * 0.25).attr('fill', 'url(#telemetry-grid)');

    // Check if sufficient data exists
    if (!projection.hasData && wards.length === 0 && booths.length === 0 && volunteers.length === 0) {
      g.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2)
        .attr('text-anchor', 'middle')
        .attr('fill', '#94a3b8')
        .attr('font-size', '14px')
        .attr('font-weight', 'bold')
        .text('Insufficient telemetry data');
      return;
    }

    // -----------------------------------------------------------------------
    // LAYER 1: HEATMAP RADIAL CONTOURS
    // -----------------------------------------------------------------------
    if (layerVisibility.heatmap && wards.length > 0) {
      const heatGroup = g.append('g').attr('class', 'heatmap-layer');
      wards.forEach(ward => {
        const lat = Number(ward.geoCoords?.[0] || ward.centroid?.[1] || 0);
        const lon = Number(ward.geoCoords?.[1] || ward.centroid?.[0] || 0);
        if (lat === 0 || lon === 0) return;

        const cx = projection.x(lon);
        const cy = projection.y(lat);
        const isHot = ward.tier === 'hotspot';
        const radius = isHot ? 55 : 45;
        const fillUrl = isHot ? 'url(#hotspot-glow)' : 'url(#coldspot-glow)';

        heatGroup.append('circle').attr('cx', cx).attr('cy', cy).attr('r', radius).attr('fill', fillUrl).attr('pointer-events', 'none');
      });
    }

    // -----------------------------------------------------------------------
    // LAYER 2: WARDS / REGIONS
    // -----------------------------------------------------------------------
    if (layerVisibility.wards && wards.length > 0) {
      const wardsGroup = g.append('g').attr('class', 'wards-layer');
      wards.forEach(ward => {
        const lat = Number(ward.geoCoords?.[0] || ward.centroid?.[1] || 0);
        const lon = Number(ward.geoCoords?.[1] || ward.centroid?.[0] || 0);
        if (lat === 0 || lon === 0) return;

        const cx = projection.x(lon);
        const cy = projection.y(lat);
        const isSelected = selectedWard?.id === ward.id;

        // Centroid marker / ward node
        const wNode = wardsGroup.append('g').attr('transform', `translate(${cx}, ${cy})`).attr('class', 'cursor-pointer')
          .on('click', () => { if (onSelectWard) onSelectWard(ward); });

        wNode.append('circle')
          .attr('r', isSelected ? 12 : 9)
          .attr('fill', ward.tier === 'hotspot' ? '#10b981' : '#f59e0b')
          .attr('fill-opacity', 0.6)
          .attr('stroke', isSelected ? '#ffffff' : '#38bdf8')
          .attr('stroke-width', 1.5);

        wNode.append('text')
          .attr('text-anchor', 'middle')
          .attr('y', 3)
          .attr('fill', '#ffffff')
          .attr('font-size', '8px')
          .attr('font-weight', 'bold')
          .text(ward.code || ward.name?.slice(0, 4) || 'Ward');
      });
    }

    // -----------------------------------------------------------------------
    // LAYER 3: VOTER INTERACTIONS
    // -----------------------------------------------------------------------
    if (layerVisibility.interactions && interactionPoints.length > 0) {
      const intGroup = g.append('g').attr('class', 'interactions-layer');
      interactionPoints.forEach(pt => {
        const lon = Number(pt.longitude || pt.lng || pt.x || 0);
        const lat = Number(pt.latitude || pt.lat || pt.y || 0);
        if (lon === 0 || lat === 0) return;
        const px = projection.x(lon);
        const py = projection.y(lat);

        intGroup.append('circle')
          .attr('cx', px)
          .attr('cy', py)
          .attr('r', 3)
          .attr('fill', '#34d399')
          .attr('opacity', 0.8);
      });
    }

    // -----------------------------------------------------------------------
    // LAYER 4: POLLING BOOTHS
    // -----------------------------------------------------------------------
    if (layerVisibility.booths && booths.length > 0) {
      const boothsGroup = g.append('g').attr('class', 'booths-layer');
      booths.forEach(booth => {
        const lat = Number(booth.latitude || booth.lat || 0);
        const lon = Number(booth.longitude || booth.lng || 0);
        if (lat === 0 || lon === 0) return;

        const bx = projection.x(lon);
        const by = projection.y(lat);
        const isSelected = selectedBooth?.id === booth.id;

        const bGroup = boothsGroup.append('g')
          .attr('transform', `translate(${bx}, ${by})`)
          .attr('class', 'cursor-pointer')
          .on('click', () => { if (onSelectBooth) onSelectBooth(booth); });

        bGroup.append('circle')
          .attr('r', isSelected ? 8 : 6)
          .attr('fill', '#3b82f6')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 1.5);

        bGroup.append('circle').attr('r', 2).attr('fill', '#ffffff');
      });
    }

    // -----------------------------------------------------------------------
    // LAYER 5: VOLUNTEER GPS BEACONS
    // -----------------------------------------------------------------------
    if (layerVisibility.volunteers && volunteers.length > 0) {
      const volGroup = g.append('g').attr('class', 'volunteers-gps-layer');
      volunteers.forEach(vol => {
        const lat = Number(vol.latitude || vol.lat || 0);
        const lon = Number(vol.longitude || vol.lng || 0);
        if (lat === 0 || lon === 0) return;

        const vx = projection.x(lon);
        const vy = projection.y(lat);
        const isSelected = selectedVolunteer?.id === vol.id;

        const vGroup = volGroup.append('g')
          .attr('transform', `translate(${vx}, ${vy})`)
          .attr('class', 'cursor-pointer')
          .on('click', () => { if (onSelectVolunteer) onSelectVolunteer(vol); });

        vGroup.append('circle')
          .attr('r', 12)
          .attr('fill', 'none')
          .attr('stroke', '#6366f1')
          .attr('stroke-width', 1.5)
          .attr('opacity', 0.7)
          .attr('class', 'animate-ping origin-center');

        vGroup.append('circle')
          .attr('r', isSelected ? 8 : 6.5)
          .attr('fill', '#4f46e5')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 1.5);

        vGroup.append('text')
          .attr('text-anchor', 'middle')
          .attr('y', 3)
          .attr('font-size', '8px')
          .attr('font-weight', 'black')
          .attr('fill', '#ffffff')
          .text(vol.volunteerName ? vol.volunteerName.charAt(0) : 'V');
      });
    }

    // Zoom & Pan
    const zoom = d3.zoom().scaleExtent([0.7, 5.0]).on('zoom', (event) => {
      g.attr('transform', event.transform);
      setZoomLevel(event.transform.k);
    });
    zoomBehaviorRef.current = zoom;
    svg.call(zoom);
    svg.call(zoom.transform, d3.zoomIdentity.translate(0, 0).scale(1.0));

  }, [wards, booths, volunteers, interactionPoints, selectedWard, selectedBooth, selectedVolunteer, activeLayerMode, layerVisibility, projection]);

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

  return (
    <div ref={containerRef} className={`relative w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl flex flex-col ${isFullscreen ? 'fixed inset-4 z-50 h-[calc(100vh-2rem)]' : 'h-[520px]'}`}>
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700/80 shadow-lg pointer-events-auto flex items-center space-x-2.5">
          <div className="flex items-center space-x-2">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span className="text-xs font-black text-white uppercase tracking-wider">
              {constituencyName} SECTOR MAP (D3 GEO-HEATMAP)
            </span>
          </div>
          <div className="h-3.5 w-px bg-slate-700" />
          <span className="text-[11px] font-bold text-slate-300">
            Layer: <strong className="text-amber-400 capitalize">{activeLayerMode}</strong>
          </span>
        </div>
        <div className="flex items-center space-x-1.5 pointer-events-auto">
          <button type="button" onClick={() => setIsFullscreen(!isFullscreen)} className="p-1.5 bg-slate-900/90 text-slate-300 hover:text-white border border-slate-700 rounded-xl shadow-md transition-colors cursor-pointer">
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="w-full h-full select-none cursor-grab active:cursor-grabbing" />
      <div ref={tooltipRef} className="absolute z-30 pointer-events-none px-3.5 py-2.5 bg-slate-900/95 text-slate-100 rounded-xl border border-slate-700 shadow-2xl backdrop-blur-md opacity-0 transition-opacity duration-150 max-w-xs" />

      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-end justify-between gap-2 pointer-events-none">
        <div className="bg-slate-900/90 backdrop-blur-md p-2.5 rounded-xl border border-slate-800 shadow-lg pointer-events-auto text-[10px] space-y-1.5">
          <div className="flex items-center justify-between text-slate-400 font-bold">
            <span>ENGAGEMENT CONTOUR SCALE</span>
            <span className="text-slate-300">D3 Heat Gradient</span>
          </div>
          <div className="flex items-center space-x-1">
            <span className="text-slate-400 text-[9px]">Coldspot</span>
            <div className="flex h-2 w-32 rounded-full overflow-hidden border border-slate-700">
              <div className="flex-1 bg-red-600" />
              <div className="flex-1 bg-amber-500" />
              <div className="flex-1 bg-emerald-500" />
              <div className="flex-1 bg-emerald-700" />
            </div>
            <span className="text-emerald-400 text-[9px] font-bold">Hotspot</span>
          </div>
        </div>

        <div className="bg-slate-900/90 backdrop-blur-md p-1.5 rounded-xl border border-slate-800 shadow-lg pointer-events-auto flex items-center space-x-1">
          <button type="button" onClick={handleZoomIn} className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"><ZoomIn className="w-4 h-4" /></button>
          <button type="button" onClick={handleZoomOut} className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"><ZoomOut className="w-4 h-4" /></button>
          <button type="button" onClick={handleResetZoom} className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"><RotateCcw className="w-4 h-4" /></button>
          <div className="h-4 w-px bg-slate-700 mx-1" />
          <span className="text-[10px] font-mono text-slate-400 px-1 font-bold">{Math.round(zoomLevel * 100)}%</span>
        </div>
      </div>
    </div>
  );
}
