import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://kayur.me',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
});
