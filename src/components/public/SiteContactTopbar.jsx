import React from 'react';
import {
  Phone,
  Mail,
  Calendar,
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  Linkedin
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export function SiteContactTopbar({ branding: propBranding, onOpenElectionCalendar }) {
  const { platformBranding: contextBranding } = useAuth();
  const branding = propBranding || contextBranding;

  if (!branding || branding.showTopbar === false) {
    return null;
  }

  const phone = branding.phone || '';
  const email = branding.email || '';
  const showPhone = branding.showPhone !== false && phone.trim() !== '';
  const showEmail = branding.showEmail !== false && email.trim() !== '';
  const showElectionCalendar = branding.showElectionCalendar !== false && Boolean(onOpenElectionCalendar);

  const social = branding.socialLinks || {};
  const facebookUrl = social.facebook || '';
  const instagramUrl = social.instagram || '';
  const twitterUrl = social.twitter || social.x || '';
  const youtubeUrl = social.youtube || '';
  const linkedinUrl = social.linkedin || '';

  const showFacebook = branding.showFacebook !== false && facebookUrl.trim() !== '';
  const showInstagram = branding.showInstagram !== false && instagramUrl.trim() !== '';
  const showTwitter = branding.showTwitter !== false && twitterUrl.trim() !== '';
  const showYoutube = branding.showYoutube !== false && youtubeUrl.trim() !== '';
  const showLinkedin = branding.showLinkedin !== false && linkedinUrl.trim() !== '';

  const hasAnySocial = showFacebook || showInstagram || showTwitter || showYoutube || showLinkedin;

  // If both contact info, calendar and social channels are not shown, do not render empty topbar
  if (!showPhone && !showEmail && !showElectionCalendar && !hasAnySocial) {
    return null;
  }

  const cleanPhone = showPhone ? phone.replace(/[^0-9+]/g, '') : '';

  return (
    <div
      className="bg-slate-900 text-slate-200 border-b border-slate-800 text-[11px] sm:text-xs tracking-tight relative z-50 select-none"
      role="region"
      aria-label="Official Campaign Contact and Social Channels"
    >
      <div className="w-full max-w-[96rem] mx-auto px-3 sm:px-6 lg:px-8 py-1 sm:py-1.5 flex flex-wrap items-center justify-between gap-2 min-h-[32px]">
        {/* Left: Contact Info (Phone & Email) + Election Calendar Shortcut */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 text-slate-300">
          {showPhone && (
            <a
              href={`tel:${cleanPhone}`}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors group cursor-pointer"
              title={`Call support helpline: ${phone}`}
            >
              <Phone className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-400 group-hover:scale-110 transition-transform" />
              <span className="hidden xs:inline text-slate-400 font-medium">Phone:</span>
              <span className="font-semibold text-slate-100">{phone}</span>
            </a>
          )}

          {showPhone && showEmail && (
            <span className="hidden sm:inline text-slate-600 select-none">|</span>
          )}

          {showEmail && (
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors group cursor-pointer"
              title={`Send email: ${email}`}
            >
              <Mail className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 group-hover:scale-110 transition-transform" />
              <span className="hidden xs:inline text-slate-400 font-medium">Email:</span>
              <span className="font-semibold text-slate-100">{email}</span>
            </a>
          )}

          {/* Election Calendar shortcut immediately after Email */}
          {showElectionCalendar && (
            <>
              {(showPhone || showEmail) && (
                <span className="hidden sm:inline text-slate-600 select-none">|</span>
              )}
              <button
                type="button"
                onClick={onOpenElectionCalendar}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-900/60 hover:bg-blue-800 text-blue-200 hover:text-white border border-blue-700/50 transition-all group cursor-pointer font-semibold shadow-2xs"
                title="View Public Election Calendar & Phase Schedules"
                aria-label="Public Election Calendar"
              >
                <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-400 group-hover:scale-110 transition-transform" />
                <span>Election Calendar</span>
              </button>
            </>
          )}
        </div>

        {/* Right: Social Media Links from Brand Identity & Contact Metadata */}
        {hasAnySocial && (
          <div className="flex items-center gap-2 sm:gap-3 text-slate-400 ml-auto">
            <span className="hidden md:inline text-[10px] uppercase font-bold tracking-wider text-slate-400 mr-1">
              Connect:
            </span>

            {showFacebook && (
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
                aria-label="Official Facebook Page"
                title="Facebook"
              >
                <Facebook className="w-3.5 h-3.5" />
              </a>
            )}

            {showInstagram && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 rounded-md text-slate-300 hover:text-pink-400 hover:bg-slate-800 transition-all cursor-pointer"
                aria-label="Official Instagram Account"
                title="Instagram"
              >
                <Instagram className="w-3.5 h-3.5" />
              </a>
            )}

            {showTwitter && (
              <a
                href={twitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 rounded-md text-slate-300 hover:text-sky-400 hover:bg-slate-800 transition-all cursor-pointer"
                aria-label="Official X / Twitter Account"
                title="X / Twitter"
              >
                <Twitter className="w-3.5 h-3.5" />
              </a>
            )}

            {showYoutube && (
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 rounded-md text-slate-300 hover:text-red-400 hover:bg-slate-800 transition-all cursor-pointer"
                aria-label="Official YouTube Channel"
                title="YouTube"
              >
                <Youtube className="w-3.5 h-3.5" />
              </a>
            )}

            {showLinkedin && (
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 rounded-md text-slate-300 hover:text-blue-400 hover:bg-slate-800 transition-all cursor-pointer"
                aria-label="Official LinkedIn Profile"
                title="LinkedIn"
              >
                <Linkedin className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
