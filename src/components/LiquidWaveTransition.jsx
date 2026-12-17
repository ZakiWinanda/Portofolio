import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'motion/react';
import { usePortfolioData } from '../context/usePortfolioData';

gsap.registerPlugin(ScrollTrigger);

const VERT_SRC = `#version 300 es
precision highp float;
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 vUv;
uniform float uTime;
uniform float uProgress;
uniform float uAspect;
uniform vec3 uColor;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.08;
    a *= 0.5;
  }
  return v;
}

void main() {
  // Base rising water level driven by scroll progress (from bottom edge upward)
  float baseHeight = mix(0.14, 0.88, uProgress);

  // Broad surging wave + jagged liquid splash crest
  float x = vUv.x * uAspect;
  float broadWave =
    sin(x * 1.85 + uProgress * 4.2 + uTime * 0.55) * 0.075 +
    cos(x * 3.1 - uProgress * 3.4 - uTime * 0.4) * 0.045;

  float splashNoise = fbm(vec2(x * 2.8, uProgress * 2.4 + uTime * 0.22));
  float fineSpray = fbm(vec2(x * 9.5 + 11.2, uProgress * 4.0 - uTime * 0.35));

  float crest = baseHeight + broadWave + (splashNoise - 0.5) * 0.28 + (fineSpray - 0.5) * 0.07;

  // Detached splash droplets bursting above the crest
  float aboveCrest = vUv.y - crest;
  float splashZone = smoothstep(0.32, 0.0, aboveCrest) * step(0.0, aboveCrest);
  float dropletField = fbm(vec2(x * 7.2, vUv.y * 8.5 - uProgress * 3.6 - uTime * 0.45));
  float droplets = dropletField * splashZone;

  float isLiquid = max(
    smoothstep(crest + 0.008, crest - 0.008, vUv.y),
    smoothstep(0.56, 0.61, droplets)
  );

  // Guarantee solid seamless base at the bottom edge connecting to the Contact section
  isLiquid = max(isLiquid, smoothstep(0.04, 0.0, vUv.y));

  fragColor = vec4(uColor * isLiquid, isLiquid);
}
`;

function hexToRgbNorm(hex) {
  const clean = (hex || '#eb4a2d').replace('#', '');
  if (clean.length !== 6) return [0.92, 0.29, 0.18];
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

/**
 * Full-width upward liquid splash transition sitting seamlessly above the Contact section.
 * Driven by GSAP ScrollTrigger progress + WebGL2 FBM splash shader (with SVG/Canvas fallback).
 */
export function LiquidWaveTransition({ variant = 'to-accent', mobileOnly = false }) {
  const isToDark = variant === 'to-dark';
  const { data } = usePortfolioData();
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const progressRef = useRef(0.15);
  const accentRef = useRef(isToDark ? [0, 0, 0] : hexToRgbNorm(data.accentColor));
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    accentRef.current = isToDark ? [0, 0, 0] : hexToRgbNorm(data.accentColor);
  }, [data.accentColor, isToDark]);

  useEffect(() => {
    if (reduceMotion || !wrapRef.current) return;

    const trigger = ScrollTrigger.create({
      trigger: wrapRef.current,
      start: 'top bottom',
      end: 'bottom 35%',
      scrub: true,
      onUpdate: (self) => {
        progressRef.current = self.progress;
      },
    });

    return () => trigger.kill();
  }, [reduceMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || reduceMotion) return;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
    });

    if (!gl) return;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const loc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const syncSize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    syncSize();

    const resizeObs = new ResizeObserver(syncSize);
    resizeObs.observe(wrap);

    let rafId;
    const render = (now) => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && rect.bottom > -40 && rect.top < window.innerHeight + 40) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.uniform1f(gl.getUniformLocation(program, 'uTime'), now / 1000);
        gl.uniform1f(gl.getUniformLocation(program, 'uProgress'), progressRef.current);
        gl.uniform1f(
          gl.getUniformLocation(program, 'uAspect'),
          canvas.width / Math.max(1, canvas.height)
        );
        const [r, g, b] = accentRef.current;
        gl.uniform3f(gl.getUniformLocation(program, 'uColor'), r, g, b);
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      gl.deleteBuffer(vbo);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, [reduceMotion]);

  if (reduceMotion) {
    return (
      <div
        className={`w-full h-16 -mt-px ${
          isToDark
            ? 'bg-gradient-to-b from-[var(--accent)] to-[#000000]'
            : 'bg-gradient-to-b from-[#000000] to-[var(--accent)]'
        } ${mobileOnly ? 'md:hidden' : ''}`}
      />
    );
  }

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={`relative w-full h-[150px] sm:h-[230px] md:h-[320px] pointer-events-none overflow-hidden -mt-px ${
        isToDark ? 'bg-[var(--accent)]' : 'bg-[#000000]'
      } ${mobileOnly ? 'md:hidden' : ''}`}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
