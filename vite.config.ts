import { defineConfig, type Plugin } from 'vite';

// Absolute URL for social previews. Vercel injects the production host at build time.
function siteUrl(): Plugin {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const url = process.env.SITE_URL || (host ? `https://${host}` : '');
  return {
    name: 'everbooth-site-url',
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', url),
  };
}

export default defineConfig({
  plugins: [siteUrl()],
  worker: { format: 'es' },
  build: { target: 'es2022', sourcemap: false },
});
