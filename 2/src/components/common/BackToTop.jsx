import React, { useState, useEffect, useCallback } from 'react';
import { ArrowUp } from 'lucide-react';

/**
 * Premium Floating "Back to Top" Button
 * - Positioned at bottom-right corner
 * - Displays circular scroll progress ring
 * - Smooth scroll to top with hover and entrance animations
 */
export const BackToTop = ({ showThreshold = 250 }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const calculateScrollProgress = useCallback(() => {
    // Check window scroll
    const windowScrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const scrollHeight = (document.documentElement.scrollHeight || document.body.scrollHeight || 0) - window.innerHeight;
    
    // Also check any scrollable main elements in dashboard view
    const mainElement = document.querySelector('main.overflow-y-auto');
    const mainScrollTop = mainElement ? mainElement.scrollTop : 0;
    const mainScrollHeight = mainElement ? (mainElement.scrollHeight - mainElement.clientHeight) : 0;

    const currentScroll = Math.max(windowScrollTop, mainScrollTop);
    const maxScroll = Math.max(scrollHeight, mainScrollHeight);

    if (currentScroll > showThreshold) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }

    if (maxScroll > 0) {
      const progress = Math.min(100, Math.max(0, Math.round((currentScroll / maxScroll) * 100)));
      setScrollProgress(progress);
    } else {
      setScrollProgress(0);
    }
  }, [showThreshold]);

  useEffect(() => {
    calculateScrollProgress();

    window.addEventListener('scroll', calculateScrollProgress, { passive: true });
    window.addEventListener('resize', calculateScrollProgress, { passive: true });

    // Also attach to main container if present
    const mainElement = document.querySelector('main.overflow-y-auto');
    if (mainElement) {
      mainElement.addEventListener('scroll', calculateScrollProgress, { passive: true });
    }

    return () => {
      window.removeEventListener('scroll', calculateScrollProgress);
      window.removeEventListener('resize', calculateScrollProgress);
      if (mainElement) {
        mainElement.removeEventListener('scroll', calculateScrollProgress);
      }
    };
  }, [calculateScrollProgress]);

  const scrollToTop = () => {
    // Smooth scroll window
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });

    // Also smooth scroll html / body
    if (document.documentElement) {
      document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (document.body) {
      document.body.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Also smooth scroll any active main container
    const mainElement = document.querySelector('main.overflow-y-auto');
    if (mainElement) {
      mainElement.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Circular progress calculations for SVG (radius = 18, circumference = 2 * PI * 18 ≈ 113.1)
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (scrollProgress / 100) * circumference;

  return (
    <div
      className={`fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-40 transition-all duration-300 ease-out ${
        isVisible
          ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
          : 'opacity-0 translate-y-6 scale-90 pointer-events-none'
      }`}
    >
      <div className="relative group">
        {/* Hover Tooltip */}
        <div
          className={`absolute bottom-full right-1/2 translate-x-1/2 mb-2.5 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold tracking-tight shadow-lg border border-slate-700 whitespace-nowrap transition-all duration-200 pointer-events-none ${
            isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
          }`}
        >
          <div className="flex items-center space-x-1.5">
            <span>Back to top</span>
            <span className="text-amber-400 font-mono text-[10px]">({scrollProgress}%)</span>
          </div>
          {/* Tooltip caret */}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
        </div>

        {/* Floating Action Button */}
        <button
          id="back-to-top-btn"
          type="button"
          onClick={scrollToTop}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          aria-label="Scroll back to top"
          className="relative flex items-center justify-center w-12 h-12 rounded-full bg-slate-900/95 hover:bg-slate-950 text-slate-100 hover:text-white shadow-2xl hover:shadow-amber-500/20 backdrop-blur-md border border-slate-700/80 hover:border-amber-500/80 transition-all duration-200 group-hover:scale-105 active:scale-95 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
        >
          {/* Circular SVG Scroll Progress Indicator */}
          <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 44 44">
            {/* Background Track Circle */}
            <circle
              cx="22"
              cy="22"
              r={radius}
              className="text-slate-800"
              strokeWidth="2.5"
              stroke="currentColor"
              fill="transparent"
            />
            {/* Active Progress Circle with Warm Saffron/Amber Gradient */}
            <circle
              cx="22"
              cy="22"
              r={radius}
              className="text-amber-500 transition-all duration-150 ease-out"
              strokeWidth="2.5"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              stroke="currentColor"
              fill="transparent"
            />
          </svg>

          {/* Upward Arrow Icon with Lift Motion on Hover */}
          <ArrowUp className="w-5 h-5 text-slate-200 group-hover:text-amber-400 transition-transform duration-200 group-hover:-translate-y-0.5" />
        </button>
      </div>
    </div>
  );
};

export default BackToTop;
