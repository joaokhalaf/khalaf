import { DIALS, INKS, type Mood } from '../light';
import { ALBEDO, ROWS, type Layer } from './layer';
import { FRAGMENT, LAMPS, VERTEX } from './shader';
import { drawStreet, type Ledge, type Street } from './street';
import { drawClouds, drawMountain, drawTown } from './town';
import { travel } from './travel';

/** How far each plane moves for every dot the street moves. */
const PARALLAX = { town: 0.36, mountain: 0.1, clouds: 0.06 };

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
}

export interface View {
  /** How far the street moved, in dots. */
  shift: number;
  mood: Mood;
  dark: boolean;
  time: number;
  /** Share of the city already grown, from the center out. */
  open: number;
}

function buildScenery(width: number): Scenery {
  const way = travel(width);
  const street = drawStreet(width + way + 4, width);
  const town = drawTown(width + way * PARALLAX.town + 4, width);
  const mountain = drawMountain(width + way * PARALLAX.mountain + 4, width);
  const clouds = drawClouds(Math.max(900, width + 80));
  return { street, layers: [street.layer, street.leaves, town, mountain, clouds] };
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
export function createPainter(canvas: HTMLCanvasElement | OffscreenCanvas, onRestore: () => void) {
  const gl = canvas.getContext('webgl2', { antialias: false });
  let uniforms = gl && link(gl);
  let scenery: Scenery | null = null;
  let width = 0;
  let height = 0;

  const upload = () => {
    if (!gl || !scenery) return;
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
    onRestore();
  });

  const lamps = ({ street }: Scenery, shift: number) => {
    const visible = street.lamps
      .map(([x, y, radius]) => [x - shift, y, radius] as const)
      .filter(([x, , radius]) => x > -radius && x < width + radius)
      .slice(0, LAMPS)
      .flat();
    return [...visible, ...Array.from({ length: LAMPS * 3 - visible.length }, () => 0)];
  };

  return {
    /** Fits the canvas to the strip, one dot per pixel. Returns where the dog can stand. */
    resize(nextWidth: number, nextHeight: number): readonly Ledge[] {
      height = nextHeight;
      canvas.width = nextWidth;
      canvas.height = nextHeight;
      gl?.viewport(0, 0, nextWidth, nextHeight);
      if (!scenery || nextWidth !== width) {
        width = nextWidth;
        scenery = buildScenery(width);
        upload();
      }
      return scenery.street.ledges;
    },
    draw({ shift, mood, dark, time, open }: View) {
      if (!gl || !uniforms || !scenery) return;
      const inks = INKS.flatMap((name) => mood.inks[name]);
      gl.uniform3fv(uniforms.uInk, inks);
      gl.uniform1fv(
        uniforms.uDial,
        DIALS.map((name) => mood.dials[name]),
      );
      gl.uniform3fv(uniforms.uLamp, lamps(scenery, shift));
      gl.uniform1f(uniforms.uTime, time);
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
