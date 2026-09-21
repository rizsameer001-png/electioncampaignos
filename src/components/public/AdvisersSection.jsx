import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Info,
  X,
  Award,
  BookOpen
} from 'lucide-react';

export function AdvisersSection({ advisers = [] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedAdviser, setSelectedAdviser] = useState(null);
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  // Filter active advisers sorted by display order
  const activeAdvisers = advisers
    .filter(a => a.status === 'active')
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  // Auto-slide effect (5 seconds)
  useEffect(() => {
    if (activeAdvisers.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeAdvisers.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [activeAdvisers.length, isPaused]);

  if (activeAdvisers.length === 0) return null;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? activeAdvisers.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % activeAdvisers.length);
  };

  // Touch handlers for mobile swipe
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > 50) handleNext(); // swipe left -> next
    if (distance < -50) handlePrev(); // swipe right -> prev
    touchStartX.current = null;
    touchEndX.current = null;
  };

  return (
    <section
      id="advisers-section"
      className="py-16 sm:py-20 bg-white border-t border-slate-200 relative overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Background Decorative Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 bg-blue-50 text-blue-700 border border-blue-200/80 rounded-full text-xs font-black uppercase tracking-wider shadow-2xs">
              <Users className="w-3.5 h-3.5 text-blue-600" />
              <span>Senior Electoral Council</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              Guided by Distinguished Electoral Advisers
            </h2>
            <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed">
              Former election commissioners, senior campaign architects, and booth strategy veterans shaping our AI intelligence.
            </p>
          </div>

          {/* Controls: Prev/Next & Indicators */}
          <div className="flex items-center space-x-3 shrink-0 self-start md:self-end">
            <button
              onClick={handlePrev}
              aria-label="Previous Adviser"
              className="p-3 rounded-2xl bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 border border-slate-200 transition-all duration-200 shadow-2xs hover:shadow-md cursor-pointer group active:scale-95"
            >
              <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <button
              onClick={handleNext}
              aria-label="Next Adviser"
              className="p-3 rounded-2xl bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 border border-slate-200 transition-all duration-200 shadow-2xs hover:shadow-md cursor-pointer group active:scale-95"
            >
              <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

        {/* Carousel Grid View */}
        <div
          className="relative overflow-hidden pt-2 pb-6"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Desktop & Tablet Display Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {activeAdvisers.map((adv, idx) => {
              // Highlight active index item or cycle smoothly
              const isFeatured = idx === currentIndex;
              return (
                <div
                  key={adv.id}
                  className={`group relative bg-slate-50/90 rounded-3xl p-6 sm:p-7 border transition-all duration-300 flex flex-col justify-between ${
                    isFeatured
                      ? 'border-blue-400/80 shadow-xl ring-2 ring-blue-500/20 bg-white -translate-y-1.5'
                      : 'border-slate-200/80 shadow-xs hover:border-slate-300 hover:bg-white hover:shadow-lg hover:-translate-y-1'
                  }`}
                >
                  <div className="space-y-4">
                    {/* Header Photo + Details */}
                    <div className="flex items-start space-x-4">
                      <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden shadow-xs border border-slate-200/80 shrink-0 bg-slate-200">
                        {adv.photoUrl ? (
                          <img
                            src={adv.photoUrl}
                            alt={adv.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                          />
                        ) : (
                          <div className="w-full h-full bg-blue-100 text-blue-700 flex items-center justify-center font-black">
                            <UserCheck className="w-8 h-8" />
                          </div>
                        )}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center space-x-1.5">
                          <h3 className="font-black text-slate-900 text-base sm:text-lg truncate group-hover:text-blue-700 transition-colors">
                            {adv.name}
                          </h3>
                        </div>

                        {adv.designation && (
                          <p className="text-xs font-bold text-blue-700 leading-snug line-clamp-2">
                            {adv.designation}
                          </p>
                        )}

                        {adv.expertise && (
                          <div className="pt-0.5">
                            <span className="inline-block px-2.5 py-0.5 bg-blue-50/80 text-blue-800 border border-blue-200/60 rounded-md text-[10px] font-extrabold uppercase tracking-wide">
                              {adv.expertise}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Adviser Bio */}
                    {adv.bio && (
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium line-clamp-3">
                        {adv.bio}
                      </p>
                    )}
                  </div>

                  {/* Card Footer Interaction */}
                  <div className="pt-4 mt-4 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-400 text-[11px] font-semibold">Council Member</span>
                    <button
                      onClick={() => setSelectedAdviser(adv)}
                      className="text-blue-600 hover:text-blue-800 font-extrabold flex items-center space-x-1 group/btn cursor-pointer text-xs"
                    >
                      <span>Full Credentials</span>
                      <Info className="w-3.5 h-3.5 group-hover/btn:rotate-12 transition-transform" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Indicators */}
          <div className="flex justify-center items-center space-x-2 pt-8">
            {activeAdvisers.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  currentIndex === idx
                    ? 'w-8 bg-blue-600'
                    : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Detail Modal overlay for full Bio */}
      {selectedAdviser && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-6 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400 font-bold">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base">{selectedAdviser.name}</h3>
                  <p className="text-xs text-blue-300 font-medium">{selectedAdviser.designation}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedAdviser(null)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center space-x-4">
                {selectedAdviser.photoUrl && (
                  <img
                    src={selectedAdviser.photoUrl}
                    alt={selectedAdviser.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shadow-md"
                  />
                )}
                <div className="space-y-1">
                  <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded-lg text-xs font-black uppercase">
                    {selectedAdviser.expertise || 'Electoral Strategy'}
                  </span>
                  <p className="text-xs text-slate-500 font-semibold">Senior Electoral Council Adviser</p>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                  <span>Biography & Campaign Impact</span>
                </h4>
                <p className="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-200/70">
                  {selectedAdviser.bio}
                </p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setSelectedAdviser(null)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer"
                >
                  Close Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
