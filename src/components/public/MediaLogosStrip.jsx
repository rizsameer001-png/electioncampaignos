import React, { useState, useEffect } from 'react';
import { Globe } from 'lucide-react';

export function MediaLogosStrip() {
  const [isHovered, setIsHovered] = useState(false);
  const [mediaLogos, setMediaLogos] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const fetchPublicLogos = async () => {
    try {
      const res = await fetch('/api/public/media-logos');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setMediaLogos(json.data);
        }
      }
    } catch (e) {
      console.warn('Error fetching public media logos:', e);
    } finally {
      setLoaded(true);
    }
  };

  useEffect(() => {
    fetchPublicLogos();
    const handleUpdate = () => fetchPublicLogos();
    window.addEventListener('campaign_os_media_logos_updated', handleUpdate);
    return () => window.removeEventListener('campaign_os_media_logos_updated', handleUpdate);
  }, []);

  // Filter active logos defensively
  const activeLogos = mediaLogos
    .filter(m => m.isActive !== false)
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  if (!loaded) return null;
  if (activeLogos.length === 0) return null;

  // Duplicate array if short so continuous marquee scrolling is seamless across wide viewports
  let marqueeItems = activeLogos;
  if (marqueeItems.length > 0 && marqueeItems.length < 6) {
    marqueeItems = [...activeLogos, ...activeLogos, ...activeLogos, ...activeLogos];
  } else if (marqueeItems.length >= 6) {
    marqueeItems = [...activeLogos, ...activeLogos];
  }

  return (
    <section
      id="media-logos-strip"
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
            {marqueeItems.map((partner, idx) => {
              const partnerName = partner.partnerName || 'Partner';
              const logoUrl = partner.partnerLogoUrl;
              const isClickable = Boolean(partner.websiteUrl);

              const PartnerItem = (
                <div className="flex flex-col items-center justify-center space-y-1.5 px-2 py-1 shrink-0 group/partner transition-transform duration-200 hover:scale-105">
                  {/* Logo Container (Approx 45-55px height, 90-110px width) */}
                  <div className="h-[48px] w-[100px] flex items-center justify-center shrink-0">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={partnerName}
                        referrerPolicy="no-referrer"
                        className="max-h-[48px] max-w-[100px] object-contain transition-transform duration-200 group-hover/partner:scale-105"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-indigo-600 font-extrabold text-xs">
                        <Globe className="w-5 h-5 shrink-0 mb-0.5" />
                      </div>
                    )}
                  </div>

                  {/* Partner Name Centered Directly Below Logo */}
                  <span className="text-[12px] font-bold text-slate-700 group-hover/partner:text-indigo-700 transition-colors text-center truncate max-w-[120px] leading-tight">
                    {partnerName}
                  </span>
                </div>
              );

              if (isClickable) {
                return (
                  <a
                    key={`${partner.id || idx}-${idx}`}
                    href={partner.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Visit ${partnerName}`}
                    className="focus:outline-hidden focus:ring-2 focus:ring-indigo-500 rounded-lg shrink-0"
                  >
                    {PartnerItem}
                  </a>
                );
              }

              return (
                <div key={`${partner.id || idx}-${idx}`} className="shrink-0">
                  {PartnerItem}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
