import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildVozNautaJsonLd,
  SEO_FAQS,
  SEO_ROUTES,
  SITE_URL,
  type SeoRouteDefinition,
} from './src/lib/seoRoutes';

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildNoscriptFallback(route: SeoRouteDefinition): string {
  const heading = `${route.heroTitleStart} ${route.heroTitleAccent} ${route.heroTitleEnd}`;
  const faqsHtml = SEO_FAQS[route.lang]
    .map((f) => `<h3>${escapeHtmlAttr(f.q)}</h3><p>${escapeHtmlAttr(f.a)}</p>`)
    .join('');
  const linksHtml = SEO_ROUTES.filter((r) => r.lang === route.lang)
    .map((r) => `<a href="${escapeHtmlAttr(r.path)}">${escapeHtmlAttr(r.shortLabel)}</a>`)
    .join(' · ');
  const suffix = route.lang === 'en' ? '/en' : '';
  const ecosystemLinks = `<p style="margin-top:20px">JoApps Ecosystem: <a href="https://joapps.com.ar${suffix}">JoApps</a> · <a href="https://pdfnauta.joapps.com.ar${suffix}">PDFNauta</a> · <a href="https://stemnauta.joapps.com.ar${suffix}">StemNauta</a> · <a href="https://convernauta.joapps.com.ar${suffix}">ConverNauta</a> · <a href="https://modinauta.joapps.com.ar${suffix}">ModiNauta</a></p>`;

  return `<noscript><main style="max-width:860px;margin:40px auto;padding:20px;font-family:system-ui,sans-serif;color:#fff;background:#0a0a0a;"><h1>${escapeHtmlAttr(heading)}</h1><p>${escapeHtmlAttr(route.heroSubtitle)}</p>${faqsHtml}<nav style="margin-top:24px">${linksHtml}</nav>${ecosystemLinks}</main></noscript>`;
}

/**
 * Generates static HTML entrypoints for every ES & EN SEO route (including /)
 * with localized <title>, <meta description>, canonical, hreflang, Open Graph,
 * JSON-LD (WebApplication + FAQPage), and <noscript> fallback, plus a fresh sitemap.xml.
 */
function seoPrerenderPlugin(): Plugin {
  return {
    name: 'voznauta-seo-prerender',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const indexHtmlPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexHtmlPath)) return;

      const template = fs.readFileSync(indexHtmlPath, 'utf-8');
      const today = new Date().toISOString().slice(0, 10);
      const sitemapEntries: string[] = [];

      for (const route of SEO_ROUTES) {
        const canonicalUrl = route.path === '/' ? SITE_URL : `${SITE_URL}${route.path}`;
        const esUrl = route.altEsPath === '/' ? SITE_URL : `${SITE_URL}${route.altEsPath}`;
        const enUrl = `${SITE_URL}${route.altEnPath}`;
        const jsonLdStr = JSON.stringify(buildVozNautaJsonLd(route));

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
          /<meta property="og:locale:alternate" content="[^"]*" \/>/,
          `<meta property="og:locale:alternate" content="${route.lang === 'es' ? 'en_US' : 'es_AR'}" />`
        );
        html = html.replace(
          /<meta name="twitter:title" content="[^"]*" \/>/,
          `<meta name="twitter:title" content="${escapeHtmlAttr(route.title)}" />`
        );
        html = html.replace(
          /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
          `<meta name="twitter:description" content="${escapeHtmlAttr(route.description)}" />`
        );
        html = html.replace(
          /<script id="voznauta-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/,
          `<script id="voznauta-jsonld" type="application/ld+json">${jsonLdStr}</script>`
        );
        html = html.replace(/<noscript>[\s\S]*?<\/noscript>/g, '');
        html = html.replace(
          '<div id="root"></div>',
          `<div id="root"></div>\n    ${buildNoscriptFallback(route)}`
        );

        const outPath =
          route.path === '/'
            ? indexHtmlPath
            : path.join(distDir, route.path.replace(/^\/+/, ''), 'index.html');
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, html, 'utf-8');

        const priority = route.key === 'home' ? '1.0' : '0.85';
        sitemapEntries.push(
          `  <url>\n` +
            `    <loc>${escapeHtmlAttr(canonicalUrl)}</loc>\n` +
            `    <lastmod>${today}</lastmod>\n` +
            `    <changefreq>weekly</changefreq>\n` +
            `    <priority>${priority}</priority>\n` +
            `    <xhtml:link rel="alternate" hreflang="es" href="${escapeHtmlAttr(esUrl)}" />\n` +
            `    <xhtml:link rel="alternate" hreflang="en" href="${escapeHtmlAttr(enUrl)}" />\n` +
            `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(esUrl)}" />\n` +
            `  </url>`
        );
      }

      const sitemapXml =
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
        `${sitemapEntries.join('\n')}\n` +
        `</urlset>\n`;

      fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
      const publicDir = path.resolve(__dirname, 'public');
      if (fs.existsSync(publicDir)) {
        fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf-8');
      }
      console.log(`Generated ${SEO_ROUTES.length} static SEO pages + sitemap.xml in dist/`);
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
