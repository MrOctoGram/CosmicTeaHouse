import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// Jede Veröffentlichung bekommt eine eigene Kennung. Das Spiel vergleicht sie mit version.json,
// um Testern „Neue Version da“ anzuzeigen, auch wenn die App nur pausiert war.
const BUILD_ID = String(Date.now());

export default defineConfig({
  base: './',
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  plugins: [
    preact(),
    {
      name: 'version-json',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: BUILD_ID }) });
      },
    },
  ],
});
