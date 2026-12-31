// Sillage : l'eau, le canot et les îles. L'écran donne la carte (monde), la scène dessine.
const Scene = (() => {
  const FRAG = `precision highp float;
uniform vec2 R;uniform float Q,T,S,DR,VI,ZO,BE,VO,VL,LO,TX,HA;uniform vec3 B;uniform vec4 TP;uniform sampler2D LU,IL,BR;uniform vec4 I[8];uniform vec2 J[8];
float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(BR,(i+f+.5)/256.).r;}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+17.3;a*=.5;}return s;}
float eau(vec2 q){return fb(q*.018+vec2(T*.09,T*.05))*1.1+(.5*fb(q*vec2(.05,.075)-vec2(T*.16,-T*.1))+.16*fb(q*.19+T*.25))/(ZO*ZO);}
float vague(vec2 p){
  vec2 b=(p-B.xy)/BE;float y=b.y+62.,v=0.;
  if(y>-12.&&B.z>.01){float ax=abs(b.x+1.5*sin(b.y*.03)),ou=5.+max(0.,y)*.21,c=b.x>0.?mix(1.,.45,smoothstep(0.,140.,y)):1.;
    v=sin((ax-ou)*.36-.6)*exp(-abs(ax-ou)/(15.+y*.03))*exp(-max(y,0.)/250.)*smoothstep(-12.,14.,y)*VI*c*.55;}
  float d=length(b*vec2(1.,.55));v+=sin(d*.24-T*9.)*exp(-d/95.)*VO*.55*smoothstep(12.,34.,d);
  float t=length(p-TP.xy),r=TP.z*150.;v+=sin((t-r)*.3)*exp(-abs(t-r)/13.)*TP.w*.6;
  return v*B.z+0.*t;}
// distance au contour du Dynamic Island : il est posé sur l'eau, elle clapote autour
float ile(vec2 p){return length(vec2(max(abs(p.x-R.x/Q*.5)-44.,0.),p.y-HA*.56))-18.5;}
float clapot(vec2 p){if(HA<50.)return 0.;float d=max(ile(p),0.);if(d>150.)return 0.;return sin(d*.25-T*1.7+3.2*fb(p*.022+vec2(T*.06,4.)))*exp(-d/42.)*.5;}
float relief(vec2 p){return eau(vec2(p.x,p.y+S-DR)*ZO)+vague(p)+clapot(p);}
vec4 lum(float c,float y){return texture2D(LU,vec2((c+.5)/4.,y));}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/Q;float H=R.y/Q,v=p.y/H;
  vec3 pr=lum(0.,v).rgb,cr=lum(1.,v).rgb,am=lum(3.,v).rgb;vec4 re=lum(2.,v);float nu=lum(3.,v).a;
  float a=relief(p),e=1.2;vec3 N=normalize(vec3((a-relief(p+vec2(e,0.)))*9.,(a-relief(p+vec2(0.,e)))*9.,e*2.6));
  vec3 l=normalize(vec3(-.5,-.62,.62)),h=normalize(l+vec3(0.,0.,1.));
  float calme=mix(1.,.32,smoothstep(TX-22.,TX+14.,p.x)),sp=max(dot(N,h),0.);
  vec3 c=mix(pr,cr,clamp(.5+.9*(a-.85)+.42*N.y+.2*N.x,0.,1.));
  c+=re.rgb*re.a*(.30*pow(sp,26.)*calme*.5+.95*pow(sp,150.)*calme);
  vec2 q=vec2(p.x,p.y+S-DR)*ZO;
  // iles et hauts-fonds, noyes sous le titre pour qu'il reste lisible
  vec3 nu0=c;
  for(int i=0;i<8;i++){vec4 g=I[i];if(g.z<1.)continue;vec2 u=(p-g.xy)/g.z;if(max(abs(u.x),abs(u.y))>1.72)continue;
    float ht;vec3 t=vec3(0.);
    if(g.w<0.){ht=.505-.10*length(u*vec2(.72,1.15))+.07*(fb(u*2.2+3.)-.5);ht=min(ht,.488);}
    else{vec2 w=vec2((g.w+.5+u.x/3.5)*.25,(.5+u.y/3.5)*.5);t=texture2D(IL,w).rgb;ht=texture2D(IL,w+vec2(0.,.5)).r;}
    ht-=(1.-J[i].x)*.42;float bd=smoothstep(1.7,1.25,length(u)),on=N.x*.02+N.y*.02;
    float hf=smoothstep(.30,.50,ht+on)*bd;vec3 tq=mix(vec3(.02,.36,.46),vec3(.30,.74,.68),smoothstep(.40,.50,ht+on));
    c=mix(c,tq*am*(.82+.35*(a-.7))+re.rgb*re.a*.4*pow(sp,60.)*calme,hf*hf*.9);
    float s=ht-.5,vg=.006*sin(T*1.1+6.*fb(u*3.+9.)),ec=smoothstep(.016,.0,abs(s+.006+vg))*smoothstep(.35,.6,fb(q*.2+T*.12)+.12)+.45*smoothstep(.006,0.,abs(s+.040+vg*2.))*smoothstep(.42,.6,fb(q*.16));
    if(g.w<0.)ec=0.;
    c=mix(c,mix(vec3(.95,.98,.97)*am,vec3(.25,.85,.78),nu*.6),clamp(ec,0.,1.)*bd*.85);
    c=mix(c,t*am*1.08,smoothstep(.0,.009,s)*step(0.,g.w));
    float f=J[i].y*nu;if(f>.01){float d=length(u-vec2(.18,.22)),k=.86+.14*sin(T*9.+sin(T*23.));c+=f*k*(vec3(1.,.50,.14)*(exp(-d*4.2)*.62*(.35+t*2.))+vec3(1.,.78,.35)*smoothstep(.07,.0,d));}
  }
  c=mix(nu0,c,max(VL,smoothstep(max(50.,HA+30.),max(135.,HA+105.),p.y)*(1.-smoothstep(R.y/Q-112.,R.y/Q-58.,p.y))));
  // ecume du sillage
  if(B.z>.01){vec2 b=(p-B.xy)/BE;float y=b.y+62.,d=b.y-56.,x=b.x+1.5*sin(b.y*.03)+3.*(fb(vec2(q.y*.02,T*.1))-.5)*clamp(d*.02,0.,1.);
    float m=fb(q*vec2(.16,.10)),m2=fb(q*.42+3.),la=4.5+min(12.,max(0.,d)*.032);
    float ce=smoothstep(la,la*.2,abs(x))*smoothstep(-16.,10.,d)*exp(-max(d,0.)/LO)*smoothstep(.30,.60,m*.55+m2*.55+.16*exp(-max(d,0.)/90.));
    float ax=abs(x),ou=5.+max(0.,y)*.21,br=smoothstep(4.2,.4,abs(ax-ou+1.5))*smoothstep(-6.,16.,y)*exp(-max(y,0.)/115.)*smoothstep(.36,.60,m*.5+m2*.55)*min(VI,1.4);
    float k=clamp((ce*.95+br*.72)*B.z,0.,1.);vec3 ef=mix(vec3(.93,.97,.98)*(.35+.65*am),vec3(.28,.93,.84),nu*.85);
    c=mix(c,ef,k);c+=nu*B.z*vec3(.02,.22,.20)*exp(-abs(x)/(la*1.8))*smoothstep(-20.,30.,d)*exp(-max(d,0.)/LO);
    float g=length((p-B.xy-vec2(0.,-30.)*BE)*vec2(1.,.8))/BE;c+=nu*B.z*vec3(1.,.56,.22)*(.34*exp(-g/34.)+.05*exp(-g/95.))*(.6+.9*clamp(a-.5,0.,1.));}
  if(HA>=50.){float d=ile(p);if(d<150.){float o=sin(d*.25-T*1.7+3.2*fb(p*.022+vec2(T*.06,4.))),m=fb(q*.16+vec2(0.,T*.05)),m2=fb(q*.42+3.);
    float an=smoothstep(.55,1.,o)*exp(-max(d,0.)/24.)*smoothstep(.42,.66,m*.6+m2*.5),bord=smoothstep(7.+4.*m,0.,abs(d-1.));
    c=mix(c,mix(vec3(.93,.97,.98)*(.35+.65*am),vec3(.28,.93,.84),nu*.85),clamp(an*.75+bord*.7*smoothstep(.3,.6,m2+.1),0.,1.)*max(0.,1.-VL*1.15));
    c+=nu*vec3(.02,.24,.22)*exp(-max(d,0.)/30.);}}
  c=mix(c,pr*.62+vec3(.0,.012,.02),VL*(1.-.3*nu));c+=nu*VL*vec3(.008,.062,.088)*(.7+1.1*clamp(a,0.,1.));
  c*=1.-.34*smoothstep(150.,0.,p.y)*(1.-VL)-.42*smoothstep(H-150.,H-30.,p.y);
  gl_FragColor=vec4(c,1.);}`;
  // hauteur du soleil -> profond, crête, reflet + force, ambiante + nuit
  const P = [[-14, .010, .030, .070, .022, .070, .125, .45, .60, .78, .55, .20, .27, .42, 1], [-6, .02, .055, .13, .06, .12, .24, .55, .50, .70, .5, .34, .37, .54, .65],
    [0, .055, .075, .16, .36, .20, .20, 1, .62, .36, .75, .85, .55, .45, .1], [8, .02, .19, .31, .17, .43, .51, 1, .86, .66, .85, 1, .88, .74, 0], [25, .012, .22, .37, .05, .45, .58, 1, .98, .92, .9, 1, 1, 1, 0], [60, .01, .25, .41, .06, .50, .64, 1, 1, .96, 1, 1, 1, 1, 0]];
  const AUBE = [0, .05, .09, .18, .34, .24, .32, 1, .72, .66, .75, .80, .62, .62, .1];
  const rad = Math.PI / 180;
  let jour0 = 0, decal = 1; // minuit du jour affiché (UTC ms), écart à l'heure universelle
  const LAT = 48.86, LON = 2.35; // Paris : mets les coordonnées de ta ville
  function soleil(min) { // [hauteur en degrés, matin ?]
    const n = (jour0 - Date.UTC(new Date(jour0).getUTCFullYear(), 0, 0)) / 864e5 + min / 1440, g = 2 * Math.PI * (n - 81) / 365;
    const eot = 9.87 * Math.sin(2 * g) - 7.53 * Math.cos(g) - 1.5 * Math.sin(g), de = -23.44 * rad * Math.cos(2 * Math.PI * (n + 10) / 365);
    const H = ((((min / 60 - decal + LON / 15 + eot / 60 - 12) % 24) + 36) % 24 - 12) * 15 * rad, la = LAT * rad;
    return [Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H)) / rad, H < 0];
  }
  function teinte(min) {
    const [a, mat] = soleil(min), Z = P.map((x, i) => i === 2 && mat ? AUBE : x); if (a <= Z[0][0]) return Z[0];
    for (let i = 1; i < Z.length; i++) if (a < Z[i][0]) { const u = (a - Z[i - 1][0]) / (Z[i][0] - Z[i - 1][0]); return Z[i].map((x, k) => Z[i - 1][k] + (x - Z[i - 1][k]) * u); } return Z[5];
  }
  const M = { by: 0, bx: 90, ancres: [[0, 720]], iles: [], ech: 1.18, zoom: 1, voile: 0, canot: 1, long: 260, tx: 120 }; // ce que l'écran demande
  const A = { ech: 1.18, zoom: 1, voile: 0, canot: 0, vi: 1, vo: 0, voix: 0, ent: 0, long: 260 }; // valeurs animées
  let cv, gl, g2, U = {}, lu, img, vue, canot, dpr = 1.5, W = 0, H = 0, haut = 0, t = 0, der = 0, avant = 0, sale = true, bouge = 0, lent = [], T0 = [0, 0, 9, 0], cleL = '', nuit = 0, entree = 0, prete = false, encoche = 0, fondu = -1e5, couleur = '';
  const vus = new Map(), rel = new Map(), doux = matchMedia('(prefers-reduced-motion: reduce)');
  const minutes = (y) => { const a = M.ancres; if (y <= a[0][0]) return a[0][1]; for (let i = 1; i < a.length; i++) if (y <= a[i][0]) return a[i - 1][1] + (a[i][1] - a[i - 1][1]) * (y - a[i - 1][0]) / (a[i][0] - a[i - 1][0] || 1); return a[a.length - 1][1]; };
  function lumiere(s) { const o = new Uint8Array(64 * 16), q = (x) => Math.max(0, Math.min(255, x * 255)); for (let j = 0; j < 64; j++) { const c = teinte(minutes((j + .5) / 64 * H + s)), k = j * 16; [c[1], c[2], c[3], 1, c[4], c[5], c[6], 1, c[7], c[8], c[9], c[10], c[11], c[12], c[13], c[14]].forEach((x, i) => { o[k + i] = q(x); }); } return o; }
  function tex(unite, f) { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, x); f(); return x; }
  const par = (a, b, w) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, a); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, b); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); };
  function monte() {
    const sh = (ty, s) => { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('liaison'); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = {}; for (const n of ['R', 'Q', 'T', 'S', 'DR', 'VI', 'ZO', 'BE', 'VO', 'VL', 'LO', 'TX', 'HA', 'B', 'TP', 'LU', 'IL', 'BR', 'I', 'J']) U[n] = gl.getUniformLocation(p, n);
    const br = new Uint8Array(65536); let z = 7; for (let i = 0; i < 65536; i++) { z = (z * 1664525 + 1013904223) >>> 0; br[i] = z >>> 24; }
    tex(2, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, br); par(gl.LINEAR, gl.LINEAR, gl.REPEAT); });
    tex(1, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); par(gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); if (img.complete && img.naturalWidth) atlas(); });
    lu = tex(0, () => par(gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE)); cleL = '';
    gl.uniform1i(U.LU, 0); gl.uniform1i(U.IL, 1); gl.uniform1i(U.BR, 2);
  }
  function atlas() { if (gl) { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else if (g2) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 2048; c.height = 1024; x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, 2048, 1024), q = d.data, n = 2048 * 512 * 4; for (let i = 0; i < n; i += 4) q[i + 3] = Math.max(0, Math.min(255, (q[n + i] - 118) * 18)); x.putImageData(d, 0, 0); img = c; } prete = true; sale = true; }
  // si iOS peint quand même sa barre d'état, elle prend la couleur de l'eau juste dessous
  function fond() {
    const n = cv.width, px = new Uint8Array(n * 4); gl.readPixels(0, Math.max(0, cv.height - 1 - Math.round((encoche || 4) * cv.width / W)), n, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const m = [0, 0, 0]; for (let i = 0; i < n * 4; i += 4) for (let k = 0; k < 3; k++) m[k] += px[i + k]; const c = `rgb(${m.map(x => Math.round(x / n)).join(',')})`;
    if (c !== couleur) { couleur = c; document.documentElement.style.backgroundColor = c; document.querySelector('meta[name=theme-color]').content = c; }
  }
  function taille() { W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; encoche = parseFloat(getComputedStyle(document.querySelector('header')).paddingTop) - 14 || 0; const d = Math.min(devicePixelRatio || 1, dpr); cv.width = Math.round(W * d); cv.height = Math.round(H * d); haut = vue.getBoundingClientRect().top; cleL = ''; sale = true; }
  function image(ts) {
    requestAnimationFrame(image); if (document.hidden) { avant = 0; return; }
    const r = doux.matches, actif = ts < bouge || A.vo > .02 || T0[2] < 1.6; if (r && !sale) return; if (!r && !actif && ts - avant < 30) return;
    const dt = avant ? Math.min(.1, (ts - avant) / 1000) : .016; if (actif && avant) { lent.push(ts - avant); if (lent.length > 50) { const m = lent.sort((a, b) => a - b)[25]; lent = []; if (m > 26 && dpr > .75) { dpr = dpr > 1 ? 1 : .75; taille(); } } } avant = ts; sale = false;
    const k = r ? 1 : 1 - Math.exp(-dt * 5.5); for (const x of ['ech', 'zoom', 'voile', 'canot', 'long']) A[x] += (M[x] - A[x]) * k;
    A.vi += (1 - A.vi) * (1 - Math.exp(-dt * .9)); A.vo += (A.voix - A.vo) * (1 - Math.exp(-dt * 9)); if (!r) { t += dt; der += dt * 13 * A.vi; } T0[2] += dt;
    if (entree) { const u = r ? 1 : Math.min(1, (ts - entree) / 1900); A.ent = 300 * Math.pow(1 - u, 3); if (u === 1) entree = 0; }
    const s = vue.scrollTop - haut, bs = M.by - s + A.ent, c0 = teinte(minutes(Math.max(0, Math.min(H, bs)) + s)); nuit = c0[14];
    const bob = r ? 0 : Math.sin(t * .9) * 1.4, rot = r ? 0 : Math.sin(t * .62) * 1.1;
    canot.style.transform = `translate(${M.bx}px,${M.by + A.ent + bob}px) translate(-50%,-50%) rotate(${rot.toFixed(3)}deg) scale(${(A.ech / 1.18).toFixed(4)})`; canot.style.opacity = A.canot.toFixed(3);
    const f = `brightness(${(.34 + .66 * Math.min(1, (c0[11] + c0[12]) / 2 + nuit * .16)).toFixed(3)})`; if (canot._f !== f) { canot._f = f; vue.style.setProperty('--clair', f.slice(11, -1)); }
    for (const k of rel.keys()) if (!M.iles.some(i => i.cle === k)) rel.delete(k);
    const vis = M.iles.map(i => { const c = i.y - M.by, o = rel.get(i.cle) ?? c, n = r || Math.abs(c - o) < .3 ? c : o + (c - o) * k; if (n !== c) bouge = Math.max(bouge, ts + 60); rel.set(i.cle, n); return { ...i, ys: n + M.by - s }; }).filter(i => i.ys > -i.r * 1.8 && i.ys < H + i.r * 1.8).slice(0, 8), I = new Float32Array(32), J = new Float32Array(16);
    vis.forEach((i, n) => { if (!vus.has(i.cle) && prete) vus.set(i.cle, ts + n * 90); const u = r ? 1 : Math.max(0, Math.min(1, (ts - (vus.get(i.cle) ?? ts)) / 1100)); I.set([i.x, i.ys, i.r, i.k], n * 4); J.set([1 - Math.pow(1 - u, 3), i.k < 0 ? 0 : 1], n * 2); if (u < 1) bouge = Math.max(bouge, ts + 60); });
    if (gl) {
      if (gl.isContextLost()) return; gl.viewport(0, 0, cv.width, cv.height);
      const cl = s.toFixed(0) + M.ancres.length + M.ancres[0].join() + minutes(s + H / 2) + H; if (cl !== cleL) { cleL = cl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, lu); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 4, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, lumiere(s)); }
      const v = (n, x) => gl.uniform1f(U[n], x); gl.uniform2f(U.R, cv.width, cv.height); v('Q', cv.width / W); v('T', t + 40); v('S', s); v('DR', der); v('VI', A.vi); v('ZO', A.zoom); v('BE', A.ech); v('VO', A.vo); v('VL', A.voile); v('LO', A.long); v('TX', M.tx); v('HA', encoche);
      gl.uniform3f(U.B, M.bx, bs, A.canot); gl.uniform4f(U.TP, T0[0], T0[1] - s, T0[2], T0[2] < 1.6 && !r ? T0[3] * (1 - T0[2] / 1.6) : 0); gl.uniform4fv(U.I, I); gl.uniform2fv(U.J, J); gl.drawArrays(gl.TRIANGLES, 0, 3); if (ts - fondu > (actif && couleur ? 1e9 : 4000)) { fondu = ts; fond(); }
    } else if (g2) { // sans WebGL : dégradé, îles découpées, sillage simple
      const d = cv.width / W, G = g2.createLinearGradient(0, 0, 0, H), L = lumiere(s); for (let j = 0; j < 64; j += 7) { const q = j * 16, o = (n) => Math.round(L[q + n] * .45 + L[q + 4 + n] * .55); G.addColorStop((j + .5) / 64, `rgb(${o(0)},${o(1)},${o(2)})`); }
      g2.setTransform(d, 0, 0, d, 0, 0); g2.fillStyle = G; g2.fillRect(0, 0, W, H);
      for (const i of vis) if (i.k >= 0 && prete) { g2.globalAlpha = Math.max(0, Math.min(1, (i.ys - 60 - encoche) / 85, (H - 50 - i.ys) / 60)); g2.drawImage(img, i.k * 512, 0, 512, 512, i.x - i.r * 1.75, i.ys - i.r * 1.75, i.r * 3.5, i.r * 3.5); g2.globalAlpha = 1; }
      g2.globalAlpha = .5 * A.canot; g2.strokeStyle = '#eef7f8'; g2.lineWidth = 2; g2.beginPath(); for (const x of [-1, 1]) { g2.moveTo(M.bx + x * 5, bs - 60 * A.ech); g2.lineTo(M.bx + x * 60, bs + 200 * A.ech); } g2.moveTo(M.bx, bs + 66 * A.ech); g2.lineTo(M.bx, bs + 66 * A.ech + A.long); g2.stroke(); g2.globalAlpha = 1;
      if (A.voile > .01) { g2.fillStyle = `rgba(2,16,28,${A.voile * .7})`; g2.fillRect(0, 0, W, H); }
    }
  }
  return {
    M, teinte,
    lance(c, v, b) {
      cv = c; vue = v; canot = b; img = new Image();
      try { if (/sans-gl/.test(location.search)) throw 0; gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (gl) monte(); } catch (e) { console.warn('eau simplifiée', e); if (gl) { const n = cv.cloneNode(); cv.replaceWith(n); cv = n; } gl = null; }
      if (!gl) g2 = cv.getContext('2d');
      cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { monte(); taille(); });
      vue.addEventListener('scroll', () => { sale = true; bouge = performance.now() + 250; }, { passive: true }); addEventListener('resize', taille); taille(); requestAnimationFrame(image);
    },
    temps(jour) { jour0 = Date.parse(jour); decal = -new Date(jour + 'T12:00').getTimezoneOffset() / 60; },
    maj() { haut = vue.getBoundingClientRect().top; cleL = ''; sale = true; bouge = performance.now() + 900; if (doux.matches) for (const x of ['ech', 'zoom', 'voile', 'canot', 'long']) A[x] = M[x]; },
    entre() { if (!doux.matches) { entree = performance.now(); A.ent = 300; A.canot = 1; } },
    elan() { A.vi = 1.9; bouge = performance.now() + 1500; },
    touche(x, y, f = 1) { T0 = [x, y - haut + vue.scrollTop, 0, f]; },
    voix(n) { A.voix = n; }, montre(cle) { return minutes(cle); },
  };
})();
