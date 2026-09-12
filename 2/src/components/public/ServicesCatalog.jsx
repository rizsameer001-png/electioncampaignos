import React, { useState } from 'react';
import {
  BarChart3,
  Users,
  Sparkles,
  DollarSign,
  Send,
  CheckCircle2,
  Phone,
  Mail,
  Search,
  MessageSquare,
  ShieldCheck,
  Megaphone,
  Globe,
  Award,
  ArrowRight
} from 'lucide-react';

export function ServicesCatalog({ onInquirySubmitted }) {
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [activeService, setActiveService] = useState(null); // Modal or detail view
  const [inquiryForm, setInquiryForm] = useState({
    name: '',
    email: '',
    phone: '',
    serviceInterest: 'Campaign Strategy & Micro-Targeting',
    message: ''
  });
  const [inquirySuccess, setInquirySuccess] = useState(false);

  // 4 Core Categories (SPI-S-001)
  const categories = [
    { id: 'ALL', label: 'All Services' },
    { id: 'strategy', label: 'Campaign Strategy' },
    { id: 'digital', label: 'Digital Campaigning' },
    { id: 'ground', label: 'Ground Operations' },
    { id: 'intelligence', label: 'Political Intelligence' }
  ];

  // Service Catalog Data (SPI-S-001, SPI-S-002)
  const servicesData = [
    {
      id: 'srv_101',
      category: 'strategy',
      categoryLabel: 'Campaign Strategy',
      title: 'Constituency Micro-Targeting & Swing Strategy',
      slug: 'constituency-micro-targeting',
      icon: BarChart3,
      description: 'Comprehensive booth-level demographic mapping, caste cluster analysis, and swing voter conversion modeling for assembly and parliamentary elections.',
      pricing: '₹ 1,50,000 / Campaign',
      features: [
        'Polling booth swing voter probability scoring',
        'Historical voter turnout & margin analysis',
        'Opponent vulnerability & issue mapping',
        '30-60-90 day strategic execution roadmap'
      ]
    },
    {
      id: 'srv_102',
      category: 'strategy',
      categoryLabel: 'Campaign Strategy',
      title: '5-Pillar Election Readiness Audit',
      slug: 'election-readiness-audit',
      icon: ShieldCheck,
      description: 'Systematic 100-point audit evaluating voter outreach, booth captain assignment, volunteer network density, financial compliance, and media readiness.',
      pricing: '₹ 75,000 / Audit',
      features: [
        'Quantitative 0-100 Readiness Score report',
        'Weak-booth identification and alert flags',
        'ECI Model Code of Conduct risk check',
        'Resource allocation recommendation plan'
      ]
    },
    {
      id: 'srv_103',
      category: 'digital',
      categoryLabel: 'Digital Campaigning',
      title: 'AI Speeches, Manifestos & PR Engine',
      slug: 'ai-speeches-manifesto-pr',
      icon: Sparkles,
      description: 'Generate hyper-localized rally speeches, manifesto pledges tailored to constituency wards, press releases, and multi-lingual social media content.',
      pricing: '₹ 50,000 / Month',
      features: [
        'Regional dialect speech customization (Hindi, Awadhi, Bhojpuri, etc.)',
        'Automated press release distribution templates',
        'Social media slogan & carousel generator',
        'Real-time opposition speech rebuttal drafts'
      ]
    },
    {
      id: 'srv_104',
      category: 'digital',
      categoryLabel: 'Digital Campaigning',
      title: 'WhatsApp & Social Media Broadcast Management',
      slug: 'whatsapp-social-broadcast',
      icon: Megaphone,
      description: 'Targeted broadcast campaigns across WhatsApp groups, YouTube shorts, Facebook, and X to amplify candidate messages and combat fake news.',
      pricing: '₹ 80,000 / Month',
      features: [
        'Opt-in voter broadcast group management',
        'Infographic & video reel creation',
        'Daily digital sentiment & counter-narrative reports',
        'Viral reel production guidelines'
      ]
    },
    {
      id: 'srv_105',
      category: 'ground',
      categoryLabel: 'Ground Operations',
      title: 'Door-to-Door Canvassing & Volunteer Dispatch',
      slug: 'door-to-door-canvassing',
      icon: Users,
      description: 'Deploy, train, and manage ground canvassers with GPS mobile app check-ins, voter grievance collection, and real-time door coverage tracking.',
      pricing: '₹ 1,20,000 / Month',
      features: [
        'Booth Captain mobile app dashboard',
        'GPS-verified door-to-door visit logging',
        'Real-time voter grievance registration',
        'Canvasser daily incentive and milestone tracking'
      ]
    },
    {
      id: 'srv_106',
      category: 'ground',
      categoryLabel: 'Ground Operations',
      title: 'Polling Day GOTV (Get Out The Vote) War Room',
      slug: 'gotv-war-room-management',
      icon: Globe,
      description: 'On-ground polling day command center tracking live hourly voter turnout, slip distribution, vehicle dispatch, and agent presence at every booth.',
      pricing: '₹ 2,00,000 / Election Day',
      features: [
        'Hourly booth turnout telemetry feeds',
        'Voter transport & slip assistance dispatch',
        'Polling agent emergency reporting protocol',
        'Real-time victory margin estimator'
      ]
    },
    {
      id: 'srv_107',
      category: 'intelligence',
      categoryLabel: 'Political Intelligence',
      title: 'Voter Sentiment & Grievance AI Analysis',
      slug: 'voter-sentiment-grievance-ai',
      icon: MessageSquare,
      description: 'Continuous monitoring of voter grievances (water, roads, jobs) using natural language AI to customize local promises and campaign speeches.',
      pricing: '₹ 95,000 / Month',
      features: [
        'Ward-by-ward key issue priority ranking',
        'Candidate sentiment tracking vs rivals',
        'Automated grievance ticket routing to campaign team',
        'Weekly public opinion survey reports'
      ]
    },
    {
      id: 'srv_108',
      category: 'intelligence',
      categoryLabel: 'Political Intelligence',
      title: 'Opposition Intelligence & Vulnerability Mapping',
      slug: 'opposition-intelligence-mapping',
      icon: Award,
      description: 'Ethical public-record analysis of rival candidates, past voting patterns, local anti-incumbency, and debate positioning guidelines.',
      pricing: '₹ 1,10,000 / Campaign',
      features: [
        'Opponent speech transcript & promise analysis',
        'Historical voter betrayal index mapping',
        'Debate preparation point-by-point flashcards',
        'Crisis communications response manual'
      ]
    }
  ];

  const filteredServices = selectedCategory === 'ALL'
    ? servicesData
    : servicesData.filter((s) => s.category === selectedCategory);

  const handleInquirySubmit = (e) => {
    e.preventDefault();
    if (!inquiryForm.name || !inquiryForm.phone) return;

    setInquirySuccess(true);
    if (onInquirySubmitted) {
      onInquirySubmitted(inquiryForm);
    }

    setTimeout(() => {
      setInquirySuccess(false);
      setInquiryForm({
        name: '',
        email: '',
        phone: '',
        serviceInterest: 'Campaign Strategy & Micro-Targeting',
        message: ''
      });
    }, 4000);
  };

  return (
    <div className="space-y-10 text-xs">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-lg relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-3">
          <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs font-bold border border-blue-400/30">
            Official Services Catalog (SPI-S-001 - SPI-S-006)
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            Full-Spectrum Campaign & Political Technology Services
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm font-medium leading-relaxed">
            Deploy cutting-edge data analytics, ground volunteer coordination, and AI-powered voter engagement tailored for Indian Assembly & Parliamentary elections.
          </p>
        </div>
      </div>

      {/* Category Filter Pills (SPI-S-001) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-xl font-bold transition-all ${
              selectedCategory === cat.id
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Services Grid (SPI-S-002) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredServices.map((service) => {
          const Icon = service.icon;
          return (
            <div
              key={service.id}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-400 transition-all flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-extrabold uppercase bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">
                    {service.categoryLabel}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {service.title}
                  </h3>
                  <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                    {service.description}
                  </p>
                </div>

                {/* Features List */}
                <div className="space-y-1.5 pt-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Key Service Deliverables:</span>
                  {service.features.map((f, idx) => (
                    <div key={idx} className="flex items-start space-x-2 text-slate-700 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer / Pricing & CTA */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Estimated Fee</span>
                  <span className="text-sm font-black text-slate-900">{service.pricing}</span>
                </div>

                <button
                  onClick={() => {
                    setInquiryForm({ ...inquiryForm, serviceInterest: service.title });
                    document.getElementById('service-inquiry-section')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-all flex items-center space-x-1.5 text-xs"
                >
                  <span>Inquire Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Service Inquiry Form (SPI-S-003, SPI-S-004) */}
      <div id="service-inquiry-section" className="bg-slate-900 text-white p-8 rounded-3xl shadow-xl border border-slate-800 space-y-6">
        <div className="max-w-2xl">
          <span className="text-[10px] font-extrabold uppercase text-emerald-400 bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-800">
            Direct Service Inquiry (SPI-S-003)
          </span>
          <h2 className="text-2xl font-black mt-2">Request a Customized Service Proposal</h2>
          <p className="text-slate-400 text-xs mt-1">
            Fill in your campaign details. Our senior political strategy team will send a detailed scope document and auto-reply confirmation email (SPI-S-004).
          </p>
        </div>

        {inquirySuccess ? (
          <div className="p-6 bg-emerald-900/80 border border-emerald-500 rounded-2xl text-emerald-200 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <h3 className="text-lg font-bold text-white">Inquiry Submitted Successfully!</h3>
            <p className="text-xs text-emerald-300">
              An automated receipt email has been dispatched to <strong>{inquiryForm.email || inquiryForm.phone}</strong> and logged in the Admin Lead CRM.
            </p>
          </div>
        ) : (
          <form onSubmit={handleInquirySubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={inquiryForm.name}
                onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                placeholder="e.g. Vikramaditya Singh"
                className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white font-medium text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Email Address</label>
              <input
                type="email"
                value={inquiryForm.email}
                onChange={(e) => setInquiryForm({ ...inquiryForm, email: e.target.value })}
                placeholder="candidate@election.in"
                className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white font-medium text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Phone / WhatsApp Number *</label>
              <input
                type="tel"
                required
                value={inquiryForm.phone}
                onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white font-medium text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Service Interest Category</label>
              <select
                value={inquiryForm.serviceInterest}
                onChange={(e) => setInquiryForm({ ...inquiryForm, serviceInterest: e.target.value })}
                className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white font-semibold text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
              >
                {servicesData.map((s) => (
                  <option key={s.id} value={s.title}>{s.title}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-300 mb-1">Constituency & Message</label>
              <textarea
                rows={3}
                value={inquiryForm.message}
                onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                placeholder="Specify your target constituency name, election timeline, and key requirements..."
                className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white font-medium text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2 text-xs"
              >
                <Send className="w-4 h-4" />
                <span>Submit Service Inquiry & Receive Proposal</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default ServicesCatalog;
