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

function resolveClientAuthToken(explicitToken) {
  if (explicitToken) return explicitToken;
  try {
    return (
      localStorage.getItem('campaign_os_token') ||
      localStorage.getItem('auth_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('campaign_os_auth_token') ||
      ''
    );
  } catch (_) {
    return '';
  }
}

export async function getMediaConfigStatus(token) {
  const authToken = resolveClientAuthToken(token);
  const res = await fetch('/api/media/config-status', {
    headers: {
      Accept: 'application/json',
      ...(authToken ? { Authorization: authToken.startsWith('Bearer ') ? authToken : `Bearer ${authToken}` } : {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    const err = new Error(data.error || `Failed to check media configuration (${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export function validateFieldActivityEvidenceFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }
  const name = String(file.name || '').toLowerCase();
  const mime = String(file.type || '').toLowerCase();
  const isPdf = mime === 'application/pdf' || name.endsWith('.pdf');
  const allowedImageMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const allowedImageExts = ['.jpg', '.jpeg', '.png', '.webp'];
  const isImage = allowedImageMimes.includes(mime) || allowedImageExts.some((ext) => name.endsWith(ext));

  if (!isPdf && !isImage) {
    return {
      valid: false,
      error: `Unsupported file type "${file.name}". Allowed: JPG, JPEG, PNG, WEBP, or PDF.`
    };
  }

  const maxBytes = isPdf ? 15 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: isPdf
        ? `PDF "${file.name}" exceeds the 15 MB maximum file size.`
        : `Image "${file.name}" exceeds the 10 MB maximum file size.`
    };
  }

  return { valid: true, resourceType: isPdf ? 'raw' : 'image', isPdf };
}

export async function signTaskEvidenceUpload(taskId, resourceType = 'image', originalFilename = 'evidence.jpg', token, taskSource) {
  const authToken = resolveClientAuthToken(token);
  const body = { taskId, resourceType, originalFilename };
  if (taskSource) {
    body.taskSource = taskSource;
  }
  const res = await fetch('/api/media/sign', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: authToken.startsWith('Bearer ') ? authToken : `Bearer ${authToken}` } : {})
    },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    const err = new Error(data.error || 'Failed to generate secure upload signature');
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function signFieldActivityEvidenceUpload({ resourceType = 'image', originalFilename = 'field_evidence.jpg' } = {}, token) {
  const authToken = resolveClientAuthToken(token);
  const res = await fetch('/api/media/sign', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: authToken.startsWith('Bearer ') ? authToken : `Bearer ${authToken}` } : {})
    },
    body: JSON.stringify({
      scope: 'field_activity',
      resourceType,
      originalFilename
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    const err = new Error(data.error || 'Failed to generate secure field activity upload signature');
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function completeTaskEvidenceUpload(completionPayload, token) {
  const authToken = resolveClientAuthToken(token);
  const res = await fetch('/api/media/complete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: authToken.startsWith('Bearer ') ? authToken : `Bearer ${authToken}` } : {})
    },
    body: JSON.stringify(completionPayload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    const err = new Error(data.error || 'Failed to complete evidence verification');
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data.evidence;
}

export async function uploadAndVerifyTaskEvidence(taskId, file, onProgress, token, taskSource) {
  if (!file) throw new Error('No file provided for upload');
  const isPdf = file.name?.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
  const resourceType = isPdf ? 'raw' : 'image';

  const signInfo = await signTaskEvidenceUpload(taskId, resourceType, file.name || 'evidence.jpg', token, taskSource);

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signInfo.apiKey);
  formData.append('timestamp', String(signInfo.timestamp));
  formData.append('signature', signInfo.signature);
  if (signInfo.folder && !String(signInfo.publicId || '').startsWith(`${signInfo.folder}/`)) {
    formData.append('folder', signInfo.folder);
  }
  formData.append('public_id', signInfo.publicId);
  if (resourceType === 'image') {
    formData.append('allowed_formats', 'jpg,jpeg,png,webp');
  }

  const cloudRes = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', signInfo.uploadUrl, true);

    if (xhr.upload && typeof onProgress === 'function') {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.round((e.loaded / e.total) * 100);
          onProgress(pct);
        }
      };
    }

    xhr.onload = () => {
      try {
        const resp = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && resp.secure_url) {
          resolve(resp);
        } else {
          reject(new Error(resp.error?.message || `Cloudinary upload failed with HTTP ${xhr.status}`));
        }
      } catch (err) {
        reject(new Error('Failed to parse Cloudinary upload response'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during direct Cloudinary upload'));
    xhr.send(formData);
  });

  const verifiedEvidence = await completeTaskEvidenceUpload(
    {
      uploadToken: signInfo.uploadToken,
      taskSource: signInfo.taskSource || taskSource,
      publicId: cloudRes.public_id || signInfo.publicId,
      secureUrl: cloudRes.secure_url,
      resourceType,
      format: cloudRes.format || (isPdf ? 'pdf' : 'jpg'),
      bytes: cloudRes.bytes || file.size || 1024,
      originalFilename: file.name || 'evidence.jpg'
    },
    token
  );

  return verifiedEvidence;
}

export async function uploadAndVerifyFieldActivityEvidence(file, { onProgress, token, signal } = {}) {
  const check = validateFieldActivityEvidenceFile(file);
  if (!check.valid) {
    throw new Error(check.error);
  }
  const { resourceType, isPdf } = check;

  const signInfo = await signFieldActivityEvidenceUpload(
    { resourceType, originalFilename: file.name || (isPdf ? 'evidence.pdf' : 'evidence.jpg') },
    token
  );

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signInfo.apiKey);
  formData.append('timestamp', String(signInfo.timestamp));
  formData.append('signature', signInfo.signature);
  if (signInfo.folder && !String(signInfo.publicId || '').startsWith(`${signInfo.folder}/`)) {
    formData.append('folder', signInfo.folder);
  }
  formData.append('public_id', signInfo.publicId);
  if (resourceType === 'image') {
    formData.append('allowed_formats', 'jpg,jpeg,png,webp');
  }

  const cloudRes = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', signInfo.uploadUrl, true);

    if (signal) {
      if (signal.aborted) {
        reject(new Error('Upload cancelled'));
        return;
      }
      signal.addEventListener('abort', () => {
        xhr.abort();
        reject(new Error('Upload cancelled'));
      }, { once: true });
    }

    if (xhr.upload && typeof onProgress === 'function') {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.min(95, Math.round((e.loaded / e.total) * 95));
          onProgress(pct);
        }
      };
    }

    xhr.onload = () => {
      try {
        const resp = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && resp.secure_url) {
          resolve(resp);
        } else {
          reject(new Error(resp.error?.message || `Cloudinary upload failed with HTTP ${xhr.status}`));
        }
      } catch (_) {
        reject(new Error('Failed to parse Cloudinary upload response'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during direct Cloudinary upload'));
    xhr.send(formData);
  });

  const verifiedEvidence = await completeTaskEvidenceUpload(
    {
      scope: 'field_activity',
      uploadToken: signInfo.uploadToken,
      publicId: cloudRes.public_id || signInfo.publicId,
      secureUrl: cloudRes.secure_url,
      resourceType,
      format: cloudRes.format || (isPdf ? 'pdf' : 'jpg'),
      bytes: cloudRes.bytes || file.size || 1024,
      originalFilename: file.name || (isPdf ? 'evidence.pdf' : 'evidence.jpg')
    },
    token
  );

  if (typeof onProgress === 'function') {
    onProgress(100);
  }
  return verifiedEvidence;
}
