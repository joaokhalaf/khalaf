import { clamp } from '../math';

/** How far the street moves from the first section to the last, in a strip of this width. */
export const travel = (width: number) => Math.round(clamp(width * 0.9, 260, 680));
