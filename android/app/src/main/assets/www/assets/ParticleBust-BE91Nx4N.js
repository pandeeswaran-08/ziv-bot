import{a as e,i as t,l as n,u as r}from"./index-CU1kJdL7.js";var i=r(n(),1),a=e(),o=1,s=.05,c=.16,l=-.1,u={x:.15,y:.52,halfWidth:.066,halfHeight:.02};function d(e){let t=e;return()=>{t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}var f=e=>Math.min(1,Math.max(0,e)),p=(e,t,n)=>Math.min(n,Math.max(t,e));function m(e,t,n){let r=f((n-e)/(t-e));return r*r*(3-2*r)}function h(e,t,n){let r=Math.max(n-Math.abs(e-t),0)/n;return Math.max(e,t)+r*r*n*.25}function g(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function _(e,t){let n=new Float32Array(e*3),r=new Float32Array(e*3);for(let i=0;i<e;i++){let[e,a]=t(i);n.set(e,i*3),r.set(a,i*3)}return{pos:n,nor:r}}function v(e){let t=(e-.5)/.5,n=0,r=0;if(Math.abs(t)<1){let e=Math.sqrt(1-t*t);n=.37*e*(1+.3*t),r=.42*e*(1+.2*t)}let i=0,a=0;return e<.3&&(i=-h(-h(c,c+(l-e)*1.9,.16),-1,.3),a=c+.14*m(l,-.6,e)),{rx:h(n,i,.03),rz:h(r,a,.03),cz:-.03+.07*m(-.1,.25,e),n:2+.6*m(-.15000000000000002,-.65,e)}}function y(e,t){let{rx:n,rz:r,cz:i,n:a}=v(e),o=Math.cos(t),s=Math.sin(t),c=2/a;return[n*Math.sign(o)*Math.abs(o)**c,e,i+r*Math.sign(s)*Math.abs(s)**c]}var b=`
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
  const float CHIN = ${s.toFixed(3)};
  const vec2 EYE = vec2(${u.x.toFixed(3)}, ${u.y.toFixed(3)});
  const vec2 EYE_HALF = vec2(${u.halfWidth.toFixed(3)}, ${u.halfHeight.toFixed(3)});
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
`,x=`
  precision mediump float;
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.25, d) * vAlpha;
    gl_FragColor = vec4(uColor * a, a);
  }
`,S={listening:{yaw:0,pitch:.16,roll:0,follow:.5},thinking:{yaw:.34,pitch:-.16,roll:0,follow:.15},voice:{yaw:0,pitch:.05,roll:.12,follow:.2},reading:{yaw:0,pitch:.1,roll:0,follow:.45},error:{yaw:0,pitch:.04,roll:-.1,follow:.3},asleep:{yaw:0,pitch:.34,roll:.1,follow:0},streaming:{yaw:.25,pitch:-.04,roll:0,follow:.3}},C={yaw:0,pitch:0,roll:0,follow:1},w={listening:`uListen`,thinking:`uThink`,research:`uGrid`,review:`uRows`,analyse:`uBars`,voice:`uVoice`,reading:`uEyes`,speaking:`uSpeak`,error:`uGlitch`,asleep:`uSleep`,streaming:`uShed`};function T({state:e,rippleKey:n=0,rippleStrength:r=.9,slotClassName:c=`relative w-full h-[300px] pointer-events-none`}){let{isDark:l}=t(),f=i.useRef(l);i.useEffect(()=>{f.current=l},[l]);let m=i.useRef(null),h=i.useRef(null),T=i.useRef(e),E=i.useRef({age:100,strength:0});return i.useEffect(()=>{T.current=e},[e]),i.useEffect(()=>{n>0&&(E.current={age:0,strength:r})},[n,r]),i.useEffect(()=>{let l=m.current,i=h.current;if(!l||!i)return;let a=l.getContext(`webgl`,{alpha:!0,antialias:!1,premultipliedAlpha:!0});if(!a)return;function e(e,t){if(!a)return null;let n=a.createShader(e);return n?(a.shaderSource(n,t),a.compileShader(n),a.getShaderParameter(n,a.COMPILE_STATUS)?n:null):null}let t=e(a.VERTEX_SHADER,b),n=e(a.FRAGMENT_SHADER,x),c=a.createProgram();if(!t||!n||!c||(a.attachShader(c,t),a.attachShader(c,n),a.linkProgram(c),!a.getProgramParameter(c,a.LINK_STATUS)))return;a.useProgram(c);let r=14e3,D=15200,ee=function(e){let t=d(7),n=2.1/500,r=new Float32Array(500),i=0;for(let e=0;e<500;e++){let t=v(o-e*n),a=v(o-(e+1)*n),s=t.rx+t.rz+a.rx+a.rz,c=Math.hypot(n,(a.rx+a.rz-t.rx-t.rz)/2);i+=s*c,r[e]=i}let a=.004;return _(e,()=>{let e=t()*i,c=0,l=499;for(;c<l;){let t=c+l>>1;r[t]<e?c=t+1:l=t}let u=o-(c+t())*n,{rx:d,rz:f}=v(u),p=Math.max(d,f)||1,m=0;for(let e=0;e<12;e++){m=t()*Math.PI*2;let e=Math.hypot(d*Math.sin(m),f*Math.cos(m));if(t()*p<=e)break}let h=y(u,m),_=y(u,m+a),b=y(u,m-a),x=y(u+a,m),S=y(u-a,m),C=[_[0]-b[0],_[1]-b[1],_[2]-b[2]],w=[x[0]-S[0],x[1]-S[1],x[2]-S[2]],T=g([C[1]*w[2]-C[2]*w[1],C[2]*w[0]-C[0]*w[2],C[0]*w[1]-C[1]*w[0]]);return h[0]*T[0]+(Math.max(0,u-.5)+.05)*T[1]+(h[2]-v(u).cz)*T[2]<0&&(T=[-T[0],-T[1],-T[2]]),h[1]+=s,[h,T]})}(r),te=function(e){let t=d(83);return _(e,e=>{let n=e%2==0?1:-1,r=0,i=0;do r=t()*2-1,i=t()*2-1;while(Math.abs(i)>(1-r*r)**.7);let a=n*(u.x+r*u.halfWidth),o=u.y+i*u.halfHeight+.012*r,{rx:c,rz:l,cz:d,n:f}=v(o-s),p=(1-Math.min(.999,Math.abs(a)/c)**f)**(1/f);return[[a,o,d+l*p+.006],g([a/(c*c),0,l*p/(l*l)])]})}(1200),O=new Float32Array(D*3),k=new Float32Array(D*3);O.set(ee.pos),O.set(te.pos,r*3),k.set(ee.nor),k.set(te.nor,r*3);let A=new Float32Array(D);A.fill(1,r);let j=new Float32Array(D*3),M=new Float32Array(D*3),ne=new Float32Array(D),re=new Float32Array(D*3);for(let e=0;e<D;e++){ne[e]=16+Math.random()*24;for(let t=0;t<3;t++)re[e*3+t]=Math.random()}for(let e=0;e<D*3;e++)j[e]=O[e]+(Math.random()-.5)*.25;function N(e,t,n,r){if(!a||!c)return null;let i=a.createBuffer(),o=a.getAttribLocation(c,e);return a.bindBuffer(a.ARRAY_BUFFER,i),a.bufferData(a.ARRAY_BUFFER,t,n),a.enableVertexAttribArray(o),a.vertexAttribPointer(o,r,a.FLOAT,!1,0,0),i}let ie=N(`aPos`,j,a.DYNAMIC_DRAW,3);N(`aNor`,k,a.STATIC_DRAW,3),N(`aSeed`,re,a.STATIC_DRAW,3),N(`aKind`,A,a.STATIC_DRAW,1);let P=e=>a.getUniformLocation(c,e),ae=P(`uCenter`),oe=P(`uScale`),se=P(`uSize`),ce=P(`uTime`),le=P(`uBody`),ue=P(`uHead`),de=P(`uRoll`),et=P(`uPointer`),tt=P(`uRipple`),nt=P(`uLevel`),rt=P(`uDensity`),it=P(`uColor`),F=Object.keys(w),at=F.map(e=>P(w[e])),I=F.map(()=>0);a.disable(a.DEPTH_TEST),a.enable(a.BLEND),a.blendFunc(a.ONE,a.ONE_MINUS_SRC_ALPHA),a.clearColor(0,0,0,0);let L={width:390,height:340,cx:195,cy:170,unit:130},R=Math.min(window.devicePixelRatio||1,2),z=0,B=0,V=0,H=0,U=1,W=0,G=0,K=0,q=0,J=0,Y=0,X={x:0,y:0,on:!1};function ot(){if(!l||!i||!a)return;let e=l.getBoundingClientRect(),t=i.getBoundingClientRect();if(!e.width||!e.height)return;R=Math.min(window.devicePixelRatio||1,2);let n=Math.max(1,Math.round(e.width*R)),r=Math.max(1,Math.round(e.height*R));(l.width!==n||l.height!==r)&&(l.width=n,l.height=r,a.viewport(0,0,n,r)),L={width:e.width,height:e.height,cx:t.left-e.left+t.width/2,cy:t.top-e.top+t.height/2,unit:t.height/2.25}}let st=new ResizeObserver(ot);st.observe(l),ot();let ct=e=>{e.pointerType!==`touch`&&(X.x=e.clientX,X.y=e.clientY,X.on=!0)},lt=()=>{X.on=!1};l.addEventListener(`pointermove`,ct),l.addEventListener(`pointerleave`,lt);let Z=0,Q=performance.now(),ut=window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches;function $(e){if(!a||!l)return;if(document.hidden){Q=e,Z=requestAnimationFrame($);return}let t=ut?.008:Math.min(.033,(e-Q)/1e3);Q=e,z+=t,E.current.age+=t;let n=Math.exp(-t*7);for(let e=0;e<D;e++){let r=ne[e]*t;for(let i=e*3,a=i+3;i<a;i++){let e=(M[i]+(O[i]-j[i])*r)*n;M[i]=e,j[i]+=e*t}}let r=T.current,i=Math.min(1,t*3);F.forEach((e,t)=>{I[t]+=(+(r===e)-I[t])*i});let o=S[r]??C;B+=(o.yaw-B)*i,V+=(o.pitch-V)*i,H+=(o.roll-H)*i,U+=(o.follow-U)*i;let s=Math.max(0,Math.sin(z*1.3))**.4,c=.5+.5*Math.sin(z*17+Math.sin(z*5.3)*2),u=r===`voice`?.15+.55*s*c:0;Y+=(u-Y)*Math.min(1,t*10);let d=l.getBoundingClientRect(),m=(X.x-d.left-L.cx)/L.unit,h=-(X.y-d.top-L.cy)/L.unit,g=X.on&&r===`idle`;J+=(+!!g-J)*Math.min(1,t*5),g&&(K+=(m-K)*Math.min(1,t*12),q+=(h-q)*Math.min(1,t*12)),W+=((g?p(m/3.5,-1,1):0)-W)*Math.min(1,t*3),G+=((g?p(-h/3,-1,1):0)-G)*Math.min(1,t*3),a.clear(a.COLOR_BUFFER_BIT),f.current?a.uniform3f(it,1,.94,.86):a.uniform3f(it,.36,.2,.06),a.uniform2f(ae,L.cx/L.width*2-1,1-L.cy/L.height*2),a.uniform2f(oe,L.unit*2/L.width,L.unit*2/L.height),a.uniform1f(se,Math.max(1,L.unit*.0058)*R),a.uniform1f(rt,p((L.unit/150)**.9,.25,1)),a.uniform1f(ce,z),a.uniform2f(ue,B+W*.5*U,V+G*.24*U),a.uniform2f(le,W*.12*U+Math.sin(z*.4)*.05,G*.05*U+Math.sin(z*.31)*.02),a.uniform1f(de,H),a.uniform1f(nt,Y),a.uniform3f(et,K,q,J),a.uniform2f(tt,E.current.age,E.current.strength),at.forEach((e,t)=>a.uniform1f(e,I[t])),a.bindBuffer(a.ARRAY_BUFFER,ie),a.bufferSubData(a.ARRAY_BUFFER,0,j),a.drawArrays(a.POINTS,0,D),Z=requestAnimationFrame($)}return Z=requestAnimationFrame($),()=>{cancelAnimationFrame(Z),st.disconnect(),l.removeEventListener(`pointermove`,ct),l.removeEventListener(`pointerleave`,lt)}},[]),a.jsxs(a.Fragment,{children:[a.jsx(`canvas`,{ref:m,"aria-hidden":`true`,className:`absolute inset-0 w-full h-full pointer-events-auto`}),a.jsx(`div`,{ref:h,className:c})]})}export{T as t};