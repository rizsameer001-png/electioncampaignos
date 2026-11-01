import React, { useState, useEffect, useRef } from 'react';
import {
  Globe,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Newspaper
} from 'lucide-react';

export function MediaPartnersSection({ mediaPartners = [] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  // Filter active media partners sorted by display order
  const activeMedia = mediaPartners
    .filter(m => m.status === 'active')
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  // Auto-slide effect for carousel mode (4.5 seconds)
  useEffect(() => {
    if (activeMedia.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeMedia.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [activeMedia.length, isPaused]);

  if (activeMedia.length === 0) return null;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? activeMedia.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % activeMedia.length);
  };

  // Touch handlers for swipe
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > 50) handleNext();
    if (distance < -50) handlePrev();
    touchStartX.current = null;
    touchEndX.current = null;
  };

  return (
    <section
      id="media-section"
      className="py-16 sm:py-20 text-white border-y border-indigo-900/40 relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #1D4ED8 0%, #4338CA 50%, #6D28D9 100%)' }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Subtle Blue/Violet Radial Glow Effects for Depth */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-400/20 rounded-full blur-3xl pointer-events-none animate-pulse duration-10000" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-purple-400/20 rounded-full blur-3xl pointer-events-none animate-pulse duration-7000" />
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:28px_28px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 relative z-10">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 bg-white/15 text-white border border-white/25 rounded-full text-xs font-black uppercase tracking-wider backdrop-blur-xs shadow-2xs">
              <Newspaper className="w-3.5 h-3.5 text-blue-200" />
              <span>Media Coverage & Press Partners</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              Our Media Partners
            </h2>
            <p className="text-sm sm:text-base text-blue-100 font-medium leading-relaxed">
              Trusted media and communication partners supporting the future of intelligent political campaigning.
            </p>

          </div>

          {/* Carousel Navigation Arrows */}
          <div className="flex items-center space-x-3 shrink-0 self-start md:self-end">
            <button
              onClick={handlePrev}
              aria-label="Previous Media Partner"
              className="p-3 rounded-2xl bg-white/15 hover:bg-white hover:text-indigo-900 text-white border border-white/25 transition-all duration-200 shadow-2xs hover:shadow-lg cursor-pointer active:scale-95 group backdrop-blur-md"
            >
              <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <button
              onClick={handleNext}
              aria-label="Next Media Partner"
              className="p-3 rounded-2xl bg-white/15 hover:bg-white hover:text-indigo-900 text-white border border-white/25 transition-all duration-200 shadow-2xs hover:shadow-lg cursor-pointer active:scale-95 group backdrop-blur-md"
            >
              <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

        {/* Media Partner Grid & Cards */}
        <div
          className="relative overflow-hidden pt-2 pb-4"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {activeMedia.map((partner, idx) => {
              const isFeatured = idx === currentIndex;
              return (
                <div
                  key={partner.id}
                  className={`group relative bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-7 border transition-all duration-300 flex flex-col justify-between ${
                    isFeatured
                      ? 'border-indigo-300 shadow-2xl ring-4 ring-white/30 -translate-y-1.5 bg-white scale-[1.02]'
                      : 'border-white/80 shadow-lg hover:border-indigo-300 hover:bg-white hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.01]'
                  }`}
                >
                  <div className="space-y-4">
                    {/* Header: Prominent Partner Logo & External Link */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="h-40 sm:h-48 w-full bg-slate-50/70 rounded-2xl p-0 flex items-center justify-center border border-slate-100/80 group-hover:bg-indigo-50/40 group-hover:border-indigo-100 transition-colors">
                        {partner.logoUrl ? (
                          <img
                            src={partner.logoUrl}
                            alt={partner.partnerName || partner.name}
                            referrerPolicy="no-referrer"
                            className="max-h-36 sm:max-h-44 max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="flex items-center space-x-2 text-indigo-700 font-black text-lg">
                            <Globe className="w-6 h-6 shrink-0" />
                            <span className="truncate">{partner.partnerName || partner.name}</span>
                          </div>
                        )}
                      </div>

                      {partner.websiteUrl && (
                        <a
                          href={partner.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-600 transition-all duration-200 cursor-pointer shadow-2xs group/link shrink-0 mt-1"
                          title="Visit partner website"
                        >
                          <ExternalLink className="w-4 h-4 group-hover/link:rotate-12 transition-transform" />
                        </a>
                      )}
                    </div>

                    {/* Partner Name & Short 1-2 Line Description */}
                    <div className="space-y-1.5 pt-1">
                      <h3 className="font-extrabold text-slate-900 text-base sm:text-lg group-hover:text-indigo-700 transition-colors leading-snug">
                        {partner.partnerName || partner.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium line-clamp-2">
                        {partner.description || "Leading news organization & political journalism desk covering electoral trends and campaign insights."}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dots Indicator */}
          <div className="flex justify-center items-center space-x-2 pt-8">
            {activeMedia.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  currentIndex === idx
                    ? 'w-8 bg-white shadow-xs'
                    : 'w-2.5 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

