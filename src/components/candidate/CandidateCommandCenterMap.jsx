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
  Play,
  Pause,
  Filter,
  CheckCircle2,
  Clock,
  ChevronRight
} from 'lucide-react';

export const CandidateCommandCenterMap = ({
  candidate,
  constituency,
  volunteers = [],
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
  const [activeLayer, setActiveLayer] = useState('all'); // 'all' | 'volunteers' | 'canvassing' | 'booths' | 'heatmap'
  const [geoLevel, setGeoLevel] = useState('AC'); // 'PC' | 'AC' | 'Ward' | 'Booth'
  const [isLiveSimulating, setIsLiveSimulating] = useState(true);
  const [simulatedVolunteers, setSimulatedVolunteers] = useState(volunteers);
  const [selectedEntity, setSelectedEntity] = useState(null);

  // Generate scoped wards and booths dynamically based on candidate's constituency
  const constituencyId = candidate?.constituencyId || candidate?.ac_id || '';
  const isOkhla = constituencyId.includes('okhla') || (candidate?.name || '').toLowerCase().includes('syed');
  const isVaranasi = constituencyId.includes('vns') || (candidate?.name || '').toLowerCase().includes('ananya');

  const constituencyWards = useMemo(() => {
    if (isOkhla) {
      return [
        { id: 'w-okh-1', code: 'W-01', name: 'Jamia Nagar & Batla House', category: 'High Support', status: 'Optimal', coverage: 94, voters: 28500, volunteers: 24, centroid: [160, 160], bounds: [[90, 80], [230, 80], [250, 220], [170, 240], [80, 200]], color: '#10b981' },
        { id: 'w-okh-2', code: 'W-02', name: 'Abul Fazal Enclave & Thokar 4', category: 'High Support', status: 'Optimal', coverage: 91, voters: 26400, volunteers: 20, centroid: [320, 150], bounds: [[240, 80], [390, 80], [410, 210], [330, 230], [245, 210]], color: '#10b981' },
        { id: 'w-okh-3', code: 'W-03', name: 'Shaheen Bagh & Kalindi Kunj', category: 'Core Base', status: 'Optimal', coverage: 92, voters: 29800, volunteers: 26, centroid: [480, 160], bounds: [[400, 80], [550, 90], [540, 230], [470, 240], [405, 210]], color: '#059669' },
        { id: 'w-okh-4', code: 'W-04', name: 'Zakir Nagar & Ghaffar Manzil', category: 'Swing Zone', status: 'Active', coverage: 86, voters: 24100, volunteers: 18, centroid: [150, 310], bounds: [[70, 210], [210, 225], [230, 390], [140, 410], [70, 360]], color: '#3b82f6' },
        { id: 'w-okh-5', code: 'W-05', name: 'Okhla Industrial Area Ph-I/II', category: 'Working Class', status: 'Active', coverage: 82, voters: 27500, volunteers: 16, centroid: [310, 320], bounds: [[220, 220], [380, 220], [400, 400], [300, 420], [225, 380]], color: '#3b82f6' },
        { id: 'w-okh-6', code: 'W-06', name: 'Jasola Vihar & DDA Flats', category: 'Middle Class', status: 'Moderate', coverage: 78, voters: 25900, volunteers: 14, centroid: [470, 310], bounds: [[390, 220], [545, 230], [530, 410], [460, 420], [395, 390]], color: '#f59e0b' },
        { id: 'w-okh-7', code: 'W-07', name: 'Sarita Vihar Pocket A-L', category: 'Gated Colonies', status: 'Moderate', coverage: 74, voters: 31200, volunteers: 15, centroid: [230, 470], bounds: [[130, 400], [330, 410], [350, 530], [220, 545], [120, 500]], color: '#f59e0b' },
        { id: 'w-okh-8', code: 'W-08', name: 'Madanpur Khadar Ext & J.J. Colony', category: 'Critical Gap', status: 'Needs Support', coverage: 65, voters: 34800, volunteers: 11, centroid: [430, 480], bounds: [[340, 410], [530, 410], [510, 545], [410, 550], [340, 520]], color: '#ef4444' }
      ];
    } else if (isVaranasi) {
      return [
        { id: 'w-vns-1', code: 'W-14', name: 'Dashaswamedh Ghat Core', category: 'High Support', status: 'Optimal', coverage: 93, voters: 21500, volunteers: 22, centroid: [160, 160], bounds: [[90, 80], [230, 80], [250, 220], [170, 240], [80, 200]], color: '#10b981' },
        { id: 'w-vns-2', code: 'W-12', name: 'Godowlia Market & Chowk', category: 'Trader Base', status: 'Optimal', coverage: 89, voters: 19800, volunteers: 19, centroid: [320, 150], bounds: [[240, 80], [390, 80], [410, 210], [330, 230], [245, 210]], color: '#10b981' },
        { id: 'w-vns-3', code: 'W-05', name: 'Assi Ghat & BHU North', category: 'Youth & Academic', status: 'Optimal', coverage: 94, voters: 24500, volunteers: 25, centroid: [480, 160], bounds: [[400, 80], [550, 90], [540, 230], [470, 240], [405, 210]], color: '#059669' },
        { id: 'w-vns-4', code: 'W-21', name: 'Madanpura Artisan Quarters', category: 'Artisan Base', status: 'Active', coverage: 87, voters: 23200, volunteers: 20, centroid: [150, 310], bounds: [[70, 210], [210, 225], [230, 390], [140, 410], [70, 360]], color: '#3b82f6' },
        { id: 'w-vns-5', code: 'W-08', name: 'Sigra & Stadium Hub', category: 'Urban Commercial', status: 'Active', coverage: 84, voters: 26100, volunteers: 17, centroid: [310, 320], bounds: [[220, 220], [380, 220], [400, 400], [300, 420], [225, 380]], color: '#3b82f6' },
        { id: 'w-vns-6', code: 'W-16', name: 'Cantonment Civil Lines', category: 'Institutional', status: 'Moderate', coverage: 76, voters: 22400, volunteers: 14, centroid: [470, 310], bounds: [[390, 220], [545, 230], [530, 410], [460, 420], [395, 390]], color: '#f59e0b' },
        { id: 'w-vns-7', code: 'W-03', name: 'Nadesar & Railway Colony', category: 'Semi-Urban', status: 'Moderate', coverage: 71, voters: 28900, volunteers: 13, centroid: [230, 470], bounds: [[130, 400], [330, 410], [350, 530], [220, 545], [120, 500]], color: '#f59e0b' },
        { id: 'w-vns-8', code: 'W-09', name: 'Shivpur Outer Ring Road', category: 'Critical Gap', status: 'Needs Support', coverage: 62, voters: 31500, volunteers: 10, centroid: [430, 480], bounds: [[340, 410], [530, 410], [510, 545], [410, 550], [340, 520]], color: '#ef4444' }
      ];
    } else {
      // Dynamic Candidate Scope (e.g. Municipal Ward / Custom Constituency)
      const baseName = candidate?.wardName || candidate?.constituencyName || constituency?.name || 'Constituency Scope';
      return [
        { id: 'w-cust-1', code: 'Sec-01', name: `${baseName} - Sector A`, category: 'Target Area', status: 'Active', coverage: 0, voters: 0, volunteers: 0, centroid: [200, 180], bounds: [[100, 90], [290, 90], [300, 260], [190, 270], [90, 240]], color: '#3b82f6' },
        { id: 'w-cust-2', code: 'Sec-02', name: `${baseName} - Sector B`, category: 'Target Area', status: 'Active', coverage: 0, voters: 0, volunteers: 0, centroid: [440, 180], bounds: [[320, 90], [520, 90], [510, 260], [420, 270], [310, 240]], color: '#3b82f6' },
        { id: 'w-cust-3', code: 'Sec-03', name: `${baseName} - Sector C`, category: 'Target Area', status: 'Active', coverage: 0, voters: 0, volunteers: 0, centroid: [200, 400], bounds: [[100, 290], [290, 300], [300, 480], [190, 490], [90, 460]], color: '#3b82f6' },
        { id: 'w-cust-4', code: 'Sec-04', name: `${baseName} - Sector D`, category: 'Target Area', status: 'Active', coverage: 0, voters: 0, volunteers: 0, centroid: [440, 400], bounds: [[320, 290], [520, 300], [510, 480], [420, 490], [310, 460]], color: '#3b82f6' }
      ];
    }
  }, [isOkhla, isVaranasi, candidate?.wardName, candidate?.constituencyName, constituency?.name]);

  const constituencyBooths = useMemo(() => {
    return constituencyWards.flatMap((ward, wIdx) => {
      return [
        { id: `bth-${ward.id}-1`, boothNo: `${wIdx * 10 + 1}`, name: `Booth #${wIdx * 10 + 1} (${ward.name.split('&')[0].trim()} Primary School)`, wardId: ward.id, wardName: ward.name, x: ward.centroid[0] - 25, y: ward.centroid[1] - 20, status: 'Full Coverage', electors: 980, covered: true, leadAgent: 'On Duty' },
        { id: `bth-${ward.id}-2`, boothNo: `${wIdx * 10 + 2}`, name: `Booth #${wIdx * 10 + 2} (${ward.name.split('&')[0].trim()} Community Hall)`, wardId: ward.id, wardName: ward.name, x: ward.centroid[0] + 25, y: ward.centroid[1] + 15, status: ward.coverage < 70 ? 'Gap Alert' : 'Active Canvass', electors: 1040, covered: ward.coverage >= 70, leadAgent: ward.coverage < 70 ? 'Unassigned' : 'On Duty' }
      ];
    });
  }, [constituencyWards]);

  // Initial volunteer roster matching constituency
  const baseVolunteers = useMemo(() => {
    if (isOkhla) {
      return [
        { id: 'vol-okh-1', name: 'Mohd. Tariq', designation: 'Zonal Lead & Booth Captain', wardName: 'Jamia Nagar', wardCode: 'W-01', assignedBooth: 'Booth #1 (Jamia Senior Secondary)', status: 'Active Canvassing', actionType: 'Door-to-Door Canvassing', mapX: 160, mapY: 160, speedKmh: 4.5, batteryLevel: 92, doorsKnocked: 54, votersSurveyed: 46, lastPing: 'Just now', breadcrumbs: [{ x: 140, y: 140 }, { x: 150, y: 150 }, { x: 160, y: 160 }] },
        { id: 'vol-okh-2', name: 'Sameer Khan', designation: 'Ground Canvasser', wardName: 'Abul Fazal Enclave', wardCode: 'W-02', assignedBooth: 'Booth #11 (Thokar 4 Dispensary)', status: 'Voter Survey', actionType: 'Youth Survey Poll', mapX: 320, mapY: 150, speedKmh: 3.8, batteryLevel: 88, doorsKnocked: 48, votersSurveyed: 39, lastPing: '1m ago', breadcrumbs: [{ x: 300, y: 140 }, { x: 310, y: 145 }, { x: 320, y: 150 }] },
        { id: 'vol-okh-3', name: 'Zoya Fatima', designation: 'Women Outreach Lead', wardName: 'Shaheen Bagh', wardCode: 'W-03', assignedBooth: 'Booth #21 (Shaheen Bagh Library)', status: 'Active Canvassing', actionType: 'Family Canvass & Promises Card', mapX: 480, mapY: 160, speedKmh: 4.0, batteryLevel: 96, doorsKnocked: 62, votersSurveyed: 51, lastPing: 'Just now', breadcrumbs: [{ x: 460, y: 150 }, { x: 470, y: 155 }, { x: 480, y: 160 }] },
        { id: 'vol-okh-4', name: 'Imran Qureshi', designation: 'Artisan Wing Lead', wardName: 'Zakir Nagar', wardCode: 'W-04', assignedBooth: 'Booth #31 (Zakir Nagar Urdu Center)', status: 'Active Canvassing', actionType: 'Shopkeepers Outreach', mapX: 150, mapY: 310, speedKmh: 3.2, batteryLevel: 79, doorsKnocked: 38, votersSurveyed: 32, lastPing: '2m ago', breadcrumbs: [{ x: 135, y: 295 }, { x: 145, y: 305 }, { x: 150, y: 310 }] },
        { id: 'vol-okh-5', name: 'Rahul Sharma', designation: 'Youth Wing Captain', wardName: 'Okhla Industrial Area', wardCode: 'W-05', assignedBooth: 'Booth #41 (Okhla Skill Training Hall)', status: 'Voter Survey', actionType: 'Worker Welfare Survey', mapX: 310, mapY: 320, speedKmh: 4.8, batteryLevel: 85, doorsKnocked: 44, votersSurveyed: 38, lastPing: '3m ago', breadcrumbs: [{ x: 290, y: 310 }, { x: 300, y: 315 }, { x: 310, y: 320 }] },
        { id: 'vol-okh-6', name: 'Pooja Verma', designation: 'Colony Outreach Captain', wardName: 'Jasola Vihar', wardCode: 'W-06', assignedBooth: 'Booth #51 (Jasola DDA Clubhouse)', status: 'Active Canvassing', actionType: 'RWA & Citizen Stroll', mapX: 470, mapY: 310, speedKmh: 3.6, batteryLevel: 91, doorsKnocked: 50, votersSurveyed: 42, lastPing: 'Just now', breadcrumbs: [{ x: 450, y: 300 }, { x: 460, y: 305 }, { x: 470, y: 310 }] },
        { id: 'vol-okh-7', name: 'Amit Kumar', designation: 'Booth Volunteer', wardName: 'Sarita Vihar', wardCode: 'W-07', assignedBooth: 'Booth #61 (Sarita Vihar Sector A School)', status: 'Active Canvassing', actionType: 'Pamphlet Drop & Canvass', mapX: 230, mapY: 470, speedKmh: 3.5, batteryLevel: 84, doorsKnocked: 41, votersSurveyed: 35, lastPing: '4m ago', breadcrumbs: [{ x: 215, y: 460 }, { x: 225, y: 465 }, { x: 230, y: 470 }] },
        { id: 'vol-okh-8', name: 'Suresh Patel', designation: 'Ground Canvasser', wardName: 'Madanpur Khadar', wardCode: 'W-08', assignedBooth: 'Booth #71 (Madanpur Community Shed)', status: 'Active Canvassing', actionType: 'Critical Gap Canvassing', mapX: 430, mapY: 480, speedKmh: 4.2, batteryLevel: 72, doorsKnocked: 56, votersSurveyed: 47, lastPing: 'Just now', breadcrumbs: [{ x: 410, y: 470 }, { x: 420, y: 475 }, { x: 430, y: 480 }] }
      ];
    } else {
      return [
        { id: 'vol-vns-1', name: 'Aarav Kumar', designation: 'Booth Captain', wardName: 'Dashaswamedh Ghat', wardCode: 'W-14', assignedBooth: 'Booth #110 (Ghat Sanskrit School)', status: 'Active Canvassing', actionType: 'Door-to-Door Canvass', mapX: 160, mapY: 160, speedKmh: 4.2, batteryLevel: 88, doorsKnocked: 46, votersSurveyed: 38, lastPing: 'Just now', breadcrumbs: [{ x: 140, y: 140 }, { x: 150, y: 150 }, { x: 160, y: 160 }] },
        { id: 'vol-vns-2', name: 'Priya Sharma', designation: 'Ground Canvasser', wardName: 'Assi Ghat & BHU North', wardCode: 'W-05', assignedBooth: 'Booth #108 (Assi Inter College)', status: 'Voter Survey', actionType: 'Youth Survey Poll', mapX: 480, mapY: 160, speedKmh: 3.8, batteryLevel: 94, doorsKnocked: 52, votersSurveyed: 44, lastPing: '1m ago', breadcrumbs: [{ x: 460, y: 150 }, { x: 470, y: 155 }, { x: 480, y: 160 }] },
        { id: 'vol-vns-3', name: 'Mohd. Salim Ansari', designation: 'Community Lead', wardName: 'Madanpura Artisan Quarters', wardCode: 'W-21', assignedBooth: 'Booth #112 (Madanpura Primary Center)', status: 'Active Canvassing', actionType: 'Weavers Mohalla Outreach', mapX: 150, mapY: 310, speedKmh: 3.5, batteryLevel: 82, doorsKnocked: 40, votersSurveyed: 34, lastPing: '2m ago', breadcrumbs: [{ x: 135, y: 295 }, { x: 145, y: 305 }, { x: 150, y: 310 }] },
        { id: 'vol-vns-4', name: 'Neha Gupta', designation: 'Market Liaison Lead', wardName: 'Godowlia Market', wardCode: 'W-12', assignedBooth: 'Booth #105 (Godowlia Girls School)', status: 'Active Canvassing', actionType: 'Trader Association Canvass', mapX: 320, mapY: 150, speedKmh: 4.1, batteryLevel: 90, doorsKnocked: 48, votersSurveyed: 40, lastPing: 'Just now', breadcrumbs: [{ x: 300, y: 140 }, { x: 310, y: 145 }, { x: 320, y: 150 }] },
        { id: 'vol-vns-5', name: 'Rohan Pandey', designation: 'Youth Wing Captain', wardName: 'Sigra & Stadium Hub', wardCode: 'W-08', assignedBooth: 'Booth #115 (Sigra Sports Complex)', status: 'Voter Survey', actionType: 'Civic Facilities Survey', mapX: 310, mapY: 320, speedKmh: 4.6, batteryLevel: 86, doorsKnocked: 42, votersSurveyed: 36, lastPing: '3m ago', breadcrumbs: [{ x: 290, y: 310 }, { x: 300, y: 315 }, { x: 310, y: 320 }] },
        { id: 'vol-vns-6', name: 'Kavita Singh', designation: 'Women Volunteer Coordinator', wardName: 'Cantonment Civil Lines', wardCode: 'W-16', assignedBooth: 'Booth #120 (Cantt. Girls College)', status: 'Active Canvassing', actionType: 'Family Welfare Outreach', mapX: 470, mapY: 310, speedKmh: 3.4, batteryLevel: 92, doorsKnocked: 50, votersSurveyed: 43, lastPing: 'Just now', breadcrumbs: [{ x: 450, y: 300 }, { x: 460, y: 305 }, { x: 470, y: 310 }] },
        { id: 'vol-vns-7', name: 'Deepak Mishra', designation: 'Railway Colony Incharge', wardName: 'Nadesar', wardCode: 'W-03', assignedBooth: 'Booth #125 (Nadesar Railway School)', status: 'Active Canvassing', actionType: 'Door-to-Door Voter Slip', mapX: 230, mapY: 470, speedKmh: 3.7, batteryLevel: 81, doorsKnocked: 39, votersSurveyed: 33, lastPing: '4m ago', breadcrumbs: [{ x: 215, y: 460 }, { x: 225, y: 465 }, { x: 230, y: 470 }] },
        { id: 'vol-vns-8', name: 'Vikas Yadav', designation: 'Field Canvasser', wardName: 'Shivpur Outer', wardCode: 'W-09', assignedBooth: 'Booth #130 (Shivpur Gram Panchayat)', status: 'Active Canvassing', actionType: 'Coldspot Reinforcement', mapX: 430, mapY: 480, speedKmh: 4.3, batteryLevel: 75, doorsKnocked: 58, votersSurveyed: 49, lastPing: 'Just now', breadcrumbs: [{ x: 410, y: 470 }, { x: 420, y: 475 }, { x: 430, y: 480 }] }
      ];
    }
  }, [isOkhla]);

  // Sync state on candidate or volunteers switch
  useEffect(() => {
    if (volunteers && volunteers.length > 0) {
      setSimulatedVolunteers(volunteers);
    } else {
      setSimulatedVolunteers(baseVolunteers);
    }
  }, [volunteers, baseVolunteers]);

  // Real-time gentle simulation heartbeat
  useEffect(() => {
    if (!isLiveSimulating) return;

    const interval = setInterval(() => {
      setSimulatedVolunteers(prev =>
        prev.map(vol => {
          const dx = (Math.random() - 0.5) * 3;
          const dy = (Math.random() - 0.5) * 3;
          const newX = Math.max(80, Math.min(540, vol.mapX + dx));
          const newY = Math.max(80, Math.min(540, vol.mapY + dy));
          return {
            ...vol,
            mapX: newX,
            mapY: newY,
            speedKmh: +(Math.max(2.5, Math.min(5.5, vol.speedKmh + (Math.random() - 0.5) * 0.4))).toFixed(1),
            lastPing: 'Just now'
          };
        })
      );
    }, 3000);

    return () => clearInterval(interval);
  }, [isLiveSimulating]);

  // D3 Map Rendering
  const width = 620;
  const height = 580;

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

    // Zoom setup
    const zoomGroup = svg.append('g').attr('class', 'zoom-root-group');

    const zoom = d3.zoom()
      .scaleExtent([0.8, 4])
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
      .attr('width', width * 2)
      .attr('height', height * 2)
      .attr('x', -width / 2)
      .attr('y', -height / 2)
      .attr('fill', bgFill);

    zoomGroup.append('rect')
      .attr('width', width * 2)
      .attr('height', height * 2)
      .attr('x', -width / 2)
      .attr('y', -height / 2)
      .attr('fill', 'url(#command-grid-pattern)');

    // 1. Wards Layer
    const wardsGroup = zoomGroup.append('g').attr('class', 'wards-layer');

    const wardLineGenerator = d3.line()
      .x(d => d[0])
      .y(d => d[1])
      .curve(d3.curveCardinalClosed.tension(0.4));

    const wardShapes = wardsGroup.selectAll('path.ward-poly')
      .data(constituencyWards)
      .enter()
      .append('path')
      .attr('class', 'ward-poly')
      .attr('d', d => wardLineGenerator(d.bounds))
      .attr('fill', d => {
        if (activeLayer === 'heatmap') {
          return d.coverage > 90 ? 'rgba(16, 185, 129, 0.25)' : d.coverage > 75 ? 'rgba(245, 158, 11, 0.25)' : 'rgba(239, 68, 68, 0.28)';
        }
        return mapTheme === 'tactical' ? 'rgba(30, 41, 59, 0.55)' : 'rgba(241, 245, 249, 0.85)';
      })
      .attr('stroke', d => d.color || '#3b82f6')
      .attr('stroke-width', 1.6)
      .attr('stroke-dasharray', mapTheme === 'tactical' ? '4,3' : 'none')
      .style('cursor', 'pointer')
      .on('click', (event, d) => {
        event.stopPropagation();
        setSelectedEntity({ type: 'ward', data: d });
        if (onSelectWard) onSelectWard(d);
      });

    // Ward labels
    wardsGroup.selectAll('text.ward-label')
      .data(constituencyWards)
      .enter()
      .append('text')
      .attr('x', d => d.centroid[0])
      .attr('y', d => d.centroid[1] - 8)
      .attr('text-anchor', 'middle')
      .attr('fill', mapTheme === 'tactical' ? '#e2e8f0' : '#1e293b')
      .attr('font-size', '10px')
      .attr('font-weight', '800')
      .attr('letter-spacing', '0.5px')
      .text(d => `${d.code} • ${d.name.split('&')[0].trim()}`);

    wardsGroup.selectAll('text.ward-sub')
      .data(constituencyWards)
      .enter()
      .append('text')
      .attr('x', d => d.centroid[0])
      .attr('y', d => d.centroid[1] + 6)
      .attr('text-anchor', 'middle')
      .attr('fill', d => d.color)
      .attr('font-size', '9px')
      .attr('font-weight', '700')
      .text(d => `${d.coverage}% Coverage`);

    // 2. Polling Booths Layer
    if (activeLayer === 'all' || activeLayer === 'booths') {
      const boothsGroup = zoomGroup.append('g').attr('class', 'booths-layer');

      boothsGroup.selectAll('rect.booth-icon')
        .data(constituencyBooths)
        .enter()
        .append('rect')
        .attr('x', d => d.x - 5)
        .attr('y', d => d.y - 5)
        .attr('width', 10)
        .attr('height', 10)
        .attr('rx', 2)
        .attr('fill', d => d.covered ? '#10b981' : '#ef4444')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1)
        .style('cursor', 'pointer')
        .on('click', (event, d) => {
          event.stopPropagation();
          setSelectedEntity({ type: 'booth', data: d });
          if (onSelectBooth) onSelectBooth(d);
        });

      boothsGroup.selectAll('text.booth-text')
        .data(constituencyBooths)
        .enter()
        .append('text')
        .attr('x', d => d.x + 8)
        .attr('y', d => d.y + 3)
        .attr('fill', mapTheme === 'tactical' ? '#94a3b8' : '#475569')
        .attr('font-size', '8px')
        .attr('font-weight', '700')
        .text(d => `B#${d.boothNo}`);
    }

    // 3. Volunteer Movement & Coverage Layer
    if (activeLayer === 'all' || activeLayer === 'volunteers' || activeLayer === 'canvassing') {
      const volGroup = zoomGroup.append('g').attr('class', 'volunteers-layer');

      // Coverage aura
      volGroup.selectAll('circle.vol-aura')
        .data(simulatedVolunteers)
        .enter()
        .append('circle')
        .attr('class', 'vol-aura')
        .attr('cx', d => d.mapX)
        .attr('cy', d => d.mapY)
        .attr('r', 28)
        .attr('fill', 'url(#vol-coverage-glow)');

      // Breadcrumb trails
      simulatedVolunteers.forEach(vol => {
        if (vol.breadcrumbs && vol.breadcrumbs.length > 1) {
          const lineGen = d3.line().x(d => d.x).y(d => d.y);
          volGroup.append('path')
            .attr('d', lineGen(vol.breadcrumbs))
            .attr('fill', 'none')
            .attr('stroke', '#3b82f6')
            .attr('stroke-width', 1.4)
            .attr('stroke-dasharray', '3,3')
            .attr('opacity', 0.6);
        }
      });

      // Volunteer marker circles
      const markers = volGroup.selectAll('g.vol-marker')
        .data(simulatedVolunteers)
        .enter()
        .append('g')
        .attr('class', 'vol-marker')
        .attr('transform', d => `translate(${d.mapX}, ${d.mapY})`)
        .style('cursor', 'pointer')
        .on('click', (event, d) => {
          event.stopPropagation();
          setSelectedEntity({ type: 'volunteer', data: d });
          if (onSelectVolunteer) onSelectVolunteer(d);
        });

      // Outer animated ring
      markers.append('circle')
        .attr('r', 9)
        .attr('fill', '#3b82f6')
        .attr('fill-opacity', 0.25)
        .attr('stroke', '#60a5fa')
        .attr('stroke-width', 1.5);

      // Core center dot
      markers.append('circle')
        .attr('r', 5)
        .attr('fill', d => d.status === 'Voter Survey' ? '#8b5cf6' : '#10b981')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.5);

      // Name tag
      markers.append('text')
        .attr('x', 11)
        .attr('y', 4)
        .attr('fill', mapTheme === 'tactical' ? '#f8fafc' : '#0f172a')
        .attr('font-size', '9px')
        .attr('font-weight', '800')
        .attr('filter', mapTheme === 'tactical' ? 'drop-shadow(0 1px 2px rgba(0,0,0,0.8))' : 'none')
        .text(d => d.name);
    }
  }, [constituencyWards, constituencyBooths, simulatedVolunteers, mapTheme, activeLayer, geoLevel]);

  const handleZoomIn = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current).transition().duration(300).call(zoomBehaviorRef.current.scaleBy, 1.3);
  };

  const handleZoomOut = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current).transition().duration(300).call(zoomBehaviorRef.current.scaleBy, 0.75);
  };

  const handleReset = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current).transition().duration(500).call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
  };

  return (
    <div
      ref={containerRef}
      className={`relative bg-slate-950 rounded-2xl border border-slate-800 shadow-xl overflow-hidden flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'h-[540px]'
      }`}
    >
      {/* Top Tactical Command Bar */}
      <div className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 z-10">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-xs font-black text-white tracking-wider uppercase">
              Live Field Command Center
            </span>
          </div>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="text-xs font-bold text-blue-400">
            {candidate?.constituencyName || 'Authorized Constituency'}
          </span>
        </div>

        {/* Tactical Layer Filter Chips */}
        <div className="flex items-center space-x-1.5 overflow-x-auto">
          {[
            { id: 'all', label: 'All Layers' },
            { id: 'volunteers', label: 'Volunteers' },
            { id: 'canvassing', label: 'Canvassing' },
            { id: 'booths', label: 'Booths' },
            { id: 'heatmap', label: 'Heatmap Density' }
          ].map(layer => (
            <button
              key={layer.id}
              onClick={() => setActiveLayer(layer.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                activeLayer === layer.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              {layer.label}
            </button>
          ))}
        </div>

        {/* Map Styling & View Toggle */}
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setMapTheme(mapTheme === 'tactical' ? 'clean' : mapTheme === 'clean' ? 'satellite' : 'tactical')}
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-bold uppercase transition-colors cursor-pointer border border-slate-700"
            title="Toggle Map Style"
          >
            {mapTheme}
          </button>
          <button
            onClick={() => setIsLiveSimulating(!isLiveSimulating)}
            className={`p-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
              isLiveSimulating
                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-400'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
            title={isLiveSimulating ? 'Live Heartbeat Active' : 'Simulation Paused'}
          >
            {isLiveSimulating ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition-colors cursor-pointer"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Map SVG Viewport */}
      <div className="flex-1 relative overflow-hidden bg-slate-950 flex items-center justify-center">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />

        {/* Map Floating Zoom & Reset Tools */}
        <div className="absolute right-4 bottom-4 flex flex-col space-y-1.5 z-20">
          <button
            onClick={handleZoomIn}
            className="p-2 bg-slate-900/90 hover:bg-slate-800 text-white rounded-xl border border-slate-700 shadow-md transition-colors cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-2 bg-slate-900/90 hover:bg-slate-800 text-white rounded-xl border border-slate-700 shadow-md transition-colors cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleReset}
            className="p-2 bg-slate-900/90 hover:bg-slate-800 text-white rounded-xl border border-slate-700 shadow-md transition-colors cursor-pointer"
            title="Reset Pan & Zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Map Legend Overlay */}
        <div className="absolute left-4 bottom-4 bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-xl p-2.5 text-[10px] text-slate-300 space-y-1.5 shadow-lg hidden sm:block">
          <div className="font-black text-slate-100 uppercase tracking-wider text-[9px] pb-1 border-b border-slate-800">
            Geospatial Indicators
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>Optimal Canvass (85%+)</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span>Moderate Canvass (70-84%)</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span>Critical Gap Area (&lt;70%)</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
            <span>Active Volunteer Ping</span>
          </div>
        </div>

        {/* Selected Entity Inspector Modal / Popover */}
        {selectedEntity && (
          <div className="absolute top-4 left-4 max-w-xs bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl p-4 text-white shadow-2xl z-30 space-y-2.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-[10px] font-black uppercase text-blue-400 tracking-wider">
                {selectedEntity.type === 'volunteer' ? 'Field Agent Telemetry' : selectedEntity.type === 'ward' ? 'Ward Intelligence' : 'Polling Station'}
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
                    <span className="font-bold text-white">{selectedEntity.data.wardCode} - {selectedEntity.data.wardName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Assigned Booth:</span>
                    <span className="font-bold text-emerald-400">{selectedEntity.data.assignedBooth?.split('(')[0] || 'Assigned'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Knocked Today:</span>
                    <span className="font-bold text-blue-400">{selectedEntity.data.doorsKnocked} Households</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Battery / Signal:</span>
                    <span className="font-bold text-white">{selectedEntity.data.batteryLevel}% • Active</span>
                  </div>
                </div>
              </div>
            )}

            {selectedEntity.type === 'ward' && (
              <div className="space-y-2 text-xs">
                <div className="font-black text-slate-100 text-sm">{selectedEntity.data.code} - {selectedEntity.data.name}</div>
                <div className="text-[11px] text-emerald-400 font-bold">{selectedEntity.data.status} • {selectedEntity.data.coverage}% Coverage</div>
                <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-800/80 p-2 rounded-xl border border-slate-700">
                  <div>
                    <span className="text-slate-500 block">Total Voters:</span>
                    <span className="font-bold text-white">{selectedEntity.data.voters?.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Active Volunteers:</span>
                    <span className="font-bold text-blue-400">{selectedEntity.data.volunteers} Deployed</span>
                  </div>
                </div>
              </div>
            )}

            {selectedEntity.type === 'booth' && (
              <div className="space-y-2 text-xs">
                <div className="font-black text-slate-100 text-sm">{selectedEntity.data.name}</div>
                <div className="text-[11px] text-slate-400">Ward: {selectedEntity.data.wardName}</div>
                <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-800/80 p-2 rounded-xl border border-slate-700">
                  <div>
                    <span className="text-slate-500 block">Registered Electors:</span>
                    <span className="font-bold text-white">{selectedEntity.data.electors} Voters</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Coverage Status:</span>
                    <span className={`font-bold ${selectedEntity.data.covered ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {selectedEntity.data.status}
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
