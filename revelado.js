/* ============================================================================
   📷 REVELADO — módulo de edición fotográfica tipo Lightroom / Camera Raw
   Motor WebGL2 (tarjeta de video), cálculo en flotante con linealización sRGB.
   No destructivo: el original se guarda intacto (o._devOrig) y en el proyecto
   se guarda el original + los ajustes (o.dev). Cada foto tiene sus propios ajustes.
   Fase 1: básicos, curvas, HSL, gradación de color, detalle, viñeta, grano,
   histograma, avisos de recorte, presets, antes/después, copiar/pegar, lote.
   ========================================================================== */
(function () {
'use strict';

/* ---------------- parámetros ---------------- */
const HSL_NAMES = ['Rojo', 'Naranja', 'Amarillo', 'Verde', 'Aqua', 'Azul', 'Morado', 'Magenta'];
const HSL_HUES = [0, 30, 60, 120, 180, 225, 270, 310];
const HSL_COLORS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#8e24aa', '#d81b60'];
const ID_CURVE = () => [[0, 0], [255, 255]];
function devDefaults() {
  return {
    v: 1,
    exp: 0, con: 0, hi: 0, sh: 0, wh: 0, bl: 0, temp: 0, tint: 0, tex: 0, cla: 0, dhz: 0, vib: 0, sat: 0,
    curve: { m: ID_CURVE(), r: ID_CURVE(), g: ID_CURVE(), b: ID_CURVE() },
    hsl: { h: [0, 0, 0, 0, 0, 0, 0, 0], s: [0, 0, 0, 0, 0, 0, 0, 0], l: [0, 0, 0, 0, 0, 0, 0, 0] },
    cg: { shH: 0, shS: 0, shL: 0, midH: 0, midS: 0, midL: 0, hiH: 0, hiS: 0, hiL: 0, bal: 0, blend: 50 },
    shp: 0, shpR: 1, shpD: 25, shpM: 0, nrL: 0, nrC: 0,
    vig: 0, vigMid: 50, vigFeather: 50, grain: 0, grainSize: 25, grainRough: 50,
    zones: []
  };
}
const NUM_KEYS = ['exp', 'con', 'hi', 'sh', 'wh', 'bl', 'temp', 'tint', 'tex', 'cla', 'dhz', 'vib', 'sat', 'shp', 'nrL', 'nrC', 'vig', 'grain'];
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function normDev(d) { const D = devDefaults(); if (!d) return D; const o = Object.assign(D, clone(d)); o.curve = Object.assign(devDefaults().curve, o.curve || {}); o.hsl = Object.assign(devDefaults().hsl, o.hsl || {}); o.cg = Object.assign(devDefaults().cg, o.cg || {}); o.zones = Array.isArray(o.zones) ? o.zones.map(normZone) : []; return o; }
function isIdentity(d) {
  const D = devDefaults(); for (const k of NUM_KEYS) if ((+d[k] || 0) !== D[k]) return false;
  for (const c of ['m', 'r', 'g', 'b']) { const p = d.curve[c]; if (!(p.length === 2 && p[0][0] === 0 && p[0][1] === 0 && p[1][0] === 255 && p[1][1] === 255)) return false; }
  for (const t of ['h', 's', 'l']) if (d.hsl[t].some(v => v)) return false;
  const g = d.cg; if (g.shS || g.midS || g.hiS || g.shL || g.midL || g.hiL) return false;
  if ((d.zones || []).some(zoneActive)) return false;
  return true;
}

/* ---------------- zonas (ajustes locales) ---------------- */
const ZKEYS = ['exp', 'con', 'hi', 'sh', 'temp', 'tint', 'sat', 'cla'];
function normZone(z) { z = Object.assign({ id: 'z' + Math.random().toString(36).slice(2, 8), name: 'Zona', type: 'brush', on: true, inv: false, amt: 100, feather: 50, geo: null, mask: null, col: null, p: {} }, z || {}); z.p = Object.assign({ exp: 0, con: 0, hi: 0, sh: 0, temp: 0, tint: 0, sat: 0, cla: 0 }, z.p || {}); return z; }
function zoneActive(z) { if (!z || z.on === false || !(z.amt > 0)) return false; if (!ZKEYS.some(k => +z.p[k])) return false; if (z.type === 'brush' && !z.mask && !maskCache.has(z.id)) return false; if ((z.type === 'linear' || z.type === 'radial') && !z.geo) return false; return true; }
/* máscaras de pincel: lienzo en memoria (rápido al pintar) + dataURL en el proyecto */
const maskCache = new Map();
function maskCanvasFor(z, w, h, onReady) {
  let m = maskCache.get(z.id);
  if (m && (m.url === z.mask || m.live)) return m.c.width ? m.c : null;
  if (!z.mask) return null;
  if (m && m.loading === z.mask) return null;
  const c = document.createElement('canvas'); const im = new Image();
  maskCache.set(z.id, { c, url: null, loading: z.mask });
  im.onload = () => { c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); maskCache.set(z.id, { c, url: z.mask }); onReady && onReady(); };
  im.src = z.mask; return null;
}
/* ---------------- curvas: interpolación monótona → tabla de 256 ---------------- */
function curveLUT(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0]); const n = p.length; const out = new Float32Array(256);
  if (n < 2) { for (let i = 0; i < 256; i++) out[i] = i / 255; return out; }
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]); const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = (d[i - 1] * d[i] <= 0) ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  for (let x = 0; x < 256; x++) {
    let y;
    if (x <= xs[0]) y = ys[0]; else if (x >= xs[n - 1]) y = ys[n - 1];
    else { let i = 0; while (x > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      y = (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]; }
    out[x] = Math.max(0, Math.min(255, y)) / 255;
  }
  return out;
}

/* ---------------- motor WebGL2 ---------------- */
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*0.5+0.5; gl_Position=vec4(p,0.,1.); }`;
const BLUR_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 dir; uniform float sigma;
void main(){ float s=max(sigma,0.5); int R=int(min(ceil(s*2.5),40.)); vec4 acc=vec4(0.); float ws=0.;
  for(int i=-40;i<=40;i++){ if(i<-R||i>R) continue; float w=exp(-float(i*i)/(2.*s*s)); acc+=texture(t,uv+dir*float(i))*w; ws+=w; }
  o=acc/ws; }`;
const MAIN_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D src, b1, bm, b2, b3, lut; uniform vec2 res;
uniform float uExp,uCon,uHi,uSh,uWh,uBl,uTemp,uTint,uTex,uCla,uDhz,uVib,uSat;
uniform float hslH[8], hslS[8], hslL[8], hslC[8];
uniform vec3 cgSh, cgMid, cgHi; uniform vec3 cgLum; uniform float cgBal, cgBlend;
uniform float uShp, uShpD, uShpM, uNrL, uNrC, uVig, uVigMid, uVigF, uGrain, uGrainSize, uGrainRough, uSeed;
uniform float uSplit, uClip, uAspect;
vec3 toLin(vec3 c){ return mix(c/12.92, pow((c+0.055)/1.055, vec3(2.4)), step(0.04045,c)); }
vec3 toSrgb(vec3 c){ c=max(c,0.); return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-0.055, step(0.0031308,c)); }
float luma(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }
vec3 rgb2hsv(vec3 c){ vec4 K=vec4(0.,-1./3.,2./3.,-1.); vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)); vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r)); float d=q.x-min(q.w,q.y); float e=1e-10; return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x); }
vec3 hsv2rgb(vec3 c){ vec3 p=abs(fract(c.xxx+vec3(0.,2./3.,1./3.))*6.-3.); return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y); }
vec3 hueTint(float h){ return hsv2rgb(vec3(h/360.,1.,1.))-0.5; }
float hash(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
void main(){
  vec4 s4=texture(src,uv); vec3 c0=s4.rgb;
  if(uv.x<uSplit){ o=s4; return; }
  vec3 c=toLin(c0);
  vec3 cb1=toLin(texture(b1,uv).rgb), cbm=toLin(texture(bm,uv).rgb), cb2=toLin(texture(b2,uv).rgb), cb3=toLin(texture(b3,uv).rgb);
  /* reducción de ruido (antes de todo, como en la cámara) */
  if(uNrL>0.){ float d=abs(luma(c)-luma(cb1)); float w=uNrL*smoothstep(0.12,0.0,d); c=mix(c, c*(luma(cb1)/max(luma(c),1e-4)), w); }
  if(uNrC>0.){ float L=luma(c), Lm=luma(cbm); vec3 chroma=cbm/max(Lm,1e-4); c=mix(c, chroma*L, uNrC); }
  /* balance de blancos (temperatura / matiz) */
  vec3 wb=vec3(1.+uTemp*0.30, 1.-uTint*0.20, 1.-uTemp*0.30); wb/=luma(wb); c*=wb; cb2*=wb; cb3*=wb; cb1*=wb; cbm*=wb;
  /* exposición */
  float ex=exp2(uExp); c*=ex; cb1*=ex; cbm*=ex; cb2*=ex; cb3*=ex;
  /* borrar neblina: resta la luz difusa local y recupera contraste y color */
  if(uDhz!=0.){ float haze=clamp(min(min(cb3.r,cb3.g),cb3.b),0.,0.9); float k=uDhz*0.85; if(k>0.){ c=(c-haze*k)/max(1.-haze*k,0.1); } else { c=mix(c, c+(0.6-c)*0.5, -k*0.8); } c=max(c,0.); }
  /* pasar a espacio perceptual para los tonos */
  vec3 p=toSrgb(c); float L=luma(p);
  float Lb1=luma(toSrgb(cb1)), Lbm=luma(toSrgb(cbm)), Lb2=luma(toSrgb(cb2));
  /* textura (detalle medio) y claridad (contraste local en medios tonos) */
  if(uTex!=0.){ float d=(Lb1-Lbm); p+= d*uTex*1.6; }
  if(uCla!=0.){ float m=1.-pow(abs(L*2.-1.),2.); float d=(L-Lb2); p+= d*uCla*1.4*m; }
  L=luma(p);
  /* blancos, negros, altas luces, sombras (máscaras por luminosidad) */
  float tL=clamp(L,0.,1.);
  float wHi=smoothstep(0.45,1.0,tL), wSh=1.-smoothstep(0.0,0.55,tL), wWh=smoothstep(0.7,1.0,tL), wBl=1.-smoothstep(0.0,0.3,tL);
  float dL=uHi*0.30*wHi*(uHi<0.?tL:1.-tL)*2.0 + uSh*0.30*wSh*(uSh>0.?1.-tL:tL)*2.0 + uWh*0.22*wWh + uBl*0.18*wBl;
  /* contraste: curva S alrededor del gris medio */
  float Lc=tL+dL; float cc=uCon*0.9; float mid=0.46;
  float Ls=Lc + cc*(Lc-mid)*(1.-abs(Lc-mid)*1.2);
  float ratio=(L>1e-4)? Ls/L : 1.; p = (L>1e-4)? p*ratio : vec3(Ls);
  /* intensidad (vibrance) y saturación */
  float Lp=luma(p); vec3 gray=vec3(Lp); float satN=max(max(p.r,p.g),p.b)-min(min(p.r,p.g),p.b);
  float skin=smoothstep(0.06,0.0,abs(rgb2hsv(clamp(p,0.,1.)).x-0.07))*0.5;
  if(uVib!=0.){ float k=uVib*(1.-satN)*(1.-skin); p=gray+(p-gray)*(1.+k); }
  if(uSat!=0.){ p=gray+(p-gray)*(1.+uSat); }
  /* mezclador HSL de 8 colores */
  vec3 hsv=rgb2hsv(clamp(p,0.,1.)); float H=hsv.x*360.; float dh=0., ds=0., dl=0., wsum=0.;
  for(int i=0;i<8;i++){ float d=abs(H-hslC[i]); d=min(d,360.-d); float w=max(0.,1.-d/45.); w=w*w*(3.-2.*w); dh+=hslH[i]*w; ds+=hslS[i]*w; dl+=hslL[i]*w; wsum+=w; }
  if(wsum>0.){ float cw=smoothstep(0.02,0.15,hsv.y); hsv.x=fract(hsv.x+dh*30./360.*cw); hsv.y=clamp(hsv.y*(1.+ds*cw),0.,1.); vec3 q=hsv2rgb(hsv); float lq=luma(q); float targetL=lq*(1.+dl*0.5*cw*hsv.y); p=(lq>1e-4)? q*(targetL/lq) : q; }
  /* gradación de color (ruedas): sombras, medios tonos, iluminaciones */
  Lp=clamp(luma(p),0.,1.); float bal=cgBal*0.5; float bl=mix(0.25,1.0,cgBlend);
  float mS=1.-smoothstep(0.0,0.5+bal,Lp); mS=pow(mS,1./bl); float mH=smoothstep(0.5+bal,1.0,Lp); mH=pow(mH,1./bl); float mM=max(0.,1.-mS-mH);
  vec3 tint=hueTint(cgSh.x)*cgSh.y*mS + hueTint(cgMid.x)*cgMid.y*mM + hueTint(cgHi.x)*cgHi.y*mH;
  p+= tint*0.35; p*= 1.+ (cgLum.x*mS+cgLum.y*mM+cgLum.z*mH)*0.5;
  /* curvas: maestra y por canal */
  p=clamp(p,0.,1.);
  p=vec3(texture(lut,vec2((p.r*255.+0.5)/256.,0.5)).a, texture(lut,vec2((p.g*255.+0.5)/256.,0.5)).a, texture(lut,vec2((p.b*255.+0.5)/256.,0.5)).a);
  p=vec3(texture(lut,vec2((p.r*255.+0.5)/256.,0.5)).r, texture(lut,vec2((p.g*255.+0.5)/256.,0.5)).g, texture(lut,vec2((p.b*255.+0.5)/256.,0.5)).b);
  /* nitidez con máscara de orillas */
  if(uShp>0.){ float g=length(vec2(dFdx(Lb1),dFdy(Lb1)))*res.x*0.02; float mask=smoothstep(uShpM*0.25,uShpM*0.25+0.08,g); if(uShpM<=0.) mask=1.; float det=(luma(toSrgb(c))-Lb1); float amt=uShp*2.0*(0.5+uShpD); p+= det*amt*mask; }
  /* viñeta */
  if(uVig!=0.){ vec2 q=(uv-0.5)*vec2(uAspect,1.)/vec2(max(uAspect,1.),max(1./uAspect,1.)); float r=length(q)*1.42; float st=mix(0.15,0.85,uVigMid); float f=smoothstep(st, st+mix(0.05,0.9,uVigF), r); if(uVig<0.) p*=1.+uVig*f; else p=mix(p, vec3(1.), uVig*f); }
  /* grano de película */
  if(uGrain>0.){ vec2 gp=floor(uv*res/max(1.,uGrainSize*0.06+0.5)); float n=hash(gp+uSeed)-0.5; float n2=hash(gp*1.7+3.1+uSeed)-0.5; n=mix(n,(n+n2)*0.7,uGrainRough); float mt=1.-abs(luma(p)*2.-1.)*0.6; p+= n*uGrain*0.22*mt; }
  p=clamp(p,0.,1.);
  if(uClip>0.){ if(max(max(p.r,p.g),p.b)>=0.996) p=vec3(1.,0.15,0.15); else if(min(min(p.r,p.g),p.b)<=0.004) p=vec3(0.15,0.35,1.); }
  o=vec4(p, s4.a);
}`;

const ZONE_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D prev, src, bm, mtex; uniform int zType; uniform vec4 zGeo; uniform vec3 zCol;
uniform float zFeather, zAmt, zInv, zHasTex, uAspect;
uniform float uExp,uCon,uHi,uSh,uTemp,uTint,uSat,uCla, uShow, uSplit, uClip;
vec3 toLin(vec3 c){ return mix(c/12.92, pow((c+0.055)/1.055, vec3(2.4)), step(0.04045,c)); }
vec3 toSrgb(vec3 c){ c=max(c,0.); return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-0.055, step(0.0031308,c)); }
float luma(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }
vec3 rgb2hsv(vec3 c){ vec4 K=vec4(0.,-1./3.,2./3.,-1.); vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)); vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r)); float d=q.x-min(q.w,q.y); float e=1.0e-10; return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)), d/(q.x+e), q.x); }
void main(){
  vec4 P=texture(prev,uv); vec4 S=texture(src,uv); vec2 ip=vec2(uv.x,1.-uv.y); float m=1.;
  if(zType==1){ vec2 A=zGeo.xy, B=zGeo.zw; vec2 ab=(B-A)*vec2(uAspect,1.); vec2 ap=(ip-A)*vec2(uAspect,1.); float t=dot(ap,ab)/max(dot(ab,ab),1e-6); m=1.-smoothstep(0.,1.,t); }
  else if(zType==2){ vec2 d=(ip-zGeo.xy)/max(zGeo.zw,vec2(1e-4)); float r=length(d); float f=clamp(zFeather,0.02,1.); m=1.-smoothstep(1.-f,1.,r); }
  else if(zType==3){ vec3 h=rgb2hsv(S.rgb); float dh=abs(mod(h.x*360.-zCol.x+540.,360.)-180.); m=(1.-smoothstep(zCol.y*0.5,zCol.y,dh))*smoothstep(zCol.z,zCol.z+0.08,h.y)*(1.-smoothstep(0.72,0.9,h.y))*smoothstep(0.12,0.25,h.z); }
  if(zHasTex>0.5){ float t=texture(mtex,uv).r; m=(zType==0)?t:m*t; }
  if(zInv>0.5) m=1.-m;
  m=clamp(m*zAmt,0.,1.);
  vec3 c=P.rgb;
  vec3 l=toLin(c)*exp2(uExp); vec3 wb=vec3(1.+uTemp*0.30,1.-uTint*0.20,1.-uTemp*0.30); wb/=luma(wb); l*=wb; vec3 p=toSrgb(l);
  float L=luma(p);
  p+=vec3(uHi*0.38*smoothstep(0.45,1.,L)); p+=vec3(uSh*0.38*(1.-smoothstep(0.,0.55,L)));
  p=(p-0.5)*(1.+uCon*0.8)+0.5;
  vec3 det=S.rgb-texture(bm,uv).rgb; p+=det*uCla*(uCla>0.?1.4:1.0);
  float L2=luma(p); p=mix(vec3(L2),p,1.+uSat);
  p=clamp(p,0.,1.);
  vec3 r=mix(c,p,m);
  if(uShow>0.5) r=mix(r,vec3(1.,0.12,0.25),m*0.55);
  if(uClip>0.){ if(max(max(r.r,r.g),r.b)>=0.996) r=vec3(1.,0.15,0.15); else if(min(min(r.r,r.g),r.b)<=0.004) r=vec3(0.15,0.35,1.); }
  if(uv.x<uSplit) r=S.rgb;
  o=vec4(r,P.a);
}`;
let GL = null;
function glInit() {
  if (GL && !GL.gl.isContextLost()) return GL;
  const cv = document.createElement('canvas'); const gl = cv.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error('Tu navegador no tiene WebGL2: el revelado necesita la tarjeta de video.');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(x)); return x; };
  const prog = fs => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Programa: ' + gl.getProgramInfoLog(p)); return p; };
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const blur = prog(BLUR_FS), main = prog(MAIN_FS), zone = prog(ZONE_FS);
  const U = (p, n) => gl.getUniformLocation(p, n);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); GL = null; }, false);
  GL = { cv, gl, blur, main, zone, U, cache: new WeakMap(), maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
  return GL;
}
function mkTex(gl, w, h, data) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (data && data.width !== undefined && !(data instanceof Uint8Array)) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data || null);
  return t; }
function mkFbo(gl, w, h) { const t = mkTex(gl, w, h, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
function freeFbo(gl, b) { if (!b) return; gl.deleteTexture(b.t); gl.deleteFramebuffer(b.f); }
/* recursos por imagen (texturas de origen y desenfoques), se recalculan solo si cambia la imagen o el tamaño */
function srcRes(el, w, h) {
  const G = glInit(), gl = G.gl; let r = G.cache.get(el);
  if (r && r.w === w && r.h === h) return r;
  if (r) { gl.deleteTexture(r.src); ['b1', 'bm', 'b2', 'b3'].forEach(k => freeFbo(gl, r[k])); }
  let srcData = el; if ((el.naturalWidth || el.width) !== w || (el.naturalHeight || el.height) !== h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(el, 0, 0, w, h); srcData = c; }
  const src = mkTex(gl, w, h, srcData);
  const blurTo = (inTex, iw, ih, ow, oh, sigma) => { const a = mkFbo(gl, ow, oh), b = mkFbo(gl, ow, oh); gl.useProgram(G.blur); gl.uniform1i(G.U(G.blur, 't'), 0);
    gl.viewport(0, 0, ow, oh); gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, inTex); gl.uniform2f(G.U(G.blur, 'dir'), 1 / ow, 0); gl.uniform1f(G.U(G.blur, 'sigma'), sigma); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform2f(G.U(G.blur, 'dir'), 0, 1 / oh); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); freeFbo(gl, a); return b; };
  const big = Math.max(w, h);
  const b1 = blurTo(src, w, h, w, h, Math.max(0.8, big / 2500));
  const bm = blurTo(src, w, h, w, h, Math.max(2.5, big / 600));
  const q = 4, b2 = blurTo(src, w, h, Math.max(8, Math.round(w / q)), Math.max(8, Math.round(h / q)), Math.max(2, big * 0.012 / q));
  const q3 = 8, b3 = blurTo(src, w, h, Math.max(8, Math.round(w / q3)), Math.max(8, Math.round(h / q3)), Math.max(3, big * 0.035 / q3));
  r = { w, h, src, b1, bm, b2, b3 }; G.cache.set(el, r); return r;
}
/* render de una foto con unos ajustes → canvas WebGL (compartido); devuelve el canvas */
function devRender(el, dev, w, h, opt = {}) {
  const G = glInit(), gl = G.gl; if (w > G.maxTex || h > G.maxTex) { const k = G.maxTex / Math.max(w, h); w = Math.floor(w * k); h = Math.floor(h * k); }
  const R = srcRes(el, w, h); const d = normDev(dev);
  /* tabla de curvas: RGB por canal en r,g,b; maestra en a */
  const lm = curveLUT(d.curve.m), lr = curveLUT(d.curve.r), lg = curveLUT(d.curve.g), lb = curveLUT(d.curve.b);
  const lut = new Uint8Array(256 * 4); for (let i = 0; i < 256; i++) { lut[i * 4] = lr[i] * 255; lut[i * 4 + 1] = lg[i] * 255; lut[i * 4 + 2] = lb[i] * 255; lut[i * 4 + 3] = lm[i] * 255; }
  const lutT = mkTex(gl, 256, 1, lut);
  const ZS = (d.zones || []).filter(zoneActive).filter(z => z.type !== 'brush' || maskCanvasFor(z, w, h, opt.onMask));
  const showZ = opt.showZone || null; if (showZ && !ZS.some(z => z.id === showZ)) { const z = (d.zones || []).find(q => q.id === showZ); if (z && (z.type !== 'brush' || maskCanvasFor(z, w, h, opt.onMask)) && (z.type === 'skin' || z.geo || z.type === 'brush')) ZS.push(Object.assign({}, z, { p: Object.assign({}, z.p), _showOnly: true })); }
  G.cv.width = w; G.cv.height = h;
  let FA = null; if (ZS.length) { FA = mkFbo(gl, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, FA.f); } else gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, w, h);
  const P = G.main; gl.useProgram(P); const u = n => G.U(P, n);
  [['src', R.src], ['b1', R.b1.t], ['bm', R.bm.t], ['b2', R.b2.t], ['b3', R.b3.t], ['lut', lutT]].forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u(n), i); });
  gl.uniform2f(u('res'), w, h); gl.uniform1f(u('uAspect'), w / h);
  const f = (n, v) => gl.uniform1f(u(n), v);
  f('uExp', d.exp); f('uCon', d.con / 100); f('uHi', d.hi / 100); f('uSh', d.sh / 100); f('uWh', d.wh / 100); f('uBl', d.bl / 100); f('uTemp', d.temp / 100); f('uTint', d.tint / 100);
  f('uTex', d.tex / 100); f('uCla', d.cla / 100); f('uDhz', d.dhz / 100); f('uVib', d.vib / 100); f('uSat', d.sat / 100);
  gl.uniform1fv(u('hslH'), d.hsl.h.map(v => v / 100)); gl.uniform1fv(u('hslS'), d.hsl.s.map(v => v / 100)); gl.uniform1fv(u('hslL'), d.hsl.l.map(v => v / 100)); gl.uniform1fv(u('hslC'), HSL_HUES);
  const g = d.cg; gl.uniform3f(u('cgSh'), g.shH, g.shS / 100, 0); gl.uniform3f(u('cgMid'), g.midH, g.midS / 100, 0); gl.uniform3f(u('cgHi'), g.hiH, g.hiS / 100, 0); gl.uniform3f(u('cgLum'), g.shL / 100, g.midL / 100, g.hiL / 100); f('cgBal', g.bal / 100); f('cgBlend', g.blend / 100);
  f('uShp', d.shp / 150); f('uShpD', d.shpD / 100); f('uShpM', d.shpM / 100); f('uNrL', d.nrL / 100); f('uNrC', d.nrC / 100);
  f('uVig', d.vig / 100); f('uVigMid', d.vigMid / 100); f('uVigF', d.vigFeather / 100); f('uGrain', d.grain / 100); f('uGrainSize', d.grainSize); f('uGrainRough', d.grainRough / 100); f('uSeed', 0.37);
  f('uSplit', ZS.length ? 0 : (opt.split || 0)); f('uClip', ZS.length ? 0 : (opt.clip ? 1 : 0));
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.deleteTexture(lutT);
  if (ZS.length) {
    const Z = G.zone; gl.useProgram(Z); const zu = n => G.U(Z, n), zf = (n, v) => gl.uniform1f(zu(n), v);
    let cur = FA, FB = null; const bufs = [FA];
    ZS.forEach((z, i) => {
      const last = i === ZS.length - 1;
      if (last) gl.bindFramebuffer(gl.FRAMEBUFFER, null); else { if (!FB) { FB = mkFbo(gl, w, h); bufs.push(FB); } gl.bindFramebuffer(gl.FRAMEBUFFER, FB.f); }
      gl.viewport(0, 0, w, h);
      let mt = null; const mc = z.type === 'brush' ? maskCanvasFor(z, w, h, opt.onMask) : null; if (mc) mt = mkTex(gl, mc.width, mc.height, mc);
      [['prev', cur.t], ['src', R.src], ['bm', R.bm.t], ['mtex', mt || R.src]].forEach(([n, t], k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(zu(n), k); });
      gl.uniform1i(zu('zType'), { brush: 0, linear: 1, radial: 2, skin: 3 }[z.type] || 0);
      const g = z.geo || [0, 0, 1, 1]; gl.uniform4f(zu('zGeo'), g[0], g[1], g[2], g[3]);
      const col = z.col || [22, 42, 0.13]; gl.uniform3f(zu('zCol'), col[0], col[1], col[2]);
      zf('zFeather', (z.feather || 0) / 100); zf('zAmt', z._showOnly ? 1 : (z.amt || 0) / 100); zf('zInv', z.inv ? 1 : 0); zf('zHasTex', mt ? 1 : 0); zf('uAspect', w / h);
      const pp = z._showOnly ? { exp: 0, con: 0, hi: 0, sh: 0, temp: 0, tint: 0, sat: 0, cla: 0 } : z.p;
      zf('uExp', +pp.exp || 0); zf('uCon', (+pp.con || 0) / 100); zf('uHi', (+pp.hi || 0) / 100); zf('uSh', (+pp.sh || 0) / 100); zf('uTemp', (+pp.temp || 0) / 100); zf('uTint', (+pp.tint || 0) / 100); zf('uSat', (+pp.sat || 0) / 100); zf('uCla', (+pp.cla || 0) / 100);
      zf('uShow', showZ === z.id ? 1 : 0); zf('uSplit', last ? (opt.split || 0) : 0); zf('uClip', last && opt.clip ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (mt) gl.deleteTexture(mt);
      if (!last) { const t = cur; cur = FB; FB = (t === FA) ? FA : t; }
    });
    bufs.forEach(b => freeFbo(gl, b));
  }
  return G.cv;
}

/* ---------------- unión con las fotos del lienzo ---------------- */
function elSize(el) { return [el.naturalWidth || el.width, el.naturalHeight || el.height]; }
function origOf(o) { return o._devOrig || o._originalElement || o.getElement(); }
/* aplica los ajustes de la foto: preview=true usa resolución reducida (rápido) y la escala al tamaño original */
function devApply(o, opt = {}) {
  if (!o || o.type !== 'image') return;
  const d = normDev(o.dev);
  if (!o._devOrig) { o._devOrig = o._originalElement || o.getElement(); try { o._devOrigSrc = o.getSrc ? o.getSrc() : null; } catch (e) { o._devOrigSrc = null; } }
  const orig = o._devOrig; const [iw, ih] = elSize(orig);
  if (isIdentity(d) && !opt.split && !opt.clip && !opt.showZone) { if (o._devOut) { setEl(o, orig); o._devOut = null; } return; }
  let w = iw, h = ih; if (opt.preview) { const k = Math.min(1, 1400 / Math.max(iw, ih)); w = Math.max(1, Math.round(iw * k)); h = Math.max(1, Math.round(ih * k)); }
  const glc = devRender(orig, d, w, h, Object.assign({ onMask: () => { try { devApply(o, opt); } catch (e) {} } }, opt));
  let out = o._devOut; if (!out || out.width !== iw || out.height !== ih) { out = document.createElement('canvas'); out.width = iw; out.height = ih; }
  const x = out.getContext('2d'); x.clearRect(0, 0, iw, ih); x.imageSmoothingQuality = 'high'; x.drawImage(glc, 0, 0, iw, ih);
  o._devOut = out; setEl(o, out);
}
function setEl(o, el) { const keep = { width: o.width, height: o.height, cropX: o.cropX, cropY: o.cropY }; o.setElement(el); o.set(keep); if (o.filters && o.filters.length) o.applyFilters(); o.dirty = true; canvas.requestRenderAll(); }

/* guardar en el proyecto el ORIGINAL (no el revelado) + los ajustes */
if (!EXTRA.includes('dev')) EXTRA.push('dev');
const _toObject = fabric.Image.prototype.toObject;
fabric.Image.prototype.toObject = function (p) {
  const obj = _toObject.call(this, p);
  if (this._devOrig && this.dev) { try { obj.src = this._devOrigSrc || (this._devOrig.src) || (() => { const c = document.createElement('canvas'); const [w, h] = elSize(this._devOrig); c.width = w; c.height = h; c.getContext('2d').drawImage(this._devOrig, 0, 0); return c.toDataURL('image/png'); })(); } catch (e) {} }
  return obj;
};
/* al abrir un proyecto o deshacer, se vuelven a aplicar los ajustes guardados */
const _loadProject = window.loadProject;
window.loadProject = function (p, cb) {
  return _loadProject.call(this, p, function () {
    try { canvas.getObjects().forEach(o => { if (o.type === 'image' && o.dev) { o._devOrig = null; o._devOut = null; devApply(o); } }); } catch (e) { console.warn('revelado al abrir', e); }
    if (devPanelOpen()) devSync(); cb && cb.apply(this, arguments);
  });
};
/* si otra herramienta "hornea" la foto (borrador, recorte, IA…), el resultado ya trae el revelado */
const _replace = window.replaceImageSrc;
window.replaceImageSrc = async function (img, url, mode) { const had = img && img.dev; const r = await _replace.call(this, img, url, mode); if (had) { img.dev = null; img._devOrig = null; img._devOut = null; img._devOrigSrc = null; if (devCur === img) devSync(); } return r; };

/* ---------------- presets ---------------- */
const S_CURVE = [[0, 0], [64, 52], [128, 128], [192, 204], [255, 255]];
const P = (o) => Object.assign(devDefaults(), o);
const BUILTIN_PRESETS = [
  { id: 'maple', name: 'Maple Gold', d: P({ con: 25, hi: -40, sh: -12, wh: 15, bl: -30, tex: 10, cla: 7, dhz: 5, vib: 16, sat: 2,
      hsl: { h: [5, -3, -30, -20, 0, -10, 0, 0], s: [15, 4, 15, -40, 0, -45, 0, 0], l: [-5, 12, 5, -15, 0, -20, 0, 0] },
      cg: { shH: 220, shS: 5, shL: 0, midH: 30, midS: 12, midL: 0, hiH: 42, hiS: 25, hiL: 0, bal: 20, blend: 60 },
      curve: { m: S_CURVE, r: ID_CURVE(), g: ID_CURVE(), b: ID_CURVE() }, vig: -15, shp: 60, shpR: 1, shpD: 25, shpM: 75 }) },
  { id: 'cinewarm', name: 'Cinematic Warm', d: P({ con: 18, hi: -35, sh: 10, bl: -20, temp: 12, vib: 10, sat: -8, cla: 8,
      cg: { shH: 195, shS: 18, shL: -3, midH: 35, midS: 10, midL: 0, hiH: 38, hiS: 22, hiL: 0, bal: 10, blend: 70 }, curve: { m: [[0, 14], [64, 56], [128, 128], [192, 200], [255, 245]], r: ID_CURVE(), g: ID_CURVE(), b: ID_CURVE() }, vig: -18, grain: 12 }) },
  { id: 'food', name: 'Food Premium', d: P({ exp: 0.1, con: 20, hi: -30, sh: 20, wh: 10, bl: -10, temp: 6, tex: 25, cla: 12, vib: 22, sat: 5,
      hsl: { h: [0, -4, -8, 10, 0, 0, 0, 0], s: [12, 18, 10, 10, 0, -20, 0, 0], l: [0, 8, 6, 0, 0, -10, 0, 0] }, shp: 55, shpM: 40, vig: -10 }) },
  { id: 'foodfire', name: 'Food Fire', d: P({ con: 32, hi: -25, sh: 10, bl: -25, temp: 18, tint: 4, tex: 30, cla: 18, vib: 25, sat: 10,
      hsl: { h: [6, -6, -12, 0, 0, 0, 0, 0], s: [25, 25, 12, -20, 0, -30, 0, 0], l: [-6, 6, 4, -10, 0, -15, 0, 0] },
      cg: { shH: 20, shS: 10, shL: -5, midH: 28, midS: 15, midL: 0, hiH: 45, hiS: 25, hiL: 0, bal: 0, blend: 50 }, shp: 60, shpM: 35, vig: -22 }) },
  { id: 'resto', name: 'Restaurant Luxury', d: P({ exp: -0.15, con: 22, hi: -45, sh: -5, wh: 5, bl: -35, temp: 10, tex: 12, cla: 10, vib: 8, sat: -6,
      cg: { shH: 210, shS: 10, shL: -5, midH: 32, midS: 10, midL: 0, hiH: 40, hiS: 20, hiL: 0, bal: 15, blend: 65 }, curve: { m: S_CURVE, r: ID_CURVE(), g: ID_CURVE(), b: ID_CURVE() }, vig: -28 }) },
  { id: 'night', name: 'Night Premium', d: P({ exp: -0.1, con: 20, hi: -50, sh: 15, wh: 8, bl: -30, temp: -8, tint: 4, cla: 15, dhz: 10, vib: 18, sat: -4,
      hsl: { h: [0, 0, 0, 0, 0, 0, 0, 0], s: [10, 10, 0, -30, 10, 15, 10, 10], l: [0, 6, 0, -20, 0, -10, 0, 0] },
      cg: { shH: 215, shS: 22, shL: -5, midH: 200, midS: 6, midL: 0, hiH: 35, hiS: 18, hiL: 0, bal: -10, blend: 60 }, nrL: 25, nrC: 40, vig: -20 }) },
  { id: 'golden', name: 'Golden Hour', d: P({ exp: 0.1, con: 10, hi: -25, sh: 20, temp: 25, tint: 6, vib: 20, sat: 0, cla: 5, dhz: -5,
      cg: { shH: 30, shS: 10, shL: 0, midH: 38, midS: 15, midL: 0, hiH: 45, hiS: 28, hiL: 3, bal: 10, blend: 70 }, vig: -10 }) },
  { id: 'skin', name: 'Natural Skin', d: P({ exp: 0.05, con: 5, hi: -20, sh: 15, wh: 5, tex: -10, cla: -5, vib: 8, sat: -5,
      hsl: { h: [0, 4, 0, 0, 0, 0, 0, 0], s: [-8, -10, 0, 0, 0, 0, 0, 0], l: [4, 10, 0, 0, 0, 0, 0, 0] }, nrL: 15 }) },
  { id: 'darklux', name: 'Dark Luxury', d: P({ exp: -0.25, con: 35, hi: -40, sh: -20, wh: 10, bl: -45, cla: 15, tex: 10, vib: -5, sat: -15,
      cg: { shH: 230, shS: 8, shL: -8, midH: 40, midS: 6, midL: 0, hiH: 42, hiS: 18, hiL: 0, bal: 0, blend: 50 }, curve: { m: [[0, 0], [70, 50], [128, 125], [200, 210], [255, 250]], r: ID_CURVE(), g: ID_CURVE(), b: ID_CURVE() }, vig: -35 }) },
  { id: 'news', name: 'Editorial News', d: P({ con: 15, hi: -30, sh: 20, wh: 8, bl: -10, cla: 12, tex: 8, dhz: 8, vib: 5, sat: -10, shp: 50, shpM: 30, nrL: 10 }) },
  { id: 'sports', name: 'Sports Pro', d: P({ con: 30, hi: -30, sh: 15, wh: 15, bl: -20, cla: 25, tex: 18, dhz: 12, vib: 25, sat: 8,
      hsl: { h: [0, 0, 0, 5, 0, 0, 0, 0], s: [15, 10, 10, 15, 10, 20, 0, 0], l: [0, 0, 0, -5, 0, -5, 0, 0] }, shp: 70, shpM: 30, vig: -12 }) },
  { id: 'inst', name: 'Institutional', d: P({ exp: 0.08, con: 8, hi: -20, sh: 18, wh: 6, bl: -6, temp: -3, vib: 6, sat: -4, cla: 4, nrL: 10, shp: 35 }) },
  { id: 'film', name: 'Film Vintage', d: P({ con: -10, hi: -20, sh: 15, temp: 10, tint: -5, vib: -10, sat: -20, dhz: -8,
      cg: { shH: 180, shS: 15, shL: 4, midH: 30, midS: 8, midL: 0, hiH: 50, hiS: 20, hiL: 0, bal: 0, blend: 60 }, curve: { m: [[0, 28], [70, 72], [128, 130], [200, 196], [255, 232]], r: ID_CURVE(), g: ID_CURVE(), b: [[0, 18], [255, 240]] }, grain: 35, grainSize: 40, vig: -20 }) },
  { id: 'clean', name: 'Clean Commercial', d: P({ exp: 0.15, con: 10, hi: -25, sh: 15, wh: 18, bl: -5, cla: 6, tex: 6, vib: 12, sat: 0, dhz: 4, shp: 45, shpM: 40 }) }
];
/* intensidad 0–200 %: escala cada ajuste respecto al neutro */
function scaleDev(d, k) {
  const D = devDefaults(), o = clone(d);
  for (const key of NUM_KEYS) o[key] = (d[key] || 0) * k;
  ['h', 's', 'l'].forEach(t => o.hsl[t] = d.hsl[t].map(v => v * k));
  ['shS', 'midS', 'hiS', 'shL', 'midL', 'hiL', 'bal'].forEach(t => o.cg[t] = (d.cg[t] || 0) * k);
  for (const c of ['m', 'r', 'g', 'b']) o.curve[c] = d.curve[c].map(([x, y]) => [x, Math.max(0, Math.min(255, x + (y - x) * k))]);
  o.shpR = d.shpR; o.shpD = d.shpD; o.shpM = d.shpM; o.vigMid = d.vigMid; o.vigFeather = d.vigFeather; o.grainSize = d.grainSize; o.grainRough = d.grainRough; o.cg.blend = d.cg.blend;
  ['exp', 'con', 'hi', 'sh', 'wh', 'bl', 'temp', 'tint', 'tex', 'cla', 'dhz', 'vib', 'sat', 'vig'].forEach(key => { o[key] = Math.max(key === 'exp' ? -5 : -100, Math.min(key === 'exp' ? 5 : 100, o[key])); });
  ['shp', 'nrL', 'nrC', 'grain'].forEach(key => o[key] = Math.max(0, Math.min(key === 'shp' ? 150 : 100, o[key])));
  void D; return o;
}
function userPresets() { try { return store.get('devPresets', []) || []; } catch (e) { return []; } }
function saveUserPresets(l) { store.set('devPresets', l); }
function allPresets() { return BUILTIN_PRESETS.map(p => Object.assign({ builtin: true }, p)).concat(userPresets()); }

/* ---------------- panel ---------------- */
let devCur = null, devState = null, devSplit = 0, devClip = false, devPreset = null, devPresetAmt = 100, histT = null;
const $d = s => document.querySelector('#dlgDev ' + s);
function devPanelOpen() { const d = document.getElementById('dlgDev'); return d && d.open; }
const css = `
#dlgDev{position:fixed;inset:auto;right:12px;top:64px;margin:0;width:min(370px,94vw);max-height:calc(100vh - 80px);padding:0;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--txt);box-shadow:0 18px 60px #000a;z-index:60}
#dlgDev .dh{cursor:move}#dlgDev .dvb{overflow:auto;max-height:calc(100vh - 150px);padding:8px 12px 14px}
#dlgDev details{border-top:1px solid var(--line);padding:6px 0}#dlgDev summary{cursor:pointer;font-weight:700;font-size:13px;padding:4px 0;list-style:none}#dlgDev summary::before{content:'▸ ';color:var(--muted)}#dlgDev details[open] summary::before{content:'▾ '}
#dlgDev .sl{display:grid;grid-template-columns:96px 1fr 44px;align-items:center;gap:6px;font-size:12px;margin:3px 0}#dlgDev .sl span{color:var(--muted);cursor:default;user-select:none}#dlgDev .sl input[type=range]{width:100%}#dlgDev .sl input[type=number]{width:44px;padding:2px 3px;font-size:11px;background:var(--bg);border:1px solid var(--line);border-radius:5px;color:var(--txt)}
#dlgDev .grp{font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:6px 0 2px}
#dlgDev .tabs{display:flex;gap:3px;margin:4px 0}#dlgDev .tabs button{flex:1;font-size:11.5px;padding:4px}#dlgDev .tabs button.on{background:var(--acc);color:#111;border-color:var(--acc)}
#dlgDev .pgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#dlgDev .pcard{border:1px solid var(--line);border-radius:8px;overflow:hidden;cursor:pointer;background:#1b1e25;position:relative}#dlgDev .pcard.on{border-color:var(--acc);box-shadow:0 0 0 2px var(--acc)}#dlgDev .pcard img{width:100%;aspect-ratio:1;object-fit:cover;display:block}#dlgDev .pcard span{display:block;font-size:10px;padding:2px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dlgDev .wheels{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;font-size:11px}#dlgDev .wheels canvas{width:100%;aspect-ratio:1;cursor:crosshair;touch-action:none}
#dlgDev .btns{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}#dlgDev .btns button{font-size:11.5px;padding:4px 7px}
#devZones .zadd{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:4px 0}#devZones .zadd button{font-size:11px;padding:6px 4px;white-space:normal;line-height:1.15}
#devZones .zbeauty{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:4px 0 8px}#devZones .zbeauty button{font-size:11px;padding:6px 3px;white-space:normal;line-height:1.15;background:#ff5fa214;border-color:#ff5fa233}
#devZList{display:flex;flex-direction:column;gap:3px;margin:6px 0}
#devZList .zr{display:flex;align-items:center;gap:4px;padding:4px 6px;border:1px solid var(--line);border-radius:8px;cursor:pointer;font-size:12px}
#devZList .zr.on{border-color:var(--acc);background:#ffcc0012}
#devZList .zr b{flex:1;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#devZList .zr button{padding:2px 6px;font-size:11px}
#devZEd{border:1px solid var(--line);border-radius:10px;padding:8px;margin-top:4px;background:#ffffff05}
#devZEd .zhint{font-size:11px;color:var(--acc);margin:2px 0 6px}
#devPaint{position:fixed;z-index:58;cursor:none;touch-action:none;display:none}
#devPaint.show{display:block}
#devRing{position:fixed;z-index:59;pointer-events:none;border:1.5px solid #fff;border-radius:50%;box-shadow:0 0 0 1px #000a;display:none}
#devHist{width:100%;height:84px;background:#111;border-radius:6px;display:block}
#devCurve{width:100%;aspect-ratio:1;background:#15171c;border-radius:6px;cursor:crosshair;touch-action:none;display:block}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
const SL = (k, label, min, max, step = 1, def = 0) => `<div class="sl" data-k="${k}"><span title="Doble clic para regresar a ${def}">${label}</span><input type="range" min="${min}" max="${max}" step="${step}" data-dk="${k}"><input type="number" min="${min}" max="${max}" step="${step}" data-dn="${k}"></div>`;
const html = `<dialog id="dlgDev"><div class="dh"><h2>📷 Revelado</h2><span style="display:flex;gap:4px"><button id="devZoom" title="Ver la foto al 100 %">1:1</button><button data-close-dev title="Cerrar">✕</button></span></div><div class="dvb">
  <canvas id="devHist" width="340" height="84" title="Histograma RGB"></canvas>
  <div class="btns" style="justify-content:space-between"><label class="chk" style="margin:0;font-size:11.5px"><input type="checkbox" id="devClip"> Avisos de recorte</label><label style="margin:0;font-size:11.5px;display:flex;gap:4px;align-items:center">Antes/Después <input type="range" id="devSplit" min="0" max="100" value="0" style="width:90px"></label></div>
  <label class="chk" style="margin:0 0 4px;font-size:11.5px"><input type="checkbox" id="devAutoOpen"> Abrir Revelado al seleccionar una foto</label>
  <div class="btns"><button id="devCopy" title="Copiar los ajustes de esta foto">📋 Copiar</button><button id="devPaste" title="Pegar ajustes en las fotos seleccionadas">📥 Pegar</button><button id="devAll" title="Aplicar estos ajustes a todas las fotos del diseño">🗂 A todas</button><button id="devAuto" title="Ajuste automático según la foto">🌟 Auto</button><button id="devReset" title="Regresar todo al original">↺ Restablecer</button></div>
  <details open><summary>⭐ Presets</summary>
    <div class="sl"><span>Intensidad</span><input type="range" id="devPAmt" min="0" max="200" value="100"><input type="number" id="devPAmtN" min="0" max="200" value="100"></div>
    <div class="pgrid" id="devPresets"></div>
    <div class="btns"><button id="devPSave">💾 Guardar mío</button><button id="devPDup">⧉ Duplicar</button><button id="devPRen">✏️ Renombrar</button><button id="devPDel">🗑 Eliminar</button><button id="devPImp">📥 Importar</button><button id="devPExp">📤 Exportar</button><input type="file" id="devPFile" accept=".json,application/json" style="display:none"></div>
  </details>
  <details open><summary>☀️ Básicos</summary>
    <div class="grp">Balance de blancos</div>${SL('temp', 'Temperatura', -100, 100)}${SL('tint', 'Matiz', -100, 100)}
    <div class="grp">Tono</div>${SL('exp', 'Exposición', -5, 5, 0.05)}${SL('con', 'Contraste', -100, 100)}${SL('hi', 'Altas luces', -100, 100)}${SL('sh', 'Sombras', -100, 100)}${SL('wh', 'Blancos', -100, 100)}${SL('bl', 'Negros', -100, 100)}
    <div class="grp">Presencia</div>${SL('tex', 'Textura', -100, 100)}${SL('cla', 'Claridad', -100, 100)}${SL('dhz', 'Borrar neblina', -100, 100)}${SL('vib', 'Intensidad', -100, 100)}${SL('sat', 'Saturación', -100, 100)}
  </details>
  <details open id="devZones"><summary>🎯 Ajustes por zona y belleza</summary>
    <div class="grp">Nueva zona</div>
    <div class="zadd"><button data-zn="auto" title="Pinta una parte y se corrige sola">🌟 Zona automática</button><button data-zn="brush">🖌 Pincel</button><button data-zn="linear">▤ Degradado</button><button data-zn="radial">◎ Radial</button><button data-zn="person">👤 Persona</button><button data-zn="bg">🏞 Fondo</button><button data-zn="skinz">🙂 Piel</button></div>
    <div class="grp">Belleza (gratis, en tu PC)</div>
    <div class="zbeauty"><button data-zb="teeth">🦷 Blanquear dientes</button><button data-zb="eyes">👁 Iluminar ojos</button><button data-zb="bags">😴 Quitar ojeras</button><button data-zb="lips">💋 Labios</button><button data-zb="blush">🌸 Rubor</button><button data-zb="shine">✨ Quitar brillos</button><button data-zb="smooth">🧴 Suavizar zona</button><button data-zb="even">🙂 Piel pareja</button><button data-zb="tan">☀️ Bronceado</button></div>
    <div id="devZList"></div>
    <div id="devZEd" style="display:none"></div>
  </details>
  <details><summary>📈 Curva de tonos</summary><div class="tabs" id="devCTabs"><button data-ct="m" class="on">RGB</button><button data-ct="r" style="color:#ff6b6b">Rojo</button><button data-ct="g" style="color:#6bff8e">Verde</button><button data-ct="b" style="color:#6bb3ff">Azul</button></div>
    <canvas id="devCurve" width="300" height="300"></canvas><p class="muted" style="font-size:10.5px;margin:3px 0">Clic para agregar punto · arrastra para mover · doble clic en un punto para quitarlo.</p><div class="btns"><button id="devCurveS">Curva S</button><button id="devCurveR">Recta</button></div></details>
  <details><summary>🎨 Mezclador HSL</summary><div class="tabs" id="devHTabs"><button data-ht="h" class="on">Tono</button><button data-ht="s">Saturación</button><button data-ht="l">Luminancia</button></div><div id="devHsl"></div></details>
  <details><summary>🎡 Gradación de color</summary><div class="wheels"><div><canvas data-wh="sh" width="120" height="120"></canvas>Sombras</div><div><canvas data-wh="mid" width="120" height="120"></canvas>Medios</div><div><canvas data-wh="hi" width="120" height="120"></canvas>Iluminaciones</div></div>
    ${SL('cg.shL', 'Lum. sombras', -100, 100)}${SL('cg.midL', 'Lum. medios', -100, 100)}${SL('cg.hiL', 'Lum. ilum.', -100, 100)}${SL('cg.bal', 'Balance', -100, 100)}${SL('cg.blend', 'Fusión', 0, 100, 1, 50)}</details>
  <details><summary>🔎 Detalle</summary><div class="grp">Nitidez</div>${SL('shp', 'Cantidad', 0, 150)}${SL('shpD', 'Detalle', 0, 100, 1, 25)}${SL('shpM', 'Máscara', 0, 100)}
    <div class="grp">Reducción de ruido</div>${SL('nrL', 'Luminancia', 0, 100)}${SL('nrC', 'Color', 0, 100)}</details>
  <details><summary>🎞 Efectos</summary><div class="grp">Viñeta</div>${SL('vig', 'Cantidad', -100, 100)}${SL('vigMid', 'Punto medio', 0, 100, 1, 50)}${SL('vigFeather', 'Difuminado', 0, 100, 1, 50)}
    <div class="grp">Grano</div>${SL('grain', 'Cantidad', 0, 100)}${SL('grainSize', 'Tamaño', 0, 100, 1, 25)}${SL('grainRough', 'Aspereza', 0, 100, 1, 50)}</details>
</div></dialog>`;
document.body.insertAdjacentHTML('beforeend', html);
const dlg = document.getElementById('dlgDev');
dlg.querySelector('[data-close-dev]').onclick = () => devClose();
/* arrastrar la ventana */
(() => { const h = dlg.querySelector('.dh'); let sx, sy, ox, oy, on = false; h.addEventListener('mousedown', e => { if (e.target.closest('button')) return; on = true; sx = e.clientX; sy = e.clientY; const r = dlg.getBoundingClientRect(); ox = r.left; oy = r.top; e.preventDefault(); });
  addEventListener('mousemove', e => { if (!on) return; dlg.style.left = Math.max(0, ox + e.clientX - sx) + 'px'; dlg.style.top = Math.max(0, oy + e.clientY - sy) + 'px'; dlg.style.right = 'auto'; }); addEventListener('mouseup', () => on = false); })();

const getK = (d, k) => k.includes('.') ? d[k.split('.')[0]][k.split('.')[1]] : d[k];
const setK = (d, k, v) => { if (k.includes('.')) d[k.split('.')[0]][k.split('.')[1]] = v; else d[k] = v; };
const DEF = devDefaults();
function devSync() {
  if (!devCur) return; devState = normDev(devCur.dev);
  dlg.querySelectorAll('[data-dk]').forEach(r => { const v = getK(devState, r.dataset.dk); r.value = v; });
  dlg.querySelectorAll('[data-dn]').forEach(n => { n.value = Math.round(getK(devState, n.dataset.dn) * 100) / 100; });
  renderHsl(); drawCurve(); drawWheels(); queueHist(); if (!zones().some(z => z.id === zSel)) { zSel = null; zPaintOff(); } zRenderUI();
}
let rafQ = null, fullT = null;
function devCommit(preview) {
  if (!devCur) return; devCur.dev = isIdentity(devState) ? null : clone(devState);
  if (rafQ) cancelAnimationFrame(rafQ);
  rafQ = requestAnimationFrame(() => { rafQ = null; try { devApply(devCur, { preview, split: devSplit, clip: devClip }); } catch (e) { console.error(e); toast('Revelado: ' + (e.message || e)); } queueHist(); });
  clearTimeout(fullT); if (preview) fullT = setTimeout(() => devCommit(false), 350); else { clearTimeout(histT); setTimeout(() => { histLabel = 'Revelado'; pushHistory(); }, 30); }
}
function bindSliders() {
  dlg.querySelectorAll('[data-dk]').forEach(r => {
    r.addEventListener('input', () => { setK(devState, r.dataset.dk, +r.value); const n = dlg.querySelector(`[data-dn="${r.dataset.dk}"]`); if (n) n.value = r.value; devPreset = null; markPreset(); devCommit(true); });
    r.addEventListener('change', () => devCommit(false));
    r.addEventListener('dblclick', () => resetKey(r.dataset.dk));
  });
  dlg.querySelectorAll('[data-dn]').forEach(n => n.addEventListener('change', () => { setK(devState, n.dataset.dn, +n.value); const r = dlg.querySelector(`[data-dk="${n.dataset.dn}"]`); if (r) r.value = n.value; devCommit(false); }));
  dlg.querySelectorAll('.sl span').forEach(sp => sp.addEventListener('dblclick', () => { const k = sp.parentElement.dataset.k; if (k) resetKey(k); }));
}
function resetKey(k) { setK(devState, k, getK(DEF, k)); devSync(); devCommit(false); }

/* ---- HSL ---- */
let hslTab = 'h';
function renderHsl() { const box = $d('#devHsl'); box.innerHTML = HSL_NAMES.map((n, i) => `<div class="sl"><span style="color:${HSL_COLORS[i]}" data-hi="${i}" title="Doble clic para regresar a 0">${n}</span><input type="range" min="-100" max="100" value="${devState.hsl[hslTab][i]}" data-hs="${i}"><input type="number" min="-100" max="100" value="${devState.hsl[hslTab][i]}" data-hn="${i}"></div>`).join('');
  box.querySelectorAll('[data-hs]').forEach(r => { r.oninput = () => { devState.hsl[hslTab][+r.dataset.hs] = +r.value; box.querySelector(`[data-hn="${r.dataset.hs}"]`).value = r.value; devCommit(true); }; r.onchange = () => devCommit(false); r.ondblclick = () => { devState.hsl[hslTab][+r.dataset.hs] = 0; renderHsl(); devCommit(false); }; });
  box.querySelectorAll('[data-hn]').forEach(n => n.onchange = () => { devState.hsl[hslTab][+n.dataset.hn] = +n.value; renderHsl(); devCommit(false); });
  box.querySelectorAll('[data-hi]').forEach(sp => sp.ondblclick = () => { devState.hsl[hslTab][+sp.dataset.hi] = 0; renderHsl(); devCommit(false); }); }
$d('#devHTabs').querySelectorAll('button').forEach(b => b.onclick = () => { hslTab = b.dataset.ht; $d('#devHTabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); renderHsl(); });

/* ---- curva interactiva ---- */
let curveCh = 'm', dragPt = -1;
const cv = $d('#devCurve');
function drawCurve() { const x = cv.getContext('2d'), W2 = cv.width, H2 = cv.height; x.clearRect(0, 0, W2, H2); x.strokeStyle = '#2b2f38'; x.lineWidth = 1; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(i * W2 / 4, 0); x.lineTo(i * W2 / 4, H2); x.moveTo(0, i * H2 / 4); x.lineTo(W2, i * H2 / 4); x.stroke(); }
  if (histData) { const hd = histData[curveCh === 'm' ? 3 : { r: 0, g: 1, b: 2 }[curveCh]]; const mx = Math.max(...hd) || 1; x.fillStyle = '#ffffff14'; x.beginPath(); x.moveTo(0, H2); hd.forEach((v, i) => x.lineTo(i / 255 * W2, H2 - v / mx * H2 * 0.9)); x.lineTo(W2, H2); x.fill(); }
  x.strokeStyle = '#555'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(0, H2); x.lineTo(W2, 0); x.stroke(); x.setLineDash([]);
  const col = { m: '#fff', r: '#ff6b6b', g: '#6bff8e', b: '#6bb3ff' }[curveCh]; const L = curveLUT(devState.curve[curveCh]); x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); for (let i = 0; i < 256; i++) { const px = i / 255 * W2, py = H2 - L[i] * H2; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
  x.fillStyle = col; devState.curve[curveCh].forEach(([a, b]) => { x.beginPath(); x.arc(a / 255 * W2, H2 - b / 255 * H2, 5, 0, 7); x.fill(); }); }
const cpos = e => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(255, (e.clientX - r.left) / r.width * 255)), Math.max(0, Math.min(255, 255 - (e.clientY - r.top) / r.height * 255))]; };
cv.addEventListener('pointerdown', e => { const [a, b] = cpos(e); const pts = devState.curve[curveCh]; let best = -1, bd = 1e9; pts.forEach(([x, y], i) => { const d = Math.hypot(x - a, y - b); if (d < bd) { bd = d; best = i; } });
  if (bd < 12) dragPt = best; else { pts.push([Math.round(a), Math.round(b)]); pts.sort((p, q) => p[0] - q[0]); dragPt = pts.findIndex(p => p[0] === Math.round(a) && p[1] === Math.round(b)); } cv.setPointerCapture(e.pointerId); drawCurve(); devCommit(true); });
cv.addEventListener('pointermove', e => { if (dragPt < 0) return; const pts = devState.curve[curveCh]; let [a, b] = cpos(e); const lo = dragPt > 0 ? pts[dragPt - 1][0] + 1 : 0, hi = dragPt < pts.length - 1 ? pts[dragPt + 1][0] - 1 : 255; if (dragPt === 0) a = Math.min(a, hi); else if (dragPt === pts.length - 1) a = Math.max(a, lo); else a = Math.max(lo, Math.min(hi, a)); pts[dragPt] = [Math.round(a), Math.round(b)]; drawCurve(); devCommit(true); });
cv.addEventListener('pointerup', () => { if (dragPt >= 0) { dragPt = -1; devCommit(false); } });
cv.addEventListener('dblclick', e => { const [a, b] = cpos(e); const pts = devState.curve[curveCh]; if (pts.length <= 2) return; let best = -1, bd = 1e9; pts.forEach(([x, y], i) => { const d = Math.hypot(x - a, y - b); if (d < bd) { bd = d; best = i; } }); if (bd < 14 && best > 0 && best < pts.length - 1) { pts.splice(best, 1); drawCurve(); devCommit(false); } });
$d('#devCTabs').querySelectorAll('button').forEach(b => b.onclick = () => { curveCh = b.dataset.ct; $d('#devCTabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); drawCurve(); });
$d('#devCurveS').onclick = () => { devState.curve[curveCh] = clone(S_CURVE); drawCurve(); devCommit(false); };
$d('#devCurveR').onclick = () => { devState.curve[curveCh] = ID_CURVE(); drawCurve(); devCommit(false); };

/* ---- ruedas de color ---- */
function drawWheel(c, H, S) { const x = c.getContext('2d'), w = c.width, r = w / 2 - 4; const img = x.createImageData(w, w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const dx = i - w / 2, dy = j - w / 2, d = Math.hypot(dx, dy); const k = (j * w + i) * 4; if (d > r) { img.data[k + 3] = 0; continue; } const h = (Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360, s = d / r; const rgb = hsv(h, s * 0.85, 0.85); img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2]; img.data[k + 3] = 255; } x.putImageData(img, 0, 0);
  const a = H * Math.PI / 180, px = w / 2 + Math.cos(a) * S / 100 * r, py = w / 2 - Math.sin(a) * S / 100 * r; x.strokeStyle = '#000'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, 6, 0, 7); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.stroke(); }
function hsv(h, s, v) { const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5) * 255, f(3) * 255, f(1) * 255]; }
function drawWheels() { dlg.querySelectorAll('[data-wh]').forEach(c => { const k = c.dataset.wh; drawWheel(c, devState.cg[k + 'H'], devState.cg[k + 'S']); }); }
dlg.querySelectorAll('[data-wh]').forEach(c => { let on = false; const set = e => { const r = c.getBoundingClientRect(); const dx = (e.clientX - r.left) / r.width * 2 - 1, dy = (e.clientY - r.top) / r.height * 2 - 1; const k = c.dataset.wh; devState.cg[k + 'H'] = Math.round((Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360); devState.cg[k + 'S'] = Math.round(Math.min(1, Math.hypot(dx, dy) / 0.94) * 100); drawWheel(c, devState.cg[k + 'H'], devState.cg[k + 'S']); devCommit(true); };
  c.addEventListener('pointerdown', e => { on = true; c.setPointerCapture(e.pointerId); set(e); }); c.addEventListener('pointermove', e => { if (on) set(e); }); c.addEventListener('pointerup', () => { if (on) { on = false; devCommit(false); } });
  c.addEventListener('dblclick', () => { const k = c.dataset.wh; devState.cg[k + 'H'] = 0; devState.cg[k + 'S'] = 0; drawWheels(); devCommit(false); }); });

/* ---- histograma ---- */
let histData = null;
function queueHist() { clearTimeout(histT); histT = setTimeout(drawHist, 120); }
function drawHist() { if (!devCur) return; try { const el = devCur._devOut || origOf(devCur); const c = document.createElement('canvas'); const [w, h] = elSize(el); const k = Math.min(1, 256 / Math.max(w, h)); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(el, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data;
  const H = [new Array(256).fill(0), new Array(256).fill(0), new Array(256).fill(0), new Array(256).fill(0)]; let clipHi = 0, clipLo = 0, n = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 10) continue; n++; H[0][d[i]]++; H[1][d[i + 1]]++; H[2][d[i + 2]]++; const l = Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]); H[3][l]++; if (Math.max(d[i], d[i + 1], d[i + 2]) >= 254) clipHi++; if (Math.min(d[i], d[i + 1], d[i + 2]) <= 1) clipLo++; }
  histData = H; const hc = $d('#devHist'), g = hc.getContext('2d'), W2 = hc.width, H2 = hc.height; g.clearRect(0, 0, W2, H2); g.fillStyle = '#111'; g.fillRect(0, 0, W2, H2); const mx = Math.max(1, ...H[0].slice(2, 254), ...H[1].slice(2, 254), ...H[2].slice(2, 254)); g.globalCompositeOperation = 'lighter';
  [['#ff3b3b', 0], ['#3bff6a', 1], ['#3b8cff', 2]].forEach(([col, ch]) => { g.fillStyle = col + 'aa'; g.beginPath(); g.moveTo(0, H2); H[ch].forEach((v, i) => g.lineTo(i / 255 * W2, H2 - Math.min(1, v / mx) * (H2 - 4))); g.lineTo(W2, H2); g.fill(); });
  g.globalCompositeOperation = 'source-over'; g.font = '10px sans-serif'; if (n && clipHi / n > 0.005) { g.fillStyle = '#ff5050'; g.fillText('▲ luces quemadas ' + (clipHi / n * 100).toFixed(1) + '%', W2 - 140, 12); } if (n && clipLo / n > 0.005) { g.fillStyle = '#5aa0ff'; g.fillText('▼ sombras empastadas ' + (clipLo / n * 100).toFixed(1) + '%', 4, 12); }
  if ($d('#devCurve') && dlg.querySelector('details:nth-of-type(3)').open) drawCurve(); } catch (e) { console.warn('histograma', e); } }

/* ---- presets ---- */
async function renderPresets() {
  const box = $d('#devPresets'); const L = allPresets(); box.innerHTML = L.map(p => `<div class="pcard${devPreset === p.id ? ' on' : ''}" data-pid="${p.id}" title="${p.name}${p.builtin ? '' : ' (tuyo)'}"><img alt=""><span>${p.builtin ? '' : '★ '}${p.name}</span></div>`).join('');
  box.querySelectorAll('.pcard').forEach(c => c.onclick = () => applyPreset(c.dataset.pid));
  if (!devCur) return; const orig = origOf(devCur); const [w, h] = elSize(orig); const k = 160 / Math.max(w, h); const tw = Math.max(16, Math.round(w * k)), th = Math.max(16, Math.round(h * k));
  const small = document.createElement('canvas'); small.width = tw; small.height = th; small.getContext('2d').drawImage(orig, 0, 0, tw, th);
  const cards = [...box.querySelectorAll('.pcard')];
  for (let i = 0; i < L.length; i++) { try { const glc = devRender(small, L[i].d, tw, th); cards[i].querySelector('img').src = glc.toDataURL('image/jpeg', 0.8); } catch (e) {} if (i % 4 === 3) await new Promise(r => setTimeout(r, 0)); }
  try { const G = glInit(); const r = G.cache.get(small); if (r) { G.gl.deleteTexture(r.src); ['b1', 'bm', 'b2', 'b3'].forEach(q => freeFbo(G.gl, r[q])); G.cache.delete(small); } } catch (e) {}
}
function markPreset() { $d('#devPresets').querySelectorAll('.pcard').forEach(c => c.classList.toggle('on', c.dataset.pid === devPreset)); }
function applyPreset(id) { const p = allPresets().find(x => x.id === id); if (!p) return; devPreset = id; const keepZ = devState ? devState.zones : []; devState = scaleDev(normDev(p.d), devPresetAmt / 100); devState.zones = keepZ; devCur.dev = clone(devState); devSync(); markPreset(); devCommit(false); }
const amt = $d('#devPAmt'), amtN = $d('#devPAmtN');
amt.oninput = () => { devPresetAmt = +amt.value; amtN.value = amt.value; if (devPreset) { const p = allPresets().find(x => x.id === devPreset); if (p) { const keepZ = devState.zones; devState = scaleDev(normDev(p.d), devPresetAmt / 100); devState.zones = keepZ; devSync(); devCommit(true); } } };
amt.onchange = () => { if (devPreset) devCommit(false); };
amtN.onchange = () => { amt.value = amtN.value; amt.oninput(); amt.onchange(); };
amt.ondblclick = () => { amt.value = 100; amt.oninput(); amt.onchange(); };
$d('#devPSave').onclick = () => { if (!devCur) return; const n = prompt('Nombre de tu preset:', 'Mi estilo'); if (!n) return; const L = userPresets(); const id = 'u' + Date.now(); L.push({ id, name: n.slice(0, 40), d: clone(devState) }); saveUserPresets(L); devPreset = id; renderPresets(); toast('Preset guardado: ' + n); };
$d('#devPDup').onclick = () => { const p = allPresets().find(x => x.id === devPreset); if (!p) return toast('Elige primero un preset'); const L = userPresets(); const id = 'u' + Date.now(); L.push({ id, name: (p.name + ' copia').slice(0, 40), d: clone(p.d) }); saveUserPresets(L); devPreset = id; renderPresets(); };
$d('#devPRen').onclick = () => { const L = userPresets(); const p = L.find(x => x.id === devPreset); if (!p) return toast('Solo se pueden renombrar tus presets (★)'); const n = prompt('Nuevo nombre:', p.name); if (!n) return; p.name = n.slice(0, 40); saveUserPresets(L); renderPresets(); };
$d('#devPDel').onclick = () => { const L = userPresets(); const i = L.findIndex(x => x.id === devPreset); if (i < 0) return toast('Solo se pueden eliminar tus presets (★)'); if (!confirm('¿Eliminar el preset "' + L[i].name + '"?')) return; L.splice(i, 1); saveUserPresets(L); devPreset = null; renderPresets(); };
$d('#devPExp').onclick = () => { const L = userPresets(); const p = allPresets().find(x => x.id === devPreset); const data = { app: 'diseno-centro-revelado', v: 1, presets: p && !p.builtin ? [p] : (L.length ? L : [{ id: 'actual', name: 'Ajustes actuales', d: devState }]) }; download(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), `presets-revelado-${stamp()}.json`); };
$d('#devPImp').onclick = () => $d('#devPFile').click();
$d('#devPFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const j = JSON.parse(await f.text()); const list = Array.isArray(j) ? j : (j.presets || (j.d ? [j] : null)); if (!list || !list.length) throw new Error('El archivo no tiene presets de DISEÑO MR.'); const L = userPresets(); let n = 0, warn = 0; for (const p of list) { if (!p || !p.d) { warn++; continue; } const known = Object.keys(devDefaults()); Object.keys(p.d).forEach(k => { if (!known.includes(k)) warn++; }); L.push({ id: 'u' + Date.now() + n, name: String(p.name || 'Importado').slice(0, 40), d: normDev(p.d) }); n++; } saveUserPresets(L); renderPresets(); toast(`Importados ${n} preset(s)` + (warn ? ` · ${warn} parámetro(s) no compatibles se ignoraron` : ''), 6000); } catch (err) { alertErr(err); } };

/* ---- botones ---- */
$d('#devCopy').onclick = () => { if (!devCur) return; store.set('devClipboard', clone(devState)); toast('Ajustes copiados. Selecciona otra(s) foto(s) y dale 📥 Pegar.'); };
$d('#devPaste').onclick = () => { const c = store.get('devClipboard', null); if (!c) return toast('Primero copia los ajustes de una foto'); const imgs = canvas.getActiveObjects().filter(o => o.type === 'image'); const L = imgs.length ? imgs : (devCur ? [devCur] : []); if (!L.length) return toast('Selecciona una o varias fotos'); busy('Aplicando ajustes…'); setTimeout(() => { try { L.forEach(o => { o.dev = clone(c); devApply(o); }); } finally { busy(); } if (devCur) devSync(); histLabel = 'Pegar revelado'; pushHistory(); toast('Ajustes pegados en ' + L.length + ' foto(s)'); }, 30); };
$d('#devAll').onclick = () => { if (!devCur) return; const L = canvas.getObjects().filter(o => o.type === 'image' && o !== devCur && !o.placeholder); if (!L.length) return toast('No hay otras fotos en el diseño'); if (!confirm('¿Aplicar estos ajustes a las otras ' + L.length + ' foto(s) del diseño?')) return; busy('Aplicando por lote…'); setTimeout(() => { try { L.forEach(o => { o.dev = clone(devState); devApply(o); }); } finally { busy(); } histLabel = 'Revelado por lote'; pushHistory(); toast('Listo: ' + L.length + ' foto(s)'); }, 30); };
$d('#devReset').onclick = () => { if (!devCur) return; devState = devDefaults(); devPreset = null; devSync(); markPreset(); devCommit(false); };
$d('#devAuto').onclick = () => { if (!devCur) return; const a = autoParams(origOf(devCur)); Object.assign(devState, a); devPreset = null; devSync(); markPreset(); devCommit(false); toast('🌟 Ajuste automático aplicado: muévelo a tu gusto'); };
$d('#devAutoOpen').checked=!!store.get('devAutoOpen',false);$d('#devAutoOpen').onchange=e=>store.set('devAutoOpen',e.target.checked);
$d('#devSplit').oninput = e => { devSplit = +e.target.value / 100; devCommit(true); };
$d('#devSplit').onchange = e => { devSplit = +e.target.value / 100; if (devSplit === 0) devCommit(false); else { try { devApply(devCur, { split: devSplit, clip: devClip }); } catch (err) {} } };
$d('#devClip').onchange = e => { devClip = e.target.checked; try { devApply(devCur, { split: devSplit, clip: devClip }); } catch (err) {} };
$d('#devZoom').onclick = () => { if (!devCur) return; setZoom(1); const st = document.getElementById('stage'); const c = devCur.getCenterPoint(); if (st) { requestAnimationFrame(() => { st.scrollLeft = c.x - st.clientWidth / 2 + 40; st.scrollTop = c.y - st.clientHeight / 2 + 40; }); } };

/* ajuste automático por análisis del histograma */
function autoParams(el) { const c = document.createElement('canvas'); const [w, h] = elSize(el); const k = Math.min(1, 300 / Math.max(w, h)); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(el, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data;
  const Ls = []; let sr = 0, sg = 0, sb = 0, ss = 0, n = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 10) continue; const r = d[i], g = d[i + 1], b = d[i + 2]; Ls.push(0.2126 * r + 0.7152 * g + 0.0722 * b); sr += r; sg += g; sb += b; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); ss += mx ? (mx - mn) / mx : 0; n++; }
  if (!n) return {}; Ls.sort((a, b) => a - b); const q = p => Ls[Math.floor(p * (Ls.length - 1))]; const med = q(0.5), lo = q(0.01), hi = q(0.99);
  const exp = Math.max(-1.5, Math.min(1.5, Math.log2(118 / Math.max(10, med)) * 0.75)); const spread = hi - lo;
  const ar = sr / n, ab = sb / n, ag = sg / n; const temp = Math.max(-40, Math.min(40, (ab - ar) / 255 * 120)); const tint = Math.max(-30, Math.min(30, (ag - (ar + ab) / 2) / 255 * 100));
  return { exp: Math.round(exp * 20) / 20, con: Math.round(Math.max(-10, Math.min(30, (190 - spread) / 4))), hi: hi > 245 ? -35 : -15, sh: lo < 12 ? 25 : 10, wh: hi < 230 ? Math.round((235 - hi) / 2) : 0, bl: lo > 20 ? -Math.round(lo / 2) : -5, temp: Math.round(temp), tint: Math.round(tint), vib: Math.round(Math.max(0, Math.min(35, (0.42 - ss / n) * 90))), cla: 8, dhz: spread < 160 ? 10 : 0 }; }

/* ---------------- zonas: panel e interacción ---------------- */
let zSel = null, zPaint = false, zErase = false, zSize = 40, zHard = 60, zShow = false;
const ZLAB = { exp: ['Exposición', -2, 2, 0.05], con: ['Contraste', -100, 100, 1], hi: ['Altas luces', -100, 100, 1], sh: ['Sombras', -100, 100, 1], temp: ['Temperatura', -100, 100, 1], tint: ['Matiz', -100, 100, 1], sat: ['Saturación', -100, 100, 1], cla: ['Claridad (− suaviza)', -100, 100, 1] };
const ZBEAUTY = {
  teeth: ['Blanquear dientes', 'brush', { sat: -60, exp: 0.25, temp: -14, hi: -10 }, 14, 'Pinta solo sobre los dientes'],
  eyes: ['Iluminar ojos', 'brush', { exp: 0.3, cla: 35, sat: 12, con: 10 }, 12, 'Pinta sobre el iris y lo blanco de los ojos'],
  bags: ['Quitar ojeras', 'brush', { exp: 0.28, sh: 35, cla: -45, temp: 8, sat: -12 }, 24, 'Pinta debajo de los ojos'],
  lips: ['Labios', 'brush', { sat: 35, tint: 12, con: 8 }, 16, 'Pinta sobre los labios'],
  blush: ['Rubor', 'brush', { tint: 14, temp: 10, sat: 14, exp: 0.04 }, 50, 'Pinta suave sobre las mejillas'],
  shine: ['Quitar brillos', 'brush', { hi: -70, exp: -0.15, cla: -20 }, 30, 'Pinta sobre la frente, nariz o mejillas brillosas'],
  smooth: ['Suavizar zona', 'brush', { cla: -85, hi: -10 }, 40, 'Pinta sobre la piel que quieras suavizar (evita ojos y boca)'],
  even: ['Piel pareja', 'skin', { cla: -45, hi: -15, sat: -6, exp: 0.05 }, 0, 'Se aplica sola a los tonos de piel'],
  tan: ['Bronceado', 'skin', { temp: 18, sat: 12, exp: -0.12, con: 8 }, 0, 'Se aplica sola a los tonos de piel']
};
function zones() { return devState ? (devState.zones = devState.zones || []) : []; }
function zFind(id) { return zones().find(z => z.id === id); }
function zRender(preview) { devCommitZ(preview); }
function devCommitZ(preview) {
  if (!devCur) return; devCur.dev = isIdentity(devState) ? null : clone(devState);
  if (rafQ) cancelAnimationFrame(rafQ);
  rafQ = requestAnimationFrame(() => { rafQ = null; try { devApply(devCur, { preview, split: devSplit, clip: devClip, showZone: zShow && zSel ? zSel : null }); } catch (e) { console.error(e); } queueHist(); });
  clearTimeout(fullT); if (preview) fullT = setTimeout(() => devCommitZ(false), 400); else { setTimeout(() => { histLabel = 'Ajuste por zona'; pushHistory(); }, 30); }
}
function zNew(kind, beauty, auto) {
  if (!devCur) return toast('Selecciona una foto');
  const z = normZone({ name: { brush: 'Pincel', linear: 'Degradado', radial: 'Radial', person: 'Persona', bg: 'Fondo', skinz: 'Piel' }[kind] || 'Zona', type: kind === 'skinz' ? 'skin' : (kind === 'person' || kind === 'bg') ? 'brush' : kind, inv: kind === 'bg', feather: kind === 'linear' ? 0 : 50 });
  if (kind === 'skinz') z.p.cla = -30;
  else if (kind === 'radial') z.p.exp = 0.3; else if (kind === 'linear') z.p.exp = -0.4; else z.p.exp = 0.3;
  if (beauty) { const b = ZBEAUTY[beauty]; z.name = b[0]; z.type = b[1]; Object.assign(z.p, { exp: 0, con: 0, hi: 0, sh: 0, temp: 0, tint: 0, sat: 0, cla: 0 }, b[2]); if (b[3]) zSize = b[3]; zHard = 45; }
  if (auto) { z.name = 'Zona automática'; z.auto = true; Object.keys(z.p).forEach(k => z.p[k] = 0); }
  zones().push(z); zSel = z.id; zErase = false;
  if (kind === 'person' || kind === 'bg') { zAutoSubject(z); }
  else if (z.type === 'brush') { const c = document.createElement('canvas'); const [iw, ih] = elSize(origOf(devCur)); const k = Math.min(1, 1024 / Math.max(iw, ih)); c.width = Math.max(1, Math.round(iw * k)); c.height = Math.max(1, Math.round(ih * k)); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); maskCache.set(z.id, { c, url: null, live: true }); zShow = true; zPaintOn(); }
  else if (z.type === 'linear' || z.type === 'radial') { zShow = true; zPaintOn(); }
  zRenderUI(); devCommitZ(true);
  toast(auto ? '🌟 Pinta la parte que quieres corregir: al soltar el pincel se corrige sola. Cuando termines: ✔ Listo.' : beauty ? '💄 ' + ZBEAUTY[beauty][4] + '. Cuando termines: ✔ Listo.' : (z.type === 'brush' && kind === 'brush' ? '🖌 Pinta sobre la foto la zona que quieres ajustar' : z.type === 'linear' ? '▤ Arrastra sobre la foto: donde empiezas se aplica completo y se desvanece hacia donde sueltas' : z.type === 'radial' ? '◎ Arrastra desde el centro hacia afuera para marcar la zona' : ''), 6000);
}
async function zAutoSubject(z) {
  const o = devCur; const el = origOf(o); const [iw, ih] = elSize(el); const k = Math.min(1, 1024 / Math.max(iw, ih)); const w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(el, 0, 0, w, h);
  try { if (typeof busy === 'function') busy('Buscando a la persona… (gratis, en tu PC)');
    const blob = await cutoutBlob(await canvasToBlob(c)); const url = await readFileAsDataURL(blob); const im = await loadImg(url);
    const t = document.createElement('canvas'); t.width = w; t.height = h; const tx = t.getContext('2d'); tx.drawImage(im, 0, 0, w, h); const id = tx.getImageData(0, 0, w, h); const d = id.data;
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; d[i] = d[i + 1] = d[i + 2] = a; d[i + 3] = 255; } tx.putImageData(id, 0, 0);
    z.mask = t.toDataURL('image/png'); maskCache.set(z.id, { c: t, url: z.mask });
    if (devCur === o) { zRenderUI(); devCommitZ(false); }
  } catch (e) { if (typeof alertErr === 'function') alertErr(e); else toast('No pude encontrar a la persona'); zones().splice(zones().indexOf(z), 1); zSel = null; zRenderUI(); }
  finally { if (typeof busy === 'function') busy(); }
}
/* ---- 🌟 corrección automática de una zona (mira solo los píxeles marcados) ---- */
function zAutoFix(z) {
  const m = maskCache.get(z.id); if (!m || !m.c || !m.c.width || !devCur) return false;
  const el = origOf(devCur); const [iw, ih] = elSize(el); const k = Math.min(1, 256 / Math.max(iw, ih)); const w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(el, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data;
  const mc = document.createElement('canvas'); mc.width = w; mc.height = h; const mx = mc.getContext('2d', { willReadFrequently: true }); mx.drawImage(m.c, 0, 0, w, h); const md = mx.getImageData(0, 0, w, h).data;
  const Ls = []; let sr = 0, sg = 0, sb = 0, ss = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) { const sel = z.inv ? md[i] < 128 : md[i] >= 128; if (!sel || d[i + 3] < 10) continue; const r = d[i], g = d[i + 1], b = d[i + 2]; Ls.push(0.2126 * r + 0.7152 * g + 0.0722 * b); sr += r; sg += g; sb += b; const mxv = Math.max(r, g, b), mn = Math.min(r, g, b); ss += mxv ? (mxv - mn) / mxv : 0; n++; }
  if (n < 30) { toast('Pinta primero un poco más de la zona'); return false; }
  Ls.sort((a, b) => a - b); const q = p => Ls[Math.floor(p * (Ls.length - 1))]; const med = q(0.5), lo = q(0.02), hi = q(0.98), spread = hi - lo;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)); const ar = sr / n, ab = sb / n; const sat = ss / n;
  Object.assign(z.p, { exp: Math.round(cl(Math.log2(118 / Math.max(10, med)) * 0.8, -1.2, 1.2) * 20) / 20, con: Math.round(cl((170 - spread) / 5, -10, 25)), hi: hi > 240 ? -40 : -10, sh: med < 90 ? 35 : (lo < 15 ? 20 : 5), temp: Math.round(cl((ab - ar) / 255 * 70, -12, 12)), tint: 0, sat: sat < 0.35 ? Math.round(cl((0.4 - sat) * 80, 0, 25)) : 0, cla: 10 });
  z.amt = 100; zRenderUI(); devCommitZ(false); return true;
}
function zRenderUI() {
  const L = $d('#devZList'), E = $d('#devZEd'); if (!L) return; const Z = zones();
  L.innerHTML = Z.length ? Z.map(z => `<div class="zr${z.id === zSel ? ' on' : ''}" data-z="${z.id}"><b>${({ brush: '🖌', linear: '▤', radial: '◎', skin: '🙂' })[z.type] || '•'} ${z.name}</b><button data-zv="${z.id}" title="Mostrar / ocultar">${z.on === false ? '🙈' : '👁'}</button><button data-zi="${z.id}" title="Invertir zona">◐</button><button data-zd="${z.id}" title="Borrar zona">🗑</button></div>`).join('') : '<p class="muted" style="font-size:11px;margin:2px 0">Aún no hay zonas. Agrega una arriba para corregir color, luz y más solo en una parte de la foto.</p>';
  L.querySelectorAll('.zr').forEach(r => r.onclick = e => { if (e.target.closest('button')) return; zSel = r.dataset.z; const z = zFind(zSel); if (z && (z.type !== 'skin')) { zShow = true; } zRenderUI(); devCommitZ(true); });
  L.querySelectorAll('[data-zv]').forEach(b => b.onclick = () => { const z = zFind(b.dataset.zv); z.on = z.on === false; zRenderUI(); devCommitZ(false); });
  L.querySelectorAll('[data-zi]').forEach(b => b.onclick = () => { const z = zFind(b.dataset.zi); z.inv = !z.inv; zRenderUI(); devCommitZ(false); });
  L.querySelectorAll('[data-zd]').forEach(b => b.onclick = () => { const i = Z.findIndex(z => z.id === b.dataset.zd); if (i >= 0) { maskCache.delete(Z[i].id); Z.splice(i, 1); } if (zSel === b.dataset.zd) { zSel = null; zPaintOff(); } zRenderUI(); devCommitZ(false); });
  const z = zFind(zSel); if (!z) { E.style.display = 'none'; return; }
  E.style.display = '';
  const sl = (k, lab, mn, mx, st, v) => `<div class="sl"><span title="Doble clic: 0">${lab}</span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${v}" data-zk="${k}"><input type="number" min="${mn}" max="${mx}" step="${st}" value="${Math.round(v * 100) / 100}" data-zkn="${k}"></div>`;
  const paintable = z.type === 'brush' || z.type === 'linear' || z.type === 'radial';
  E.innerHTML = `<div style="display:flex;gap:6px;align-items:center;margin-bottom:4px"><input id="devZName" value="${(z.name || '').replace(/"/g, '&quot;')}" style="flex:1;font-size:12px;padding:4px 6px"><label class="chk" style="margin:0;font-size:11px"><input type="checkbox" id="devZShow" ${zShow ? 'checked' : ''}> Ver zona</label></div>
    ${paintable ? `<div class="zhint">${z.type === 'brush' ? 'Pinta sobre la foto · [ ] cambia el tamaño' : z.type === 'linear' ? 'Arrastra sobre la foto para trazar el degradado' : 'Arrastra desde el centro para marcar el círculo (Shift = redondo)'}</div>
    <div class="btns"><button id="devZPaint" class="${zPaint ? 'pri' : ''}">${zPaint ? '✔ Listo' : (z.type === 'brush' ? '🖌 Pintar' : '✏️ Volver a trazar')}</button>${z.type === 'brush' ? `<button id="devZErase" class="${zErase ? 'pri' : ''}">${zErase ? '🧽 Borrando' : '🧽 Borrar zona'}</button><button id="devZAuto" title="Calcula sola los ajustes que necesita la parte marcada">🌟 Corregir sola</button><button id="devZFill">⬛ Toda la foto</button><button id="devZClear">⬜ Limpiar</button>` : ''}</div>` : `<div class="zhint">${z.type === 'skin' ? 'Esta zona encuentra sola los tonos de piel.' : ''}</div>`}
    ${z.type === 'brush' ? sl('_size', 'Tamaño pincel', 3, 200, 1, zSize) + sl('_hard', 'Dureza', 0, 100, 1, zHard) : ''}
    ${(z.type === 'radial' || z.type === 'linear') ? sl('_feather', 'Difuminado', 0, 100, 1, z.feather) : ''}
    ${sl('_amt', 'Cantidad', 0, 100, 1, z.amt)}
    <div class="grp">Ajustes de la zona</div>${Object.keys(ZLAB).map(k => sl(k, ZLAB[k][0], ZLAB[k][1], ZLAB[k][2], ZLAB[k][3], z.p[k] || 0)).join('')}`;
  const setV = (k, v) => { if (k === '_size') zSize = v; else if (k === '_hard') zHard = v; else if (k === '_feather') z.feather = v; else if (k === '_amt') z.amt = v; else { z.p[k] = v; z.auto = false; } };
  E.querySelectorAll('[data-zk]').forEach(r => { r.oninput = () => { setV(r.dataset.zk, +r.value); const n = E.querySelector(`[data-zkn="${r.dataset.zk}"]`); if (n) n.value = r.value; if (!/_size|_hard/.test(r.dataset.zk)) devCommitZ(true); }; r.onchange = () => { if (!/_size|_hard/.test(r.dataset.zk)) devCommitZ(false); }; r.ondblclick = () => { if (/^_/.test(r.dataset.zk)) return; setV(r.dataset.zk, 0); zRenderUI(); devCommitZ(false); }; });
  E.querySelectorAll('[data-zkn]').forEach(n => n.onchange = () => { setV(n.dataset.zkn, +n.value); zRenderUI(); devCommitZ(false); });
  E.querySelectorAll('.sl span').forEach(sp => sp.ondblclick = () => { const r = sp.parentElement.querySelector('[data-zk]'); if (r && !/^_/.test(r.dataset.zk)) { setV(r.dataset.zk, 0); zRenderUI(); devCommitZ(false); } });
  $d('#devZName').onchange = e => { z.name = e.target.value.slice(0, 30) || 'Zona'; zRenderUI(); devCommitZ(false); };
  $d('#devZShow').onchange = e => { zShow = e.target.checked; devCommitZ(true); };
  const bp = $d('#devZPaint'); if (bp) bp.onclick = () => { zPaint ? zPaintOff() : zPaintOn(); zRenderUI(); };
  const be = $d('#devZErase'); if (be) be.onclick = () => { zErase = !zErase; if (!zPaint) zPaintOn(); zRenderUI(); };
  const ba = $d('#devZAuto'); if (ba) ba.onclick = () => { if (zAutoFix(z)) toast('🌟 Zona corregida. Puedes afinarla con los deslizadores.', 4000); };
  const bf = $d('#devZFill'); if (bf) bf.onclick = () => { const mc = zMaskLive(z); const x = mc.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, mc.width, mc.height); zMaskSave(z); };
  const bc = $d('#devZClear'); if (bc) bc.onclick = () => { const mc = zMaskLive(z); const x = mc.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, mc.width, mc.height); zMaskSave(z); };
}
function zMaskLive(z) {
  let m = maskCache.get(z.id);
  if (!m || !m.c || !m.c.width) { const c = document.createElement('canvas'); const [iw, ih] = elSize(origOf(devCur)); const k = Math.min(1, 1024 / Math.max(iw, ih)); c.width = Math.max(1, Math.round(iw * k)); c.height = Math.max(1, Math.round(ih * k)); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); m = { c, url: null }; }
  m.live = true; maskCache.set(z.id, m); return m.c;
}
function zMaskSave(z) { const m = maskCache.get(z.id); if (!m) return; z.mask = m.c.toDataURL('image/png'); m.url = z.mask; m.live = false; devCommitZ(false); }
/* capa transparente sobre el lienzo para pintar / trazar */
const paint = document.createElement('div'); paint.id = 'devPaint'; document.body.appendChild(paint);
const ring = document.createElement('div'); ring.id = 'devRing'; document.body.appendChild(ring);
function zPaintOn() { const st = document.getElementById('stage'); if (!st) return; const r = st.getBoundingClientRect(); Object.assign(paint.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); paint.classList.add('show'); zPaint = true; try { canvas.calcOffset(); } catch (e) {} }
function zPaintOff() { paint.classList.remove('show'); ring.style.display = 'none'; zPaint = false; zErase = false; }
addEventListener('resize', () => { if (zPaint) zPaintOn(); });
function imgPt(e) { const o = devCur; const p = canvas.getPointer(e); const inv = fabric.util.invertTransform(o.calcTransformMatrix()); const lp = fabric.util.transformPoint(p, inv); const [iw, ih] = elSize(origOf(o)); return { x: (lp.x + o.width / 2 + (o.cropX || 0)) / iw, y: (lp.y + o.height / 2 + (o.cropY || 0)) / ih }; }
let zDown = null, zLast = null;
function brushPx(e, mc) { const a = imgPt(e), b = imgPt({ clientX: e.clientX + zSize, clientY: e.clientY }); return Math.max(1, Math.hypot((b.x - a.x) * mc.width, (b.y - a.y) * mc.height)); }
function dab(x, mc, px, py, r) { const g = x.createRadialGradient(px, py, 0, px, py, r); const col = zErase ? '0,0,0' : '255,255,255'; const hard = Math.min(0.98, zHard / 100); g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(hard, `rgba(${col},1)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
paint.addEventListener('pointerdown', e => { if (!e.isPrimary) return; const z = zFind(zSel); if (!z || !devCur) return; e.preventDefault(); paint.setPointerCapture(e.pointerId); try { canvas.calcOffset(); } catch (_) {} const p = imgPt(e); zDown = { p, z, shift: e.shiftKey }; zLast = p;
  if (z.type === 'brush') { const mc = zMaskLive(z); const x = mc.getContext('2d'); dab(x, mc, p.x * mc.width, p.y * mc.height, brushPx(e, mc)); devCommitZ(true); }
  else if (z.type === 'linear') { z.geo = [p.x, p.y, p.x, p.y + 0.001]; }
  else if (z.type === 'radial') { z.geo = [p.x, p.y, 0.001, 0.001]; } });
paint.addEventListener('pointermove', e => { if (!e.isPrimary) return; ring.style.display = 'block'; const z = zFind(zSel); const rr = z && z.type === 'brush' ? zSize : 6; Object.assign(ring.style, { left: (e.clientX - rr) + 'px', top: (e.clientY - rr) + 'px', width: rr * 2 + 'px', height: rr * 2 + 'px', borderColor: zErase ? '#ff6b6b' : '#fff' });
  if (!zDown) return; const p = imgPt(e); const z2 = zDown.z;
  if (z2.type === 'brush') { const mc = zMaskLive(z2); const x = mc.getContext('2d'); const r = brushPx(e, mc); const ax = zLast.x * mc.width, ay = zLast.y * mc.height, bx = p.x * mc.width, by = p.y * mc.height; const dist = Math.hypot(bx - ax, by - ay), step = Math.max(1, r * 0.25); for (let t = step; t <= dist; t += step) dab(x, mc, ax + (bx - ax) * t / dist, ay + (by - ay) * t / dist, r); zLast = p; devCommitZ(true); }
  else if (z2.type === 'linear') { z2.geo = [zDown.p.x, zDown.p.y, p.x, p.y]; devCommitZ(true); }
  else if (z2.type === 'radial') { const [iw, ih] = elSize(origOf(devCur)); let rx = Math.abs(p.x - zDown.p.x), ry = Math.abs(p.y - zDown.p.y); if (e.shiftKey || zDown.shift) { const rp = Math.max(rx * iw, ry * ih); rx = rp / iw; ry = rp / ih; } z2.geo = [zDown.p.x, zDown.p.y, Math.max(0.005, rx), Math.max(0.005, ry)]; devCommitZ(true); } });
paint.addEventListener('pointerup', e => { if (!zDown || !e.isPrimary) return; const z = zDown.z; zDown = null; if (z.type === 'brush') { zMaskSave(z); if (z.auto) zAutoFix(z); } else { devCommitZ(false); if (z.type !== 'brush') { zPaintOff(); zRenderUI(); } } });
paint.addEventListener('pointerleave', () => { ring.style.display = 'none'; });
paint.addEventListener('wheel', e => { e.preventDefault(); zSize = Math.max(3, Math.min(200, zSize * (e.deltaY < 0 ? 1.12 : 0.89))); const r = $d('[data-zk="_size"]'); if (r) { r.value = zSize; } }, { passive: false });
document.addEventListener('keydown', e => { if (!zPaint) return; if (e.key === 'Escape') { zPaintOff(); zRenderUI(); e.stopPropagation(); } else if (e.key === '[' || e.key === ']') { zSize = Math.max(3, Math.min(200, zSize * (e.key === ']' ? 1.15 : 0.87))); const r = $d('[data-zk="_size"]'); if (r) r.value = Math.round(zSize); e.preventDefault(); } }, true);
$d('#devZones').querySelectorAll('[data-zn]').forEach(b => b.onclick = () => b.dataset.zn === 'auto' ? zNew('brush', null, true) : zNew(b.dataset.zn));
$d('#devZones').querySelectorAll('[data-zb]').forEach(b => b.onclick = () => zNew(ZBEAUTY[b.dataset.zb][1] === 'skin' ? 'skinz' : 'brush', b.dataset.zb));

/* ---------------- abrir / cerrar ---------------- */
function devOpen(o) {
  o = o || canvas.getActiveObject(); if (!o || o.type !== 'image') return toast('Selecciona una foto');
  try { glInit(); } catch (e) { return alertErr(e); }
  devCur = o; devSplit = 0; $d('#devSplit').value = 0; devPreset = null;
  if (!dlg.open) { dlg.show(); bindOnce(); }
  devSync(); renderPresets(); queueHist();
}
let bound = false; function bindOnce() { if (bound) return; bound = true; bindSliders(); }
function devClose() { zPaintOff(); zSel = null; zShow = false; if (devCur && (devSplit || devClip)) { devSplit = 0; devClip = false; $d('#devClip').checked = false; try { devApply(devCur); } catch (e) {} } dlg.close(); devCur = null; }
['selection:created', 'selection:updated'].forEach(ev => canvas.on(ev, () => { const o = canvas.getActiveObject(); if (o && o.type === 'image' && !o.placeholder) { if (devPanelOpen() && o !== devCur) { if (devCur && (devSplit || devClip)) { try { devApply(devCur); } catch (e) {} } devOpen(o); } else if (!devPanelOpen() && store.get('devAutoOpen', false)) devOpen(o); } }));

/* API pública para el resto de la app */
window.devZone = function (preset, o) { devOpen(o); if (!devCur) return; const d = dlg.querySelector('#devZones'); if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); } if (preset === 'autozone') zNew('brush', null, true); else if (preset) zNew(ZBEAUTY[preset] ? (ZBEAUTY[preset][1] === 'skin' ? 'skinz' : 'brush') : preset, ZBEAUTY[preset] ? preset : null); };
window.devOpen = devOpen; window.devApply = devApply; window.devRender = devRender; window.devDefaults = devDefaults; window.DEV_PRESETS = BUILTIN_PRESETS; window.devScale = scaleDev;
})();
