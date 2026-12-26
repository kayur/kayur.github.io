import { defineConfig } from 'astro/config';
import { imageSizes } from './src/lib/image-sizes.mjs';

export default defineConfig({
  site: 'https://kayur.me',
  trailingSlash: 'always',
  // the old list of posts; the homepage has it now
  redirects: { '/blog/all/': '/#blog' },
  markdown: { rehypePlugins: [imageSizes] },
  build: {
    format: 'directory',
  },
});
