import React, { useState, useRef } from 'react';
import { Upload, CheckCircle2, Image as ImageIcon, Sparkles, AlertCircle, RefreshCw, Smartphone, Laptop, Eye, HelpCircle } from 'lucide-react';
import { uploadToCloudinary } from '../../services/cloudinaryService.js';
import { ECI_FREE_SYMBOLS } from '../../data/eciSymbols.js';

/**
 * SymbolUploadPicker
 * Allows selecting an official Election Commission-assigned free symbol or
 * uploading a custom candidate election symbol / party logo from Laptop / Mobile via Cloudinary.
 */
export default function SymbolUploadPicker({
  symbolName = '',
  symbolUrl = '',
  isIndependent = true,
  partyName = '',
  onSymbolChange,
  showECIPool = true,
  allowCustomUpload = true,
  compact = false,
  label = 'Election Symbol & Logo Allocation'
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState(null);
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileUpload = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPG, SVG, WEBP).');
      return;
    }

    setUploading(true);
    setUploadError(null);
    setUploadSuccessMsg(null);

    try {
      const res = await uploadToCloudinary(file, {
        folder: 'election_os/candidate_symbols',
        tags: ['candidate_symbol', isIndependent ? 'independent' : 'party_symbol']
      });

      if (res && res.url) {
        const secureUrl = res.secure_url || res.url;
        setUploadSuccessMsg('Uploaded to Cloudinary CDN successfully!');
        
        // Auto-derive clean symbol name from filename if none exists
        let derivedName = symbolName;
        if (!derivedName || derivedName === 'Free Symbol' || derivedName === 'Party Symbol') {
          const rawName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
          derivedName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
        }

        if (onSymbolChange) {
          onSymbolChange({
            symbolName: derivedName || 'Allocated Symbol',
            symbolUrl: secureUrl,
            isCloudinary: Boolean(res.isCloudinary || secureUrl.includes('cloudinary'))
          });
        }
      } else {
        throw new Error('Could not obtain image URL from upload.');
      }
    } catch (err) {
      console.error('Symbol upload failed:', err);
      setUploadError(err.message || 'Image upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleSelectECISymbol = (item) => {
    if (onSymbolChange) {
      onSymbolChange({
        symbolName: item.name,
        symbolUrl: item.symbolUrl,
        isCloudinary: false
      });
    }
    setUploadSuccessMsg(`Assigned ECI Free Symbol: ${item.name}`);
    setShowCatalogModal(false);
  };

  return (
    <div className={`space-y-3 ${compact ? 'text-xs' : 'text-sm'}`}>
      <div className="flex items-center justify-between">
        <label className="font-extrabold text-slate-800 flex items-center space-x-1.5">
          <ImageIcon className="w-4 h-4 text-blue-600" />
          <span>{label}</span>
        </label>
        {isIndependent && (
          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded text-[10px] font-extrabold tracking-wide">
            ECI Free Symbol Pool Active
          </span>
        )}
      </div>

      {/* Active Selection / Preview Card */}
      <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="relative w-14 h-14 rounded-xl bg-slate-50 border-2 border-dashed border-slate-300 p-1 flex items-center justify-center shrink-0 overflow-hidden group">
              {symbolUrl ? (
                <img
                  src={symbolUrl}
                  alt={symbolName || 'Symbol'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-lg bg-white"
                />
              ) : (
                <span className="text-2xl">🗳️</span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center space-x-2">
                <h4 className="font-black text-slate-900 text-sm truncate">
                  {symbolName || (isIndependent ? 'No ECI Symbol Assigned' : 'Party Official Symbol')}
                </h4>
              </div>
              <p className="text-[11px] text-slate-500 truncate">
                {isIndependent ? 'Independent Candidate Allocation' : `Official Party Banner: ${partyName || 'Registered Party'}`}
              </p>
              {symbolUrl ? (
                <p className="text-[10px] text-emerald-600 font-bold flex items-center space-x-1 mt-0.5 truncate">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                  <span className="truncate">{symbolUrl.includes('cloudinary') ? 'Stored on Cloudinary CDN' : 'ECI Symbol Link Ready'}</span>
                </p>
              ) : (
                <p className="text-[10px] text-amber-600 font-bold flex items-center space-x-1 mt-0.5">
                  <AlertCircle className="w-3 h-3 text-amber-500 shrink-0" />
                  <span>Symbol assignment pending Election Commission / Admin approval</span>
                </p>
              )}
            </div>
          </div>

          {/* Quick Actions (Upload / Catalog) */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-start sm:justify-end">
            {allowCustomUpload && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-lg font-extrabold text-xs transition-colors flex items-center space-x-1.5 shadow-xs cursor-pointer disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span className="hidden xs:inline">Upload from Device</span>
                    <span className="xs:hidden">Upload</span>
                  </>
                )}
              </button>
            )}

            {showECIPool && (
              <button
                type="button"
                onClick={() => setShowCatalogModal(true)}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg font-extrabold text-xs transition-colors flex items-center space-x-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>ECI Free Symbols ({ECI_FREE_SYMBOLS.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Hidden File Input for Device/Mobile Upload */}
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFileUpload(e.target.files[0]);
            }
          }}
        />

        {/* Drag and Drop Zone / Mobile helper */}
        {allowCustomUpload && !compact && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleFileUpload(e.dataTransfer.files[0]);
              }
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border border-dashed rounded-xl p-2.5 text-center transition-all cursor-pointer ${
              isDragOver ? 'border-blue-500 bg-blue-50/60' : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70'
            }`}
          >
            <div className="flex items-center justify-center space-x-2 text-slate-500 text-xs">
              <Laptop className="w-3.5 h-3.5 text-slate-400" />
              <Smartphone className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-semibold">Drag & drop or tap to upload election symbol / logo from Laptop or Mobile (PNG, JPG, SVG)</span>
            </div>
          </div>
        )}

        {/* Feedback Alerts */}
        {uploadError && (
          <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center space-x-1.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadSuccessMsg && (
          <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-xs flex items-center space-x-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
            <span>{uploadSuccessMsg}</span>
          </div>
        )}

        {/* Manual Symbol Name & Direct URL inputs for precision */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-100">
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
              Election Symbol Name *
            </label>
            <input
              type="text"
              value={symbolName}
              onChange={(e) => {
                if (onSymbolChange) {
                  onSymbolChange({
                    symbolName: e.target.value,
                    symbolUrl: symbolUrl
                  });
                }
              }}
              placeholder="e.g. Gas Cylinder / Torch / Hand / Broom"
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
              Symbol CDN / Cloudinary URL
            </label>
            <input
              type="url"
              value={symbolUrl}
              onChange={(e) => {
                if (onSymbolChange) {
                  onSymbolChange({
                    symbolName: symbolName,
                    symbolUrl: e.target.value
                  });
                }
              }}
              placeholder="https://res.cloudinary.com/... or public image URL"
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* ECI Free Symbols Modal Catalog */}
      {showCatalogModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-4 bg-emerald-800 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-emerald-300" />
                <div>
                  <h3 className="font-black text-sm">Election Commission of India (ECI) Free Symbols Pool</h3>
                  <p className="text-[11px] text-emerald-200 font-medium">Select an authorized free symbol for Independent Contenders</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCatalogModal(false)}
                className="w-7 h-7 rounded-full bg-emerald-900/50 hover:bg-emerald-900 text-emerald-100 flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Catalog Grid */}
            <div className="p-4 overflow-y-auto flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50">
              {ECI_FREE_SYMBOLS.map((item) => {
                const isSelected = symbolName === item.name || symbolUrl === item.symbolUrl;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectECISymbol(item)}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col items-center justify-between space-y-2 cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50 border-2 border-emerald-600 shadow-md ring-2 ring-emerald-400'
                        : 'bg-white border-slate-200 hover:border-emerald-400 hover:shadow-xs'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-lg bg-slate-50 border border-slate-200 p-1 flex items-center justify-center overflow-hidden">
                      <img
                        src={item.symbolUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="text-center w-full">
                      <p className="font-black text-slate-800 text-xs truncate">{item.name}</p>
                      <span className="text-[10px] text-slate-400 block truncate">{item.category}</span>
                    </div>
                    {isSelected ? (
                      <span className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[9px] font-extrabold flex items-center space-x-1">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>Selected</span>
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-700 font-bold group-hover:underline">Assign</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium text-[11px]">
                Official pool updated per ECI notification. Custom symbol upload also supported.
              </span>
              <button
                type="button"
                onClick={() => setShowCatalogModal(false)}
                className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 font-bold text-slate-800 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
