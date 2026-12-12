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
    vig: 0, vigMid: 50, vigFeather: 50, grain: 0, grainSize: 25, grainRough: 50
  };
}
const NUM_KEYS = ['exp', 'con', 'hi', 'sh', 'wh', 'bl', 'temp', 'tint', 'tex', 'cla', 'dhz', 'vib', 'sat', 'shp', 'nrL', 'nrC', 'vig', 'grain'];
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function normDev(d) { const D = devDefaults(); if (!d) return D; const o = Object.assign(D, clone(d)); o.curve = Object.assign(devDefaults().curve, o.curve || {}); o.hsl = Object.assign(devDefaults().hsl, o.hsl || {}); o.cg = Object.assign(devDefaults().cg, o.cg || {}); return o; }
function isIdentity(d) {
  const D = devDefaults(); for (const k of NUM_KEYS) if ((+d[k] || 0) !== D[k]) return false;
  for (const c of ['m', 'r', 'g', 'b']) { const p = d.curve[c]; if (!(p.length === 2 && p[0][0] === 0 && p[0][1] === 0 && p[1][0] === 255 && p[1][1] === 255)) return false; }
  for (const t of ['h', 's', 'l']) if (d.hsl[t].some(v => v)) return false;
  const g = d.cg; if (g.shS || g.midS || g.hiS || g.shL || g.midL || g.hiL) return false;
  return true;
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

let GL = null;
function glInit() {
  if (GL && !GL.gl.isContextLost()) return GL;
  const cv = document.createElement('canvas'); const gl = cv.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error('Tu navegador no tiene WebGL2: el revelado necesita la tarjeta de video.');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(x)); return x; };
  const prog = fs => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Programa: ' + gl.getProgramInfoLog(p)); return p; };
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const blur = prog(BLUR_FS), main = prog(MAIN_FS);
  const U = (p, n) => gl.getUniformLocation(p, n);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); GL = null; }, false);
  GL = { cv, gl, blur, main, U, cache: new WeakMap(), maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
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
  G.cv.width = w; G.cv.height = h; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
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
  f('uSplit', opt.split || 0); f('uClip', opt.clip ? 1 : 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.deleteTexture(lutT);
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
  if (isIdentity(d) && !opt.split && !opt.clip) { if (o._devOut) { setEl(o, orig); o._devOut = null; } return; }
  let w = iw, h = ih; if (opt.preview) { const k = Math.min(1, 1400 / Math.max(iw, ih)); w = Math.max(1, Math.round(iw * k)); h = Math.max(1, Math.round(ih * k)); }
  const glc = devRender(orig, d, w, h, opt);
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
  renderHsl(); drawCurve(); drawWheels(); queueHist();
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
function applyPreset(id) { const p = allPresets().find(x => x.id === id); if (!p) return; devPreset = id; devState = scaleDev(normDev(p.d), devPresetAmt / 100); devCur.dev = clone(devState); devSync(); markPreset(); devCommit(false); }
const amt = $d('#devPAmt'), amtN = $d('#devPAmtN');
amt.oninput = () => { devPresetAmt = +amt.value; amtN.value = amt.value; if (devPreset) { const p = allPresets().find(x => x.id === devPreset); if (p) { devState = scaleDev(normDev(p.d), devPresetAmt / 100); devSync(); devCommit(true); } } };
amt.onchange = () => { if (devPreset) devCommit(false); };
amtN.onchange = () => { amt.value = amtN.value; amt.oninput(); amt.onchange(); };
amt.ondblclick = () => { amt.value = 100; amt.oninput(); amt.onchange(); };
$d('#devPSave').onclick = () => { if (!devCur) return; const n = prompt('Nombre de tu preset:', 'Mi estilo'); if (!n) return; const L = userPresets(); const id = 'u' + Date.now(); L.push({ id, name: n.slice(0, 40), d: clone(devState) }); saveUserPresets(L); devPreset = id; renderPresets(); toast('Preset guardado: ' + n); };
$d('#devPDup').onclick = () => { const p = allPresets().find(x => x.id === devPreset); if (!p) return toast('Elige primero un preset'); const L = userPresets(); const id = 'u' + Date.now(); L.push({ id, name: (p.name + ' copia').slice(0, 40), d: clone(p.d) }); saveUserPresets(L); devPreset = id; renderPresets(); };
$d('#devPRen').onclick = () => { const L = userPresets(); const p = L.find(x => x.id === devPreset); if (!p) return toast('Solo se pueden renombrar tus presets (★)'); const n = prompt('Nuevo nombre:', p.name); if (!n) return; p.name = n.slice(0, 40); saveUserPresets(L); renderPresets(); };
$d('#devPDel').onclick = () => { const L = userPresets(); const i = L.findIndex(x => x.id === devPreset); if (i < 0) return toast('Solo se pueden eliminar tus presets (★)'); if (!confirm('¿Eliminar el preset "' + L[i].name + '"?')) return; L.splice(i, 1); saveUserPresets(L); devPreset = null; renderPresets(); };
$d('#devPExp').onclick = () => { const L = userPresets(); const p = allPresets().find(x => x.id === devPreset); const data = { app: 'diseno-centro-revelado', v: 1, presets: p && !p.builtin ? [p] : (L.length ? L : [{ id: 'actual', name: 'Ajustes actuales', d: devState }]) }; download(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), `presets-revelado-${stamp()}.json`); };
$d('#devPImp').onclick = () => $d('#devPFile').click();
$d('#devPFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const j = JSON.parse(await f.text()); const list = Array.isArray(j) ? j : (j.presets || (j.d ? [j] : null)); if (!list || !list.length) throw new Error('El archivo no tiene presets de Diseño Centro.'); const L = userPresets(); let n = 0, warn = 0; for (const p of list) { if (!p || !p.d) { warn++; continue; } const known = Object.keys(devDefaults()); Object.keys(p.d).forEach(k => { if (!known.includes(k)) warn++; }); L.push({ id: 'u' + Date.now() + n, name: String(p.name || 'Importado').slice(0, 40), d: normDev(p.d) }); n++; } saveUserPresets(L); renderPresets(); toast(`Importados ${n} preset(s)` + (warn ? ` · ${warn} parámetro(s) no compatibles se ignoraron` : ''), 6000); } catch (err) { alertErr(err); } };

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

/* ---------------- abrir / cerrar ---------------- */
function devOpen(o) {
  o = o || canvas.getActiveObject(); if (!o || o.type !== 'image') return toast('Selecciona una foto');
  try { glInit(); } catch (e) { return alertErr(e); }
  devCur = o; devSplit = 0; $d('#devSplit').value = 0; devPreset = null;
  if (!dlg.open) { dlg.show(); bindOnce(); }
  devSync(); renderPresets(); queueHist();
}
let bound = false; function bindOnce() { if (bound) return; bound = true; bindSliders(); }
function devClose() { if (devCur && (devSplit || devClip)) { devSplit = 0; devClip = false; $d('#devClip').checked = false; try { devApply(devCur); } catch (e) {} } dlg.close(); devCur = null; }
['selection:created', 'selection:updated'].forEach(ev => canvas.on(ev, () => { const o = canvas.getActiveObject(); if (o && o.type === 'image' && !o.placeholder) { if (devPanelOpen() && o !== devCur) { if (devCur && (devSplit || devClip)) { try { devApply(devCur); } catch (e) {} } devOpen(o); } else if (!devPanelOpen() && store.get('devAutoOpen', false)) devOpen(o); } }));

/* API pública para el resto de la app */
window.devOpen = devOpen; window.devApply = devApply; window.devRender = devRender; window.devDefaults = devDefaults; window.DEV_PRESETS = BUILTIN_PRESETS; window.devScale = scaleDev;
})();
