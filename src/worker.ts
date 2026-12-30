import { LANGS, LOCALES, type Lang } from './data/copy';

interface Env {
  ASSETS: { fetch: (request: Request | URL) => Promise<Response> };
}

/** Null when the client states no preference, as search engine crawlers do. */
function preferredLang(header: string | null): Lang | null {
  const codes = (header ?? '')
    .split(',')
    .map((entry) => {
      const [tag = '', quality = '1'] = entry.toLowerCase().split(/;\s*q=/);
      return { code: tag.trim().split('-')[0], quality: Number(quality) };
    })
    .filter(({ code, quality }) => code && code !== '*' && quality > 0)
    .sort((a, b) => b.quality - a.quality)
    .map(({ code }) => code);
  if (codes.length === 0) return null;
  return codes.flatMap((code) => LANGS.filter((lang) => lang === code))[0] ?? 'en';
}

export default {
  async fetch(request: Request, { ASSETS }: Env): Promise<Response> {
    const url = new URL(request.url);
    const preferred = preferredLang(request.headers.get('Accept-Language'));
    const home = LANGS.find((lang) => LOCALES[lang].path === url.pathname);

    if (home && preferred && preferred !== home) {
      return new Response(null, {
        status: 302,
        headers: {
          Location: LOCALES[preferred].path + url.search,
          'Cache-Control': 'no-store',
          Vary: 'Accept-Language',
        },
      });
    }

    const page = home
      ? await ASSETS.fetch(request)
      : await ASSETS.fetch(new URL(preferred === 'en' ? '/en/404' : '/404', url));
    const headers = new Headers(page.headers);
    headers.append('Vary', 'Accept-Language');
    return new Response(page.body, { status: home ? page.status : 404, headers });
  },
};
