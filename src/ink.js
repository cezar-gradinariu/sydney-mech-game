// The brush-and-paper look: palette, wash shader, sea, sky and the final outline pass.
import * as T from 'three';
import { $, V, clamp, lerp, sm } from './core.js';
import { G, sd } from './geography.js';
import { MAP } from './maps.js';
import { BLIND } from './balance.js';

/* ---------- ink renderer ---------- */
const R = new T.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
const lin = T.LinearSRGBColorSpace;
R.outputColorSpace = lin;
T.ColorManagement.enabled = false;
const C = h => new T.Color(h),
  PAPER = C('#f5f5f4'),
  INK = C('#161616'),
  GREY = C('#8a8a8a'),
  PINK = C('#e06a90'),
  GRN = C('#4c7a58'),
  BLUE = C('#5f86a8'),
  OCHRE = C('#b98d55'),
  FLAME = C('#e2932f'),
  // the sun and its light, and desert sand
  SUN = C('#e6b440'),
  SAND = C('#d9ac58'),
  VIOLET = C('#8f7cb8'),
  // the workshop: rust, warning red and a welder's arc
  RUST = C('#a4532b'),
  SIGNAL = C('#c2392b'),
  ARC = C('#a9d6ff'),
  WHITE = C('#fdfdfd');
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(62, 1, 0.6, 9000);
const lt = new Uint8Array(G.n * G.n * 4);
for (let i = 0; i < G.n * G.n; i++) {
  lt[i * 4] = clamp((G.sd[i] / 400) * 255 + 127.5, 0, 255);
  lt[i * 4 + 1] = G.gr[i] * 255;
  lt[i * 4 + 2] = G.mud[i] * 255;
  lt[i * 4 + 3] = 255;
}
const landT = new T.DataTexture(lt, G.n, G.n);
landT.magFilter = landT.minFilter = T.LinearFilter;
landT.needsUpdate = true;
const U = {
  uT: { value: 0 },
  uSun: { value: V(-0.83, 0.2, -0.5).normalize() },
  uLand: { value: landT },
  uG: { value: new T.Vector4(G.x0, G.z0, G.w, G.h) },
  uGull: { value: V(0, 0, 0) },
  cP: { value: PAPER },
  cI: { value: INK },
  cK: { value: SUN },
  cG: { value: GRN },
  cB: { value: BLUE },
  cM: { value: C('#7d6443') },
  cR: { value: RUST },
  // seeing: see weather.js. uView is 0 plain, 1 night vision, 2 thermal
  uNight: { value: 0 },
  uView: { value: 0 },
  uRain: { value: 0 },
  uMurk: { value: 0 },
  uFar: { value: 2500 },
  uDark: { value: 230 },
  // shut down by heat: 1 is blind
  uBlind: { value: 0 },
  uSnow: { value: MAP.snow || 1e4 },
  // the mech bay: 1 while you're in it, and where a welder's arc is, and how bright
  uHold: { value: 0 },
  // its light: how far up it is, the colour of the lamps, and of the haze
  uDim: { value: 1 },
  uLamp: { value: C('#ffffff') },
  uHaze: { value: C('#5c6169') },
  uArc: { value: new T.Vector4(0, 5, 0, 0) },
};
const NOISE = `
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}`;
const HEAD =
  `uniform float uT;uniform float uSnow,uMurk,uFar,uView;uniform vec3 uSun,uGull,cP,cI,cK,cG,cB,cM,cR;uniform sampler2D uLand;uniform vec4 uG;
vec4 land(vec2 p){return texture2D(uLand,(p-uG.xy)/uG.zw);}` + NOISE;
const FADE = `vec3 fade(vec3 c,float d,float y){float f=1.-exp(-pow(d/uFar,1.7));f=max(f,(1.-exp(-d/min(1500.,uFar*1.4)))*.55*(1.-smoothstep(0.,60.,y)));return mix(c,cP,min(f,.985));}`;
// mode 0 wash, 1 building, 2 opera sail, 3 city ground, 4 glass, 5 dry-brush ring, 6 wild ground, 7 riveted plate,
// 8 hazard stripes, 9 deck
// hold: it stands in the dark of the mech bay, lit only near the lamps
const ink = (o = {}) => {
  const m = new T.ShaderMaterial({
    side: o.two ? T.DoubleSide : T.FrontSide,
    blending: T.NoBlending,
    vertexColors: !!o.vc,
    uniforms: {
      ...U,
      uCol: { value: o.c || GREY },
      uId: { value: o.id || 0 },
      uLo: { value: o.lo ?? 0.2 },
      uHi: { value: o.hi ?? 0.8 },
      uInk: { value: o.ink ?? 0.3 },
      uMist: { value: o.mist || 0 },
      // how bright it is in thermal sight
      uHot: { value: o.hot || 0 },
    },
    defines: {
      MODE: o.mode || 0,
      ...(o.soft ? { SOFT: 1 } : {}),
      ...(o.local ? { LOCAL: 1 } : {}),
      ...(o.flat ? { FLAT: 1 } : {}),
      ...(o.hold ? { HOLD: 1 } : {}),
      ...(o.leafy ? { LEAFY: 1 } : {}),
      // smoke you can see through: thin at the edge, and thinner and greyer the bigger the puff has grown
      ...(o.wisp ? { WISP: 1 } : {}),
    },
    vertexShader: `varying vec3 vW,vN,vC,vO,vM;varying vec2 vU;varying float vS;uniform vec3 uCol;
 void main(){vec4 p=vec4(position,1.);vec3 n=normal;vC=uCol;
 #ifdef USE_COLOR
 vC=color;
 #endif
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;mat3 im=mat3(instanceMatrix);n=im*(n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
 #endif
 #ifdef WISP
 vS=length(instanceMatrix[0].xyz);
 #endif
 #ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
 #endif
 vec4 w=modelMatrix*p;vW=w.xyz;vN=mat3(modelMatrix)*n;vU=uv;vM=normal;vO=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:
      HEAD +
      FADE +
      `varying vec3 vW,vN,vC,vO,vM;varying vec2 vU;varying float vS;uniform float uId,uLo,uHi,uInk,uMist,uHot;uniform vec4 uArc;uniform vec3 uLamp,uHaze;uniform float uDim;
 float stroke(float x,float w){float f=fwidth(x);float a=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+f*1.2+.01,a))*(1.-smoothstep(.25,.6,f));}
 void main(){
 #ifdef FLAT
 vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));
 #else
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
 #endif
 float d=distance(cameraPosition,vW);float n=fb(vW.xz*.045+vW.y*vec2(.05,.03));
 #ifdef LEAFY
 // tufts: ragged at the edge, dabbed inside. Far away they would only shimmer
 float near=1.-smoothstep(120.,420.,d),tu=ns(vW.xz*1.15+vW.y*vec2(.9,.6))*.6+ns(vW.zy*2.3+vW.x*.8)*.4,rim=1.-abs(dot(N,(cameraPosition-vW)/d));
 if(rim+(tu-.5)*1.7*near>.9)discard;
 N=normalize(N+(tu-.5)*1.1*near*vec3(.6,1.,.5));
 #endif
 #ifdef WISP
 float old=smoothstep(.2,1.5,vS),face=abs(dot(N,(cameraPosition-vW)/d));
 if(face*mix(1.5,.62,old)+(ns(vW.xz*1.6+vW.y*vec2(1.3,.8))-.5)*.8<.12+h2(floor(gl_FragCoord.xy))*.75)discard;
 #endif
 float l=dot(N,uSun)*.42+N.y*.22+.5;float sh=1.-smoothstep(.28,.82,l+(n-.5)*.42);
 float dn=mix(uLo,uHi,sh);vec3 c=vC;
 #ifdef WISP
 c=mix(c,vec3(.6,.55,.42),old*.5);
 #endif
 #ifdef LEAFY
 dn+=(smoothstep(.45,.62,tu)-.5)*.3*near;
 #endif
 #if MODE==1
  #ifdef LOCAL
  vec3 aw=vO,an=abs(vM);float s=an.y>.6?0.:1.,u=an.x>an.z?aw.z:aw.x;float hy=aw.y;
  float dry=smoothstep(.3,.62,ns(vec2(u*.12,hy*.35)));dn+=s*dry*(stroke(hy/4.2,.1)*.34+stroke(u/5.,.07)*.26);
  #else
  vec2 q=vec2(dot(vW.xz,vec2(.98,.2)),dot(vW.xz,vec2(-.2,.98)));float s=abs(N.y)>.5?0.:1.;float u=abs(dot(N.xz,vec2(.98,.2)))>.7?q.y:q.x;
  float dry=smoothstep(.3,.62,ns(vec2(u*.12,vW.y*.35)));
  dn+=s*dry*(stroke(vW.y/4.2,.1)*.34+stroke(u/5.,.07)*.26);
  #endif
 #elif MODE==2
  dn+=stroke(vU.x*13.,.045)*.22*smoothstep(.02,.3,vU.y)+stroke(vU.y*16.,.03)*.07;
  c=mix(c,cK,smoothstep(.45,1.,l)*.32*smoothstep(.35,.75,n+.15));
 #elif MODE==3
  vec4 L=land(vW.xz);float g=smoothstep(.3,.7,L.g+(n-.5)*.5);
  c=mix(vC,cG,g);dn=mix(.16,.5,g)+(n-.5)*.38;
  vec2 r=vec2(dot(vW.xz,vec2(.98,.2)),dot(vW.xz,vec2(-.2,.98)));dn+=(1.-g)*(stroke(r.x/76.,.03)+stroke(r.y/92.,.03))*.2;
 #elif MODE==6
  vec4 L=land(vW.xz);float st=smoothstep(.1,.38,1.-N.y),g=smoothstep(.25,.75,L.g+(n-.5)*.6)*(1.-st),mu=smoothstep(.3,.7,L.b+(n-.5)*.4)*(1.-st);
  c=mix(vC,cG,g*.62);dn=mix(uLo,uLo+.13,g)+(n-.5)*.36;
  c=mix(c,cM,mu);dn+=mu*.32;
  // contour lines on the slopes, and layers of rock where it is steep
  dn+=stroke(vW.y/11.+(n-.5)*.4,.05)*.16*smoothstep(.004,.03,1.-N.y);
  dn+=st*(.16+stroke(vW.y/6.+(n-.5)*.7,.14)*.26);
  // tufts and pebbles, close by
  dn+=smoothstep(.72,.8,ns(vW.xz*vec2(.9,.5)))*.22*(1.-smoothstep(60.,200.,d));
  float sn=smoothstep(uSnow-14.,uSnow+16.,vW.y+(n-.5)*46.)*(1.-st*.85);dn=mix(dn,.03,sn);
 #elif MODE==4
  dn=.72+.2*n;dn-=stroke(vU.x*22.,.12)*.42;dn-=stroke(vU.y*9.,.08)*.2;
 #elif MODE==7||MODE==8
  // LOCAL patterns belong to the thing, the rest to the room
  #ifdef LOCAL
  vec3 aw=vO,an=abs(vM);
  #else
  vec3 aw=vW,an=abs(N);
  #endif
  float u=an.x>an.z?aw.z:aw.x,hy=an.y>.6?aw.z:aw.y;
  #if MODE==8
  if(fract((u+hy)/1.5)<.5){c=cI;dn=.9;}
  #else
  // staggered plates, each its own shade, with rivets along the seams and a little rust below them
  vec2 q=vec2(u/5.+.5,hy/3.4+.5);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q);
  vec2 e=min(f,1.-f)*vec2(5.,3.4);float px=max(fwidth(u),fwidth(hy)),se=min(e.x,e.y);
  dn+=(h2(id+3.)-.5)*.26+(1.-smoothstep(.03,.07+px,se))*.5/(1.+px*5.);
  vec2 rv=e.x<e.y?vec2(e.x-.28,(fract(hy/.6)-.5)*.6):vec2((fract(u/.6)-.5)*.6,e.y-.28);
  dn+=(1.-smoothstep(.05,.08+px,length(rv)))*.4*(1.-smoothstep(.05,.14,px));
  float ru=smoothstep(.5,.8,ns(vec2(u*.9,hy*.16))*.6+fb(vec2(u,hy)*.23)*.5);c=mix(c,cR,ru*.55);dn+=ru*.16;
  #endif
 #elif MODE==9
  dn+=(stroke(vW.x/6.,.012)+stroke(vW.z/6.,.012))*.4+(n-.5)*.3;
  float oi=smoothstep(.62,.72,fb(vW.xz*.31));dn+=oi*.35;c=mix(c,cI,oi*.6);
  c=mix(c,cR,smoothstep(.55,.8,fb(vW.xz*.13+40.))*.25);
 #elif MODE==5
  float a=vU.x;float e=ns(vec2(vU.y*26.,a*5.))*.65+ns(vec2(vU.y*60.,a*16.))*.35;if(e<.12+a*a*.5)discard;dn=.95;
 #endif
 if(uMist>0.)dn*=mix(.35,1.,smoothstep(2.,uMist,vW.y));
 dn=clamp(dn+(n-.5)*.12,0.,1.);
 c=mix(cP,c,dn);c=mix(c,cI,sh*uInk*(.6+n*.7)*(uMist>0.?mix(.4,1.,smoothstep(2.,uMist,vW.y)):1.));
 if(uView>1.5){float k=1.-exp(-pow(d/uFar,1.7));c=uHot>0.&&d>3.6?mix(vec3(.62,.34,.1),vec3(1.,.95,.72),clamp(uHot*(.45+.7*l),0.,1.)):mix(vec3(.1+.26*dot(c,vec3(.333))),vec3(.24),k);}

 #ifdef HOLD
 else{
  // a pool of light on the turntable, a small one under each lamp down the hold, and haze that hides the end
  float hz=1.-exp(-max(0.,vW.z-14.)/60.),up=1.-smoothstep(9.,34.,vW.y);
  float li=exp(-dot(vW.xz,vW.xz)/520.)*(.3+.7*up)*.85;
  vec2 lp=vec2(abs(vW.x)-17.,mod(vW.z-33.,18.)-9.);
  li+=smoothstep(26.,36.,vW.z)*exp(-dot(lp,lp)/60.)*(.25+.75*up)*.8*(1.-hz*.4);
  vec3 dark=mix(vec3(.045,.05,.06),uHaze,hz*(.62+.38*up));
  c=mix(dark,c*uLamp,clamp(li+.075*(1.-hz),0.,1.))*(.12+.88*uDim);
  vec3 av=vW-uArc.xyz;c+=vec3(.66,.84,1.)*uArc.w*exp(-dot(av,av)/170.)*.3;
 }
 #else
 else c=fade(c,d,vW.y);
 #endif
 gl_FragColor=vec4(c,clamp(uId*.6+.2+.16*dot(N,vec3(.55,.35,.75)),0.02,.96));
 #ifdef SOFT
 gl_FragColor.a=1.;
 #endif
 }`,
  });
  return m;
};
const WAVE = `float wave(vec2 p,float t){vec2 q=p+vec2(sin(p.y*.021+t*.3),cos(p.x*.017-t*.2))*7.;
 return sin(q.x*.062+q.y*.035+t*1.1)*.75+sin(q.x*-.031+q.y*.094+t*1.35)*.5+sin(q.x*.17+q.y*.11+t*2.)*.2;}`;
const waveH = (x, z, t) => {
  const a = x + Math.sin(z * 0.021 + t * 0.3) * 7,
    b = z + Math.cos(x * 0.017 - t * 0.2) * 7;
  return (
    (Math.sin(a * 0.062 + b * 0.035 + t * 1.1) * 0.75 +
      Math.sin(a * -0.031 + b * 0.094 + t * 1.35) * 0.5 +
      Math.sin(a * 0.17 + b * 0.11 + t * 2) * 0.2) *
    lerp(0.35, 1, sm(0, 120, -sd(x, z)))
  );
};
/* sea */
const seaG = new T.PlaneGeometry(2, 2, 220, 220);
seaG.rotateX(-Math.PI / 2);
{
  const p = seaG.attributes.position;
  for (let i = 0; i < p.count; i++)
    for (const k of ['X', 'Z']) {
      const v = p['get' + k](i);
      p['set' + k](i, Math.sign(v) * (Math.abs(v) * 0.045 + Math.pow(Math.abs(v), 3.2) * 0.955) * 8000);
    }
}
const sea = new T.Mesh(
  seaG,
  new T.ShaderMaterial({
    blending: T.NoBlending,
    // only the harbour runs to the horizon. Elsewhere water keeps to its banks
    defines: MAP.city ? {} : { INLAND: 1 },
    uniforms: U,
    vertexShader:
      HEAD +
      WAVE +
      `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);float d=distance(w.xyz,cameraPosition);
 float s=(land(w.xz).r-.5)*400.;w.y=wave(w.xz,uT)*mix(.35,1.,smoothstep(0.,120.,-s))*(1.-smoothstep(350.,1100.,d));vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:
      HEAD +
      WAVE +
      FADE +
      `varying vec3 vW;
 void main(){vec2 p=vW.xz;float d=distance(cameraPosition,vW);float px=max(length(dFdx(p)),length(dFdy(p)));
 float s=-(land(p).r-.5)*400.;
 #ifdef INLAND
 if(s<-28.)discard;
 #endif
 float n=fb(p*.012+uT*.01),m=fb(p*.05-uT*.03);
 float w=wave(p,uT),wx=wave(p+vec2(1.5,.8),uT)-w;
 float tone=.13+n*.26+smoothstep(-.02,.3,wx)*.2+smoothstep(.2,1.3,-w)*.1;
 // a very thin blue wash, greener over the shallows
 vec3 c=mix(mix(cP,cB,.13),mix(mix(cI,cB,.78),cG,.3*(1.-smoothstep(0.,140.,s))),clamp(tone*.85,0.,.5));
 // brush strokes riding the swell
 float k=0.;for(int i=0;i<4;i++){float f=i==0?.42:i==1?.13:i==2?.04:1.5;vec2 q=p+vec2(fb(p*f*.18+float(i)*9.),fb(p*f*.15+4.))*(5./f);
  float ph=dot(q,vec2(.45,.89))*f+uT*(i==0?.9:.5);float v=.5+.5*sin(ph);float br=ns(vec2(dot(p,vec2(.89,-.45))*f*.42,floor(ph/6.283+.25)*3.7+.5));
  float th=smoothstep(.4,.85,br)*.07;k=max(k,smoothstep(1.-th,1.-th*.35,v)*step(.001,th)*(1.-smoothstep(.35,1.1,px*f))*(i==2?.4:i==3?.5:.72));}
 c=mix(c,cI,k*.8);
 // foam: bare paper
 float fo=max(smoothstep(.98,1.16,w+(m-.5)*.7+(ns(p*vec2(.5,.9))-.5)*1.1),smoothstep(.5,.7,ns(p*.7))*smoothstep(4.,6.,length(p-uGull.xz))*(1.-smoothstep(7.,11.,length(p-uGull.xz))))*(1.-smoothstep(200.,600.,d));c=mix(c,vec3(1.),fo*.85);
 // shoreline echoes
 float sr=s+(m-.5)*16.;float ec=0.;for(int i=0;i<3;i++){float r=9.+float(i)*13.+sin(uT*.5+float(i))*2.;ec=max(ec,(1.-smoothstep(.8,2.+px,abs(sr-r)))*(.6-.16*float(i)));}
 ec*=smoothstep(.35,.55,ns(p*.06+20.))*(1.-smoothstep(3.,14.,px));c=mix(c,cI,ec*.7);
 // light under the sun
 vec3 v=normalize(vW-cameraPosition);vec2 sd2=normalize(uSun.xz);float al=dot(normalize(v.xz),sd2);
 float gl=smoothstep(.975,1.,al)*smoothstep(.34,.62,ns(vec2(dot(p,sd2)*.045,dot(p,vec2(-sd2.y,sd2.x))*.012)+uT*.12));
 c=mix(c,cK,gl*.55*smoothstep(8.,60.,d));
 // the gull's own shadow
 vec2 g=(p-uGull.xz);float gr=length(g)+(ns(p*2.)-.5)*1.2;float sz=6.;c=mix(c,cI,(1.-smoothstep(sz*.5,sz,gr))*.55*exp(-uGull.y/70.));
 c=fade(c,d,20.);if(uView>1.5)c=vec3(.07+.06*dot(c,vec3(.333)));gl_FragColor=vec4(c,.12);}`,
  }),
);
sea.frustumCulled = false;
scene.add(sea);
/* sky */
const sky = new T.Mesh(
  new T.SphereGeometry(8000, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    blending: T.NoBlending,
    uniforms: U,
    vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      HEAD +
      `varying vec3 vD;void main(){vec3 v=normalize(vD);float a=atan(v.z,v.x);vec3 c=cP;
 vec2 q=v.xz/(abs(v.y)+.22);float n=fb(q*1.3+uT*.006),n2=fb(q*vec2(3.,1.2)+n*2.);
 float cl=smoothstep(.45,.8,n)*smoothstep(.02,.3,v.y);c=mix(c,cI,cl*(.1+.26*n2));c=mix(c,cI,smoothstep(.45,1.,v.y)*.22);
 // sun: one press of a yellow brush
 float sd=acos(clamp(dot(v,uSun),-1.,1.));float r=.105+(ns(vec2(a*30.,v.y*30.))-.5)*.006;
 float dsk=1.-smoothstep(r-.003,r+.004,sd);c=mix(c,cK,dsk*(.62+.33*fb(v.zy*28.))*(1.-.5*smoothstep(.5,.75,n2)));c=mix(c,cK,(1.-smoothstep(r,r*3.2,sd))*.2*(1.-dsk));
 // far ranges, washed wet into wet
 float west=smoothstep(.55,-.6,v.x)*.75+.25;
 for(int i=0;i<3;i++){float f=float(i);float h=(.075-.022*f)*(.35+fb(vec2(cos(a),sin(a))*(4.+f*3.)+f*11.)*1.3)*west;float e=smoothstep(h,h-.004,v.y)*smoothstep(-.012,h,v.y);c=mix(c,mix(cI,cG,.25),e*(.2+.12*f));}
 c=mix(c,cP,uMurk*(.72+.28*(1.-smoothstep(.0,.5,v.y))));if(uView>1.5)c=vec3(.13+.05*dot(c,vec3(.333)));
 gl_FragColor=vec4(c,0.);}`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -1;
scene.add(sky);
/* final pass: contour strokes, bleeding pigment, paper */
const rt = new T.WebGLRenderTarget(4, 4, {
  samples: 4,
  depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType),
  colorSpace: lin,
});
const post = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tC: { value: rt.texture },
      tD: { value: rt.depthTexture },
      uR: { value: new T.Vector2() },
      uS: { value: 1 },
      cI: U.cI,
      cP: U.cP,
      uT: U.uT,
      uNight: U.uNight,
      uView: U.uView,
      uRain: U.uRain,
      uDark: U.uDark,
      uFar: U.uFar,
      uHold: U.uHold,
      uBlind: U.uBlind,
      uSmear: { value: new T.Vector2(BLIND.blur, BLIND.left) },
    },
    vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:
      `varying vec2 u;uniform sampler2D tC,tD;uniform vec2 uR;uniform float uS,uT,uNight,uView,uRain,uDark,uFar,uHold,uBlind;uniform vec2 uSmear;uniform vec3 cI,cP;` +
      NOISE +
      `
 float iz(vec2 p){float z=texture2D(tD,p).x;return mix(1./.6,1./9000.,z);}
 void main(){vec2 px=uS/uR,s=u*uR/uS;
 vec2 wb=(vec2(ns(s*.045),ns(s*.045+50.))-.5)*2.4*px;
 float w0=iz(u+wb);float near=exp(-1./w0/60.);
 float wd=.55+ns(s*.018+9.)*.85+near*.5;vec2 o=px*wd;
 float a=iz(u+wb+vec2(o.x,0)),b=iz(u+wb-vec2(o.x,0)),c=iz(u+wb+vec2(0,o.y)),d=iz(u+wb-vec2(0,o.y));
 float lap=max(abs(a+b-2.*w0),abs(c+d-2.*w0))/max(max(max(a,b),max(c,d)),w0);
 float A=texture2D(tC,u+wb).a;
 float ia=max(abs(texture2D(tC,u+wb+vec2(o.x,0)).a-texture2D(tC,u+wb-vec2(o.x,0)).a),abs(texture2D(tC,u+wb+vec2(0,o.y)).a-texture2D(tC,u+wb-vec2(0,o.y)).a));
 float dist=1./max(max(max(a,b),max(c,d)),w0);
 float e=max(smoothstep(.035,.12,lap),smoothstep(.05,.14,ia)*.85);
 float am=max(A,max(max(texture2D(tC,u+wb+vec2(o.x,0)).a,texture2D(tC,u+wb-vec2(o.x,0)).a),max(texture2D(tC,u+wb+vec2(0,o.y)).a,texture2D(tC,u+wb-vec2(0,o.y)).a)));vec2 o2=o*1.8+px*.6;am=max(am,max(max(texture2D(tC,u+wb+o2).a,texture2D(tC,u+wb-o2).a),max(texture2D(tC,u+wb+vec2(o2.x,-o2.y)).a,texture2D(tC,u+wb+vec2(-o2.x,o2.y)).a)));e*=1.-smoothstep(.962,.975,am);
 e*=mix(.5,1.,smoothstep(.25,.5,ns(s*vec2(.05,.09)+3.)))*exp(-pow(dist/min(2300.,uFar*1.1),1.5));
 // pigment creeps past its line
 vec2 bl=(vec2(ns(s*.09),ns(s*.09+31.))-.5)*5.*px;
 vec3 col=texture2D(tC,u+bl).rgb*.6+texture2D(tC,u-bl*1.6).rgb*.4;
 float fib=ns(s*vec2(.9,.12))*.5+ns(s*vec2(.13,.8))*.5;float gr=h2(floor(s));
 float dk=1.-dot(col,vec3(.333));
 col+=(fib-.5)*.05+(gr-.5)*.035*(.4+dk);col+=(ns(s*.35)-.5)*.1*dk;
 // rain falls between you and everything but the cockpit
 float asp=uR.x/uR.y;float rn=0.;
 if(uRain>.02&&dist>5.)for(int i=0;i<3;i++){float f=float(i);vec2 r=vec2((u.x*asp+u.y*.13)*(46.+f*34.),u.y*(1.5+f*.8));float id=floor(r.x);r.y+=uT*(3.4+f*.7)+h2(vec2(id,f))*17.;float o=step(1.-.34*uRain,h2(vec2(id,floor(r.y))+f*3.));rn=max(rn,o*smoothstep(.62,1.,fract(r.y))*(1.-smoothstep(.05,.16,abs(fract(r.x)-.5)))*(.5-.1*f));}
 vec2 q=u-.5;float rim=length(q*vec2(1.,1.05))+(ns(s*.012)-.5)*.12,vg=smoothstep(.42,.78,rim);
 if(uView>1.5){ // thermal: cold things dark, warm things bright
  col=mix(col,vec3(.42),clamp(e,0.,1.)*.5);col=mix(col,vec3(.3),rn*.5);col*=1.-vg*.6;col+=(h2(floor(s)+floor(uT*24.))-.5)*.05;
 }else{
  col=mix(col,cI,clamp(e,0.,1.)*.92);
  float far=dist>5000.?0.:1.-exp(-dist/uDark);
  if(uView>.5){ // night vision: green, grainy, and washed out by day
   float l=dot(col,vec3(.3,.5,.2));l=mix(.42+l*.62,l*(1.-far*.55),uNight);l=mix(l,l+.25,rn*.6);
   l+=(h2(floor(s/1.5)+floor(uT*24.)*7.)-.5)*.13;col=vec3(.26,.8,.4)*l+vec3(.5,.35,.45)*smoothstep(.75,1.15,l);col*=1.-smoothstep(.4,.62,rim)*.85;
  }else{
   col=mix(col,cI,rn*(1.-uNight)*.5);col=mix(col,mix(cP,cI,uHold),vg*.65*(1.-uNight));
   if(uNight>.01){ // the dark. Fire, tracers and the moon keep their light, and lamps help close by
    float hi=max(col.r,max(col.g,col.b)),lo=min(col.r,min(col.g,col.b)),glow=smoothstep(.34,.56,hi-lo);
    vec3 n=col*vec3(.27,.31,.41);n+=col*vec3(.3,.29,.25)*exp(-dist/60.)*smoothstep(.6,.05,length(q*vec2(asp*.62,1.)))*step(5.,dist);
    n=mix(n,vec3(.1,.115,.155),far*.93);n=mix(n,vec3(.5,.55,.62),rn*.55);n*=1.-vg*.5;
    col=mix(col,mix(n,col,glow*(1.-far*.4)),uNight);
   }
  }
 }
 if(uBlind>.003){ // shut down: the picture smears, shimmers and glows like hot iron
  vec2 up=vec2(0,-uT*.35),hs=vec2(u.x*asp,u.y);
  vec2 wv=(vec2(ns(hs*vec2(9.,5.)+up*3.),ns(hs*vec2(9.,5.)+up*3.+40.))-.5)*.09*uBlind;
  float turn=h2(floor(s)+floor(uT*20.))*6.283;vec3 sm=vec3(0);
  for(int i=0;i<20;i++){float f=float(i)+.5,an=f*2.39996+turn,r=sqrt(f/20.)*uSmear.x*uBlind;sm+=texture2D(tC,clamp(u+wv+vec2(cos(an)/asp,sin(an))*r,.002,.998)).rgb;}
  float l=dot(sm/20.,vec3(.333)),fl=ns(hs*vec2(3.5,2.)+up*2.)*.6+ns(hs*vec2(8.,4.)+up*4.+7.)*.4;
  float t=clamp(.42+(l-.5)*uSmear.y+(fl-.5)*.75+smoothstep(.25,.75,rim)*.3,0.,1.);
  vec3 ht=mix(vec3(.24,.10,.03),vec3(.886,.52,.16),smoothstep(.1,.6,t));ht=mix(ht,vec3(.98,.86,.56),smoothstep(.6,1.,t));
  ht+=(h2(floor(s/1.5)+floor(uT*20.)*5.)-.5)*.2;ht*=.93+.07*sin(s.y*1.6);
  col=mix(col,ht,smoothstep(0.,.75,uBlind));
 }
 gl_FragColor=vec4(col,1.);}`,
  }),
);
post.frustumCulled = false;
const pS = new T.Scene();
pS.add(post);
const pC = new T.Camera();

export {
  ARC,
  RUST,
  SIGNAL,
  C,
  FADE,
  FLAME,
  GREY,
  GRN,
  HEAD,
  OCHRE,
  PINK,
  R,
  SAND,
  SUN,
  U,
  VIOLET,
  cam,
  ink,
  pC,
  pS,
  post,
  rt,
  scene,
  sea,
  sky,
  waveH,
};
