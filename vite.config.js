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

export default defineConfig(({ mode }) => {
  const isProduction = mode === 'production' || process.env.NODE_ENV === 'production';

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirnameSafe, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: process.env.PORT || 3000,
      allowedHosts: [
        'voterise.in',
        '.voterise.in',                   // Allows all subdomains (e.g. www.voterise.in, app.voterise.in)
        'electioncampaignos.onrender.com',
        '.onrender.com',
      ],
      hmr: isProduction ? false : (process.env.DISABLE_HMR !== 'true'),
      watch: isProduction ? null : (process.env.DISABLE_HMR === 'true' ? null : {}),
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  };
});