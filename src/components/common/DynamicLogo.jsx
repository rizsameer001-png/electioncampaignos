import React from 'react';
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

export const DynamicLogo = ({ logoIcon, logoUrl, brandName, tagline, size = 'md', className = '', dark = false }) => {
  const iconSize = size === 'lg' ? 'w-6 h-6' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const boxSize = size === 'lg' ? 'w-10 h-10' : size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  const textSize = size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-base sm:text-lg';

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

  return (
    <div className={`flex items-center space-x-2.5 ${className}`}>
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={brandName || 'Logo'}
          className={`${boxSize} rounded-lg object-cover shadow-xs border ${dark ? 'border-slate-700' : 'border-slate-200'}`}
          onError={(e) => {
            // fallback if image fails to load
            e.target.style.display = 'none';
          }}
        />
      ) : (
        <div className={`${boxSize} rounded-lg bg-gradient-to-tr from-blue-600 to-blue-500 flex items-center justify-center text-white shadow-xs shrink-0`}>
          {renderIcon(logoIcon)}
        </div>
      )}
      <div className="leading-tight">
        <span className={`font-extrabold ${textSize} ${dark ? 'text-white' : 'text-slate-900'} tracking-tight block`}>
          {brandName || 'AI Election Campaign'}
        </span>
        {tagline && (
          <span className={`text-[10px] font-semibold ${dark ? 'text-slate-400' : 'text-slate-500'} block tracking-tight`}>
            {tagline}
          </span>
        )}
      </div>
    </div>
  );
};
