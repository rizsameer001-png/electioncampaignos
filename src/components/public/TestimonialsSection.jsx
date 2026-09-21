import React, { useState, useEffect, useRef } from 'react';
import {
  Quote,
  Star,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

export function TestimonialsSection({ testimonials = [] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  // Filter active testimonials sorted by display order
  const activeTestimonials = testimonials
    .filter(t => t.status === 'active')
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  // Auto-slide effect (6 seconds)
  useEffect(() => {
    if (activeTestimonials.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeTestimonials.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [activeTestimonials.length, isPaused]);

  if (activeTestimonials.length === 0) return null;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? activeTestimonials.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % activeTestimonials.length);
  };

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
      id="testimonials-section"
      className="py-16 sm:py-20 bg-slate-50/80 border-t border-slate-200 relative overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 bg-emerald-100 text-emerald-800 border border-emerald-200/80 rounded-full text-xs font-black uppercase tracking-wider shadow-2xs">
              <Quote className="w-3.5 h-3.5 text-emerald-700" />
              <span>Client Endorsements & Victory Stories</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              What Winning Candidates & War Room Chiefs Say
            </h2>
            <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed">
              Verified feedback from Vidhan Sabha candidates, campaign managers, and constituency war room leaders.
            </p>
          </div>

          {/* Slider Arrows */}
          <div className="flex items-center space-x-3 shrink-0 self-start md:self-end">
            <button
              onClick={handlePrev}
              aria-label="Previous Testimonial"
              className="p-3 rounded-2xl bg-white hover:bg-emerald-600 hover:text-white text-slate-700 border border-slate-200 transition-all duration-200 shadow-2xs hover:shadow-md cursor-pointer active:scale-95 group"
            >
              <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <button
              onClick={handleNext}
              aria-label="Next Testimonial"
              className="p-3 rounded-2xl bg-white hover:bg-emerald-600 hover:text-white text-slate-700 border border-slate-200 transition-all duration-200 shadow-2xs hover:shadow-md cursor-pointer active:scale-95 group"
            >
              <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

        {/* Carousel Grid View */}
        <div
          className="relative overflow-hidden pt-2 pb-4"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {activeTestimonials.map((t, idx) => {
              const isFeatured = idx === currentIndex;
              return (
                <div
                  key={t.id}
                  className={`group relative bg-white rounded-3xl p-6 sm:p-7 border transition-all duration-300 flex flex-col justify-between ${
                    isFeatured
                      ? 'border-emerald-400/90 shadow-xl ring-2 ring-emerald-500/20 -translate-y-1.5'
                      : 'border-slate-200/90 shadow-xs hover:border-slate-300 hover:shadow-lg hover:-translate-y-1'
                  }`}
                >
                  <div className="space-y-4">
                    {/* Stars + Constituency Badge */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-1">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                        ))}
                      </div>

                      {t.campaign && (
                        <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200/70 rounded-md text-[10px] font-extrabold truncate max-w-[160px]">
                          {t.campaign}
                        </span>
                      )}
                    </div>

                    {/* Testimonial Quote */}
                    <p className="text-xs sm:text-sm text-slate-700 font-medium italic leading-relaxed pt-1">
                      "{t.testimonial}"
                    </p>
                  </div>

                  {/* Client Info Footer */}
                  <div className="pt-4 mt-6 border-t border-slate-100 flex items-center space-x-3.5">
                    <div className="relative">
                      {t.photoUrl ? (
                        <img
                          src={t.photoUrl}
                          alt={t.clientName}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-2xl object-cover shadow-xs border border-slate-200 group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-black text-sm shrink-0">
                          {t.clientName?.substring(0, 2)?.toUpperCase() || 'CD'}
                        </div>
                      )}
                      <div className="absolute -bottom-1 -right-1 bg-emerald-600 text-white rounded-full p-0.5 border border-white">
                        <CheckCircle2 className="w-3 h-3" />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="font-extrabold text-slate-900 text-sm truncate group-hover:text-emerald-700 transition-colors">
                        {t.clientName}
                      </h4>
                      <p className="text-[11px] text-slate-500 font-semibold truncate">
                        {t.designation}{t.organization ? ` • ${t.organization}` : ''}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dots Indicator */}
          <div className="flex justify-center items-center space-x-2 pt-8">
            {activeTestimonials.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  currentIndex === idx
                    ? 'w-8 bg-emerald-600'
                    : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
