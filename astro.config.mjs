import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

const site = process.env.PUBLIC_SITE_URL || 'https://carpintero.app';

export default defineConfig({
  site,
  vite: {
    // Three.js se carga de forma diferida (solo al abrir una vista 3D); su chunk supera 500 kB por diseño.
    build: { chunkSizeWarningLimit: 1000 },
    // En desarrollo, pre-empaquetar las librerías 3D al arrancar. Si Vite las descubre recién
    // al cargar la vista 3D diferida, re-optimiza y la importación en curso falla.
    optimizeDeps: {
      include: ['three', '@react-three/fiber', '@react-three/drei', 'motion/react'],
    },
  },
  integrations: [
    react(),
    sitemap({
      lastmod: new Date(),
      changefreq: 'monthly',
      priority: 1,
    }),
  ],
});
