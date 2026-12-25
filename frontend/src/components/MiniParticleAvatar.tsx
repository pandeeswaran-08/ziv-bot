import { useEffect, useRef } from 'react';
import { useTheme } from './ThemeContext';

interface MiniParticleAvatarProps {
  pulseKey?: number;
  className?: string;
}

export function MiniParticleAvatar({ pulseKey = 0, className = 'w-full h-full' }: MiniParticleAvatarProps) {
  const { isDark } = useTheme();
  const isDarkRef = useRef(isDark);
  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseRef = useRef(0);

  useEffect(() => {
    if (pulseKey > 0) {
      pulseRef.current = 1.0;
    }
  }, [pulseKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
    if (!gl) return;

    let seed = 42;
    const rand = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const count = 900;
    const pos = new Float32Array(count * 3);
    const nor = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const y = -0.9 + rand() * 1.9;
      const a = rand() * Math.PI * 2;
      let rx = 0.35;
      let rz = 0.38;
      if (y > 0.0) {
        const t = (y - 0.5) / 0.5;
        const c = Math.sqrt(Math.max(0, 1 - t * t));
        rx = 0.37 * c * (1 + 0.25 * t);
        rz = 0.42 * c * (1 + 0.15 * t);
      } else {
        const u = Math.min(1, -y / 0.8);
        rx = 0.16 + 0.72 * u;
        rz = 0.16 + 0.22 * u;
      }
      const x = rx * Math.cos(a);
      const z = rz * Math.sin(a);
      pos[i * 3] = x;
      pos[i * 3 + 1] = y - 0.05;
      pos[i * 3 + 2] = z;
      const l = Math.hypot(x, y * 0.2, z) || 1;
      nor[i * 3] = x / l;
      nor[i * 3 + 1] = (y * 0.2) / l;
      nor[i * 3 + 2] = z / l;
    }

    const vs = `
      attribute vec3 aPos;
      attribute vec3 aNor;
      uniform float uTime;
      uniform float uPulse;
      varying float vLit;
      void main() {
        vec3 p = aPos;
        float ang = sin(uTime * 0.7) * 0.18;
        float c = cos(ang), s = sin(ang);
        p.xz = mat2(c, -s, s, c) * p.xz;
        vec3 n = aNor;
        n.xz = mat2(c, -s, s, c) * n.xz;
        float rim = 1.0 - max(0.0, n.z);
        vLit = clamp(0.18 + pow(rim, 1.8) * 0.9 + uPulse * 0.35, 0.0, 1.0);
        gl_Position = vec4(p.x * 0.95, p.y * 0.95, 0.0, 1.0);
        gl_PointSize = 1.8 + rim * 1.4;
      }
    `;
    const fs = `
      precision mediump float;
      uniform vec3 uColor;
      varying float vLit;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        if (dot(d, d) > 0.25) discard;
        gl_FragColor = vec4(uColor * vLit, vLit);
      }
    `;

    function comp(type: number, src: string) {
      if (!gl) return null;
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    }
    const prog = gl.createProgram();
    const vsShader = comp(gl.VERTEX_SHADER, vs);
    const fsShader = comp(gl.FRAGMENT_SHADER, fs);
    if (!prog || !vsShader || !fsShader) return;
    gl.attachShader(prog, vsShader);
    gl.attachShader(prog, fsShader);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const bufP = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufP);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    const locP = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(locP);
    gl.vertexAttribPointer(locP, 3, gl.FLOAT, false, 0, 0);

    const bufN = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufN);
    gl.bufferData(gl.ARRAY_BUFFER, nor, gl.STATIC_DRAW);
    const locN = gl.getAttribLocation(prog, 'aNor');
    gl.enableVertexAttribArray(locN);
    gl.vertexAttribPointer(locN, 3, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uPulse = gl.getUniformLocation(prog, 'uPulse');
    const uColor = gl.getUniformLocation(prog, 'uColor');

    let rafId = 0;
    function draw(now: number) {
      if (!gl || !canvas) return;
      if (!document.hidden) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(1, canvas.clientWidth * dpr);
        const h = Math.max(1, canvas.clientHeight * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        if (isDarkRef.current) {
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
          gl.uniform3f(uColor, 1.0, 0.85, 0.70);
        } else {
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.uniform3f(uColor, 0.58, 0.31, 0.07);
        }
        pulseRef.current *= 0.94;
        gl.uniform1f(uTime, now * 0.001);
        gl.uniform1f(uPulse, pulseRef.current);
        gl.drawArrays(gl.POINTS, 0, count);
      }
      rafId = requestAnimationFrame(draw);
    }
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
