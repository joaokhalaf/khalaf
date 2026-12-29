import tailwindcss from '@tailwindcss/vite';
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  site: 'https://joaokhalaf.dev',
  trailingSlash: 'never',
  build: { format: 'file' },
  vite: { plugins: [tailwindcss()] },
  i18n: {
    locales: ['pt-BR', 'en'],
    defaultLocale: 'pt-BR',
  },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Literata',
      cssVariable: '--font-literata',
      options: {
        variants: [{ src: ['./src/assets/literata.woff2'], weight: '400 650', style: 'normal' }],
      },
      fallbacks: ['Georgia', 'serif'],
    },
  ],
});
