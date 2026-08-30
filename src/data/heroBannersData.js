// Default Hero Section Banners Configuration for AI Election Campaign OS
export const DEFAULT_HERO_BANNERS = [
  {
    id: 'hero-1',
    name: 'Banner 1 (AI War Room)',
    badge: '⚡ NEXT-GEN AI ELECTION CAMPAIGN ENGINE 2026',
    title: 'Win Elections with Real-Time Data Intelligence & AI War Room',
    highlightWord: 'Real-Time Data Intelligence',
    subheadline: 'Empower your constituency campaign with booth-level AI analytics, automated voter sentiment tracking, localized rally speeches in 12 regional languages, and GPS volunteer coordination.',
    ctaText: 'Get Campaign Proposal',
    secondaryCtaText: 'Calculate Campaign Readiness',
    ctaTarget: 'onboarding_modal',
    bannerImage: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=2000&q=85',
    gradientTheme: 'saffron_blue',
    gradientFrom: 'from-blue-900',
    gradientVia: 'via-indigo-900',
    gradientTo: 'to-amber-600',
    accentColor: 'from-amber-500 to-orange-600',
    active: true,
    enabled: true,
    order: 1,
    updatedAt: new Date().toISOString()
  },
  {
    id: 'hero-2',
    name: 'Banner 2 (Micro-Booth Strategy)',
    badge: '🏛️ ASSEMBLY & PARLIAMENTARY WAR ROOM',
    title: 'Micro-Booth Strategy & GPS Ground Volunteer Deployment',
    highlightWord: 'Ground Volunteer Deployment',
    subheadline: 'Mobilize thousands of booth captains with live voter slip distribution, caste-cluster mapping, and real-time voter turnout prediction on polling day.',
    ctaText: 'Explore War Room',
    secondaryCtaText: 'Launch AI Planner',
    ctaTarget: 'onboarding_modal',
    bannerImage: 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=2000&q=85',
    gradientTheme: 'sunset_fire',
    gradientFrom: 'from-amber-700',
    gradientVia: 'via-orange-700',
    gradientTo: 'to-red-800',
    accentColor: 'from-blue-600 to-indigo-600',
    active: false,
    enabled: true,
    order: 2,
    updatedAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 'hero-3',
    name: 'Banner 3 (Multilingual AI Speech)',
    badge: '🎙️ MULTILINGUAL AI SPEECH & SOCIAL WAR ROOM',
    title: 'Generate Localized Rally Speeches in 12 Indian Dialects',
    highlightWord: '12 Indian Dialects',
    subheadline: 'AI generates high-voltage rally speeches, counter-narrative press releases, and hyper-local WhatsApp audio broadcasts tailored to constituency issues in seconds.',
    ctaText: 'Test Speech Generator',
    secondaryCtaText: 'View Case Studies',
    ctaTarget: 'onboarding_modal',
    bannerImage: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=2000&q=85',
    gradientTheme: 'emerald_navy',
    gradientFrom: 'from-emerald-800',
    gradientVia: 'via-teal-900',
    gradientTo: 'to-blue-950',
    accentColor: 'from-emerald-500 to-teal-600',
    active: false,
    enabled: true,
    order: 3,
    updatedAt: new Date(Date.now() - 172800000).toISOString()
  }
];

export const CAMPAIGN_BANNER_PRESETS = [
  {
    id: 'rally_crowd',
    name: 'Public Rally & Crowd',
    url: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=2000&q=85',
    tag: 'Rally & Stage'
  },
  {
    id: 'parliament_stage',
    name: 'Assembly & Democratic Hall',
    url: 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=2000&q=85',
    tag: 'Legislative'
  },
  {
    id: 'speech_microphone',
    name: 'Candidate Speech & Podium',
    url: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=2000&q=85',
    tag: 'Speech & Media'
  },
  {
    id: 'war_room_tech',
    name: 'AI War Room & Command Center',
    url: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=2000&q=85',
    tag: 'Data Analytics'
  },
  {
    id: 'voter_outreach',
    name: 'Door-to-Door Voter Outreach',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=2000&q=85',
    tag: 'Ground Cadre'
  },
  {
    id: 'tricolor_flag',
    name: 'Indian Democratic Flags & Festive',
    url: 'https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=2000&q=85',
    tag: 'Patriotic'
  }
];

export const GRADIENT_THEMES = [
  {
    id: 'saffron_blue',
    name: 'Saffron & Deep Blue (Flag Theme)',
    from: 'from-blue-900',
    via: 'via-indigo-900',
    to: 'to-amber-600',
    accent: 'from-amber-500 to-orange-600'
  },
  {
    id: 'sunset_fire',
    name: 'Sunset Fire (Amber, Orange & Red)',
    from: 'from-amber-700',
    via: 'via-orange-700',
    to: 'to-red-800',
    accent: 'from-orange-500 to-red-600'
  },
  {
    id: 'emerald_navy',
    name: 'Emerald Teal & Midnight Navy',
    from: 'from-emerald-800',
    via: 'via-teal-900',
    to: 'to-blue-950',
    accent: 'from-emerald-500 to-teal-600'
  },
  {
    id: 'royal_purple',
    name: 'Royal Purple & Deep Indigo',
    from: 'from-purple-900',
    via: 'via-indigo-900',
    to: 'to-blue-700',
    accent: 'from-purple-500 to-indigo-600'
  },
  {
    id: 'cyber_crimson',
    name: 'Cyber Crimson & Slate Dark',
    from: 'from-rose-900',
    via: 'via-slate-900',
    to: 'to-amber-700',
    accent: 'from-rose-500 to-amber-500'
  }
];
