import { artworks, locales, artworkUrl, escapeHtml } from '../lib/artwork-catalog.mjs';

export const prerender = true;
export function GET() {
  const urls = artworks.flatMap(item => locales.map(locale =>
    `<url><loc>${escapeHtml(artworkUrl(locale, item))}</loc><image:image><image:loc>${escapeHtml(item.image)}</image:loc></image:image></url>`
  )).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
