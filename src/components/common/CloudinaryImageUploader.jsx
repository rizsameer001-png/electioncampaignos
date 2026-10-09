import React, { useState, useRef } from 'react';
import {
  Upload,
  Cloud,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  ExternalLink,
  Link,
  Sliders,
  Sparkles,
  Copy,
  Check
} from 'lucide-react';
import { uploadToCloudinary, getOptimizedCloudinaryUrl, getCloudinaryConfig } from '../../services/cloudinaryService.js';

export function CloudinaryImageUploader({
  value,
  currentImageUrl,
  onChange,
  onImageUploaded,
  folder,
  presetFolder,
  aspectRatio = 'banner', // 'banner' (16:9 or 3:1), 'logo' (square or horizontal), 'square'
  label = 'Upload Image via Cloudinary',
  helpText = 'Supports PNG, JPG, WEBP, SVG (Max 10MB). Uploads to Cloudinary CDN.',
  presetOptions = true,
  disabled = false,
  className = ''
}) {
  const activeValue = value !== undefined ? value : currentImageUrl;
  const activeOnChange = onChange || onImageUploaded || (() => {});
  const activeFolder = folder || (presetFolder ? `election_os/${presetFolder}` : 'election_os/media');

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInputValue, setUrlInputValue] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const fileInputRef = useRef(null);

  const cloudinaryConfig = getCloudinaryConfig();

  const handleFileSelect = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPG, WEBP, SVG).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setUploadError('File size exceeds 12MB limit.');
      return;
    }

    setUploadError(null);
    setIsUploading(true);
    setUploadProgress(20);

    try {
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => (prev < 85 ? prev + 15 : prev));
      }, 200);

      const result = await uploadToCloudinary(file, { folder: activeFolder });
      clearInterval(progressInterval);
      setUploadProgress(100);

      if (result.success && result.url) {
        activeOnChange(result.url, result);
      } else {
        throw new Error(result.error || 'Failed to obtain secure image URL');
      }
    } catch (err) {
      console.error('Cloudinary upload error:', err);
      setUploadError(err.message || 'Failed to upload image to Cloudinary.');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled || isUploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled && !isUploading) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    if (urlInputValue.trim()) {
      activeOnChange(urlInputValue.trim(), { isDirectUrl: true });
      setShowUrlInput(false);
      setUrlInputValue('');
    }
  };

  const handleCopyUrl = () => {
    if (activeValue) {
      navigator.clipboard.writeText(activeValue);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const isCloudinaryUrl = activeValue && (activeValue.includes('cloudinary.com') || activeValue.includes('res.cloudinary.com'));

  return (
    <div className={`space-y-2.5 ${className}`}>
      {/* Label and Actions */}
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold text-slate-800 flex items-center space-x-1.5">
          <Cloud className="w-4 h-4 text-blue-600" />
          <span>{label}</span>
        </label>
        
        <div className="flex items-center space-x-2 text-[11px]">
          <button
            type="button"
            onClick={() => setShowUrlInput(!showUrlInput)}
            className="text-blue-600 hover:text-blue-800 font-semibold flex items-center space-x-1 hover:underline cursor-pointer"
          >
            <Link className="w-3 h-3" />
            <span>{showUrlInput ? 'Hide URL' : 'Paste Direct URL'}</span>
          </button>
          
          {activeValue && (
            <button
              type="button"
              onClick={() => activeOnChange('', null)}
              className="text-rose-600 hover:text-rose-800 font-semibold flex items-center space-x-1 hover:underline cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Remove</span>
            </button>
          )}
        </div>
      </div>

      {/* Direct URL Input Mode */}
      {showUrlInput && (
        <form onSubmit={handleUrlSubmit} className="flex gap-2 animate-in fade-in duration-150">
          <input
            type="url"
            placeholder="https://res.cloudinary.com/... or https://..."
            value={urlInputValue}
            onChange={(e) => setUrlInputValue(e.target.value)}
            className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-hidden"
          />
          <button
            type="submit"
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            Apply URL
          </button>
        </form>
      )}

      {/* Main Image Uploader Container */}
      {!activeValue ? (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-2xl p-5 text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[140px] ${
            isDragOver
              ? 'border-blue-500 bg-blue-50/80 scale-[1.01]'
              : 'border-slate-300 bg-slate-50/60 hover:bg-blue-50/30 hover:border-blue-400'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
            className="hidden"
            onChange={(e) => handleFileSelect(e.target.files?.[0])}
            disabled={disabled || isUploading}
          />

          {isUploading ? (
            <div className="w-full max-w-xs space-y-3 py-2">
              <div className="flex items-center justify-center space-x-2 text-blue-600 font-bold text-xs">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Uploading to Cloudinary CDN...</span>
              </div>
              <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 h-full transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-500">Optimizing & distributing across CDN edge</p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="w-10 h-10 mx-auto rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shadow-xs">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Click to select file or drag & drop here
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">{helpText}</p>
              </div>
              <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-white rounded-full border border-slate-200 shadow-2xs text-[10px] font-semibold text-slate-600">
                <Cloud className="w-3 h-3 text-blue-500" />
                <span>Cloudinary Cloud: <strong className="text-slate-800">{cloudinaryConfig.cloudName || 'Configured'}</strong></span>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Image Preview & Management Card */
        <div className="relative bg-white border border-slate-200 rounded-2xl p-3 shadow-xs space-y-3">
          <div className="relative rounded-xl overflow-hidden bg-slate-900/90 border border-slate-200 max-h-56 flex items-center justify-center group">
            <img
              src={activeValue}
              alt="Uploaded Asset"
              className={`w-full object-contain max-h-52 rounded-lg transition-transform duration-300 ${
                aspectRatio === 'logo' ? 'max-h-28 p-2' : 'max-h-52'
              }`}
            />
            
            {/* Top Badges */}
            <div className="absolute top-2 left-2 flex items-center space-x-1.5">
              {isCloudinaryUrl ? (
                <span className="px-2.5 py-1 bg-blue-600/90 text-white rounded-full text-[10px] font-extrabold flex items-center space-x-1 backdrop-blur-md shadow-xs">
                  <Cloud className="w-3 h-3" />
                  <span>Cloudinary CDN</span>
                </span>
              ) : (
                <span className="px-2.5 py-1 bg-slate-800/90 text-white rounded-full text-[10px] font-semibold flex items-center space-x-1 backdrop-blur-md">
                  <Link className="w-3 h-3" />
                  <span>External Image</span>
                </span>
              )}
            </div>

            {/* Hover Action Overlay */}
            <div className="absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-2xs">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-white text-slate-900 rounded-lg font-bold text-xs shadow-md hover:bg-slate-100 transition-colors flex items-center space-x-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Replace</span>
              </button>
              <a
                href={activeValue}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 bg-white/90 text-slate-800 hover:text-slate-950 rounded-lg shadow-md hover:bg-white transition-colors"
                title="Open full image in new tab"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="p-1.5 bg-white/90 text-slate-800 hover:text-slate-950 rounded-lg shadow-md hover:bg-white transition-colors"
                title="Copy Image URL"
              >
                {copiedUrl ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
            className="hidden"
            onChange={(e) => handleFileSelect(e.target.files?.[0])}
            disabled={disabled || isUploading}
          />

          {/* Quick URL and Actions Strip */}
          <div className="flex items-center justify-between text-[11px] pt-1">
            <div className="truncate max-w-[280px] sm:max-w-md font-mono text-slate-500 bg-slate-50 px-2 py-1 rounded-md border border-slate-200">
              {activeValue}
            </div>
            <div className="flex items-center space-x-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="text-slate-600 hover:text-blue-600 font-semibold flex items-center space-x-1 cursor-pointer"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-600 font-bold">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy URL</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error alert */}
      {uploadError && (
        <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}
    </div>
  );
}
export default CloudinaryImageUploader;
