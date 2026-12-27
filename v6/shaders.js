/* Shaders for grey.html.
   Slide, scan window, pulse, edge blur, colour split, dither, glitch, curtain, lens, ripple, trail,
   photo cards, links between cards and gap light come from pixelvault.fit (used with permission),
   changed to work on a light ground and with live 3D cloth in place of videos. The pants shader is the one from index.html plus a mesh view. */
const SH={};
SH.quad=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

/* ---------- pants ---------- */
SH.pantsV=`uniform float push;attribute vec3 nrm;attribute vec3 cOn;attribute vec3 cOff;attribute vec2 st;attribute vec3 bi;attribute vec2 bw;uniform vec3 lo,hi;uniform float on,loose;uniform highp sampler2D bp,bq,br;varying vec3 vC,vN,vV;varying vec2 vS;varying float vA;
vec3 rot(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}
float lit(vec3 n){return .42+.22*n.y+.62*max(0.,dot(n,vec3(-.60,.52,.61)))+.34*max(0.,dot(n,vec3(-.52,.42,-.74)))+.30*max(0.,dot(n,vec3(.64,.50,-.58)))+.14*max(0.,dot(n,vec3(.75,.2,.62)));}
void main(){vec3 b=lo+position*(hi-lo);vec3 X=vec3(b.x,b.z,-b.y),N=normalize(vec3(nrm.x,nrm.z,-nrm.y)),w=vec3(1.-bw.x-bw.y,bw),p=vec3(0.),n=vec3(0.);
 for(int k=0;k<3;k++){float wk=w[k];if(wk<.002)continue;int i=int(bi[k]+.5);ivec2 c=ivec2(i%64,i/64);vec4 q=texelFetch(bq,c,0);p+=wk*(rot(q,X-texelFetch(br,c,0).xyz)+texelFetch(bp,c,0).xyz);n+=wk*rot(q,N);}
 n=normalize(n);p.y=max(p.y,.002+.004*fract(X.x*37.+X.y*51.));
 vec3 a=cOn*cOn*1.6,f=cOff*cOff*1.6;float r=clamp(lit(n)/lit(N),.32,1.7);vC=mix(f,a,on)*r;vA=mix(1.,.45+.55*smoothstep(0.,.16,p.y),loose);
 vN=n;vV=cameraPosition-p;vS=st/384.;vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;e.z-=push;vec4 z=projectionMatrix*e;gl_Position.z=z.z/z.w*gl_Position.w;}`;
SH.pantsF=`uniform float ex,rim,mesh;uniform vec3 back;uniform sampler2D map;varying vec3 vC,vN,vV;varying vec2 vS;varying float vA;
vec3 tone(vec3 c,float ex){c*=ex;c=max(vec3(0.),c-.0016);c=(c*(6.2*c+.5))/(c*(6.2*c+1.7)+.06);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.86);return mix(c,smoothstep(0.,1.,c),.12);}
void main(){vec3 n=normalize(vN),v=normalize(vV);
 if(mesh>.5){float f=pow(1.-abs(dot(n,v)),1.6);gl_FragColor=vec4(vec3(.055+.42*f),1.);return;}
 vec3 c=max(vC,vec3(.022));
 #ifdef METAL
  vec3 r=reflect(-v,n);float s=smoothstep(.1,.5,r.y)*.8+smoothstep(.7,.95,-r.x*.7+r.z*.5)*1.4+.10;c=vec3(.30,.31,.33)*s;
 #endif
 #ifdef HOLE
  c=vec3(.055,.053,.05);
 #endif
 #ifdef TILE
  c*=texture2D(map,vS).rgb*2.;
 #endif
 if(!gl_FrontFacing)c*=back;else c+=vC*rim*pow(1.-abs(dot(n,v)),3.);
 c=tone(c*vA,ex);gl_FragColor=vec4(mix(vec3(dot(c,vec3(.3,.59,.11))),c,.35),1.);}`;
// the physics cage: every line is a thread the simulation really solves
SH.cageV=`varying float h;void main(){h=position.y;vec4 e=viewMatrix*vec4(position,1.);e.z+=.016;gl_Position=projectionMatrix*e;}`;
SH.cageF=`varying float h;void main(){gl_FragColor=vec4(vec3(.92),1.);}`;

/* ---------- slide ---------- */
// uBend pulls the panels into a lens shape while the slider moves
const BEND=`uniform float uBend;
vec4 bent(vec3 p){vec4 m=modelViewMatrix*vec4(p,1.);vec4 c=projectionMatrix*m;vec2 n=c.xy/c.w;float r2=clamp(dot(n,n),0.,1.),d=max(uBend*(1.-r2),-900.);m.xy*=1000./(1000.+d);return projectionMatrix*m;}`;
SH.slideV=`varying vec2 vUv;${BEND}void main(){vUv=uv;gl_Position=bent(position);}`;
SH.slideF=`uniform sampler2D uMap,uBackMap;uniform vec2 uMouse;uniform float uSize,uStrength,uAspect,uOpacity;varying vec2 vUv;
void main(){vec4 f=texture2D(uMap,vUv);
 if(uStrength>0.&&uSize>.0005){vec4 k=texture2D(uBackMap,vUv);float g=dot(k.rgb,vec3(.299,.587,.114));vec2 d=abs(vUv-uMouse);d.x*=uAspect;float m=1.-smoothstep(uSize-.0012,uSize,max(d.x,d.y));
  f=mix(f,vec4(mix(vec3(.10),vec3(g),k.a),1.),m*uStrength);}
 gl_FragColor=f*uOpacity;}`;
SH.pulseF=`uniform float uTime,uIntensity;uniform sampler2D uMap;varying vec2 vUv;
void main(){vec4 v=texture2D(uMap,vUv);if(v.a<.05)discard;float pos=fract(uTime*.22)*1.5-.25,w=.09,b=smoothstep(pos-w,pos,vUv.y)*smoothstep(pos+w,pos,vUv.y),k=step(.2,fract(sin(uTime*40.)*43758.5453));
 b*=.7+.3*k;gl_FragColor=vec4(vec3(1.),1.)*b*.14*v.a*uIntensity;}`;
// studio ground: soft light behind the pants, slightly darker at the rim
// the page grey: cool at the top, light behind the waist, a soft dip lower down
SH.skyF=`uniform float uFlat;varying vec2 vUv;void main(){float y=1.-vUv.y;vec3 c=vec3(0.714,0.733,0.737);c=mix(c,vec3(0.733,0.741,0.757),smoothstep(0.0,0.025,y));c=mix(c,vec3(0.745,0.753,0.769),smoothstep(0.025,0.044,y));c=mix(c,vec3(0.780,0.780,0.788),smoothstep(0.044,0.088,y));c=mix(c,vec3(0.827,0.827,0.835),smoothstep(0.088,0.184,y));c=mix(c,vec3(0.835,0.835,0.835),smoothstep(0.184,0.27,y));c=mix(c,vec3(0.788,0.788,0.796),smoothstep(0.27,0.44,y));c=mix(c,vec3(0.776,0.776,0.784),smoothstep(0.44,0.53,y));c=mix(c,vec3(0.714,0.710,0.729),smoothstep(0.53,0.69,y));c=mix(c,vec3(0.729,0.729,0.737),smoothstep(0.69,0.757,y));c=mix(c,vec3(0.745,0.745,0.753),smoothstep(0.757,0.82,y));c=mix(c,vec3(0.765,0.765,0.773),smoothstep(0.82,0.885,y));c=mix(c,vec3(0.765,0.765,0.773),smoothstep(0.885,1.0,y));gl_FragColor=vec4(mix(c,vec3(.835),uFlat),1.);}`;
SH.groundF=`uniform vec2 uRes,uC;uniform vec3 uA,uB;varying vec2 vUv;void main(){vec2 p=(vUv-uC)*uRes/max(uRes.x,uRes.y);float d=length(p*vec2(1.,.8));gl_FragColor=vec4(mix(uA,uB,smoothstep(.02,.62,d)),1.);}`;

/* ---------- effects ---------- */
SH.copyF=`uniform sampler2D tDiffuse;uniform vec2 uTexel;varying vec2 vUv;void main(){gl_FragColor=.25*(texture2D(tDiffuse,vUv+uTexel*vec2(-1.,-1.))+texture2D(tDiffuse,vUv+uTexel*vec2(1.,-1.))+texture2D(tDiffuse,vUv+uTexel*vec2(-1.,1.))+texture2D(tDiffuse,vUv+uTexel));}`;
// how far into the blurred border a pixel is; uBand = top, bottom, left, right as a share of the screen
const BAND=`uniform vec4 uBand;uniform float uCurve;float ramp(float d,float b){return b<=0.?0.:clamp(1.-d/b,0.,1.);}
float bandT(vec2 u){return pow(max(max(ramp(1.-u.y,uBand.x),ramp(u.y,uBand.y)),max(ramp(u.x,uBand.z),ramp(1.-u.x,uBand.w))),uCurve);}`;
SH.blurF=`uniform sampler2D tDiffuse;uniform vec2 uRes,uDir;uniform float uMax,uK;varying vec2 vUv;${BAND}
float rand(vec2 n){return fract(sin(dot(n,vec2(12.9898,78.233)))*43758.5453);}
void main(){float t=bandT(vUv),lo=.01,s=lo*pow(max(uMax,lo)/lo,t)*uK;if(s<.5){gl_FragColor=texture2D(tDiffuse,vUv);return;}
 float n=clamp(ceil(s*1.6),1.,16.),st=s*1.6/n,j=rand(gl_FragCoord.xy)-.5,W=0.;vec4 c=vec4(0.);
 for(int i=-16;i<=16;i++){if(abs(float(i))>n)continue;float x=(float(i)+j)*st;vec2 u=vUv+uDir/uRes*x;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;float w=exp(-.5*x*x/(s*s));c+=texture2D(tDiffuse,u)*w;W+=w;}
 gl_FragColor=W>0.?c/W:texture2D(tDiffuse,vUv);}`;
SH.mixF=`uniform sampler2D tDiffuse,tBlur;uniform vec2 uRes;uniform float uMax,uK,uChroma;varying vec2 vUv;${BAND}
vec4 at(vec2 uv,float t){float s=.01*pow(max(uMax,.01)/.01,t)*uK,m=smoothstep(1.,4.,s);if(m>=.999)return texture2D(tBlur,uv);vec4 a=texture2D(tDiffuse,uv);return m>0.?mix(a,texture2D(tBlur,uv),m):a;}
vec2 mir(vec2 u){return 1.-abs(1.-abs(u));}
void main(){float t=bandT(vUv);vec4 b=at(vUv,t);float a=uChroma*pow(t,4.)*uK;
 if(a>=.01){vec2 s=normalize((vUv-.5)*uRes+1e-5)*a/uRes,u=mir(vUv+s),w=mir(vUv-s);b=vec4(at(u,bandT(u)).r,b.g,at(w,bandT(w)).b,1.);}
 gl_FragColor=b;}`;
SH.finalF=`uniform sampler2D tDiffuse;uniform vec2 uRes;uniform float uTime,uDither,uCell;varying vec2 vUv;
float hash(vec2 p){return fract(1e4*sin(17.*p.x+p.y*.1)*(.1+abs(sin(p.y*13.+p.x))));}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
void main(){vec4 c=texture2D(tDiffuse,vUv);
 if(uDither>0.){vec2 px=floor(gl_FragCoord.xy/uCell),u=(px+.5)*uCell/uRes;float l=dot(texture2D(tDiffuse,u).rgb,vec3(.299,.587,.114));l=clamp((l-.07)/.70,0.,1.);l*=l*(1.5-.5*l);float k=step(b4(px)*.94+.03,l);c.rgb=mix(c.rgb,mix(vec3(.153),vec3(.816,.816,.824),k),uDither);}
 c.rgb+=(hash(vUv+mod(uTime,100.)*.98)-.5)*.012;gl_FragColor=vec4(c.rgb,1.);}`;
SH.glitchF=`uniform sampler2D tDiffuse,tDisp;uniform float amount,angle,seed,seed_x,seed_y,distortion_x,distortion_y;varying vec2 vUv;const float col_s=.05;
float rand(vec2 co){return fract(sin(dot(co.xy,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=vUv;float xs=floor(gl_FragCoord.x/.5),ys=floor(gl_FragCoord.y/.5),disp=texture2D(tDisp,p*seed*seed).r;
 if(p.y<distortion_x+col_s&&p.y>distortion_x-col_s*seed){p.y=seed_x>0.?1.-(p.y+distortion_y):distortion_y;}
 if(p.x<distortion_y+col_s&&p.x>distortion_y-col_s*seed){p.x=seed_y>0.?distortion_x:1.-(p.x+distortion_x);}
 p.x+=disp*seed_x*(seed/5.);p.y+=disp*seed_y*(seed/5.);vec2 o=amount*vec2(cos(angle),sin(angle));
 vec4 a=texture2D(tDiffuse,p);gl_FragColor=vec4(texture2D(tDiffuse,p+o).r,a.g,texture2D(tDiffuse,p-o).b,1.)+200.*amount*vec4(rand(vec2(xs*seed,ys*seed*50.))*.2);}`;
// floor shadow for the playground, looked up from the ground at the physics cage (same as index.html)
SH.shadeV=`varying float h;void main(){h=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
SH.shadeF=`varying float h;void main(){gl_FragColor=vec4(vec3(.26*exp(-h*2.2)+.62*exp(-h*16.)),1.);}`;
SH.shadeBlurF=`uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){float s=0.,w=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)/22.);s+=texture2D(t,vUv+d*float(i)).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`;
SH.floorV=`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
SH.floorF=`uniform sampler2D sa;varying vec3 p;void main(){float r=length(p.xz),s=texture2D(sa,p.xz/3.8+.5).r*(1.-smoothstep(1.05,1.85,r));gl_FragColor=vec4(vec3(.03),1.)*min(1.,s*.85);}`;

/* ---------- shop ---------- */
SH.worldV=`varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// one product on the wall; the pointer's trail uncovers the mesh view
SH.itemF=`uniform sampler2D uMap,uBackMap,uTrail;uniform vec2 uRes;uniform float uShow,uOp;varying vec2 vUv;
void main(){vec4 f=texture2D(uMap,vUv);if(uShow>0.){float t=clamp(texture2D(uTrail,gl_FragCoord.xy/uRes).r*1.7,0.,1.)*uShow;if(t>.004){vec4 k=texture2D(uBackMap,vUv);f.rgb=mix(f.rgb,k.rgb,t);}}gl_FragColor=f*uOp;}`;
SH.wallF=`uniform float uSp,uOp;uniform vec2 uOff;uniform vec3 uCol;varying vec3 vP;void main(){vec2 p=(vP.xy-uOff)/uSp,g=abs(fract(p)-.5)/fwidth(p);gl_FragColor=vec4(uCol,1.)*(1.-min(min(g.x,g.y),1.))*uOp;}`;
SH.wordF=`uniform sampler2D uMap;uniform float uOp;uniform vec3 uCol;varying vec2 vUv;void main(){gl_FragColor=vec4(uCol,1.)*texture2D(uMap,vUv).a*uOp;}`;
SH.trailF=`uniform sampler2D tPrev;uniform vec2 uA,uB;uniform float uAspect,uFade,uAdd;varying vec2 vUv;
void main(){vec2 k=vec2(uAspect,1.),p=(vUv-uA)*k,d=(uB-uA)*k;float h=clamp(dot(p,d)/max(dot(d,d),1e-6),0.,1.),r=length(p-d*h)/.062;gl_FragColor=vec4(vec3(max(texture2D(tPrev,vUv).r*uFade-.002,exp(-r*r*1.6)*uAdd)),1.);}`;
SH.lensF=`uniform sampler2D tDiffuse;uniform float uZoom;varying vec2 vUv;vec2 warp(vec2 p){vec2 u=p-.5;return u*(1.-.38*dot(u,u))+.5;}
void main(){vec2 d=vUv-.5;vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=texture2D(tDiffuse,warp(vUv-d*float(i)*.0025*uZoom)).rgb;c*=.25;
 float r=length(d),o=smoothstep(.2,1.2,r)*.0058;c.r=texture2D(tDiffuse,warp(vUv+vec2(o,0.))).r;c.b=texture2D(tDiffuse,warp(vUv-vec2(o,0.))).b;gl_FragColor=vec4(c*(1.-.05*smoothstep(.29,1.29,r)),1.);}`;
SH.rippleF=`uniform sampler2D tDiffuse;uniform vec2 uRes,uC;uniform float uP,uTime;varying vec2 vUv;float hash(vec2 p){return fract(1e4*sin(17.*p.x+p.y*.1)*(.1+abs(sin(p.y*13.+p.x))));}
float noise(vec2 x){vec2 i=floor(x),f=fract(x);float a=hash(i),b=hash(i+vec2(1.,0.)),c=hash(i+vec2(0.,1.)),d=hash(i+vec2(1.));vec2 u=f*f*(3.-2.*f);return mix(a,b,u.x)+(c-a)*u.y*(1.-u.x)+(d-b)*u.x*u.y;}
void main(){vec2 a=vec2(uRes.x/uRes.y,1.);float g=uP*.66+noise(vUv*10.+uTime*.5)*.04,k=1.-smoothstep(-.35,0.,.9*distance(uC*a,vUv*a)-g*1.35);
 gl_FragColor=mix(texture2D(tDiffuse,(vUv-.5)*(1.-k)+.5),texture2D(tDiffuse,(vUv-.5)*k+.5),k);}`;

/* ---------- photo cards (shop photos, playground wheel, grid and slides), in pixels ---------- */
// WHEEL: cards curl away from the wheel's rim while it spins. Otherwise the same lens bend as the slider.
const PLACE=`uniform float uBend,uF,uB,uWR,uWH;varying float vL,vS;vec4 place(vec3 p){vec4 m=modelViewMatrix*vec4(p,1.);vL=1.;vS=0.;float d;
 #ifdef WHEEL
  float r=length(m.xy),a=clamp((r-uWR)/uWH+.5,0.,1.);d=max(uF*a*a+uB*(1.-a)*(1.-a),-900.);float s=(uF*2.*a-uB*2.*(1.-a))/uWH*.5;
  vec3 n=normalize(vec3((r>.001?m.xy/r:vec2(0.,1.))*s,1.)),l=normalize(vec3(-.45,.55,1.));vL=mix(1.,clamp(dot(n,l)/l.z,0.,1.2)*clamp(1.-d*.0009,.55,1.15),.5);vS=max(pow(max(reflect(-l,n).z,0.),24.)-pow(l.z,24.),0.)*.25;
 #else
  vec2 n=(projectionMatrix*m).xy;d=max(uBend*(1.-clamp(dot(n,n),0.,1.)),-900.);
 #endif
 m.xy*=1000./(1000.+d);return projectionMatrix*m;}`;
SH.cardV=`varying vec2 vUv;${PLACE}void main(){vUv=uv;gl_Position=place(position);}`;
SH.cardF=`uniform sampler2D uMap;uniform vec4 uCrop;uniform float uInv,uOp;varying vec2 vUv;varying float vL,vS;void main(){vec3 c=texture2D(uMap,vUv*uCrop.xy+uCrop.zw).rgb;c=mix(c,.88-c*.52,uInv);gl_FragColor=vec4(c*vL+vS,1.)*uOp;}`;
// the stretched strand between two neighbours while they move
SH.linkF=`uniform sampler2D uTexA,uTexB;uniform vec4 uCropA,uCropB,uEnd;uniform vec2 uInvs;uniform float uSide,uHeight,uPinch,uPres,uPos,uOp;varying vec2 vUv;varying float vL,vS;
vec3 edge(sampler2D t,vec4 c,float e,float f,float v){v=clamp(mix(v,1.-v,f),.002,.998);vec2 q=vec2(mix(.002,.998,e),v);if(uSide>.5)q=q.yx;return texture2D(t,q*c.xy+c.zw).rgb;}
void main(){float s=vUv.x,pp=clamp(uPos,.05,.95),h=s<pp?.5*s/pp:.5+.5*(s-pp)/(1.-pp),tp=pow(1.-sin(3.14159265*h),4.9),hh=mix(uHeight*.5*uPinch,uHeight*.5,tp)*uPres,d=abs(vUv.y-.5)*uHeight-hh,aa=clamp(fwidth(d),.5,2.),a=(1.-smoothstep(-aa,aa,d))*smoothstep(0.,.35,uPres)*uOp;
 if(a<=.001)discard;vec3 A=edge(uTexA,uCropA,uEnd.x,uEnd.y,vUv.y),B=edge(uTexB,uCropB,uEnd.z,uEnd.w,vUv.y);A=mix(A,.88-A*.52,uInvs.x);B=mix(B,.88-B*.52,uInvs.y);gl_FragColor=vec4(mix(A,B,smoothstep(pp-.25,pp+.25,s))*vL+vS,1.)*a;}`;
// light that leaks through when the slides pull apart
SH.gapF=`uniform float uCore,uGlow,uGap,uW;varying vec2 vUv;void main(){float h=max(uGap*.5,.5),x=abs(vUv.x-.5)*uW,l=((1.-smoothstep(h*.6,h+2.,x))*uCore+exp(-max(x-h,0.)/70.)*.3*uGlow)*3.;if(l<=.0005)discard;gl_FragColor=vec4(vec3(l),1.);}`;
SH.flatV=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

/* ---------- curtain ---------- */
SH.curtainF=`uniform float uTime,uProgress;uniform vec2 uRes;uniform vec3 uBody,uEdge;vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x,289.0);}vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}vec3 fade(vec3 t){return t*t*t*(t*(t*6.0-15.0)+10.0);}float cnoise(vec3 P){vec3 Pi0=floor(P);vec3 Pi1=Pi0+vec3(1.0);Pi0=mod(Pi0,289.0);Pi1=mod(Pi1,289.0);vec3 Pf0=fract(P);vec3 Pf1=Pf0-vec3(1.0);vec4 ix=vec4(Pi0.x,Pi1.x,Pi0.x,Pi1.x);vec4 iy=vec4(Pi0.yy,Pi1.yy);vec4 iz0=Pi0.zzzz;vec4 iz1=Pi1.zzzz;vec4 ixy=permute(permute(ix)+iy);vec4 ixy0=permute(ixy+iz0);vec4 ixy1=permute(ixy+iz1);vec4 gx0=ixy0/7.0;vec4 gy0=fract(floor(gx0)/7.0)-0.5;gx0=fract(gx0);vec4 gz0=vec4(0.5)-abs(gx0)- abs(gy0);vec4 sz0=step(gz0,vec4(0.0));gx0-=sz0*(step(0.0,gx0)- 0.5);gy0 -=sz0*(step(0.0,gy0)- 0.5);vec4 gx1=ixy1/7.0;vec4 gy1=fract(floor(gx1)/7.0)-0.5;gx1=fract(gx1);vec4 gz1=vec4(0.5)-abs(gx1)- abs(gy1);vec4 sz1=step(gz1,vec4(0.0));gx1-=sz1*(step(0.0,gx1)- 0.5);gy1 -=sz1*(step(0.0,gy1)- 0.5);vec3 g000=vec3(gx0.x,gy0.x,gz0.x);vec3 g100=vec3(gx0.y,gy0.y,gz0.y);vec3 g010=vec3(gx0.z,gy0.z,gz0.z);vec3 g110=vec3(gx0.w,gy0.w,gz0.w);vec3 g001=vec3(gx1.x,gy1.x,gz1.x);vec3 g101=vec3(gx1.y,gy1.y,gz1.y);vec3 g011=vec3(gx1.z,gy1.z,gz1.z);vec3 g111=vec3(gx1.w,gy1.w,gz1.w);vec4 norm0=taylorInvSqrt(vec4(dot(g000,g000),dot(g010,g010),dot(g100,g100),dot(g110,g110)));g000*=norm0.x;g010*=norm0.y;g100*=norm0.z;g110*=norm0.w;vec4 norm1=taylorInvSqrt(vec4(dot(g001,g001),dot(g011,g011),dot(g101,g101),dot(g111,g111)));g001*=norm1.x;g011*=norm1.y;g101*=norm1.z;g111*=norm1.w;float n000=dot(g000,Pf0);float n100=dot(g100,vec3(Pf1.x,Pf0.yz));float n010=dot(g010,vec3(Pf0.x,Pf1.y,Pf0.z));float n110=dot(g110,vec3(Pf1.xy,Pf0.z));float n001=dot(g001,vec3(Pf0.xy,Pf1.z));float n101=dot(g101,vec3(Pf1.x,Pf0.y,Pf1.z));float n011=dot(g011,vec3(Pf0.x,Pf1.yz));float n111=dot(g111,Pf1);vec3 fade_xyz=fade(Pf0);vec4 n_z=mix(vec4(n000,n100,n010,n110),vec4(n001,n101,n011,n111),fade_xyz.z);vec2 n_yz=mix(n_z.xy,n_z.zw,fade_xyz.y);return 2.2*mix(n_yz.x,n_yz.y,fade_xyz.x);}float bayer2(vec2 a){a=floor(a);return fract(a.x/2.0+a.y*a.y*0.75);}float bayer4(vec2 a){return bayer2(0.5*a)*0.25+bayer2(a);}float bayer8(vec2 a){return bayer4(0.5*a)*0.25+bayer2(a);}
void main(){float pd=distance(gl_FragCoord.xy/uRes,vec2(.5))/.7071;float size=2.*exp2(floor(min(pow(pd,3.),.999)*3.));
 vec2 cell=floor(gl_FragCoord.xy/size),cu=(cell+.5)*size/uRes,au=cu;au.x*=uRes.x/uRes.y;
 vec2 du=au+cnoise(vec3(au*3.,uTime*.1));float s=cnoise(vec3(du*3.,uTime*.2))+distance(cu,vec2(.5))*10.-uProgress*12.+2.5;
 float th=bayer8(cell)*.9375+.03,white=step(th,clamp(s,0.,1.)),reach=.55*(1.-smoothstep(.8,1.,uProgress)),fringe=step(th,s+reach)*(1.-white);
 gl_FragColor=vec4(mix(uEdge,uBody,white),1.)*max(white,fringe);}`;
