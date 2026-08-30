/**
 * Real-Time Volunteer GPS Tracking & Field Coverage Service
 * Provides live telemetry, geospatial calculations, breadcrumbs, and coverage analytics.
 */

// Master Field Volunteer GPS Roster across Varanasi Constituency
export const INITIAL_GPS_VOLUNTEERS = [
  {
    id: 'vol-gps-1',
    volunteerId: 'vol-101',
    name: 'Aarav Kumar',
    phone: '+91 99887 76655',
    email: 'aarav.vns@volunteers.in',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    designation: 'Booth Captain',
    wardId: 'ward-14',
    wardName: 'Dashaswamedh Ghat',
    wardCode: 'W-14',
    assignedBoothId: 'BTH-110',
    assignedBooth: 'Booth #110 (Ghat Sanskrit School)',
    status: 'Active Canvassing', // 'Active Canvassing' | 'Voter Survey' | 'Pamphlet Drop' | 'On Break' | 'Offline'
    actionType: 'Door-to-Door Canvass',
    lat: 25.3076,
    lng: 83.0107,
    mapX: 355,
    mapY: 280,
    speedKmh: 4.2,
    batteryLevel: 88,
    signalStrength: 96,
    lastPing: 'Just now',
    lastPingTimestamp: Date.now(),
    todayDistanceKm: 5.8,
    doorsKnocked: 46,
    votersSurveyed: 38,
    pamphletsDistributed: 120,
    sentimentBreakdown: { supporter: 26, undecided: 9, opposition: 3 },
    currentTask: 'Door-to-door Voter Canvassing in Ghat Lanes',
    coverageRadiusMeters: 450,
    breadcrumbs: [
      { x: 330, y: 250, lat: 25.3090, lng: 83.0080, time: '09:15 AM', label: 'Shift Start' },
      { x: 340, y: 265, lat: 25.3082, lng: 83.0095, time: '10:30 AM', label: 'Tea Stall Canvass' },
      { x: 350, y: 275, lat: 25.3078, lng: 83.0102, time: '11:45 AM', label: '15 Voters Logged' },
      { x: 355, y: 280, lat: 25.3076, lng: 83.0107, time: 'Just now', label: 'Current Position' }
    ]
  },
  {
    id: 'vol-gps-2',
    volunteerId: 'vol-102',
    name: 'Priya Sharma',
    phone: '+91 98765 12345',
    email: 'priya.s@volunteers.in',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    designation: 'Ground Canvasser',
    wardId: 'ward-5',
    wardName: 'Assi Ghat & BHU North',
    wardCode: 'W-05',
    assignedBoothId: 'BTH-108',
    assignedBooth: 'Booth #108 (Assi Inter College)',
    status: 'Voter Survey',
    actionType: 'Youth & Student Survey',
    lat: 25.2917,
    lng: 82.9995,
    mapX: 395,
    mapY: 410,
    speedKmh: 3.8,
    batteryLevel: 94,
    signalStrength: 98,
    lastPing: '1 min ago',
    lastPingTimestamp: Date.now() - 60000,
    todayDistanceKm: 6.4,
    doorsKnocked: 52,
    votersSurveyed: 44,
    pamphletsDistributed: 150,
    sentimentBreakdown: { supporter: 32, undecided: 10, opposition: 2 },
    currentTask: 'Youth Employment Sentiment Poll',
    coverageRadiusMeters: 500,
    breadcrumbs: [
      { x: 370, y: 360, lat: 25.2940, lng: 82.9970, time: '09:00 AM', label: 'Assi Crossing' },
      { x: 385, y: 380, lat: 25.2930, lng: 82.9985, time: '10:15 AM', label: 'Hostel Gate 2' },
      { x: 395, y: 410, lat: 25.2917, lng: 82.9995, time: 'Just now', label: 'Current Position' }
    ]
  },
  {
    id: 'vol-gps-3',
    volunteerId: 'vol-103',
    name: 'Mohd. Salim Ansari',
    phone: '+91 91234 56789',
    email: 'salim.weaver@volunteers.in',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    designation: 'Community Outreach Lead',
    wardId: 'ward-21',
    wardName: 'Madanpura Artisan Quarters',
    wardCode: 'W-21',
    assignedBoothId: 'BTH-112',
    assignedBooth: 'Booth #112 (Madanpura Primary Center)',
    status: 'Active Canvassing',
    actionType: 'Weavers Mohalla Outreach',
    lat: 25.3050,
    lng: 83.0010,
    mapX: 255,
    mapY: 305,
    speedKmh: 4.0,
    batteryLevel: 91,
    signalStrength: 92,
    lastPing: '2 mins ago',
    lastPingTimestamp: Date.now() - 120000,
    todayDistanceKm: 4.9,
    doorsKnocked: 39,
    votersSurveyed: 35,
    pamphletsDistributed: 95,
    sentimentBreakdown: { supporter: 28, undecided: 5, opposition: 2 },
    currentTask: 'Handloom Power Subsidy Awareness Campaign',
    coverageRadiusMeters: 450,
    breadcrumbs: [
      { x: 235, y: 280, lat: 25.3065, lng: 82.9990, time: '09:30 AM', label: 'Weaver Society' },
      { x: 245, y: 295, lat: 25.3055, lng: 83.0000, time: '11:00 AM', label: 'Loom Cluster 3' },
      { x: 255, y: 305, lat: 25.3050, lng: 83.0010, time: 'Just now', label: 'Current Position' }
    ]
  },
  {
    id: 'vol-gps-4',
    volunteerId: 'vol-104',
    name: 'Vikram Singh',
    phone: '+91 94150 99887',
    email: 'vikram.singh@volunteers.in',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    designation: 'Event Logistics',
    wardId: 'ward-8',
    wardName: 'Lanka Chowk & BHU Gate',
    wardCode: 'W-08',
    assignedBoothId: 'BTH-102',
    assignedBooth: 'Booth #102 (BHU Gate South)',
    status: 'Active Canvassing',
    actionType: 'Banner & Poster Placement',
    lat: 25.2815,
    lng: 82.9964,
    mapX: 305,
    mapY: 415,
    speedKmh: 5.5,
    batteryLevel: 69,
    signalStrength: 85,
    lastPing: '4 mins ago',
    lastPingTimestamp: Date.now() - 240000,
    todayDistanceKm: 7.2,
    doorsKnocked: 28,
    votersSurveyed: 22,
    pamphletsDistributed: 180,
    sentimentBreakdown: { supporter: 14, undecided: 6, opposition: 2 },
    currentTask: 'Townhall Flyer Distribution & Corner Flags',
    coverageRadiusMeters: 400,
    breadcrumbs: [
      { x: 280, y: 380, lat: 25.2840, lng: 82.9940, time: '08:45 AM', label: 'Lanka Petrol Pump' },
      { x: 295, y: 400, lat: 25.2825, lng: 82.9955, time: '10:20 AM', label: 'University Circle' },
      { x: 305, y: 415, lat: 25.2815, lng: 82.9964, time: 'Just now', label: 'Current Position' }
    ]
  },
  {
    id: 'vol-gps-5',
    volunteerId: 'vol-105',
    name: 'Sunita Devi',
    phone: '+91 97920 44332',
    email: 'sunita.d@volunteers.in',
    avatar: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=150&auto=format&fit=crop&q=80',
    designation: 'Women Wing Coordinator',
    wardId: 'ward-12',
    wardName: 'Godowlia Market',
    wardCode: 'W-12',
    assignedBoothId: 'BTH-104',
    assignedBooth: 'Booth #104 (Godowlia Girls School)',
    status: 'Active Canvassing',
    actionType: 'Women SHG Canvassing',
    lat: 25.3121,
    lng: 83.0044,
    mapX: 300,
    mapY: 240,
    speedKmh: 3.2,
    batteryLevel: 76,
    signalStrength: 90,
    lastPing: '3 mins ago',
    lastPingTimestamp: Date.now() - 180000,
    todayDistanceKm: 3.9,
    doorsKnocked: 42,
    votersSurveyed: 39,
    pamphletsDistributed: 110,
    sentimentBreakdown: { supporter: 29, undecided: 8, opposition: 2 },
    currentTask: 'Self-Help Group Doorstep Micro-Meetings',
    coverageRadiusMeters: 450,
    breadcrumbs: [
      { x: 275, y: 220, lat: 25.3140, lng: 83.0020, time: '09:10 AM', label: 'Bazaar Entry' },
      { x: 290, y: 230, lat: 25.3130, lng: 83.0035, time: '10:45 AM', label: 'Women Kendra' },
      { x: 300, y: 240, lat: 25.3121, lng: 83.0044, time: 'Just now', label: 'Current Position' }
    ]
  },
  {
    id: 'vol-gps-6',
    volunteerId: 'vol-106',
    name: 'Ramesh Chandra',
    phone: '+91 98765 43212',
    email: 'ramesh.c@volunteers.in',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    designation: 'Senior Canvasser',
    wardId: 'ward-12',
    wardName: 'Godowlia Market',
    wardCode: 'W-12',
    assignedBoothId: 'BTH-101',
    assignedBooth: 'Booth #101 (Godowlia Primary School)',
    status: 'Pamphlet Drop',
    actionType: 'Trader & Merchant Outreach',
    lat: 25.3115,
    lng: 83.0055,
    mapX: 310,
    mapY: 245,
    speedKmh: 4.8,
    batteryLevel: 82,
    signalStrength: 94,
    lastPing: '2 mins ago',
    lastPingTimestamp: Date.now() - 120000,
    todayDistanceKm: 5.1,
    doorsKnocked: 34,
    votersSurveyed: 29,
    pamphletsDistributed: 160,
    sentimentBreakdown: { supporter: 21, undecided: 6, opposition: 2 },
    currentTask: 'Commercial Zone Pamphlet Drive',
    coverageRadiusMeters: 400,
    breadcrumbs: [
      { x: 285, y: 230, lat: 25.3135, lng: 83.0030, time: '09:00 AM', label: 'Chowk Crossing' },
      { x: 300, y: 238, lat: 25.3125, lng: 83.0045, time: '10:30 AM', label: 'Cloth Market' },
      { x: 310, y: 245, lat: 25.3115, lng: 83.0055, time: 'Just now', label: 'Current Position' }
    ]
  },
  {
    id: 'vol-gps-7',
    volunteerId: 'vol-107',
    name: 'Pooja Tiwari',
    phone: '+91 98765 43216',
    email: 'pooja.tiwari@volunteers.in',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    designation: 'Youth Mobilizer',
    wardId: 'ward-9',
    wardName: 'Sigra Sports & Vidyapeeth',
    wardCode: 'W-09',
    assignedBoothId: 'BTH-130',
    assignedBooth: 'Booth #130 (Sigra Sports Complex)',
    status: 'Active Canvassing',
    actionType: 'Athlete & Student Dialogue',
    lat: 25.3195,
    lng: 82.9868,
    mapX: 220,
    mapY: 215,
    speedKmh: 4.5,
    batteryLevel: 95,
    signalStrength: 95,
    lastPing: 'Just now',
    lastPingTimestamp: Date.now() - 15000,
    todayDistanceKm: 6.0,
    doorsKnocked: 45,
    votersSurveyed: 40,
    pamphletsDistributed: 130,
    sentimentBreakdown: { supporter: 25, undecided: 11, opposition: 4 },
    currentTask: 'Sports Infrastructure Petition Drive',
    coverageRadiusMeters: 450,
    breadcrumbs: [
      { x: 195, y: 195, lat: 25.3210, lng: 82.9845, time: '09:20 AM', label: 'Sigra Stadium' },
      { x: 210, y: 205, lat: 25.3200, lng: 82.9858, time: '11:15 AM', label: 'Youth Club' },
      { x: 220, y: 215, lat: 25.3195, lng: 82.9868, time: 'Just now', label: 'Current Position' }
    ]
  },
  {
    id: 'vol-gps-8',
    volunteerId: 'vol-108',
    name: 'Amit Mishra',
    phone: '+91 98765 43217',
    email: 'amit.m@volunteers.in',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
    designation: 'Ground Canvasser',
    wardId: 'ward-10',
    wardName: 'Cantt Station & Nadesar',
    wardCode: 'W-10',
    assignedBoothId: 'BTH-115',
    assignedBooth: 'Booth #115 (Cantt Station Ground)',
    status: 'Solo Field Duty',
    actionType: 'Coldspot Outreach',
    lat: 25.3282,
    lng: 82.9862,
    mapX: 180,
    mapY: 130,
    speedKmh: 3.1,
    batteryLevel: 58,
    signalStrength: 78,
    lastPing: '5 mins ago',
    lastPingTimestamp: Date.now() - 300000,
    todayDistanceKm: 3.2,
    doorsKnocked: 18,
    votersSurveyed: 14,
    pamphletsDistributed: 60,
    sentimentBreakdown: { supporter: 7, undecided: 5, opposition: 2 },
    currentTask: 'Urgent Transit Worker Door-to-Door Outreach',
    coverageRadiusMeters: 350,
    breadcrumbs: [
      { x: 160, y: 110, lat: 25.3300, lng: 82.9840, time: '10:00 AM', label: 'Station North' },
      { x: 170, y: 120, lat: 25.3290, lng: 82.9850, time: '11:20 AM', label: 'Railway Colony' },
      { x: 180, y: 130, lat: 25.3282, lng: 82.9862, time: 'Just now', label: 'Current Position' }
    ]
  },
  {
    id: 'vol-gps-9',
    volunteerId: 'vol-109',
    name: 'Kishore Pandey',
    phone: '+91 98765 43218',
    email: 'kishore.p@volunteers.in',
    avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
    designation: 'Ground Canvasser',
    wardId: 'ward-15',
    wardName: 'Shivpur Industrial Perimeter',
    wardCode: 'W-15',
    assignedBoothId: 'BTH-119',
    assignedBooth: 'Booth #119 (Shivpur Mill Compound)',
    status: 'Solo Field Duty',
    actionType: 'Factory Shift Gate Canvass',
    lat: 25.3620,
    lng: 82.9650,
    mapX: 130,
    mapY: 60,
    speedKmh: 2.9,
    batteryLevel: 62,
    signalStrength: 72,
    lastPing: '8 mins ago',
    lastPingTimestamp: Date.now() - 480000,
    todayDistanceKm: 2.8,
    doorsKnocked: 15,
    votersSurveyed: 11,
    pamphletsDistributed: 50,
    sentimentBreakdown: { supporter: 5, undecided: 4, opposition: 2 },
    currentTask: 'Industrial Mill Worker Afternoon Shift Canvass',
    coverageRadiusMeters: 350,
    breadcrumbs: [
      { x: 110, y: 40, lat: 25.3640, lng: 82.9630, time: '10:30 AM', label: 'Industrial Gate A' },
      { x: 120, y: 50, lat: 25.3630, lng: 82.9640, time: '11:45 AM', label: 'Labour Canteen' },
      { x: 130, y: 60, lat: 25.3620, lng: 82.9650, time: 'Just now', label: 'Current Position' }
    ]
  },
  {
    id: 'vol-gps-10',
    volunteerId: 'vol-110',
    name: 'Rahul Dubey',
    phone: '+91 98765 43219',
    email: 'rahul.dubey@volunteers.in',
    avatar: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=150&auto=format&fit=crop&q=80',
    designation: 'Booth Captain',
    wardId: 'ward-22',
    wardName: 'Bhelupur Residential Colony',
    wardCode: 'W-22',
    assignedBoothId: 'BTH-135',
    assignedBooth: 'Booth #135 (Bhelupur Water Works)',
    status: 'Active Canvassing',
    actionType: 'RWA Resident Meet',
    lat: 25.2980,
    lng: 82.9920,
    mapX: 240,
    mapY: 365,
    speedKmh: 4.1,
    batteryLevel: 80,
    signalStrength: 91,
    lastPing: '6 mins ago',
    lastPingTimestamp: Date.now() - 360000,
    todayDistanceKm: 4.5,
    doorsKnocked: 31,
    votersSurveyed: 26,
    pamphletsDistributed: 90,
    sentimentBreakdown: { supporter: 18, undecided: 6, opposition: 2 },
    currentTask: 'Apartment RWA Water Supply & Civic Dialogue',
    coverageRadiusMeters: 400,
    breadcrumbs: [
      { x: 220, y: 345, lat: 25.3000, lng: 82.9900, time: '09:45 AM', label: 'Water Tank Park' },
      { x: 230, y: 355, lat: 25.2990, lng: 82.9910, time: '11:00 AM', label: 'RWA Building' },
      { x: 240, y: 365, lat: 25.2980, lng: 82.9920, time: 'Just now', label: 'Current Position' }
    ]
  },
  {
    id: 'vol-gps-11',
    volunteerId: 'vol-111',
    name: 'Neha Srivastava',
    phone: '+91 98765 43220',
    email: 'neha.s@volunteers.in',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    designation: 'Ground Canvasser',
    wardId: 'ward-5',
    wardName: 'Assi Ghat & BHU North',
    wardCode: 'W-05',
    assignedBoothId: 'BTH-108',
    assignedBooth: 'Booth #108 (Assi Inter College)',
    status: 'Active Canvassing',
    actionType: 'Voter Sentiment Poll',
    lat: 25.2935,
    lng: 83.0010,
    mapX: 410,
    mapY: 425,
    speedKmh: 4.4,
    batteryLevel: 89,
    signalStrength: 97,
    lastPing: 'Just now',
    lastPingTimestamp: Date.now() - 25000,
    todayDistanceKm: 5.6,
    doorsKnocked: 40,
    votersSurveyed: 33,
    pamphletsDistributed: 100,
    sentimentBreakdown: { supporter: 24, undecided: 7, opposition: 2 },
    currentTask: 'Doorstep Voter Canvassing in Assi Riverside',
    coverageRadiusMeters: 450,
    breadcrumbs: [
      { x: 385, y: 400, lat: 25.2950, lng: 82.9990, time: '09:15 AM', label: 'Assi Ghat' },
      { x: 400, y: 415, lat: 25.2940, lng: 83.0000, time: '10:45 AM', label: 'Ghat Sanskrit Marg' },
      { x: 410, y: 425, lat: 25.2935, lng: 83.0010, time: 'Just now', label: 'Current Position' }
    ]
  },
  {
    id: 'vol-gps-12',
    volunteerId: 'vol-112',
    name: 'Farhan Ali',
    phone: '+91 98765 43221',
    email: 'farhan.ali@volunteers.in',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    designation: 'Ground Canvasser',
    wardId: 'ward-21',
    wardName: 'Madanpura Artisan Quarters',
    wardCode: 'W-21',
    assignedBoothId: 'BTH-112',
    assignedBooth: 'Booth #112 (Madanpura Primary Center)',
    status: 'On Break',
    actionType: 'Midday Rest',
    lat: 25.3040,
    lng: 83.0025,
    mapX: 265,
    mapY: 315,
    speedKmh: 0.0,
    batteryLevel: 71,
    signalStrength: 88,
    lastPing: '12 mins ago',
    lastPingTimestamp: Date.now() - 720000,
    todayDistanceKm: 4.1,
    doorsKnocked: 32,
    votersSurveyed: 27,
    pamphletsDistributed: 85,
    sentimentBreakdown: { supporter: 20, undecided: 5, opposition: 2 },
    currentTask: 'On Rest Break (Resuming 15 mins)',
    coverageRadiusMeters: 200,
    breadcrumbs: [
      { x: 245, y: 295, lat: 25.3055, lng: 83.0000, time: '09:00 AM', label: 'Shuruat' },
      { x: 255, y: 305, lat: 25.3050, lng: 83.0010, time: '10:30 AM', label: 'Artisan Gali' },
      { x: 265, y: 315, lat: 25.3040, lng: 83.0025, time: 'Just now', label: 'Tea Stall Break' }
    ]
  }
];

// Calculate Distance in Kilometers between two lat/lng pairs using Haversine formula
export const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Calculate Field Coverage Statistics across all active field volunteers and wards
export const getFieldCoverageStats = (volunteers = INITIAL_GPS_VOLUNTEERS, wards = []) => {
  const totalVolunteers = volunteers.length;
  const activeCanvassing = volunteers.filter(v => v.status === 'Active Canvassing' || v.status === 'Voter Survey' || v.status === 'Pamphlet Drop').length;
  const onBreak = volunteers.filter(v => v.status === 'On Break').length;
  const soloDuty = volunteers.filter(v => v.status === 'Solo Field Duty').length;
  const lowBatteryCount = volunteers.filter(v => v.batteryLevel < 25).length;

  const totalDoorsKnocked = volunteers.reduce((acc, v) => acc + (v.doorsKnocked || 0), 0);
  const totalVotersSurveyed = volunteers.reduce((acc, v) => acc + (v.votersSurveyed || 0), 0);
  const totalPamphlets = volunteers.reduce((acc, v) => acc + (v.pamphletsDistributed || 0), 0);
  const totalDistanceKm = volunteers.reduce((acc, v) => acc + (v.todayDistanceKm || 0), 0);

  // Group by Ward
  const wardCoverageMap = {};
  volunteers.forEach(v => {
    if (!wardCoverageMap[v.wardId]) {
      wardCoverageMap[v.wardId] = {
        wardId: v.wardId,
        wardName: v.wardName,
        wardCode: v.wardCode,
        volunteerCount: 0,
        volunteers: []
      };
    }
    wardCoverageMap[v.wardId].volunteerCount += 1;
    wardCoverageMap[v.wardId].volunteers.push(v);
  });

  return {
    totalVolunteers,
    activeCanvassing,
    onBreak,
    soloDuty,
    lowBatteryCount,
    totalDoorsKnocked,
    totalVotersSurveyed,
    totalPamphlets,
    totalDistanceKm: totalDistanceKm.toFixed(1),
    wardCoverageMap,
    overallCoveragePct: Math.min(100, Math.round((activeCanvassing / Math.max(1, totalVolunteers)) * 88 + 8))
  };
};

/**
 * Fetch live volunteer GPS telemetries from Neon PostgreSQL Backend
 */
export const fetchLiveGpsVolunteers = async () => {
  try {
    const res = await fetch('/api/gps/volunteers');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.success && Array.isArray(data.data) && data.data.length > 0) {
      return data.data;
    }
  } catch (err) {
    console.warn('Could not load /api/gps/volunteers, using fallback roster:', err.message);
  }
  return INITIAL_GPS_VOLUNTEERS;
};

/**
 * Send live volunteer device telemetry (lat, lng, battery %, timestamp, metrics)
 * to POST /api/telemetry/update (upserts directly to Neon PostgreSQL 'gps_tracking' table)
 */
export const updateVolunteerGpsTracking = async (payload) => {
  try {
    const res = await fetch('/api/telemetry/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('Error updating /api/telemetry/update:', err);
    return { success: false, error: err.message };
  }
};

/**
 * Fetch all records from 'gps_tracking' table via GET /api/telemetry/update
 */
export const fetchGpsTrackingTableData = async () => {
  try {
    const res = await fetch('/api/telemetry/update');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.warn('Error fetching gps_tracking table data:', err);
    return [];
  }
};

/**
 * Send live volunteer phone GPS and battery telemetry to Neon PostgreSQL
 */
export const sendGpsTelemetryPing = async (payload) => {
  try {
    const res = await fetch('/api/gps/telemetry/ping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('Error sending GPS ping:', err);
    return { success: false, error: err.message };
  }
};

/**
 * Log a real door-to-door canvassing entry with voter sentiment to Neon PostgreSQL
 */
export const logCanvassInteraction = async (payload) => {
  try {
    const res = await fetch('/api/gps/canvass/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('Error logging canvass:', err);
    return { success: false, error: err.message };
  }
};

/**
 * Fetch live door-knock canvassing logs from Neon PostgreSQL
 */
export const fetchCanvassLogs = async () => {
  try {
    const res = await fetch('/api/gps/canvass/logs');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.warn('Error fetching canvass logs:', err);
    return [];
  }
};

/**
 * Dispatch volunteer to a coldspot booth
 */
export const dispatchVolunteerToBooth = async (payload) => {
  try {
    const res = await fetch('/api/gps/dispatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('Error dispatching volunteer:', err);
    return { success: false, error: err.message };
  }
};

/**
 * Read battery percentage and charging status from client phone via Battery Status API
 */
export const getDeviceBatteryStatus = async () => {
  if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
    try {
      const battery = await navigator.getBattery();
      return {
        supported: true,
        level: Math.round(battery.level * 100),
        charging: battery.charging,
        chargingTime: battery.chargingTime,
        dischargingTime: battery.dischargingTime
      };
    } catch (e) {
      // ignore
    }
  }
  return { supported: false, level: 85, charging: false };
};

