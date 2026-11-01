import React, { useState, useEffect } from 'react';
import { Globe } from 'lucide-react';

export function MediaPartnersStrip({ mediaLogos: propLogos = [] }) {
  const [isHovered, setIsHovered] = useState(false);
  const [fetchedLogos, setFetchedLogos] = useState(null);

  const fetchPublicLogos = async () => {
    try {
      const res = await fetch('/api/public/media-logos');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setFetchedLogos(json.data);
        }
      }
    } catch (e) {
      console.warn('Error fetching public media logos:', e);
    }
  };

  useEffect(() => {
    fetchPublicLogos();
    const handleUpdate = () => fetchPublicLogos();
    window.addEventListener('campaign_os_media_logos_updated', handleUpdate);
    return () => window.removeEventListener('campaign_os_media_logos_updated', handleUpdate);
  }, []);

  // Use fetched data exclusively from media_logos table
  const rawList = fetchedLogos !== null ? fetchedLogos : propLogos;

  // Filter active media logos
  const activeMedia = rawList
    .filter(m => m.isActive !== false && m.status !== 'inactive')
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  if (activeMedia.length === 0) return null;

  // Duplicate array if short so continuous scrolling is seamless across wide viewports
  let marqueeItems = activeMedia;
  if (marqueeItems.length > 0 && marqueeItems.length < 6) {
    marqueeItems = [...activeMedia, ...activeMedia, ...activeMedia, ...activeMedia];
  } else if (marqueeItems.length >= 6) {
    marqueeItems = [...activeMedia, ...activeMedia];
  }

  return (
    <section
      id="media-partners-strip"
      className="w-full bg-white border-y border-slate-200/90 py-3 sm:py-3.5 relative overflow-hidden shadow-2xs"
      style={{ minHeight: '110px', maxHeight: '140px' }}
      aria-label="Media Partners"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center gap-2 sm:gap-6 h-full">
        {/* Compact Heading */}
        <div className="shrink-0 flex items-center space-x-2 border-b sm:border-b-0 sm:border-r border-slate-200 pb-1 sm:pb-0 sm:pr-6 sm:py-1">
          <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
          <h3 className="text-xs sm:text-xs font-black uppercase tracking-wider text-slate-800 whitespace-nowrap">
            Media Partners
          </h3>
        </div>

        {/* Marquee Track Container with Mobile Touch Horizontal Scroll Support */}
        <div
          className="flex-1 w-full overflow-x-auto scrollbar-none relative py-1"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Scrolling Flex Strip */}
          <div
            className="flex items-center space-x-8 sm:space-x-12 w-max animate-marquee"
            style={{
              animationPlayState: isHovered ? 'paused' : 'running',
              willChange: 'transform'
            }}
          >
            {marqueeItems.map((item, idx) => {
              const logoName = item.logoName || item.partnerName || item.name || 'Logo';
              const logoUrl = item.logoUrl;
              const isClickable = Boolean(item.websiteUrl);

              const LogoItem = (
                <div className="flex flex-col items-center justify-center space-y-1.5 px-2 py-1 shrink-0 group/partner transition-transform duration-200 hover:scale-105">
                  {/* Logo Container (Approx 45-55px height, 90-110px width) */}
                  <div className="h-[48px] w-[100px] flex items-center justify-center shrink-0">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={logoName}
                        referrerPolicy="no-referrer"
                        className="max-h-[48px] max-w-[100px] object-contain transition-transform duration-200 group-hover/partner:scale-105"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-indigo-600 font-extrabold text-xs">
                        <Globe className="w-5 h-5 shrink-0 mb-0.5" />
                      </div>
                    )}
                  </div>

                  {/* Logo Name Centered Directly Below Logo */}
                  <span className="text-[12px] font-bold text-slate-700 group-hover/partner:text-indigo-700 transition-colors text-center truncate max-w-[120px] leading-tight">
                    {logoName}
                  </span>
                </div>
              );

              if (isClickable) {
                return (
                  <a
                    key={`${item.id || idx}-${idx}`}
                    href={item.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Visit ${logoName}`}
                    className="focus:outline-hidden focus:ring-2 focus:ring-indigo-500 rounded-lg shrink-0"
                  >
                    {LogoItem}
                  </a>
                );
              }

              return (
                <div key={`${item.id || idx}-${idx}`} className="shrink-0">
                  {LogoItem}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
