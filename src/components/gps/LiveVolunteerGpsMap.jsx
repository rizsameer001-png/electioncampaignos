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
  Sparkles,
  LocateFixed,
  Send,
  Loader2,
  AlertCircle
} from 'lucide-react';

export default function LiveVolunteerGpsMap({
  wards = [],
  booths = [],
  volunteers = [],
  selectedVolunteer = null,
  selectedWard = null,
  selectedBooth = null,
  onSelectVolunteer,
  onSelectWard,
  onSelectBooth,
  mapTheme = 'tactical', // 'tactical' | 'satellite' | 'clean'
  showWards = true,
  showBooths = true,
  showCoverageRadius = true,
  showBreadcrumbs = true,
  showDispatchVectors = true,
  dispatchTarget = null, // { wardId, boothId, x, y }
  liveSimulating = false,
  userLiveLocation = null, // { lat, lng, mapX, mapY }
  scopeTitle = '',
  centerCoordinates = null, // { lat, lng }
  isLoading = false,
  error = null
}) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const gRef = useRef(null);
  const zoomBehaviorRef = useRef(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [hoveredEntity, setHoveredEntity] = useState(null);

  // Map viewport dimensions
  const width = 560;
  const height = 520;

  // Derive dynamic map center coordinates from authoritative data or active volunteers
  const activeCoordinates = useMemo(() => {
    if (centerCoordinates && typeof centerCoordinates.lat === 'number' && typeof centerCoordinates.lng === 'number') {
      return centerCoordinates;
    }
    const validWithCoords = volunteers.filter(v => typeof v.lat === 'number' && typeof v.lng === 'number' && v.lat !== 0 && v.lng !== 0);
    if (validWithCoords.length > 0) {
      const avgLat = validWithCoords.reduce((sum, v) => sum + v.lat, 0) / validWithCoords.length;
      const avgLng = validWithCoords.reduce((sum, v) => sum + v.lng, 0) / validWithCoords.length;
      return { lat: avgLat, lng: avgLng };
    }
    return null;
  }, [centerCoordinates, volunteers]);

  // Format coordinate string truthfully
  const formattedCoordinates = useMemo(() => {
    if (!activeCoordinates) return null;
    const { lat, lng } = activeCoordinates;
    const latStr = `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'N' : 'S'}`;
    const lngStr = `${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? 'E' : 'W'}`;
    return `${latStr}, ${lngStr}`;
  }, [activeCoordinates]);

  // Dynamically project real coordinates to SVG mapX and mapY if needed
  const projectedVolunteers = useMemo(() => {
    const validLats = volunteers.map(v => parseFloat(v.lat)).filter(n => !isNaN(n) && n !== 0);
    const validLngs = volunteers.map(v => parseFloat(v.lng)).filter(n => !isNaN(n) && n !== 0);

    if (validLats.length > 0 && validLngs.length > 0) {
      const minLat = Math.min(...validLats);
      const maxLat = Math.max(...validLats);
      const minLng = Math.min(...validLngs);
      const maxLng = Math.max(...validLngs);
      const latSpan = maxLat - minLat || 0.04;
      const lngSpan = maxLng - minLng || 0.04;

      return volunteers.map((vol, idx) => {
        let mx = vol.mapX;
        let my = vol.mapY;

        if ((typeof mx !== 'number' || typeof my !== 'number') && vol.lat && vol.lng) {
          const normX = (vol.lng - minLng) / lngSpan;
          const normY = 1 - (vol.lat - minLat) / latSpan;
          mx = Math.round(normX * (width - 160) + 80);
          my = Math.round(normY * (height - 160) + 80);
        }

        return {
          ...vol,
          mapX: typeof mx === 'number' ? mx : 100 + (idx * 60) % (width - 160),
          mapY: typeof my === 'number' ? my : 100 + (idx * 50) % (height - 160)
        };
      });
    }

    return volunteers;
  }, [volunteers]);

  // Zoom to a specific coordinate helper
  const zoomToPoint = (x, y, scale = 2) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.transition()
      .duration(750)
      .call(
        zoomBehaviorRef.current.transform,
        d3.zoomIdentity
          .translate(width / 2, height / 2)
          .scale(scale)
          .translate(-x, -y)
      );
  };

  // Reset Zoom helper
  const handleResetZoom = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.transition()
      .duration(600)
      .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
    setZoomLevel(1);
  };

  const handleZoomIn = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.transition().duration(300).call(zoomBehaviorRef.current.scaleBy, 1.3);
  };

  const handleZoomOut = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.transition().duration(300).call(zoomBehaviorRef.current.scaleBy, 0.75);
  };

  // Center on selected volunteer if active
  useEffect(() => {
    if (selectedVolunteer && selectedVolunteer.mapX && selectedVolunteer.mapY) {
      zoomToPoint(selectedVolunteer.mapX, selectedVolunteer.mapY, 2.2);
    }
  }, [selectedVolunteer?.id]);

  // Main D3 Rendering Effect
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');

    // 1. Gradients for Coverage Auras
    const activeRadiusGradient = defs.append('radialGradient')
      .attr('id', 'volunteer-coverage-glow')
      .attr('cx', '50%')
      .attr('cy', '50%')
      .attr('r', '50%');
    activeRadiusGradient.append('stop').attr('offset', '0%').attr('stop-color', '#3b82f6').attr('stop-opacity', 0.35);
    activeRadiusGradient.append('stop').attr('offset', '70%').attr('stop-color', '#2563eb').attr('stop-opacity', 0.12);
    activeRadiusGradient.append('stop').attr('offset', '100%').attr('stop-color', '#1d4ed8').attr('stop-opacity', 0.0);

    // 2. High Coverage Hotspot Gradient
    const hotGradient = defs.append('radialGradient')
      .attr('id', 'hotspot-ward-glow')
      .attr('cx', '50%').attr('cy', '50%').attr('r', '50%');
    hotGradient.append('stop').attr('offset', '0%').attr('stop-color', '#10b981').attr('stop-opacity', 0.45);
    hotGradient.append('stop').attr('offset', '100%').attr('stop-color', '#059669').attr('stop-opacity', 0.0);

    // 3. Coldspot Warning Gradient
    const coldGradient = defs.append('radialGradient')
      .attr('id', 'coldspot-ward-glow')
      .attr('cx', '50%').attr('cy', '50%').attr('r', '50%');
    coldGradient.append('stop').attr('offset', '0%').attr('stop-color', '#ef4444').attr('stop-opacity', 0.55);
    coldGradient.append('stop').attr('offset', '100%').attr('stop-color', '#b91c1c').attr('stop-opacity', 0.0);

    // 4. Tactical Grid Pattern
    const gridPattern = defs.append('pattern')
      .attr('id', 'tactical-grid-pattern')
      .attr('width', 28)
      .attr('height', 28)
      .attr('patternUnits', 'userSpaceOnUse');
    gridPattern.append('path')
      .attr('d', 'M 28 0 L 0 0 0 28')
      .attr('fill', 'none')
      .attr('stroke', mapTheme === 'tactical' ? 'rgba(56, 189, 248, 0.06)' : 'rgba(15, 23, 42, 0.06)')
      .attr('stroke-width', 1);

    // 5. Marker Shadow Filter
    const filter = defs.append('filter')
      .attr('id', 'marker-shadow')
      .attr('x', '-30%').attr('y', '-30%').attr('width', '160%').attr('height', '160%');
    filter.append('feDropShadow')
      .attr('dx', '0').attr('dy', '2').attr('stdDeviation', '3').attr('flood-color', '#000000').attr('flood-opacity', '0.6');

    // Root zoom group
    const g = svg.append('g').attr('class', 'gps-map-root-group');
    gRef.current = g.node();

    // Map Base Canvas Background
    const bgColor = mapTheme === 'tactical' ? '#080d1a' : mapTheme === 'satellite' ? '#0b1320' : '#f8fafc';
    g.append('rect')
      .attr('width', width * 1.8)
      .attr('height', height * 1.8)
      .attr('x', -width * 0.4)
      .attr('y', -height * 0.4)
      .attr('fill', bgColor);

    g.append('rect')
      .attr('width', width * 1.8)
      .attr('height', height * 1.8)
      .attr('x', -width * 0.4)
      .attr('y', -height * 0.4)
      .attr('fill', 'url(#tactical-grid-pattern)');

    // ------------------------------------------------------------------------
    // LAYER 1: WARDS & SECTOR BOUNDARIES
    // ------------------------------------------------------------------------
    if (showWards && wards && wards.length > 0) {
      const wardLayer = g.append('g').attr('class', 'wards-layer');

      wards.forEach(ward => {
        if (!ward.svgBounds || ward.svgBounds.length === 0) return;

        const isSelected = selectedWard && selectedWard.id === ward.id;
        const isColdspot = ward.tier === 'coldspot';
        const isHotspot = ward.tier === 'hotspot';

        // Polygon points string
        const pointsStr = ward.svgBounds.map(pt => pt.join(',')).join(' ');

        // Background polygon
        wardLayer.append('polygon')
          .attr('points', pointsStr)
          .attr('fill', isHotspot ? 'rgba(16, 185, 129, 0.12)' : isColdspot ? 'rgba(239, 68, 68, 0.16)' : 'rgba(245, 158, 11, 0.10)')
          .attr('stroke', isSelected ? '#3b82f6' : isHotspot ? '#10b981' : isColdspot ? '#ef4444' : '#f59e0b')
          .attr('stroke-width', isSelected ? 2.5 : 1.2)
          .attr('stroke-dasharray', isColdspot ? '4 2' : 'none')
          .attr('class', 'cursor-pointer transition-all')
          .on('mouseenter', function (event) {
            d3.select(this)
              .attr('fill-opacity', 0.35)
              .attr('stroke-width', 2.5);
            setHoveredEntity({
              type: 'ward',
              data: ward,
              screenX: event.pageX,
              screenY: event.pageY
            });
          })
          .on('mouseleave', function () {
            d3.select(this)
              .attr('fill-opacity', 1)
              .attr('stroke-width', isSelected ? 2.5 : 1.2);
            setHoveredEntity(null);
          })
          .on('click', () => {
            if (onSelectWard) onSelectWard(ward);
          });

        // Ward Centroid Label
        if (ward.centroid) {
          const [cx, cy] = ward.centroid;

          // Radial glow behind label for contrast
          wardLayer.append('circle')
            .attr('cx', cx)
            .attr('cy', cy)
            .attr('r', 16)
            .attr('fill', isHotspot ? 'url(#hotspot-ward-glow)' : isColdspot ? 'url(#coldspot-ward-glow)' : 'transparent');

          // Ward Code Pill
          const labelGroup = wardLayer.append('g')
            .attr('transform', `translate(${cx}, ${cy})`)
            .attr('class', 'pointer-events-none');

          labelGroup.append('rect')
            .attr('x', -24)
            .attr('y', -8)
            .attr('width', 48)
            .attr('height', 16)
            .attr('rx', 4)
            .attr('fill', isHotspot ? '#065f46' : isColdspot ? '#991b1b' : '#78350f')
            .attr('stroke', isHotspot ? '#34d399' : isColdspot ? '#f87171' : '#fbbf24')
            .attr('stroke-width', 0.8)
            .attr('opacity', 0.9);

          labelGroup.append('text')
            .attr('text-anchor', 'middle')
            .attr('y', 3.5)
            .attr('fill', '#ffffff')
            .attr('font-size', '9px')
            .attr('font-weight', 'bold')
            .text(ward.code || ward.name || 'WARD');
        }
      });
    }

    // ------------------------------------------------------------------------
    // LAYER 2: POLLING BOOTH NODES
    // ------------------------------------------------------------------------
    if (showBooths && booths && booths.length > 0) {
      const boothLayer = g.append('g').attr('class', 'booths-layer');

      booths.forEach(booth => {
        if (typeof booth.x !== 'number' || typeof booth.y !== 'number') return;

        const isSelected = selectedBooth && (selectedBooth.id === booth.id || selectedBooth.boothCode === booth.id);
        const isCritical = booth.isCritical;

        const bGroup = boothLayer.append('g')
          .attr('transform', `translate(${booth.x}, ${booth.y})`)
          .attr('class', 'cursor-pointer')
          .on('mouseenter', function (event) {
            d3.select(this).select('.booth-pin').attr('transform', 'scale(1.3)');
            setHoveredEntity({
              type: 'booth',
              data: booth,
              screenX: event.pageX,
              screenY: event.pageY
            });
          })
          .on('mouseleave', function () {
            d3.select(this).select('.booth-pin').attr('transform', 'scale(1)');
            setHoveredEntity(null);
          })
          .on('click', () => {
            if (onSelectBooth) onSelectBooth(booth);
          });

        // Outer glow
        bGroup.append('circle')
          .attr('r', 10)
          .attr('fill', isCritical ? 'rgba(239, 68, 68, 0.2)' : 'rgba(59, 130, 246, 0.15)');

        // Booth Pin Center
        bGroup.append('circle')
          .attr('class', 'booth-pin transition-all')
          .attr('r', isSelected ? 6 : 4.5)
          .attr('fill', isCritical ? '#ef4444' : '#3b82f6')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 1.5)
          .attr('filter', 'url(#marker-shadow)');

        if (isCritical) {
          bGroup.append('circle')
            .attr('r', 12)
            .attr('fill', 'none')
            .attr('stroke', '#ef4444')
            .attr('stroke-width', 1)
            .attr('stroke-dasharray', '2 2')
            .attr('opacity', 0.85);
        }
      });
    }

    // ------------------------------------------------------------------------
    // LAYER 3: VOLUNTEER BREADCRUMB ROUTES & MOVEMENT TRACKS
    // ------------------------------------------------------------------------
    if (showBreadcrumbs && projectedVolunteers && projectedVolunteers.length > 0) {
      const breadcrumbLayer = g.append('g').attr('class', 'breadcrumbs-layer');

      projectedVolunteers.forEach(vol => {
        if (!vol.breadcrumbs || vol.breadcrumbs.length < 2) return;
        const isSelected = selectedVolunteer && selectedVolunteer.id === vol.id;

        const lineGenerator = d3.line()
          .x(d => d.x || d.mapX || 0)
          .y(d => d.y || d.mapY || 0)
          .curve(d3.curveCatmullRom.alpha(0.5));

        breadcrumbLayer.append('path')
          .datum(vol.breadcrumbs)
          .attr('d', lineGenerator)
          .attr('fill', 'none')
          .attr('stroke', isSelected ? '#60a5fa' : 'rgba(96, 165, 250, 0.35)')
          .attr('stroke-width', isSelected ? 2.5 : 1.5)
          .attr('stroke-dasharray', '4 3')
          .attr('opacity', isSelected ? 1 : 0.6);

        // Small nodes along breadcrumbs
        vol.breadcrumbs.slice(0, -1).forEach(pt => {
          breadcrumbLayer.append('circle')
            .attr('cx', pt.x || pt.mapX || 0)
            .attr('cy', pt.y || pt.mapY || 0)
            .attr('r', isSelected ? 2.5 : 1.5)
            .attr('fill', isSelected ? '#93c5fd' : '#64748b')
            .attr('opacity', 0.7);
        });
      });
    }

    // ------------------------------------------------------------------------
    // LAYER 4: DISPATCH REINFORCEMENT VECTORS
    // ------------------------------------------------------------------------
    if (showDispatchVectors && dispatchTarget && selectedVolunteer) {
      const vectorLayer = g.append('g').attr('class', 'dispatch-vector-layer');

      const startX = selectedVolunteer.mapX;
      const startY = selectedVolunteer.mapY;
      const targetX = dispatchTarget.x;
      const targetY = dispatchTarget.y;

      // Glowing dashed dispatch vector
      vectorLayer.append('line')
        .attr('x1', startX)
        .attr('y1', startY)
        .attr('x2', targetX)
        .attr('y2', targetY)
        .attr('stroke', '#a855f7')
        .attr('stroke-width', 3)
        .attr('stroke-dasharray', '6 4')
        .attr('opacity', 0.9);

      // Target marker
      vectorLayer.append('circle')
        .attr('cx', targetX)
        .attr('cy', targetY)
        .attr('r', 18)
        .attr('fill', 'none')
        .attr('stroke', '#a855f7')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '4 2')
        .attr('class', 'animate-pulse');

      vectorLayer.append('text')
        .attr('x', (startX + targetX) / 2)
        .attr('y', (startY + targetY) / 2 - 8)
        .attr('fill', '#c084fc')
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .attr('text-anchor', 'middle')
        .text('🚀 REINFORCEMENT DISPATCH ROUTE');
    }

    // ------------------------------------------------------------------------
    // LAYER 5: LIVE VOLUNTEER GPS BEACONS & COVERAGE RADII
    // ------------------------------------------------------------------------
    if (projectedVolunteers && projectedVolunteers.length > 0) {
      const volunteerLayer = g.append('g').attr('class', 'volunteers-layer');

      projectedVolunteers.forEach(vol => {
        if (typeof vol.mapX !== 'number' || typeof vol.mapY !== 'number') return;

        const isSelected = selectedVolunteer && (selectedVolunteer.id === vol.id || selectedVolunteer.volunteerId === vol.volunteerId);
        const isActiveCanvassing = vol.status === 'Active Canvassing' || vol.status === 'Voter Survey';
        const isOnBreak = vol.status === 'On Break';
        const isLowBattery = vol.batteryLevel < 25;

        const vGroup = volunteerLayer.append('g')
          .attr('transform', `translate(${vol.mapX}, ${vol.mapY})`)
          .attr('class', 'cursor-pointer')
          .on('mouseenter', function (event) {
            d3.select(this).select('.beacon-core').attr('transform', 'scale(1.25)');
            setHoveredEntity({
              type: 'volunteer',
              data: vol,
              screenX: event.pageX,
              screenY: event.pageY
            });
          })
          .on('mouseleave', function () {
            d3.select(this).select('.beacon-core').attr('transform', 'scale(1)');
            setHoveredEntity(null);
          })
          .on('click', () => {
            if (onSelectVolunteer) onSelectVolunteer(vol);
          });

        // 1. Real-Time Coverage Footprint Aura
        if (showCoverageRadius && isActiveCanvassing) {
          vGroup.append('circle')
            .attr('r', 28)
            .attr('fill', 'url(#volunteer-coverage-glow)')
            .attr('stroke', 'rgba(59, 130, 246, 0.25)')
            .attr('stroke-width', 0.8);
        }

        // 2. Animated Pulsing Beacon Ripple
        if (isActiveCanvassing) {
          vGroup.append('circle')
            .attr('r', isSelected ? 18 : 14)
            .attr('fill', 'none')
            .attr('stroke', '#3b82f6')
            .attr('stroke-width', 1.5)
            .attr('opacity', 0.8)
            .attr('class', 'animate-ping')
            .style('animation-duration', '2.5s');
        }

        // 3. Status Ring
        const ringColor = isLowBattery
          ? '#ef4444'
          : isOnBreak
          ? '#f59e0b'
          : isActiveCanvassing
          ? '#10b981'
          : '#64748b';

        vGroup.append('circle')
          .attr('r', isSelected ? 12 : 9)
          .attr('fill', '#0f172a')
          .attr('stroke', ringColor)
          .attr('stroke-width', isSelected ? 2.5 : 2)
          .attr('filter', 'url(#marker-shadow)');

        // 4. Center Dot
        const beaconCore = vGroup.append('g')
          .attr('class', 'beacon-core transition-transform duration-200');

        beaconCore.append('circle')
          .attr('r', isSelected ? 7 : 5)
          .attr('fill', ringColor);

        // 5. Name Label Tag
        const namePill = vGroup.append('g')
          .attr('transform', `translate(0, ${isSelected ? 18 : 14})`)
          .attr('class', 'pointer-events-none');

        const firstName = (vol.name || 'Volunteer').split(' ')[0];
        const nameWidth = firstName.length * 6 + 14;

        namePill.append('rect')
          .attr('x', -nameWidth / 2)
          .attr('y', -6)
          .attr('width', nameWidth)
          .attr('height', 13)
          .attr('rx', 4)
          .attr('fill', isSelected ? '#1e3a8a' : 'rgba(15, 23, 42, 0.85)')
          .attr('stroke', isSelected ? '#60a5fa' : 'rgba(255, 255, 255, 0.15)')
          .attr('stroke-width', 0.7);

        namePill.append('text')
          .attr('text-anchor', 'middle')
          .attr('y', 3.5)
          .attr('fill', '#ffffff')
          .attr('font-size', '8px')
          .attr('font-weight', 'bold')
          .text(firstName);
      });
    }

    // ------------------------------------------------------------------------
    // LAYER 6: REAL DEVICE GPS BEACON (USER'S CURRENT LOCATION)
    // ------------------------------------------------------------------------
    if (userLiveLocation && userLiveLocation.mapX && userLiveLocation.mapY) {
      const userG = g.append('g')
        .attr('transform', `translate(${userLiveLocation.mapX}, ${userLiveLocation.mapY})`)
        .attr('class', 'user-live-gps-beacon');

      userG.append('circle')
        .attr('r', 32)
        .attr('fill', 'rgba(168, 85, 247, 0.15)')
        .attr('stroke', '#a855f7')
        .attr('stroke-width', 1)
        .attr('class', 'animate-ping');

      userG.append('circle')
        .attr('r', 10)
        .attr('fill', '#9333ea')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 2);

      userG.append('text')
        .attr('text-anchor', 'middle')
        .attr('y', 20)
        .attr('fill', '#d8b4fe')
        .attr('font-size', '9px')
        .attr('font-weight', '900')
        .text('YOU (DEVICE GPS)');
    }

    // ------------------------------------------------------------------------
    // ZOOM & PAN INTERACTION BEHAVIOR
    // ------------------------------------------------------------------------
    const zoom = d3.zoom()
      .scaleExtent([0.7, 5])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
        setZoomLevel(event.transform.k);
      });

    svg.call(zoom);
    zoomBehaviorRef.current = zoom;

  }, [
    wards,
    booths,
    projectedVolunteers,
    selectedVolunteer,
    selectedWard,
    selectedBooth,
    mapTheme,
    showWards,
    showBooths,
    showCoverageRadius,
    showBreadcrumbs,
    showDispatchVectors,
    dispatchTarget,
    userLiveLocation
  ]);

  return (
    <div
      ref={containerRef}
      className={`relative rounded-3xl overflow-hidden border border-slate-200 shadow-md bg-slate-100 flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none w-screen h-screen' : 'w-full h-[540px]'
      }`}
    >
      {/* Floating Tactical Header Bar */}
      <div className="absolute top-3.5 left-3.5 right-3.5 z-20 flex items-center justify-between pointer-events-none">
        <div className="flex items-center space-x-2 pointer-events-auto bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-slate-200 shadow-md">
          <div className="flex items-center space-x-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${volunteers.length > 0 ? 'bg-emerald-400' : 'bg-amber-400'} opacity-75`}></span>
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${volunteers.length > 0 ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
            </span>
            <span className="text-xs font-black tracking-wide text-slate-900 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-blue-600" />
              <span>LIVE FIELD GPS TELEMETRY</span>
            </span>
          </div>
          <span className="text-[10px] text-slate-500 font-mono border-l border-slate-200 pl-2">
            {volunteers.length} CANVASSERS ACTIVE
          </span>
        </div>

        {/* Floating Zoom & Controls Group */}
        <div className="flex items-center space-x-1.5 pointer-events-auto bg-white/95 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200 shadow-md">
          <button
            onClick={handleZoomIn}
            title="Zoom In"
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            title="Zoom Out"
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleResetZoom}
            title="Reset View"
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            className="p-2 rounded-xl text-blue-600 hover:text-blue-700 hover:bg-blue-50 transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main SVG Interactive Map Canvas */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full cursor-grab active:cursor-grabbing touch-none select-none"
      />

      {/* Empty / Loading / Error Overlay State (Truthful Representation) */}
      {isLoading && (
        <div className="absolute inset-0 z-30 bg-white/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center space-y-3 pointer-events-auto">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-sm font-bold text-slate-900">Loading authorized electoral geography…</p>
          <p className="text-xs text-slate-500">Querying live telemetry nodes from central database</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="absolute inset-0 z-30 bg-white/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center space-y-3 pointer-events-auto">
          <AlertCircle className="w-9 h-9 text-rose-500" />
          <p className="text-sm font-bold text-slate-900">Unable to load live field data.</p>
          <p className="text-xs text-rose-600 max-w-sm">{error}</p>
        </div>
      )}

      {!isLoading && !error && volunteers.length === 0 && (
        <div className="absolute inset-0 z-20 pointer-events-none flex flex-col items-center justify-center p-6 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shadow-inner">
            <Radio className="w-6 h-6 animate-pulse" />
          </div>
          <p className="text-sm font-bold text-slate-800">No active volunteer GPS data available.</p>
          <p className="text-xs text-slate-500 max-w-sm">
            Active field volunteers reporting telemetry in {scopeTitle || 'your authorized constituency'} will appear on this tactical map in real time.
          </p>
        </div>
      )}

      {/* Floating Bottom Legend & Compass Rose */}
      <div className="absolute bottom-3.5 left-3.5 right-3.5 z-20 flex items-end justify-between pointer-events-none">
        {/* Tactical Legend Box */}
        <div className="pointer-events-auto bg-white/95 backdrop-blur-md p-3 rounded-2xl border border-slate-200 text-[11px] space-y-1.5 shadow-md max-w-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Field Coverage Legend</span>
            <span className="text-emerald-600 font-mono font-bold">Zoom: {Math.round(zoomLevel * 100)}%</span>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-700 text-[10px]">
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span>Active Canvassing</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <span>On Break / Rest</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
              <span>Polling Booth</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
              <span>Critical Coldspot</span>
            </div>
          </div>
        </div>

        {/* Tactical Dynamic Compass Badge */}
        <div className="pointer-events-auto bg-white/95 backdrop-blur-md p-2.5 rounded-2xl border border-slate-200 flex items-center space-x-2 text-slate-700 text-xs shadow-md max-w-xs">
          <Compass className="w-5 h-5 text-blue-600 shrink-0 animate-spin-slow" />
          <div className="text-[10px] font-mono leading-tight min-w-0">
            <span className="font-bold text-slate-900 block truncate uppercase tracking-wider">
              {scopeTitle || 'Authorized Field Scope'}
            </span>
            <span className="text-slate-500 block truncate">
              {formattedCoordinates || (volunteers.length > 0 ? 'Active Field Signal' : 'Awaiting GPS Signal')}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Tooltip Overlay */}
      {hoveredEntity && (
        <div
          className="fixed z-50 pointer-events-none bg-white/98 backdrop-blur-md text-slate-900 p-3 rounded-xl border border-slate-200 shadow-2xl text-xs max-w-xs space-y-1 transform -translate-x-1/2 -translate-y-full -mt-2 animate-in fade-in zoom-in-95"
          style={{ left: hoveredEntity.screenX, top: hoveredEntity.screenY }}
        >
          {hoveredEntity.type === 'volunteer' && (
            <div>
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-1.5 mb-1.5">
                <div className="w-7 h-7 rounded-full border border-blue-400 bg-blue-100 flex items-center justify-center font-bold text-blue-700 text-xs">
                  {(hoveredEntity.data.name || 'V')[0]}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 leading-tight">{hoveredEntity.data.name}</h4>
                  <span className="text-[10px] text-blue-600 font-semibold">{hoveredEntity.data.designation || 'Volunteer'}</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 font-medium">{hoveredEntity.data.currentTask || hoveredEntity.data.actionType || 'Active Field Canvassing'}</p>
              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100 mt-1">
                <span>🔋 {hoveredEntity.data.batteryLevel}% Battery</span>
                <span>🚪 {hoveredEntity.data.doorsKnocked} Doors</span>
                <span>🕒 {hoveredEntity.data.lastPing || 'Recent'}</span>
              </div>
            </div>
          )}

          {hoveredEntity.type === 'ward' && (
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-1 mb-1">
                <span className="font-bold text-slate-900">{hoveredEntity.data.name}</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  {hoveredEntity.data.code || hoveredEntity.data.id}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-600">
                <span>Voters: {hoveredEntity.data.totalVoters?.toLocaleString() || 'N/A'}</span>
                <span>Coverage: {hoveredEntity.data.coverageRate || 0}%</span>
                <span>Volunteers: {hoveredEntity.data.activeVolunteers || 0}</span>
                <span>Status: {hoveredEntity.data.tier?.toUpperCase() || 'NORMAL'}</span>
              </div>
            </div>
          )}

          {hoveredEntity.type === 'booth' && (
            <div>
              <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-1 mb-1">
                {hoveredEntity.data.name || hoveredEntity.data.boothName}
              </h4>
              <p className="text-[10px] text-slate-500">{hoveredEntity.data.reason || hoveredEntity.data.criticalReason || 'Standard Polling Booth'}</p>
              <div className="flex items-center justify-between text-[10px] text-blue-600 pt-1 mt-1 border-t border-slate-100">
                <span>Voters: {hoveredEntity.data.registeredVoters || hoveredEntity.data.voterCount || 'N/A'}</span>
                <span>{hoveredEntity.data.isCritical ? '⚠️ CRITICAL SWING' : '✅ SECURE'}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
