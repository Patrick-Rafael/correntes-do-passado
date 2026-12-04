import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { adminLocal } from './scripts/admin-plugin.ts';

// O site fica em https://<usuario>.github.io/correntes-do-passado/
export default defineConfig({
  base: '/correntes-do-passado/',
  plugins: [react(), adminLocal()],
  server: { port: 5173 },
});
