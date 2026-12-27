// WebGL2: one shader for all picture effects, one per built-in scene.
const VERT = `#version 300 es
out vec2 p; void main(){ vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2); p=vec2(v.x,1.-v.y); gl_Position=vec4(v*2.-1.,0,1); }`;
const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }`;

const FX = `#version 300 es
precision highp float; in vec2 p; out vec4 o;
uniform sampler2D uA,uB,uMask; uniform float uMix,uT,uHasMask,uFlip,uPixel; uniform vec4 uRect; uniform vec2 uRes; uniform vec3 uBg;
uniform vec3 uWaves,uSway,uHaze; uniform vec4 uRip[12]; uniform float uRipple; uniform vec3 uCam; uniform vec2 uGlitch,uScan,uVig; uniform float uChroma,uGrain,uLight,uHue;
uniform vec4 uFog; uniform float uFogT; uniform vec4 uCrop;
${NOISE}
vec3 pic(vec2 uv){ uv=clamp(uv,uCrop.xy+.0005,uCrop.zw-.0005); vec3 a=texture(uA,uv).rgb; return uMix>0.?mix(a,texture(uB,uv).rgb,uMix):a; }
void main(){
  vec2 q=p; float asp=uRes.x/uRes.y;
  if(uScan.y>0.){ vec2 c=q-.5; q=.5+c*(1.+uScan.y*.35*dot(c,c)); }
  float edge=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?0.:1.;
  if(uPixel>0.){ vec2 g=uRes/uPixel; q=(floor(q*g)+.5)/g; }
  q=.5+(q-.5)/uCam.z+uCam.xy;
  vec2 uv=(q-uRect.xy)/uRect.zw; if(uFlip>.5) uv.x=1.-uv.x;
  float inside=step(uCrop.x-.0001,uv.x)*step(uCrop.y-.0001,uv.y)*step(uv.x,uCrop.z+.0001)*step(uv.y,uCrop.w+.0001);
  float m=uHasMask>.5?texture(uMask,clamp(uv,0.,1.)).r:1.;
  vec2 d=vec2(0);
  if(uWaves.x>0.){ float k=22./uWaves.y,t=uWaves.z; d+=m*uWaves.x*.012*vec2(sin(uv.y*k*1.7+t*1.3)+.5*sin(uv.y*k*3.1-t*2.1+uv.x*k),.6*sin(uv.x*k+t*1.7)+.4*sin((uv.x+uv.y)*k*1.9-t)); }
  if(uSway.x>0.){ float k=5./uSway.y,t=uSway.z; float g=vn(vec2(uv.x*k-t*.5,uv.y*k*.6)); d.x+=m*uSway.x*.022*(sin(t*1.2+uv.x*k+g*4.)+.4*sin(t*2.7+uv.y*k*2.)); d.y+=m*uSway.x*.005*sin(t*1.7+uv.x*k*2.); }
  if(uHaze.x>0.){ float k=26./uHaze.y,t=uHaze.z; d+=m*uHaze.x*.014*(vec2(fbm(vec2(uv.x*k,uv.y*k*.6+t*1.6)),fbm(vec2(uv.x*k+9.,uv.y*k*.6+t*1.4)))-.48); }
  if(uRipple>0.) for(int i=0;i<12;i++){ vec4 r=uRip[i]; if(r.w<=0.) continue; vec2 v=(p-r.xy)*vec2(asp,1.); float l=length(v),w=l-r.z*.42; float s=exp(-w*w*420.)*sin(w*70.)*r.w*exp(-r.z*1.9); d+=uRipple*.02*s*v/max(l,.001)/vec2(asp,1.); }
  if(uGlitch.x>0.){ float t=floor(uT*14.),n=h21(vec2(t,3.)); if(n<uGlitch.y){ float b=floor(uv.y*(8.+30.*h21(vec2(t,7.)))); d.x+=(h21(vec2(b,t))-.5)*.14*uGlitch.x*step(.6,h21(vec2(b,t+2.))); } }
  uv+=d; vec3 c;
  float ch=uChroma*.012; if(uGlitch.x>0.&&h21(vec2(floor(uT*14.),3.))<uGlitch.y) ch+=uGlitch.x*.012;
  if(ch>0.){ vec2 e=(uv-.5)*ch*2.+vec2(ch*.25,0); c=vec3(pic(uv+e).r,pic(uv).g,pic(uv-e).b); } else c=pic(uv);
  if(uHue!=0.){ float a=uHue; vec3 k=vec3(.57735); c=c*cos(a)+cross(k,c)*sin(a)+k*dot(k,c)*(1.-cos(a)); }
  c*=1.+uLight;
  c=mix(uBg,c,inside);
  if(uFog.w>0.){ vec2 f=vec2(p.x*asp,p.y)*1.7; float n=fbm(f+vec2(uFogT*.06,0)+.4*fbm(f*1.3-vec2(uFogT*.04,uFogT*.02))); c=mix(c,uFog.rgb,clamp(uFog.w*m*smoothstep(.3,.85,n)*(.45+.75*p.y),0.,1.)); }
  if(uScan.x>0.){ c*=1.-uScan.x*.45*(.5+.5*sin(q.y*uRes.y*1.6)); c*=1.-uScan.x*.12*mod(gl_FragCoord.x,3.)/2.; }
  if(uGrain>0.) c+=(h21(gl_FragCoord.xy*.37+fract(uT)*91.7)-.5)*uGrain*.28;
  if(uVig.x>0.){ float v=length((p-.5)*vec2(1.,.92))*1.42; c*=1.-uVig.x*smoothstep(1.-uVig.y,1.05,v); }
  o=vec4(c*edge,1.);
}`;

const HEAD = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform vec2 uRes; uniform float uT,uBass,uMid,uHigh; uniform vec3 c1,c2,c3; ${NOISE}
#define ASP (uRes.x/uRes.y)
`;
const SCENE_SRC = {
  aurora: `void main(){ vec2 u=vec2(p.x*ASP,p.y); vec3 c=mix(c3*.6,c3*1.6+vec3(.01,.02,.05),p.y);
    vec2 sg=floor(vec2(u.x,p.y)*140.); float s=h21(sg); if(s>.985) c+=vec3(.75)*pow(h21(sg+3.),3.)*(.6+.4*sin(uT*2.+s*900.))*smoothstep(.95,.2,p.y)*smoothstep(.5,.0,length(fract(vec2(u.x,p.y)*140.)-.5));
    for(int i=0;i<4;i++){ float f=float(i); float x=u.x*(.9+f*.22)+f*3.7; float base=.62-.1*f+.13*fbm(vec2(x*1.1+uT*.05,uT*.04+f))-.06*sin(x*1.3+uT*.12);
      float fold=fbm(vec2(x*5.+uT*.18,f*7.+uT*.06)); float y=base-p.y; float up=smoothstep(0.,.018,y)*exp(-y*(4.6-1.5*uBass)); float rays=.45+.85*pow(fold,1.6);
      c+=mix(c1,c2,clamp(y*2.7,0.,1.))*up*rays*(.62-.1*f)*(1.+1.3*uBass); }
    float hill=.86-.09*fbm(vec2(u.x*1.6,2.))-.025*fbm(vec2(u.x*9.,5.)); c=mix(c,c3*.22,smoothstep(hill,hill+.003,p.y)); o=vec4(c,1); }`,
  ocean: `float wv(vec2 q){ float h=0.,a=.5; for(int i=0;i<5;i++){ h+=a*(1.-abs(sin(q.x+vn(q*.7)*1.8+uT*(.6+float(i)*.13)))); q=mat2(1.5,1.1,-1.1,1.5)*q+1.7; a*=.52; } return h; }
    void main(){ float hz=.46; vec2 mo=vec2(.5*ASP,.25); vec2 u=vec2(p.x*ASP,p.y); vec3 sky=mix(c3*.5,c3*1.7,pow(p.y/hz,2.)); float d=length(u-mo);
      sky+=c2*(smoothstep(.066,.062,d)*(.8+.2*fbm(u*24.))+.3*exp(-d*5.5)*(1.+uBass)); float cl=fbm(vec2(u.x*1.6+uT*.015,p.y*7.)); sky=mix(sky,c3*1.9+c2*.12*exp(-d*3.),smoothstep(.5,.85,cl)*.65);
      vec3 c=sky; if(p.y>hz){ float z=1./(p.y-hz+.012); vec2 w=vec2((p.x-.5)*ASP*z*.75,z*.75); float e=.06; float h=wv(w),hx=wv(w+vec2(e,0)),hy=wv(w+vec2(0,e)); vec2 n=vec2(h-hx,h-hy)/e; float fade=exp(-z*.02);
        c=mix(c3*1.1,c1,smoothstep(hz,1.,p.y)); c*=.55+.65*h; float gl=exp(-pow((p.x-.5)*ASP+n.x*.13*fade,2.)*(22.-10.*(p.y-hz)));
        c+=c2*gl*pow(clamp(h*.95+n.y*.12,0.,1.),2.6)*(1.1+1.4*uBass); c=mix(c,c3*1.7+c2*.12*exp(-abs(p.x-.5)*6.),exp(-(p.y-hz)*38.)); }
      o=vec4(c,1); }`,
  grid: `void main(){ float hz=.56; vec2 u=vec2((p.x-.5)*ASP,p.y); vec3 c=mix(c3*.35,c3*1.5+c1*.14,pow(p.y/hz,2.5));
      vec2 sg=floor(vec2(u.x,p.y)*120.); if(h21(sg)>.988&&p.y<hz) c+=.7*h21(sg+1.)*smoothstep(.5,.1,length(fract(vec2(u.x,p.y)*120.)-.5));
      vec2 s=u-vec2(0,.37); float r=length(s),R=.21+.012*uBass; float cut=step(.0,s.y+.02)*step(.5+.42*(s.y/R),fract(s.y*34.-uT*.25)); cut=1.-step(.5,fract(s.y*30.))*smoothstep(-.05,.2,s.y)*1.;
      if(p.y<hz){ c=mix(c,mix(c2,c1,smoothstep(-R,R,s.y)),smoothstep(R,R-.003,r)*cut); c+=c1*.35*exp(-max(r-R,0.)*7.)*(1.+uBass);
        float m=hz-.02-.13*fbm(vec2(u.x*3.+4.,1.))*smoothstep(.12,.75,abs(u.x)); if(p.y>m){ c=mix(c3*.25,c3*.7+c1*.1,(p.y-m)*7.); c+=c1*.9*smoothstep(.004,.0,p.y-m); } }
      else { float z=.16/(p.y-hz+.0015); vec2 g=vec2(u.x*z*3.2,z*1.7+uT*.9); vec2 f=abs(fract(g)-.5); vec2 w=fwidth(g)*1.1; float l=max(smoothstep(.5-w.x-.018,.5,f.x),smoothstep(.5-w.y-.018,.5,f.y)); float fade=exp(-z*.11);
        c=c3*.25+c1*.22*exp(-(p.y-hz)*15.); c+=c1*l*fade*(1.1+1.6*uBass); c+=c1*.35*fade*pow(max(f.x,f.y)*2.,9.); }
      c+=c1*.45*exp(-abs(p.y-hz)*85.); o=vec4(c,1); }`,
  silk: `void main(){ vec2 u=vec2(p.x*ASP,p.y)*1.25; float t=uT*.09; vec2 q=vec2(fbm(u+t),fbm(u+vec2(5.2,1.3)-t)); vec2 r=vec2(fbm(u+2.6*q+vec2(1.7,9.2)+t*1.4),fbm(u+2.6*q+vec2(8.3,2.8)-t*1.1)); float f=fbm(u+(2.7+uBass*.7)*r);
      float e=.004; float fx=fbm(u+vec2(e,0)+(2.7+uBass*.7)*r)-f; float fy=fbm(u+vec2(0,e)+(2.7+uBass*.7)*r)-f; vec3 n=normalize(vec3(-fx/e*.5,-fy/e*.5,1.)); float li=clamp(dot(n,normalize(vec3(-.5,-.6,.75))),0.,1.);
      vec3 c=mix(c2,c1,smoothstep(.25,.72,f+.25*(r.x-.5))); c=mix(c,c2*.35,smoothstep(.62,.25,r.y)*.7); c*=.42+.78*li; c+=c3*pow(li,14.)*(.42+.5*uHigh); o=vec4(c,1); }`,
  warp: `void main(){ vec2 u=(p-.5)*vec2(ASP,1.); vec3 c=c3*(1.2-length(u)*.6); float a=atan(u.y,u.x),r=length(u); c+=mix(c3,c2,.35)*.35*pow(fbm(vec2(a*1.6+3.,r*2.-uT*.15)),2.)*exp(-r*1.4)*(1.+uBass*2.);
      for(int i=0;i<5;i++){ float f=float(i),n=70.+f*46.; float k=floor((a/6.28318+.5)*n); float h=h21(vec2(k,f)); float z=fract(h*7.3-uT*(.1+.09*h)*(1.+.06*f)); float pr=(.02+.05*h)/max(z,.02)*(.6+.4*f*.4); float len=.02+.13*(1.-z)*(1.+uBass*1.6);
        float ac=abs(fract((a/6.28318+.5)*n)-.5)/n*6.28318*r; float w=.0009+.0016*(1.-z); float s=smoothstep(w,0.,ac)*smoothstep(pr-len*pr,pr,r)*smoothstep(pr+.004,pr,r); c+=mix(c2,c1,1.-z)*s*(1.-z)*(1.5+uBass)*step(.35,h21(vec2(k,f+9.))); }
      o=vec4(c,1); }`,
  rainglass: `vec3 city(vec2 u){ vec3 c=mix(c3*1.5,c3*.5,u.y); for(int i=0;i<26;i++){ float f=float(i); vec2 b=vec2(h21(vec2(f,1.))*ASP,.32+.6*h21(vec2(f,2.))); float s=.028+.055*h21(vec2(f,3.)); float d=length(u-b); float k=smoothstep(s,s*.72,d)*(.32+.14*smoothstep(s*.6,s,d)); c+=mix(c1,c2,step(.6,h21(vec2(f,4.))))*k*(.45+.55*h21(vec2(f,5.)))*(.85+.15*sin(uT*.7+f)+uBass*.6); } return c; }
      vec3 drops(vec2 u,float t){ vec2 a=vec2(6.,1.); vec2 g=u*a; float cx=floor(g.x); g.y+=-t*.22-h21(vec2(cx,8.)); vec2 id=floor(g); vec2 st=fract(g)-vec2(.5,0); float n=h21(id); float x=(n-.5)*.7; float wob=sin(u.y*24.+n*9.)*.09; x+=wob*(.45-abs(x)); float tt=fract(t*.32+n); float y=(smoothstep(0.,.85,tt)*smoothstep(1.,.85,tt)-.5)*.86+.5; y=1.-y; vec2 d=(st-vec2(x,1.-y))/a.yx/vec2(1.,1.); d=(st-vec2(x,1.-y))*vec2(1./6.,1.); float m=smoothstep(.028,.012,length(d)); float tr=smoothstep(.02,.0,abs(d.x))*smoothstep(.0,.03,-d.y)*smoothstep(.42,.0,-d.y); vec2 fd=vec2(d.x,(fract(u.y*24.)-.5)/24.); float m2=smoothstep(.0085,.003,length(fd))*tr; return vec3(d*m*9.+fd*m2*14.,max(m,m2)+tr*.18); }
      void main(){ vec2 u=vec2(p.x*ASP,p.y); vec3 a=drops(u,uT*.6),b=drops(u*1.7+3.3,uT*.52); vec2 cell=floor(u*48.); vec2 sp=fract(u*48.)-.5; float hn=h21(cell); float sd=smoothstep(.3*fract(hn*7.),.02,length(sp-(vec2(hn,fract(hn*31.))-.5)*.5))*step(.62,hn)*(.5+.5*sin(uT*.2+hn*40.)); vec2 of=a.xy+b.xy*.6+sp*sd*.24; float cov=clamp(a.z+b.z+sd,0.,1.);
      vec3 blurc=city(u)*.8+c3*.12; vec3 sharp=city(u-of*1.25)*1.35; vec3 c=mix(blurc,sharp,cov); c+=.16*smoothstep(.75,1.,cov)*vec3(1.)*clamp(-of.y*2.,0.,1.); o=vec4(c*(1.-.35*length(p-.5)),1); }`,
};

function program(gl, frag) {
  const pr = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
    gl.attachShader(pr, s);
  }
  gl.linkProgram(pr); gl.useProgram(pr);
  const loc = {}, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(pr, i).name; loc[nm.replace('[0]', '')] = gl.getUniformLocation(pr, nm); }
  return loc;
}
export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const context = (c, extra) => {
  const gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', ...extra });
  if (!gl) throw new Error('This graphics driver does not offer WebGL 2.');
  return gl;
};
const free = gl => gl.getExtension('WEBGL_lose_context')?.loseContext();

export class SceneGL {
  constructor(id) {
    this.canvas = document.createElement('canvas');
    this.gl = context(this.canvas, { preserveDrawingBuffer: true });
    this.u = program(this.gl, HEAD + SCENE_SRC[id]); this.t = 40;
  }
  draw(w, h, dt, s, audio) {
    const { gl, u, canvas } = this; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    this.t += dt * (s.speed ?? 1); const k = s.react ?? 0;
    gl.viewport(0, 0, w, h); gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uT, this.t);
    gl.uniform1f(u.uBass, audio.bass * k); gl.uniform1f(u.uMid, audio.mid * k); gl.uniform1f(u.uHigh, audio.high * k);
    for (const c of ['c1', 'c2', 'c3']) gl.uniform3fv(u[c], rgb(s[c]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  destroy() { free(this.gl); }
}

export class PictureGL {
  constructor() {
    this.canvas = document.createElement('canvas'); this.gl = context(this.canvas, {}); this.u = program(this.gl, FX);
    const gl = this.gl; this.tex = [0, 1, 2].map(i => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return t;
    });
    gl.uniform1i(this.u.uA, 0); gl.uniform1i(this.u.uB, 1); gl.uniform1i(this.u.uMask, 2);
    this.max = gl.getParameter(gl.MAX_TEXTURE_SIZE); this.still = null;
  }
  upload(unit, el) {
    const { gl } = this; gl.activeTexture(gl.TEXTURE0 + unit);
    const w = el.videoWidth || el.naturalWidth || el.width, h = el.videoHeight || el.naturalHeight || el.height;
    if (Math.max(w, h) > this.max) { // larger than the card allows: shrink once
      const k = this.max / Math.max(w, h), c = new OffscreenCanvas(w * k | 0, h * k | 0); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); el = c;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
  }
  setMask(img) { if (img) this.upload(2, img); this.gl.uniform1f(this.u.uHasMask, img ? 1 : 0); }
  draw(w, h, v) {
    const { gl, u, canvas } = this; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    for (const [k, val] of Object.entries(v)) {
      const l = u[k]; if (l == null) continue;
      if (typeof val === 'number') gl.uniform1f(l, val); else if (k === 'uRip') gl.uniform4fv(l, val); else gl['uniform' + val.length + 'fv'](l, val);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  destroy() { free(this.gl); }
}
