import { ShaderPreset } from '../../shared/types.js';

const VERTEX_SHADER = `#version 300 es
in vec2 a_pos;
in vec2 a_uv;
out vec2 v_uv;
void main() {
  v_uv = a_uv;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_video;
uniform sampler2D u_mask;
uniform int u_mode;
uniform float u_time;
uniform float u_flash;
uniform float u_mirror;
uniform float u_hasMask;
uniform vec3 u_studioBg;
out vec4 outColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float bayer4x4(vec2 fragCoord) {
  int x = int(mod(fragCoord.x, 4.0));
  int y = int(mod(fragCoord.y, 4.0));
  int idx = y * 4 + x;
  float m[16] = float[16](
    0.0,  8.0,  2.0, 10.0,
   12.0,  4.0, 14.0,  6.0,
    3.0, 11.0,  1.0,  9.0,
   15.0,  7.0, 13.0,  5.0
  );
  return (m[idx] + 0.5) / 16.0;
}

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

void main() {
  vec2 uv = vec2(u_mirror > 0.5 ? 1.0 - v_uv.x : v_uv.x, v_uv.y);
  vec3 col = texture(u_video, uv).rgb;

  if (u_hasMask > 0.5) {
    float fg = texture(u_mask, uv).r;
    float edge = smoothstep(0.32, 0.68, fg);
    col = mix(u_studioBg, col, edge);
  }

  float dist = distance(v_uv, vec2(0.5));
  float grain = (hash12(v_uv * 640.0 + fract(u_time * 17.0)) - 0.5);

  if (u_mode == 0) {
    // silver-gelatin (other-half viral B&W)
    float g = luma(col);
    g = smoothstep(0.06, 0.94, g);
    g = pow(g, 0.94);
    col = vec3(g) + grain * 0.045;
  } else if (u_mode == 1) {
    // soft-glow (life4cuts Korean pastel skin glow)
    col = mix(col, pow(col, vec3(0.86)), 0.6);
    col += vec3(0.035, 0.028, 0.032);
    col *= 1.0 - dist * 0.12;
  } else if (u_mode == 2) {
    // ccd-flash (y2k 2003 digicam cool shadow + center flash)
    float flashCone = smoothstep(0.75, 0.05, dist);
    col = col * vec3(0.95, 1.0, 1.07) + flashCone * 0.14;
    col = mix(vec3(0.06, 0.10, 0.16), col, smoothstep(0.95, 0.25, dist));
    col += grain * 0.05;
  } else if (u_mode == 3) {
    // thermal-dither live preview (ordered Bayer approximation; snapshot uses Floyd-Steinberg)
    float g = clamp((luma(col) - 0.5) * 1.25 + 0.5, 0.0, 1.0);
    float d = step(bayer4x4(gl_FragCoord.xy * 0.5), g);
    col = mix(vec3(0.08, 0.08, 0.07), vec3(0.96, 0.95, 0.92), d);
  } else if (u_mode == 4) {
    // portra-film (warm golden stock + amber edge light leak)
    col = col * vec3(1.06, 1.01, 0.91) + vec3(0.03, 0.015, 0.0);
    float leak = smoothstep(0.6, 0.0, v_uv.x) * (0.35 + 0.15 * sin(u_time * 1.4));
    col += vec3(0.92, 0.44, 0.16) * leak * 0.32;
    col += grain * 0.055;
  } else if (u_mode == 5) {
    // arcade-bright (purikura high-key studio)
    col = pow(col, vec3(0.82)) * 1.08;
    col = mix(col, vec3(1.0, 0.92, 0.95), 0.08);
  } else {
    // cyber-chrome (editorial crisp high-contrast silver + emerald glint)
    float g = smoothstep(0.08, 0.92, luma(col));
    vec3 shadow = vec3(0.06, 0.08, 0.08);
    vec3 highlight = vec3(0.84, 0.98, 0.91);
    col = mix(shadow, highlight, g) + grain * 0.03;
  }

  // Camera capture strobe flash
  col = mix(col, vec3(1.0), clamp(u_flash, 0.0, 1.0));
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const SHADER_MODE_INDEX: Record<ShaderPreset, number> = {
  'silver-gelatin': 0,
  'soft-glow': 1,
  'ccd-flash': 2,
  'thermal-dither': 3,
  'portra-film': 4,
  'arcade-bright': 5,
  'cyber-chrome': 6,
};

export class PhotoboothVideoRenderer {
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private videoTex: WebGLTexture | null = null;
  private maskTex: WebGLTexture | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.initContext();
  }

  private initContext(): void {
    const gl = this.canvas.getContext('webgl2', {
      preserveDrawingBuffer: true,
      antialias: false,
      alpha: false,
    });
    if (!gl) {
      this.ctx2d = this.canvas.getContext('2d');
      return;
    }

    const vs = this.compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      this.ctx2d = this.canvas.getContext('2d');
      return;
    }

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      this.ctx2d = this.canvas.getContext('2d');
      return;
    }

    const quad = new Float32Array([
      -1, -1, 0, 1,
      1, -1, 1, 1,
      -1, 1, 0, 0,
      1, 1, 1, 0,
    ]);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'a_pos');
    const uvLoc = gl.getAttribLocation(program, 'a_uv');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(uvLoc);
    gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 16, 8);

    this.gl = gl;
    this.program = program;
    this.vao = vao;
    this.videoTex = this.createTexture(gl);
    this.maskTex = this.createTexture(gl);
  }

  private compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  private createTexture(gl: WebGL2RenderingContext): WebGLTexture | null {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }

  render(
    source: TexImageSource,
    options: {
      shader: ShaderPreset;
      timeSec: number;
      flash: number;
      mirror: boolean;
      maskCanvas?: HTMLCanvasElement | null;
      studioBg?: [number, number, number];
    },
  ): void {
    if (this.gl && this.program && this.vao && this.videoTex && this.maskTex) {
      const gl = this.gl;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.useProgram(this.program);
      gl.bindVertexArray(this.vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.videoTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.uniform1i(gl.getUniformLocation(this.program, 'u_video'), 0);

      const hasMask = Boolean(options.maskCanvas);
      if (options.maskCanvas) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, options.maskCanvas);
        gl.uniform1i(gl.getUniformLocation(this.program, 'u_mask'), 1);
      }

      gl.uniform1i(gl.getUniformLocation(this.program, 'u_mode'), SHADER_MODE_INDEX[options.shader]);
      gl.uniform1f(gl.getUniformLocation(this.program, 'u_time'), options.timeSec);
      gl.uniform1f(gl.getUniformLocation(this.program, 'u_flash'), options.flash);
      gl.uniform1f(gl.getUniformLocation(this.program, 'u_mirror'), options.mirror ? 1.0 : 0.0);
      gl.uniform1f(gl.getUniformLocation(this.program, 'u_hasMask'), hasMask ? 1.0 : 0.0);
      const bg = options.studioBg ?? [0.95, 0.94, 0.91];
      gl.uniform3f(gl.getUniformLocation(this.program, 'u_studioBg'), bg[0], bg[1], bg[2]);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return;
    }

    // 2D Canvas Fallback
    if (!this.ctx2d) return;
    const ctx = this.ctx2d;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.save();
    if (options.mirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.filter =
      options.shader === 'silver-gelatin' || options.shader === 'cyber-chrome'
        ? 'grayscale(1) contrast(1.18)'
        : options.shader === 'portra-film'
          ? 'sepia(0.24) saturate(1.2) contrast(1.06)'
          : options.shader === 'ccd-flash'
            ? 'contrast(1.14) saturate(0.92) hue-rotate(-6deg)'
            : 'contrast(1.05) brightness(1.04)';
    ctx.drawImage(source as CanvasImageSource, 0, 0, w, h);
    ctx.restore();
    if (options.flash > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(1, options.flash)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  destroy(): void {
    if (this.gl) {
      if (this.program) this.gl.deleteProgram(this.program);
      if (this.videoTex) this.gl.deleteTexture(this.videoTex);
      if (this.maskTex) this.gl.deleteTexture(this.maskTex);
      if (this.vao) this.gl.deleteVertexArray(this.vao);
    }
  }
}

/**
 * Draws an animated, expressive studio portrait demo feed when no hardware camera is connected.
 * Mirrors iconic LDR duet poses per pose index (half-heart, lean, cheek frame, point).
 */
export function drawDemoPortraitFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  poseIndex: number,
  side: 'A' | 'B',
  timeSec: number,
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, side === 'A' ? '#d9d5cc' : '#cfd7dc');
  grad.addColorStop(1, side === 'A' ? '#b6b1a6' : '#a8b2ba');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Studio window shadow bar
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(width * 0.1, height * 0.08, width * 0.8, height * 0.28);

  const bob = Math.sin(timeSec * 2.1) * 4;
  const cx = side === 'A' ? width * 0.48 : width * 0.52;
  const cy = height * 0.44 + bob;
  const tilt = poseIndex === 1 ? (side === 'A' ? 0.11 : -0.11) : 0;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  // Shoulders / sweater
  ctx.fillStyle = side === 'A' ? '#2c2d30' : '#3a424a';
  ctx.beginPath();
  ctx.ellipse(0, height * 0.36, width * 0.34, height * 0.25, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(width * 0.34, height * 0.6);
  ctx.lineTo(-width * 0.34, height * 0.6);
  ctx.closePath();
  ctx.fill();

  // Neck & Head
  ctx.fillStyle = '#e7c9b4';
  ctx.fillRect(-width * 0.06, height * 0.08, width * 0.12, height * 0.12);
  ctx.beginPath();
  ctx.ellipse(0, 0, width * 0.17, height * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = '#1f1d1b';
  ctx.beginPath();
  ctx.ellipse(0, -height * 0.07, width * 0.185, height * 0.13, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Eyes & smile
  ctx.fillStyle = '#1d1b19';
  ctx.beginPath();
  ctx.arc(-width * 0.055, -height * 0.015, 5, 0, Math.PI * 2);
  ctx.arc(width * 0.055, -height * 0.015, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6c4239';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, height * 0.035, 18, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // Duet pose cue gesture across the split center
  const dir = side === 'A' ? 1 : -1;
  ctx.strokeStyle = '#e7c9b4';
  ctx.lineWidth = 14;
  if (poseIndex === 0) {
    // Half-heart reaching toward partner seam
    ctx.beginPath();
    ctx.moveTo(dir * width * 0.18, height * 0.22);
    ctx.quadraticCurveTo(dir * width * 0.34, height * 0.02, dir * width * 0.26, -height * 0.03);
    ctx.stroke();
  } else if (poseIndex === 2) {
    // Cheek-frame hands
    ctx.beginPath();
    ctx.moveTo(-width * 0.2, height * 0.2);
    ctx.lineTo(-width * 0.13, height * 0.04);
    ctx.moveTo(width * 0.2, height * 0.2);
    ctx.lineTo(width * 0.13, height * 0.04);
    ctx.stroke();
  } else if (poseIndex === 3) {
    // Finger point toward partner
    ctx.beginPath();
    ctx.moveTo(dir * width * 0.14, height * 0.2);
    ctx.lineTo(dir * width * 0.35, height * 0.11);
    ctx.stroke();
  }

  ctx.restore();
}
