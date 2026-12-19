import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

declare const process: { env: Record<string, string | undefined> };

const tempBase = process.env.TEMP ?? process.env.TMP;
const cacheDir = tempBase ? `${tempBase}/story-editor-vite-cache` : undefined;

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  ...(cacheDir ? { cacheDir } : {}),
});
