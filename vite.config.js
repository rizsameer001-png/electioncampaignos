import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const getModuleDirname = () => {
  if (typeof __dirname !== 'undefined' && __dirname) return __dirname;
  if (typeof import.meta !== 'undefined' && import.meta && import.meta.url) {
    try {
      return path.dirname(fileURLToPath(import.meta.url));
    } catch (e) {
      // Fallback
    }
  }
  return process.cwd();
};

const __dirnameSafe = getModuleDirname();

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirnameSafe, '.'),
      },
    },
    server: {
      host: '0.0.0.0', // Essential for cloud deployment (Render, Docker, etc.)
      port: process.env.PORT || 3000,
      allowedHosts: [
        'electioncampaignos.onrender.com', // Specific Render host
        '.onrender.com',                  // Wildcard for any onrender.com subdomains
      ],
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});