import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://kayur.me',
  trailingSlash: 'always',
  // the old list of posts; the homepage has it now
  redirects: { '/blog/all/': '/#blog' },
  build: {
    format: 'directory',
  },
});
