import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://callboard.cc',
  output: 'static',
  integrations: [sitemap({
    filter: (page) => !/\.(md|txt|xml)$/.test(new URL(page).pathname) && !page.includes('/404'),
  })],
});
