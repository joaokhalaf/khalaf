import type { APIRoute } from 'astro';
import { LANGS, LOCALES } from '../data/copy';

export const GET: APIRoute = ({ site }) => {
  const url = (path: string) => new URL(path, site).href;
  const alternates = LANGS.map(
    (lang) =>
      `<xhtml:link rel="alternate" hreflang="${LOCALES[lang].hreflang}" href="${url(LOCALES[lang].path)}"/>`,
  ).join('');
  const pages = LANGS.map((lang) => `<url><loc>${url(LOCALES[lang].path)}</loc>${alternates}</url>`).join('');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${pages}</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
