import { find } from './dom';

const ROOTS = ['main', 'nav', '[data-dog]', '[data-ball]'];
const TRANSLATED = ['aria-label', 'title', 'data-copied', 'data-label-dark', 'data-label-light'];

const elements = (page: Document) =>
  ROOTS.flatMap((selector) => {
    const root = find(selector, page);
    return [root, ...root.querySelectorAll('*')];
  });

const texts = (element: Element) =>
  [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);

/** Both languages render the same elements in the same order, so the texts pair up by position. */
function translate(next: Document) {
  const translated = elements(next);
  elements(document).forEach((element, i) => {
    const source = translated[i];
    if (!source) return;
    const current = texts(element);
    texts(source).forEach((text, j) => {
      const target = current[j];
      if (target && target.nodeValue !== text.nodeValue) target.nodeValue = text.nodeValue;
    });
    for (const name of TRANSLATED) {
      const value = source.getAttribute(name);
      if (value !== null) element.setAttribute(name, value);
    }
  });
  document.title = next.title;
  document.documentElement.lang = next.documentElement.lang;
}

/** Follows the browser language while the page is open. The Worker picks the page, as on a visit. */
export function setupLanguage(onChange: () => void) {
  let request = new AbortController();

  const follow = async () => {
    request.abort();
    request = new AbortController();
    const { signal } = request;
    const response = await fetch(location.pathname, { signal, cache: 'no-store' });
    if (!response.ok) return;
    const next = new DOMParser().parseFromString(await response.text(), 'text/html');
    if (signal.aborted || next.documentElement.lang === document.documentElement.lang) return;
    translate(next);
    history.replaceState(null, '', new URL(response.url).pathname + location.search + location.hash);
    onChange();
  };

  addEventListener('languagechange', () => {
    // Offline, or replaced by a newer change. The page keeps its current language.
    follow().catch(() => undefined);
  });
}
