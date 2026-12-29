export type Rows = readonly string[];
export type Palette = Readonly<Record<string, string>>;

function runs(rows: Rows, letter: string): string {
  const pattern = new RegExp(`${letter}+`, 'g');
  return rows
    .flatMap((row, y) =>
      [...row.matchAll(pattern)].map((run) => `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`),
    )
    .join('');
}

/** SVG paths for a drawing where each letter is a color. */
export const pixelPaths = (rows: Rows, palette: Palette): string =>
  Object.entries(palette)
    .map(([letter, color]) => ({ color, d: runs(rows, letter) }))
    .filter(({ d }) => d !== '')
    .map(({ color, d }) => `<path fill="${color}" d="${d}"/>`)
    .join('');
