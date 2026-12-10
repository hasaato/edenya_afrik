import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://edenya-afrik.netlify.app',
  trailingSlash: 'ignore',
  integrations: [
    sitemap({ filter: (page) => !/\/(panier|merci|admin)\/?$/.test(page) }),
  ],
  image: {
    responsiveStyles: false,
    // photos envoyées depuis l'admin (Supabase Storage)
    remotePatterns: [{ protocol: 'https', hostname: '**.supabase.co' }],
  },
});
