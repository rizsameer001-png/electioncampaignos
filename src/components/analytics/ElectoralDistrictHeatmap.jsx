import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { useAuth } from '../../context/AuthContext.jsx';
import electoralHubService from '../../services/electoralHubService.js';
import {
  MapPin,
  Layers,
  Flame,
  Users,
  Activity,
  Search,
  Filter,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Sparkles,
  Download,
  Share2,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Eye,
  Sliders,
  ChevronRight,
  Info,
  Maximize2,
  Minimize2,
  Send,
  Calendar,
  Grid,
  BarChart3,
  Compass,
  Radio,
  FileSpreadsheet,
  Clock,
  RefreshCw,
  Database,
  ShieldCheck,
  ShieldAlert,
  X
} from 'lucide-react';

// Comprehensive Electoral Districts Dataset (Loaded Authoritatively from PostgreSQL)
export const ELECTORAL_DISTRICTS_DATA = [];

// Activity matrix metric definitions
export const MATRIX_METRICS = [
  { id: 'voterDensityPerSqKm', label: 'Voter Density (per km²)', short: 'Density', max: 13000, unit: ' voters/km²' },
  { id: 'registeredElectors', label: 'Registered Electors', short: 'Electors', max: 450000, unit: ' voters' },
  { id: 'totalBooths', label: 'Total Polling Booths', short: 'Booths', max: 4000, unit: ' booths' },
  { id: 'turnoutLikelihood', label: 'Turnout Likelihood %', short: 'Turnout %', max: 80, unit: '%' },
  { id: 'activityScore', label: 'Overall Activity Index', short: 'Act. Index', max: 100, unit: '/100' },
  { id: 'doorstepCanvasses', label: 'Door-to-Door Canvassing', short: 'Doors Hit', max: 30000, unit: ' homes' },
  { id: 'ralliesHeld', label: 'Rallies & Sabhas Held', short: 'Rallies', max: 20, unit: ' events' },
  { id: 'activeVolunteers', label: 'Active Ground Volunteers', short: 'Volunteers', max: 85, unit: ' deployed' },
  { id: 'boothCoveragePct', label: 'Booth Coverage %', short: 'Coverage %', max: 100, unit: '%' }
];

export default function ElectoralDistrictHeatmap({ onNavigateToTasks, onNavigateToVolunteers }) {
  const { role, currentUser, authorizedConstituency, isCandidateRestricted } = useAuth();
  const isCandidate = role === 'candidate' || isCandidateRestricted;
  const candidateScopeConstituency = authorizedConstituency || currentUser?.constituencyName || '';

  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const tooltipRef = useRef(null);

  // View & Mode State
  const [districtsData, setDistrictsData] = useState([]);
  const [viewMode, setViewMode] = useState('geo'); // 'geo' | 'matrix' | 'gap' | 'ranking'
  const [colorPalette, setColorPalette] = useState('viridis'); // 'viridis' | 'turbo' | 'ylorrd' | 'plasma' | 'emerald_amber'
  const [activeMetric, setActiveMetric] = useState('combined'); // 'combined' | 'density' | 'activity' | 'coverage' | 'swing'
  const [districtFilter, setDistrictFilter] = useState('all'); // 'all' | 'urban' | 'rural' | 'battleground'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [zoomScale, setZoomScale] = useState(1);
  const [showGridOverlay, setShowGridOverlay] = useState(true);
  const [livePings, setLivePings] = useState([]);
  const [analyticsSummary, setAnalyticsSummary] = useState(null);
  const [gisCoverage, setGisCoverage] = useState(null);
  const [boothToVoterIntegrity, setBoothToVoterIntegrity] = useState(null);
  const [campaignActivitySummary, setCampaignActivitySummary] = useState(null);
  const [boothPoints, setBoothPoints] = useState([]);
  const [loadingBoothPoints, setLoadingBoothPoints] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const loadHeatmapData = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [json, summaryJson] = await Promise.all([
        electoralHubService.getDistrictsHeatmap(),
        electoralHubService.getElectoralAnalyticsSummary().catch(() => null)
      ]);
      if (json?.success && Array.isArray(json.districts)) {
        setDistrictsData(json.districts);
        setAnalyticsSummary(summaryJson?.summary || json.summary || null);
        setGisCoverage(json.gisCoverage || summaryJson?.gisCoverage || null);
        setBoothToVoterIntegrity(json.boothToVoterIntegrity || summaryJson?.boothToVoterIntegrity || null);
        setCampaignActivitySummary(json.campaignActivitySummary || summaryJson?.campaignActivitySummary || null);
        setLastUpdatedAt(json.lastUpdatedAt || summaryJson?.lastUpdatedAt || new Date().toISOString());

        if (Array.isArray(json.boothCoordinates) && json.boothCoordinates.length > 0) {
          setBoothPoints(json.boothCoordinates);
        }

        if (json.districts.length > 0) {
          if (isCandidate && candidateScopeConstituency) {
            const match = json.districts.find(d =>
              d.name.toLowerCase().includes(candidateScopeConstituency.toLowerCase()) ||
              candidateScopeConstituency.toLowerCase().includes(d.name.toLowerCase())
            );
            setSelectedDistrict(match || json.districts[0]);
          } else {
            const verifiedDistrict = json.districts.find(d => d.registeredElectors !== null && d.registeredElectors !== undefined);
            setSelectedDistrict(verifiedDistrict || json.districts[0]);
          }
        } else {
          setSelectedDistrict(null);
        }
      }
      if (Array.isArray(json?.livePings)) {
        setLivePings(json.livePings);
      }
    } catch (err) {
      console.error('[Electoral Heatmap Load Error]', err);
      setErrorMessage(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch Authoritative PostgreSQL Heatmap Aggregates & Shared Analytics Summary
  useEffect(() => {
    loadHeatmapData();
  }, [role, isCandidate, candidateScopeConstituency]);

  // Fetch Real GPS Booth Coordinates whenever selected district changes
  useEffect(() => {
    let cancelled = false;
    async function loadDistrictBoothCoords() {
      if (!selectedDistrict?.dbId && analyticsSummary?.scopeStatus !== 'VERIFIED') return;
      if (analyticsSummary?.scopeStatus && analyticsSummary.scopeStatus !== 'VERIFIED') {
        setBoothPoints([]);
        return;
      }
      setLoadingBoothPoints(true);
      try {
        const res = await electoralHubService.getBoothCoordinates({
          districtId: selectedDistrict?.dbId || undefined,
          limit: 1000
        });
        if (!cancelled && res?.success && Array.isArray(res.booths)) {
          setBoothPoints(res.booths);
        }
      } catch (err) {
        console.warn('[Heatmap Booth Coordinates Error]', err.message);
      } finally {
        if (!cancelled) setLoadingBoothPoints(false);
      }
    }
    loadDistrictBoothCoords();
    return () => { cancelled = true; };
  }, [selectedDistrict?.dbId, analyticsSummary?.scopeStatus]);

  // Filtered districts list
  const filteredDistricts = useMemo(() => {
    return districtsData.filter(dist => {
      const matchSearch = dist.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          dist.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          dist.type.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchSearch) return false;
      if (districtFilter === 'all') return true;
      if (districtFilter === 'urban') return dist.type.toLowerCase().includes('urban');
      if (districtFilter === 'rural') return dist.type.toLowerCase().includes('rural');
      if (districtFilter === 'battleground') {
        const margin = dist.pastMargin || '';
        return margin.includes('Battleground') || margin.includes('Swing') || margin.includes('Opportunity');
      }
      return true;
    });
  }, [districtsData, searchQuery, districtFilter]);

  // Authoritative live activity feed comes directly from PostgreSQL API


  // Color interpolators based on palette
  const getColorScale = (val, min = 0, max = 100) => {
    const t = Math.max(0, Math.min(1, (val - min) / (max - min || 1)));
    switch (colorPalette) {
      case 'turbo':
        return d3.interpolateTurbo(t);
      case 'ylorrd':
        return d3.interpolateYlOrRd(t);
      case 'plasma':
        return d3.interpolatePlasma(t);
      case 'emerald_amber':
        return d3.interpolateRdYlGn(t);
      case 'viridis':
      default:
        return d3.interpolateViridis(t);
    }
  };

  // Main D3 Rendering Pipeline for Geo Mode
  useEffect(() => {
    if (viewMode !== 'geo' && viewMode !== 'gap') return;
    if (!svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // Clear previous render

    const width = 560;
    const height = 520;

    // Viewbox configuration
    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const defs = svg.append('defs');

    // Glow filter for selected district & hotspots
    const filter = defs.append('filter')
      .attr('id', 'district-glow')
      .attr('x', '-20%')
      .attr('y', '-20%')
      .attr('width', '140%')
      .attr('height', '140%');
    filter.append('feGaussianBlur').attr('stdDeviation', '4').attr('result', 'blur');
    filter.append('feComposite').attr('in', 'SourceGraphic').attr('in2', 'blur').attr('operator', 'over');

    // Heat gradients
    const pulseGrad = defs.append('radialGradient')
      .attr('id', 'live-ping-glow')
      .attr('cx', '50%')
      .attr('cy', '50%')
      .attr('r', '50%');
    pulseGrad.append('stop').attr('offset', '0%').attr('stop-color', '#3b82f6').attr('stop-opacity', 0.9);
    pulseGrad.append('stop').attr('offset', '70%').attr('stop-color', '#60a5fa').attr('stop-opacity', 0.3);
    pulseGrad.append('stop').attr('offset', '100%').attr('stop-color', '#3b82f6').attr('stop-opacity', 0.0);

    // Root Group
    const g = svg.append('g').attr('class', 'map-root-group');

    // D3 Zoom & Pan Behavior
    const zoom = d3.zoom()
      .scaleExtent([0.8, 3.5])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
        setZoomScale(event.transform.k);
      });

    svg.call(zoom);

    // Background Spatial Grid
    if (showGridOverlay) {
      const gridGroup = g.append('g').attr('class', 'spatial-grid-overlay').attr('opacity', 0.15);
      for (let x = 0; x < width; x += 30) {
        gridGroup.append('line')
          .attr('x1', x).attr('y1', 0).attr('x2', x).attr('y2', height)
          .attr('stroke', '#64748b').attr('stroke-width', 0.75).attr('stroke-dasharray', '2,4');
      }
      for (let y = 0; y < height; y += 30) {
        gridGroup.append('line')
          .attr('x1', 0).attr('y1', y).attr('x2', width).attr('y2', y)
          .attr('stroke', '#64748b').attr('stroke-width', 0.75).attr('stroke-dasharray', '2,4');
      }
    }

    const districtsWithPolygons = filteredDistricts.filter(d => Array.isArray(d.geoPolygon) && d.geoPolygon.length > 0 && Array.isArray(d.centroid));
    const validBoothPoints = boothPoints.filter(b => Number.isFinite(b.latitude) && Number.isFinite(b.longitude) && b.latitude !== 0 && b.longitude !== 0);

    if (districtsWithPolygons.length === 0) {
      if (validBoothPoints.length > 0) {
        const geoFeatures = {
          type: 'FeatureCollection',
          features: validBoothPoints.map(b => ({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [b.longitude, b.latitude] },
            properties: b
          }))
        };
        const projection = d3.geoMercator().fitExtent([[44, 52], [width - 44, height - 48]], geoFeatures);
        const pointsGroup = g.append('g').attr('class', 'booth-gps-layer');

        validBoothPoints.forEach((b) => {
          const coords = projection([b.longitude, b.latitude]);
          if (!coords) return;
          const [px, py] = coords;
          const fill = b.isSensitive ? '#f43f5e' : (b.isModelBooth ? '#10b981' : '#38bdf8');
          const marker = pointsGroup.append('circle')
            .attr('cx', px)
            .attr('cy', py)
            .attr('r', b.isSensitive || b.isModelBooth ? 5.5 : 4)
            .attr('fill', fill)
            .attr('fill-opacity', 0.88)
            .attr('stroke', '#0f172a')
            .attr('stroke-width', 1)
            .attr('cursor', 'pointer');

          marker
            .on('mouseenter', function(event) {
              d3.select(this).attr('r', 8).attr('stroke', '#ffffff').attr('stroke-width', 1.8);
              if (tooltipRef.current) {
                tooltipRef.current.style.opacity = 1;
                tooltipRef.current.style.left = `${event.pageX + 14}px`;
                tooltipRef.current.style.top = `${event.pageY - 28}px`;
                tooltipRef.current.innerHTML = `
                  <div class="p-2.5 bg-slate-900 text-white rounded-xl shadow-xl text-xs space-y-1 max-w-xs border border-slate-700">
                    <div class="font-bold text-amber-400">${b.boothCode || `#${b.boothNumber}`} — ${b.name}</div>
                    <div class="text-[11px] text-slate-300">AC: <strong>${b.acName || 'Unavailable'}</strong>${b.wardName ? ` • ${b.wardName}` : ''}</div>
                    <div class="text-[11px] text-slate-300">Booth Voters: <strong class="text-emerald-400">${b.totalVoters != null ? b.totalVoters.toLocaleString() : 'Unavailable'}</strong></div>
                    <div class="text-[10px] font-mono text-sky-300">GPS: ${b.latitude.toFixed(4)}, ${b.longitude.toFixed(4)}</div>
                  </div>
                `;
              }
            })
            .on('mousemove', function(event) {
              if (tooltipRef.current) {
                tooltipRef.current.style.left = `${event.pageX + 14}px`;
                tooltipRef.current.style.top = `${event.pageY - 28}px`;
              }
            })
            .on('mouseleave', function() {
              d3.select(this).attr('r', b.isSensitive || b.isModelBooth ? 5.5 : 4).attr('stroke', '#0f172a').attr('stroke-width', 1);
              if (tooltipRef.current) tooltipRef.current.style.opacity = 0;
            });
        });

        const banner = g.append('g').attr('transform', `translate(${width / 2}, 22)`);
        banner.append('rect')
          .attr('x', -235).attr('y', -14).attr('width', 470).attr('height', 24).attr('rx', 8)
          .attr('fill', 'rgba(15, 23, 42, 0.88)').attr('stroke', '#334155').attr('stroke-width', 1);
        banner.append('text')
          .attr('text-anchor', 'middle').attr('y', 2)
          .attr('fill', '#e2e8f0').attr('font-size', '10px').attr('font-weight', '600')
          .text(`0 Polygon Boundaries in DB • Plotting ${validBoothPoints.length.toLocaleString()} Verified Booth GPS Coordinates`);
        return;
      }

      const noticeGroup = g.append('g').attr('transform', `translate(${width / 2}, ${height / 2})`);
      noticeGroup.append('rect')
        .attr('x', -220).attr('y', -52).attr('width', 440).attr('height', 104).attr('rx', 12)
        .attr('fill', '#f8fafc').attr('stroke', '#cbd5e1').attr('stroke-width', 1.5);
      noticeGroup.append('text')
        .attr('text-anchor', 'middle').attr('y', -14)
        .attr('fill', '#0f172a').attr('font-size', '13px').attr('font-weight', '700')
        .text('GIS Polygon Boundaries & Coordinates Unavailable');
      noticeGroup.append('text')
        .attr('text-anchor', 'middle').attr('y', 10)
        .attr('fill', '#64748b').attr('font-size', '11px')
        .text(selectedDistrict ? `No polygon shapes or booth GPS points recorded for ${selectedDistrict.name}.` : 'No GIS boundary shapes or coordinate pins are available for this scope.');
      noticeGroup.append('text')
        .attr('text-anchor', 'middle').attr('y', 30)
        .attr('fill', '#64748b').attr('font-size', '10px')
        .text('Use 2D Matrix or Rankings tab, or select a district with mapped booths.');
      return;
    }

    // Heatmap Value Calculation helper per district
    const getDistrictHeatValue = (dist) => {
      if (activeMetric === 'density') {
        return dist.voterDensityPerSqKm != null ? (dist.voterDensityPerSqKm / 13000) * 100 : null;
      }
      if (activeMetric === 'activity') {
        return dist.campaignActivity?.activityScore != null ? dist.campaignActivity.activityScore : null;
      }
      if (activeMetric === 'coverage') {
        return dist.campaignActivity?.boothCoveragePct != null ? dist.campaignActivity.boothCoveragePct : null;
      }
      if (activeMetric === 'swing') {
        return dist.turnoutLikelihood != null ? dist.turnoutLikelihood : null;
      }
      const normDensity = dist.voterDensityPerSqKm != null ? (dist.voterDensityPerSqKm / 13000) * 100 : null;
      const actScore = dist.campaignActivity?.activityScore != null ? dist.campaignActivity.activityScore : null;
      if (normDensity == null && actScore == null) return null;
      return ((normDensity || 0) * 0.45) + ((actScore || 0) * 0.55);
    };

    // Draw District Polygons with D3
    const districtsGroup = g.append('g').attr('class', 'districts-layer');

    districtsWithPolygons.forEach((dist) => {
      const isSelected = selectedDistrict?.id === dist.id;
      const heatScore = getDistrictHeatValue(dist);
      let fillColor = heatScore !== null ? getColorScale(heatScore, 20, 98) : '#cbd5e1';

      if (viewMode === 'gap') {
        if (dist.voterDensityPerSqKm == null || dist.campaignActivity?.activityScore == null) {
          fillColor = '#cbd5e1';
        } else {
          const densityNorm = (dist.voterDensityPerSqKm / 13000) * 100;
          const actScore = dist.campaignActivity.activityScore;
          const gap = densityNorm - actScore;
          if (gap > 15) {
            fillColor = '#ef4444';
          } else if (gap < -10) {
            fillColor = '#10b981';
          } else {
            fillColor = '#f59e0b';
          }
        }
      }

      const polygonPath = d3.line()(dist.geoPolygon) + 'Z';

      const pathEl = districtsGroup.append('path')
        .attr('d', polygonPath)
        .attr('fill', fillColor)
        .attr('fill-opacity', isSelected ? 0.92 : 0.78)
        .attr('stroke', isSelected ? '#1e293b' : '#ffffff')
        .attr('stroke-width', isSelected ? 3.5 : 1.75)
        .attr('cursor', 'pointer')
        .style('transition', 'all 0.2s ease')
        .attr('filter', isSelected ? 'url(#district-glow)' : null);

      pathEl
        .on('mouseenter', function(event) {
          d3.select(this)
            .attr('fill-opacity', 0.98)
            .attr('stroke-width', isSelected ? 4 : 2.5);

          if (tooltipRef.current) {
            tooltipRef.current.style.opacity = 1;
            tooltipRef.current.style.left = `${event.pageX + 14}px`;
            tooltipRef.current.style.top = `${event.pageY - 28}px`;
            const formatTooltipVal = (v, suffix = '') => {
              if (v === null || v === undefined || v === 'Unavailable' || v === 'UNAVAILABLE') return 'Unavailable';
              return `${v}${suffix}`;
            };
            tooltipRef.current.innerHTML = `
              <div class="p-2.5 bg-slate-900 text-white rounded-xl shadow-xl text-xs space-y-1 max-w-xs border border-slate-700">
                <div class="flex items-center justify-between gap-2 border-b border-slate-700 pb-1">
                  <span class="font-bold text-amber-400">${dist.name}</span>
                  <span class="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded font-mono">${dist.code}</span>
                </div>
                <div class="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] pt-1">
                  <div>Voter Density: <strong class="text-emerald-400">${formatTooltipVal(dist.voterDensityPerSqKm, '/km²')}</strong></div>
                  <div>Electors: <strong>${formatTooltipVal(dist.registeredElectors)}</strong></div>
                  <div>Activity Index: <strong class="text-blue-400">${formatTooltipVal(dist.campaignActivity?.activityScore, '/100')}</strong></div>
                  <div>Booth Coverage: <strong>${formatTooltipVal(dist.campaignActivity?.boothCoveragePct, '%')}</strong></div>
                  <div>Doors Knocked: <strong>${formatTooltipVal(dist.campaignActivity?.doorstepCanvasses)}</strong></div>
                  <div>Volunteers: <strong class="text-purple-300">${formatTooltipVal(dist.campaignActivity?.activeVolunteers, ' on ground')}</strong></div>
                </div>
              </div>
            `;
          }
        })
        .on('mousemove', function(event) {
          if (tooltipRef.current) {
            tooltipRef.current.style.left = `${event.pageX + 14}px`;
            tooltipRef.current.style.top = `${event.pageY - 28}px`;
          }
        })
        .on('mouseleave', function() {
          d3.select(this)
            .attr('fill-opacity', isSelected ? 0.92 : 0.78)
            .attr('stroke-width', isSelected ? 3.5 : 1.75);
          if (tooltipRef.current) {
            tooltipRef.current.style.opacity = 0;
          }
        })
        .on('click', () => {
          setSelectedDistrict(dist);
        });

      const labelGroup = g.append('g')
        .attr('transform', `translate(${dist.centroid[0]}, ${dist.centroid[1]})`)
        .attr('class', 'district-label-node')
        .attr('cursor', 'pointer')
        .on('click', () => setSelectedDistrict(dist));

      labelGroup.append('rect')
        .attr('x', -48)
        .attr('y', -12)
        .attr('width', 96)
        .attr('height', 24)
        .attr('rx', 6)
        .attr('fill', isSelected ? '#0f172a' : 'rgba(255,255,255,0.92)')
        .attr('stroke', isSelected ? '#38bdf8' : '#cbd5e1')
        .attr('stroke-width', isSelected ? 1.5 : 0.75)
        .attr('filter', 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))');

      labelGroup.append('text')
        .attr('text-anchor', 'middle')
        .attr('y', -1)
        .attr('fill', isSelected ? '#ffffff' : '#1e293b')
        .attr('font-size', '9.5px')
        .attr('font-weight', '700')
        .text(dist.name.length > 13 ? dist.name.slice(0, 12) + '…' : dist.name);

      labelGroup.append('text')
        .attr('text-anchor', 'middle')
        .attr('y', 8.5)
        .attr('fill', isSelected ? '#38bdf8' : '#059669')
        .attr('font-size', '8px')
        .attr('font-weight', '600')
        .text(dist.voterDensityPerSqKm ? `${dist.voterDensityPerSqKm}/km²` : 'No density');
    });

    const pingsGroup = g.append('g').attr('class', 'live-telemetry-pings');
    livePings.filter(p => Number.isFinite(p?.x) && Number.isFinite(p?.y)).slice(0, 8).forEach(ping => {
      const pingNode = pingsGroup.append('g')
        .attr('transform', `translate(${ping.x}, ${ping.y})`);
      pingNode.append('circle')
        .attr('r', 3.5)
        .attr('fill', '#2563eb')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.5);
    });

  }, [viewMode, colorPalette, activeMetric, filteredDistricts, selectedDistrict, showGridOverlay, livePings, boothPoints]);

  // Handle Zoom controls
  const handleZoom = (direction) => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    if (direction === 'in') {
      svg.transition().duration(300).call(d3.zoom().scaleBy, 1.3);
    } else if (direction === 'out') {
      svg.transition().duration(300).call(d3.zoom().scaleBy, 0.77);
    } else {
      svg.transition().duration(400).call(d3.zoom().transform, d3.zoomIdentity);
      setZoomScale(1);
    }
  };

  // Quick Action Dispatch (Invokes Authorized Workflows / Navigation)
  const handleQuickDeploy = (actionType) => {
    if (actionType.includes('Volunteer') && typeof onNavigateToVolunteers === 'function') {
      onNavigateToVolunteers();
    } else if (typeof onNavigateToTasks === 'function') {
      onNavigateToTasks();
    } else {
      setToastMessage(`⚡ Authoritative Action: ${actionType} selected for ${selectedDistrict?.name || 'Constituency'}.`);
      setTimeout(() => setToastMessage(null), 4000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tooltip Target */}
      <div
        ref={tooltipRef}
        className="fixed pointer-events-none z-50 transition-opacity duration-150 opacity-0"
        style={{ left: 0, top: 0 }}
      />

      {/* Header & Controls Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <Flame className="w-5 h-5" />
              </span>
              <h1 className="text-xl font-bold text-slate-900">
                Electoral District Heatmap
              </h1>
              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[11px] font-bold rounded-full border border-emerald-200">
                Live Authorized Data
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {role === 'super_admin' && 'Platform-wide Electoral Analytics'}
              {role === 'admin' && 'Authorized Electoral Operations'}
              {role === 'candidate' && 'My Constituency Electoral Analytics'}
              {role === 'campaign_manager' && 'Campaign Field Operations'}
              {!['super_admin', 'admin', 'candidate', 'campaign_manager'].includes(role) && 'Authorized Electoral Operations'}
            </p>
          </div>

          {/* Quick Metrics Header Pill */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <span className="text-slate-500">
                {analyticsSummary?.scopeLevel === 'AC' ? 'Assembly Electorate (AC):' : 'Total Electorate:'}
              </span>{' '}
              <strong className="text-slate-900">
                {analyticsSummary?.totalElectors != null
                  ? Number(analyticsSummary.totalElectors).toLocaleString()
                  : (analyticsSummary?.scopeLevel === 'UNMAPPED' || ['WARD', 'BOOTH', 'ZONE', 'ZONE_UNSPECIFIED'].includes(analyticsSummary?.scopeLevel)
                      ? 'Unavailable'
                      : (districtsData.some(d => d.registeredElectors != null)
                          ? districtsData.reduce((acc, d) => acc + (d.registeredElectors || 0), 0).toLocaleString()
                          : 'Unavailable'))}
              </strong>
            </div>
            <div className="px-3 py-1.5 bg-blue-50 rounded-xl border border-blue-200 text-xs">
              <span className="text-blue-600 font-medium">
                {analyticsSummary?.scopeLevel === 'AC' ? 'AC Polling Booths:' : 'Total Booths (Rolls):'}
              </span>{' '}
              <strong className="text-blue-900">
                {analyticsSummary?.totalBooths != null
                  ? Number(analyticsSummary.totalBooths).toLocaleString()
                  : (analyticsSummary?.scopeLevel === 'UNMAPPED' || ['WARD', 'BOOTH', 'ZONE', 'ZONE_UNSPECIFIED'].includes(analyticsSummary?.scopeLevel)
                      ? 'Unavailable'
                      : (districtsData.some(d => d.totalBooths != null)
                          ? districtsData.reduce((acc, d) => acc + (d.totalBooths || 0), 0).toLocaleString()
                          : 'Unavailable'))}
              </strong>
            </div>
            {analyticsSummary?.scopeLevel === 'AC' && analyticsSummary?.totalDistrictElectors != null && (
              <div className="px-3 py-1.5 bg-amber-50 rounded-xl border border-amber-200 text-xs">
                <span className="text-amber-700 font-medium">District Context:</span>{' '}
                <strong className="text-amber-900">
                  {Number(analyticsSummary.totalDistrictElectors).toLocaleString()} Electors
                  {analyticsSummary.totalDistrictBooths != null ? ` • ${Number(analyticsSummary.totalDistrictBooths).toLocaleString()} Booths` : ''}
                </strong>
              </div>
            )}
            <div className="px-3 py-1.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs">
              <span className="text-emerald-700 font-medium">Verified Districts:</span>{' '}
              <strong className="text-emerald-900">
                {analyticsSummary?.totalDistricts != null
                  ? `${analyticsSummary.districtsWithElectorsCount}/${analyticsSummary.totalDistricts}`
                  : (districtsData.length > 0
                      ? `${districtsData.filter(d => d.registeredElectors != null).length}/${districtsData.length}`
                      : 'Unavailable')}
              </strong>
            </div>
          </div>
        </div>

        {/* Action Toolbar & Filters */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          {/* View Mode Selector */}
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('geo')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                viewMode === 'geo' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Geo Map</span>
            </button>
            <button
              onClick={() => setViewMode('matrix')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                viewMode === 'matrix' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>2D Matrix</span>
            </button>
            <button
              onClick={() => setViewMode('gap')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                viewMode === 'gap' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
              <span>Gap Alert</span>
            </button>
            <button
              onClick={() => setViewMode('ranking')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                viewMode === 'ranking' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Rankings</span>
            </button>
          </div>

          {/* Metric Layer Filter */}
          <div className="flex items-center space-x-2">
            <span className="text-xs font-medium text-slate-500 shrink-0">Metric:</span>
            <select
              value={activeMetric}
              onChange={(e) => setActiveMetric(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
            >
              <option value="combined">Combined (Density + Activity)</option>
              <option value="density">Voter Density (voters/km²)</option>
              <option value="activity">Campaign Activity Intensity</option>
              <option value="coverage">Booth Ground Coverage %</option>
              <option value="swing">Voter Turnout Likelihood %</option>
            </select>
          </div>

          {/* Color Palette Selector */}
          <div className="flex items-center space-x-2">
            <span className="text-xs font-medium text-slate-500 shrink-0">Palette:</span>
            <select
              value={colorPalette}
              onChange={(e) => setColorPalette(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
            >
              <option value="viridis">Viridis (Scientific Standard)</option>
              <option value="turbo">Turbo (High-Contrast Rainbow)</option>
              <option value="ylorrd">YlOrRd (Thermal Infrared)</option>
              <option value="plasma">Plasma (Ultraviolet Heat)</option>
              <option value="emerald_amber">RdYlGn (Alert / Target)</option>
            </select>
          </div>

          {/* Search & Filter */}
          <div className="flex items-center space-x-2">
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search district, code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>
            <div className="flex items-center space-x-1.5">
              <div className="flex items-center space-x-1 px-2.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-[11px] font-bold shrink-0">
                <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-600" />
                <span>Live DB Feed</span>
                {lastUpdatedAt && (
                  <span className="text-[10px] font-mono text-emerald-800/80 ml-1">
                    {new Date(lastUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={loadHeatmapData}
                disabled={isLoading}
                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-200 cursor-pointer disabled:opacity-50"
                title="Refresh authoritative PostgreSQL metrics"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold flex items-center justify-between gap-3">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={loadHeatmapData}
            className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Notification Toast */}
      {toastMessage && (
        <div className="p-3 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-between shadow-lg animate-fade-in">
          <span>{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="text-white hover:opacity-80">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Grid: D3 Map / Matrix + District Inspection Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Visualizer Stage */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden relative" ref={containerRef}>
            {/* View Title & Canvas Toolbar */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-xs text-slate-800 uppercase tracking-wider">
                  {viewMode === 'geo' && 'Geospatial Electoral District Heatmap'}
                  {viewMode === 'matrix' && '2D Activity Dimensions Heatmap Matrix'}
                  {viewMode === 'gap' && 'Electoral Gap Analysis (High Density vs Low Activity)'}
                  {viewMode === 'ranking' && 'District Density vs Activity Comparative Matrix'}
                </span>
                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded">
                  {filteredDistricts.length} Districts
                </span>
              </div>

              {/* Map Floating Controls */}
              {(viewMode === 'geo' || viewMode === 'gap') && (
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => handleZoom('in')}
                    className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-slate-50 shadow-2xs"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleZoom('out')}
                    className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-slate-50 shadow-2xs"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleZoom('reset')}
                    className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-slate-50 shadow-2xs"
                    title="Reset View"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setShowGridOverlay(!showGridOverlay)}
                    className={`p-1.5 border rounded-lg shadow-2xs ${
                      showGridOverlay ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-white text-slate-500 border-slate-200'
                    }`}
                    title="Toggle Grid Overlay"
                  >
                    <Grid className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* D3 Heatmap Stage */}
            {(viewMode === 'geo' || viewMode === 'gap') && (
              <div className="relative bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 p-2 flex items-center justify-center min-h-[500px]">
                <svg
                  ref={svgRef}
                  className="w-full h-auto max-h-[520px] select-none"
                  style={{ touchAction: 'none' }}
                />

                {/* Live Stream Ticker in Corner */}
                {livePings.length > 0 && (
                  <div className="absolute bottom-3 left-3 bg-slate-900/90 backdrop-blur-xs border border-slate-700/80 p-2 rounded-xl text-[11px] text-slate-200 max-w-xs space-y-1 shadow-lg">
                    <div className="flex items-center space-x-1.5 text-emerald-400 font-bold text-[10px]">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                      <span>LIVE FIELD ACTIVITY FEED</span>
                    </div>
                    <p className="text-slate-300 truncate">
                      <strong className="text-white">{livePings[0].type}</strong> in {livePings[0].districtName} ({livePings[0].time})
                    </p>
                  </div>
                )}

                {/* Heatmap Legend Bar Overlay */}
                <div className="absolute bottom-3 right-3 bg-slate-900/90 backdrop-blur-xs border border-slate-700/80 p-2.5 rounded-xl text-[10px] text-slate-300 space-y-1 shadow-lg">
                  {filteredDistricts.some(d => Array.isArray(d.geoPolygon) && d.geoPolygon.length > 0) ? (
                    <>
                      <div className="font-bold text-white flex justify-between">
                        <span>{viewMode === 'gap' ? 'Gap Severity Level' : `${activeMetric.toUpperCase()} DENSITY`}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <span className="text-slate-400 text-[9px]">Low</span>
                        <div
                          className="w-28 h-2.5 rounded-full"
                          style={{
                            background: viewMode === 'gap'
                              ? 'linear-gradient(to right, #10b981, #f59e0b, #ef4444)'
                              : colorPalette === 'viridis'
                              ? 'linear-gradient(to right, #440154, #3b528b, #21918c, #5ec962, #fde725)'
                              : colorPalette === 'turbo'
                              ? 'linear-gradient(to right, #30123b, #4185f4, #2ba640, #f8a51d, #e23b2c)'
                              : 'linear-gradient(to right, #ffffb2, #fecc5c, #fd8d3c, #f03b20, #bd0026)'
                          }}
                        />
                        <span className="text-slate-400 text-[9px]">Peak</span>
                      </div>
                    </>
                  ) : boothPoints.length > 0 ? (
                    <div className="space-y-1">
                      <div className="font-bold text-white">Booth GPS Point Legend</div>
                      <div className="flex items-center gap-3 text-[10px]">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-400" /> Standard</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Model</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" /> Sensitive</span>
                      </div>
                      {loadingBoothPoints && <div className="text-[9px] text-sky-300">Refreshing booth coordinates...</div>}
                    </div>
                  ) : (
                    <div className="text-[10px] text-amber-300 font-semibold">
                      Polygon Boundaries & Voter Density Unavailable
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2D Matrix Heatmap View */}
            {viewMode === 'matrix' && (
              <div className="p-4 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="p-2.5 font-bold text-slate-700 bg-slate-50 rounded-tl-xl">Electoral District</th>
                      {MATRIX_METRICS.map(m => (
                        <th key={m.id} className="p-2.5 font-bold text-slate-700 bg-slate-50 text-center">
                          {m.short}
                        </th>
                      ))}
                      <th className="p-2.5 font-bold text-slate-700 bg-slate-50 text-center rounded-tr-xl">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDistricts.map(dist => {
                      const isSelected = selectedDistrict?.id === dist.id;
                      return (
                        <tr
                          key={dist.id}
                          onClick={() => setSelectedDistrict(dist)}
                          className={`cursor-pointer transition-all ${
                            isSelected ? 'bg-blue-50/70 font-semibold' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="p-2.5 font-bold text-slate-900 flex items-center space-x-2">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: dist.campaignActivity?.activityScore != null ? getColorScale(dist.campaignActivity.activityScore) : '#94a3b8' }}
                            />
                            <span>{dist.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono">({dist.code})</span>
                          </td>
                          {MATRIX_METRICS.map(m => {
                            let val = dist[m.id];
                            if (val === undefined && dist.campaignActivity && dist.campaignActivity[m.id] !== undefined) {
                              val = dist.campaignActivity[m.id];
                            }
                            const isNumeric = typeof val === 'number' && !isNaN(val);
                            if (!isNumeric) {
                              return (
                                <td key={m.id} className="p-2 text-center">
                                  <span className="text-slate-400 font-mono text-[11px]">—</span>
                                </td>
                              );
                            }
                            const tVal = (val / m.max) * 100;
                            const bg = getColorScale(tVal);
                            return (
                              <td key={m.id} className="p-2 text-center">
                                <div
                                  className="py-1 px-2 rounded-lg text-white font-bold text-[11px] shadow-2xs inline-block min-w-[56px]"
                                  style={{ backgroundColor: bg }}
                                >
                                  {val > 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                                </div>
                              </td>
                            );
                          })}
                          <td className="p-2 text-center">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDistrict(dist);
                              }}
                              className="px-2 py-1 bg-slate-900 text-white hover:bg-blue-600 rounded-lg text-[10px] font-bold"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* District Ranking & Density Comparison View */}
            {viewMode === 'ranking' && (() => {
              const densityRankings = filteredDistricts
                .filter(d => typeof d.voterDensityPerSqKm === 'number' && !isNaN(d.voterDensityPerSqKm))
                .sort((a, b) => b.voterDensityPerSqKm - a.voterDensityPerSqKm);
              const activityRankings = filteredDistricts
                .filter(d => typeof d.campaignActivity?.activityScore === 'number' && !isNaN(d.campaignActivity.activityScore))
                .sort((a, b) => b.campaignActivity.activityScore - a.campaignActivity.activityScore);

              return (
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Density Ranking Card */}
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                        <Users className="w-4 h-4 text-blue-600" />
                        <span>Voter Density Ranking (voters / km²)</span>
                      </h3>
                      {densityRankings.length > 0 ? (
                        <div className="space-y-2">
                          {densityRankings.map((d, idx) => (
                            <div
                              key={d.id}
                              onClick={() => setSelectedDistrict(d)}
                              className={`p-2 rounded-lg text-xs flex items-center justify-between cursor-pointer border ${
                                selectedDistrict?.id === d.id ? 'bg-white border-blue-400 shadow-xs' : 'bg-white border-slate-100 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center space-x-2">
                                <span className="font-bold text-slate-400 font-mono w-4">#{idx + 1}</span>
                                <span className="font-bold text-slate-800">{d.name}</span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <span className="font-mono font-bold text-blue-700">{d.voterDensityPerSqKm.toLocaleString()}</span>
                                <div className="w-16 bg-slate-200 h-2 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-blue-600"
                                    style={{ width: `${(d.voterDensityPerSqKm / 13000) * 100}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 bg-white rounded-lg border border-slate-100 text-center text-xs text-slate-500">
                          Voter density rankings unavailable. Authoritative GIS area datasets are not yet mapped for these districts in PostgreSQL.
                        </div>
                      )}
                    </div>

                    {/* Campaign Activity Ranking Card */}
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                        <Activity className="w-4 h-4 text-emerald-600" />
                        <span>Campaign Activity Index (Out of 100)</span>
                      </h3>
                      {activityRankings.length > 0 ? (
                        <div className="space-y-2">
                          {activityRankings.map((d, idx) => (
                            <div
                              key={d.id}
                              onClick={() => setSelectedDistrict(d)}
                              className={`p-2 rounded-lg text-xs flex items-center justify-between cursor-pointer border ${
                                selectedDistrict?.id === d.id ? 'bg-white border-emerald-400 shadow-xs' : 'bg-white border-slate-100 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center space-x-2">
                                <span className="font-bold text-slate-400 font-mono w-4">#{idx + 1}</span>
                                <span className="font-bold text-slate-800">{d.name}</span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <span className="font-mono font-bold text-emerald-700">{d.campaignActivity.activityScore}/100</span>
                                <div className="w-16 bg-slate-200 h-2 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-emerald-600"
                                    style={{ width: `${d.campaignActivity.activityScore}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 bg-white rounded-lg border border-slate-100 text-center text-xs text-slate-500">
                          Campaign activity rankings unavailable. No field campaign activity scores recorded in PostgreSQL.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Quick Sub-Zone Breakdown Bar */}
          {selectedDistrict && (
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                  <MapPin className="w-4 h-4 text-blue-600" />
                  <span>Sub-Ward Clusters inside {selectedDistrict.name}</span>
                </span>
                <span className="text-[11px] text-slate-500">
                  {selectedDistrict.subZones?.length || 0} Ward Clusters Mapped
                </span>
              </div>
              {Array.isArray(selectedDistrict.subZones) && selectedDistrict.subZones.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {selectedDistrict.subZones.map((sz, idx) => (
                    <div key={idx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                      <div className="font-bold text-slate-800 truncate" title={sz.name}>{sz.name}</div>
                      {sz.acName && <div className="text-[10px] text-slate-500 truncate">{sz.acName}</div>}
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>Booths:</span>
                        <strong className="text-slate-900">{sz.boothsCount != null ? sz.boothsCount.toLocaleString() : 'Unavailable'}</strong>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>Voters:</span>
                        <strong className="text-blue-700">{sz.registeredVoters != null ? sz.registeredVoters.toLocaleString() : 'Unavailable'}</strong>
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>Density:</span>
                        <strong>{typeof sz.density === 'number' ? `${sz.density.toLocaleString()}/km²` : 'Unavailable'}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic py-1">
                  No sub-ward micro-clusters mapped for this district in PostgreSQL.
                </p>
              )}
            </div>
          )}

          {/* Booth-to-Voter Integrity & GIS Coverage Matrix Panels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {boothToVoterIntegrity && (
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Booth-to-Voter Data Integrity</span>
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    boothToVoterIntegrity.mappingStatus === 'COMPLETE' ? 'bg-emerald-100 text-emerald-800'
                    : boothToVoterIntegrity.mappingStatus === 'PARTIAL' ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-600'
                  }`}>
                    {boothToVoterIntegrity.mappingStatus || 'UNAVAILABLE'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Ingested Voters</span>
                    <strong className="text-sm font-black text-slate-900">
                      {boothToVoterIntegrity.totalVoterRecords != null ? boothToVoterIntegrity.totalVoterRecords.toLocaleString() : 'Unavailable'}
                    </strong>
                  </div>
                  <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                    <span className="text-[10px] text-emerald-700 block uppercase font-bold">Valid Matched</span>
                    <strong className="text-sm font-black text-emerald-900">
                      {boothToVoterIntegrity.validMatchedRecords != null ? boothToVoterIntegrity.validMatchedRecords.toLocaleString() : 'Unavailable'}
                      {boothToVoterIntegrity.mappingPercentage != null ? ` (${boothToVoterIntegrity.mappingPercentage}%)` : ''}
                    </strong>
                  </div>
                  <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
                    <span className="text-[10px] text-amber-700 block uppercase font-bold">Ambiguous Refs</span>
                    <strong className="text-sm font-black text-amber-900">
                      {boothToVoterIntegrity.ambiguousRecords != null ? boothToVoterIntegrity.ambiguousRecords.toLocaleString() : 'Unavailable'}
                    </strong>
                  </div>
                  <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-200">
                    <span className="text-[10px] text-rose-700 block uppercase font-bold">Unmatched Refs</span>
                    <strong className="text-sm font-black text-rose-900">
                      {boothToVoterIntegrity.unmatchedRecords != null ? boothToVoterIntegrity.unmatchedRecords.toLocaleString() : 'Unavailable'}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {gisCoverage && (
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Database className="w-4 h-4 text-blue-600" />
                    <span>GIS Boundary Coverage Matrix</span>
                  </span>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-full text-[10px] font-bold">
                    {gisCoverage.coordinatePointsAvailable ? 'GPS Point Ready' : 'Points Unavailable'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">{gisCoverage.missingDatasetExplanation}</p>
                {Array.isArray(gisCoverage.levels) && gisCoverage.levels.length > 0 && (
                  <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                    {gisCoverage.levels.map((lvl) => (
                      <div key={lvl.level} className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                        <div className="font-bold text-slate-800">{lvl.level} ({lvl.totalRecords.toLocaleString()})</div>
                        <div className="text-slate-500">Poly: {lvl.polygonGeometryRecords} • GPS: {lvl.coordinatePointRecords.toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Selected District Telemetry & Intelligence Inspector */}
        <div className="lg:col-span-4 space-y-4">
          {selectedDistrict ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-5">
              {/* Header Badge */}
              <div className="space-y-2 border-b border-slate-100 pb-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-lg uppercase tracking-wider">
                    {selectedDistrict.code} • {selectedDistrict.type}
                  </span>
                  <span className="text-xs font-bold text-slate-700">
                    {selectedDistrict.pastMargin || 'Margin: Unavailable'}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">{selectedDistrict.name}</h2>
                <p className="text-xs text-slate-500">
                  Area: <strong>{selectedDistrict.areaSqKm !== null && selectedDistrict.areaSqKm !== undefined ? `${selectedDistrict.areaSqKm.toLocaleString()} km²` : 'Unavailable'}</strong> • Total Polling Booths: <strong>{selectedDistrict.totalBooths !== null && selectedDistrict.totalBooths !== undefined ? selectedDistrict.totalBooths.toLocaleString() : (selectedDistrict.acCount === 0 ? 'Unavailable (No AC records)' : 'Unavailable')}</strong>
                </p>
              </div>

              {/* Primary Heat Metrics Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl space-y-0.5">
                  <span className="text-[10px] font-bold text-blue-600 uppercase">Voter Density</span>
                  <div className="text-base font-extrabold text-blue-900">
                    {selectedDistrict.voterDensityPerSqKm !== null && selectedDistrict.voterDensityPerSqKm !== undefined ? (
                      <>
                        {selectedDistrict.voterDensityPerSqKm.toLocaleString()}
                        <span className="text-[10px] font-normal text-blue-700">/km²</span>
                      </>
                    ) : 'Unavailable'}
                  </div>
                  <span className="text-[10px] text-blue-600 block">{selectedDistrict.voterDensityPerSqKm ? `${selectedDistrict.densityTier} Concentration` : 'Unavailable'}</span>
                </div>

                <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl space-y-0.5">
                  <span className="text-[10px] font-bold text-emerald-600 uppercase">Campaign Activity</span>
                  <div className="text-base font-extrabold text-emerald-900">
                    {selectedDistrict.campaignActivity?.activityScore !== null && selectedDistrict.campaignActivity?.activityScore !== undefined ? (
                      <>
                        {selectedDistrict.campaignActivity.activityScore}
                        <span className="text-[10px] font-normal text-emerald-700">/100</span>
                      </>
                    ) : 'Unavailable'}
                  </div>
                  <span className="text-[10px] text-emerald-600 block">
                    {selectedDistrict.campaignActivity?.boothCoveragePct !== null && selectedDistrict.campaignActivity?.boothCoveragePct !== undefined ? `${selectedDistrict.campaignActivity.boothCoveragePct}% Booth Coverage` : 'Unavailable'}
                  </span>
                </div>

                <div className="p-3 bg-purple-50/70 border border-purple-100 rounded-xl space-y-0.5">
                  <span className="text-[10px] font-bold text-purple-600 uppercase">District Electors</span>
                  <div className="text-base font-extrabold text-purple-900">
                    {selectedDistrict?.registeredElectors !== null && selectedDistrict?.registeredElectors !== undefined
                      ? Number(selectedDistrict.registeredElectors).toLocaleString()
                      : (selectedDistrict.acCount === 0 ? 'Unavailable (No AC records)' : 'Unavailable')}
                  </div>
                  <span className="text-[10px] text-purple-600 block">
                    {selectedDistrict?.turnoutLikelihood ? `${selectedDistrict.turnoutLikelihood}% Turnout Rate` : `Across ${selectedDistrict.acCount || 0} linked AC(s)`}
                  </span>
                </div>

                <div className="p-3 bg-amber-50/70 border border-amber-100 rounded-xl space-y-0.5">
                  <span className="text-[10px] font-bold text-amber-600 uppercase">Ground Force</span>
                  <div className="text-base font-extrabold text-amber-900">
                    {(selectedDistrict.campaignActivity?.activeVolunteers ?? campaignActivitySummary?.volunteersAssigned) != null ? (
                      <>
                        {selectedDistrict.campaignActivity?.activeVolunteers ?? campaignActivitySummary?.volunteersAssigned}
                        <span className="text-[10px] font-normal text-amber-700"> Active</span>
                      </>
                    ) : 'Unavailable'}
                  </div>
                  <span className="text-[10px] text-amber-600 block">
                    {campaignActivitySummary?.volunteersVerified != null ? `${campaignActivitySummary.volunteersVerified} KYC Verified` : 'Unavailable'}
                  </span>
                </div>
              </div>

              {/* Activity Breakdown */}
              <div className="space-y-2 text-xs">
                <strong className="text-slate-800 block">Ground Campaign Breakdown (PostgreSQL):</strong>
                <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Doorstep Canvasses:</span>
                    <strong className="text-slate-900">
                      {(selectedDistrict.campaignActivity?.doorstepCanvasses ?? campaignActivitySummary?.doorstepCanvasses) != null
                        ? (selectedDistrict.campaignActivity?.doorstepCanvasses ?? campaignActivitySummary?.doorstepCanvasses).toLocaleString()
                        : 'Unavailable'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Campaign Programs / Rallies:</span>
                    <strong className="text-slate-900">
                      {(selectedDistrict.campaignActivity?.ralliesHeld ?? campaignActivitySummary?.ralliesHeld) != null
                        ? `${selectedDistrict.campaignActivity?.ralliesHeld ?? campaignActivitySummary?.ralliesHeld} events`
                        : 'Unavailable'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Booths Assigned / Visited:</span>
                    <strong className="text-slate-900">
                      {campaignActivitySummary?.boothsAssigned != null
                        ? `${campaignActivitySummary.boothsAssigned} assigned • ${campaignActivitySummary.boothsVisited ?? 0} visited`
                        : 'Unavailable'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Approved Tasks / Verified Booths:</span>
                    <strong className="text-slate-900">
                      {campaignActivitySummary?.tasksApproved != null
                        ? `${campaignActivitySummary.tasksApproved}/${campaignActivitySummary.tasksTotal ?? 0} tasks • ${campaignActivitySummary.boothsVerified ?? 0} booths`
                        : 'Unavailable'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Surveys Completed:</span>
                    <strong className="text-slate-900">
                      {campaignActivitySummary?.surveysCompleted != null
                        ? campaignActivitySummary.surveysCompleted.toLocaleString()
                        : 'Unavailable'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Key Issues & Demographics */}
              <div className="space-y-2 text-xs">
                <strong className="text-slate-800 block">Top Voter Demands & Civic Issues:</strong>
                {Array.isArray(selectedDistrict.topCivicIssues) && selectedDistrict.topCivicIssues.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedDistrict.topCivicIssues.map((issue, idx) => (
                      <span key={idx} className="px-2.5 py-1 bg-slate-100 text-slate-700 font-medium rounded-lg text-[11px]">
                        {issue}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">No surveyed civic issues recorded in PostgreSQL</p>
                )}
              </div>

              {/* Operational Telemetry Notice & Authorized Dispatch Navigation */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-[11px] text-slate-600 space-y-1">
                  <span className="font-semibold text-slate-700 block">Operational Telemetry Status:</span>
                  <p>
                    {selectedDistrict.registeredElectors !== null
                      ? `Authoritative roll records active (${Number(selectedDistrict.registeredElectors).toLocaleString()} electors across ${selectedDistrict.acCount || 1} ACs). Field team deployments managed via Volunteer OS.`
                      : 'Constituency records not populated in PostgreSQL. Field operations and tactical surge actions are unavailable.'}
                  </p>
                </div>
                {typeof onNavigateToVolunteers === 'function' && (
                  <button
                    onClick={() => onNavigateToVolunteers()}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center justify-center space-x-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Open Volunteer Dispatch & Telemetry</span>
                  </button>
                )}
                {typeof onNavigateToTasks === 'function' && (
                  <button
                    onClick={() => onNavigateToTasks()}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center justify-center space-x-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>View Active Campaign Tasks</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2 text-slate-500 text-xs">
              <Compass className="w-8 h-8 mx-auto text-slate-400" />
              <p className="font-bold text-slate-700">Select an electoral district</p>
              <p>Click on any district polygon or matrix cell to inspect detailed density and activity metrics.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
