import React, { useState, useMemo } from 'react';
import {
  Gauge,
  Sparkles,
  TrendingUp,
  Award,
  DollarSign,
  Users,
  Share2,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Calculator,
  ShieldCheck,
  Building2,
  MapPin,
  MessageSquare,
  Globe,
  Instagram,
  Twitter,
  Facebook,
  Youtube,
  BarChart3,
  Target,
  FileText,
  Zap
} from 'lucide-react';
import { CandidateOnboardingForm } from './CandidateOnboardingForm.jsx';

export function ElectionReadinessCalculator({ onOpenOnboarding }) {
  // Input State
  const [constituencyName, setConstituencyName] = useState('Varanasi South');
  const [stateName, setStateName] = useState('Uttar Pradesh');
  const [electionType, setElectionType] = useState('Assembly'); // Assembly, Lok Sabha, Municipal, Panchayat, MLC
  const [totalVoters, setTotalVoters] = useState(280000); // number of voters
  
  // Budget State (in INR Lakhs: 1 Lakh = 100,000 INR)
  const [budgetLakhs, setBudgetLakhs] = useState(45); // e.g. 45 Lakhs = 4.5 Million INR

  // Social Media Followers
  const [socialFollowers, setSocialFollowers] = useState({
    twitter: 12500,
    instagram: 28000,
    facebook: 35000,
    whatsapp: 8500,
    youtube: 6200
  });

  // Ground & Operations
  const [volunteers, setVolunteers] = useState(240);
  const [hasPastVictory, setHasPastVictory] = useState(true);

  // Modal State for CTA "Get Full Plan"
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);

  // Quick follower helper updater
  const handleFollowerChange = (key, val) => {
    const num = Math.max(0, parseInt(val) || 0);
    setSocialFollowers(prev => ({ ...prev, [key]: num }));
  };

  // CALCULATE TOTAL SOCIAL REACH
  const totalSocialReach = useMemo(() => {
    return (
      (socialFollowers.twitter || 0) +
      (socialFollowers.instagram || 0) +
      (socialFollowers.facebook || 0) +
      (socialFollowers.whatsapp || 0) +
      (socialFollowers.youtube || 0)
    );
  }, [socialFollowers]);

  // SCORING ENGINE LOGIC
  const scoring = useMemo(() => {
    // 1. Digital & Social Footprint Score (max 25 pts)
    // Benchmark: 15% of constituency voters on digital = max score
    const targetDigitalReach = Math.max(10000, totalVoters * 0.15);
    const digitalRatio = Math.min(1, totalSocialReach / targetDigitalReach);
    const digitalScore = Math.round(digitalRatio * 25);

    // 2. Financial & War Room Power (max 25 pts)
    // Benchmark: Assembly ~50-80L, Lok Sabha ~250-500L, Municipal ~15-25L, Panchayat ~5-15L
    let benchmarkBudget = 50; // default 50 Lakhs for Assembly
    if (electionType === 'Lok Sabha') benchmarkBudget = 250;
    else if (electionType === 'Municipal') benchmarkBudget = 20;
    else if (electionType === 'Panchayat') benchmarkBudget = 10;
    else if (electionType === 'MLC') benchmarkBudget = 30;

    const financialRatio = Math.min(1, budgetLakhs / benchmarkBudget);
    const financialScore = Math.round(financialRatio * 25);

    // 3. Ground Volunteer & Booth Coverage Score (max 25 pts)
    // Benchmark: Approx 1 volunteer per 500 voters
    const requiredVolunteers = Math.max(50, Math.round(totalVoters / 500));
    const groundRatio = Math.min(1, volunteers / requiredVolunteers);
    const groundScore = Math.round(groundRatio * 25);

    // 4. Strategic & Electoral Viability Score (max 25 pts)
    let strategicScore = 15; // base rating
    if (hasPastVictory) strategicScore += 7;
    if (constituencyName && constituencyName.length > 2) strategicScore += 3;
    strategicScore = Math.min(25, strategicScore);

    // Total Overall Score (0-100)
    const overallScore = digitalScore + financialScore + groundScore + strategicScore;

    // Status Verdict
    let verdict = {
      label: 'HIGH VICTORY POTENTIAL',
      color: 'text-emerald-700 bg-emerald-100 border-emerald-300',
      badgeBg: 'bg-emerald-600 text-white',
      ringColor: '#10b981',
      desc: 'Your campaign parameters exhibit robust war room capacity, strong digital density, and competitive ground presence.'
    };

    if (overallScore < 50) {
      verdict = {
        label: 'CRITICAL RESOURCE GAP',
        color: 'text-rose-700 bg-rose-100 border-rose-300',
        badgeBg: 'bg-rose-600 text-white',
        ringColor: '#f43f5e',
        desc: 'Immediate boost required in digital footprint and booth volunteer deployment to achieve competitive election viability.'
      };
    } else if (overallScore < 75) {
      verdict = {
        label: 'NEEDS WAR ROOM ACCELERATION',
        color: 'text-amber-800 bg-amber-100 border-amber-300',
        badgeBg: 'bg-amber-600 text-white',
        ringColor: '#f59e0b',
        desc: 'Good foundational base. Scaling WhatsApp voter groups and micro-booth targeting will push campaign into victory zone.'
      };
    }

    // Projections
    const estimatedVoterReach = Math.min(
      totalVoters || 280000,
      Math.round((totalSocialReach || 0) * 1.8 + (volunteers || 0) * 250 + ((budgetLakhs || 0) * 1500))
    );
    const reachPercentage = (totalVoters || 0) > 0 ? Math.min(100, Math.round((estimatedVoterReach / totalVoters) * 100)) : 0;

    // Recommendations
    const recommendations = [];
    if (digitalScore < 18) {
      recommendations.push('Expand WhatsApp voter communities by adding 5,000+ local ward group members.');
    }
    if (financialScore < 18) {
      recommendations.push('Optimize budget by adopting AI speech generators and digital war room automation.');
    }
    if (groundScore < 18) {
      recommendations.push(`Recruit at least ${Math.max(10, requiredVolunteers - volunteers)} additional booth captains.`);
    }
    if (recommendations.length === 0) {
      recommendations.push('Maintain momentum with daily sentiment monitoring and localized candidate rally broadcasts.');
    }

    return {
      overallScore,
      pillars: {
        digital: { score: digitalScore, max: 25, label: 'Digital Reach' },
        financial: { score: financialScore, max: 25, label: 'War Room Budget' },
        ground: { score: groundScore, max: 25, label: 'Booth Capacity' },
        strategy: { score: strategicScore, max: 25, label: 'Electoral Viability' }
      },
      verdict,
      estimatedVoterReach,
      reachPercentage,
      recommendations,
      requiredVolunteers
    };
  }, [totalVoters, totalSocialReach, budgetLakhs, electionType, volunteers, hasPastVictory, constituencyName]);

  const handleGetFullPlan = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (onOpenOnboarding) {
      onOpenOnboarding(electionType, budgetLakhs >= 100 ? 'War Room' : budgetLakhs >= 30 ? 'Premium' : 'Basic');
    } else {
      setShowOnboardingModal(true);
    }
  };

  return (
    <div className="bg-white rounded-3xl border-2 border-slate-200/90 shadow-2xl p-6 sm:p-8 md:p-10 space-y-8 text-slate-900 font-sans relative overflow-hidden">
      
      {/* Decorative Tri-color top border accent */}
      <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-orange-500 via-white to-blue-600" />

      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-black uppercase tracking-wider mb-2">
            <Calculator className="w-3.5 h-3.5 text-amber-600" />
            <span>Interactive Electoral Scoring Engine</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center space-x-3">
            <span>Election Readiness Calculator</span>
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-md bg-blue-100 text-blue-800 text-xs font-bold">
              AI Powered
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl font-medium">
            Input your constituency details, campaign budget, and social media reach to compute a 5-pillar election readiness score in real-time.
          </p>
        </div>

        <button
          onClick={handleGetFullPlan}
          className="px-6 py-3.5 bg-gradient-to-r from-orange-600 via-amber-600 to-blue-700 hover:from-orange-700 hover:to-blue-800 text-white font-black text-xs sm:text-sm rounded-2xl shadow-xl shadow-orange-500/20 transition-all transform hover:scale-105 flex items-center justify-center space-x-2 cursor-pointer shrink-0"
        >
          <Sparkles className="w-4 h-4 text-amber-200" />
          <span>Get Full Campaign Plan</span>
          <ArrowRight className="w-4 h-4 text-white" />
        </button>
      </div>

      {/* MAIN CALCULATOR GRID (INPUTS LEFT, RESULTS RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* ========================================================================= */}
        {/* LEFT COLUMN: CALCULATOR INPUT FORM (7 COLS)                               */}
        {/* ========================================================================= */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* SECTION 1: CONSTITUENCY & ELECTION TYPE */}
          <div className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-4">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center space-x-2 border-b border-slate-200/80 pb-2">
              <MapPin className="w-4 h-4 text-orange-600" />
              <span>1. Constituency & Target Scale</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Constituency Name *
                </label>
                <input
                  type="text"
                  value={constituencyName}
                  onChange={(e) => setConstituencyName(e.target.value)}
                  placeholder="e.g. Varanasi South, Bangalore Central"
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-hidden transition-all shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  State / Territory
                </label>
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-hidden transition-all shadow-2xs"
                >
                  <option value="Uttar Pradesh">Uttar Pradesh</option>
                  <option value="Maharashtra">Maharashtra</option>
                  <option value="Bihar">Bihar</option>
                  <option value="West Bengal">West Bengal</option>
                  <option value="Karnataka">Karnataka</option>
                  <option value="Tamil Nadu">Tamil Nadu</option>
                  <option value="Gujarat">Gujarat</option>
                  <option value="Delhi NCR">Delhi NCR</option>
                  <option value="Telangana">Telangana</option>
                  <option value="Rajasthan">Rajasthan</option>
                  <option value="Madhya Pradesh">Madhya Pradesh</option>
                  <option value="Punjab">Punjab</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Election Type
                </label>
                <select
                  value={electionType}
                  onChange={(e) => setElectionType(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-blue-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-hidden transition-all shadow-2xs"
                >
                  <option value="Assembly">Vidhan Sabha (State Assembly)</option>
                  <option value="Lok Sabha">Lok Sabha (Parliamentary)</option>
                  <option value="Municipal">Municipal Corporation / Ward</option>
                  <option value="Panchayat">Panchayat & Zilla Parishad</option>
                  <option value="MLC">MLC & Legislative Council</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Total Eligible Voters
                  </label>
                  <span className="text-xs font-black text-orange-700">
                    {totalVoters.toLocaleString()} Voters
                  </span>
                </div>
                <input
                  type="range"
                  min={20000}
                  max={2500000}
                  step={10000}
                  value={totalVoters}
                  onChange={(e) => setTotalVoters(Number(e.target.value))}
                  className="w-full accent-orange-600 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: WAR ROOM BUDGET */}
          <div className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <span>2. Campaign War Room Budget</span>
              </h3>
              <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-3 py-0.5 rounded-full border border-emerald-200">
                ₹ {budgetLakhs >= 100 ? `${(budgetLakhs / 100).toFixed(2)} Crores` : `${budgetLakhs} Lakhs`} INR
              </span>
            </div>

            <div className="space-y-3">
              <input
                type="range"
                min={5}
                max={500}
                step={5}
                value={budgetLakhs}
                onChange={(e) => setBudgetLakhs(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
              />

              {/* Quick Budget Presets */}
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="text-[11px] font-bold text-slate-500 self-center">Quick Presets:</span>
                {[
                  { label: '₹ 15 Lakhs (Micro)', value: 15 },
                  { label: '₹ 45 Lakhs (Assembly)', value: 45 },
                  { label: '₹ 1.2 Crores (War Room)', value: 120 },
                  { label: '₹ 3.5 Crores (Lok Sabha)', value: 350 }
                ].map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setBudgetLakhs(preset.value)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      budgetLakhs === preset.value
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* SECTION 3: SOCIAL MEDIA FOLLOWERS & DIGITAL REACH */}
          <div className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                <Share2 className="w-4 h-4 text-blue-600" />
                <span>3. Social Media Followers & Digital Reach</span>
              </h3>
              <span className="text-xs font-black text-blue-800 bg-blue-100 px-3 py-0.5 rounded-full border border-blue-200">
                Total: {totalSocialReach.toLocaleString()} Followers
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center space-x-1">
                  <Twitter className="w-3.5 h-3.5 text-sky-500" />
                  <span>X (Twitter)</span>
                </label>
                <input
                  type="number"
                  value={socialFollowers.twitter}
                  onChange={(e) => handleFollowerChange('twitter', e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center space-x-1">
                  <Instagram className="w-3.5 h-3.5 text-pink-500" />
                  <span>Instagram</span>
                </label>
                <input
                  type="number"
                  value={socialFollowers.instagram}
                  onChange={(e) => handleFollowerChange('instagram', e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center space-x-1">
                  <Facebook className="w-3.5 h-3.5 text-blue-600" />
                  <span>Facebook</span>
                </label>
                <input
                  type="number"
                  value={socialFollowers.facebook}
                  onChange={(e) => handleFollowerChange('facebook', e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center space-x-1">
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                  <span>WhatsApp Groups</span>
                </label>
                <input
                  type="number"
                  value={socialFollowers.whatsapp}
                  onChange={(e) => handleFollowerChange('whatsapp', e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center space-x-1">
                  <Youtube className="w-3.5 h-3.5 text-rose-600" />
                  <span>YouTube Subscribers</span>
                </label>
                <input
                  type="number"
                  value={socialFollowers.youtube}
                  onChange={(e) => handleFollowerChange('youtube', e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>

              <div className="flex flex-col justify-end">
                <div className="p-2 bg-blue-50/80 rounded-xl border border-blue-200 text-[10px] font-bold text-blue-900 text-center">
                  ⚡ Social Density: {(totalVoters || 0) > 0 ? Math.round(((totalSocialReach || 0) / totalVoters) * 100) : 0}% of Voters
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 4: GROUND VOLUNTEERS & PAST EXPERIENCE */}
          <div className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-4">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center space-x-2 border-b border-slate-200/80 pb-2">
              <Users className="w-4 h-4 text-purple-600" />
              <span>4. Ground Booth Network & Track Record</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Active Booth Captains & Volunteers
                  </label>
                  <span className="text-xs font-black text-purple-700">
                    {volunteers} Active
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={2000}
                  step={10}
                  value={volunteers}
                  onChange={(e) => setVolunteers(Number(e.target.value))}
                  className="w-full accent-purple-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-500">
                  Target for {totalVoters.toLocaleString()} voters: ~{scoring.requiredVolunteers} volunteers
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Past Electoral Victory Record
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setHasPastVictory(true)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      hasPastVictory
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    ✓ Won Past Election
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasPastVictory(false)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      !hasPastVictory
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    First-time / Challenger
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: SCORING ENGINE RESULTS DISPLAY (5 COLS)                     */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* MAIN OVERALL READINESS SCORE GAUGE CARD */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-2xl relative overflow-hidden text-center space-y-6">
            
            {/* Background Glow */}
            <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-2">
              <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-white/10 text-amber-300 border border-white/20 inline-flex items-center space-x-1.5">
                <Gauge className="w-3.5 h-3.5 text-amber-400" />
                <span>LIVE READINESS SCORE ENGINE</span>
              </span>

              <h3 className="text-base font-bold text-slate-300">
                {constituencyName || 'Constituency'} • {electionType}
              </h3>
            </div>

            {/* CIRCULAR / RADIAL SCORE DISPLAY */}
            <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-800"
                  strokeWidth="3.5"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  style={{ stroke: scoring.verdict.ringColor }}
                  strokeDasharray={`${scoring.overallScore}, 100`}
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-4xl sm:text-5xl font-black tracking-tight text-white drop-shadow-md">
                  {scoring.overallScore}
                </span>
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 mt-0.5">
                  OUT OF 100
                </span>
              </div>
            </div>

            {/* VERDICT BADGE */}
            <div className="space-y-2 relative z-10">
              <div className={`px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-wider inline-block border shadow-md ${scoring.verdict.color}`}>
                {scoring.verdict.label}
              </div>
              <p className="text-xs text-slate-300 font-medium px-2 leading-relaxed">
                {scoring.verdict.desc}
              </p>
            </div>

            {/* 4-PILLAR SCORE BREAKDOWN BAR CHART */}
            <div className="pt-4 border-t border-slate-800 space-y-3 text-left relative z-10">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>5-Pillar Score Breakdown</span>
                <span className="text-amber-400 font-mono text-[10px]">REAL-TIME AUDIT</span>
              </h4>

              {Object.entries(scoring.pillars).map(([key, pillar]) => (
                <div key={key} className="space-y-1">
                  <div className="flex justify-between text-xs font-extrabold">
                    <span className="text-slate-300">{pillar.label}</span>
                    <span className="text-amber-300 font-mono">{pillar.score} / {pillar.max} pts</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-orange-500 via-amber-400 to-blue-500 transition-all duration-500"
                      style={{ width: `${(pillar.score / pillar.max) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* KEY PROJECTIONS STATS */}
            <div className="pt-4 border-t border-slate-800 grid grid-cols-2 gap-3 text-left relative z-10">
              <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
                <div className="text-[10px] text-slate-400 font-bold uppercase">Est. Voter Reach</div>
                <div className="text-base font-black text-amber-300 mt-0.5">
                  {scoring.estimatedVoterReach.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400">
                  ~{scoring.reachPercentage}% of total voters
                </div>
              </div>

              <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
                <div className="text-[10px] text-slate-400 font-bold uppercase">Booth Coverage</div>
                <div className="text-base font-black text-blue-300 mt-0.5">
                  {Math.min(100, Math.round((volunteers / (scoring.requiredVolunteers || 1)) * 100))}%
                </div>
                <div className="text-[10px] text-slate-400">
                  {volunteers} / {scoring.requiredVolunteers} captains
                </div>
              </div>
            </div>

            {/* AI STRATEGIC RECOMMENDATIONS */}
            <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-left space-y-2 relative z-10">
              <div className="text-xs font-black text-amber-300 flex items-center space-x-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>AI Strategic War Room Advice</span>
              </div>
              <ul className="text-xs text-slate-200 space-y-1.5 list-disc list-inside">
                {scoring.recommendations.map((rec, idx) => (
                  <li key={idx} className="leading-tight">{rec}</li>
                ))}
              </ul>
            </div>

            {/* PRIMARY CTA BUTTON: GET FULL PLAN */}
            <button
              onClick={handleGetFullPlan}
              className="w-full py-4 bg-gradient-to-r from-orange-500 via-amber-500 to-blue-600 hover:from-orange-600 hover:to-blue-700 text-white font-black text-sm rounded-2xl shadow-xl shadow-amber-500/20 transition-all transform hover:scale-[1.02] flex items-center justify-center space-x-2 cursor-pointer relative z-10"
            >
              <Zap className="w-4 h-4 text-amber-200" />
              <span>Get Full Custom Campaign Proposal</span>
              <ArrowRight className="w-4 h-4" />
            </button>

          </div>

        </div>

      </div>

      {/* CANDIDATE ONBOARDING MODAL POPUP FROM CALCULATOR */}
      {showOnboardingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-start justify-center p-3 sm:p-4 pt-4 sm:pt-6 overflow-y-auto">
          <div className="relative w-full max-w-2xl my-2 sm:my-4 animate-in fade-in zoom-in-95">
            <CandidateOnboardingForm
              initialElectionType={electionType}
              initialTier={budgetLakhs >= 100 ? 'War Room' : budgetLakhs >= 30 ? 'Premium' : 'Basic'}
              onClose={() => setShowOnboardingModal(false)}
              onSuccess={(lead) => {
                alert(`Readiness Campaign Proposal Generated! Lead ID: ${lead.id}. Our political strategy team will reach out shortly.`);
                setShowOnboardingModal(false);
              }}
            />
          </div>
        </div>
      )}

    </div>
  );
}

export default ElectionReadinessCalculator;
