import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://edenya-afrik.com',
  trailingSlash: 'ignore',
  integrations: [
    sitemap({ filter: (page) => !/\/(panier|merci)\/?$/.test(page) }),
  ],
  image: { responsiveStyles: false },
});
