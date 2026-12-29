import { css, mix, type Rgb } from './color';
import type { Mood } from './light';

const WHITE: Rgb = [1, 1, 1];
const FUR: Rgb = [0.13, 0.1, 0.13];

/** The page wears the season: paper, ink and the dog's fur follow the light of the painting. */
export function dress({ page, inks }: Mood, dark: boolean) {
  const bg = dark ? page.bg : mix(page.bg, WHITE, 0.62);
  const coat = mix(FUR, inks.amb, dark ? 0.2 : 0.1);
  const raised = (share: number) => css(mix(bg, WHITE, share));
  const colors = {
    paper: css(bg),
    ink: css(page.ink),
    body: css(page.text),
    muted: css(page.mid),
    line: css(page.ink, 0.24),
    edge: css(page.ink, 0.1),
    card: raised(dark ? 0.09 : 0.75),
    frame: raised(dark ? 0.05 : 0.5),
    coat: css(coat),
    fur: css(mix(coat, [0, 0, 0], 0.34)),
    rim: css(mix(coat, mix(inks.skyLow, inks.cloudHi, 0.5), dark ? 0.62 : 0.42)),
  };
  for (const [name, value] of Object.entries(colors)) {
    document.documentElement.style.setProperty(`--color-${name}`, value);
  }
}
