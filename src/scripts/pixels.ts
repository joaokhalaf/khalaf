export type Rgb = readonly [number, number, number];

export const ORANGE: Rgb = [255, 112, 32];

export const hexToRgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

export const bayer4 = (x: number, y: number) => BAYER_4[(y & 3) * 4 + (x & 3)] ?? 0;

const BAYER_8 = Array.from({ length: 64 }, (_, i) => {
  let value = 0;
  for (let bit = 0; bit < 3; bit++) {
    const x = (i >> bit) & 1;
    const y = (i >> (bit + 3)) & 1;
    value += ((x ^ y) * 2 + y) * (16 >> (bit * 2));
  }
  return value / 64;
});

export const bayer8 = (x: number, y: number) => BAYER_8[(y & 7) * 8 + (x & 7)] ?? 0;

export function setPixel(image: ImageData, index: number, [r, g, b]: Rgb, alpha = 255) {
  const offset = index * 4;
  image.data[offset] = r;
  image.data[offset + 1] = g;
  image.data[offset + 2] = b;
  image.data[offset + 3] = alpha;
}
