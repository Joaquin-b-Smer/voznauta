import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';
import { SEO_ROUTES, SITE_URL } from './src/lib/seoRoutes';

function escapeHtmlAttr(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Generates static HTML entrypoints in dist/<route>/index.html for every ES & EN SEO route
 * so Googlebot indexes route-specific <title>, <meta description>, canonical, hreflang,
 * and Open Graph metadata immediately without requiring JS execution.
 */
function seoPrerenderPlugin(): Plugin {
  return {
    name: 'voznauta-seo-prerender',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const indexHtmlPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexHtmlPath)) return;

      const template = fs.readFileSync(indexHtmlPath, 'utf-8');

      for (const route of SEO_ROUTES) {
        if (route.path === '/') continue;

        const canonicalUrl = `${SITE_URL}${route.path}`;
        const esUrl = route.altEsPath === '/' ? SITE_URL : `${SITE_URL}${route.altEsPath}`;
        const enUrl = `${SITE_URL}${route.altEnPath}`;

        let html = template;
        html = html.replace(/<html lang="[^"]*"/, `<html lang="${route.lang}"`);
        html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtmlAttr(route.title)}</title>`);
        html = html.replace(
          /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
          `<meta name="description" content="${escapeHtmlAttr(route.description)}" />`
        );
        html = html.replace(
          /<meta\s+name="keywords"\s+content="[^"]*"\s*\/>/,
          `<meta name="keywords" content="${escapeHtmlAttr(route.keywords)}" />`
        );
        html = html.replace(
          /<link rel="canonical" href="[^"]*" \/>/,
          `<link rel="canonical" href="${canonicalUrl}" />`
        );
        html = html.replace(
          /<link rel="alternate" hreflang="es" href="[^"]*" \/>/,
          `<link rel="alternate" hreflang="es" href="${esUrl}" />`
        );
        html = html.replace(
          /<link rel="alternate" hreflang="en" href="[^"]*" \/>/,
          `<link rel="alternate" hreflang="en" href="${enUrl}" />`
        );
        html = html.replace(
          /<link rel="alternate" hreflang="x-default" href="[^"]*" \/>/,
          `<link rel="alternate" hreflang="x-default" href="${esUrl}" />`
        );
        html = html.replace(
          /<meta property="og:title" content="[^"]*" \/>/,
          `<meta property="og:title" content="${escapeHtmlAttr(route.title)}" />`
        );
        html = html.replace(
          /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
          `<meta property="og:description" content="${escapeHtmlAttr(route.description)}" />`
        );
        html = html.replace(
          /<meta property="og:url" content="[^"]*" \/>/,
          `<meta property="og:url" content="${canonicalUrl}" />`
        );
        html = html.replace(
          /<meta property="og:locale" content="[^"]*" \/>/,
          `<meta property="og:locale" content="${route.lang === 'es' ? 'es_AR' : 'en_US'}" />`
        );
        html = html.replace(
          /<meta name="twitter:title" content="[^"]*" \/>/,
          `<meta name="twitter:title" content="${escapeHtmlAttr(route.title)}" />`
        );
        html = html.replace(
          /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
          `<meta name="twitter:description" content="${escapeHtmlAttr(route.description)}" />`
        );

        const targetDir = path.join(distDir, route.path.replace(/^\/+/, ''));
        fs.mkdirSync(targetDir, { recursive: true });
        fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf-8');
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), seoPrerenderPlugin()],
  worker: {
    format: 'es',
  },
  build: {
    target: 'esnext',
    rollupOptions: {
      output: {
        manualChunks: {
          icons: ['lucide-react'],
        },
      },
    },
  },
});
