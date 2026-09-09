import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const getModuleDirname = () => {
  if (typeof __dirname !== 'undefined' && __dirname) return __dirname;

  if (
    typeof import.meta !== 'undefined' &&
    import.meta &&
    import.meta.url
  ) {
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
      host: '0.0.0.0',
      port: Number(process.env.PORT) || 5173,

      allowedHosts: [
        'voterise.in',
        'www.voterise.in',
        'electioncampaignos.onrender.com',
      ],

      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
