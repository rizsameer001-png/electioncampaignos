import React, { useState, useEffect } from 'react';
import {
  Vote,
  Sparkles,
  Shield,
  Award,
  Flag,
  Globe,
  Zap,
  Crown,
  Target
} from 'lucide-react';
import { getOptimizedCloudinaryUrl } from '../../services/cloudinaryService.js';

export const DynamicLogo = ({
  logoIcon,
  logoUrl,
  navbarLogoUrl,
  footerLogoUrl,
  brandName = 'AI Campaign OS',
  tagline = 'Empowering Leader',
  size = 'md',
  className = '',
  dark = false,
  isFooter = false,
  layout, // 'horizontal' | 'vertical' (auto-vertical if isFooter)
  showLogo = true,
  showText = true,
  showBrandName = true,
  showTagline = true,
  imageContainerClassName = ''
}) => {
  const [imageError, setImageError] = useState(false);

  // Determine active logo url based on context
  const activeLogoUrl = isFooter
    ? (footerLogoUrl || logoUrl)
    : (navbarLogoUrl || logoUrl);

  useEffect(() => {
    setImageError(false);
  }, [activeLogoUrl]);

  const isNav = size === 'nav' || size === 'w-44-h-14' || size === 'w-48-h-16' || size === 'w-48-h-20' || size === 'nav-lg';
  const isFooterSize = isFooter || size === 'footer' || size === 'w-36-h-12' || size === '32x15' || size === 'w-32-h-15';
  const isVertical = layout === 'vertical' || (layout === undefined && isFooter);

  const optimizedLogoUrl = activeLogoUrl
    ? getOptimizedCloudinaryUrl(activeLogoUrl, {
        width: isNav ? 352 : isFooterSize ? 288 : size === 'xl' ? 240 : size === 'lg' ? 180 : size === 'sm' ? 80 : 120,
        height: isNav ? 112 : isFooterSize ? 96 : undefined,
        crop: 'limit',
        format: 'auto',
        quality: 'auto'
      })
    : null;

  // Box and icon dimensions
  // For Navbar: w-44 h-14 (176px by 56px) - completely borderless, unpadded, unrounded for pure premium brand look
  // For Footer: w-36 h-12 (144px by 48px)
  const getBoxSize = () => {
    if (imageContainerClassName) return imageContainerClassName;
    if (isNav) return 'w-44 h-14';
    if (isFooterSize) return 'w-36 h-12';
    if (size === 'xl') return 'w-20 h-20';
    if (size === 'lg') return 'w-44 h-14';
    if (size === 'sm') return 'w-8 h-8';
    return 'w-12 h-12';
  };

  const getIconSize = () => {
    if (isFooterSize) return 'w-6 h-6';
    if (isNav || size === 'lg') return 'w-8 h-8';
    if (size === 'xl') return 'w-10 h-10';
    if (size === 'sm') return 'w-4 h-4';
    return 'w-6 h-6';
  };

  const boxSize = getBoxSize();
  const iconSize = getIconSize();
  const textSize = isNav || size === 'xl'
    ? 'text-lg sm:text-xl'
    : isFooterSize
    ? 'text-sm sm:text-base'
    : size === 'lg'
    ? 'text-base sm:text-lg'
    : size === 'sm'
    ? 'text-xs'
    : 'text-sm sm:text-base';

  const renderIcon = (name) => {
    switch (name) {
      case 'Sparkles': return <Sparkles className={iconSize} />;
      case 'Shield': return <Shield className={iconSize} />;
      case 'Award': return <Award className={iconSize} />;
      case 'Flag': return <Flag className={iconSize} />;
      case 'Globe': return <Globe className={iconSize} />;
      case 'Zap': return <Zap className={iconSize} />;
      case 'Crown': return <Crown className={iconSize} />;
      case 'Target': return <Target className={iconSize} />;
      case 'Vote':
      default:
        return <Vote className={iconSize} />;
    }
  };

  const hasTextToDisplay = showText && (showBrandName || showTagline);

  return (
    <div className={`${isVertical ? 'flex flex-col items-start space-y-2' : 'flex items-center space-x-3'} ${className}`}>
      {/* 1. FIRST: LOGO (IMAGE OR ICON BOX) */}
      {showLogo && (
        <>
          {optimizedLogoUrl && !imageError ? (
            isNav ? (
              /* Premium Navbar Logo: w-44 h-14, no rounded classes, no background, no border, no padding */
              <div className={`${boxSize} shrink-0 flex items-center justify-start bg-transparent border-0 p-0 shadow-none overflow-hidden transition-all`}>
                <img
                  src={optimizedLogoUrl}
                  alt={brandName || 'AI Campaign OS'}
                  className="w-full h-full object-contain object-left"
                  onError={() => setImageError(true)}
                />
              </div>
            ) : (
              <div className={`${boxSize} rounded-xl overflow-hidden shrink-0 flex items-center justify-center p-1.5 transition-all ${
                dark ? (isFooter ? 'bg-white/95 border border-white/60 shadow-md backdrop-blur-md' : 'bg-slate-800/80 border border-slate-700/80') : 'bg-white/90 border border-slate-200/80 shadow-2xs'
              }`}>
                <img
                  src={optimizedLogoUrl}
                  alt={brandName || 'AI Campaign OS'}
                  className="w-full h-full object-contain rounded-lg"
                  onError={() => setImageError(true)}
                />
              </div>
            )
          ) : (
            isNav ? (
              <div className="w-14 h-14 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-amber-500 flex items-center justify-center text-white shadow-xs shrink-0">
                {renderIcon(logoIcon)}
              </div>
            ) : (
              <div className={`${isFooterSize ? 'w-14 h-14' : boxSize} rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-amber-500 flex items-center justify-center text-white shadow-xs shrink-0`}>
                {renderIcon(logoIcon)}
              </div>
            )
          )}
        </>
      )}
      
      {/* 2. BELOW/BESIDE: TEXT (Platform Brand Name & Brand Tagline / Subtitle) */}
      {hasTextToDisplay && (
        <div className={`leading-snug ${isVertical ? 'pt-0.5' : ''}`}>
          {showBrandName && (
            <span className={`font-black ${textSize} ${dark ? 'text-white' : 'text-slate-900'} tracking-tight block`}>
              {brandName || 'AI Campaign OS'}
            </span>
          )}
          {showTagline && tagline && (
            <span className={`text-[11px] sm:text-[12px] font-bold ${dark ? (isFooter ? 'text-blue-100/90' : 'text-slate-400') : 'text-slate-500'} block tracking-tight leading-tight mt-0.5`}>
              {tagline}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
