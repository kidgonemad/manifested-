/*! Human in Motion. (c) 2026 @eichiyorozu. All rights reserved.
Terms of use: https://human-in-motion.ai/terms.html
You may not copy, change, re-upload or sell our parts of the page: the code, the 3D body, the clothes, the hair, the pictures and the motion data. You may not take them out of the page to use them in another product, or to train an AI model, and you may not remove the credits or the license notes.
Parts made by others keep their own licenses, and those licenses win over these terms: see Credits on the page and licenses/. The muscle and bone shapes and the soft body data are CC BY-SA 4.0: licenses/muscles-and-bones.txt */
function T(e,t){let s=new Map,c=new Map,v=`#include <common>
#include <skinning_pars_vertex>
varying vec3 vN, vV;
void main() {
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
vN = transformedNormal;
#include <begin_vertex>
#include <skinning_vertex>
#include <project_vertex>
vV = - mvPosition.xyz;
}`,r=(a,n)=>{let o=a.userData.bend;if(!a.isSkinnedMesh&&!o)return n;let x=n.uuid+(o?.id??""),i=c.get(x);return i||(i=n.clone(),n.isShaderMaterial&&(i.uniforms=n.uniforms,i.vertexShader=v),o&&(i.onBeforeCompile=o.ht,i.customProgramCacheKey=()=>"bend "+o.id),c.set(x,i),i)};return{begin(){for(let[a,n]of s)!n.visible&&++n.userData.idle>600&&(t.remove(n),s.delete(a)),n.visible=!1},show(a,n){let o=s.get(a);return o||(o=a.isSkinnedMesh?new e.SkinnedMesh(a.geometry,n):new e.Mesh(a.geometry,n),a.isSkinnedMesh&&(o.bind(a.skeleton,a.bindMatrix),o.bindMatrixInverse.copy(a.bindMatrixInverse),o.boundingSphere=a.boundingSphere),o.frustumCulled=!1,o.matrixAutoUpdate=o.matrixWorldAutoUpdate=!1,s.set(a,o),t.add(o)),o.geometry=a.geometry,o.matrixWorld.copy(a.matrixWorld),o.visible=!0,o.userData.idle=0,o.material=r(a,n),o},all(a){for(let[n,o]of s)o.visible&&(o.material=r(n,a))},dispose(){for(let a of c.values())a.dispose()}}}var K={dir:[-.5065,.6157,.6037],size:15.1*Math.PI/180,amount:.65,tint:[1,1,1]},we=17.2*Math.PI/180,ne={w:256,h:128,top:44.7555};async function ze(e,t=ne.top){let s=new Image;s.src=e,await s.decode();let{w:c,h:v}=ne,r=t,a=document.createElement("canvas");a.width=c,a.height=v;let n=a.getContext("2d",{willReadFrequently:!0});n.drawImage(s,0,0,c,v);let o=n.getImageData(0,0,c,v).data,x=new Float32Array(3*c*v);for(let i=0;i<v;i++)for(let p=0;p<c;p++)for(let g=0;g<3;g++)x[3*(i*c+p)+g]=r*(o[4*((v-1-i)*c+p)+g]/255)**3;return x}var le=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],de=(e,t,s)=>{for(let c=0,v=0;c<t;c++)for(let r=0;r<e;r++,v++){let a=((c+.5)/t-.5)*Math.PI,n=((r+.5)/e-.5)*2*Math.PI,o=Math.cos(a);s(v,[o*Math.cos(n),Math.sin(a),o*Math.sin(n)],o*2*Math.PI*Math.PI/e/t)}};function ke(e,t,s,c,v=K.dir,r=K.size,a=K.tint){let n=e.slice(),o=Math.cos(r),x=.012,i=[],p=0;de(t,s,(g,A,k)=>{let u=Math.min(Math.max((le(A,v)-o)/x+.5,0),1);u&&(i.push([g,u]),p+=u*k*le(A,v))});for(let[g,A]of i)for(let k=0;k<3;k++)n[3*g+k]+=A*c*a[k]*Math.PI/p;return n}var ue=[.7,1.5],d=64,R=128,z=6,G=8,ce=.06,_=[.25,.5],y=e=>e.toFixed(2);function Me({THREE:e,renderer:t,size:s=2048}){let c=e.NearestFilter,v=new e.WebGLRenderTarget(s,s,{minFilter:c,magFilter:c});v.depthTexture=new e.DepthTexture(s,s,e.UnsignedIntType),v.depthTexture.minFilter=v.depthTexture.magFilter=c;let r=new e.OrthographicCamera(-1,1,1,-1,0,4),a=new e.Scene,n=new e.MeshBasicMaterial({side:e.DoubleSide,colorWrite:!1}),o=T(e,a),x=new e.Vector3,i=new e.Vector3,p=new e.Vector3,g=new e.Vector3,A=new e.Color,k=Math.tan(K.size);a.matrixWorldAutoUpdate=!1;let u={uKeyMap:{value:v.depthTexture},uKeyMat:{value:new e.Matrix4},uKeyBox:{value:new e.Vector4(1,4,s,k)},uKeyDir:{value:new e.Vector3(0,1,0)},uKeyCol:{value:new e.Vector3().setScalar(K.amount)},uHairMap:{value:null},uHairMat:{value:new e.Matrix4},uHairOn:{value:0},uFloorTint:{value:new e.Vector3(1,1,1)},uDeep:{value:null},uPool:{value:null},uPoolAt:{value:new e.Vector3(0,1,R)},uFlat:{value:0},uStandMat:{value:new e.Matrix4},uStandTo:{value:new e.Matrix4},uStandOf:{value:new e.Vector4},uSkinFx:{value:new e.Vector4(1,1,1,1)},uLab:{value:new e.Vector4(Math.tan(K.size)**2/4,Math.sin(K.size),1,1)},uRim:{value:new e.Vector4(0,1,0,0)}},q=new e.WebGLRenderTarget(s/2,s/2,{minFilter:c,magFilter:c,type:e.HalfFloatType,depthBuffer:!1});u.uDeep.value=q.texture;let D=new e.ShaderMaterial({side:e.DoubleSide,depthTest:!1,depthWrite:!1,toneMapped:!1,transparent:!0,blending:e.CustomBlending,blendEquation:e.MaxEquation,blendSrc:e.OneFactor,blendDst:e.OneFactor,uniforms:{uKeyMap:u.uKeyMap,uKeyBox:u.uKeyBox},vertexShader:"void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }",fragmentShader:`uniform highp sampler2D uKeyMap; uniform vec4 uKeyBox; void main() { float v = gl_FragCoord.z; gl_FragColor = gl_FrontFacing ? vec4( 0.0, ( v - texelFetch( uKeyMap, ivec2( gl_FragCoord.xy * 2.0 ), 0 ).r ) * uKeyBox.y > ${y(ce)} ? 1.0 - v : 0.0, 0.0, 0.0 ) : vec4( 1.0 - v, 0.0, v, 0.0 ); }`}),j={type:e.HalfFloatType,depthBuffer:!1},O=new e.WebGLRenderTarget(2*d,d,{...j,minFilter:c,magFilter:c}),V=new e.WebGLRenderTarget(4*R,2*R,{...j,format:e.RedFormat}),W=new e.Camera,I=new e.Scene,F=new e.Scene,h=-1e3,w={value:Array.from({length:G},()=>new e.Vector3(h,0,0))},Z={depthTest:!1,depthWrite:!1,toneMapped:!1};u.uPool.value=V.texture;{let m=new e.Mesh(new e.BufferGeometry().setAttribute("position",new e.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),new e.ShaderMaterial({...Z,blending:e.NoBlending,uniforms:{uKeyMap:u.uKeyMap,uKeyBox:u.uKeyBox,uDeep:u.uDeep},vertexShader:"void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }",fragmentShader:`uniform highp sampler2D uKeyMap; uniform sampler2D uDeep; uniform vec4 uKeyBox;
void main() {
  float q = uKeyBox.z / ${(d*16).toFixed(1)}, n = 0.0, z = 0.0; vec4 g = vec4( 0.0 ); ivec2 c = ivec2( gl_FragCoord.xy ), m = ivec2( uKeyBox.z ) - 1; bool low = c.x >= ${d}; int s = int( 2.0 * q ); float e = float( s ) * 2.0 * uKeyBox.x / uKeyBox.z; c = ivec2( c.x % ${d}, c.y ) * 16;
  for ( int j = 0; j < 16; j ++ ) for ( int i = 0; i < 16; i ++ ) {
    if ( low && ( ( i | j ) & 1 ) == 1 ) continue; ivec2 a = ivec2( ( vec2( c + ivec2( i, j ) ) + 0.5 ) * q ); float d = texelFetch( uKeyMap, a, 0 ).r; if ( d >= 1.0 ) continue;
    if ( low ) { vec3 b = texelFetch( uDeep, a / 2, 0 ).rgb; g.xy += vec2( b.r > 0.0 ? max( 1.0 - b.r - d, 0.0 ) : 0.0, 1.0 ); if ( b.g > 0.0 ) { float t = b.b - 1.0 + b.g; n += 1.0; z += 1.0 - b.g; if ( t > 0.0 && t * uKeyBox.y < 0.25 ) g.z += t; } continue; }
    n += 1.0; z += d; if ( ( ( i ^ j ) & 1 ) == 1 ) continue;
    vec2 u = ( vec2( texelFetch( uKeyMap, min( a + ivec2( s, 0 ), m ), 0 ).r, texelFetch( uKeyMap, min( a + ivec2( 0, s ), m ), 0 ).r ) - d ) * uKeyBox.y / e, w = step( abs( u ), vec2( 3.0 ) ); g += vec4( u * w, w );
  }
  gl_FragColor = vec4( n / ( low ? 64.0 : 256.0 ), z / max( n, 1.0 ) * uKeyBox.y, low ? 0.5 * uKeyBox.y * vec2( g.x / max( g.y, 1.0 ), g.z / max( n, 1.0 ) ) : g.xy / max( g.zw, 1.0 ) );
}`}));m.frustumCulled=!1,I.add(m);let M=new Float32Array(6*G*d*d);for(let f=0;f<2*G*d*d;f++)M.set([f%d,Math.floor(f/d)%d,Math.floor(f/d/d)],3*f);let L=new e.Points(new e.BufferGeometry().setAttribute("position",new e.BufferAttribute(M,3)),new e.ShaderMaterial({...Z,transparent:!0,blending:e.CustomBlending,blendSrc:e.OneFactor,blendDst:e.OneFactor,uniforms:{tCell:{value:O.texture},uKeyBox:u.uKeyBox,uPoolAt:u.uPoolAt,uStandTo:u.uStandTo,uStandOf:u.uStandOf,uPlane:w},vertexShader:`uniform sampler2D tCell; uniform vec4 uKeyBox; uniform vec3 uPoolAt, uPlane[${G}]; varying vec4 vC, vK; varying vec2 vAt, vUp;
void main() {
  gl_Position = vec4( 2.0, 2.0, 0.0, 1.0 ); gl_PointSize = 1.0; int f = int( position.z ) / 2; vec3 o = uPlane[f]; if ( o.x < - 100.0 ) return; bool two = ( int( position.z ) & 1 ) == 1; ivec2 a = ivec2( position.xy ); vec4 b = texelFetch( tCell, a + ivec2( ${d}, 0 ), 0 ), c = two ? vec4( b.xy, 0.0, 0.0 ) : texelFetch( tCell, a, 0 ); if ( c.x <= 0.0 ) return;
  vec2 q = ( ( position.xy + 0.5 ) / ${y(d/2)} - 1.0 ) * uKeyBox.x; float k = o.x + dot( o.yz, q ) - c.y;
  vec2 e = uKeyBox.w * o.yz; float R = uKeyBox.w * k / ( 1.0 - min( dot( e, e ), 0.87 ) ), cell = 2.0 * uKeyBox.x / ${y(d)}, px = 2.0 * uPoolAt.y / uPoolAt.z; if ( k + R * length( o.yz ) < ${y(_[0])} ) return;

  vK = vec4( q, two ? b.w : b.z, two ? max( c.y - texelFetch( tCell, a, 0 ).y, 0.0 ) : 0.0 ); vC = vec4( c.x * cell * cell, c.zw, k ); gl_PointSize = 2.0 * ( R + cell + px ) / px; vUp = o.yz; vAt = vec2( f % 4, f / 4 ); gl_Position = vec4( ( ( ( q + e * R - vec2( 0.0, uPoolAt.x ) ) / uPoolAt.y * 0.5 + 0.5 + vAt ) / vec2( 4.0, 2.0 ) ) * 2.0 - 1.0, 0.0, 1.0 );
}`,fragmentShader:`uniform sampler2D tCell; uniform vec4 uKeyBox, uStandOf; uniform vec3 uPoolAt; uniform mat4 uStandTo; varying vec4 vC, vK; varying vec2 vAt, vUp; ${fe}
void main() {
  vec2 h = gl_FragCoord.xy - vAt * uPoolAt.z; if ( min( h.x, h.y ) < 0.0 || max( h.x, h.y ) > uPoolAt.z ) discard;
  vec2 s = ( h * 2.0 / uPoolAt.z - 1.0 ) * uPoolAt.y + vec2( 0.0, uPoolAt.x ) - vK.xy; float k = max( vC.w + dot( vUp, s ), 0.02 ), r = uKeyBox.w * k; vec2 w = - s / r; float f = 1.0 + uKeyBox.w * uKeyBox.w * dot( w, w );
  float a = clamp( ( r - length( s ) ) * ${y(d/2)} / uKeyBox.x + 0.5, 0.0, 1.0 ) * smoothstep( ${y(_[0])}, ${y(_[1])}, k - vK.z ) * vC.x / ( 3.141593 * r * r ) * max( 1.0 - dot( s, vC.yz ) / k, 0.0 );
  if ( vK.w > 0.0 ) { vec2 u = ( ( vK.xy - s * vK.w / k ) / uKeyBox.x * 0.5 + 0.5 ) * ${y(d)}; ivec2 i = ivec2( floor( u ) ); if ( min( i.x, i.y ) >= 0 && max( i.x, i.y ) < ${d} ) a *= 1.0 - texelFetch( tCell, i, 0 ).x; }
  if ( vAt.x + vAt.y < 0.5 && a > 0.0 ) { vec3 p = ( uStandTo * vec4( s + vK.xy, 0.0, 1.0 ) ).xyz; p -= uStandTo[2].xyz * p.y / uStandTo[2].y; a *= 1.0 - standCut( p, mat3( uStandTo ) * vec3( - s, k ), 2.0 * uKeyBox.x / ${y(d)} ); }
  gl_FragColor = vec4( a * max( 1.0 + uKeyBox.w * dot( vUp, w ), 0.0 ) * ( 1.0 + uKeyBox.w * uKeyBox.w ) / ( f * f ), 0.0, 0.0, 1.0 );
}`}));L.frustumCulled=!1,F.add(L)}let Y=2*d*d,H=F.children[0].geometry;return{uniforms:u,map:v,hair(m){let M=m?.uniforms;u.uHairOn.value=+!!M,M&&(u.uHairMap.value=M.uDeep.value,u.uHairMat.value=M.uDeepMat.value)},draw(m,M,L,f,B=null,U=!0){f=Math.ceil(f*5-1e-6)/5,x.fromArray(M).normalize(),i.fromArray(L),r.left=r.bottom=-f,r.right=r.top=f,r.far=2*f+1,r.position.copy(i).addScaledVector(x,f+.5),r.lookAt(i),r.updateMatrixWorld();let P=2*f/s;p.setFromMatrixColumn(r.matrixWorld,0),g.setFromMatrixColumn(r.matrixWorld,1);let S=p.dot(r.position),Q=g.dot(r.position);r.position.addScaledVector(p,Math.round(S/P)*P-S).addScaledVector(g,Math.round(Q/P)*P-Q),r.updateMatrixWorld(),r.updateProjectionMatrix(),o.begin();for(let l of m)l.updateWorldMatrix(!0,!1),o.show(l,n);let E=t.getRenderTarget(),ee=t.autoClear,te=t.shadowMap.autoUpdate;t.shadowMap.autoUpdate=!1,t.autoClear=!0,t.setRenderTarget(v),t.render(a,r),u.uKeyDir.value.copy(x),u.uKeyBox.value.set(f,r.far,s,Math.tan(K.size)),u.uPoolAt.value.set(.2*f,1.6*f,R);for(let l of w.value)l.set(h,0,0);let b=(l,N,X)=>{let $=N.dot(x);$>0&&w.value[l].set((N.dot(r.position)-X)/$,N.dot(p)/$,N.dot(g)/$)},C=t.getClearAlpha();if(t.getClearColor(A),t.setClearColor(0,0),u.uStandOf.value.set(1,1,0,0),B){B.updateWorldMatrix(!0,!1);let l=B.matrixWorld.elements,[N,X,$,re]=B.userData.form;u.uStandMat.value.set(l[0],0,l[8],l[12],0,1,0,0,l[2],0,l[10],l[14],0,0,0,1).invert(),u.uStandTo.value.multiplyMatrices(u.uStandMat.value,r.matrixWorld),u.uStandOf.value.set(N,X,$*l[5],re);for(let J=re?1:z-1;J<z;J++)b(J,i.set(0,1,0),J*$*l[5]);let ie=l[12]*l[8]+l[14]*l[10];l[8]*x.x+l[10]*x.z>0?b(z,i.set(l[8],0,l[10]),ie+X):b(z,i.set(-l[8],0,-l[10]),-ie);let oe=l[0]*x.x+l[2]*x.z>0?1:-1;b(z+1,i.set(oe*l[0],0,oe*l[2]),oe*(l[12]*l[0]+l[14]*l[2])+N)}b(0,i.set(0,1,0),0),u.uFlat.value=u.uStandOf.value.z,U?o.all(D):o.begin(),t.setRenderTarget(q),t.render(a,r),H.setDrawRange(0,B?G*Y:Y),t.setRenderTarget(O),t.render(I,W),t.setRenderTarget(V),t.render(F,W),t.setClearColor(A,C),t.setRenderTarget(E),t.autoClear=ee,t.shadowMap.autoUpdate=te,u.uKeyMat.value.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse)},ground(m,M,L){let f=new e.Mesh(new e.PlaneGeometry(12,12).rotateX(-Math.PI/2),new e.ShaderMaterial({uniforms:{...m,uW:{value:L},uNight:{value:new e.Vector4(0,0,0,0)}},transparent:!0,depthWrite:!1,toneMapped:!1,vertexShader:"varying float vZ; varying vec2 vAt; void main() { vAt = position.xz; vec4 p = modelViewMatrix * vec4( position, 1.0 ); vZ = - p.z; gl_Position = projectionMatrix * p; }",fragmentShader:`varying float vZ; varying vec2 vAt; uniform vec4 uNight; uniform float uW; ${M}
void main() {
  vec4 n = nearAll( - vZ ); float w = uNight.a > 0.0 ? ${ue[0].toFixed(3)} : uW, f = ( 1.0 - w * ( 1.0 - n.z ) ) * ( 1.0 - ( 1.0 - w ) * ( 1.0 - n.x ) / max( uNearOn, 0.01 ) );

  if ( uNight.a > 0.0 ) { float r = dot( vAt, vAt ) / ${(ue[1]**2).toFixed(3)}; gl_FragColor = linearToOutputTexel( vec4( uNight.rgb * ( 1.0 + uNight.a * vec3( 1.06, 1.0, 0.9 ) / ( ( 1.0 + r ) * ( 1.0 + r ) ) ) * f, 1.0 ) ); gl_FragColor.rgb += ( fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5 ) / 255.0; return; }
  gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 - pow( f, 1.0 / 2.2 ) );
}`}));return f.position.y=9e-4,f.renderOrder=-.4,f.frustumCulled=!1,f},dispose(){v.depthTexture.dispose();for(let m of[v,q,O,V,n,D,o])m.dispose();for(let m of[I,F])m.children[0].geometry.dispose(),m.children[0].material.dispose()}}}var fe=`
float standUp( vec3 p, vec2 e ) {
  float h = uStandOf.z, v = - 1.0; e += step( abs( e ), vec2( 1e-4 ) ) * 2e-4; vec2 x = ( vec2( - uStandOf.x, uStandOf.x ) - p.x ) / e.x, z = ( vec2( 0.0, uStandOf.y ) - p.z ) / e.y;
  for ( int i = 0; i < ${z-1}; i ++ ) { float y = h * float( i + 1 ) - p.y, z0 = z.x + uStandOf.w * float( i ) / e.y, l = max( max( min( x.x, x.y ), min( z0, z.y ) ), 0.0 ); if ( y > 0.0 && l < min( max( x.x, x.y ), max( z0, z.y ) ) ) v = max( v, y / max( l, 1e-3 ) ); }
  return v;
}
float standCut( vec3 p, vec3 e, float soft ) { return uStandOf.z > 0.0 ? clamp( ( standUp( p, e.xz ) - e.y ) / soft + 0.5, 0.0, 1.0 ) : 0.0; }`,ve=`uniform highp sampler2D uKeyMap; uniform mat4 uKeyMat; uniform vec4 uKeyBox; uniform vec3 uKeyDir; uniform highp sampler2D uHairMap; uniform mat4 uHairMat; uniform float uHairOn;
float keyZ( vec2 c ) { float d = texelFetch( uKeyMap, clamp( ivec2( c * uKeyBox.z ), ivec2( 0 ), ivec2( int( uKeyBox.z ) - 1 ) ), 0 ).r; return d >= 1.0 ? 1000.0 : d * uKeyBox.y; }

float keyUp( vec3 b, vec3 a, vec2 o, float near ) {
  float k = b.z * uKeyBox.y - keyZ( b.xy + o * 0.5 / uKeyBox.x ); if ( near < 0.5 ) return k;
  vec2 c = a.xy + o / 0.6; if ( c.x < 0.0 || c.y < 0.0 || c.x > 1.0 || c.y > 1.0 ) return k; float d = textureLod( uHairMap, c, 0.0 ).r; return d < 1.0 && a.z - d > 0.004 ? max( k, a.z - d ) : k;
}
uniform sampler2D uDeep;

float keyMeet( vec3 b, vec2 o, float k ) {
  float d = texelFetch( uDeep, clamp( ivec2( ( b.xy + o * 0.5 / uKeyBox.x ) * uKeyBox.z * 0.5 ), ivec2( 0 ), ivec2( int( uKeyBox.z ) / 2 - 1 ) ), 0 ).r, e = ( b.z - 1.0 + d ) * uKeyBox.y;
  return max( d <= 0.0 || e > k ? k : e > 0.0 ? e : 0.5 * k, length( o ) / uKeyBox.w );
}
vec2 keyAt( vec3 p, vec3 n, float j ) {
  float face = dot( n, uKeyDir ), e = 2.0 * uKeyBox.x / uKeyBox.z; vec3 q = ( uKeyMat * vec4( p + n * ( 0.0015 + e ), 1.0 ) ).xyz * 0.5 + 0.5; if ( any( lessThan( q.xy, vec2( 0.0 ) ) ) || any( greaterThan( q.xy, vec2( 1.0 ) ) ) ) return vec2( 1.0, 0.0 );
  vec3 X = normalize( vec3( uKeyMat[0].x, uKeyMat[1].x, uKeyMat[2].x ) ), Y = normalize( vec3( uKeyMat[0].y, uKeyMat[1].y, uKeyMat[2].y ) ); vec2 g = vec2( dot( n, X ), dot( n, Y ) ) / max( face, 0.05 ), m = vec2( dot( n, X ), dot( n, Y ) );
  vec3 ha = ( uHairMat * vec4( p + n * 0.0015, 1.0 ) ).xyz; float hn = uHairOn * step( abs( ha.x - 0.5 ), 0.6 ) * step( abs( ha.y - 0.5 ), 0.6 ) * step( 0.0, ha.z );
  float s = 0.0, t = 0.0, far = uKeyBox.w * 0.3, turn = j * 6.283185;

  for ( int i = 0; i < 12; i ++ ) { float r = pow( ( float( i ) + 0.5 ) / 12.0, 1.2 ) * far, a = float( i ) * 2.399963 + turn; vec2 o = r * vec2( cos( a ), sin( a ) ); float k = keyUp( q, ha, o, hn ), h = k + dot( g, o ); if ( h > 0.001 + 0.1 * r && k * uKeyBox.w > 0.9 * r ) { s += 1.0 / max( keyMeet( q, o, k ), 0.004 ); t += 1.0; } }

  float d = 0.0015 + e, thick = max( keyUp( ( uKeyMat * vec4( p - n * d, 1.0 ) ).xyz * 0.5 + 0.5, ha, vec2( 0.0 ), 0.0 ) + d * max( - face, 0.0 ), 0.0 ); if ( t < 0.5 ) return vec2( 1.0, thick );

  float u = t / s, w = max( uKeyBox.w * u, 1.5 * e ), l = 0.0, all = 0.0; for ( int i = 0; i < 16; i ++ ) { float r = sqrt( ( float( i ) + 0.5 ) / 16.0 ) * w, a = float( i ) * 2.399963 + turn; vec2 o = r * vec2( cos( a ), sin( a ) ); float k = keyUp( q, ha, o, hn ), c = max( face + dot( m, o ) * uKeyBox.w / w, 0.0 ) + 0.002; all += c; if ( k + dot( g, o ) < 0.001 + 0.08 * u ) l += c; }
  return vec2( l / all, thick );
}

uniform sampler2D uPool; uniform vec4 uStandOf; uniform vec3 uPoolAt; uniform float uFlat; uniform mat4 uStandMat, uStandTo;${fe}

float keyNear( float k, vec3 f ) { return 1.0 - mix( smoothstep( ${y(_[0])}, ${y(_[1])}, k + f.y ), smoothstep( ${y(_[0])}, ${y(_[1])}, k - f.z ), f.x ); }

vec2 keyLow( vec3 c, vec2 o, float reach ) {
  ivec2 a = clamp( ivec2( ( c.xy + o * 0.5 / uKeyBox.x ) * uKeyBox.z ), ivec2( 0 ), ivec2( int( uKeyBox.z ) - 1 ) ); float f = texelFetch( uKeyMap, a, 0 ).r; if ( f >= 1.0 ) return vec2( - 1.0, 0.0 );
  vec3 d = texelFetch( uDeep, a / 2, 0 ).rgb; float k = ( c.z - f ) * uKeyBox.y, e = ( c.z - 1.0 + d.r ) * uKeyBox.y; if ( k > e && d.r > 0.0 && e > 0.0 ) k = 0.5 * ( k + e ); if ( k > 0.0 && k < reach || d.g <= 0.0 ) return vec2( k, 0.0 );
  float l = ( c.z - 1.0 + d.g ) * uKeyBox.y, h = d.b > 0.0 ? ( c.z - d.b ) * uKeyBox.y : l; if ( l <= 0.0 ) return vec2( k, 0.0 ); if ( h > 0.0 && l - h > 0.25 && h < reach ) return vec2( h + 0.03, 1.0 ); return vec2( h > 0.0 && l > h && l - h < 0.25 ? 0.5 * ( l + h ) : l, 1.0 );
}

float keyPool( vec2 q, int n ) {
  vec2 c = ( ( q * uKeyBox.x - vec2( 0.0, uPoolAt.x ) ) / uPoolAt.y * 0.5 + 0.5 ) * uPoolAt.z - 0.5; c = clamp( c, vec2( 1.0 ), vec2( uPoolAt.z - 2.01 ) );
  vec2 f = fract( c ), i = floor( c ) + 0.5 + vec2( n % 4, n / 4 ) * uPoolAt.z, a = f * f, b = a * f, w0 = ( 1.0 - 3.0 * f + 3.0 * a - b ) / 6.0, w1 = ( 4.0 - 6.0 * a + 3.0 * b ) / 6.0, w3 = b / 6.0, g1 = 1.0 - w0 - w1, g0 = w0 + w1, z = uPoolAt.z * vec2( 4.0, 2.0 ), h0 = ( i - 1.0 + w1 / g0 ) / z, h1 = ( i + 1.0 + w3 / g1 ) / z;
  return g0.y * ( g0.x * textureLod( uPool, h0, 0.0 ).r + g1.x * textureLod( uPool, vec2( h1.x, h0.y ), 0.0 ).r ) + g1.y * ( g0.x * textureLod( uPool, vec2( h0.x, h1.y ), 0.0 ).r + g1.x * textureLod( uPool, h1, 0.0 ).r );
}

float keyStand( vec3 p, bool floor, float j ) {
  float top = ${(z-1).toFixed(1)} * uStandOf.z - p.y; if ( uStandOf.z <= 0.0 || top <= 0.0 ) return 1.0; p = ( uStandMat * vec4( p, 1.0 ) ).xyz; vec2 d = normalize( ( mat3( uStandMat ) * uKeyDir ).xz );
  if ( distance( p.xz, vec2( 0.0, 0.5 * uStandOf.y ) ) > length( vec2( uStandOf.x, 0.5 * uStandOf.y ) ) + top * ${y(1/Math.tan(Math.asin(K.dir[1])-K.size))} ) return 1.0;
  const float S = ${K.dir[1].toFixed(4)}, C = ${Math.sqrt(1-K.dir[1]**2).toFixed(4)}, R = ${Math.tan(K.size).toFixed(4)}, T = C * C - R * R * S * S; vec2 f = floor ? vec2( S, C ) : vec2( 1.0, 0.0 ), sum = vec2( 0.0 ); vec3 g = vec3( C * f.x, 0.5 * ( C * f.y - S * f.x ), - S * f.y / 3.0 );
  for ( int k = 0; k < 8; k ++ ) {
    float t = R * inversesqrt( T ) * ( ( float( k ) + j ) * 0.25 - 1.0 ), m = 1.0 / ( 1.0 + t * t * S * S ), w = sqrt( max( R * R - t * t * T, 0.0 ) ), lo = ( t * t * C * S - w ) * m, hi = ( t * t * C * S + w ) * m, u = standUp( p, d + t * vec2( - d.y, d.x ) ), v = u > 0.0 ? clamp( ( u * C - S ) / ( C + u * S ), lo, hi ) : lo;
    sum += vec2( hi * ( g.x + hi * ( g.y + hi * g.z ) ) ) - vec2( v * ( g.x + v * ( g.y + v * g.z ) ), lo * ( g.x + lo * ( g.y + lo * g.z ) ) );
  }
  return sum.x / sum.y;
}

bool keyHigh( vec3 p, vec3 n ) { if ( uStandOf.z <= 0.0 ) return false; if ( p.y > 0.01 || n.y < 0.9 ) return true; p = ( uStandMat * vec4( p, 1.0 ) ).xyz; return abs( p.x ) < uStandOf.x && p.z > 0.0 && p.z < uStandOf.y; }

float keyFloor( vec3 p, vec3 n, float j, bool high ) {
  float face = dot( n, uKeyDir ); if ( face <= 0.0 ) return 1.0; vec3 q = ( uKeyMat * vec4( p, 1.0 ) ).xyz, f = vec3( 0.0 ); int i = 0;

  if ( high ) {
    float y = p.y / uFlat, z = dot( vec4( uStandMat[0].z, uStandMat[1].z, uStandMat[2].z, uStandMat[3].z ), vec4( p, 1.0 ) );
    if ( n.y > 0.9 ) i = uStandOf.w > 0.0 ? clamp( int( y + 0.5 ), 1, ${z-1} ) : ${z-1}; else if ( abs( dot( vec3( uStandMat[0].x, uStandMat[1].x, uStandMat[2].x ), n ) ) > 0.7 ) i = ${z+1}; else if ( uStandOf.w <= 0.0 || z < 0.02 || z > uStandOf.y - 0.02 ) i = ${z};
    else { i = clamp( int( y ), 1, ${z-2} ); f.x = clamp( y - float( i ), 0.0, 1.0 ); f.yz = vec2( f.x, 1.0 - f.x ) * uFlat / uKeyDir.y; }
  }
  float shut = keyPool( q.xy, i ), reach = ${y(_[1])} + f.z; if ( f.x > 0.0 ) shut = mix( shut, keyPool( q.xy, i + 1 ), f.x );

  float open = high ? 1.0 : keyStand( p, true, j ); bool hide = open < 1.0; vec3 at = hide ? ( uStandMat * vec4( p, 1.0 ) ).xyz : p;
  q = q * 0.5 + 0.5; if ( all( greaterThan( q.xy, vec2( 0.0 ) ) ) && all( lessThan( q.xy, vec2( 1.0 ) ) ) ) {
    float s = 0.0, t = 0.0, l = 0.0, turn = j * 6.283185, z = q.z * uKeyBox.y, c = 0.5 / uKeyBox.x; vec2 g = vec2( dot( n, vec3( uKeyMat[0].x, uKeyMat[1].x, uKeyMat[2].x ) ), dot( n, vec3( uKeyMat[0].y, uKeyMat[1].y, uKeyMat[2].y ) ) ) * uKeyBox.x / max( face, 0.05 );
    for ( int i = 0; i < 12; i ++ ) { float r = pow( ( float( i ) + 0.5 ) / 12.0, 1.2 ) * uKeyBox.w * reach, a = float( i ) * 2.399963 + turn; vec2 o = r * vec2( cos( a ), sin( a ) ); float k = keyLow( q, o, reach ).x; if ( k > 1.5 * r && k + dot( g, o ) > 0.0 ) { float m = keyNear( k, f ); s += m * k; t += m; } }
    float w = max( uKeyBox.w * s / max( t, 0.01 ), 3.0 * uKeyBox.x / uKeyBox.z ); if ( t > 0.01 ) for ( int i = 0; i < 16; i ++ ) {
      float r = sqrt( ( float( i ) + 0.5 ) / 16.0 ) * w, a = float( i ) * 2.399963 + turn; vec2 o = r * vec2( cos( a ), sin( a ) ), k = keyLow( q, o, reach ); if ( k.x <= 2.0 * r || k.x + dot( g, o ) <= 0.0 ) continue; float m = keyNear( k.x, f ) * max( 1.0 + dot( g, o ) * uKeyBox.w / w, 0.0 );
      if ( k.y > 0.5 && z - keyZ( q.xy + o * c * ( z - keyZ( q.xy + o * c ) ) / k.x ) > k.x + ${y(ce)} ) continue;
      l += hide ? m * ( 1.0 - standCut( at, mat3( uStandTo ) * vec3( o, k.x ), 0.01 ) ) : m;
    }
    shut += l / 16.0;
  }
  return max( open - shut, 0.0 );
}`,Se=`
#ifndef RIM_OPEN
#define RIM_OPEN 1.0
#endif
uniform vec4 uLab, uRim;
uniform vec3 uKeyDir, uKeyCol, uFloorTint; uniform vec4 uSkinFx, uStandOf; uniform mat4 uStandMat;


float overFloor( vec3 p, float ny ) {
  float h = p.y, q = 0.5 - 0.5 * ny; q *= q;
  if ( uStandOf.z > 0.0 ) { p = ( uStandMat * vec4( p, 1.0 ) ).xyz; float side = max( abs( p.x ) - uStandOf.x, 0.0 ) + max( p.z - uStandOf.y, 0.0 );
    for ( int i = uStandOf.w > 0.0 ? 0 : ${z-2}; i < ${z-1}; i ++ ) { float t = p.y - uStandOf.z * float( i + 1 ); if ( t > - 0.01 ) h = min( h, max( t, 0.0 ) + 2.0 * ( side + max( uStandOf.w * float( i ) - p.z, 0.0 ) ) ); } }
  return 1.0 - 0.7 * q * q * exp( - 10.0 * max( h, 0.0 ) );
}
`,xe=.014,be=e=>`{ vec4 kn = nearAll( vViewPosition.z ); vec3 kd = normalize( ( viewMatrix * vec4( uKeyDir, 0.0 ) ).xyz ), kc = uKeyCol * kn.z, k0 = reflectedLight.directDiffuse; float kr = material.roughness; IncidentLight kl; kl.direction = kd; kl.color = kc * PI; kl.visible = true;
  material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / max( material.dfg.x + material.dfg.y, 1e-3 ) - 1.0 );
  material.roughness = sqrt( sqrt( pow4( kr ) + uLab.x ) );
  RE_Direct( kl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); material.roughness = kr;
${e?`
  { vec3 x = vec3( dot( mix( skinNs, geometryNormal, 0.5 ), kd ), dot( geometryNormal, kd ), dot( geometryNormal, kd ) ), w = uLab.y + sqrt( max( vSkinB.x, 0.0 ) ) * vec3( 1.0, 0.35, 0.2 ), f = clamp( ( x + w ) / ( 2.0 * w ), 0.0, 1.0 );
    vec3 ks = uKeyCol * mix( kn.zzz, vec3( nearSoft( vViewPosition.z, 0.0016, 0.5 * ( length( dFdx( vViewPosition.xy ) ) + length( dFdy( vViewPosition.xy ) ) ) ), kn.zz ), vec3( 0.549 * uSkinFx.x, 0.0, 0.0 ) );
    reflectedLight.directDiffuse = k0 + material.diffuseColor * ks * mix( w * f * f, x, step( w, x ) );

    reflectedLight.directDiffuse += uSkinFx.w * material.diffuseColor * uKeyCol * exp( - ( kn.w * 1000.0 + 1.0 ) / vec3( 3.7, 1.4, 0.7 ) ) * clamp( - x.g, 0.0, 1.0 ); }`:""}
  if ( uRim.w > 0.0 ) { IncidentLight rl; rl.direction = normalize( ( viewMatrix * vec4( uRim.xyz, 0.0 ) ).xyz ); rl.color = vec3( uRim.w * PI * nearOpen( vViewPosition.z ) * RIM_OPEN ); rl.visible = true; RE_Direct( rl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
}`,Ke=e=>`
reflectedLight.directSpecular *= uLab.${e?"z":"w"}; reflectedLight.indirectSpecular *= uLab.${e?"z":"w"};
float over = overFloor( cameraPosition - vViewPosition * mat3( viewMatrix ), dot( geometryNormal, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
{ vec3 dn = ( viewMatrix * vec4( 0.0, - 1.0, 0.0, 0.0 ) ).xyz; reflectedLight.indirectDiffuse += uSkinFx.z * ( 0.5 + 0.5 * dot( geometryNormal, dn ) ) * getIBLIrradiance( dn ) * ( uFloorTint - 1.0 ) * BRDF_Lambert( material.diffuseColor ); }
reflectedLight.indirectDiffuse *= over; reflectedLight.indirectSpecular *= over;`,Fe=e=>`
{ float nv = abs( dot( geometryNormal, geometryViewDir ) ); nv = 0.5 * ( nv + sqrt( nv * nv + 0.02 ) ); float a = exp( - uSkinFx.y * ${xe}${e==="vOcc"?" * mix( 0.4, 1.0, vNeck )":""} * smoothstep( 0.02, 0.12, dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ) / nv );
  vec3 kd = normalize( ( viewMatrix * vec4( uKeyDir, 0.0 ) ).xyz );
  float c = - dot( kd, geometryViewDir ), hg = 0.91 / pow( 1.09 - 0.6 * c, 1.5 );
  vec3 l = getIBLIrradiance( geometryNormal ) * 0.1591549 * open * over * ${e==="vOcc"?"mix( vOcc, 1.0 / max( vOcc, 0.3 ), seamK )":e} * ( 1.0 + diffuseColor.rgb ) + uKeyCol * nearAll( vViewPosition.z ).z * 0.25 * hg * smoothstep( - 0.3, 0.3, dot( geometryNormal, kd ) );
  reflectedLight.directDiffuse *= a; reflectedLight.indirectDiffuse *= a; reflectedLight.directSpecular *= a; reflectedLight.indirectSpecular = reflectedLight.indirectSpecular * a + 0.95 * ( 1.0 - a ) * l; }`;var me=.05,ye=.04,ae=3,se=4,Pe=`uniform sampler2D uNear; uniform vec4 uNearAt; uniform float uNearOn, uNearKey; vec4 nearIs = vec4( 1.0, 0.0, 1.0, 1.0 ); bool nearRead = false;
float nearZ( vec4 a ) { return a.a < 0.0 ? - a.g : a.g; }
vec4 nearAll( float z ) {
  if ( nearRead ) return nearIs; nearRead = true; float slope = fwidth( z ); if ( uNearOn <= 0.0 && uNearKey < 0.5 ) return nearIs;
  vec2 p = ( gl_FragCoord.xy - uNearAt.xy ) * 0.5 - 0.5, f = fract( p ); ivec2 i = ivec2( floor( p ) ), m = ivec2( uNearAt.zw ) - 1; vec4 s = vec4( 0.0 ); float t = 0.0;
  for ( int k = 0; k < 4; k ++ ) { ivec2 o = ivec2( k & 1, k >> 1 ); vec4 a = texelFetch( uNear, clamp( i + o, ivec2( 0 ), m ), 0 ); vec2 b = mix( 1.0 - f, f, vec2( o ) ); float d = ( nearZ( a ) - z ) / ( 0.002 + 2.0 * slope ), w = ( b.x * b.y + 0.02 ) / ( 0.01 + d * d * d * d ); s += w * abs( a ); t += w; }

  if ( t < 8.0 ) for ( int k = 0; k < 16; k ++ ) { ivec2 o = ivec2( k & 3, k >> 2 ) - 1; if ( ( o.x | o.y ) >= 0 && max( o.x, o.y ) < 2 ) continue; vec4 a = texelFetch( uNear, clamp( i + o, ivec2( 0 ), m ), 0 ); float d = ( nearZ( a ) - z ) / ( 0.002 + 2.0 * slope ), w = 0.1 / ( 0.01 + d * d * d * d ); s += w * abs( a ); t += w; }
  s /= t; nearIs = vec4( mix( 1.0, s.r, uNearOn ), z, mix( 1.0, s.b, uNearKey ), mix( 1.0, s.a, uNearKey ) ); return nearIs;
}
float nearOpen( float z ) { return nearAll( z ).r; }

float nearSoft( float z, float r, float mpp ) {
  float c = nearAll( z ).z, h = 0.5 * r / max( mpp, 1e-6 ); if ( uNearKey < 0.5 || h < 0.5 ) return c; vec2 p = ( gl_FragCoord.xy - uNearAt.xy ) * 0.5; ivec2 m = ivec2( uNearAt.zw ) - 1; float s = c, t = 1.0;
  for ( int k = 0; k < 6; k ++ ) { float a = float( k ) * 1.0471976 + 0.3; vec2 o = h * ( k % 2 == 0 ? 0.8 : 1.6 ) * vec2( cos( a ), sin( a ) ); vec4 e = texelFetch( uNear, clamp( ivec2( floor( p + o ) ), ivec2( 0 ), m ), 0 ); float d = ( e.g - z ) / ( 1.5 * r ), w = 1.0 / ( 1.0 + d * d * d * d ); s += w * e.b; t += w; }
  return s / t;
}
`;function Ne({THREE:e,renderer:t,reach:s=me,key:c=null}){let v=!!t.extensions.get("EXT_color_buffer_float"),r=e.NearestFilter,a=[],n={uNear:{value:null},uNearAt:{value:new e.Vector4(0,0,1,1)},uNearOn:{value:0},uNearKey:{value:0},...c?.uniforms},o=new e.ShaderMaterial({side:e.DoubleSide,blending:e.NoBlending,toneMapped:!1,vertexShader:"varying vec3 vN, vV; void main() { vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4( position, 1.0 ); vV = - p.xyz; gl_Position = projectionMatrix * p; }",fragmentShader:"varying vec3 vN, vV; void main() { vec3 n = normalize( vN ); gl_FragColor = vec4( ( gl_FrontFacing || dot( n, vV ) > 0.0 ? n : - n ) * 0.5 + 0.5, 1.0 ); }"}),x=o.clone();x.fragmentShader=x.fragmentShader.replace("0.5 + 0.5, 1.0 )","0.5 + 0.5, 0.0 )");let i={tDepth:{value:null},tN:{value:null},uP:{value:new e.Vector4},uQ:{value:new e.Vector4},uSize:{value:new e.Vector2},uWorld:{value:new e.Matrix4},uDo:{value:[1,0]},...c?.uniforms},p="void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }",g=`uniform sampler2D tDepth, tN; uniform vec4 uP, uQ; uniform vec2 uSize;
float zAt( ivec2 i ) { float d = texelFetch( tDepth, i, 0 ).r; return d >= 1.0 ? 1000.0 : uQ.y / ( d * 2.0 - 1.0 + uQ.x ); }
vec3 at( vec2 px, float z ) { vec2 c = px / uSize * 2.0 - 1.0; return vec3( ( c + uP.zw ) * uP.xy * z, - z ); }`,A=new e.ShaderMaterial({uniforms:i,vertexShader:p,depthTest:!1,depthWrite:!1,toneMapped:!1,fragmentShader:`${g}
${c?ve:""}
uniform mat4 uWorld; uniform vec2 uDo;
float arc( float x ) { x = clamp( x, - 1.0, 1.0 ); float a = abs( x ), r = ( - 0.156583 * a + 1.570796 ) * sqrt( 1.0 - a ); return x >= 0.0 ? r : 3.141593 - r; }
void main() {
  ivec2 i = ivec2( gl_FragCoord.xy ); float z = zAt( i ); if ( z > 900.0 ) { gl_FragColor = vec4( 1.0, 1000.0, 0.0, 1.0 ); return; }
  vec3 p = at( gl_FragCoord.xy, z ), v = normalize( - p ), n = normalize( texelFetch( tN, i, 0 ).xyz * 2.0 - 1.0 ); bool ground = texelFetch( tN, i, 0 ).a < 0.5; float R = uQ.w, px = min( R * uQ.z / z, 160.0 );

  int bx = i.x & 3, by = i.y & 3, h = ( ( ( bx ^ by ) & 1 ) << 3 ) | ( ( by & 1 ) << 2 ) | ( ( ( ( bx ^ by ) >> 1 ) & 1 ) << 1 ) | ( ( by >> 1 ) & 1 ); float ja = ( float( h ) + 0.5 ) / 16.0, jb = fract( ( float( bx + 4 * by ) + 0.5 ) * 0.618034 ), sum = 0.0; vec2 lit = vec2( 1.0, ground ? - 1.0 : 1.0 );

  ${c?"if ( uDo.y > 0.5 ) { vec3 w = ( uWorld * vec4( p, 1.0 ) ).xyz, o = normalize( mat3( uWorld ) * n ); bool high = ground && keyHigh( w, o ); if ( ground ) lit.x = keyFloor( w, o, ja, high ); else lit = keyAt( w, o, ja ); if ( ! ground || high && o.y < 0.9 ) lit.x *= keyStand( high ? w + 0.03 * o : w, false, ja ); }":""}

  bool skip = uDo.x < 0.5 || px < 1.5; if ( ground && ! skip ) { skip = true; for ( int k = 0; k < 8; k ++ ) { float a = ( float( k ) + ja ) * 0.785398; ivec2 j = clamp( ivec2( gl_FragCoord.xy + px * ( k % 2 == 0 ? 0.8 : 0.35 ) * vec2( cos( a ), sin( a ) ) ), ivec2( 0 ), ivec2( uSize ) - 1 ); if ( texelFetch( tN, j, 0 ).a > 0.5 && texelFetch( tDepth, j, 0 ).r < 1.0 ) { skip = false; break; } } }
  if ( skip ) { gl_FragColor = vec4( 1.0, z, lit ); return; }
  vec3 back = v - dot( v, n ) * n; back /= max( length( back ), 1e-4 );
  for ( int s = 0; s < ${ae}; s ++ ) {
    float a = ( float( s ) + ja ) * ${(Math.PI/ae).toFixed(6)}; vec2 w = vec2( cos( a ), sin( a ) );
    vec3 d = vec3( w, 0.0 ), o = d - dot( d, v ) * v, ax = normalize( cross( d, v ) ), pn = n - ax * dot( n, ax ); float l = max( length( pn ), 1e-4 ), cn = clamp( dot( pn, v ) / l, - 1.0, 1.0 ), g = sign( dot( o, pn ) ) * arc( cn );
    vec2 lo = vec2( cos( g - 1.570796 ), cos( g + 1.570796 ) ), hc = lo;
    for ( int k = 0; k < ${se}; k ++ ) {
      float t = ( float( k ) + jb ) / ${se}.0; vec2 e = w * max( t * t * px, 1.0 + float( k ) );
      for ( int q = 0; q < 2; q ++ ) {
        ivec2 j = ivec2( gl_FragCoord.xy + ( q == 0 ? e : - e ) ); if ( j.x < 0 || j.y < 0 || j.x >= int( uSize.x ) || j.y >= int( uSize.y ) ) continue;
        float y = zAt( j ); if ( y > 900.0 || texelFetch( tN, j, 0 ).a < 0.5 ) continue; vec3 u = at( vec2( j ) + 0.5, y ) - p; float m = length( u ), f = 1.0 - smoothstep( 0.4 * R, R, ground ? length( u - clamp( dot( u, back ), 0.0, dot( q == 0 ? w : - w, n.xy ) > 0.0 ? ${ye} : 0.0 ) * back ) : m );
        if ( q == 0 ) hc.y = max( hc.y, mix( lo.y, dot( u, v ) / m, f ) ); else hc.x = max( hc.x, mix( lo.x, dot( u, v ) / m, f ) );
      }
    }
    float h1 = - arc( hc.x ), h2 = arc( hc.y ), sg = sin( g ); h1 = g + max( h1 - g, - 1.570796 ); h2 = g + min( h2 - g, 1.570796 );
    sum += l * 0.25 * ( ( cn + 2.0 * h1 * sg - cos( 2.0 * h1 - g ) ) + ( cn + 2.0 * h2 * sg - cos( 2.0 * h2 - g ) ) );
  }
  gl_FragColor = vec4( clamp( sum / ${ae}.0, 0.0, 1.0 ), z, lit );
}`}),k=new e.ShaderMaterial({uniforms:{tA:{value:null},uLast:{value:0},tN:i.tN,uP:i.uP,uSize:i.uSize},vertexShader:p,depthTest:!1,depthWrite:!1,toneMapped:!1,fragmentShader:`uniform sampler2D tA, tN; uniform vec4 uP; uniform vec2 uSize; uniform int uLast;
void main() {
  ivec2 i = ivec2( gl_FragCoord.xy ), m = ivec2( uSize ) - 1; vec4 c = texelFetch( tA, i, 0 );

  if ( c.g > 900.0 ) { vec4 o = vec4( 1.0, 1000.0, 1.0, 1.0 ); if ( uLast == 1 ) for ( int v = - 1; v <= 1; v ++ ) for ( int u = - 1; u <= 1; u ++ ) { vec4 a = texelFetch( tA, clamp( i + ivec2( u, v ), ivec2( 0 ), m ), 0 ); if ( a.g < o.g ) o = a; } if ( o.g < 900.0 ) o.r = pow( min( 1.02 * o.r, 1.0 ), 1.4 ); gl_FragColor = o; return; }
  vec3 n = normalize( texelFetch( tN, i, 0 ).xyz * 2.0 - 1.0 ); vec2 q = 2.0 / uSize * uP.xy * c.g, g = n.xy / max( n.z, 0.15 ) * q; vec4 s = vec4( 0.0 ); float t = 0.0, e = 0.0015 + 0.5 * ( q.x + abs( g.x ) + abs( g.y ) );
  for ( int v = - 2; v < 2; v ++ ) for ( int u = - 2; u < 2; u ++ ) { int x = u + uLast, y = v + uLast; vec4 a = texelFetch( tA, clamp( i + ivec2( x, y ), ivec2( 0 ), m ), 0 ); if ( a.a * c.a < 0.0 ) continue; float d = abs( a.g - c.g - dot( g, vec2( x, y ) ) ) / e, w = 1.0 / ( 1.0 + d * d * d * d ); s += w * a; t += w; }
  s /= t; gl_FragColor = vec4( uLast == 1 ? pow( min( 1.02 * s.r, 1.0 ), 1.4 ) : s.r, c.g, s.ba );
}`}),u=new e.Scene,q=new e.Scene,D=new e.Mesh(new e.BufferGeometry().setAttribute("position",new e.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3))),j=new e.Camera,O=T(e,u),V=new e.Color,W=new e.Vector2;D.frustumCulled=!1,q.add(D),u.matrixWorldAutoUpdate=!1;let I=()=>{let h={depthBuffer:!1,minFilter:r,magFilter:r,type:e.HalfFloatType,format:e.RGBAFormat},w=new e.WebGLRenderTarget(1,1,{minFilter:r,magFilter:r});return w.depthTexture=new e.DepthTexture(1,1,e.UnsignedIntType),w.depthTexture.minFilter=w.depthTexture.magFilter=r,{g:w,a:new e.WebGLRenderTarget(1,1,h),b:new e.WebGLRenderTarget(1,1,h)}},F={uniforms:n,slots:a,on:v,reach:s,amount:1,render(h,w,[Z,Y,H,m],M=0,{ground:L=[],shadow:f=!1}={}){if(f&&=!!c,F.off(),!v||!(F.on||f)||!h.length)return;let B=t.getPixelRatio(),U=Math.max(1,Math.ceil(H*B/2)),P=Math.max(1,Math.ceil(m*B/2)),S=a[M]??=I();for(let C of["g","a","b"])S[C].setSize(U,P);let Q=t.getRenderTarget(),E=t.autoClear,ee=t.shadowMap.autoUpdate,te=t.getClearAlpha();t.getClearColor(V),t.shadowMap.autoUpdate=!1,t.autoClear=!0,O.begin();for(let C of h)C.updateWorldMatrix(!0,!1),O.show(C,o);for(let C of L)C.updateWorldMatrix(!0,!1),O.show(C,x);t.setRenderTarget(S.g),t.render(u,w);let b=w.projectionMatrix.elements;i.tDepth.value=S.g.depthTexture,i.tN.value=S.g.texture,i.uSize.value.set(U,P),i.uWorld.value.copy(w.matrixWorld),i.uDo.value=[+F.on,+f],i.uP.value.set(1/b[0],1/b[5],b[8],b[9]),i.uQ.value.set(b[10],b[14],b[5]*P/2,F.reach),D.material=A,t.setRenderTarget(S.a),t.render(q,j),D.material=k;for(let[C,l,N]of[[S.a,S.b,0],[S.b,S.a,1]])k.uniforms.tA.value=C.texture,k.uniforms.uLast.value=N,t.setRenderTarget(l),t.render(q,j);t.setRenderTarget(Q),t.setClearColor(V,te),t.autoClear=E,t.shadowMap.autoUpdate=ee,t.getSize(W),n.uNear.value=S.a.texture,n.uNearAt.value.set(Z*B,(W.y-Y-m)*B,U,P),n.uNearOn.value=F.on?F.amount:0,n.uNearKey.value=+f},off(){n.uNearOn.value=n.uNearKey.value=0},dispose(){for(let h of a)if(h){h.g.depthTexture.dispose();for(let w of["g","a","b"])h[w].dispose()}for(let h of[o,x,A,k,O])h.dispose();D.geometry.dispose()}};return F}export{K as a,we as b,ne as c,ze as d,ke as e,Me as f,Se as g,be as h,Ke as i,Fe as j,Pe as k,Ne as l};
