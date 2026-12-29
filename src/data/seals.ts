import { pixelPaths } from '../lib/pixels';

const crisp = (transform: string, paths: string) =>
  `<g shape-rendering="crispEdges"><g transform="${transform}">${paths}</g></g>`;
const glyph = (d: string, color = 'currentColor') => `<path fill="${color}" d="${d}"/>`;

interface Drawing {
  box: number;
  body: string;
  /** The logo has no background of its own, so it gets a margin inside the seal. */
  small?: true;
}

export const SEALS = {
  pin: {
    box: 20,
    body: crisp(
      'translate(5 4) scale(1.5)',
      pixelPaths(['.XXXXX.', 'XXXXXXX', 'XX...XX', 'XX...XX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'], {
        X: '#ff7020',
      }),
    ),
  },
  gamevote: {
    box: 20,
    body: `<path fill="#7c3aed" d="M0 0h20v20H0z"/>${crisp('translate(4 4)', pixelPaths(['.XXXXXXXXXX.', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', '.XXXXXXXXXX.', '.XXX........', '.XX.........', '.X..........'], { X: '#fff' }) + pixelPaths(['', '', '.........XX.', '........XX..', '..XX...XX...', '...XX.XX....', '....XXX.....', '.....X......'], { X: '#7c3aed' }))}`,
  },
  fitoformula: {
    box: 20,
    body: `<path fill="#fff" d="M0 0h20v20H0z"/>${crisp('translate(3 3) scale(1.4)', pixelPaths(['.......XX.', '....XXXXX.', '..XX..XXX.', '.XX..XXXX.', '.X..XXXX..', '.X.XXXXX..', '.XXXXXX...', '.XXXXX....', 'XX........', 'X.........'], { X: '#3f8f4a' }))}`,
  },
  fatec: {
    box: 20,
    body: `<path fill="#fff" d="M0 0h20v20H0z"/>${crisp(
      'translate(2 4)',
      pixelPaths(
        [
          '.......XX.......',
          '.....XXXXXX.....',
          '...XXXXXXXXXX...',
          '.XXXXXXXXXXXXXX.',
          '...XXXXXXXXXX.X.',
          '...o.XXXXXX.o.X.',
          '...ooo.XX.ooo.X.',
          '...oooooooooo.X.',
          '...oooooooooo...',
          '.....oooooo.....',
        ],
        { X: '#b4232a', o: '#7d161c' },
      ),
    )}`,
  },
  gym: {
    box: 100,
    body: '<path fill="#ff6a00" d="M0 0h100v100H0z"/><path fill="#0e0e10" fill-rule="evenodd" transform="translate(-2 0)" d="M28 24a4 4 0 0 1 4-4h19c15 0 25 8 25 22S66 64 51 64h-9v12a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4V24Zm14 9v18h9c7 0 11-3 11-9s-4-9-11-9h-9Z"/>',
  },
  jaca: {
    box: 32,
    body: '<path fill="#101216" d="M0 0h32v32H0z"/><g fill="#fff"><path d="M14.5 13.1L16.2 1.4L28.6 8.5z" opacity=".62"/><path d="M14.6 13.5L28.7 8.8L28.8 23.1z" opacity=".34"/><path d="M14.4 13.8L28.6 23.5L16.2 30.6z" opacity=".2"/><path d="M14.1 13.8L15.8 30.6L3.4 23.5z" opacity=".42"/><path d="M13.8 13.5L3.2 23.1L3.2 8.9z" opacity=".8"/><path d="M14 13L3.4 8.5L15.7 1.3z"/></g>',
  },
  bracket: {
    box: 32,
    body: '<path fill="#141414" d="M0 0h32v32H0z"/><path fill="none" stroke="#ffd60a" stroke-width="4" d="M5 8h11v16H5M16 16h11"/>',
  },
  agenda: {
    box: 20,
    body: '<path fill="#fff" d="M0 0h20v20H0z"/><path fill="none" stroke="#56c443" stroke-width="1.9" stroke-linecap="round" d="M8.6 6.6H6.9a3.4 3.4 0 0 0 0 6.8h1.7M11.4 6.6h1.7a3.4 3.4 0 0 1 0 6.8h-1.7M7.7 10h4.6"/>',
  },
  github: {
    box: 24,
    small: true,
    body: glyph(
      'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
    ),
  },
  x: {
    box: 24,
    small: true,
    body: glyph(
      'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z',
    ),
  },
  linkedin: {
    box: 24,
    small: true,
    body: '<path fill="#fff" d="M2 2h20v20H2z"/><path fill="#0a66c2" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>',
  },
} satisfies Record<string, Drawing>;

export type SealName = keyof typeof SEALS | 'metodo12p';
