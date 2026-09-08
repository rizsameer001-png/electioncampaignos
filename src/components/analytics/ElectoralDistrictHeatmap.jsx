import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { useAuth } from '../../context/AuthContext.jsx';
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
  X
} from 'lucide-react';

// Comprehensive Electoral Districts Dataset for the Region
export const ELECTORAL_DISTRICTS_DATA = [
  {
    id: 'dist-1',
    code: 'AC-388',
    name: 'Varanasi North',
    type: 'Urban Core',
    areaSqKm: 34.5,
    totalVoters: 412500,
    registeredElectors: 398200,
    voterDensityPerSqKm: 11956, // High density
    densityTier: 'Very High',
    turnoutLikelihood: 68.4,
    pastMargin: '+12.4% (Lead)',
    totalBooths: 385,
    keyDemographics: {
      youthPct: 41,
      workingClassPct: 46,
      seniorPct: 13,
      dominantGroup: 'Weavers, Traders & Students'
    },
    topCivicIssues: ['Handloom Power Subsidy', 'Sewerage & Cleanliness', 'Youth Employment', 'Market Traffic'],
    campaignActivity: {
      activityScore: 92, // 0 - 100
      doorstepCanvasses: 24800,
      ralliesHeld: 14,
      volunteerHours: 3420,
      activeVolunteers: 68,
      pamphletsDistributed: 78000,
      phoneCallsCompleted: 45200,
      lawnSignsPlaced: 1240,
      boothCoveragePct: 88.5,
      lastEventDate: 'Today (Dashashwamedh Sabha)'
    },
    geoPolygon: [
      [240, 110], [330, 95], [370, 150], [340, 220], [250, 200], [210, 150]
    ],
    centroid: [290, 150],
    subZones: [
      { name: 'Chowk & Viswanath Corridor', density: 14200, activity: 95 },
      { name: 'Nadesar & Cantt North', density: 10800, activity: 88 },
      { name: 'Jaitpura & Weaver Nagar', density: 13500, activity: 94 },
      { name: 'Pandeypur Hub', density: 9800, activity: 82 }
    ]
  },
  {
    id: 'dist-2',
    code: 'AC-390',
    name: 'Varanasi South',
    type: 'Heritage & Waterfront',
    areaSqKm: 28.2,
    totalVoters: 365000,
    registeredElectors: 351400,
    voterDensityPerSqKm: 12943, // Highest urban density
    densityTier: 'Very High',
    turnoutLikelihood: 71.2,
    pastMargin: '+5.8% (Battleground)',
    totalBooths: 342,
    keyDemographics: {
      youthPct: 37,
      workingClassPct: 51,
      seniorPct: 12,
      dominantGroup: 'Artisans, Pilgrimage Traders & Waterfront Communities'
    },
    topCivicIssues: ['Ghat Restoration & Pollution', 'Heritage Zone Tax Ease', 'Safe Drinking Water', 'Pothole Repairs'],
    campaignActivity: {
      activityScore: 95,
      doorstepCanvasses: 28400,
      ralliesHeld: 18,
      volunteerHours: 4150,
      activeVolunteers: 82,
      pamphletsDistributed: 92000,
      phoneCallsCompleted: 51200,
      lawnSignsPlaced: 1680,
      boothCoveragePct: 92.4,
      lastEventDate: 'Yesterday (Ghat Corner Meet)'
    },
    geoPolygon: [
      [250, 200], [340, 220], [360, 290], [310, 340], [230, 310], [210, 250]
    ],
    centroid: [280, 270],
    subZones: [
      { name: 'Dashashwamedh & Godowlia', density: 15400, activity: 98 },
      { name: 'Madanpura Weavers', density: 14800, activity: 96 },
      { name: 'Assi Ghat Reach', density: 11900, activity: 92 },
      { name: 'Kedar Ghat Waterfront', density: 11200, activity: 90 }
    ]
  },
  {
    id: 'dist-3',
    code: 'AC-387',
    name: 'Varanasi Cantt',
    type: 'Urban & Institutional',
    areaSqKm: 52.8,
    totalVoters: 448000,
    registeredElectors: 432000,
    voterDensityPerSqKm: 8484, // High-Medium
    densityTier: 'High',
    turnoutLikelihood: 64.8,
    pastMargin: '+18.2% (Stronghold)',
    totalBooths: 410,
    keyDemographics: {
      youthPct: 44,
      workingClassPct: 42,
      seniorPct: 14,
      dominantGroup: 'Service Class, University Students & Defence Families'
    },
    topCivicIssues: ['BHU Trauma Center Expansion', 'Flyover Congestion', 'Drainage Waterlogging', 'Broadband & Tech Hub'],
    campaignActivity: {
      activityScore: 78,
      doorstepCanvasses: 19400,
      ralliesHeld: 11,
      volunteerHours: 2750,
      activeVolunteers: 54,
      pamphletsDistributed: 64000,
      phoneCallsCompleted: 38900,
      lawnSignsPlaced: 950,
      boothCoveragePct: 76.2,
      lastEventDate: '2 days ago (Campus Dialogue)'
    },
    geoPolygon: [
      [140, 190], [230, 210], [250, 300], [210, 370], [130, 330], [110, 240]
    ],
    centroid: [180, 270],
    subZones: [
      { name: 'BHU University Campus', density: 7800, activity: 84 },
      { name: 'Cantt Railway Station Colony', density: 10400, activity: 80 },
      { name: 'Lanka Chowk Commercial', density: 9200, activity: 82 },
      { name: 'Sunderpur Residential', density: 7200, activity: 70 }
    ]
  },
  {
    id: 'dist-4',
    code: 'AC-391',
    name: 'Rohaniya',
    type: 'Semi-Urban & Transport Hub',
    areaSqKm: 88.6,
    totalVoters: 395000,
    registeredElectors: 378000,
    voterDensityPerSqKm: 4458, // Medium
    densityTier: 'Medium',
    turnoutLikelihood: 73.5,
    pastMargin: '+3.1% (High Swing)',
    totalBooths: 360,
    keyDemographics: {
      youthPct: 40,
      workingClassPct: 52,
      seniorPct: 8,
      dominantGroup: 'Agrarian, Transporters & Industrial Labor'
    },
    topCivicIssues: ['Highway Ring Road Service Lanes', 'Mandi Pricing Reforms', 'Canal Water Supply', 'Rural Electric Supply'],
    campaignActivity: {
      activityScore: 84,
      doorstepCanvasses: 21200,
      ralliesHeld: 15,
      volunteerHours: 3100,
      activeVolunteers: 62,
      pamphletsDistributed: 71000,
      phoneCallsCompleted: 42000,
      lawnSignsPlaced: 1120,
      boothCoveragePct: 81.0,
      lastEventDate: '3 days ago (Kisan Sabha)'
    },
    geoPolygon: [
      [110, 330], [210, 370], [220, 460], [140, 500], [60, 450], [50, 380]
    ],
    centroid: [140, 420],
    subZones: [
      { name: 'Rohaniya Mandi Complex', density: 5600, activity: 88 },
      { name: 'Mohansarai Transport Hub', density: 4900, activity: 85 },
      { name: 'Kandwa Agrarian Cluster', density: 3800, activity: 79 },
      { name: 'Gangapur Nagar Panchayat', density: 4200, activity: 82 }
    ]
  },
  {
    id: 'dist-5',
    code: 'AC-392',
    name: 'Sevapuri',
    type: 'Rural & Agricultural',
    areaSqKm: 142.4,
    totalVoters: 342000,
    registeredElectors: 326000,
    voterDensityPerSqKm: 2401, // Low-Medium
    densityTier: 'Low',
    turnoutLikelihood: 76.8,
    pastMargin: '-2.4% (Opponent Lean / Opportunity)',
    totalBooths: 315,
    keyDemographics: {
      youthPct: 35,
      workingClassPct: 56,
      seniorPct: 9,
      dominantGroup: 'Farmers, Dairy Cooperatives & Rural Artisans'
    },
    topCivicIssues: ['Solar Pump Subsidies', 'Fertilizer Warehouse Access', 'Primary Health Center Staffing', 'Paved Village Roads'],
    campaignActivity: {
      activityScore: 64, // Under-canvassed opportunity!
      doorstepCanvasses: 13500,
      ralliesHeld: 8,
      volunteerHours: 1920,
      activeVolunteers: 38,
      pamphletsDistributed: 42000,
      phoneCallsCompleted: 24500,
      lawnSignsPlaced: 580,
      boothCoveragePct: 58.4,
      lastEventDate: '5 days ago (Village Chaupal)'
    },
    geoPolygon: [
      [30, 220], [120, 240], [130, 330], [50, 380], [10, 310]
    ],
    centroid: [70, 290],
    subZones: [
      { name: 'Kapsethi Bazar', density: 3200, activity: 72 },
      { name: 'Rameshwar Temple Belt', density: 2400, activity: 62 },
      { name: 'Gosaipur Gram', density: 2100, activity: 59 },
      { name: 'Tikari Rural Junction', density: 1900, activity: 60 }
    ]
  },
  {
    id: 'dist-6',
    code: 'AC-385',
    name: 'Pindra',
    type: 'Rural & Airport Corridor',
    areaSqKm: 168.0,
    totalVoters: 372000,
    registeredElectors: 358000,
    voterDensityPerSqKm: 2214, // Low
    densityTier: 'Low',
    turnoutLikelihood: 74.2,
    pastMargin: '+4.5% (Toss-up)',
    totalBooths: 340,
    keyDemographics: {
      youthPct: 39,
      workingClassPct: 52,
      seniorPct: 9,
      dominantGroup: 'Agricultural Landholders & Airport Support Workers'
    },
    topCivicIssues: ['Lal Bahadur Shastri Airport Expansion Jobs', 'Cold Storage Setup', 'Rural Schools', 'Electric Grid Reliability'],
    campaignActivity: {
      activityScore: 71,
      doorstepCanvasses: 16200,
      ralliesHeld: 10,
      volunteerHours: 2340,
      activeVolunteers: 44,
      pamphletsDistributed: 52000,
      phoneCallsCompleted: 31000,
      lawnSignsPlaced: 710,
      boothCoveragePct: 67.2,
      lastEventDate: '4 days ago (Kisan Motorcade)'
    },
    geoPolygon: [
      [70, 70], [170, 50], [230, 110], [150, 180], [50, 140]
    ],
    centroid: [130, 110],
    subZones: [
      { name: 'Babatpur Airport Environs', density: 3100, activity: 78 },
      { name: 'Pindra Tahsil Sadar', density: 2800, activity: 74 },
      { name: 'Sindhora Rural Bazar', density: 2100, activity: 66 },
      { name: 'Phulpur North', density: 1800, activity: 65 }
    ]
  },
  {
    id: 'dist-7',
    code: 'AC-386',
    name: 'Shivpur',
    type: 'Outer Urban & Industrial',
    areaSqKm: 62.4,
    totalVoters: 388000,
    registeredElectors: 372000,
    voterDensityPerSqKm: 6217, // Medium-High
    densityTier: 'High',
    turnoutLikelihood: 69.1,
    pastMargin: '+8.9% (Lean Lead)',
    totalBooths: 355,
    keyDemographics: {
      youthPct: 43,
      workingClassPct: 47,
      seniorPct: 10,
      dominantGroup: 'Small Scale Industry, Trade & Transport'
    },
    topCivicIssues: ['Industrial Waste & Drainage', 'Truck Terminal Congestion', 'Micro-Credit Loans', 'Clean Piped Gas'],
    campaignActivity: {
      activityScore: 86,
      doorstepCanvasses: 22600,
      ralliesHeld: 13,
      volunteerHours: 3250,
      activeVolunteers: 58,
      pamphletsDistributed: 74000,
      phoneCallsCompleted: 44000,
      lawnSignsPlaced: 1190,
      boothCoveragePct: 83.5,
      lastEventDate: '2 days ago (Industrial Ward Meet)'
    },
    geoPolygon: [
      [170, 50], [280, 40], [330, 95], [240, 110], [150, 180]
    ],
    centroid: [230, 90],
    subZones: [
      { name: 'Shivpur Industrial Area', density: 7800, activity: 89 },
      { name: 'Tarna Commercial Corridor', density: 6400, activity: 86 },
      { name: 'Pisaur Residential Ext.', density: 5600, activity: 82 },
      { name: 'Hukulganj Enclave', density: 6900, activity: 87 }
    ]
  },
  {
    id: 'dist-8',
    code: 'AC-384',
    name: 'Ajgara (SC)',
    type: 'Rural Reserved Segment',
    areaSqKm: 154.0,
    totalVoters: 358000,
    registeredElectors: 342000,
    voterDensityPerSqKm: 2324, // Low
    densityTier: 'Low',
    turnoutLikelihood: 75.0,
    pastMargin: '+1.8% (Key Battleground)',
    totalBooths: 330,
    keyDemographics: {
      youthPct: 38,
      workingClassPct: 54,
      seniorPct: 8,
      dominantGroup: 'SC/ST Communities, Artisans & Farm Labor'
    },
    topCivicIssues: ['SC Community Welfare Hostels', 'Irrigation Tube-well Power', 'Skill Centers for Women', 'Legal Aid & Entitlements'],
    campaignActivity: {
      activityScore: 82,
      doorstepCanvasses: 19800,
      ralliesHeld: 14,
      volunteerHours: 2980,
      activeVolunteers: 52,
      pamphletsDistributed: 68000,
      phoneCallsCompleted: 39500,
      lawnSignsPlaced: 920,
      boothCoveragePct: 78.4,
      lastEventDate: 'Yesterday (Social Justice Rally)'
    },
    geoPolygon: [
      [280, 40], [390, 30], [420, 100], [370, 150], [330, 95]
    ],
    centroid: [350, 80],
    subZones: [
      { name: 'Ajgara Block Sadar', density: 2900, activity: 85 },
      { name: 'Cholapur Market Center', density: 3400, activity: 86 },
      { name: 'Muradganj Craft Cluster', density: 2600, activity: 80 },
      { name: 'Dharohar Gram', density: 1800, activity: 76 }
    ]
  },
  {
    id: 'dist-9',
    code: 'AC-393',
    name: 'Ramnagar & Mughalsarai Edge',
    type: 'Riverfront & Fort Belt',
    areaSqKm: 48.0,
    totalVoters: 285000,
    registeredElectors: 271000,
    voterDensityPerSqKm: 5937, // Medium-High
    densityTier: 'Medium',
    turnoutLikelihood: 70.8,
    pastMargin: '+6.2% (Moderate Lead)',
    totalBooths: 265,
    keyDemographics: {
      youthPct: 40,
      workingClassPct: 49,
      seniorPct: 11,
      dominantGroup: 'Heritage Tourism, Railway Workers & Milkmen'
    },
    topCivicIssues: ['Pontoon Bridge Permanent Replacement', 'Ramnagar Fort Tourism Infrastructure', 'Railway Employee Housing', 'Lassi & Sweet Artisans Support'],
    campaignActivity: {
      activityScore: 75,
      doorstepCanvasses: 15800,
      ralliesHeld: 9,
      volunteerHours: 2210,
      activeVolunteers: 42,
      pamphletsDistributed: 48000,
      phoneCallsCompleted: 29400,
      lawnSignsPlaced: 690,
      boothCoveragePct: 72.8,
      lastEventDate: '3 days ago (Fort Gate Sabha)'
    },
    geoPolygon: [
      [340, 220], [430, 200], [460, 290], [390, 360], [360, 290]
    ],
    centroid: [400, 270],
    subZones: [
      { name: 'Ramnagar Fort Sadar', density: 7200, activity: 80 },
      { name: 'Parao Transport Chowk', density: 6800, activity: 76 },
      { name: 'Samne Ghat Bridge Base', density: 5400, activity: 74 },
      { name: 'Tengra Mor Industrial', density: 4400, activity: 70 }
    ]
  }
];

// Activity matrix metric definitions
export const MATRIX_METRICS = [
  { id: 'voterDensity', label: 'Voter Density (per km²)', short: 'Density', max: 13000, unit: ' voters/km²' },
  { id: 'registeredElectors', label: 'Registered Electors', short: 'Electors', max: 450000, unit: ' voters' },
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
  const candidateScopeConstituency = authorizedConstituency || currentUser?.constituencyName || 'Varanasi North';

  const defaultDist = useMemo(() => {
    if (isCandidate) {
      const match = ELECTORAL_DISTRICTS_DATA.find(d => 
        d.name.toLowerCase().includes(candidateScopeConstituency.toLowerCase()) || 
        candidateScopeConstituency.toLowerCase().includes(d.name.toLowerCase())
      );
      if (match) return match;
    }
    return ELECTORAL_DISTRICTS_DATA[0];
  }, [isCandidate, candidateScopeConstituency]);

  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const tooltipRef = useRef(null);

  // View & Mode State
  const [viewMode, setViewMode] = useState('geo'); // 'geo' | 'matrix' | 'gap' | 'ranking'
  const [colorPalette, setColorPalette] = useState('viridis'); // 'viridis' | 'turbo' | 'ylorrd' | 'plasma' | 'emerald_amber'
  const [activeMetric, setActiveMetric] = useState('combined'); // 'combined' | 'density' | 'activity' | 'coverage' | 'swing'
  const [districtFilter, setDistrictFilter] = useState('all'); // 'all' | 'urban' | 'rural' | 'battleground'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState(defaultDist);
  const [zoomScale, setZoomScale] = useState(1);
  const [showGridOverlay, setShowGridOverlay] = useState(true);
  const [isSimulatingLivePings, setIsSimulatingLivePings] = useState(true);
  const [livePings, setLivePings] = useState([]);
  const [toastMessage, setToastMessage] = useState(null);

  // Filtered districts list
  const filteredDistricts = useMemo(() => {
    return ELECTORAL_DISTRICTS_DATA.filter(dist => {
      const matchSearch = dist.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          dist.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          dist.type.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchSearch) return false;
      if (districtFilter === 'all') return true;
      if (districtFilter === 'urban') return dist.type.toLowerCase().includes('urban');
      if (districtFilter === 'rural') return dist.type.toLowerCase().includes('rural');
      if (districtFilter === 'battleground') return dist.pastMargin.includes('Battleground') || dist.pastMargin.includes('Swing') || dist.pastMargin.includes('Opportunity');
      return true;
    });
  }, [searchQuery, districtFilter]);

  // Generate continuous simulation pings
  useEffect(() => {
    if (!isSimulatingLivePings) return;
    const interval = setInterval(() => {
      const randomDist = ELECTORAL_DISTRICTS_DATA[Math.floor(Math.random() * ELECTORAL_DISTRICTS_DATA.length)];
      const jitterX = (Math.random() - 0.5) * 30;
      const jitterY = (Math.random() - 0.5) * 30;
      const newPing = {
        id: `ping-${Date.now()}`,
        districtId: randomDist.id,
        districtName: randomDist.name,
        x: randomDist.centroid[0] + jitterX,
        y: randomDist.centroid[1] + jitterY,
        type: Math.random() > 0.4 ? 'Doorstep Canvass' : Math.random() > 0.5 ? 'Phone Log' : 'Lawn Sign Placed',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      };
      setLivePings(prev => [newPing, ...prev.slice(0, 15)]);
    }, 2800);
    return () => clearInterval(interval);
  }, [isSimulatingLivePings]);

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

    // River Ganga Landmark Curve for Geographic Realism
    const gangaPathData = d3.line().curve(d3.curveCatmullRom)([
      [360, 480], [390, 410], [340, 310], [360, 230], [390, 180], [440, 120], [480, 50]
    ]);
    g.append('path')
      .attr('d', gangaPathData)
      .attr('fill', 'none')
      .attr('stroke', '#38bdf8')
      .attr('stroke-width', 9)
      .attr('stroke-linecap', 'round')
      .attr('opacity', 0.45);
    g.append('text')
      .attr('x', 410).attr('y', 160)
      .attr('fill', '#0284c7')
      .attr('font-size', '9px')
      .attr('font-weight', '700')
      .attr('letter-spacing', '2px')
      .attr('opacity', 0.7)
      .text('HOLY GANGA RIVER');

    // Heatmap Value Calculation helper per district
    const getDistrictHeatValue = (dist) => {
      if (activeMetric === 'density') {
        return (dist.voterDensityPerSqKm / 13000) * 100;
      }
      if (activeMetric === 'activity') {
        return dist.campaignActivity.activityScore;
      }
      if (activeMetric === 'coverage') {
        return dist.campaignActivity.boothCoveragePct;
      }
      if (activeMetric === 'swing') {
        return dist.turnoutLikelihood;
      }
      // 'combined': average of normalized density and activity score
      const normDensity = (dist.voterDensityPerSqKm / 13000) * 100;
      return (normDensity * 0.45) + (dist.campaignActivity.activityScore * 0.55);
    };

    // Draw District Polygons with D3
    const districtsGroup = g.append('g').attr('class', 'districts-layer');

    filteredDistricts.forEach((dist) => {
      const isSelected = selectedDistrict?.id === dist.id;
      const heatScore = getDistrictHeatValue(dist);
      let fillColor = getColorScale(heatScore, 20, 98);

      // Gap Analysis Mode: Highlights under-canvassed high density zones in Red
      if (viewMode === 'gap') {
        const densityNorm = (dist.voterDensityPerSqKm / 13000) * 100;
        const actScore = dist.campaignActivity.activityScore;
        const gap = densityNorm - actScore; // positive = high density but low activity
        if (gap > 15) {
          fillColor = '#ef4444'; // Red Alert: Opportunity / Blindspot Zone
        } else if (gap < -10) {
          fillColor = '#10b981'; // Green: High Coverage Area
        } else {
          fillColor = '#f59e0b'; // Amber: Balanced
        }
      }

      const polygonPath = d3.line()(dist.geoPolygon) + 'Z';

      // District Area Shape
      const pathEl = districtsGroup.append('path')
        .attr('d', polygonPath)
        .attr('fill', fillColor)
        .attr('fill-opacity', isSelected ? 0.92 : 0.78)
        .attr('stroke', isSelected ? '#1e293b' : '#ffffff')
        .attr('stroke-width', isSelected ? 3.5 : 1.75)
        .attr('cursor', 'pointer')
        .style('transition', 'all 0.2s ease')
        .attr('filter', isSelected ? 'url(#district-glow)' : null);

      // Mouse events
      pathEl
        .on('mouseenter', function(event) {
          d3.select(this)
            .attr('fill-opacity', 0.98)
            .attr('stroke-width', isSelected ? 4 : 2.5);

          if (tooltipRef.current) {
            tooltipRef.current.style.opacity = 1;
            tooltipRef.current.style.left = `${event.pageX + 14}px`;
            tooltipRef.current.style.top = `${event.pageY - 28}px`;
            tooltipRef.current.innerHTML = `
              <div class="p-2.5 bg-slate-900 text-white rounded-xl shadow-xl text-xs space-y-1 max-w-xs border border-slate-700">
                <div class="flex items-center justify-between gap-2 border-b border-slate-700 pb-1">
                  <span class="font-bold text-amber-400">${dist.name}</span>
                  <span class="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded font-mono">${dist.code}</span>
                </div>
                <div class="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] pt-1">
                  <div>Voter Density: <strong class="text-emerald-400">${dist.voterDensityPerSqKm.toLocaleString()}/km²</strong></div>
                  <div>Electors: <strong>${dist.registeredElectors.toLocaleString()}</strong></div>
                  <div>Activity Score: <strong class="text-blue-400">${dist.campaignActivity.activityScore}/100</strong></div>
                  <div>Booth Coverage: <strong>${dist.campaignActivity.boothCoveragePct}%</strong></div>
                  <div>Doors Knocked: <strong>${dist.campaignActivity.doorstepCanvasses.toLocaleString()}</strong></div>
                  <div>Volunteers: <strong class="text-purple-300">${dist.campaignActivity.activeVolunteers} on ground</strong></div>
                </div>
                <div class="text-[10px] text-slate-400 italic pt-1">Click district polygon to inspect detailed telemetry</div>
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

      // Sub-zone density clusters (small pulsating circles inside district)
      dist.subZones?.forEach((sz, idx) => {
        const offset = (idx - 1.5) * 16;
        g.append('circle')
          .attr('cx', dist.centroid[0] + offset)
          .attr('cy', dist.centroid[1] + (offset * 0.6))
          .attr('r', Math.max(3, (sz.density / 15000) * 8))
          .attr('fill', '#ffffff')
          .attr('fill-opacity', 0.6)
          .attr('stroke', '#0f172a')
          .attr('stroke-width', 0.5)
          .attr('pointer-events', 'none');
      });

      // District Label & Score Pill at Centroid
      const labelGroup = g.append('g')
        .attr('transform', `translate(${dist.centroid[0]}, ${dist.centroid[1]})`)
        .attr('class', 'district-label-node')
        .attr('cursor', 'pointer')
        .on('click', () => setSelectedDistrict(dist));

      // Label background pill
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
        .text(`${Math.round(heatScore)} Heat • ${dist.voterDensityPerSqKm}/km²`);
    });

    // Real-time simulated telemetry pings animation
    const pingsGroup = g.append('g').attr('class', 'live-telemetry-pings');
    livePings.slice(0, 8).forEach(ping => {
      const pingNode = pingsGroup.append('g')
        .attr('transform', `translate(${ping.x}, ${ping.y})`);

      pingNode.append('circle')
        .attr('r', 12)
        .attr('fill', 'url(#live-ping-glow)')
        .attr('opacity', 0.8)
        .transition()
        .duration(2000)
        .attr('r', 24)
        .attr('opacity', 0)
        .remove();

      pingNode.append('circle')
        .attr('r', 3.5)
        .attr('fill', '#2563eb')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.5);
    });

  }, [viewMode, colorPalette, activeMetric, filteredDistricts, selectedDistrict, showGridOverlay, livePings]);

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

  // Quick Action Dispatch
  const handleQuickDeploy = (actionType) => {
    setToastMessage(`⚡ Success: ${actionType} triggered for ${selectedDistrict.name}! Volunteer coordinators notified.`);
    setTimeout(() => setToastMessage(null), 4000);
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
                Electoral District Heatmap Engine (D3.js)
              </h1>
              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[11px] font-bold rounded-full border border-emerald-200">
                Live D3 Visualizer
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Interactive geospatial heatmap visualizing voter population density and ground campaign activity across assembly segments
            </p>
          </div>

          {/* Quick Metrics Header Pill */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <span className="text-slate-500">Total Electorate:</span>{' '}
              <strong className="text-slate-900">
                {ELECTORAL_DISTRICTS_DATA.reduce((acc, d) => acc + d.registeredElectors, 0).toLocaleString()}
              </strong>
            </div>
            <div className="px-3 py-1.5 bg-blue-50 rounded-xl border border-blue-200 text-xs">
              <span className="text-blue-600 font-medium">Active Volunteers:</span>{' '}
              <strong className="text-blue-900">
                {ELECTORAL_DISTRICTS_DATA.reduce((acc, d) => acc + d.campaignActivity.activeVolunteers, 0)}
              </strong>
            </div>
            <div className="px-3 py-1.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs">
              <span className="text-emerald-700 font-medium">Avg Booth Coverage:</span>{' '}
              <strong className="text-emerald-900">
                {ELECTORAL_DISTRICTS_DATA?.length > 0 ? Math.round(ELECTORAL_DISTRICTS_DATA.reduce((acc, d) => acc + (d.campaignActivity?.boothCoveragePct || 0), 0) / ELECTORAL_DISTRICTS_DATA.length) : 0}%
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
            <button
              onClick={() => setIsSimulatingLivePings(!isSimulatingLivePings)}
              title="Toggle Live Canvass Stream"
              className={`p-2 rounded-xl border text-xs font-bold transition-all ${
                isSimulatingLivePings ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-slate-50 text-slate-500 border-slate-200'
              }`}
            >
              <Radio className={`w-4 h-4 ${isSimulatingLivePings ? 'animate-pulse text-emerald-600' : ''}`} />
            </button>
          </div>
        </div>
      </div>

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
                {isSimulatingLivePings && livePings.length > 0 && (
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
                  <div className="font-bold text-white flex justify-between">
                    <span>
                      {viewMode === 'gap' ? 'Gap Severity Level' : `${activeMetric.toUpperCase()} DENSITY`}
                    </span>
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
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: getColorScale(dist.campaignActivity.activityScore) }} />
                            <span>{dist.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono">({dist.code})</span>
                          </td>
                          {MATRIX_METRICS.map(m => {
                            let val = dist[m.id];
                            if (val === undefined && dist.campaignActivity[m.id] !== undefined) {
                              val = dist.campaignActivity[m.id];
                            }
                            const tVal = (val / m.max) * 100;
                            const bg = getColorScale(tVal);
                            return (
                              <td key={m.id} className="p-2 text-center">
                                <div
                                  className="py-1 px-2 rounded-lg text-white font-bold text-[11px] shadow-2xs inline-block min-w-[56px]"
                                  style={{ backgroundColor: bg }}
                                >
                                  {typeof val === 'number' ? (val > 1000 ? `${(val / 1000).toFixed(1)}k` : val) : val}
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
            {viewMode === 'ranking' && (
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Density Ranking Card */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                      <Users className="w-4 h-4 text-blue-600" />
                      <span>Voter Density Ranking (voters / km²)</span>
                    </h3>
                    <div className="space-y-2">
                      {[...filteredDistricts]
                        .sort((a, b) => b.voterDensityPerSqKm - a.voterDensityPerSqKm)
                        .map((d, idx) => (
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
                  </div>

                  {/* Campaign Activity Ranking Card */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                      <Activity className="w-4 h-4 text-emerald-600" />
                      <span>Campaign Activity Index (Out of 100)</span>
                    </h3>
                    <div className="space-y-2">
                      {[...filteredDistricts]
                        .sort((a, b) => b.campaignActivity.activityScore - a.campaignActivity.activityScore)
                        .map((d, idx) => (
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
                  </div>
                </div>
              </div>
            )}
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
                  {selectedDistrict.subZones?.length || 0} Micro-Clusters Tracked
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {selectedDistrict.subZones?.map((sz, idx) => (
                  <div key={idx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="font-bold text-slate-800 truncate" title={sz.name}>{sz.name}</div>
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Density:</span>
                      <strong className="text-slate-900">{sz.density.toLocaleString()}/km²</strong>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Activity:</span>
                      <strong className="text-emerald-700">{sz.activity}%</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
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
                    {selectedDistrict.pastMargin}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">{selectedDistrict.name}</h2>
                <p className="text-xs text-slate-500">
                  Area: <strong>{selectedDistrict.areaSqKm} km²</strong> • Total Polling Booths: <strong>{selectedDistrict.totalBooths}</strong>
                </p>
              </div>

              {/* Primary Heat Metrics Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl space-y-0.5">
                  <span className="text-[10px] font-bold text-blue-600 uppercase">Voter Density</span>
                  <div className="text-base font-extrabold text-blue-900">
                    {selectedDistrict.voterDensityPerSqKm.toLocaleString()}
                    <span className="text-[10px] font-normal text-blue-700">/km²</span>
                  </div>
                  <span className="text-[10px] text-blue-600 block">{selectedDistrict.densityTier} Concentration</span>
                </div>

                <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl space-y-0.5">
                  <span className="text-[10px] font-bold text-emerald-600 uppercase">Campaign Activity</span>
                  <div className="text-base font-extrabold text-emerald-900">
                    {selectedDistrict.campaignActivity.activityScore}
                    <span className="text-[10px] font-normal text-emerald-700">/100</span>
                  </div>
                  <span className="text-[10px] text-emerald-600 block">
                    {selectedDistrict.campaignActivity.boothCoveragePct}% Booth Coverage
                  </span>
                </div>

                <div className="p-3 bg-purple-50/70 border border-purple-100 rounded-xl space-y-0.5">
                  <span className="text-[10px] font-bold text-purple-600 uppercase">Electors</span>
                  <div className="text-base font-extrabold text-purple-900">
                    {selectedDistrict?.registeredElectors ? (Number(selectedDistrict.registeredElectors) / 1000).toFixed(1) : '0'}k
                  </div>
                  <span className="text-[10px] text-purple-600 block">
                    {selectedDistrict?.turnoutLikelihood || 0}% Turnout Rate
                  </span>
                </div>

                <div className="p-3 bg-amber-50/70 border border-amber-100 rounded-xl space-y-0.5">
                  <span className="text-[10px] font-bold text-amber-600 uppercase">Ground Force</span>
                  <div className="text-base font-extrabold text-amber-900">
                    {selectedDistrict.campaignActivity.activeVolunteers}
                    <span className="text-[10px] font-normal text-amber-700"> Active</span>
                  </div>
                  <span className="text-[10px] text-amber-600 block">
                    {selectedDistrict.campaignActivity.volunteerHours} Total Hours
                  </span>
                </div>
              </div>

              {/* Activity Breakdown */}
              <div className="space-y-2 text-xs">
                <strong className="text-slate-800 block">Ground Campaign Breakdown:</strong>
                <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Doorstep Canvasses:</span>
                    <strong className="text-slate-900">{selectedDistrict.campaignActivity.doorstepCanvasses.toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Rallies & Townhalls:</span>
                    <strong className="text-slate-900">{selectedDistrict.campaignActivity.ralliesHeld} events</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Flyers / Manifestos:</span>
                    <strong className="text-slate-900">{selectedDistrict.campaignActivity.pamphletsDistributed.toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Phone Outreach Completed:</span>
                    <strong className="text-slate-900">{selectedDistrict.campaignActivity.phoneCallsCompleted.toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Lawn Signs & Hoardings:</span>
                    <strong className="text-slate-900">{selectedDistrict.campaignActivity.lawnSignsPlaced}</strong>
                  </div>
                </div>
              </div>

              {/* Key Issues & Demographics */}
              <div className="space-y-2 text-xs">
                <strong className="text-slate-800 block">Top Voter Demands & Civic Issues:</strong>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDistrict.topCivicIssues?.map((issue, idx) => (
                    <span key={idx} className="px-2.5 py-1 bg-slate-100 text-slate-700 font-medium rounded-lg text-[11px]">
                      {issue}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => handleQuickDeploy('Volunteer Reinforcements (10 Staff)')}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center justify-center space-x-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Surge 10 Volunteers to {selectedDistrict.name}</span>
                </button>
                <button
                  onClick={() => handleQuickDeploy('Emergency Townhall Sabre Scheduling')}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center justify-center space-x-1.5"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Schedule Public Sabha / Canvass Blitz</span>
                </button>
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
