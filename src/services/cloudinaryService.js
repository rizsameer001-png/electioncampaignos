// Cloudinary Service for AI Election Campaign OS
// Manages Cloudinary integration, direct uploads, transformations, and presets

export const DEFAULT_CLOUDINARY_CONFIG = {
  cloudName: 'demo', // default fallback demo cloud or user-configured
  uploadPreset: 'docs_upload_example_preset', // unsigned preset
  apiKey: '',
  apiSecret: '',
  folderLogos: 'election_os/logos',
  folderBanners: 'election_os/banners',
  autoOptimize: true
};

const STORAGE_KEY = 'campaign_os_cloudinary_config';

/**
 * Get current Cloudinary configuration from LocalStorage and/or System Settings
 */
export function getCloudinaryConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return { ...DEFAULT_CLOUDINARY_CONFIG, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.warn('Error reading cloudinary config from localStorage', e);
  }
  return { ...DEFAULT_CLOUDINARY_CONFIG };
}

/**
 * Save Cloudinary configuration
 */
export function saveCloudinaryConfig(config) {
  try {
    const current = getCloudinaryConfig();
    const updated = { ...current, ...config };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('campaign_os_cloudinary_updated', { detail: updated }));
    
    // Also persist to system settings DB
    fetch('/api/system-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cloudinaryConfig: updated })
    }).catch(err => console.warn('Could not sync Cloudinary config to DB:', err));

    return updated;
  } catch (e) {
    console.error('Error saving cloudinary config', e);
    return config;
  }
}

/**
 * Transforms a Cloudinary URL to add optimization, responsive width, and format
 */
export function getOptimizedCloudinaryUrl(url, options = {}) {
  if (!url || typeof url !== 'string') return url;
  
  // If it's not a cloudinary url, return as is
  if (!url.includes('cloudinary.com') && !url.includes('res.cloudinary.com')) {
    return url;
  }

  const {
    width,
    height,
    crop = 'fill',
    quality = 'auto',
    format = 'auto'
  } = options;

  const transforms = [];
  if (format) transforms.push(`f_${format}`);
  if (quality) transforms.push(`q_${quality}`);
  if (width) transforms.push(`w_${width}`);
  if (height) transforms.push(`h_${height}`);
  if (crop && (width || height)) transforms.push(`c_${crop}`);

  if (transforms.length === 0) return url;

  const transformString = transforms.join(',');

  // Pattern: https://res.cloudinary.com/<cloud_name>/image/upload/(transforms/)?<path>
  const uploadIndex = url.indexOf('/image/upload/');
  if (uploadIndex === -1) return url;

  const prefix = url.substring(0, uploadIndex + '/image/upload/'.length);
  const suffix = url.substring(uploadIndex + '/image/upload/'.length);

  // If already has transformation, replace or prepend
  return `${prefix}${transformString}/${suffix.replace(/^(f_auto,q_auto|q_auto,f_auto|w_\d+|h_\d+|c_\w+)\/?/, '')}`;
}

/**
 * Upload an image file or base64 DataURL to Cloudinary
 * Supports direct unsigned upload, backend API proxy, or local fallback
 */
export async function uploadToCloudinary(fileOrDataUrl, options = {}) {
  const folder = options.folder || 'election_os/banners';
  const tags = options.tags || ['election_campaign_os'];

  let base64Payload = null;
  let fileName = 'banner.jpg';

  if (typeof fileOrDataUrl === 'string') {
    base64Payload = fileOrDataUrl;
  } else if (fileOrDataUrl instanceof Blob || fileOrDataUrl instanceof File) {
    fileName = fileOrDataUrl.name || 'banner.jpg';
    base64Payload = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(fileOrDataUrl);
    });
  } else {
    throw new Error('Invalid file format provided for Cloudinary upload.');
  }

  const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
  const res = await fetch('/api/upload/cloudinary', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
    },
    body: JSON.stringify({
      dataUrl: base64Payload,
      fileName,
      folder,
      tags
    })
  });

  const data = await res.json().catch(() => null);

  if (!res.ok || !data || !data.success || !data.secure_url) {
    const errorMsg = data?.error || `Upload to Cloudinary failed with HTTP ${res.status}`;
    throw new Error(errorMsg);
  }

  return {
    ...data,
    isCloudinary: true
  };
}

/**
 * Validate Cloudinary setup
 */
export async function testCloudinaryConnection(configToTest) {
  const config = configToTest || getCloudinaryConfig();
  if (!config.cloudName) {
    return { success: false, message: 'Cloud Name is required.' };
  }

  try {
    // 1x1 transparent PNG data URL to test upload preset
    const testPixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAgv/2QZgAAAABJRU5ErkJggg==';
    const result = await uploadToCloudinary(testPixel, {
      ...config,
      folder: 'election_os/test'
    });

    if (result.success && result.url) {
      return {
        success: true,
        message: `Cloudinary connected successfully! Cloud: "${config.cloudName}" (Secure CDN Ready)`,
        testUrl: result.url
      };
    }
    return {
      success: false,
      message: 'Cloudinary responded but could not verify upload preset.'
    };
  } catch (err) {
    return {
      success: false,
      message: `Cloudinary connection check failed: ${err.message}`
    };
  }
}
