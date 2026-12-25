import{c as e,i as t,r,s}from"./index-BEePeT_O.js";var i=e(s(),1),a=t();function o({pulseKey:e=0,className:t=`w-full h-full`}){let{isDark:s}=r(),o=i.useRef(s);i.useEffect(()=>{o.current=s},[s]);let n=i.useRef(null),c=i.useRef(0);return i.useEffect(()=>{e>0&&(c.current=1)},[e]),i.useEffect(()=>{let e=n.current;if(!e)return;let t=e.getContext(`webgl`,{alpha:!0,antialias:!0,premultipliedAlpha:!1});if(!t)return;let r=42,s=()=>{r=r+0x6d2b79f5|0;let e=Math.imul(r^r>>>15,1|r);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296},i=new Float32Array(2700),a=new Float32Array(2700);for(let e=0;e<900;e++){let t=-.9+s()*1.9,r=s()*Math.PI*2,o=.35,n=.38;if(t>0){let e=(t-.5)/.5,r=Math.sqrt(Math.max(0,1-e*e));o=.37*r*(1+.25*e),n=.42*r*(1+.15*e)}else{let e=Math.min(1,-t/.8);o=.16+.72*e,n=.16+.22*e}let c=o*Math.cos(r),l=n*Math.sin(r);i[e*3]=c,i[e*3+1]=t-.05,i[e*3+2]=l;let u=Math.hypot(c,t*.2,l)||1;a[e*3]=c/u,a[e*3+1]=t*.2/u,a[e*3+2]=l/u}function l(e,r){if(!t)return null;let s=t.createShader(e);return s?(t.shaderSource(s,r),t.compileShader(s),s):null}let u=t.createProgram(),d=l(t.VERTEX_SHADER,`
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
    `),f=l(t.FRAGMENT_SHADER,`
      precision mediump float;
      uniform vec3 uColor;
      varying float vLit;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        if (dot(d, d) > 0.25) discard;
        gl_FragColor = vec4(uColor * vLit, vLit);
      }
    `);if(!u||!d||!f)return;t.attachShader(u,d),t.attachShader(u,f),t.linkProgram(u),t.useProgram(u);let p=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,p),t.bufferData(t.ARRAY_BUFFER,i,t.STATIC_DRAW);let m=t.getAttribLocation(u,`aPos`);t.enableVertexAttribArray(m),t.vertexAttribPointer(m,3,t.FLOAT,!1,0,0);let h=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,h),t.bufferData(t.ARRAY_BUFFER,a,t.STATIC_DRAW);let g=t.getAttribLocation(u,`aNor`);t.enableVertexAttribArray(g),t.vertexAttribPointer(g,3,t.FLOAT,!1,0,0);let _=t.getUniformLocation(u,`uTime`),v=t.getUniformLocation(u,`uPulse`),y=t.getUniformLocation(u,`uColor`),b=0;function x(r){if(t&&e){if(!document.hidden){let s=Math.min(2,window.devicePixelRatio||1),i=Math.max(1,e.clientWidth*s),a=Math.max(1,e.clientHeight*s);(e.width!==i||e.height!==a)&&(e.width=i,e.height=a),t.viewport(0,0,i,a),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.enable(t.BLEND),o.current?(t.blendFunc(t.SRC_ALPHA,t.ONE),t.uniform3f(y,1,.85,.7)):(t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA),t.uniform3f(y,.58,.31,.07)),c.current*=.94,t.uniform1f(_,r*.001),t.uniform1f(v,c.current),t.drawArrays(t.POINTS,0,900)}b=requestAnimationFrame(x)}}return b=requestAnimationFrame(x),()=>cancelAnimationFrame(b)},[]),a.jsx(`canvas`,{ref:n,"aria-hidden":`true`,className:t})}export{o as t};