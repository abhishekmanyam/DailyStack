import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createApiPlugin } from './api/plugin.js';

// Load .env into process.env for server-side plugin code
const env = loadEnv('', process.cwd(), '');
Object.assign(process.env, env);

export default defineConfig({
  plugins: [react(), createApiPlugin()],
  server: {
    port: 5173,
  },
});
