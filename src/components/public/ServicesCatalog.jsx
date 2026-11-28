import React, { useState, useEffect } from 'react';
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
  ArrowRight,
  Layers,
  Zap,
  Check,
  FileText,
  X,
  ExternalLink
} from 'lucide-react';
import { fetchServicesApi, fetchPublicServicesApi, getStoredServices } from '../../services/cmsService';

const iconMap = {
  BarChart3: BarChart3,
  ShieldCheck: ShieldCheck,
  Sparkles: Sparkles,
  Megaphone: Megaphone,
  Users: Users,
  Globe: Globe,
  MessageSquare: MessageSquare,
  Award: Award
};

export function ServicesCatalog({ onInquirySubmitted, onSelectService }) {
  const [servicesData, setServicesData] = useState(() => getStoredServices());
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeService, setActiveService] = useState(null); // Modal view for service details
  const [inquiryModalService, setInquiryModalService] = useState(null);

  const [inquiryForm, setInquiryForm] = useState({
    name: '',
    email: '',
    phone: '',
    serviceInterest: '',
    message: ''
  });
  const [inquirySuccess, setInquirySuccess] = useState(false);

  useEffect(() => {
    fetchPublicServicesApi().then((res) => {
      if (Array.isArray(res)) {
        setServicesData(res);
      }
    });

    const handleUpdate = (e) => {
      if (e.detail && Array.isArray(e.detail)) {
        setServicesData(e.detail);
      }
    };
    window.addEventListener('campaign_os_services_updated', handleUpdate);
    return () => window.removeEventListener('campaign_os_services_updated', handleUpdate);
  }, []);

  const categories = [
    { id: 'ALL', label: 'All Services' },
    { id: 'strategy', label: 'Campaign Strategy' },
    { id: 'digital', label: 'Digital Campaigning' },
    { id: 'ground', label: 'Ground Operations' },
    { id: 'intelligence', label: 'Political Intelligence' }
  ];

  const publishedServices = servicesData.filter(s => s.isPublished !== false);

  const filteredServices = publishedServices.filter((s) => {
    const matchesCat = selectedCategory === 'ALL' || s.category === selectedCategory;
    const matchesSearch = !searchQuery || 
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      s.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.categoryLabel && s.categoryLabel.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const handleOpenInquiry = (service) => {
    setInquiryModalService(service);
    setInquiryForm(prev => ({
      ...prev,
      serviceInterest: service.title
    }));
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    if (!inquiryForm.name || !inquiryForm.phone) return;

    setInquirySuccess(true);
    if (onInquirySubmitted) {
      onInquirySubmitted(inquiryForm);
    }

    try {
      await fetch('/api/contact-messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: inquiryForm.name,
          email: inquiryForm.email || 'noemail@aielection.in',
          phone: inquiryForm.phone,
          subject: `Service Inquiry: ${inquiryForm.serviceInterest}`,
          message: inquiryForm.message || `Interested in deploying ${inquiryForm.serviceInterest}`,
          source: 'Public Services Catalog Page'
        })
      });
    } catch (err) {
      console.warn('Could not post inquiry message:', err);
    }

    setTimeout(() => {
      setInquirySuccess(false);
      setInquiryModalService(null);
      setInquiryForm({
        name: '',
        email: '',
        phone: '',
        serviceInterest: '',
        message: ''
      });
    }, 3500);
  };

  return (
    <div className="space-y-12 text-xs pb-16">
      {/* Hero Header - Click2Public inspired modern AI Election Campaign branding */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-blue-950 text-white p-8 sm:p-12 rounded-3xl shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 max-w-4xl space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 bg-blue-500/20 text-blue-300 rounded-full text-[11px] font-bold border border-blue-400/30">
            <Zap className="w-3.5 h-3.5 text-blue-400" />
            <span>Official Election Services & War Room Deployment OS</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
            High-Performance Political & Election Campaign Services
          </h1>

          <p className="text-slate-300 text-xs sm:text-sm font-medium leading-relaxed max-w-3xl">
            Engineered for Lok Sabha, Vidhan Sabha, and Municipal candidates seeking absolute operational clarity. 
            From constituency micro-targeting and AI speech synthesis to 24/7 booth turnout war rooms.
          </p>

          <div className="pt-2 flex flex-wrap gap-4 text-xs font-semibold text-slate-300">
            <div className="flex items-center space-x-2 bg-slate-800/80 px-3.5 py-2 rounded-xl border border-slate-700/60">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>PostgreSQL Secured & Verified</span>
            </div>
            <div className="flex items-center space-x-2 bg-slate-800/80 px-3.5 py-2 rounded-xl border border-slate-700/60">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Real-Time Cloudinary Asset Pipeline</span>
            </div>
            <div className="flex items-center space-x-2 bg-slate-800/80 px-3.5 py-2 rounded-xl border border-slate-700/60">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>SuperAdmin Managed Catalog</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2.5 rounded-xl font-bold text-xs transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search campaign services..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
          />
        </div>
      </div>

      {/* Services Grid */}
      {filteredServices.length === 0 ? (
        <div className="bg-white p-16 rounded-3xl border border-slate-200 text-center space-y-3">
          <Layers className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">No Services Found</h2>
          <p className="text-xs text-slate-500">No services match your active category filter or search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => {
            const IconComponent = iconMap[service.iconName] || BarChart3;
            return (
              <div
                key={service.id}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden group"
              >
                {/* Image & Category Banner */}
                <div className="relative h-48 w-full overflow-hidden bg-slate-900">
                  {service.imageUrl ? (
                    <img
                      src={service.imageUrl}
                      alt={service.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-900 to-slate-900 flex items-center justify-center">
                      <IconComponent className="w-12 h-12 text-blue-400 opacity-60" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                  
                  <div className="absolute top-3 left-3">
                    <span className="px-3 py-1 bg-white/90 backdrop-blur-md text-blue-900 text-[10px] font-extrabold rounded-lg uppercase tracking-wider shadow-sm">
                      {service.categoryLabel || service.category}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <span className="text-white font-black text-xs sm:text-sm bg-blue-600/90 backdrop-blur-md px-3 py-1.5 rounded-xl shadow-md">
                      {service.pricing || 'Custom Pricing'}
                    </span>
                  </div>
                </div>

                {/* Content Body */}
                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-xs">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <h2 className="text-base font-extrabold text-slate-900 tracking-tight group-hover:text-blue-600 transition-colors">
                      {service.title}
                    </h2>
                    <p className="text-xs text-slate-600 font-medium leading-relaxed line-clamp-3">
                      {service.description}
                    </p>
                  </div>

                  {/* Feature Bullets */}
                  {Array.isArray(service.features) && service.features.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-100">
                      {service.features.slice(0, 3).map((feat, idx) => (
                        <div key={idx} className="flex items-center space-x-2 text-[11px] text-slate-700">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{feat}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <a
                      href={service.slug ? `/services/${service.slug}` : '/services'}
                      onClick={(e) => {
                        if (onSelectService) {
                          e.preventDefault();
                          onSelectService(service);
                        } else {
                          e.preventDefault();
                          setActiveService(service);
                        }
                      }}
                      className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs transition-colors cursor-pointer flex-1 text-center"
                    >
                      View Details
                    </a>
                    <button
                      onClick={() => handleOpenInquiry(service)}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs transition-colors cursor-pointer shadow-sm flex items-center justify-center space-x-1.5 flex-1"
                    >
                      <span>{service.ctaText || 'Request Service'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Service Detail Modal */}
      {activeService && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-start justify-center pt-2 sm:pt-6 pb-10 p-4 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-5xl lg:max-w-6xl w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 overflow-hidden flex flex-col">
            {/* STICKY TOP CONTROLS & NAVIGATION BAR */}
            <div className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md px-6 py-4 border-b border-slate-800 flex items-center justify-between shadow-md">
              <div className="flex items-center space-x-3 truncate">
                <span className="px-3 py-1 bg-blue-600 text-white text-[10px] sm:text-xs font-black rounded-lg uppercase tracking-wider shrink-0">
                  {activeService.categoryLabel || activeService.category}
                </span>
                <h3 className="text-sm sm:text-base font-black text-white truncate">{activeService.title}</h3>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                <button
                  onClick={() => {
                    const srv = activeService;
                    setActiveService(null);
                    handleOpenInquiry(srv);
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-sm transition-all cursor-pointer flex items-center space-x-1.5"
                >
                  <span>{activeService.ctaText || 'Request Service'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setActiveService(null)}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition-colors cursor-pointer flex items-center space-x-1 text-xs font-bold"
                >
                  <X className="w-4 h-4" />
                  <span className="hidden sm:inline">Close</span>
                </button>
              </div>
            </div>

            {/* HERO SECTION */}
            <div className="relative h-80 sm:h-96 bg-slate-900 shrink-0">
              {activeService.imageUrl ? (
                <img src={activeService.imageUrl} alt={activeService.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-blue-900 to-slate-900 flex items-center justify-center">
                  <BarChart3 className="w-24 h-24 text-blue-400 opacity-60" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/40 to-transparent" />
              <div className="absolute bottom-8 left-8 right-8 space-y-4">
                <span className="px-4 py-1.5 bg-blue-600 text-white text-xs font-black rounded-xl uppercase tracking-wider shadow-sm">
                  {activeService.categoryLabel || activeService.category}
                </span>
                <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight tracking-tight">{activeService.title}</h2>
              </div>
            </div>

            <div className="p-8 sm:p-12 space-y-10">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 p-6 sm:p-8 bg-blue-50/70 border border-blue-100 rounded-3xl shadow-xs">
                <div>
                  <span className="text-xs sm:text-sm font-bold text-blue-900 uppercase tracking-wide block">Investment & Pricing</span>
                  <span className="text-2xl sm:text-3xl font-black text-blue-950 mt-1 block">{activeService.pricing || 'Custom Package'}</span>
                </div>
                <button
                  onClick={() => {
                    const srv = activeService;
                    setActiveService(null);
                    handleOpenInquiry(srv);
                  }}
                  className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-sm sm:text-base shadow-lg transition-all cursor-pointer flex items-center space-x-3 shrink-0"
                >
                  <span>{activeService.ctaText || 'Request Service'}</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 uppercase tracking-wider">Detailed Description & Methodology</h4>
                <p className="text-base sm:text-lg text-slate-700 font-medium leading-relaxed">
                  {activeService.detailedDescription || activeService.description}
                </p>
              </div>

              {Array.isArray(activeService.features) && activeService.features.length > 0 && (
                <div className="space-y-5">
                  <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 uppercase tracking-wider">Key Deliverables & Features</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {activeService.features.map((feat, idx) => (
                      <div key={idx} className="flex items-start space-x-3.5 p-5 bg-slate-50 border border-slate-100/80 rounded-2xl shadow-xs">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="text-sm sm:text-base text-slate-800 font-medium leading-snug">{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Inquiry Request Modal */}
      {inquiryModalService && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-slate-900 to-blue-950 text-white p-6 relative">
              <button
                onClick={() => setInquiryModalService(null)}
                className="absolute top-4 right-4 w-8 h-8 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-base font-black text-white">Request Service Deployment</h3>
              <p className="text-xs text-slate-300 mt-1">
                {inquiryModalService.title} ({inquiryModalService.pricing})
              </p>
            </div>

            <form onSubmit={handleInquirySubmit} className="p-6 space-y-4">
              {inquirySuccess ? (
                <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h4 className="text-sm font-bold text-emerald-900">Inquiry Submitted Successfully!</h4>
                  <p className="text-xs text-emerald-700">Our election war room strategy director will contact you within 2 hours.</p>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Candidate / Campaign Manager Name *</label>
                    <input
                      type="text"
                      required
                      value={inquiryForm.name}
                      onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                      placeholder="e.g. Rajesh Sharma (Candidate)"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Mobile Phone / WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        value={inquiryForm.phone}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Email Address</label>
                      <input
                        type="email"
                        value={inquiryForm.email}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, email: e.target.value })}
                        placeholder="candidate@election.in"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Constituency & Target Requirements</label>
                    <textarea
                      rows={3}
                      value={inquiryForm.message}
                      onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                      placeholder="Mention your assembly/parliamentary constituency and timeline..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 resize-none"
                    />
                  </div>

                  <div className="pt-2 flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={() => setInquiryModalService(null)}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer flex items-center space-x-2"
                    >
                      <span>Submit Inquiry</span>
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ServicesCatalog;
