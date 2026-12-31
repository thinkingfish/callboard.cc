import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://callboard.cc',
  output: 'static',
  // The guides' content policy allows styles from the site's own files only, so
  // nothing may write them into the page: no inlined sheets, no colored code.
  build: { inlineStylesheets: 'never' },
  markdown: { syntaxHighlight: false },
  integrations: [sitemap({
    filter: (page) => !/\.(md|txt|xml)$/.test(new URL(page).pathname) && !page.includes('/404'),
  })],
});
