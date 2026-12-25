import { useEffect, useRef } from 'react';

export type AgentStateId =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'voice'
  | 'research'
  | 'review'
  | 'analyse'
  | 'reading'
  | 'speaking'
  | 'streaming'
  | 'error'
  | 'asleep';

export interface AgentStateMeta {
  id: AgentStateId;
  label: string;
  note: string;
}

export const AGENT_STATES: AgentStateMeta[] = [
  { id: 'idle', label: 'Idle', note: 'At rest. Looks at the cursor; particles part around it.' },
  { id: 'listening', label: 'Listening', note: 'Head dips forward and the face brightens, as if leaning in.' },
  { id: 'thinking', label: 'Thinking', note: 'Looks up and away. Bands circle the head; waves climb the body.' },
  { id: 'voice', label: 'Voice', note: 'Rings spread from both ears, pulsing with the voice.' },
  { id: 'research', label: 'Research', note: 'A turning grid of latitude and longitude.' },
  { id: 'review', label: 'Review', note: 'A beam sweeps down the face, leaving lines of text behind it.' },
  { id: 'analyse', label: 'Analyse', note: 'Columns rise and fall through the chest.' },
  { id: 'reading', label: 'Reading', note: 'Two eyes open, blink, and flick along a line of text.' },
  { id: 'speaking', label: 'Speaking', note: 'A voice line where a mouth would be, opening into a waveform.' },
  { id: 'streaming', label: 'Streaming', note: 'Particles keep leaving both sides of the head and fading out.' },
  { id: 'error', label: 'Error', note: 'Slices of the figure slip sideways and flare.' },
  { id: 'asleep', label: 'Asleep', note: 'Head dropped, light almost out, breathing slowly.' },
];

const BUST_TOP = 1;
const BUST_BOTTOM = -1.1;
const BUST_LIFT = 0.05;
const NECK = 0.16;
const SHOULDER = 1.0;
const COLLAR = -0.1;
const EYE = { x: 0.15, y: BUST_LIFT + 0.47, halfWidth: 0.066, halfHeight: 0.02 };

function mulberry(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

function smooth(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function smoothMax(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

function normalize(v: [number, number, number]): [number, number, number] {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function collect(count: number, each: (i: number) => [[number, number, number], [number, number, number]]) {
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const [p, n] = each(i);
    pos.set(p, i * 3);
    nor.set(n, i * 3);
  }
  return { pos, nor };
}

function section(y: number) {
  const t = (y - 0.5) / 0.5;
  let hx = 0;
  let hz = 0;
  if (Math.abs(t) < 1) {
    const c = Math.sqrt(1 - t * t);
    hx = 0.37 * c * (1 + 0.3 * t);
    hz = 0.42 * c * (1 + 0.2 * t);
  }
  let bx = 0;
  let bz = 0;
  if (y < 0.3) {
    const slope = NECK + (COLLAR - y) * 1.9;
    bx = -smoothMax(-smoothMax(NECK, slope, 0.16), -SHOULDER, 0.3);
    bz = NECK + 0.14 * smooth(COLLAR, COLLAR - 0.5, y);
  }
  return {
    rx: smoothMax(hx, bx, 0.03),
    rz: smoothMax(hz, bz, 0.03),
    cz: -0.03 + 0.07 * smooth(-0.1, 0.25, y),
    n: 2 + 0.6 * smooth(COLLAR - 0.05, COLLAR - 0.55, y),
  };
}

function bustPoint(y: number, theta: number): [number, number, number] {
  const { rx, rz, cz, n } = section(y);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const e = 2 / n;
  return [rx * Math.sign(c) * Math.abs(c) ** e, y, cz + rz * Math.sign(s) * Math.abs(s) ** e];
}

function buildBust(count: number) {
  const rand = mulberry(7);
  const STEPS = 500;
  const dy = (BUST_TOP - BUST_BOTTOM) / STEPS;
  const cdf = new Float32Array(STEPS);
  let total = 0;
  for (let i = 0; i < STEPS; i++) {
    const a = section(BUST_TOP - i * dy);
    const b = section(BUST_TOP - (i + 1) * dy);
    const girth = a.rx + a.rz + b.rx + b.rz;
    const slope = Math.hypot(dy, (b.rx + b.rz - a.rx - a.rz) / 2);
    total += girth * slope;
    cdf[i] = total;
  }
  const EPS = 0.004;
  return collect(count, () => {
    const pick = rand() * total;
    let lo = 0;
    let hi = STEPS - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < pick) lo = mid + 1;
      else hi = mid;
    }
    const y = BUST_TOP - (lo + rand()) * dy;
    const { rx, rz } = section(y);
    const big = Math.max(rx, rz) || 1;
    let theta = 0;
    for (let tries = 0; tries < 12; tries++) {
      theta = rand() * Math.PI * 2;
      const speed = Math.hypot(rx * Math.sin(theta), rz * Math.cos(theta));
      if (rand() * big <= speed) break;
    }
    const p = bustPoint(y, theta);
    const a = bustPoint(y, theta + EPS);
    const b = bustPoint(y, theta - EPS);
    const c = bustPoint(y + EPS, theta);
    const d = bustPoint(y - EPS, theta);
    const tu = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const tv = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    let n = normalize([
      tu[1] * tv[2] - tu[2] * tv[1],
      tu[2] * tv[0] - tu[0] * tv[2],
      tu[0] * tv[1] - tu[1] * tv[0],
    ]);
    const out = p[0] * n[0] + (Math.max(0, y - 0.5) + 0.05) * n[1] + (p[2] - section(y).cz) * n[2];
    if (out < 0) n = [-n[0], -n[1], -n[2]];
    p[1] += BUST_LIFT;
    return [p, n];
  });
}

function buildEyes(count: number) {
  const rand = mulberry(83);
  return collect(count, (i) => {
    const side = i % 2 === 0 ? 1 : -1;
    let u = 0;
    let v = 0;
    do {
      u = rand() * 2 - 1;
      v = rand() * 2 - 1;
    } while (Math.abs(v) > (1 - u * u) ** 0.7);
    const x = side * (EYE.x + u * EYE.halfWidth);
    const y = EYE.y + v * EYE.halfHeight + 0.012 * u;
    const { rx, rz, cz, n } = section(y - BUST_LIFT);
    const fx = Math.min(0.999, Math.abs(x) / rx);
    const depth = (1 - fx ** n) ** (1 / n);
    const z = cz + rz * depth + 0.006;
    return [[x, y, z], normalize([x / (rx * rx), 0, (rz * depth) / (rz * rz)])];
  });
}

const VERT = `
  attribute vec3 aPos;
  attribute vec3 aNor;
  attribute vec3 aSeed;
  attribute float aKind;
  uniform vec2 uCenter;
  uniform vec2 uScale;
  uniform float uSize;
  uniform float uTime;
  uniform vec2 uBody;
  uniform vec2 uHead;
  uniform float uRoll;
  uniform vec3 uPointer;
  uniform vec2 uRipple;
  uniform float uListen;
  uniform float uThink;
  uniform float uGrid;
  uniform float uRows;
  uniform float uBars;
  uniform float uVoice;
  uniform float uEyes;
  uniform float uSpeak;
  uniform float uGlitch;
  uniform float uSleep;
  uniform float uShed;
  uniform float uLevel;
  uniform float uDensity;
  varying float vAlpha;
  const float CAMERA = 5.0;
  const float CHIN = ${BUST_LIFT.toFixed(3)};
  const vec2 EYE = vec2(${EYE.x.toFixed(3)}, ${EYE.y.toFixed(3)});
  const vec2 EYE_HALF = vec2(${EYE.halfWidth.toFixed(3)}, ${EYE.halfHeight.toFixed(3)});
  float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  vec3 turn(vec3 v, vec2 by) {
    float cy = cos(by.x), sy = sin(by.x), cp = cos(by.y), sp = sin(by.y);
    vec3 a = vec3(cy * v.x + sy * v.z, v.y, -sy * v.x + cy * v.z);
    return vec3(a.x, cp * a.y - sp * a.z, sp * a.y + cp * a.z);
  }
  void main() {
    vec3 n0 = normalize(aNor + 0.0001);
    float surface = 1.0 - step(0.5, aKind);
    float isEye = step(0.5, aKind);
    float hy = aPos.y - CHIN;
    float head = smoothstep(0.08, 0.26, hy);
    float front = smoothstep(0.0, 0.6, n0.z);
    float around = atan(aPos.x, aPos.z);
    float glow = 0.0;
    float lift = 0.0;

    glow += uListen * head * front * 0.16;
    float reach = distance(aPos, vec3(0.0, CHIN + 0.5, 0.35));
    float ring = exp(-pow((reach - uRipple.x * 1.7) * 8.0, 2.0)) * exp(-uRipple.x * 2.2) * uRipple.y;
    glow += ring * 0.8;
    lift += ring * 0.05;

    float band = floor(hy * 10.0);
    float speed = (hash(band) - 0.5) * 5.0;
    float streak = pow(0.5 + 0.5 * sin(around * 2.0 + uTime * speed + hash(band + 7.0) * 6.283), 5.0);
    float climb = pow(0.5 + 0.5 * sin(aPos.y * 7.0 - uTime * 4.5), 10.0);
    glow += uThink * mix(climb * 0.55, streak * 1.1, head);
    lift += uThink * head * streak * 0.035 * (0.5 + aSeed.z);

    float lat = smoothstep(0.9, 1.0, abs(sin(hy * 22.0)));
    float lon = smoothstep(0.9, 1.0, abs(sin(around * 4.0 + uTime * 0.5)));
    glow += uGrid * max(lat, lon) * mix(0.35, 1.0, head) * 0.9;

    float row = floor(aPos.y * 14.0);
    float inked = step(fract(aPos.y * 14.0), 0.3) * step(0.12, hash(row + 3.0));
    float belowChin = CHIN - aPos.y;
    float pageHalf = max(0.4 * smoothstep(0.1, -0.05, belowChin), clamp(0.16 + (belowChin - 0.1) * 1.9, 0.2, 1.0));
    float across = mix(aPos.x / (pageHalf * 1.8), around / 3.7, head) + 0.5;
    float text = inked * step(0.0, across) * step(across, 0.7 + 0.3 * hash(row));
    float page = mix(front, smoothstep(-0.45, 0.0, n0.z), head);
    float pass = min(fract(uTime * 0.28) / 0.6, 1.0);
    float beamY = 1.15 - pass * 2.4;
    float beam = exp(-pow((aPos.y - beamY) * 14.0, 2.0));
    glow += uRows * page * (text * smoothstep(beamY, beamY + 0.05, aPos.y) * mix(0.62, 0.34, head) + beam * 0.5);

    float cell = aPos.x * 8.0 + 0.5;
    float level = -1.0 + (0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * 1.6 + hash(floor(cell)) * 6.283))) * 2.0;
    float inColumn = step(0.18, fract(cell));
    float cap = exp(-pow((aPos.y - level) * 18.0, 2.0));
    glow += uBars * front * inColumn * (step(aPos.y, level) * 0.4 + cap * 0.9);

    float heard = distance(vec3(abs(aPos.x), aPos.yz), vec3(0.34, CHIN + 0.5, 0.0));
    float spread = pow(0.5 + 0.5 * sin(heard * 26.0 - uTime * 6.0), 4.0) * exp(-heard * 0.9);
    float entry = exp(-heard * heard * 40.0);
    glow += uVoice * (spread * (1.1 + uLevel * 1.5) + entry * (0.4 + uLevel * 0.9));
    lift += uVoice * spread * uLevel * 0.08;

    float blinkAt = fract(uTime * 0.23);
    float shut = smoothstep(0.0, 0.03, blinkAt) * (1.0 - smoothstep(0.03, 0.09, blinkAt));
    float open = uEyes * (1.0 - 0.93 * shut);
    float stop = floor(fract(uTime * 0.42) * 5.0) / 4.0;
    float gaze = (stop - 0.5) * 0.05 * uEyes;
    vec3 home = aPos;
    if (isEye > 0.5) {
      home.y = EYE.y + (home.y - EYE.y) * open;
      home.x += gaze;
    }
    float eyeSide = sign(aPos.x - gaze + 0.0001);
    vec2 fromEye = vec2(abs(aPos.x - gaze) - EYE.x, aPos.y - EYE.y);
    vec2 eyeSq = EYE_HALF * EYE_HALF;
    float halo = exp(-(fromEye.x * fromEye.x / (3.2 * eyeSq.x) + fromEye.y * fromEye.y / (10.0 * eyeSq.y)));
    float drawn = open * exp(-(fromEye.x * fromEye.x / (2.0 * eyeSq.x) + fromEye.y * fromEye.y / (4.4 * eyeSq.y))) * front * head * surface;
    float lineX = clamp(fromEye.x, -EYE_HALF.x * 0.8, EYE_HALF.x * 0.8);
    float outer = smoothstep(EYE.x - 1.7 * EYE_HALF.x, EYE.x - 0.9 * EYE_HALF.x, abs(aPos.x - gaze));
    float bridge = exp(-(aPos.x * aPos.x / (0.5 * EYE.x * EYE.x) + fromEye.y * fromEye.y / (14.0 * eyeSq.y)));
    home.x += eyeSide * (lineX - fromEye.x) * drawn * 0.55 * outer;
    home.y -= fromEye.y * drawn * 0.55 * outer;
    glow += drawn * 0.7 + open * (halo * 0.45 + bridge * 0.22) * front * head * surface;
    lift -= open * halo * outer * front * head * 0.03;
    vec2 inEye = vec2(abs(aPos.x) - EYE.x, aPos.y - EYE.y) / EYE_HALF;
    float core = exp(-(inEye.x * inEye.x * 1.1 + inEye.y * inEye.y * 2.6));

    float babble = abs(sin(uTime * 7.0) * sin(uTime * 2.3 + 1.0)) * (0.6 + 0.4 * sin(uTime * 13.0));
    float lips = max(0.0, 1.0 - abs(aPos.x / 0.21));
    float wave = (0.01 + 0.075 * babble * abs(sin(aPos.x * 46.0 + uTime * 9.0))) * lips;
    glow += uSpeak * step(abs(aPos.y - (CHIN + 0.3)), wave) * front * surface * 1.3;

    float slice = floor(aPos.y * 16.0);
    float beat = floor(uTime * 7.0);
    float slip = (hash(slice + beat * 1.7) - 0.5) * step(0.72, hash(slice * 3.1 + beat));
    home.x += uGlitch * slip * 0.22 * surface;
    glow += uGlitch * abs(slip) * 0.9;

    home *= 1.0 + uSleep * 0.012 * sin(uTime * 1.2);

    float leaving = uShed * step(aSeed.x, 0.32) * head * surface * smoothstep(0.1, 0.3, abs(aPos.x));
    float trip = fract(uTime * 0.25 + aSeed.y);
    home += leaving * 0.9 * vec3(sign(aPos.x) * trip * (0.5 + aSeed.z), trip * trip * 0.35 + (aSeed.z - 0.5) * trip * 0.3, (aSeed.x - 0.16) * trip);
    glow += leaving * (1.0 - trip) * 0.6;
    float fade = 1.0 - leaving * trip;

    vec3 drift = vec3(
      sin(uTime * (0.5 + aSeed.x) + aSeed.y * 6.283),
      cos(uTime * (0.4 + aSeed.y) + aSeed.z * 6.283),
      sin(uTime * (0.45 + aSeed.z) + aSeed.x * 6.283)
    );
    vec3 p = home + (drift * 0.007 + n0 * lift) * surface;

    float bend = smoothstep(-0.05, 0.3, hy);
    vec3 pivot = vec3(0.0, CHIN + 0.02, 0.0);
    p = turn(p - pivot, uHead * bend);
    vec3 n = turn(n0, uHead * bend);
    float cr = cos(uRoll * bend), sr = sin(uRoll * bend);
    p = vec3(cr * p.x - sr * p.y, sr * p.x + cr * p.y, p.z) + pivot;
    n = vec3(cr * n.x - sr * n.y, sr * n.x + cr * n.y, n.z);
    p = turn(p, uBody);
    n = turn(n, uBody);

    float persp = CAMERA / (CAMERA - p.z);
    vec2 screen = p.xy * persp;
    vec2 away = screen - uPointer.xy;
    float near = exp(-dot(away, away) * 14.0) * uPointer.z;
    screen += normalize(away + 0.0001) * near * 0.09;
    gl_Position = vec4(uCenter + screen * uScale, 0.0, 1.0);

    vec3 toCamera = normalize(vec3(-p.xy, CAMERA - p.z));
    float facing = dot(n, toCamera);
    float rim = pow(1.0 - clamp(abs(facing), 0.0, 1.0), 2.4);
    float key = max(dot(n, normalize(vec3(-0.5, 0.8, 0.55))), 0.0);
    float bounce = max(dot(n, normalize(vec3(0.0, -0.85, 0.5))), 0.0);
    float light = 0.07 + 0.45 * key * key + 1.1 * rim + 0.7 * pow(bounce, 3.0);
    light *= 1.0 - 0.3 * max(max(uGrid, uRows), max(uBars, max(uThink, max(uVoice, uEyes))));
    light += glow + near * 0.45;
    light = mix(light, 0.8 * open * core, isEye);
    light *= mix(1.0, 0.3 + 0.14 * sin(uTime * 1.2), uSleep);
    light *= fade;
    light *= mix(0.1, 1.0, smoothstep(-0.2, 0.15, facing));
    light *= smoothstep(-1.0, -0.3, mix(aPos.y, -0.5, uRows * 0.3));
    light *= 0.85 + 0.15 * sin(uTime * 1.3 + aSeed.x * 40.0);
    light *= uDensity;

    gl_PointSize = max(1.0, uSize * (0.8 + 0.7 * light) * persp * (0.75 + 0.5 * aSeed.y));
    vAlpha = clamp(light, 0.0, 1.0);
  }
`;

const FRAG = `
  precision mediump float;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.25, d) * vAlpha;
    gl_FragColor = vec4(a, a, a, a);
  }
`;

const POSE: Record<string, { yaw: number; pitch: number; roll: number; follow: number }> = {
  listening: { yaw: 0, pitch: 0.16, roll: 0, follow: 0.5 },
  thinking: { yaw: 0.34, pitch: -0.16, roll: 0, follow: 0.15 },
  voice: { yaw: 0, pitch: 0.05, roll: 0.12, follow: 0.2 },
  reading: { yaw: 0, pitch: 0.1, roll: 0, follow: 0.45 },
  error: { yaw: 0, pitch: 0.04, roll: -0.1, follow: 0.3 },
  asleep: { yaw: 0, pitch: 0.34, roll: 0.1, follow: 0 },
  streaming: { yaw: 0.25, pitch: -0.04, roll: 0, follow: 0.3 },
};
const REST = { yaw: 0, pitch: 0, roll: 0, follow: 1 };
const PATTERNS: Record<string, string> = {
  listening: 'uListen',
  thinking: 'uThink',
  research: 'uGrid',
  review: 'uRows',
  analyse: 'uBars',
  voice: 'uVoice',
  reading: 'uEyes',
  speaking: 'uSpeak',
  error: 'uGlitch',
  asleep: 'uSleep',
  streaming: 'uShed',
};

interface ParticleBustProps {
  state: AgentStateId;
  rippleKey?: number;
  rippleStrength?: number;
  slotClassName?: string;
}

export function ParticleBust({
  state,
  rippleKey = 0,
  rippleStrength = 0.9,
  slotClassName = 'relative w-full h-[300px] pointer-events-none',
}: ParticleBustProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<AgentStateId>(state);
  const rippleRef = useRef({ age: 100, strength: 0 });

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (rippleKey > 0) {
      rippleRef.current = { age: 0, strength: rippleStrength };
    }
  }, [rippleKey, rippleStrength]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const slot = slotRef.current;
    if (!canvas || !slot) return;

    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return;

    function compile(type: number, src: string) {
      if (!gl) return null;
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }

    const vert = compile(gl.VERTEX_SHADER, VERT);
    const frag = compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vert || !frag || !prog) return;
    gl.attachShader(prog, vert);
    gl.attachShader(prog, frag);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const surface = 22000;
    const eyes = 1800;
    const count = surface + eyes;
    const bust = buildBust(surface);
    const eyeShape = buildEyes(eyes);
    const targetPos = new Float32Array(count * 3);
    const nor = new Float32Array(count * 3);
    targetPos.set(bust.pos);
    targetPos.set(eyeShape.pos, surface * 3);
    nor.set(bust.nor);
    nor.set(eyeShape.nor, surface * 3);

    const kind = new Float32Array(count);
    kind.fill(1, surface);
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const stiff = new Float32Array(count);
    const seed = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      stiff[i] = 16 + Math.random() * 24;
      for (let k = 0; k < 3; k++) seed[i * 3 + k] = Math.random();
    }
    for (let i = 0; i < count * 3; i++) pos[i] = targetPos[i] + (Math.random() - 0.5) * 0.25;

    function attr(name: string, data: Float32Array, usage: number, size: number) {
      if (!gl || !prog) return null;
      const buf = gl.createBuffer();
      const loc = gl.getAttribLocation(prog, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      return buf;
    }

    const posBuf = attr('aPos', pos, gl.DYNAMIC_DRAW, 3);
    attr('aNor', nor, gl.STATIC_DRAW, 3);
    attr('aSeed', seed, gl.STATIC_DRAW, 3);
    attr('aKind', kind, gl.STATIC_DRAW, 1);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uCenter = u('uCenter');
    const uScale = u('uScale');
    const uSize = u('uSize');
    const uTime = u('uTime');
    const uBody = u('uBody');
    const uHead = u('uHead');
    const uRoll = u('uRoll');
    const uPointer = u('uPointer');
    const uRipple = u('uRipple');
    const uLevel = u('uLevel');
    const uDensity = u('uDensity');
    const patternKeys = Object.keys(PATTERNS);
    const patternUniforms = patternKeys.map((k) => u(PATTERNS[k]));
    const weights = patternKeys.map(() => 0);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    let frame = { width: 390, height: 340, cx: 195, cy: 170, unit: 130 };
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let time = 0;
    let headYaw = 0;
    let headPitch = 0;
    let headRoll = 0;
    let follow = 1;
    let lookX = 0;
    let lookY = 0;
    let px = 0;
    let py = 0;
    let presence = 0;
    let loud = 0;
    const pointer = { x: 0, y: 0, on: false };

    function measure() {
      if (!canvas || !slot || !gl) return;
      const c = canvas.getBoundingClientRect();
      const s = slot.getBoundingClientRect();
      if (!c.width || !c.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(c.width * dpr));
      const h = Math.max(1, Math.round(c.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      frame = {
        width: c.width,
        height: c.height,
        cx: s.left - c.left + s.width / 2,
        cy: s.top - c.top + s.height / 2,
        unit: s.height / 2.25,
      };
    }

    const ro = new ResizeObserver(measure);
    ro.observe(canvas);
    measure();

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.on = true;
    };
    const onPointerLeave = () => {
      pointer.on = false;
    };
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let last = performance.now();
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    function tick(now: number) {
      if (!gl || !canvas) return;
      if (document.hidden) {
        last = now;
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = reducedMotion ? 0.008 : Math.min(0.033, (now - last) / 1000);
      last = now;
      time += dt;
      rippleRef.current.age += dt;

      const damp = Math.exp(-dt * 7);
      for (let i = 0; i < count; i++) {
        const k = stiff[i] * dt;
        for (let j = i * 3, end = j + 3; j < end; j++) {
          const v = (vel[j] + (targetPos[j] - pos[j]) * k) * damp;
          vel[j] = v;
          pos[j] += v * dt;
        }
      }

      const active = stateRef.current;
      const ease = Math.min(1, dt * 3.0);
      patternKeys.forEach((k, i) => {
        weights[i] += ((active === k ? 1 : 0) - weights[i]) * ease;
      });
      const pose = POSE[active] ?? REST;
      headYaw += (pose.yaw - headYaw) * ease;
      headPitch += (pose.pitch - headPitch) * ease;
      headRoll += (pose.roll - headRoll) * ease;
      follow += (pose.follow - follow) * ease;

      const phrase = Math.max(0, Math.sin(time * 1.3)) ** 0.4;
      const syllable = 0.5 + 0.5 * Math.sin(time * 17 + Math.sin(time * 5.3) * 2);
      const heard = active === 'voice' ? 0.15 + 0.55 * phrase * syllable : 0;
      loud += (heard - loud) * Math.min(1, dt * 10);

      const rect = canvas.getBoundingClientRect();
      const ux = (pointer.x - rect.left - frame.cx) / frame.unit;
      const uy = -(pointer.y - rect.top - frame.cy) / frame.unit;
      const activePointer = pointer.on && active === 'idle';
      presence += ((activePointer ? 1 : 0) - presence) * Math.min(1, dt * 5);
      if (activePointer) {
        px += (ux - px) * Math.min(1, dt * 12);
        py += (uy - py) * Math.min(1, dt * 12);
      }
      lookX += ((activePointer ? clamp(ux / 3.5, -1, 1) : 0) - lookX) * Math.min(1, dt * 3);
      lookY += ((activePointer ? clamp(-uy / 3, -1, 1) : 0) - lookY) * Math.min(1, dt * 3);

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uCenter, (frame.cx / frame.width) * 2 - 1, 1 - (frame.cy / frame.height) * 2);
      gl.uniform2f(uScale, (frame.unit * 2) / frame.width, (frame.unit * 2) / frame.height);
      gl.uniform1f(uSize, Math.max(1, frame.unit * 0.0058) * dpr);
      gl.uniform1f(uDensity, clamp((frame.unit / 150) ** 0.9, 0.25, 1));
      gl.uniform1f(uTime, time);
      gl.uniform2f(uHead, headYaw + lookX * 0.5 * follow, headPitch + lookY * 0.24 * follow);
      gl.uniform2f(
        uBody,
        lookX * 0.12 * follow + Math.sin(time * 0.4) * 0.05,
        lookY * 0.05 * follow + Math.sin(time * 0.31) * 0.02
      );
      gl.uniform1f(uRoll, headRoll);
      gl.uniform1f(uLevel, loud);
      gl.uniform3f(uPointer, px, py, presence);
      gl.uniform2f(uRipple, rippleRef.current.age, rippleRef.current.strength);
      patternUniforms.forEach((loc, i) => gl.uniform1f(loc, weights[i]));
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
      gl.drawArrays(gl.POINTS, 0, count);

      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-auto" />
      <div ref={slotRef} className={slotClassName} />
    </>
  );
}
