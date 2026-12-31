// KİNO SƏHNƏLƏRİ — ayah-film.js üçün 3D mühərrik (render.mjs /cinema.js kimi verir). Mətn YOXDUR; yalnız mənzərə.
// Real görünüş üçün: eroziyalı relyef (damcı eroziyası), üfüq kölgəsi + AO (səhnə qurulanda hesablanır), hava perspektivi, vadi dumanı
// ("bulud dənizi"), öz-özünə kölgəli buludlar, dalğalı su + əks, Süd Yolu, külək altında ot, günəş şüaları (radial işıq), parıltı, ACES.
// CPU render (CI swiftshader) üçün: ağır hesab QURULANDA bir dəfə (JS), kadrda yalnız ucuz tekstura oxunuşları; səma yarım ölçüdə.
// Qaydalar: REAL XƏRİTƏ YOX, CANLI VARLIQ YOX (yalnız dağ / qum / su / bitki / səma), emblem / hilal YOX, MUSİQİ YOX.
// Hər kadr yalnız t-dən və toxumdan (seed) asılıdır — deterministik; paralel səhifələr eyni kadrı verir.
/* global OffscreenCanvas */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t
export const THEMES = ['dawn', 'mountains', 'desert', 'garden', 'sea', 'water', 'cosmos']

// ── Toxumlu təsadüf və dövri (periodik) qradiyent küyü ──
export const rng = (seed) => { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
function makeNoise(seed) {
  const r = rng(seed), P = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256), p = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]] }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255]
  for (let i = 0; i < 256; i++) { const a = r() * 6.28318; GX[i] = Math.cos(a); GY[i] = Math.sin(a) }
  /** ~[-1, 1]; per — dövr (xana sayı), 0 = dövrsüz (256) */
  return (x, y, per = 0) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, m = per || 256
    const i0 = ((i % m) + m) % m, j0 = ((j % m) + m) % m, i1 = (i0 + 1) % m, j1 = (j0 + 1) % m
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10)
    const a = P[P[i0 & 255] + (j0 & 255)], b = P[P[i1 & 255] + (j0 & 255)], c = P[P[i0 & 255] + (j1 & 255)], d = P[P[i1 & 255] + (j1 & 255)]
    const n0 = GX[a] * fx + GY[a] * fy, n1 = GX[b] * (fx - 1) + GY[b] * fy, n2 = GX[c] * fx + GY[c] * (fy - 1), n3 = GX[d] * (fx - 1) + GY[d] * (fy - 1)
    return (n0 + (n1 - n0) * u + (n2 - n0) * v + (n0 - n1 - n2 + n3) * u * v) * 1.45
  }
}

// ── Relyef xəritəsi: N×N dövri şəbəkə (L vahid) ──
const N = 512
function bilinear(A, x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = ((i % N) + N) % N, b = (a + 1) % N, c = (((j % N) + N) % N) * N, d = ((((j + 1) % N) + N) % N) * N; return (A[c + a] * (1 - u) + A[c + b] * u) * (1 - v) + (A[d + a] * (1 - u) + A[d + b] * u) * v }
// Damcı eroziyası (yağış dərələri, çöküntü) — dağ yamaclarına təbii qobular verir
function erode(H, r, drops) {
  for (let n = 0; n < drops; n++) {
    let x = r() * N, y = r() * N, dx = 0, dy = 0, sp = 1, wat = 1, sed = 0
    for (let k = 0; k < 42; k++) {
      const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = ((i % N) + N) % N, b = (a + 1) % N, c = (((j % N) + N) % N) * N, d = ((((j + 1) % N) + N) % N) * N
      const h00 = H[c + a], h10 = H[c + b], h01 = H[d + a], h11 = H[d + b]
      const gx = (h10 - h00) * (1 - v) + (h11 - h01) * v, gy = (h01 - h00) * (1 - u) + (h11 - h10) * u, h = h00 * (1 - u) * (1 - v) + h10 * u * (1 - v) + h01 * (1 - u) * v + h11 * u * v
      dx = dx * 0.08 - gx * 0.92; dy = dy * 0.08 - gy * 0.92; const l = Math.hypot(dx, dy); if (l < 1e-9) break
      dx /= l; dy /= l; const nx = x + dx, ny = y + dy, dh = bilinear(H, nx, ny) - h, cap = Math.max(-dh, 0.004) * sp * wat * 5
      if (sed > cap || dh > 0) { const q = dh > 0 ? Math.min(dh, sed) : (sed - cap) * 0.3; sed -= q; H[c + a] += q * (1 - u) * (1 - v); H[c + b] += q * u * (1 - v); H[d + a] += q * (1 - u) * v; H[d + b] += q * u * v }
      else { const q = Math.min((cap - sed) * 0.3, -dh); sed += q; H[c + a] -= q * (1 - u) * (1 - v); H[c + b] -= q * u * (1 - v); H[d + a] -= q * (1 - u) * v; H[d + b] -= q * u * v }
      sp = Math.sqrt(Math.max(0, sp * sp - dh * 4)) || 0; wat *= 0.975; x = nx; y = ny
    }
  }
}
function blur(H, n) { for (let q = 0; q < n; q++) for (const st of [1, N]) { const A = H.slice(); for (let i = 0; i < N * N; i++) { const p = st === 1 ? (i % N === N - 1 ? i - N + 1 : i + 1) : (i + N) % (N * N), m = st === 1 ? (i % N === 0 ? i + N - 1 : i - 1) : (i - N + N * N) % (N * N); H[i] = A[i] * 0.5 + (A[p] + A[m]) * 0.25 } } }
const FIELD = {
  // sıldırım silsilələr: əyilmiş ridged fbm (yüksəklik oktavaların gücünü artırır → zirvələr kobud, vadilər hamar) + eroziya
  alps(noise, r) {
    const H = new Float32Array(N * N)
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i / N, y = j / N, wx = noise(x * 4 + 7.1, y * 4 + 2.3, 4) * 0.055, wy = noise(x * 4 + 1.7, y * 4 + 9.2, 4) * 0.055
      let f = 4, a = 0.5, e = 0, w = 1
      for (let k = 0; k < 6; k++) { let n = 1 - Math.abs(noise((x + wx) * f, (y + wy) * f, f)); n *= n; e += n * a * w; w = clamp(n * 1.7); f *= 2; a *= 0.45 }
      const macro = 0.62 + 0.55 * noise(x * 3 + 5, y * 3 + 5, 3)
      H[j * N + i] = Math.pow(clamp(e * macro, 0, 2), 1.55) * 54
    }
    erode(H, r, 110000); blur(H, 2); return { H, L: 430 }
  },
  // qum təpələri: uzun küləktutan yamac, kəskin zirvə xətti, dik küləkarxası üz
  dunes(noise) {
    const H = new Float32Array(N * N), prof = (p) => { const f = p - Math.floor(p); return f < 0.72 ? Math.sin(f / 0.72 * Math.PI / 2) ** 1.5 : 1 - ss(0, 1, (f - 0.72) / 0.28) }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i / N, y = j / N
      const w1 = noise(x * 3, y * 3, 3) * 0.95 + noise(x * 7, y * 7, 7) * 0.26, w2 = noise(x * 6 + 3, y * 6, 6) * 0.7 + noise(x * 13, y * 13, 13) * 0.2
      const A = 0.55 + 0.6 * (0.5 + 0.7 * noise(x * 4 + 8, y * 4, 4)), B = clamp(0.35 + 0.8 * noise(x * 5, y * 5 + 4, 5))
      H[j * N + i] = prof(x * 5 + w1) * A * 16 + prof(x * 13 + w2 + 0.3) * B * 2.6 + noise(x * 2, y * 2, 2) * 5
    }
    return { H, L: 330 }
  },
  // yumşaq yaşıl təpələr
  hills(noise, r) {
    const H = new Float32Array(N * N)
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i / N, y = j / N; let f = 3, a = 1, e = 0; for (let k = 0; k < 5; k++) { e += noise(x * f + 3.3, y * f + 1.1, f) * a; f *= 2; a *= 0.4 }
      H[j * N + i] = (e + 1) * 9
    }
    erode(H, r, 30000); return { H, L: 420 }
  },
}
const fields = new Map()
function field(kind, seed) {
  const key = kind + seed; if (fields.has(key)) return fields.get(key)
  const noise = makeNoise(seed), F = FIELD[kind](noise, rng(seed + 11)), sc = N / F.L
  const map = (x, z) => bilinear(F.H, x * sc, z * sc)
  // Kub B-splayn (C2 hamar) + incə küy: yaxın planda şəbəkə naxışı / pilləvari üzlər görünmür
  const bs = (t) => { const a = 1 - t, w0 = a * a * a / 6, w1 = (3 * t * t * t - 6 * t * t + 4) / 6, w3 = t * t * t / 6, g0 = w0 + w1; return [g0, -1 + w1 / g0, 1 + w3 / (1 - g0)] }
  const smooth = (x, z) => { const X = x * sc, Z = z * sc, i = Math.floor(X), j = Math.floor(Z), [gx, a0, a1] = bs(X - i), [gz, b0, b1] = bs(Z - j); return (bilinear(F.H, i + a0, j + b0) * gx + bilinear(F.H, i + a1, j + b0) * (1 - gx)) * gz + (bilinear(F.H, i + a0, j + b1) * gx + bilinear(F.H, i + a1, j + b1) * (1 - gx)) * (1 - gz) }
  const rough = { alps: 0.15, dunes: 0.012, hills: 0.1 }[kind]
  const o = { ...F, map, noise, at: (x, z) => { let h = smooth(x, z), f = 1.35, a = rough; for (let k = 0; k < 4; k++) { h += noise(x * f + 11, z * f + 5) * a; f *= 2.1; a *= 0.46 } return h } }
  fields.set(key, o); return o
}

// ── GLSL ortaq hissə: səma qradiyenti, hava perspektivi, vadi dumanı ──
const COMMON = `
precision highp float;
uniform sampler2D uN; uniform vec3 uSun,uZen,uHor,uGlow,uSunC,uAmb,uCam,uCL,uCD; uniform float uT,uFogD,uFogTop,uFogLow,uHalo,uCover,uCloudS,uStars,uWind;
vec3 skyBase(vec3 d,float halo){ float h=max(d.y,0.),m=max(dot(d,uSun),0.); float mh=dot(normalize(d.xz+1e-5),normalize(uSun.xz+1e-5))*.5+.5;
  vec3 c=mix(uHor,uZen,1.-exp(-h*3.6)); c=mix(c,uGlow,exp(-h*6.5)*pow(mh,7.)*.95);
  c+=uSunC*(pow(m,7.)*.05+pow(m,36.)*.12+pow(m,260.)*.3)*uHalo*halo; return c; }
float f2(vec2 p){ return texture2D(uN,p).g*.68+texture2D(uN,p*2.6+.37).g*.32; }
float fb(vec2 p){ return texture2D(uN,p).g*.62+texture2D(uN,p*2.17+.37).g*.27+texture2D(uN,p*4.9+.71).g*.11; }
vec3 haze(vec3 c,vec3 p){ vec3 v=p-uCam; float d=length(v); vec3 rd=v/d;
  vec3 fc=skyBase(vec3(rd.x,max(rd.y,.02),rd.z),.55);
  float a=1.-exp(-pow(d*uFogD,1.25)*mix(1.,.55,clamp((p.y-6.)/40.,0.,1.)));
  c=mix(c,fc,a);
  if(uFogLow>0.){ // vadi dumanı: dumanın üst səthinə giriş nöqtəsi küylə dalğalanır, günəş tərəfi işıqlı
    float te=uCam.y>uFogTop?(uCam.y-uFogTop)/max(-rd.y,1e-4):0.; vec3 e=uCam+rd*min(te,d);
    vec2 q=e.xz*.0052+vec2(uT*.0011*uWind,uT*.0005); float n=f2(q); float n2=f2(q+normalize(uSun.xz)*.012);
    float top=uFogTop+(n-.5)*13.; te=uCam.y>top?(uCam.y-top)/max(-rd.y,1e-4):0.;
    float len=max(d-te,0.)*step(p.y,top+.01)+max(0.,0.); len*=smoothstep(0.,3.5,top-p.y);
    float k=(1.-exp(-len*uFogLow)); float lit=clamp(.55+(n-n2)*5.,0.,1.);
    vec3 fcl=mix(uCD,uCL,lit)*.85+fc*.18; fcl=mix(fcl,fc,1.-exp(-pow(d*uFogD*1.15,1.3)));
    c=mix(c,fcl,k); }
  return c; }
`
const FSQ = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
const SKY = `${COMMON}
varying vec2 vUv; uniform mat4 uInv; uniform mat4 uRotI;
void main(){ vec4 a=uInv*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w-uCam);
  vec3 c=skyBase(d,1.); float m=max(dot(d,uSun),0.); float cl=0.;
  if(uStars>0.){ // Süd Yolu: parlaq zolaq, toz yolları, nüvə istiliyi
    vec3 e=mat3(uRotI)*d, B=vec3(.75,.59,.30); B=normalize(B); float b=dot(e,B); vec3 ax=vec3(0.,.2,-1.); ax=normalize(ax-B*dot(ax,B)); vec2 q=vec2(atan(dot(e,cross(B,ax)),dot(e,ax))*.55,b*.9);
    float n=fb(q*.9+.2),n2=fb(q*2.3+.55),n3=fb(q*5.1+.17); float bb=b+(n-.5)*.10; float wid=exp(-bb*bb*26.); float core=exp(-bb*bb*120.);
    float dust=smoothstep(.45,.62,fb(q*vec2(1.1,2.4)+.13+n2*.06)+.10*(n3-.5))*exp(-(bb-.03)*(bb-.03)*110.);
    vec3 mw=mix(vec3(.075,.11,.25),vec3(.50,.36,.29),core*.8)*(wid*(.12+1.3*n2*n2)+core*(.12+1.1*n3*n3)); mw*=1.-dust*.9;
    mw+=vec3(.42,.09,.20)*pow(max(n3-.6,0.)*3.6,2.)*wid*.3;
    c+=mw*uStars*uStars*.52*smoothstep(-.02,.2,d.y); }
  if(uCover>0.&&d.y>.004){ // bulud qatı: sıxlıq + günəşə doğru ikinci nümunə (öz kölgəsi) + işıqlı kənar
    vec2 p=d.xz/(d.y+.11)*uCloudS; vec2 w=vec2(uT*.0021,uT*.0008)*uWind; vec2 warp=(texture2D(uN,p*.23+w*.5).ba)*.05;
    float n=fb(p*.33+w+warp)+(texture2D(uN,p*1.9+w*2.).g-.5)*.09; float th=1.-uCover; float dn=smoothstep(th,th+.24,n);
    vec2 s2=normalize(uSun.xz/(uSun.y+.25)-d.xz/(d.y+.11)+1e-4)*.03; float n2=fb((p*.33)+w+warp+s2);
    float sh=smoothstep(th-.05,th+.34,n2); float lit=exp(-sh*1.9)*(.45+.55*smoothstep(th,th+.1,n)); float edge=dn*(1.-dn)*4.;
    vec3 cc=mix(uCD,uCL,clamp(lit*1.25,0.,1.)); cc+=uSunC*edge*(pow(m,10.)*.55+pow(m,60.)*1.2)*uHalo*.5;
    float far=smoothstep(.0,.17,d.y); cc=mix(skyBase(d,1.),cc,mix(.35,1.,far)); cl=dn*smoothstep(.004,.07,d.y)*.96;
    float ci=smoothstep(.46,.8,fb(p*vec2(.10,.34)+w*.4+.3))*.34*far; c=mix(c,mix(c,uCL,.75),ci*(1.-cl)*min(1.,uCover*2.)); // lələk buludlar
    c=mix(c,cc,cl); }
  float disc=smoothstep(.99962,.99982,dot(d,uSun)); c+=uSunC*disc*14.*(1.-cl*.93)*step(.001,uHalo);
  gl_FragColor=vec4(c,cl); }`
const TERR_V = `attribute vec4 aS; varying vec3 vP,vN; varying vec4 vS; void main(){ vP=position; vN=normal; vS=aS; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`
const TERR_F = `${COMMON}
varying vec3 vP,vN; varying vec4 vS; uniform vec3 uRock,uRock2,uSoil,uSnowC; uniform float uSnow,uSand,uGreen,uWet,uWaterY,uNight;
void main(){ vec3 n=normalize(vN); float d=length(vP-uCam); float st=1.-n.y;
  vec2 u1=vP.xz*.11, u2=vec2(vP.x+vP.z*.7,vP.y*1.6)*.075; float k=smoothstep(.25,.6,st);
  vec4 a=vec4(0.),b=vec4(0.); if(k<.99){a=texture2D(uN,u1)*(1.-k);b=texture2D(uN,u1*5.3+.4)*(1.-k);} if(k>.01){a+=texture2D(uN,u2)*k;b+=texture2D(uN,u2*4.7+.2)*k;} vec4 far=texture2D(uN,vP.xz*.017);
  float near=exp(-d*.018), det=a.g*.6+b.g*.4;
  float bump=mix(.62,.32,uGreen)*(1.-uSand*.92);
  vec3 g=vec3(a.b,0.,a.a)*.55+vec3(b.b,0.,b.a)*.75*near; if(k>.01)g=mix(g,vec3(a.b*.6+b.b*near,a.a+b.a*near,-a.b*.6),k);
  n=normalize(n-g*bump); vec3 alb;
  if(uSand>.5){ float rw=(vP.x+vP.z*.35)*9.5+texture2D(uN,vP.xz*.03).g*26.+texture2D(uN,vP.xz*.16).g*9.; float rf=exp(-d*.085)*smoothstep(.36,.1,st)*smoothstep(.3,.6,texture2D(uN,vP.xz*.045+.3).g+.12); float rip=sin(rw)*rf;
    n=normalize(n+vec3(cos(rw),0.,.35*cos(rw))*.13*rf); alb=mix(uRock,uRock2,clamp(far.g*1.1-.1+rip*.1,0.,1.)); alb*=.86+.26*b.g+.06*rip; }
  else { float strata=texture2D(uN,vec2(vP.x*.004,vP.y*.055+far.g*.16)).g; alb=mix(uRock,uRock2,clamp(strata*1.5-.35+(det-.5)*.7,0.,1.)); alb*=.62+.72*det;
    float so=smoothstep(.42,.16,st+(det-.5)*.32); vec3 soil=mix(uSoil,uSoil*vec3(1.35,1.15,.7),far.g)*(.65+.7*b.g); alb=mix(alb,soil,so);
    float sn=smoothstep(uSnow-4.,uSnow+6.,vP.y+(det-.5)*9.+(far.g-.5)*14.)*smoothstep(.60,.40,st+(det-.5)*.18); alb=mix(alb,uSnowC*(.86+.2*b.g),sn);
    float wt=uWet*smoothstep(uWaterY+1.3,uWaterY+.1,vP.y); alb*=1.-.6*wt; }
  float cs=1.; if(uCover>0.)cs=1.-.62*smoothstep(1.-uCover,1.-uCover+.22,f2((vP.xz+uSun.xz/max(uSun.y,.12)*60.)*.0024+vec2(uT*.0021,uT*.0008)*uWind))*step(.12,uSun.y); // bulud kölgəsi
  float nl=max(dot(n,uSun),0.); float wrap=mix(nl,max(dot(n,uSun)*.72+.28,0.)*.72,uGreen*.7);
  float sk=.55+.45*n.y; vec3 bounce=uGlow*.10*max(dot(n,normalize(vec3(-uSun.x,.15,-uSun.z))),0.);
  vec3 c=alb*(uSunC*wrap*vS.x*cs*1.05+uAmb*sk*vS.y+bounce*vS.y);
  vec3 rd=normalize(vP-uCam); c+=alb*uSunC*pow(max(dot(rd,uSun),0.),5.)*.08*uGreen*vS.x; // arxadan işıqlanan yarpaq / ot
  c+=uSunC*pow(max(dot(reflect(rd,n),uSun),0.),18.)*(.05*uSand+.02)*vS.x*cs;
  gl_FragColor=vec4(haze(c,vP),0.); }`
const WAT_V = `${COMMON.replace('precision highp float;', '')}
varying vec3 vP,vN; varying float vH; uniform float uSwell; void main(){ vec3 p=position; vec3 n=vec3(0.,1.,0.); float f=exp(-length(p.xz-uCam.xz)*.012)*uSwell; vH=0.;
  for(int i=0;i<6;i++){ float fi=float(i); float an=.5+fi*1.35+sin(fi*7.3)*.6; vec2 D=vec2(sin(an)*.8,cos(an*.7)); float k=.14*pow(1.55,fi),A=.42*pow(.60,fi); float ph=dot(D,position.xz)*k+uT*sqrt(9.8*k)*.62+fi*2.1; float c=cos(ph),s=sin(ph);
    p.y+=A*s*f; p.xz-=D*A*.75*c*f; n.xz-=D*k*A*c*f; vH+=A*s*f; } vP=p; vN=normalize(n); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`
const WAT_F = `${COMMON}
varying vec3 vP,vN; varying float vH; uniform sampler2D uRef; uniform mat4 uVP; uniform vec3 uBody; uniform float uRough,uRain,uFoam;
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec2 drops(vec2 p,float sp){ vec2 r=vec2(0.); vec2 i=floor(p); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y); vec2 h=h2(c); float T=uT*sp+h.x*9.; float cy=floor(T),ph=T-cy; vec2 o=h2(c+cy*7.3); vec2 v=p-c-o; float l=length(v); float w=(l-ph*1.05)*16.; r+=v/max(l,.01)*cos(w)*exp(-w*w*.10)*(1.-ph)*(1.-ph); } return r; }
void main(){ vec3 v=vP-uCam; float d=length(v); vec3 rd=v/d; vec2 p=vP.xz; float t=uT*uWind;
  float f=1./(1.+d*.022); vec2 g=(texture2D(uN,p*.021+vec2(t*.010,t*.006)).ba+texture2D(uN,p.yx*.055+vec2(-t*.016,t*.011)).ba*.8)*.6*uRough;
  g+=(texture2D(uN,p*.17+vec2(t*.03,-t*.02)).ba+texture2D(uN,p.yx*.41+vec2(-t*.05,-t*.035)).ba*.8)*uRough*f; if(uRain>0.)g+=(drops(p*2.1,.9)+drops(p*4.3+3.,1.2)*.6)*uRain*exp(-d*.05);
  vec3 n=normalize(vec3(vN.x-g.x,vN.y,vN.z-g.y)); vec3 R=reflect(rd,n); R.y=abs(R.y)+.004; R=normalize(R);
  vec4 q=uVP*vec4(uCam+R*900.,1.); vec2 uv=q.xy/q.w*.5+.5; float ins=smoothstep(1.,.93,uv.y)*step(0.,q.w);
  float r=.006+.05*exp(-d*.09); vec3 refl=mix(skyBase(R,.8),(texture2D(uRef,clamp(uv,.002,.998)).rgb*.3+texture2D(uRef,clamp(uv+vec2(r,r*1.5),.002,.998)).rgb*.25+texture2D(uRef,clamp(uv+vec2(-r,r*2.6),.002,.998)).rgb*.25+texture2D(uRef,clamp(uv+vec2(r*.3,r*4.),.002,.998)).rgb*.2),ins); refl*=min(1.,1.7/max(max(refl.r,refl.g),1e-3));
  float F=.025+.975*pow(1.-max(dot(n,-rd),0.),5.); F=mix(F,.9,smoothstep(40.,400.,d)*.4);
  vec3 body=uBody*(uAmb*1.1+uSunC*.22)*(1.+.9*clamp(vH*1.4,-.6,1.4)); body+=uBody*uSunC*pow(max(dot(rd,uSun),0.),4.)*max(vH+.25,0.)*1.1;
  vec3 c=mix(body,refl,F);
  float s=max(dot(R,uSun),0.); float tw=texture2D(uN,p*.33+vec2(t*.021,-t*.027)).g*texture2D(uN,p*.71-vec2(t*.04,t*.02)).g; // günəş yolu: qığılcımlar
  c+=uSunC*(pow(s,160.)*1.4+pow(s,26.)*.04+pow(s,60.)*smoothstep(.27,.42,tw)*2.6*f)*uHalo;
  if(uFoam>0.){ float fo=smoothstep(.42,.75,vH+texture2D(uN,p*.12+t*.01).g*.55); float la=1.-abs(texture2D(uN,p*.55+vec2(t*.02,0.)).g-.5)*2.,lb=1.-abs(texture2D(uN,p*1.7-vec2(0.,t*.03)).g-.5)*2.; fo*=smoothstep(.80,.97,la)*(.35+.65*smoothstep(.72,.95,lb))*smoothstep(90.,12.,length(p-uCam.xz)); c=mix(c,(uAmb+uSunC*.45)*.8,fo*uFoam*f); }
  gl_FragColor=vec4(haze(c,vP),0.); }`
const GRASS_V = `${COMMON.replace('precision highp float;', '')}
attribute vec4 aO,aA; varying vec3 vP; varying float vK,vT,vC; void main(){ float k=position.y; float w=texture2D(uN,aO.xz*.02+vec2(uT*.035,uT*.012)).g-.5; float w2=sin(uT*2.1+aA.w*6.28+aO.x*.7)*.06;
  float b=(aA.z+w*1.5+w2)*k*k*aO.w; float ca=cos(aA.x),sa=sin(aA.x); vec3 p=vec3(position.x*aA.y*(1.-k*.93),k*aO.w,0.); vec3 q=vec3(p.x*ca+b*.55,p.y-abs(b)*.28,p.x*sa+b*.42); vP=aO.xyz+q; vK=k; vT=aA.w; vC=step(1.5,position.z); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`
const GRASS_F = `${COMMON}
varying vec3 vP; varying float vK,vT,vC; uniform vec3 uG1,uG2; void main(){ vec3 rd=normalize(vP-uCam); vec3 a=mix(uG1*.32,mix(uG1,uG2,vT),vK); float back=pow(max(dot(rd,uSun),0.),4.);
  float cs=.6+.4*texture2D(uN,vP.xz*.013+uT*.002).g*1.6; vec3 c=a*(uAmb*(.35+.75*vK)+uSunC*(.24+.5*vK)*cs)+uG2*1.7*uSunC*back*vK*vK*.42; gl_FragColor=vec4(haze(c,vP),0.); }`
const FLOW_V = `${COMMON.replace('precision highp float;', '')}
attribute vec4 aO,aA; varying vec2 vQ; varying vec3 vP; varying float vT; void main(){ float w=texture2D(uN,aO.xz*.02+vec2(uT*.035,uT*.012)).g-.5; vec3 o=aO.xyz+vec3(w*.55,0.,w*.42)*aO.w+vec3(0.,aO.w,0.); vec4 v=viewMatrix*vec4(o,1.); float r=aA.x; v.xy+=position.xy*vec2(r,r*.72); vQ=position.xy; vP=o; vT=aA.y; gl_Position=projectionMatrix*v; }`
const FLOW_F = `${COMMON}
varying vec2 vQ; varying vec3 vP; varying float vT; void main(){ float r=length(vQ),an=atan(vQ.y,vQ.x); float pet=.68+.3*abs(cos(an*2.5+vT*9.)); if(r>pet)discard; vec3 a=vT<.42?vec3(.95,.93,.86):vT<.7?vec3(.98,.72,.16):vT<.88?vec3(.62,.36,.80):vec3(.86,.20,.18);
  a*=.72+.4*r; if(r<.24)a=vec3(.85,.55,.08); vec3 rd=normalize(vP-uCam); vec3 c=a*(uAmb*.9+uSunC*(.42+.5*pow(max(dot(rd,uSun),0.),3.))); gl_FragColor=vec4(haze(c,vP),0.); }`
const TREE_V = `${COMMON.replace('precision highp float;', '')}
attribute vec4 aO; attribute vec2 aA; varying vec2 vUv2; varying vec3 vP; varying float vT; void main(){ vec3 f=normalize(vec3(uCam.x-aO.x,0.,uCam.z-aO.z)); vec3 r=vec3(f.z,0.,-f.x); float sw=sin(uT*.9+aA.y*20.)*.012*position.y*position.y; vP=aO.xyz+r*(position.x+sw)*aO.w*aA.x+vec3(0.,position.y*aO.w,0.); vUv2=vec2((uv.x+floor(aA.y*4.))/4.,uv.y); vT=aA.y; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`
const TREE_F = `${COMMON}
varying vec2 vUv2; varying vec3 vP; varying float vT; uniform sampler2D uTree; void main(){ vec4 x=texture2D(uTree,vUv2); if(x.a<.42)discard; vec3 rd=normalize(vP-uCam); float back=pow(max(dot(rd,uSun),0.),6.);
  vec3 c=x.rgb*x.rgb*(uAmb*.9+uSunC*(.55+back*.9)); gl_FragColor=vec4(haze(c,vP),0.); }`
const STAR_V = `attribute vec2 aM; uniform mat4 uRot; uniform float uPx,uT; varying float vA; varying vec4 vC2; void main(){ vec4 p=uRot*vec4(position,1.); p.xyz+=cameraPosition; gl_Position=projectionMatrix*viewMatrix*p; vC2=gl_Position; float tw=.78+.22*sin(uT*(2.+aM.y*5.)+aM.y*80.); vA=aM.x*tw; gl_PointSize=(1.5+3.2*pow(aM.x,1.6))*uPx; }`
const STAR_F = `precision highp float; uniform sampler2D uSky; uniform float uStars; varying float vA; varying vec4 vC2; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.)discard; vec2 uv=vC2.xy/vC2.w*.5+.5; float cl=texture2D(uSky,uv).a; vec3 c=mix(vec3(1.,.82,.66),vec3(.72,.84,1.),fract(vA*37.)); gl_FragColor=vec4(c*vA*exp(-r*2.6)*2.6*uStars*(1.-cl),0.); }`
// yağış / qum / toz: kameraya bağlı qutuda dövr edən hissəciklər
const PART_V = `uniform mat4 uInvV; uniform float uT,uPx,uLen; uniform vec3 uBox,uVel; uniform float uSize; attribute vec4 aR; varying float vA; varying vec2 vQ; void main(){ vec3 b=uBox; vec3 q=mod(aR.xyz*b+uVel*uT*(.75+.5*aR.w)-cameraPosition,b)-b*.5; vec3 c=cameraPosition+q; vec4 v=viewMatrix*vec4(c,1.); vec4 e=viewMatrix*vec4(normalize(uVel),0.); vec2 dir=normalize(e.xy+1e-5); float s=uSize*(.5+aR.w); vec2 o=dir*position.y*uLen*s+vec2(-dir.y,dir.x)*position.x*s; v.xy+=o; vQ=position.xy; float dz=-v.z; vA=smoothstep(.4,2.2,dz)*smoothstep(b.z*.5,b.z*.3,dz); gl_Position=projectionMatrix*v; }`
const PART_F = `precision highp float; uniform vec3 uCol; uniform float uA; varying float vA; varying vec2 vQ; void main(){ float r=dot(vQ,vQ); gl_FragColor=vec4(uCol*exp(-r*3.2)*uA*vA*(1.-smoothstep(.7,1.,r)),0.); }`

// Ağac rəsmi (4 növ): budaqlanma + minlərlə yarpaq ləkəsi, işıqlı tərəf; yalnız bitki
function treeAtlas(seed) {
  const S = 512, c = new OffscreenCanvas(S * 4, S), x = c.getContext('2d'), r = rng(seed)
  for (let k = 0; k < 4; k++) {
    x.save(); x.beginPath(); x.rect(k * S, 0, S, S); x.clip(); x.translate(k * S + S / 2, S - 4); const con = k === 3
    const branch = (px, py, a, l, w, d) => { const qx = px + Math.sin(a) * l, qy = py - Math.cos(a) * l; x.strokeStyle = '#3e3a34'; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.sin(a) * l * 0.5 + (r() - 0.5) * l * 0.2, py - Math.cos(a) * l * 0.5, qx, qy); x.stroke(); if (d <= 0) return; const n = d > 3 ? 3 : 2 + (r() > 0.5 ? 1 : 0); for (let i = 0; i < n; i++) branch(qx, qy, a + (i - (n - 1) / 2) * (0.46 + r() * 0.16) + (r() - 0.5) * 0.24, l * (0.6 + r() * 0.12), w * 0.62, d - 1) }
    if (con) { // sərv: ensiz, sıx tac
      x.fillStyle = '#3e3a34'; x.fillRect(-7, -60, 14, 60)
      for (let i = 0; i < 11000; i++) { const h = Math.pow(r(), 0.8), y = -34 - h * 455, wd = 60 * Math.pow(1 - h, 0.62) * Math.min(1, 0.55 + h * 5) * (0.9 + 0.1 * Math.sin(h * 34) + 0.06 * Math.sin(h * 81)), q = (r() * 2 - 1), px = q * wd, li = 0.55 + 0.45 * q + (r() - 0.5) * 0.5; x.fillStyle = `rgb(${26 + li * 48 | 0},${46 + li * 56 | 0},${24 + li * 26 | 0})`; x.beginPath(); x.ellipse(px, y, 1.8, 5, q * 0.4, 0, 7); x.fill() }
    } else {
      // tac: ellipsoid içində yığılmış yarpaq topaları; hər topa öz normalı ilə işıqlanır (yuxarı-sol işıq, altı kölgə)
      branch(0, 0, (r() - 0.5) * 0.12, 96 + r() * 16, 19, 4)
      const rx = [150, 128, 172][k] ?? 150, ry = [128, 150, 104][k] ?? 128, cy = -[272, 292, 250][k], cl = []
      for (let i = 0; i < 26; i++) { const an = r() * 6.283, q = Math.pow(r(), 0.55); cl.push([Math.cos(an) * rx * q * 0.82, cy + Math.sin(an) * ry * q * 0.8, 38 + r() * 34]) }
      cl.sort((p, q) => q[1] - p[1])
      for (const [a, b, R] of cl) { const dep = 0.5 - (b - cy) / ry * 0.34 - (a / rx) * 0.12; for (let i = 0; i < 620; i++) {
        const an = r() * 6.283, q = Math.pow(r(), 0.62), nx = Math.cos(an) * q, ny = Math.sin(an) * q, px = a + nx * R * 1.12, py = b + ny * R * 0.86, li = clamp(0.30 * dep + 0.30 - ny * 0.34 - nx * 0.16 + (r() - 0.5) * 0.34)
        if (Math.abs(px) > S / 2 - 6 || py < 10 - S) continue
        x.fillStyle = `rgb(${24 + li * 66 | 0},${44 + li * 84 | 0},${22 + li * 34 | 0})`; x.beginPath(); x.ellipse(px, py, 1.6 + r() * 2.2, 1.1 + r() * 1.3, r() * 3, 0, 7); x.fill()
      } }
    }
    x.restore()
  }
  return c
}

export function createCinema(THREE, renderer, { W, H, seed = 1, scale = 0.65 }) {
  const w = Math.round(W * scale), h = Math.round(H * scale), HF = THREE.HalfFloatType
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; renderer.shadowMap.enabled = false
  const rt = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(a)), Math.max(2, Math.round(b)), { type: HF, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o })
  // ── Küy teksturası: g — fbm [0,1], ba — onun qradiyenti (normal xırdalığı) ──
  const noiseTex = (() => {
    const S = 512, nz = makeNoise(4242), f = new Float32Array(S * S); let lo = 9, hi = -9
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let q = 6, a = 0.5, e = 0; for (let k = 0; k < 6; k++) { e += nz(i / S * q, j / S * q, q) * a; q *= 2; a *= 0.52 } f[j * S + i] = e; lo = Math.min(lo, e); hi = Math.max(hi, e) }
    const d = new Uint16Array(S * S * 4), hf = THREE.DataUtils.toHalfFloat
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = j * S + i, gx = f[j * S + (i + 1) % S] - f[j * S + (i + S - 1) % S], gy = f[((j + 1) % S) * S + i] - f[((j + S - 1) % S) * S + i]; d.set([0, hf(clamp(0.5 + f[o] * 0.86)), hf(gx * 5), hf(gy * 5)], o * 4) }
    const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat, HF); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapNearestFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t
  })()
  const U = { uN: { value: noiseTex }, uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(0, 1, 0) } }
  for (const k of ['uZen', 'uHor', 'uGlow', 'uSunC', 'uAmb', 'uCL', 'uCD']) U[k] = { value: new THREE.Vector3() }
  for (const k of ['uFogD', 'uFogTop', 'uFogLow', 'uHalo', 'uCover', 'uCloudS', 'uStars', 'uWind']) U[k] = { value: 0 }
  const mat = (vs, fs, un = {}, o = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...U, ...un }, ...o })
  // toplama qarışığı: rəng + rəng, alfa toxunulmur (alfa kanalı "səma maskası"dır — günəş şüaları üçün)
  const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }
  const quadS = new THREE.Scene(), quadC = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); quad.frustumCulled = false; quadS.add(quad)
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(quadS, quadC) }
  const skyRT = rt(w / 2, h / 2), refRT = rt(w / 2, h / 2, { depthBuffer: true }), sceneRT = [0, 1].map(() => rt(w, h, { depthBuffer: true }))
  const loA = rt(w / 4, h / 4), loB = rt(w / 4, h / 4), loC = rt(w / 4, h / 4), b1 = rt(w / 8, h / 8), b2 = rt(w / 8, h / 8), mixRT = rt(w, h)
  const skyM = mat(FSQ, SKY, { uInv: { value: new THREE.Matrix4() }, uRotI: { value: new THREE.Matrix4() } }, { depthTest: false, depthWrite: false })
  const blitM = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'varying vec2 vUv;uniform sampler2D a;void main(){gl_FragColor=vec4(texture2D(a,vUv).rgb,1.);}', uniforms: { a: { value: skyRT.texture } }, depthWrite: false, depthTest: false })
  const tint = TINTS[seed % TINTS.length] // eyni mövzunun filmləri eyni rəngdə görünməsin
  const cam = new THREE.PerspectiveCamera(50, w / h, 0.12, 5000)

  // ── Kamera sektoru üçün qütb şəbəkəsi: yaxında sıx, uzaqda eksponensial seyrək (ekranda bərabər sıxlıq) ──
  function polar(d, nA, nR, r1) {
    // sektor kameranın yolunu və baxış bucağını tam örtür (uc nöqtəsi kameranın arxasında) — artıq təpə nöqtəsi yoxdur
    const back = d.back ?? 15, hf = Math.atan(Math.tan(Math.max(...(d.fov || [50, 46])) * Math.PI / 360) * W / H) * 1.08; let half = 0.1, r0 = 99
    for (const [k, p] of d.path.entries()) for (const q of [-1, 1]) for (const R of [Math.max(1, p[1] * 0.9), 12, 400]) { const a = (d.yaw?.[k] ?? 0) + q * hf, X = p[0] + Math.sin(a) * R, Z = back - p[2] + Math.cos(a) * R; half = Math.max(half, Math.abs(Math.atan2(X, Z))); r0 = Math.min(r0, Math.hypot(X, Z)) }
    half += 0.02; r0 = Math.max(1, r0 - 2); const cx = 0, cz = 0, dir = 0
    const pos = new Float32Array((nA + 1) * (nR + 1) * 3), idx = new Uint32Array(nA * nR * 6); let o = 0, q = 0; const ln = Math.log(r1 / r0)
    for (let j = 0; j <= nR; j++) { const R = r0 * Math.exp(ln * j / nR); for (let i = 0; i <= nA; i++) { const a = dir + (i / nA * 2 - 1) * half; pos[o++] = cx + Math.sin(a) * R - Math.sin(dir) * back; pos[o++] = 0; pos[o++] = cz - Math.cos(a) * R + Math.cos(dir) * back } }
    for (let j = 0; j < nR; j++) for (let i = 0; i < nA; i++) { const a = j * (nA + 1) + i, b = a + nA + 1; idx[q++] = a; idx[q++] = a + 1; idx[q++] = b; idx[q++] = b; idx[q++] = a + 1; idx[q++] = b + 1 }
    return { pos, idx, nA, nR }
  }
  const treeTex = () => { const t = new THREE.CanvasTexture(treeAtlas(seed + 5)); t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t }
  let TREES = null

  /**
   * Plan (shot) qur: d — SHOTS elementi. Kompozisiya toxumdan ASILI OLMAYARAQ yaxşı alınsın deyə bir neçə yer yoxlanır:
   * yaxında qarşını kəsən yamac yox, uzaqda üfüqdən yuxarı silsilə var (score).
   */
  function build(d, sd) {
    // ot / ağac sahəsinin yarımbucağı: 16:9 kadrda kənarlar boş qalmasın deyə görüş bucağına qədər açılır (9:16 dəyişmir)
    const HALF = d.half ?? Math.max(0.5, W > H ? Math.atan(Math.tan(Math.max(...(d.fov || [50, 46])) * Math.PI / 360) * W / H) + 0.1 : 0)
    const sc = new THREE.Scene(), r = rng(sd * 7 + 3), sunDir = (el, az) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
    const s = { d, sc, water: null, stars: null, grd: () => 0, ox: 0, oz: 0 }
    const M = [d.mood[0], d.mood[1] || d.mood[0]].map((m) => MOODS[m]), az = (d.az ?? 0.18) * (r() > 0.5 ? 1 : -1) + (r() - 0.5) * 0.08
    s.az = az; const midEl = d.lit ?? lerp(d.el[0], d.el[1], 0.6), L = sunDir(Math.max(midEl, 0.05), az)
    if (d.land) {
      const T = field(d.land, d.fieldSeed ? seed + d.fieldSeed : seed), wy = d.water ?? -1e9
      const shape = (x, z, ox, oz) => macro(T.at(x + ox, z + oz), x, z, T, ox, oz, d)
      let best = -1e9
      for (let n = 0; n < 90; n++) {
        const ox = r() * T.L, oz = r() * T.L, h0 = shape(0, 0, ox, oz), eye = Math.max(h0 + d.up, d.minY ?? -1e9, wy + 0.6); let nearA = -9, prev = null, rough = 0, farA = -9, vis = 0
        for (let a = -0.3; a <= 0.31; a += 0.1) { let m = -9; for (const R of [3, 6, 10, 16, 24, 36, 55, 80, 120, 170, 230]) { const e = Math.atan2(shape(Math.sin(a) * R, -Math.cos(a) * R, ox, oz) - eye, R); if (R <= 30) nearA = Math.max(nearA, e); else { if (e > m) vis += 1; farA = Math.max(farA, e) } m = Math.max(m, e) } if (prev != null) rough += Math.abs(m - prev); prev = m }
        const q = -Math.max(0, nearA - (d.nearMax ?? -0.06)) * 26 - Math.abs(farA - (d.farEl ?? 0.17)) * 12 + Math.min(rough, 0.35) * 3 + vis * 0.05; if (q > best) { best = q; s.ox = ox; s.oz = oz }
      }
      const at = (x, z) => shape(x, z, s.ox, s.oz); s.grd = at
      const P = polar(d, d.nA ?? 240, d.nR ?? 430, d.far ?? 640), n = P.pos.length / 3
      for (let i = 0; i < n; i++) P.pos[i * 3 + 1] = at(P.pos[i * 3], P.pos[i * 3 + 2])
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P.pos, 3)); geo.setIndex(new THREE.BufferAttribute(P.idx, 1)); geo.computeVertexNormals()
      // kölgə (günəşə doğru şüa) və AO (8 istiqamətdə üfüq bucağı) — təpə nöqtələrində
      const S = new Float32Array(n * 4), hx = Math.hypot(L.x, L.z), lx = L.x / hx, lz = L.z / hx, tan = L.y / hx, W1 = P.nA + 1
      for (let i = 0; i < n; i++) {
        const x = P.pos[i * 3], y = P.pos[i * 3 + 1], z = P.pos[i * 3 + 2]; let sh = 1, R = 0.35 + Math.hypot(x, z) * 0.006
        for (let k = 0; k < 22; k++) { const dh = at2(T, x + lx * R, z + lz * R, s, d) - (y + 0.12 + tan * R); if (dh > 0) sh = Math.min(sh, 1 - dh / (0.12 + R * 0.05)); if (sh <= 0) { sh = 0; break } R *= 1.32; if (R > 190) break }
        S[i * 4] = Math.max(0, sh)
      }
      for (let i = 0; i < n; i++) { const x = P.pos[i * 3], y = P.pos[i * 3 + 1], z = P.pos[i * 3 + 2], q = 0.8 + Math.hypot(x, z) * 0.012; let ao = 0; for (let k = 0; k < 6; k++) { const a = k * 1.047; for (const m of [1, 3.2]) ao += clamp((at2(T, x + Math.cos(a) * q * m, z + Math.sin(a) * q * m, s, d) - y) / (q * m)) } S[i * 4 + 1] = Math.exp(-ao * 0.34) }
      for (let j = 1; j < P.nR; j++) for (let i = 1; i < P.nA; i++) { const a = j * W1 + i; S[a * 4 + 2] = (S[a * 4] * 2 + S[(a - 1) * 4] + S[(a + 1) * 4] + S[(a - W1) * 4] + S[(a + W1) * 4]) / 6 }
      for (let a = 0; a < n; a++) { if (S[a * 4 + 2] > 0) S[a * 4] = S[a * 4 + 2] }
      geo.setAttribute('aS', new THREE.BufferAttribute(S, 4))
      const G = GROUND[d.ground || d.land], c3 = (x) => new THREE.Vector3(...x)
      const m = new THREE.Mesh(geo, mat(TERR_V, TERR_F, { uRock: { value: c3(G.rock) }, uRock2: { value: c3(G.rock2) }, uSoil: { value: c3(G.soil || G.rock) }, uSnowC: { value: c3([0.86, 0.9, 0.97]) }, uSnow: { value: d.snow ?? 999 }, uSand: { value: G.sand ? 1 : 0 }, uGreen: { value: G.green ? 1 : 0 }, uWet: { value: d.water != null ? 1 : 0 }, uWaterY: { value: wy }, uNight: { value: 0 } }, { side: THREE.DoubleSide }))
      m.frustumCulled = false; sc.add(m)
    }
    if (d.water != null) {
      const P = polar(d, 170, 330, 2600); for (let i = 1; i < P.pos.length; i += 3) P.pos[i] = d.water
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P.pos, 3)); geo.setIndex(new THREE.BufferAttribute(P.idx, 1))
      const m = new THREE.Mesh(geo, mat(WAT_V, WAT_F, { uRef: { value: refRT.texture }, uVP: { value: new THREE.Matrix4() }, uBody: { value: new THREE.Vector3(...(d.body || [0.02, 0.07, 0.09])) }, uSwell: { value: d.swell ?? 0 }, uRough: { value: d.rough ?? 0.1 }, uRain: { value: d.rain ? 0.5 : 0 }, uFoam: { value: d.foam ?? 0 } }, { side: THREE.DoubleSide }))
      m.frustumCulled = false; sc.add(m); s.water = m; if (!d.land) s.grd = () => d.water
    }
    // Nüsxələr bir həndəsədə birləşdirilir: swiftshader hər instansı ayrıca çağırış kimi işləyir (ot kadrın yarısını yeyirdi)
    const inst = (g0, cnt, fill, m, attrs) => {
      const L = []; for (let i = 0; i < cnt; i++) { const v = fill(i); if (v) L.push(v) }
      const g = new THREE.BufferGeometry(), nv = g0.attributes.position.count, ix = g0.index.array, idx = new Uint32Array(L.length * ix.length)
      for (const k of ['position', 'uv']) { const a = g0.attributes[k]; if (!a) continue; const out = new Float32Array(L.length * a.array.length); for (let c = 0; c < L.length; c++) out.set(a.array, c * a.array.length); g.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize)) }
      for (const [k, z] of attrs) { const out = new Float32Array(L.length * nv * z); L.forEach((v, c) => { for (let q = 0; q < nv; q++) out.set(v[k], (c * nv + q) * z) }); g.setAttribute(k, new THREE.BufferAttribute(out, z)) }
      for (let c = 0; c < L.length; c++) for (let q = 0; q < ix.length; q++) idx[c * ix.length + q] = ix[q] + c * nv
      g.setIndex(new THREE.BufferAttribute(idx, 1)); const me = new THREE.Mesh(g, m); me.frustumCulled = false; sc.add(me); return me
    }
    if (d.grass) {
      const blade = (seg) => { const vp = [], ix = []; for (let i = 0; i <= seg; i++) { vp.push(-0.5, i / seg, 0, 0.5, i / seg, 0) } for (let i = 0; i < seg; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3) } const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); bg.setIndex(ix); return bg }, G = GROUND[d.ground]
      const spot = (pw, R1) => { const a = (r() * 2 - 1) * HALF, R = 0.8 + Math.pow(r(), pw) * R1, x = Math.sin(a) * R, z = -Math.cos(a) * R; const y = s.grd(x, z); return y < (d.water ?? -1e9) + 0.25 ? null : [x, y, z, R] }
      const fill = () => { const p = spot(0.9, 46); if (!p) return null; const cl = 0.55 + 0.75 * (0.5 + 0.5 * field(d.land, seed + (d.fieldSeed || 0)).noise(p[0] * 0.4, p[2] * 0.4)); return { R: p[3], aO: [p[0], p[1] - 0.03, p[2], (0.26 + r() * 0.42) * cl * (d.grassH ?? 1)], aA: [r() * 6.28, (0.015 + r() * 0.015) * (1 + p[3] * 0.11), 0.25 + r() * 0.5, r()] } }, gm = mat(GRASS_V, GRASS_F, { uG1: { value: new THREE.Vector3(...G.g1) }, uG2: { value: new THREE.Vector3(...G.g2) } }, { side: THREE.DoubleSide })
      // uzaq ot sadə həndəsə ilə (4 → 2 → 1 bölmə): görünüş eynidir, CPU-da xeyli ucuzdur
      const all = Array.from({ length: d.grass }, fill).filter(Boolean)
      s.grass = [[4, 0, 9], [2, 9, 20], [1, 20, 1e9]].map(([seg, a, b]) => { const L = all.filter((v) => v.R >= a && v.R < b); return inst(blade(seg), L.length, (i) => L[i], gm, [['aO', 4], ['aA', 4]]) })
      inst(new THREE.PlaneGeometry(2, 2), d.flowers ?? 0, () => { const p = spot(0.8, 34); if (!p) return null; const nn = field(d.land, seed + (d.fieldSeed || 0)).noise(p[0] * 0.13 + 40, p[2] * 0.13); if (nn < -0.05 && r() > 0.12) return null; return { aO: [p[0], p[1], p[2], (0.3 + r() * 0.34) * (d.grassH ?? 1)], aA: [0.016 + r() * 0.02, clamp(r() * 0.55 + (nn + 0.3) * 0.5, 0, 0.99), 0, 0] } }, mat(FLOW_V, FLOW_F, {}, { side: THREE.DoubleSide }), [['aO', 4], ['aA', 4]])
    }
    if (d.trees) {
      TREES ||= treeTex(); const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); const nz = field(d.land, seed + (d.fieldSeed || 0)).noise, list = []
      for (let i = 0; i < d.trees * 6 && list.length < d.trees; i++) { const a = (r() * 2 - 1) * HALF, R = (d.treeR?.[0] ?? 26) + Math.pow(r(), 0.75) * (d.treeR?.[1] ?? 170), x = Math.sin(a) * R, z = -Math.cos(a) * R, y = s.grd(x, z); if (y < (d.water ?? -1e9) + 0.5 || nz(x * 0.035 + 9, z * 0.035) < 0.02 || (R < 60 && Math.abs(a) < 0.12)) continue; list.push([x, y - 0.25, z, (5.5 + r() * 5), r()]) }
      list.sort((p, q) => Math.hypot(p[0], p[2]) - Math.hypot(q[0], q[2])); inst(g, list.length, (i) => ({ aO: list[i].slice(0, 4), aA: [1, list[i][4]] }), mat(TREE_V, TREE_F, { uTree: { value: TREES } }, { side: THREE.DoubleSide }), [['aO', 4], ['aA', 2]])
    }
    if (M.some((m) => m.stars > 0)) {
      const nS = 7500, p = new Float32Array(nS * 3), a = new Float32Array(nS * 2), v = new THREE.Vector3(), bn = new THREE.Vector3(0.75, 0.59, 0.30).normalize()
      for (let i = 0; i < nS; i++) { v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(); if (i % 2) v.addScaledVector(bn, -v.dot(bn) * (0.72 + r() * 0.25)).normalize(); p.set([v.x * 3000, v.y * 3000, v.z * 3000], i * 3); a.set([0.1 + 0.9 * Math.pow(r(), 9), r()], i * 2) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aM', new THREE.BufferAttribute(a, 2))
      const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: STAR_V, fragmentShader: STAR_F, uniforms: { uT: U.uT, uStars: U.uStars, uSky: { value: skyRT.texture }, uRot: { value: new THREE.Matrix4() }, uPx: { value: h / 1280 } }, transparent: true, ...ADD, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 5; sc.add(m); s.stars = m
    }
    for (const q of d.parts || []) {
      const K = PARTS[q], m = new THREE.ShaderMaterial({ vertexShader: PART_V, fragmentShader: PART_F, uniforms: { uT: U.uT, uBox: { value: new THREE.Vector3(...K.box) }, uVel: { value: new THREE.Vector3(...K.vel) }, uSize: { value: K.size }, uLen: { value: K.len }, uCol: { value: new THREE.Vector3(...K.col) }, uA: { value: K.a } }, transparent: true, ...ADD, depthWrite: false, side: THREE.DoubleSide })
      inst(new THREE.PlaneGeometry(2, 2), K.n, () => ({ aR: [r(), r(), r(), r()] }), m, [['aR', 4]]).renderOrder = 6
    }
    s.M = M; s.sunDir = sunDir
    // kamera hündürlüyü: yolun hər nöqtəsində yerdən ən azı `clear` yuxarı
    const path = (k) => { const [a, b] = d.path, e = ss(-0.25, 1.25, k), px = lerp(a[0], b[0], e), pz = lerp(a[2], b[2], e); return [px, lerp(a[1], b[1], e), pz] }
    let floor = -1e9; const y0 = s.grd(0, 0); for (let k = 0; k <= 1.001; k += 0.1) { const [px, py, pz] = path(k); floor = Math.max(floor, s.grd(px, pz) + (d.clear ?? 1) - (py + y0)) }
    s.lift = Math.max(0, floor, (d.minY ?? -1e9) - (y0 + Math.min(d.path[0][1], d.path[1][1])), d.water != null ? d.water + 0.5 - (y0 + Math.min(d.path[0][1], d.path[1][1])) : -1e9); s.path = path; s.y0 = y0
    return s
  }
  // Makro forma: göl çanağı (lake: [en, uzunluq, mərkəz z]), uzaq silsilənin qaldırılması (rise)
  function macro(h0, x, z, T, ox, oz, d) {
    let hh = h0 * (d.gain ?? 1) + (d.base ?? 0); const dist = Math.hypot(x, z)
    if (d.rise) hh += d.rise * ss(70, 260, dist) * (0.3 + T.map(x * 0.6 + ox, z * 0.6 + oz) / 40)
    if (d.lake) { const [lw, lr, lz] = d.lake, e = Math.hypot(x / lw, (z - lz) / lr) + T.noise(x * 0.028 + 3, z * 0.028) * 0.3 + T.noise(x * 0.09, z * 0.09 + 7) * 0.09; hh = lerp(d.water - 2.5, d.water + 0.2 + hh * ss(0.9, 1.9, e), ss(0.86, 1.06, e)) }
    return hh
  }
  const at2 = (T, x, z, s, d) => macro(T.map(x + s.ox, z + s.oz), x, z, T, s.ox, s.oz, d) // kölgə / AO üçün ucuz hündürlük (incə küysüz)

  // ── Bir planı kətana (sceneRT[i]) çək ──
  const mvp = new THREE.Matrix4()
  function scene(s, k, t, i) {
    const d = s.d, [A, B] = s.M, q = ss(0, 1, k), p = s.path(k)
    for (const [u, key] of [['uZen', 'zen'], ['uHor', 'hor'], ['uGlow', 'glow'], ['uSunC', 'sun'], ['uAmb', 'amb'], ['uCL', 'cl'], ['uCD', 'cd']]) U[u].value.set(...A[key].map((x, j) => lerp(x, B[key][j], q) * (key === 'sun' || key === 'amb' ? 1 : (d.tint || tint)[j])))
    for (const [u, key, df] of [['uHalo', 'halo', 1], ['uCover', 'cover', 0], ['uStars', 'stars', 0]]) U[u].value = lerp(d[key] ?? A[key] ?? df, d[key] ?? B[key] ?? df, q)
    U.uFogD.value = d.fog ?? 0.0032; U.uFogTop.value = (d.fogTop ?? 0) + (d.fogRise ?? 0) * q; U.uFogLow.value = d.fogLow ?? 0; U.uCloudS.value = d.cloudS ?? 1; U.uWind.value = d.wind ?? 1; U.uT.value = t + (d.t0 ?? 0)
    U.uSun.value.copy(s.sunDir(lerp(d.el[0], d.el[1], q), s.az))
    cam.fov = lerp(d.fov?.[0] ?? 50, d.fov?.[1] ?? 46, ss(-0.2, 1.2, k)); cam.position.set(p[0] + Math.sin(t * 0.61) * 0.012, s.y0 + p[1] + s.lift + Math.sin(t * 0.83 + 1) * 0.012, p[2])
    const yaw = lerp(d.yaw?.[0] ?? 0, d.yaw?.[1] ?? 0, ss(-0.25, 1.25, k)), pit = lerp(d.pitch[0], d.pitch[1], ss(-0.25, 1.25, k))
    cam.rotation.set(pit + Math.sin(t * 0.47) * 0.0016, -yaw, Math.sin(t * 0.39) * 0.003, 'YXZ'); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); U.uCam.value.copy(cam.position)
    mvp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    if (s.stars) { const R = s.stars.material.uniforms.uRot.value.makeRotationAxis(new THREE.Vector3(0.1, 0.7, -0.7).normalize(), t * 0.006); skyM.uniforms.uRotI.value.copy(R).invert() }
    skyM.uniforms.uInv.value.copy(mvp).invert(); pass(skyM, skyRT)
    if (s.water) { // əks üçün: su olmadan səma + relyef, yarım ölçü
      s.water.visible = false; s.grass?.forEach((g) => { g.visible = false }); const hid = sc3(s, false); pass(blitM, refRT); renderer.clearDepth(); renderer.render(s.sc, cam); hid(); s.water.visible = true; s.grass?.forEach((g) => { g.visible = true })
      s.water.material.uniforms.uVP.value.copy(mvp)
    }
    pass(blitM, sceneRT[i]); renderer.clearDepth(); renderer.render(s.sc, cam)
    const v = new THREE.Vector3().copy(cam.position).addScaledVector(U.uSun.value, 1000).project(cam)
    return { sx: v.x * 0.5 + 0.5, sy: v.y * 0.5 + 0.5, front: v.z < 1, rays: (d.rays ?? 1) * U.uHalo.value, sk: lerp(A.sk ?? 1, B.sk ?? 1, q), exp: lerp(A.exp ?? 1, B.exp ?? 1, q) * (d.exp ?? 1) }
  }
  const sc3 = (s, vis) => { const h0 = s.sc.children.filter((o) => o.renderOrder >= 5 && o.visible !== vis); h0.forEach((o) => { o.visible = vis }); return () => h0.forEach((o) => { o.visible = !vis }) }

  // ── Son emal: keçid (bulud pərdəsi), günəş şüaları, parıltı, ACES, rəng, vinyet, dither ──
  const f1 = 'varying vec2 vUv;uniform sampler2D a;'
  const PM = (fs, un) => new THREE.ShaderMaterial({ vertexShader: FSQ, fragmentShader: 'precision highp float;' + fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false })
  const mixM = PM(`${f1}uniform sampler2D b,n;uniform float k;void main(){float m=texture2D(n,vUv*vec2(.32,.5)*.4).g*.45+(1.-vUv.y)*.55;float q=smoothstep(m-.42,m+.42,k*1.84-.42);vec4 A=texture2D(a,vUv),B=texture2D(b,vUv);vec4 c=mix(A,B,q);c.rgb+=vec3(1.,.82,.6)*.10*q*(1.-q)*4.;gl_FragColor=c;}`, { a: sceneRT[0].texture, b: sceneRT[1].texture, n: noiseTex, k: 0 })
  const maskM = PM(`${f1}uniform vec2 s;uniform float asp;void main(){vec4 c=texture2D(a,vUv);vec2 q=(vUv-s)*vec2(asp,1.);float l=dot(c.rgb,vec3(.3,.5,.2));gl_FragColor=vec4(c.rgb*c.a*smoothstep(.25,1.6,l)*exp(-dot(q,q)*3.),1.);}`, { a: null, s: new THREE.Vector2(), asp: w / h })
  const rayM = PM(`${f1}uniform vec2 s;uniform float len;void main(){vec2 d=(s-vUv)*len/14.;vec2 p=vUv+d*fract(sin(dot(floor(vUv*vec2(270.,480.)),vec2(12.9898,78.233)))*43758.5)*.9;vec3 c=vec3(0.);float w=1.;for(int i=0;i<14;i++){vec3 x=texture2D(a,clamp(p,0.,1.)).rgb;c+=x*min(1.,4./max(max(x.r,x.g),1e-3))*w;w*=.93;p+=d;}gl_FragColor=vec4(c/9.2,1.);}`, { a: null, s: new THREE.Vector2(), len: 0.9 })
  const brM = PM(`${f1}void main(){vec3 c=texture2D(a,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*min(1.,8./max(l,1e-3))*smoothstep(.6,1.6,l),1.);}`, { a: null })
  const blM = PM(`${f1}uniform vec2 d;void main(){vec3 c=texture2D(a,vUv).rgb*.2;for(int i=1;i<=5;i++){float w=.16*exp(-float(i*i)*.09);c+=(texture2D(a,vUv+d*float(i)*1.6).rgb+texture2D(a,vUv-d*float(i)*1.6).rgb)*w;}gl_FragColor=vec4(c*.74,1.);}`, { a: null, d: new THREE.Vector2() })
  const outM = PM(`${f1}uniform sampler2D b,r;uniform float e,rk,tt;uniform vec3 rc;uniform vec2 px;uniform float sh[17],sk;
    vec3 S(vec2 p){vec3 c=texture2D(a,p).rgb;float m=max(c.r,max(c.g,c.b));c*=min(1.,12./max(m,1e-3));return c/(1.+min(m,12.));}
    vec3 aa(){vec3 m=S(vUv),n=S(vUv+vec2(-1.,-1.)*px),o=S(vUv+vec2(1.,-1.)*px),p=S(vUv+vec2(-1.,1.)*px),q=S(vUv+px);const vec3 L=vec3(.3,.59,.11);float lm=dot(m,L),ln=dot(n,L),lo=dot(o,L),lp=dot(p,L),lq=dot(q,L);
      float mn=min(lm,min(min(ln,lo),min(lp,lq))),mx=max(lm,max(max(ln,lo),max(lp,lq)));vec3 z=m;if(mx-mn>.035){vec2 d=vec2((lp+lq)-(ln+lo),(ln+lp)-(lo+lq));float rd=max((ln+lo+lp+lq)*.03,.008);d=clamp(d/(min(abs(d.x),abs(d.y))+rd),-7.,7.)*px;
      vec3 A=.5*(S(vUv-d*.1667)+S(vUv+d*.1667));vec3 B=A*.5+.25*(S(vUv-d*.5)+S(vUv+d*.5));float lb=dot(B,L);z=(lb<mn||lb>mx)?A:B;}return z/max(1.-max(z.r,max(z.g,z.b)),.05);}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec3 c=aa();c+=texture2D(b,vUv).rgb*.32+texture2D(r,vUv).rgb*rc*rk;float y=(1.-vUv.y)*16.;int yi=int(clamp(floor(y),0.,15.));float w=mix(sh[yi],sh[yi+1],clamp(y-float(yi),0.,1.))*sk;float mc=max(c.r,max(c.g,c.b)),lm=40.*pow(.02875,min(w*2.2,1.)),rm=mc/lm;c*=pow(1.+rm*rm,-.43);vec2 q=vUv-.5;c*=(1.-w)*(1.-w*.55)*e*(1.-dot(q,q)*.75);c=aces(c*.82);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.13);c=mix(c,c*c*(3.-2.*c),.28);
    c=pow(max(c,0.),vec3(1./2.2));c*=1.-w*.42;c+=(fract(sin(dot(gl_FragCoord.xy+tt,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;gl_FragColor=vec4(c,1.);}`, { a: null, b: b1.texture, r: loC.texture, e: 1, rk: 0.5, tt: 0, px: new THREE.Vector2(1 / w, 1 / h), rc: new THREE.Vector3(1, 1, 1), sh: new Float32Array(17), sk: 1 })
  const post = (src, L) => {
    const on = L.front && L.rays > 0.01 && L.sx > -0.6 && L.sx < 1.6 && L.sy > -0.3 && L.sy < 1.5
    maskM.uniforms.a.value = src; maskM.uniforms.s.value.set(L.sx, L.sy); outM.uniforms.rk.value = on ? 0.62 * L.rays : 0
    if (on) { pass(maskM, loA); rayM.uniforms.s.value.set(L.sx, L.sy); rayM.uniforms.a.value = loA.texture; rayM.uniforms.len.value = 0.55; pass(rayM, loB); rayM.uniforms.a.value = loB.texture; rayM.uniforms.len.value = 0.16; pass(rayM, loC) }
    brM.uniforms.a.value = src; pass(brM, b1); blM.uniforms.a.value = b1.texture; blM.uniforms.d.value.set(8 / w, 0); pass(blM, b2); blM.uniforms.a.value = b2.texture; blM.uniforms.d.value.set(0, 8 / h); pass(blM, b1)
    outM.uniforms.a.value = src; outM.uniforms.e.value = L.exp; outM.uniforms.sk.value = L.sk; pass(outM, null)
  }
  return {
    build,
    /** Planın həndəsəsini yaddaşdan sil (uzun film: 25+ plan). Şeyderlər / teksturalar ortaqdır, qalır. */
    free(s) { s.sc.traverse((o) => o.geometry?.dispose?.()) },
    /** Mətn arxasının tündləşməsi: ekran hündürlüyü boyunca 17 nöqtə (0…1) — son emalda "multiply", rəng çaları qalır */
    shade: outM.uniforms.sh.value,
    /** a, b — { s, k }; m — keçid payı 0…1 (b yoxdursa yalnız a) */
    render(a, b, m, t) {
      outM.uniforms.tt.value = Math.floor(t * 30) % 97
      const LA = scene(a.s, a.k, t, 0); if (!b || m <= 0) return post(sceneRT[0].texture, LA)
      const LB = scene(b.s, b.k, t, 1); mixM.uniforms.k.value = m; pass(mixM, mixRT); const L = m < 0.5 ? LA : LB
      return post(mixRT.texture, { ...L, rays: L.rays * Math.abs(1 - 2 * m), sk: lerp(LA.sk, LB.sk, m), exp: lerp(LA.exp, LB.exp, ss(0, 1, m)) })
    },
  }
}

// ── İşıq halları (xətti rəng): zen / hor / glow — səma; sun — günəş; amb — kölgə işığı; cl / cd — buludun işıqlı / kölgə tərəfi ──
const MOODS = {
  night: { zen: [0.004, 0.009, 0.026], hor: [0.018, 0.038, 0.075], glow: [0.03, 0.05, 0.085], sun: [0.10, 0.14, 0.22], amb: [0.026, 0.040, 0.075], cl: [0.05, 0.07, 0.11], cd: [0.012, 0.02, 0.04], halo: 0, stars: 1, cover: 0, exp: 1.9, sk: 0.55 },
  milky: { zen: [0.004, 0.007, 0.022], hor: [0.035, 0.045, 0.075], glow: [0.075, 0.062, 0.07], sun: [0.11, 0.14, 0.21], amb: [0.022, 0.034, 0.066], cl: [0.05, 0.07, 0.11], cd: [0.012, 0.02, 0.04], halo: 0, stars: 1.25, cover: 0, exp: 2.1, sk: 0.62 },
  firstlight: { zen: [0.012, 0.032, 0.095], hor: [0.10, 0.10, 0.17], glow: [0.62, 0.24, 0.12], sun: [0.55, 0.24, 0.13], amb: [0.05, 0.075, 0.15], cl: [0.62, 0.26, 0.20], cd: [0.055, 0.06, 0.12], halo: 0.35, stars: 0.55, cover: 0.42, exp: 1.6, sk: 0.85 },
  sunrise: { zen: [0.045, 0.12, 0.30], hor: [0.42, 0.27, 0.24], glow: [1.15, 0.50, 0.17], sun: [2.5, 1.22, 0.50], amb: [0.13, 0.15, 0.24], cl: [1.45, 0.72, 0.38], cd: [0.19, 0.16, 0.24], halo: 1, stars: 0, cover: 0.45, exp: 1.0 },
  morning: { zen: [0.04, 0.15, 0.42], hor: [0.38, 0.43, 0.52], glow: [0.92, 0.60, 0.36], sun: [2.7, 1.9, 1.05], amb: [0.17, 0.23, 0.34], cl: [1.35, 1.02, 0.74], cd: [0.27, 0.28, 0.36], halo: 0.8, stars: 0, cover: 0.45, exp: 0.9 },
  day: { zen: [0.035, 0.14, 0.42], hor: [0.32, 0.48, 0.66], glow: [0.55, 0.62, 0.68], sun: [2.7, 2.35, 1.85], amb: [0.16, 0.25, 0.40], cl: [1.25, 1.2, 1.12], cd: [0.30, 0.36, 0.46], halo: 0.35, stars: 0, cover: 0.48, exp: 0.84 },
  golden: { zen: [0.045, 0.115, 0.29], hor: [0.40, 0.29, 0.25], glow: [1.12, 0.52, 0.19], sun: [2.9, 1.50, 0.60], amb: [0.14, 0.16, 0.24], cl: [1.5, 0.98, 0.55], cd: [0.24, 0.20, 0.27], halo: 0.9, stars: 0, cover: 0.42, exp: 0.9 },
  dusk: { zen: [0.022, 0.045, 0.14], hor: [0.24, 0.14, 0.20], glow: [0.95, 0.30, 0.14], sun: [1.25, 0.45, 0.22], amb: [0.075, 0.075, 0.15], cl: [0.95, 0.36, 0.26], cd: [0.09, 0.075, 0.14], halo: 0.7, stars: 0.35, cover: 0.44, exp: 1.3 },
  storm: { zen: [0.05, 0.075, 0.11], hor: [0.20, 0.25, 0.29], glow: [0.42, 0.42, 0.38], sun: [0.85, 0.80, 0.68], amb: [0.13, 0.17, 0.21], cl: [0.62, 0.63, 0.60], cd: [0.085, 0.11, 0.145], halo: 0.35, stars: 0, cover: 0.66, exp: 1.12 },
  clearing: { zen: [0.05, 0.12, 0.24], hor: [0.27, 0.32, 0.36], glow: [0.85, 0.56, 0.32], sun: [2.2, 1.5, 0.85], amb: [0.15, 0.18, 0.24], cl: [1.25, 0.95, 0.62], cd: [0.15, 0.165, 0.21], halo: 0.9, stars: 0, cover: 0.55, exp: 0.98 },
}
// Səma / bulud çaları (filmin toxumundan): adi, çəhrayı, sərin, qızılı
const TINTS = [[1, 1, 1], [1.08, 0.92, 1.12], [0.86, 0.98, 1.14], [1.1, 1, 0.8]]
const GROUND = {
  alps: { rock: [0.12, 0.105, 0.095], rock2: [0.31, 0.26, 0.215], soil: [0.12, 0.115, 0.06] },
  bare: { rock: [0.14, 0.095, 0.07], rock2: [0.36, 0.25, 0.165], soil: [0.26, 0.185, 0.115] },
  green: { rock: [0.13, 0.12, 0.10], rock2: [0.29, 0.26, 0.21], soil: [0.030, 0.072, 0.020], green: true, g1: [0.020, 0.078, 0.016], g2: [0.062, 0.150, 0.034] },
  dunes: { rock: [0.42, 0.225, 0.095], rock2: [0.60, 0.365, 0.17], sand: true },
}
const PARTS = {
  rain: { n: 1500, box: [26, 18, 26], vel: [1.6, -21, 0.8], size: 0.0075, len: 46, col: [0.55, 0.64, 0.75], a: 0.55 },
  dust: { n: 260, box: [16, 8, 16], vel: [0.35, 0.09, 0.12], size: 0.013, len: 1, col: [1.0, 0.78, 0.45], a: 0.55 },
  sand: { n: 2200, box: [30, 6, 30], vel: [7.5, -0.25, 1.2], size: 0.006, len: 20, col: [0.95, 0.62, 0.32], a: 0.11 },
}
// ── Planlar: hər mövzu 4 fərqli kadr (yer, kamera hərəkəti, günün vaxtı). path — [x, yerdən hündürlük, z]; look −Z.
export const SHOTS = {
  dawn: [
    { land: 'alps', mood: ['firstlight', 'firstlight'], el: [-0.05, -0.02], lit: 0.08, az: 0.12, up: 20, path: [[-2, 20, 4], [2, 23, -6]], pitch: [-0.02, -0.05], fog: 0.0036, fogTop: 13, fogLow: 0.12, farEl: 0.04, nearMax: -0.3 },
    { land: 'alps', mood: ['firstlight', 'sunrise'], el: [-0.015, 0.075], lit: 0.09, az: 0.16, up: 15, path: [[4, 14, 2], [-3, 17, -5]], pitch: [0.0, -0.04], fog: 0.004, fogTop: 11, fogLow: 0.12, farEl: 0.05, nearMax: -0.22, fieldSeed: 2 },
    { land: 'alps', mood: ['sunrise', 'sunrise'], el: [0.10, 0.14], az: 0.28, up: 12, path: [[-3, 11, 3], [3, 13, -5]], pitch: [0.02, 0.03], fog: 0.005, fogTop: 8, fogLow: 0.06, farEl: 0.12, nearMax: -0.2, parts: ['dust'] },
    { land: 'alps', mood: ['sunrise', 'morning'], el: [0.16, 0.22], az: 0.34, up: 26, path: [[0, 22, 6], [0, 34, -2]], pitch: [-0.10, -0.14], fog: 0.0042, fogTop: 14, fogLow: 0.12, farEl: 0.02, nearMax: -0.35, fieldSeed: 3 },
  ],
  mountains: [
    { land: 'alps', mood: ['day', 'day'], el: [0.50, 0.53], az: 1.05, up: 16, path: [[-4, 15, 4], [4, 18, -5]], pitch: [0.02, 0.04], fog: 0.0028, snow: 24, farEl: 0.15, nearMax: -0.24, gain: 1.25, fogTop: 5, fogLow: 0.02 },
    { land: 'alps', mood: ['morning', 'morning'], el: [0.26, 0.30], az: 0.85, up: 20, path: [[5, 18, 3], [-5, 24, -4]], pitch: [-0.05, -0.07], fog: 0.003, snow: 24, fogTop: 12, fogLow: 0.09, farEl: 0.09, nearMax: -0.34, gain: 1.15, fieldSeed: 2 },
    { land: 'alps', mood: ['day', 'golden'], el: [0.34, 0.30], az: 1.3, up: 3, path: [[-2, 2.6, 3], [2, 4, -5]], pitch: [0.10, 0.12], fog: 0.003, snow: 26, water: 1.5, lake: [34, 62, -48], rise: 16, rough: 0.03, farEl: 0.24, nearMax: 0.02, gain: 1.15, fieldSeed: 3 },
    { land: 'alps', mood: ['golden', 'golden'], el: [0.15, 0.12], az: 0.65, up: 28, path: [[0, 26, 5], [0, 36, -3]], pitch: [-0.10, -0.13], fog: 0.0036, snow: 24, fogTop: 13, fogLow: 0.1, farEl: 0.03, nearMax: -0.3, gain: 1.15 },
  ],
  desert: [
    { land: 'dunes', mood: ['golden', 'golden'], el: [0.17, 0.15], az: 0.95, up: 4, path: [[-5, 3.4, 5], [4, 5, -5]], pitch: [-0.03, -0.05], fog: 0.0034, farEl: 0.05, nearMax: -0.08, cover: 0.3, parts: ['sand'], wind: 1.5 },
    { land: 'dunes', mood: ['golden', 'golden'], el: [0.11, 0.09], az: 0.22, up: 6, path: [[4, 6, 4], [-3, 8, -5]], pitch: [-0.05, -0.08], fog: 0.0044, farEl: 0.02, nearMax: -0.16, cover: 0.34, parts: ['sand'], fieldSeed: 2 },
    { land: 'dunes', mood: ['dusk', 'dusk'], el: [0.02, -0.01], lit: 0.12, az: 0.35, up: 9, path: [[-4, 9, 4], [3, 12, -4]], pitch: [-0.03, -0.02], fog: 0.004, farEl: 0.0, nearMax: -0.2, cover: 0.42 },
    { land: 'dunes', mood: ['night', 'milky'], el: [0.5, 0.5], az: 1.2, up: 5, path: [[2, 4, 4], [-2, 6, -4]], pitch: [0.18, 0.30], fog: 0.003, farEl: 0.05, nearMax: -0.08, fieldSeed: 2 },
  ],
  garden: [
    { land: 'hills', ground: 'green', mood: ['golden', 'golden'], el: [0.17, 0.19], az: 0.2, up: 1, path: [[-0.8, 0.95, 1.5], [0.8, 1.25, -2.2]], pitch: [0.02, 0.0], fog: 0.0062, grass: 34000, flowers: 1500, trees: 150, rise: 26, farEl: 0.13, nearMax: 0.02, clear: 0.9, parts: ['dust'], fogTop: 0 },
    { land: 'hills', ground: 'green', mood: ['morning', 'morning'], el: [0.34, 0.38], az: 0.9, up: 9, path: [[-5, 8, 4], [5, 11, -6]], pitch: [-0.08, -0.12], fog: 0.004, grass: 22000, flowers: 900, trees: 420, treeR: [38, 190], rise: 30, farEl: 0.09, nearMax: -0.15, fieldSeed: 2 },
    { land: 'hills', ground: 'green', mood: ['morning', 'golden'], el: [0.22, 0.2], az: 0.5, up: 1.6, path: [[1.6, 1.7, 2], [-1.6, 2.1, -3]], pitch: [0.02, 0.03], fog: 0.0052, grass: 30000, flowers: 1200, trees: 230, treeR: [24, 120], water: 2, lake: [26, 34, -40], rough: 0.035, body: [0.03, 0.07, 0.05], rise: 30, farEl: 0.14, nearMax: 0.03, clear: 1.2, fieldSeed: 3 },
    { land: 'hills', ground: 'green', mood: ['golden', 'golden'], el: [0.11, 0.09], az: 0.32, up: 14, path: [[0, 9, 5], [0, 16, -4]], pitch: [-0.08, -0.12], fog: 0.0055, grass: 16000, flowers: 500, trees: 420, treeR: [40, 190], rise: 30, farEl: 0.07, nearMax: -0.18, fogTop: 7, fogLow: 0.02 },
  ],
  sea: [
    { mood: ['sunrise', 'golden'], el: [0.055, 0.10], az: 0.1, up: 2, water: 0, swell: 1, rough: 0.16, foam: 0.25, path: [[-1, 1.7, 3], [1, 2.2, -8]], pitch: [-0.02, -0.03], fog: 0.0011, cover: 0.5, body: [0.012, 0.05, 0.065] },
    { mood: ['golden', 'golden'], el: [0.17, 0.14], az: 0.35, up: 1, water: 0, swell: 1.35, rough: 0.2, foam: 0.3, path: [[2, 1.5, 2], [-2, 1.9, -7]], pitch: [-0.13, -0.10], fog: 0.0012, cover: 0.44, body: [0.012, 0.085, 0.095], fov: [46, 42], t0: 40 },
    { mood: ['dusk', 'dusk'], el: [0.015, -0.02], az: 0.2, up: 8, water: 0, swell: 0.8, rough: 0.14, foam: 0.1, path: [[-2, 7, 3], [2, 10, -8]], pitch: [-0.05, -0.02], fog: 0.0012, cover: 0.52, body: [0.012, 0.03, 0.05], t0: 80 },
    { mood: ['firstlight', 'night'], el: [-0.06, -0.12], az: 0.3, up: 3, water: 0, swell: 0.7, rough: 0.07, path: [[1, 2.6, 3], [-1, 3.6, -6]], pitch: [0.10, 0.17], fog: 0.0011, body: [0.008, 0.02, 0.04], cover: 0.3, t0: 120 },
  ],
  water: [
    { land: 'alps', mood: ['storm', 'storm'], el: [0.42, 0.42], az: 0.4, up: 2, water: 2.4, lake: [30, 70, -55], rise: 14, rain: 1, rough: 0.04, path: [[-1.5, 1.8, 2], [1.5, 2.4, -5]], pitch: [-0.03, 0.02], fog: 0.0072, farEl: 0.2, nearMax: 0.02, parts: ['rain'], fogTop: 7, fogLow: 0.02 },
    { mood: ['storm', 'clearing'], el: [0.30, 0.26], az: 0.25, up: 1, water: 0, rain: 1.3, swell: 0.12, rough: 0.05, path: [[0.8, 1.5, 2], [-0.8, 1.7, -4]], pitch: [-0.30, -0.22], fog: 0.0035, fov: [44, 42], parts: ['rain'], body: [0.015, 0.055, 0.065], t0: 30 },
    { land: 'alps', mood: ['clearing', 'clearing'], el: [0.17, 0.2], az: 0.28, up: 3, water: 2.4, lake: [30, 66, -52], rise: 14, rough: 0.026, path: [[2, 2.6, 3], [-2, 3.6, -5]], pitch: [0.0, 0.03], fog: 0.0055, farEl: 0.17, nearMax: 0.02, fogTop: 5, fogLow: 0.025, fieldSeed: 2 },
    { land: 'alps', mood: ['clearing', 'golden'], el: [0.20, 0.17], az: 0.45, up: 16, water: 2.4, lake: [36, 80, -75], rise: 12, rough: 0.03, path: [[0, 13, 5], [0, 20, -4]], pitch: [-0.12, -0.16], fog: 0.0045, farEl: 0.1, nearMax: -0.15, fogTop: 5, fogLow: 0.012, fieldSeed: 3 },
  ],
  cosmos: [
    { land: 'alps', mood: ['milky', 'milky'], el: [0.5, 0.5], az: 1.1, up: 6, path: [[-2, 6, 3], [2, 8, -4]], pitch: [0.22, 0.30], fog: 0.0036, farEl: 0.12, nearMax: -0.2, snow: 24, fogTop: 7, fogLow: 0.06 },
    { land: 'alps', mood: ['milky', 'night'], el: [0.45, 0.45], az: 1.2, up: 3, water: 2.0, lake: [40, 70, -55], rise: 12, rough: 0.012, path: [[1.5, 2.4, 3], [-1.5, 3, -5]], pitch: [0.06, 0.09], fog: 0.0036, farEl: 0.15, nearMax: 0.02, fieldSeed: 2, body: [0.006, 0.012, 0.022] },
    { land: 'alps', mood: ['milky', 'milky'], el: [0.5, 0.5], az: 1.3, up: 24, path: [[0, 22, 4], [0, 27, -5]], pitch: [0.42, 0.16], fog: 0.0034, farEl: 0.03, nearMax: -0.25, fogTop: 12, fogLow: 0.1, fieldSeed: 3 },
    { land: 'dunes', mood: ['night', 'firstlight'], el: [-0.10, -0.04], lit: 0.12, az: 0.2, up: 6, path: [[-2, 6, 3], [2, 8, -5]], pitch: [0.10, 0.06], fog: 0.0036, farEl: 0.03, nearMax: -0.12, cover: 0.2 },
  ],
}
// ── Uzun film (16:9) üçün əlavə planlar: bir mövzu bir filmdə 3 dəfə gələ bilər (məs. dəniz) — eyni kadr təkrarlanmasın ──
export const MORE = {
  sea: [
    { mood: ['storm', 'storm'], el: [0.34, 0.36], az: 0.4, up: 3, water: 0, swell: 1.9, rough: 0.24, foam: 0.45, path: [[-2, 2.8, 3], [2, 3.4, -7]], pitch: [-0.06, -0.08], fog: 0.0026, cover: 0.62, body: [0.014, 0.045, 0.055], t0: 160 },
    { mood: ['morning', 'day'], el: [0.38, 0.42], az: 0.7, up: 5, water: 0, swell: 1.1, rough: 0.16, foam: 0.25, path: [[3, 4.6, 3], [-3, 6, -8]], pitch: [-0.10, -0.06], fog: 0.0012, cover: 0.46, body: [0.010, 0.075, 0.105], t0: 200 },
    { mood: ['milky', 'milky'], el: [0.5, 0.5], az: 1.1, up: 3, water: 0, swell: 0.5, rough: 0.05, path: [[-1, 2.6, 3], [1, 3.4, -6]], pitch: [0.14, 0.20], fog: 0.0011, body: [0.006, 0.012, 0.024], t0: 240 },
    { mood: ['storm', 'clearing'], el: [0.22, 0.18], az: 0.3, up: 2, water: 0, swell: 1.5, rough: 0.2, foam: 0.35, path: [[1, 2, 2], [-1, 2.6, -8]], pitch: [-0.04, -0.02], fog: 0.002, cover: 0.58, body: [0.012, 0.055, 0.07], t0: 280 },
  ],
  water: [
    { land: 'alps', mood: ['firstlight', 'sunrise'], el: [-0.01, 0.07], lit: 0.1, az: 0.2, up: 4, water: 2.4, lake: [38, 80, -66], rise: 14, rough: 0.02, path: [[-2, 3, 3], [2, 4.4, -5]], pitch: [0.0, 0.02], fog: 0.005, farEl: 0.14, nearMax: 0.0, fogTop: 6, fogLow: 0.05, fieldSeed: 2 },
    { land: 'hills', ground: 'green', mood: ['clearing', 'golden'], el: [0.24, 0.2], az: 0.6, up: 6, path: [[-3, 6, 4], [3, 8, -5]], pitch: [-0.06, -0.09], fog: 0.0055, grass: 16000, flowers: 500, trees: 380, treeR: [30, 170], water: 2, lake: [28, 50, -52], rough: 0.03, body: [0.03, 0.07, 0.06], rise: 28, farEl: 0.1, nearMax: -0.08, fogTop: 5, fogLow: 0.02, fieldSeed: 3 },
  ],
}
