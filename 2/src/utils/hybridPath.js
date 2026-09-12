import path from 'path';
import { fileURLToPath } from 'url';

/**
 * Hybrid Safe __dirname resolution for both ESM and CommonJS (esbuild bundle --format=cjs).
 * Safely guards against fileURLToPath(undefined) crashes on Render / Cloud Run / Vercel / Heroku deployments.
 *
 * @param {string|URL|undefined} [importMetaUrl] - Optional import.meta.url
 * @returns {string} Resolved directory path
 */
export function getModuleDirname(importMetaUrl) {
  if (typeof __dirname !== 'undefined' && __dirname) {
    return __dirname;
  }
  if (importMetaUrl) {
    try {
      return path.dirname(fileURLToPath(importMetaUrl));
    } catch (e) {
      // Fallback
    }
  }
  if (typeof import.meta !== 'undefined' && import.meta && import.meta.url) {
    try {
      return path.dirname(fileURLToPath(import.meta.url));
    } catch (e) {
      // Fallback
    }
  }
  return process.cwd();
}

/**
 * Hybrid Safe __filename resolution for both ESM and CommonJS (esbuild bundle --format=cjs).
 *
 * @param {string|URL|undefined} [importMetaUrl] - Optional import.meta.url
 * @returns {string} Resolved file path
 */
export function getModuleFilename(importMetaUrl) {
  if (typeof __filename !== 'undefined' && __filename) {
    return __filename;
  }
  if (importMetaUrl) {
    try {
      return fileURLToPath(importMetaUrl);
    } catch (e) {
      // Fallback
    }
  }
  if (typeof import.meta !== 'undefined' && import.meta && import.meta.url) {
    try {
      return fileURLToPath(import.meta.url);
    } catch (e) {
      // Fallback
    }
  }
  return process.cwd();
}

export const __dirnameSafe = getModuleDirname();
export const __filenameSafe = getModuleFilename();
