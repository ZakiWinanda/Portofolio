/**
 * Real-time Incompressible Navier-Stokes Fluid Water-Peel Engine (WebGL2).
 * Implements full GPU fluid solver: Curl -> Vorticity -> Divergence -> Jacobi Pressure
 * -> Gradient Subtraction -> Semi-Lagrangian Advection -> Crisp fwidth Liquid Cutout.
 */

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile error: ${info}`);
  }
  return shader;
}

function createProgram(gl, vertSrc, fragSrc) {
  const program = gl.createProgram();
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`Program link error: ${info}`);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return program;
}

function createFBO(gl, w, h, internalFormat, format, type, filter) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);

  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error(`Incomplete FBO: ${status}`);
  }
  return {
    tex,
    fbo,
    width: w,
    height: h,
    texelSizeX: 1.0 / w,
    texelSizeY: 1.0 / h,
    destroy() {
      gl.deleteTexture(tex);
      gl.deleteFramebuffer(fbo);
    },
  };
}

function createDoubleFBO(gl, w, h, internalFormat, format, type, filter) {
  let read = createFBO(gl, w, h, internalFormat, format, type, filter);
  let write = createFBO(gl, w, h, internalFormat, format, type, filter);
  return {
    get read() {
      return read;
    },
    get write() {
      return write;
    },
    swap() {
      const tmp = read;
      read = write;
      write = tmp;
    },
    destroy() {
      read.destroy();
      write.destroy();
    },
  };
}

const VERT_SRC = `#version 300 es
precision highp float;
in vec2 aPosition;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
uniform vec2 uTexelSize;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(uTexelSize.x, 0.0);
  vR = vUv + vec2(uTexelSize.x, 0.0);
  vT = vUv + vec2(0.0, uTexelSize.y);
  vB = vUv - vec2(0.0, uTexelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const SPLAT_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTarget;
uniform float uAspect;
uniform vec2 uPoint;
uniform vec3 uValue;
uniform float uRadius;
uniform int uIsMask;
out vec4 fragColor;

void main() {
  vec2 p = vUv - uPoint;
  p.x *= uAspect;
  float distSq = dot(p, p);
  float splat = exp(-distSq / max(uRadius, 0.00004));
  vec3 base = texture(uTarget, vUv).xyz;

  if (uIsMask == 1) {
    float next = clamp(base.r + splat * uValue.r * (1.0 - base.r * 0.45), 0.0, 1.25);
    fragColor = vec4(next, next, next, 1.0);
  } else {
    fragColor = vec4(base + splat * uValue, 1.0);
  }
}
`;

const CURL_FRAG = `#version 300 es
precision mediump float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
uniform sampler2D uVelocity;
out vec4 fragColor;

void main() {
  float L = texture(uVelocity, vL).y;
  float R = texture(uVelocity, vR).y;
  float T = texture(uVelocity, vT).x;
  float B = texture(uVelocity, vB).x;
  float vorticity = R - L - T + B;
  fragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
}
`;

const VORTICITY_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float uCurlStrength;
uniform float uDt;
out vec4 fragColor;

void main() {
  float L = texture(uCurl, vL).x;
  float R = texture(uCurl, vR).x;
  float T = texture(uCurl, vT).x;
  float B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;

  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= uCurlStrength * C;
  force.y *= -1.0;

  vec2 vel = texture(uVelocity, vUv).xy;
  vel += force * uDt;
  vel = clamp(vel, vec2(-1000.0), vec2(1000.0));
  fragColor = vec4(vel, 0.0, 1.0);
}
`;

const DIVERGENCE_FRAG = `#version 300 es
precision mediump float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
uniform sampler2D uVelocity;
out vec4 fragColor;

void main() {
  float L = texture(uVelocity, vL).x;
  float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y;
  float B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;

  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;

  float div = 0.5 * (R - L + T - B);
  fragColor = vec4(div, 0.0, 0.0, 1.0);
}
`;

const CLEAR_FRAG = `#version 300 es
precision mediump float;
in vec2 vUv;
uniform sampler2D uTexture;
uniform float uValue;
out vec4 fragColor;

void main() {
  fragColor = uValue * texture(uTexture, vUv);
}
`;

const PRESSURE_FRAG = `#version 300 es
precision mediump float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
out vec4 fragColor;

void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  float divergence = texture(uDivergence, vUv).x;
  float pressure = (L + R + B + T - divergence) * 0.25;
  fragColor = vec4(pressure, 0.0, 0.0, 1.0);
}
`;

const GRADIENT_SUBTRACT_FRAG = `#version 300 es
precision mediump float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
out vec4 fragColor;

void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  vec2 vel = texture(uVelocity, vUv).xy;
  vel.xy -= vec2(R - L, T - B);
  fragColor = vec4(vel, 0.0, 1.0);
}
`;

const ADVECT_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uTexelSize;
uniform vec2 uVelocityRes;
uniform vec2 uSourceRes;
uniform float uDt;
uniform float uDissipation;
uniform int uManualBilinear;
out vec4 fragColor;

vec4 bilerp(sampler2D sam, vec2 uv, vec2 res) {
  vec2 st = uv * res - 0.5;
  vec2 iuv = floor(st);
  vec2 fuv = fract(st);
  vec2 inv = 1.0 / res;
  vec4 a = texture(sam, (iuv + vec2(0.5, 0.5)) * inv);
  vec4 b = texture(sam, (iuv + vec2(1.5, 0.5)) * inv);
  vec4 c = texture(sam, (iuv + vec2(0.5, 1.5)) * inv);
  vec4 d = texture(sam, (iuv + vec2(1.5, 1.5)) * inv);
  return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
}

void main() {
  vec2 vel = uManualBilinear == 1
    ? bilerp(uVelocity, vUv, uVelocityRes).xy
    : texture(uVelocity, vUv).xy;

  vec2 coord = clamp(vUv - uDt * vel * uTexelSize, vec2(0.001), vec2(0.999));
  vec4 result = uManualBilinear == 1
    ? bilerp(uSource, coord, uSourceRes)
    : texture(uSource, coord);

  float decay = 1.0 + uDissipation * uDt;
  fragColor = result / decay;
}
`;

// Crisp natural liquid surface cutout driven purely by the Navier-Stokes dye field
const DISPLAY_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
uniform sampler2D uMask;
uniform sampler2D uUnderlay;
uniform vec2 uMaskRes;
uniform int uManualBilinear;
out vec4 fragColor;

float sampleMask(vec2 uv) {
  if (uManualBilinear == 0) {
    return texture(uMask, uv).r;
  }
  vec2 st = uv * uMaskRes - 0.5;
  vec2 iuv = floor(st);
  vec2 fuv = fract(st);
  vec2 inv = 1.0 / uMaskRes;
  float a = texture(uMask, (iuv + vec2(0.5, 0.5)) * inv).r;
  float b = texture(uMask, (iuv + vec2(1.5, 0.5)) * inv).r;
  float c = texture(uMask, (iuv + vec2(0.5, 1.5)) * inv).r;
  float d = texture(uMask, (iuv + vec2(1.5, 1.5)) * inv).r;
  return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
}

void main() {
  float m = sampleMask(vUv);
  if (m <= 0.01) {
    fragColor = vec4(0.0);
    return;
  }

  // Genuine fluid surface normal for subtle liquid-lens edge refraction
  float l = sampleMask(vL);
  float r = sampleMask(vR);
  float t = sampleMask(vT);
  float b = sampleMask(vB);
  vec2 grad = vec2(l - r, b - t);

  float threshold = 0.24;
  float aa = max(fwidth(m) * 1.15, 0.008);
  float alpha = smoothstep(threshold - aa, threshold + aa, m);

  if (alpha <= 0.001) {
    fragColor = vec4(0.0);
    return;
  }

  // Subtle refraction near liquid lip while keeping inner area crisp and undistorted
  float edgeMask = smoothstep(threshold, threshold + 0.14, m) * (1.0 - smoothstep(threshold + 0.14, threshold + 0.35, m));
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y) + grad * 0.012 * edgeMask;
  vec3 underColor = texture(uUnderlay, clamp(uv, vec2(0.001), vec2(0.999))).rgb;

  fragColor = vec4(underColor * alpha, alpha);
}
`;

export function createWebGLFluidEngine(canvas, underlayCanvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });

  if (!gl) return null;

  const extFloat = gl.getExtension('EXT_color_buffer_float');
  const extHalfFloat = gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const extHalfLinear = gl.getExtension('OES_texture_half_float_linear');

  if (!extFloat && !extHalfFloat) {
    return null;
  }

  const texType = gl.HALF_FLOAT;
  const filter = extHalfLinear ? gl.LINEAR : gl.NEAREST;
  const manualBilinear = extHalfLinear ? 0 : 1;

  let simW = 160;
  let simH = 90;
  let dyeW = 512;
  let dyeH = 288;

  let velocityFBO;
  let maskFBO;
  let divergenceFBO;
  let curlFBO;
  let pressureFBO;
  let underlayTex;
  let quadVAO;
  let quadVBO;

  const programs = {};

  try {
    programs.splat = createProgram(gl, VERT_SRC, SPLAT_FRAG);
    programs.curl = createProgram(gl, VERT_SRC, CURL_FRAG);
    programs.vorticity = createProgram(gl, VERT_SRC, VORTICITY_FRAG);
    programs.divergence = createProgram(gl, VERT_SRC, DIVERGENCE_FRAG);
    programs.clear = createProgram(gl, VERT_SRC, CLEAR_FRAG);
    programs.pressure = createProgram(gl, VERT_SRC, PRESSURE_FRAG);
    programs.gradientSubtract = createProgram(gl, VERT_SRC, GRADIENT_SUBTRACT_FRAG);
    programs.advect = createProgram(gl, VERT_SRC, ADVECT_FRAG);
    programs.display = createProgram(gl, VERT_SRC, DISPLAY_FRAG);

    quadVAO = gl.createVertexArray();
    gl.bindVertexArray(quadVAO);
    quadVBO = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVBO);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    Object.values(programs).forEach((prog) => {
      const loc = gl.getAttribLocation(prog, 'aPosition');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    });

    const initSimBuffers = () => {
      const aspect = Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight);
      simW = aspect >= 1 ? Math.round(160 * aspect) : 160;
      simH = aspect >= 1 ? 160 : Math.round(160 / aspect);

      dyeW = aspect >= 1 ? Math.round(512 * aspect) : 512;
      dyeH = aspect >= 1 ? 512 : Math.round(512 / aspect);

      velocityFBO?.destroy();
      maskFBO?.destroy();
      divergenceFBO?.destroy();
      curlFBO?.destroy();
      pressureFBO?.destroy();

      velocityFBO = createDoubleFBO(gl, simW, simH, gl.RGBA16F, gl.RGBA, texType, filter);
      maskFBO = createDoubleFBO(gl, dyeW, dyeH, gl.RGBA16F, gl.RGBA, texType, filter);
      divergenceFBO = createFBO(gl, simW, simH, gl.R16F, gl.RED, texType, gl.NEAREST);
      curlFBO = createFBO(gl, simW, simH, gl.R16F, gl.RED, texType, gl.NEAREST);
      pressureFBO = createDoubleFBO(gl, simW, simH, gl.R16F, gl.RED, texType, gl.NEAREST);
    };

    initSimBuffers();

    underlayTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, underlayTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const uploadUnderlay = () => {
      gl.bindTexture(gl.TEXTURE_2D, underlayTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, underlayCanvas);
    };

    uploadUnderlay();

    const blit = (target) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
      gl.viewport(
        0,
        0,
        target ? target.width : canvas.width,
        target ? target.height : canvas.height
      );
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const splat = (xNorm, yNorm, dx, dy, radius = 0.0022, dyeStrength = 0.85) => {
      const aspect = canvas.width / Math.max(1, canvas.height);

      gl.useProgram(programs.splat);
      gl.uniform2f(gl.getUniformLocation(programs.splat, 'uTexelSize'), velocityFBO.read.texelSizeX, velocityFBO.read.texelSizeY);
      gl.uniform1f(gl.getUniformLocation(programs.splat, 'uAspect'), aspect);
      gl.uniform2f(gl.getUniformLocation(programs.splat, 'uPoint'), xNorm, 1.0 - yNorm);
      gl.uniform1f(gl.getUniformLocation(programs.splat, 'uRadius'), radius);

      // Velocity impulse
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocityFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.splat, 'uTarget'), 0);
      gl.uniform1i(gl.getUniformLocation(programs.splat, 'uIsMask'), 0);
      gl.uniform3f(gl.getUniformLocation(programs.splat, 'uValue'), dx, -dy, 0.0);
      blit(velocityFBO.write);
      velocityFBO.swap();

      // Dye mask impulse
      gl.uniform2f(gl.getUniformLocation(programs.splat, 'uTexelSize'), maskFBO.read.texelSizeX, maskFBO.read.texelSizeY);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, maskFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.splat, 'uTarget'), 0);
      gl.uniform1i(gl.getUniformLocation(programs.splat, 'uIsMask'), 1);
      gl.uniform3f(
        gl.getUniformLocation(programs.splat, 'uValue'),
        dyeStrength,
        dyeStrength,
        dyeStrength
      );
      blit(maskFBO.write);
      maskFBO.swap();
    };

    const step = (dt) => {
      const clampedDt = Math.min(dt, 0.02);

      // 1. Curl
      gl.useProgram(programs.curl);
      gl.uniform2f(
        gl.getUniformLocation(programs.curl, 'uTexelSize'),
        velocityFBO.read.texelSizeX,
        velocityFBO.read.texelSizeY
      );
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocityFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.curl, 'uVelocity'), 0);
      blit(curlFBO);

      // 2. Vorticity confinement (genuine swirling fluid eddies)
      gl.useProgram(programs.vorticity);
      gl.uniform2f(
        gl.getUniformLocation(programs.vorticity, 'uTexelSize'),
        velocityFBO.read.texelSizeX,
        velocityFBO.read.texelSizeY
      );
      gl.uniform1f(gl.getUniformLocation(programs.vorticity, 'uCurlStrength'), 26.0);
      gl.uniform1f(gl.getUniformLocation(programs.vorticity, 'uDt'), clampedDt);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocityFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.vorticity, 'uVelocity'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, curlFBO.tex);
      gl.uniform1i(gl.getUniformLocation(programs.vorticity, 'uCurl'), 1);
      blit(velocityFBO.write);
      velocityFBO.swap();

      // 3. Divergence
      gl.useProgram(programs.divergence);
      gl.uniform2f(
        gl.getUniformLocation(programs.divergence, 'uTexelSize'),
        velocityFBO.read.texelSizeX,
        velocityFBO.read.texelSizeY
      );
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocityFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.divergence, 'uVelocity'), 0);
      blit(divergenceFBO);

      // 4. Damp pressure before Jacobi iterations
      gl.useProgram(programs.clear);
      gl.uniform2f(
        gl.getUniformLocation(programs.clear, 'uTexelSize'),
        pressureFBO.read.texelSizeX,
        pressureFBO.read.texelSizeY
      );
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pressureFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.clear, 'uTexture'), 0);
      gl.uniform1f(gl.getUniformLocation(programs.clear, 'uValue'), 0.8);
      blit(pressureFBO.write);
      pressureFBO.swap();

      // 5. Pressure Jacobi solver (makes fluid incompressible)
      gl.useProgram(programs.pressure);
      gl.uniform2f(
        gl.getUniformLocation(programs.pressure, 'uTexelSize'),
        pressureFBO.read.texelSizeX,
        pressureFBO.read.texelSizeY
      );
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, divergenceFBO.tex);
      gl.uniform1i(gl.getUniformLocation(programs.pressure, 'uDivergence'), 0);

      for (let i = 0; i < 16; i++) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, pressureFBO.read.tex);
        gl.uniform1i(gl.getUniformLocation(programs.pressure, 'uPressure'), 1);
        blit(pressureFBO.write);
        pressureFBO.swap();
      }

      // 6. Subtract pressure gradient from velocity
      gl.useProgram(programs.gradientSubtract);
      gl.uniform2f(
        gl.getUniformLocation(programs.gradientSubtract, 'uTexelSize'),
        velocityFBO.read.texelSizeX,
        velocityFBO.read.texelSizeY
      );
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pressureFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.gradientSubtract, 'uPressure'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, velocityFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.gradientSubtract, 'uVelocity'), 1);
      blit(velocityFBO.write);
      velocityFBO.swap();

      // 7. Advect velocity
      gl.useProgram(programs.advect);
      gl.uniform2f(
        gl.getUniformLocation(programs.advect, 'uTexelSize'),
        velocityFBO.read.texelSizeX,
        velocityFBO.read.texelSizeY
      );
      gl.uniform2f(gl.getUniformLocation(programs.advect, 'uVelocityRes'), simW, simH);
      gl.uniform2f(gl.getUniformLocation(programs.advect, 'uSourceRes'), simW, simH);
      gl.uniform1f(gl.getUniformLocation(programs.advect, 'uDt'), clampedDt);
      gl.uniform1f(gl.getUniformLocation(programs.advect, 'uDissipation'), 1.8);
      gl.uniform1i(gl.getUniformLocation(programs.advect, 'uManualBilinear'), manualBilinear);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocityFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.advect, 'uVelocity'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, velocityFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.advect, 'uSource'), 1);
      blit(velocityFBO.write);
      velocityFBO.swap();

      // 8. Advect dye peel mask
      gl.uniform2f(
        gl.getUniformLocation(programs.advect, 'uTexelSize'),
        velocityFBO.read.texelSizeX,
        velocityFBO.read.texelSizeY
      );
      gl.uniform2f(gl.getUniformLocation(programs.advect, 'uSourceRes'), dyeW, dyeH);
      gl.uniform1f(gl.getUniformLocation(programs.advect, 'uDissipation'), 1.35);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocityFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.advect, 'uVelocity'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, maskFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.advect, 'uSource'), 1);
      blit(maskFBO.write);
      maskFBO.swap();

      // 9. Composite crisp liquid cutout onto canvas
      gl.useProgram(programs.display);
      gl.uniform2f(
        gl.getUniformLocation(programs.display, 'uTexelSize'),
        maskFBO.read.texelSizeX,
        maskFBO.read.texelSizeY
      );
      gl.uniform2f(gl.getUniformLocation(programs.display, 'uMaskRes'), dyeW, dyeH);
      gl.uniform1i(gl.getUniformLocation(programs.display, 'uManualBilinear'), manualBilinear);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, maskFBO.read.tex);
      gl.uniform1i(gl.getUniformLocation(programs.display, 'uMask'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, underlayTex);
      gl.uniform1i(gl.getUniformLocation(programs.display, 'uUnderlay'), 1);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const resize = () => {
      initSimBuffers();
      uploadUnderlay();
    };

    const destroy = () => {
      velocityFBO?.destroy();
      maskFBO?.destroy();
      divergenceFBO?.destroy();
      curlFBO?.destroy();
      pressureFBO?.destroy();
      if (underlayTex) gl.deleteTexture(underlayTex);
      if (quadVBO) gl.deleteBuffer(quadVBO);
      if (quadVAO) gl.deleteVertexArray(quadVAO);
      Object.values(programs).forEach((p) => gl.deleteProgram(p));
    };

    return { splat, step, resize, uploadUnderlay, destroy, mode: 'webgl2' };
  } catch {
    return null;
  }
}

/**
 * Fallback Canvas2D crisp liquid droplet engine.
 */
export function createCanvas2DFluidEngine(canvas, underlayCanvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d');
  const drops = [];

  const syncSize = () => {
    maskCanvas.width = canvas.width;
    maskCanvas.height = canvas.height;
  };
  syncSize();

  const splat = (xNorm, yNorm, dx, dy, radius = 0.0024, dyeStrength = 0.92) => {
    const baseR = Math.max(36, Math.sqrt(radius) * Math.min(canvas.width, canvas.height) * 1.25);
    drops.push({
      x: xNorm * canvas.width,
      y: yNorm * canvas.height,
      vx: dx * 0.06,
      vy: dy * 0.06,
      r: baseR,
      life: Math.min(1, dyeStrength * 1.1),
      seed: Math.random() * Math.PI * 2,
    });
    if (drops.length > 80) drops.shift();
  };

  const step = (dt, timeSec) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!drops.length) return;

    maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);

    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.x += d.vx * dt * 60;
      d.y += d.vy * dt * 60;
      d.vx *= 0.92;
      d.vy *= 0.92;
      d.life -= dt * 0.72;

      if (d.life <= 0.02) {
        drops.splice(i, 1);
        continue;
      }

      const r = d.r * Math.pow(d.life, 0.55);
      const wobble = 1 + Math.sin(timeSec * 4 + d.seed) * 0.1;

      maskCtx.save();
      maskCtx.translate(d.x, d.y);
      maskCtx.scale(wobble, 2 - wobble);
      maskCtx.fillStyle = '#ffffff';
      maskCtx.beginPath();
      maskCtx.arc(0, 0, r, 0, Math.PI * 2);
      maskCtx.fill();
      maskCtx.restore();
    }

    ctx.save();
    ctx.drawImage(maskCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(underlayCanvas, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  };

  return {
    splat,
    step,
    resize: syncSize,
    uploadUnderlay: () => {},
    destroy: () => {},
    mode: 'canvas2d',
  };
}
