import React, { useState, useEffect } from 'react';
import {
  Share2,
  Copy,
  Check,
  QrCode,
  Heart,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Smartphone,
  Loader2
} from 'lucide-react';
import QRCode from 'qrcode';

export const VolunteerContributionShareCard = ({ profile }) => {
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isGeneratingQr, setIsGeneratingQr] = useState(true);

  // Authoritative candidate assignment extraction
  const candidate = profile?.candidate || {};
  const candidateId = candidate.id || profile?.assignedCandidateId;
  const candidateName = candidate.name || 'Assigned Candidate';
  const constituency = candidate.constituency || profile?.constituency || 'Constituency';

  // Referral tracking code derived deterministically from authenticated volunteer identity
  const volunteerCode = profile?.shortName || profile?.name?.replace(/\s+/g, '').toLowerCase() || 'volunteer';
  const volunteerId = profile?.id || profile?.email || 'vol';

  // Official public candidate contribution URL
  const publicContributionUrl = candidate.slug
    ? `${window.location.origin}/candidate/${candidate.slug}?ref=${encodeURIComponent(volunteerCode)}&volId=${encodeURIComponent(volunteerId)}`
    : `${window.location.origin}/?candidateId=${encodeURIComponent(candidateId || '')}&ref=${encodeURIComponent(volunteerCode)}`;

  // Generate verified dynamic QR code from the public URL
  useEffect(() => {
    let isMounted = true;
    async function generateCode() {
      try {
        setIsGeneratingQr(true);
        if (publicContributionUrl) {
          const url = await QRCode.toDataURL(publicContributionUrl, {
            width: 240,
            margin: 2,
            color: {
              dark: '#0f172a',
              light: '#ffffff'
            }
          });
          if (isMounted) setQrDataUrl(url);
        }
      } catch (err) {
        console.warn('QR Code generation error:', err);
      } finally {
        if (isMounted) setIsGeneratingQr(false);
      }
    }
    generateCode();
    return () => { isMounted = false; };
  }, [publicContributionUrl]);

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(publicContributionUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Support ${candidateName}'s Official Campaign`,
          text: `Support ${candidateName} for ${constituency}. Make a verified public contribution online:`,
          url: publicContributionUrl
        });
      } catch (_) {}
    } else {
      handleCopyLink();
    }
  };

  if (!candidateId && !candidate.name) {
    return (
      <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
        <h4 className="font-bold text-slate-900 text-sm">No Candidate Assignment</h4>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Your volunteer account is not currently assigned to an active candidate campaign. Official contribution links require an authorized candidate.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 p-5 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-xs">
              <Heart className="w-5 h-5 text-rose-300" />
            </div>
            <div>
              <h3 className="text-sm font-black">Official Candidate Contribution Link & QR</h3>
              <p className="text-[11px] text-blue-200">
                Share with grassroots voters to support {candidateName}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-extrabold rounded-lg flex items-center space-x-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ECI Compliant</span>
          </span>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Scannable Real QR Code Container */}
        <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-200">
          <div className="w-44 h-44 bg-white p-2 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-center">
            {isGeneratingQr ? (
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Official Campaign Contribution QR for ${candidateName}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <QrCode className="w-16 h-16 text-slate-300" />
            )}
          </div>
          <span className="text-[10px] text-slate-500 font-bold mt-2 flex items-center space-x-1">
            <Smartphone className="w-3 h-3 text-emerald-600" />
            <span>Scan to open official contribution page</span>
          </span>
        </div>

        {/* Details & Share Actions */}
        <div className="md:col-span-2 space-y-4">
          <div className="space-y-1">
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider">
              Assigned Campaign
            </div>
            <div className="text-base font-black text-slate-900">
              {candidateName} ({constituency})
            </div>
            <p className="text-xs text-slate-500">
              Contributions made through this link are automatically tracked in the candidate financial ledger and credited with your volunteer outreach attribution ID: <strong className="text-slate-700 font-mono">{volunteerCode}</strong>.
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-700">
              Official Contribution Web Link
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                readOnly
                value={publicContributionUrl}
                className="grow px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-700 select-all"
              />
              <button
                onClick={handleCopyLink}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-colors flex items-center space-x-1.5 shrink-0"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={handleShare}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-xl shadow-xs transition-colors flex items-center space-x-2 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Link with Supporters</span>
            </button>
            <a
              href={publicContributionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Preview Contribution Page</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
