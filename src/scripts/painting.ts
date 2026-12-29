import { clamp } from './math';
import { DIALS, INKS, type Mood } from './light';
import { ALBEDO, DEEP, ROWS, type Layer } from './scenery/layer';
import { FRAGMENT, LAMPS, VERTEX } from './scenery/shader';
import { drawStreet, type Street } from './scenery/street';
import { drawClouds, drawMountain, drawTown } from './scenery/town';

const FRAMES_PER_SECOND = 14;
/** How far each plane moves for every dot the street moves. */
const PARALLAX = { town: 0.36, mountain: 0.1, clouds: 0.06 };
/** Pixels between the bottom of the strip and the ground the dog walks on. */
export const FLOOR = DEEP - 5;

const TEXTURES = ['uStreet', 'uLeaves', 'uTown', 'uFar', 'uCloud'] as const;
const UNIFORMS = [
  ...TEXTURES,
  'uInk',
  'uMat',
  'uLamp',
  'uDial',
  'uTime',
  'uOpen',
  'uNight',
  'uRows',
  'uShift',
  'uWidth',
] as const;

interface Scenery {
  street: Street;
  /** In the order of `TEXTURES`. */
  layers: readonly Layer[];
  /** How far the street moves from the first section to the last. */
  travel: number;
}

export interface View {
  /** Share of the page already scrolled. */
  progress: number;
  mood: Mood;
  dark: boolean;
  time: number;
  /** Share of the city already grown, from the center out. */
  open: number;
}

function buildScenery(width: number): Scenery {
  const travel = Math.round(clamp(width * 0.9, 260, 680));
  const street = drawStreet(width + travel + 4, width);
  const town = drawTown(width + travel * PARALLAX.town + 4, width);
  const mountain = drawMountain(width + travel * PARALLAX.mountain + 4, width);
  const clouds = drawClouds(Math.max(900, width + 80));
  return { street, travel, layers: [street.layer, street.leaves, town, mountain, clouds] };
}

function compile(gl: WebGL2RenderingContext, type: GLenum, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Could not create a shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getShaderInfoLog(shader) ?? 'Could not compile a shader');
  }
  return shader;
}

function link(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const uniforms = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  TEXTURES.forEach((name, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniforms[name], unit);
  });
  gl.uniform3fv(uniforms.uMat, ALBEDO.flat());
  return uniforms;
}

/** Paints the city. Without WebGL 2 the strip stays empty and the rest of the page works. */
export function createPainting(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: false });
  let uniforms = gl && link(gl);
  let scenery = buildScenery(0);
  let width = 0;
  let height = 0;
  let painted = '';

  const upload = () => {
    if (!gl) return;
    scenery.layers.forEach((layer, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8UI,
        layer.width,
        ROWS,
        0,
        gl.RGBA_INTEGER,
        gl.UNSIGNED_BYTE,
        layer.data,
      );
    });
  };

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    uniforms = null;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (!gl) return;
    uniforms = link(gl);
    upload();
    painted = '';
  });

  const lamps = (shift: number) => {
    const visible = scenery.street.lamps
      .map(([x, y, radius]) => [x - shift, y, radius] as const)
      .filter(([x, , radius]) => x > -radius && x < width + radius)
      .slice(0, LAMPS)
      .flat();
    return [...visible, ...Array.from({ length: LAMPS * 3 - visible.length }, () => 0)];
  };

  return {
    /** Fits the canvas to the strip, one dot per pixel. Returns whether the size changed. */
    resize(nextWidth: number, nextHeight: number) {
      if (nextWidth === width && nextHeight === height) return false;
      height = nextHeight;
      canvas.width = nextWidth;
      canvas.height = nextHeight;
      gl?.viewport(0, 0, nextWidth, nextHeight);
      if (nextWidth !== width) {
        width = nextWidth;
        scenery = buildScenery(width);
        upload();
      }
      painted = '';
      return true;
    },
    shift: (progress: number) => Math.round(progress * scenery.travel),
    ledges: () => scenery.street.ledges,
    draw({ progress, mood, dark, time, open }: View) {
      if (!gl || !uniforms) return;
      const tick = Math.floor(time * FRAMES_PER_SECOND) / FRAMES_PER_SECOND;
      const inks = INKS.flatMap((name) => mood.inks[name]);
      const key = [progress.toFixed(4), inks[0]?.toFixed(4), dark, tick, open.toFixed(4)].join();
      if (key === painted) return;
      painted = key;

      const shift = Math.round(progress * scenery.travel);
      gl.uniform3fv(uniforms.uInk, inks);
      gl.uniform1fv(
        uniforms.uDial,
        DIALS.map((name) => mood.dials[name]),
      );
      gl.uniform3fv(uniforms.uLamp, lamps(shift));
      gl.uniform1f(uniforms.uTime, tick);
      gl.uniform1f(uniforms.uOpen, open);
      gl.uniform1f(uniforms.uNight, dark ? 1 : 0);
      gl.uniform1f(uniforms.uRows, height);
      gl.uniform1f(uniforms.uWidth, width);
      gl.uniform4i(
        uniforms.uShift,
        shift,
        Math.round(shift * PARALLAX.town),
        Math.round(shift * PARALLAX.mountain),
        Math.round(shift * PARALLAX.clouds),
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
