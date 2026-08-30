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
  liveSimulating = false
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

  // D3 Color Scales for various metrics
  const colorScales = useMemo(() => {
    return {
      // Activity: Hotspots (Emerald/Teal) to Coldspots (Red/Crimson)
      activity: d3.scaleThreshold()
        .domain([35, 65, 80])
        .range(['#ef4444', '#f59e0b', '#10b981', '#047857']),

      // Volunteer Density: 0-5 (Red/Amber), 6-12 (Amber), 13+ (Emerald)
      volunteers: d3.scaleThreshold()
        .domain([5, 12, 18])
        .range(['#dc2626', '#f59e0b', '#10b981', '#059669']),

      // Voter Sentiment / Support: Red (<45%), Amber (45-60%), Emerald (>60%)
      sentiment: d3.scaleThreshold()
        .domain([45, 58, 68])
        .range(['#f43f5e', '#fbbf24', '#34d399', '#059669']),

      // Turnout Coverage: Red (<30%), Amber (30-65%), Emerald (>65%)
      coverage: d3.scaleThreshold()
        .domain([30, 60, 75])
        .range(['#e11d48', '#f59e0b', '#10b981', '#047857'])
    };
  }, []);

  // Main D3 Rendering Effect
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // Clear previous drawing for crisp reactive redraw

    // Define defs & gradient filters
    const defs = svg.append('defs');

    // Hotspot Radial Heat Gradient
    const hotGradient = defs.append('radialGradient')
      .attr('id', 'hotspot-glow')
      .attr('cx', '50%')
      .attr('cy', '50%')
      .attr('r', '50%');
    hotGradient.append('stop').attr('offset', '0%').attr('stop-color', '#10b981').attr('stop-opacity', 0.8);
    hotGradient.append('stop').attr('offset', '60%').attr('stop-color', '#059669').attr('stop-opacity', 0.4);
    hotGradient.append('stop').attr('offset', '100%').attr('stop-color', '#047857').attr('stop-opacity', 0.0);

    // Coldspot Radial Warning Gradient
    const coldGradient = defs.append('radialGradient')
      .attr('id', 'coldspot-glow')
      .attr('cx', '50%')
      .attr('cy', '50%')
      .attr('r', '50%');
    coldGradient.append('stop').attr('offset', '0%').attr('stop-color', '#ef4444').attr('stop-opacity', 0.85);
    coldGradient.append('stop').attr('offset', '60%').attr('stop-color', '#dc2626').attr('stop-opacity', 0.45);
    coldGradient.append('stop').attr('offset', '100%').attr('stop-color', '#991b1b').attr('stop-opacity', 0.0);

    // Moderate Gradient
    const modGradient = defs.append('radialGradient')
      .attr('id', 'moderate-glow')
      .attr('cx', '50%')
      .attr('cy', '50%')
      .attr('r', '50%');
    modGradient.append('stop').attr('offset', '0%').attr('stop-color', '#f59e0b').attr('stop-opacity', 0.7);
    modGradient.append('stop').attr('offset', '60%').attr('stop-color', '#d97706').attr('stop-opacity', 0.35);
    modGradient.append('stop').attr('offset', '100%').attr('stop-color', '#b45309').attr('stop-opacity', 0.0);

    // Subtle Grid pattern for tactical cartography feel
    const pattern = defs.append('pattern')
      .attr('id', 'telemetry-grid')
      .attr('width', 20)
      .attr('height', 20)
      .attr('patternUnits', 'userSpaceOnUse');
    pattern.append('path')
      .attr('d', 'M 20 0 L 0 0 0 20')
      .attr('fill', 'none')
      .attr('stroke', 'rgba(255, 255, 255, 0.04)')
      .attr('stroke-width', 1);

    // Main map container group for zoom & pan
    const g = svg.append('g').attr('class', 'map-root-group');
    gRef.current = g.node();

    // Map background layer with grid
    g.append('rect')
      .attr('width', width * 1.5)
      .attr('height', height * 1.5)
      .attr('x', -width * 0.25)
      .attr('y', -height * 0.25)
      .attr('fill', '#090d16')
      .attr('stroke', 'none');

    g.append('rect')
      .attr('width', width * 1.5)
      .attr('height', height * 1.5)
      .attr('x', -width * 0.25)
      .attr('y', -height * 0.25)
      .attr('fill', 'url(#telemetry-grid)')
      .attr('stroke', 'none');

    // Ganges River Aesthetic Contour Path (Varanasi east boundary)
    const riverPathData = "M 410,10 C 440,80 460,180 430,280 C 410,350 460,440 480,500";
    g.append('path')
      .attr('d', riverPathData)
      .attr('fill', 'none')
      .attr('stroke', '#0284c7')
      .attr('stroke-width', 18)
      .attr('stroke-linecap', 'round')
      .attr('opacity', 0.4)
      .attr('filter', 'blur(2px)');

    g.append('path')
      .attr('d', riverPathData)
      .attr('fill', 'none')
      .attr('stroke', '#38bdf8')
      .attr('stroke-width', 6)
      .attr('stroke-dasharray', '8 4')
      .attr('opacity', 0.8);

    g.append('text')
      .attr('x', 440)
      .attr('y', 270)
      .attr('fill', '#38bdf8')
      .attr('font-size', '10px')
      .attr('font-weight', 'bold')
      .attr('transform', 'rotate(78 440,270)')
      .attr('opacity', 0.7)
      .text('~ HOLY GANGA RIVER ~');

    // -----------------------------------------------------------------------
    // LAYER 1: HEATMAP RADIAL CONTOURS & GLOWS (High Activity vs Coldspots)
    // -----------------------------------------------------------------------
    if (layerVisibility.heatmap) {
      const heatGroup = g.append('g').attr('class', 'heatmap-layer');

      wards.forEach(ward => {
        const [cx, cy] = ward.centroid;
        const isHot = ward.tier === 'hotspot';
        const isCold = ward.tier === 'coldspot';
        const radius = isHot ? 75 : isCold ? 65 : 55;
        const fillUrl = isHot ? 'url(#hotspot-glow)' : isCold ? 'url(#coldspot-glow)' : 'url(#moderate-glow)';

        // Outer glow circle
        heatGroup.append('circle')
          .attr('cx', cx)
          .attr('cy', cy)
          .attr('r', radius)
          .attr('fill', fillUrl)
          .attr('pointer-events', 'none');

        // Animated pulse ring for critical coldspots and major hotspots
        if (isCold || isHot) {
          heatGroup.append('circle')
            .attr('cx', cx)
            .attr('cy', cy)
            .attr('r', radius * 0.7)
            .attr('fill', 'none')
            .attr('stroke', isCold ? '#ef4444' : '#10b981')
            .attr('stroke-width', 1.5)
            .attr('stroke-dasharray', isCold ? '3 3' : 'solid')
            .attr('opacity', 0.6)
            .attr('class', isCold ? 'animate-ping origin-center' : '');
        }
      });
    }

    // -----------------------------------------------------------------------
    // LAYER 2: WARD BOUNDARIES & CHOROPLETH POLYGONS
    // -----------------------------------------------------------------------
    if (layerVisibility.wards) {
      const wardsGroup = g.append('g').attr('class', 'wards-polygons-layer');

      const lineGenerator = d3.line()
        .x(d => d[0])
        .y(d => d[1])
        .curve(d3.curveLinearClosed);

      wards.forEach(ward => {
        const isSelected = selectedWard?.id === ward.id;
        const [cx, cy] = ward.centroid;

        // Metric value for coloring
        let metricVal = ward.engagementScore;
        let scale = colorScales.activity;

        if (activeLayerMode === 'volunteers') {
          metricVal = ward.activeVolunteers;
          scale = colorScales.volunteers;
        } else if (activeLayerMode === 'sentiment') {
          metricVal = ward.supportRate;
          scale = colorScales.sentiment;
        } else if (activeLayerMode === 'coverage') {
          metricVal = ward.coverageRate;
          scale = colorScales.coverage;
        }

        const baseFillColor = scale(metricVal);

        // Ward Polygon Path
        const polygon = wardsGroup.append('path')
          .datum(ward.svgBounds)
          .attr('d', lineGenerator)
          .attr('fill', baseFillColor)
          .attr('fill-opacity', isSelected ? 0.65 : 0.35)
          .attr('stroke', isSelected ? '#ffffff' : baseFillColor)
          .attr('stroke-width', isSelected ? 2.5 : 1.5)
          .attr('stroke-linejoin', 'round')
          .attr('class', 'transition-all duration-200 cursor-pointer')
          .style('cursor', 'pointer');

        // Polygon hover events
        polygon
          .on('mouseenter', function (event) {
            d3.select(this)
              .attr('fill-opacity', 0.6)
              .attr('stroke', '#ffffff')
              .attr('stroke-width', 2.5);

            if (tooltipRef.current) {
              const tooltip = d3.select(tooltipRef.current);
              tooltip
                .style('opacity', 1)
                .html(`
                  <div class="space-y-1 text-xs">
                    <div class="flex items-center justify-between gap-2 border-b border-slate-700 pb-1">
                      <strong class="text-white font-black">${ward.name} (${ward.code})</strong>
                      <span class="px-1.5 py-0.5 rounded text-[10px] font-black ${
                        ward.tier === 'hotspot' ? 'bg-emerald-500/20 text-emerald-300' :
                        ward.tier === 'coldspot' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                      }">${ward.category}</span>
                    </div>
                    <div class="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] pt-1">
                      <span class="text-slate-400">Coverage:</span>
                      <strong class="text-white text-right">${ward.coverageRate}% (${ward.contactedVoters.toLocaleString()} / ${ward.totalVoters.toLocaleString()})</strong>
                      <span class="text-slate-400">Support Ratio:</span>
                      <strong class="text-emerald-400 text-right">${ward.supportRate}%</strong>
                      <span class="text-slate-400">Active Volunteers:</span>
                      <strong class="text-blue-400 text-right">${ward.activeVolunteers} on duty</strong>
                      <span class="text-slate-400">Engagement Score:</span>
                      <strong class="text-amber-300 text-right">${ward.engagementScore}/100</strong>
                    </div>
                    <div class="text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                      Top Issue: <span class="text-slate-200">${ward.topIssues[0]}</span>
                    </div>
                  </div>
                `)
                .style('left', `${event.offsetX + 15}px`)
                .style('top', `${event.offsetY - 20}px`);
            }
          })
          .on('mousemove', function (event) {
            if (tooltipRef.current) {
              d3.select(tooltipRef.current)
                .style('left', `${event.offsetX + 15}px`)
                .style('top', `${event.offsetY - 20}px`);
            }
          })
          .on('mouseleave', function () {
            d3.select(this)
              .attr('fill-opacity', isSelected ? 0.65 : 0.35)
              .attr('stroke', isSelected ? '#ffffff' : baseFillColor)
              .attr('stroke-width', isSelected ? 2.5 : 1.5);

            if (tooltipRef.current) {
              d3.select(tooltipRef.current).style('opacity', 0);
            }
          })
          .on('click', function () {
            if (onSelectWard) onSelectWard(ward);
          });

        // Ward Centroid Label
        const labelGroup = wardsGroup.append('g')
          .attr('transform', `translate(${cx}, ${cy})`)
          .attr('class', 'pointer-events-none');

        // Background pill
        labelGroup.append('rect')
          .attr('x', -28)
          .attr('y', -10)
          .attr('width', 56)
          .attr('height', 20)
          .attr('rx', 5)
          .attr('fill', 'rgba(15, 23, 42, 0.85)')
          .attr('stroke', isSelected ? '#38bdf8' : 'rgba(255, 255, 255, 0.2)')
          .attr('stroke-width', 1);

        labelGroup.append('text')
          .attr('x', 0)
          .attr('y', 3)
          .attr('text-anchor', 'middle')
          .attr('fill', isSelected ? '#38bdf8' : '#ffffff')
          .attr('font-size', '9px')
          .attr('font-weight', 'bold')
          .text(ward.code);
      });
    }

    // -----------------------------------------------------------------------
    // LAYER 3: VOTER INTERACTION SCATTER POINTS
    // -----------------------------------------------------------------------
    if (layerVisibility.interactions && interactionPoints.length > 0) {
      const interactionGroup = g.append('g').attr('class', 'interactions-layer');

      interactionPoints.forEach(pt => {
        const isSupporter = pt.sentiment === 'Supporter';
        const isOpposition = pt.sentiment === 'Opposition';
        const ptColor = isSupporter ? '#34d399' : isOpposition ? '#f43f5e' : '#fbbf24';

        interactionGroup.append('circle')
          .attr('cx', pt.x)
          .attr('cy', pt.y)
          .attr('r', 2.8)
          .attr('fill', ptColor)
          .attr('opacity', 0.75)
          .attr('stroke', '#090d16')
          .attr('stroke-width', 0.7)
          .attr('class', 'cursor-pointer')
          .on('mouseenter', function (event) {
            d3.select(this).attr('r', 5).attr('opacity', 1);
            if (tooltipRef.current) {
              d3.select(tooltipRef.current)
                .style('opacity', 1)
                .html(`
                  <div class="text-[11px] space-y-0.5">
                    <strong class="text-white block">${pt.voterName}</strong>
                    <div class="text-slate-300">Channel: <span class="font-bold text-white">${pt.channel}</span></div>
                    <div class="text-slate-300">Sentiment: <span class="font-bold ${isSupporter ? 'text-emerald-400' : isOpposition ? 'text-rose-400' : 'text-amber-400'}">${pt.sentiment}</span></div>
                    <div class="text-[10px] text-slate-400">${pt.wardName} • ${pt.timestamp}</div>
                  </div>
                `)
                .style('left', `${event.offsetX + 10}px`)
                .style('top', `${event.offsetY - 15}px`);
            }
          })
          .on('mouseleave', function () {
            d3.select(this).attr('r', 2.8).attr('opacity', 0.75);
            if (tooltipRef.current) d3.select(tooltipRef.current).style('opacity', 0);
          });
      });
    }

    // -----------------------------------------------------------------------
    // LAYER 4: POLLING BOOTH PINS & CRITICAL NODES
    // -----------------------------------------------------------------------
    if (layerVisibility.booths && booths.length > 0) {
      const boothsGroup = g.append('g').attr('class', 'booths-layer');

      booths.forEach(booth => {
        const isSelected = selectedBooth?.id === booth.id;
        const isCritical = booth.isCritical;
        const isLow = booth.coveragePct < 30;

        const bGroup = boothsGroup.append('g')
          .attr('transform', `translate(${booth.x}, ${booth.y})`)
          .attr('class', 'cursor-pointer')
          .on('click', () => {
            if (onSelectBooth) onSelectBooth(booth);
          })
          .on('mouseenter', function (event) {
            if (tooltipRef.current) {
              d3.select(tooltipRef.current)
                .style('opacity', 1)
                .html(`
                  <div class="space-y-1 text-xs">
                    <div class="flex items-center space-x-1.5 border-b border-slate-700 pb-1">
                      <span class="w-2 h-2 rounded-full ${isLow ? 'bg-red-500' : 'bg-emerald-500'}"></span>
                      <strong class="text-white">${booth.name}</strong>
                    </div>
                    <div class="text-[11px] grid grid-cols-2 gap-1">
                      <span class="text-slate-400">Voters:</span>
                      <span class="text-white font-bold text-right">${booth.contactedVoters} / ${booth.registeredVoters} (${booth.coveragePct}%)</span>
                      <span class="text-slate-400">Support Ratio:</span>
                      <span class="text-emerald-400 font-bold text-right">${booth.supporterPct}%</span>
                      <span class="text-slate-400">Volunteers:</span>
                      <span class="text-blue-300 text-right font-bold">${booth.assignedVolunteers?.length || 0} active</span>
                    </div>
                    ${isCritical ? `<div class="text-[10px] text-amber-300 font-medium">⚠️ ${booth.reason}</div>` : ''}
                  </div>
                `)
                .style('left', `${event.offsetX + 15}px`)
                .style('top', `${event.offsetY - 20}px`);
            }
          })
          .on('mouseleave', () => {
            if (tooltipRef.current) d3.select(tooltipRef.current).style('opacity', 0);
          });

        // Outer Pin Ring
        bGroup.append('circle')
          .attr('r', isSelected ? 8 : 6)
          .attr('fill', isLow ? '#ef4444' : '#3b82f6')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', isSelected ? 2 : 1)
          .attr('filter', isCritical ? 'drop-shadow(0 0 4px rgba(239,68,68,0.8))' : 'none');

        // Inner marker dot
        bGroup.append('circle')
          .attr('r', 2)
          .attr('fill', '#ffffff');
      });
    }

    // -----------------------------------------------------------------------
    // LAYER 5: LIVE VOLUNTEER GPS BEACONS & PULSES
    // -----------------------------------------------------------------------
    if (layerVisibility.volunteers && volunteers.length > 0) {
      const volGroup = g.append('g').attr('class', 'volunteers-gps-layer');

      volunteers.forEach((vol, idx) => {
        const isSelected = selectedVolunteer?.id === vol.id;
        const vGroup = volGroup.append('g')
          .attr('transform', `translate(${vol.x}, ${vol.y})`)
          .attr('class', 'cursor-pointer')
          .on('click', () => {
            if (onSelectVolunteer) onSelectVolunteer(vol);
          })
          .on('mouseenter', function (event) {
            if (tooltipRef.current) {
              d3.select(tooltipRef.current)
                .style('opacity', 1)
                .html(`
                  <div class="space-y-1 text-xs">
                    <div class="flex items-center justify-between gap-2 border-b border-slate-700 pb-1">
                      <strong class="text-white">${vol.volunteerName}</strong>
                      <span class="px-1.5 py-0.5 rounded text-[9px] font-black bg-indigo-500/20 text-indigo-300">LIVE GPS</span>
                    </div>
                    <div class="text-[11px] grid grid-cols-2 gap-1 text-slate-300">
                      <span>Duty Action:</span>
                      <strong class="text-white text-right">${vol.actionType}</strong>
                      <span>Today Interactions:</span>
                      <strong class="text-emerald-400 text-right">${vol.todayInteractions} logged</strong>
                      <span>Speed:</span>
                      <strong class="text-amber-300 text-right">${vol.speedPerHour} / hr</strong>
                      <span>Battery:</span>
                      <strong class="text-slate-200 text-right">${vol.batteryLevel}%</strong>
                    </div>
                    <div class="text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                      Ward: <span class="text-white font-medium">${vol.wardName}</span> • ${vol.lastPing}
                    </div>
                  </div>
                `)
                .style('left', `${event.offsetX + 15}px`)
                .style('top', `${event.offsetY - 20}px`);
            }
          })
          .on('mouseleave', () => {
            if (tooltipRef.current) d3.select(tooltipRef.current).style('opacity', 0);
          });

        // Pulsing radar ripple ring
        vGroup.append('circle')
          .attr('r', 12)
          .attr('fill', 'none')
          .attr('stroke', '#6366f1')
          .attr('stroke-width', 1.5)
          .attr('opacity', 0.7)
          .attr('class', 'animate-ping origin-center');

        // Center volunteer Avatar Badge
        vGroup.append('circle')
          .attr('r', isSelected ? 8 : 6.5)
          .attr('fill', '#4f46e5')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 1.5);

        // Initial initial letter
        vGroup.append('text')
          .attr('text-anchor', 'middle')
          .attr('y', 3)
          .attr('font-size', '8px')
          .attr('font-weight', 'black')
          .attr('fill', '#ffffff')
          .text(vol.volunteerName ? vol.volunteerName.charAt(0) : 'V');
      });
    }

    // -----------------------------------------------------------------------
    // D3 ZOOM & PAN INTEGRATION
    // -----------------------------------------------------------------------
    const zoom = d3.zoom()
      .scaleExtent([0.7, 5.0])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
        setZoomLevel(event.transform.k);
      });

    zoomBehaviorRef.current = zoom;
    svg.call(zoom);

    // Initial default zoom & center
    svg.call(zoom.transform, d3.zoomIdentity.translate(20, 10).scale(1.0));

  }, [
    wards,
    booths,
    volunteers,
    interactionPoints,
    selectedWard,
    selectedBooth,
    selectedVolunteer,
    activeLayerMode,
    layerVisibility,
    colorScales
  ]);

  // Programmatic Zoom Controls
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
      d3.select(svgRef.current).transition().duration(400).call(
        zoomBehaviorRef.current.transform,
        d3.zoomIdentity.translate(20, 10).scale(1.0)
      );
    }
  };

  const handleCenterOnZone = (tier) => {
    const targetWard = wards.find(w => w.tier === tier);
    if (targetWard && svgRef.current && zoomBehaviorRef.current) {
      const [cx, cy] = targetWard.centroid;
      const scale = 1.8;
      const x = width / 2 - cx * scale;
      const y = height / 2 - cy * scale;

      d3.select(svgRef.current).transition().duration(500).call(
        zoomBehaviorRef.current.transform,
        d3.zoomIdentity.translate(x, y).scale(scale)
      );
      if (onSelectWard) onSelectWard(targetWard);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl flex flex-col ${
        isFullscreen ? 'fixed inset-4 z-50 h-[calc(100vh-2rem)]' : 'h-[520px]'
      }`}
    >
      {/* Top Map HUD Bar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Left HUD: Title & Layer Mode Indicator */}
        <div className="bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700/80 shadow-lg pointer-events-auto flex items-center space-x-2.5">
          <div className="flex items-center space-x-2">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span className="text-xs font-black text-white uppercase tracking-wider">
              VARANASI SECTOR MAP (D3 GEO-HEATMAP)
            </span>
          </div>

          <div className="h-3.5 w-px bg-slate-700" />

          <span className="text-[11px] font-bold text-slate-300">
            Layer: <strong className="text-amber-400 capitalize">{activeLayerMode}</strong>
          </span>

          {liveSimulating && (
            <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span>LIVE PINGS</span>
            </span>
          )}
        </div>

        {/* Right HUD: Quick Telemetry Navigator & Fullscreen */}
        <div className="flex items-center space-x-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => handleCenterOnZone('coldspot')}
            className="px-2.5 py-1.5 bg-rose-950/80 hover:bg-rose-900/90 text-rose-300 border border-rose-800/80 rounded-xl text-[11px] font-black flex items-center space-x-1 shadow-md transition-colors cursor-pointer"
            title="Jump to Low-Engagement Coldspots needing urgent support"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            <span>Focus Coldspots</span>
          </button>

          <button
            type="button"
            onClick={() => handleCenterOnZone('hotspot')}
            className="px-2.5 py-1.5 bg-emerald-950/80 hover:bg-emerald-900/90 text-emerald-300 border border-emerald-800/80 rounded-xl text-[11px] font-black flex items-center space-x-1 shadow-md transition-colors cursor-pointer"
            title="Jump to High-Activity Hotspot Strongholds"
          >
            <Flame className="w-3.5 h-3.5 text-emerald-400" />
            <span>Focus Hotspots</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 bg-slate-900/90 text-slate-300 hover:text-white border border-slate-700 rounded-xl shadow-md transition-colors cursor-pointer"
            title={isFullscreen ? 'Exit Fullscreen' : 'Expand Map'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Interactive D3 SVG Stage */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full select-none cursor-grab active:cursor-grabbing"
      />

      {/* Floating D3 Tooltip */}
      <div
        ref={tooltipRef}
        className="absolute z-30 pointer-events-none px-3.5 py-2.5 bg-slate-900/95 text-slate-100 rounded-xl border border-slate-700 shadow-2xl backdrop-blur-md opacity-0 transition-opacity duration-150 max-w-xs"
        style={{ transform: 'translate(0, 0)' }}
      />

      {/* Bottom Floating Legend & Map Controls Bar */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-end justify-between gap-2 pointer-events-none">
        {/* Color Scale Legend */}
        <div className="bg-slate-900/90 backdrop-blur-md p-2.5 rounded-xl border border-slate-800 shadow-lg pointer-events-auto text-[10px] space-y-1.5">
          <div className="flex items-center justify-between text-slate-400 font-bold">
            <span>ENGAGEMENT CONTOUR SCALE</span>
            <span className="text-slate-300">D3 Heat Gradient</span>
          </div>

          <div className="flex items-center space-x-1">
            <span className="text-slate-400 text-[9px]">Coldspot</span>
            <div className="flex h-2 w-32 rounded-full overflow-hidden border border-slate-700">
              <div className="flex-1 bg-red-600" title="<35% Low Engagement" />
              <div className="flex-1 bg-amber-500" title="35-65% Moderate" />
              <div className="flex-1 bg-emerald-500" title="65-80% Active" />
              <div className="flex-1 bg-emerald-700" title=">80% High Stronghold" />
            </div>
            <span className="text-emerald-400 text-[9px] font-bold">Hotspot</span>
          </div>

          <div className="flex items-center space-x-3 text-[9px] text-slate-300 pt-0.5">
            <span className="flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
              <span>Volunteer GPS</span>
            </span>
            <span className="flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              <span>Polling Booth</span>
            </span>
            <span className="flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Voter Canvassed</span>
            </span>
          </div>
        </div>

        {/* Zoom & Compass Controls */}
        <div className="bg-slate-900/90 backdrop-blur-md p-1.5 rounded-xl border border-slate-800 shadow-lg pointer-events-auto flex items-center space-x-1">
          <button
            type="button"
            onClick={handleZoomIn}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetZoom}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Reset Map View"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <div className="h-4 w-px bg-slate-700 mx-1" />
          <span className="text-[10px] font-mono text-slate-400 px-1 font-bold">
            {Math.round(zoomLevel * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
}
