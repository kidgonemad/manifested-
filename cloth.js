/* Live cloth: a coarse sewing-pattern cage solved with XPBD. The detailed pants ride on it.
   Units are metres, y is up. Everything runs on the main thread in typed arrays. */
const FORM=[[0.1195,0.6924,0.0001,0.1591,0.4969,-0.0181,0.0819,0.0551],[-0.1195,0.6924,0.0001,-0.1591,0.4969,-0.0181,0.0819,0.0551],[0.0825,0.8865,-0.0059,0.1184,0.7233,-0.0029,0.1037,0.0827],[-0.0825,0.8865,-0.0059,-0.1184,0.7233,-0.0029,0.1037,0.0827],[0.1656,0.4853,-0.0223,0.2032,0.3315,-0.0605,0.0515,0.0531],[-0.1656,0.4853,-0.0223,-0.2032,0.3315,-0.0605,0.0515,0.0531],[0.2078,0.3142,-0.0579,0.2369,0.0809,-0.0526,0.0481,0.0288],[-0.2078,0.3142,-0.0579,-0.2369,0.0809,-0.0526,0.0481,0.0288],[0.2303,0.0445,-0.0642,0.2666,0.011,0.1434,0.0464,0.0173],[-0.2303,0.0445,-0.0642,-0.2666,0.011,0.1434,0.0464,0.0173],[0.2959,0.0181,-0.0061,0.3075,0.0134,0.127,0.0133,0.0207],[-0.2959,0.0181,-0.0061,-0.3075,0.0134,0.127,0.0133,0.0207],[0.0677,0.8921,-0.0062,0.0607,1.0604,0.026,0.1136,0.081],[-0.0677,0.8921,-0.0062,-0.0607,1.0604,0.026,0.1136,0.081],[0.0767,0.8491,-0.0299,0.0267,0.8456,-0.0525,0.1056,0.0733],[-0.0767,0.8491,-0.0299,-0.0267,0.8456,-0.0525,0.1056,0.0733],[0,0.8817,-0.0039,0,1.0305,0.0176,0.1195,0.114],[0.0335,0.9517,0.0214,0.0415,1.2036,0.0092,0.1038,0.1051],[-0.0335,0.9517,0.0214,-0.0415,1.2036,0.0092,0.1038,0.1051]];
const ns0=p=>p.ns;
class Cloth{
  constructor(H,buf,B){
    const p=H.phys,F=(o,n)=>new Float32Array(buf,B+o,n),U=(o,n)=>new Uint16Array(buf,B+o,n);
    this.n=p.n;this.nb=p.bones;this.ns=p.ns;this.p=p;
    this.X=F(p.x,p.bones*3);this.x=this.X.slice(0,p.n*3);this.o=this.x.slice();this.v=new Float32Array(p.n*3);
    this.e=U(p.e,p.ne*2);this.el=F(p.el,p.ne);this.b=U(p.b,p.nb*2);this.bl=F(p.bl,p.nb);this.l=U(p.l,p.nl*2);this.ll=F(p.ll,p.nl);this.f=U(p.f,p.nf*3);
    this.w=new Float32Array(p.n).fill(1);
    for(const[o,k]of p.chains)for(let i=o;i<o+k;i++)this.w[i]=2.5;
    let top=0;for(let i=p.ns;i<p.ns+p.nt;i++)top=Math.max(top,this.X[i*3+1]);
    this.pin=p.pin?p.pin.slice():[];if(!p.pin)for(let i=p.ns;i<p.ns+p.nt;i++)if(this.X[i*3+1]>top-.035)this.pin.push(i);this.top=p.H||top;
    this.lift=this.base=p.lift===undefined?.2:p.lift;this.held=true;this.body=true;this.grab=null;this.tween=0;this.sub=8;this.ax=0;
    for(let i=0;i<p.n;i++)this.x[i*3+1]+=this.lift;this.o.set(this.x);
    // frames: a reference neighbour per cage vertex, plus vertex normals
    this.ref=new Uint16Array(p.n);const best=new Float32Array(p.n).fill(-2),X=this.X;
    const tryRef=(i,j)=>{const dx=X[j*3]-X[i*3],dy=X[j*3+1]-X[i*3+1],dz=X[j*3+2]-X[i*3+2],s=Math.abs(dy)/Math.hypot(dx,dy,dz);if(s>best[i]){best[i]=s;this.ref[i]=j}};
    for(let k=0;k<p.ne;k++){tryRef(this.e[2*k],this.e[2*k+1]);tryRef(this.e[2*k+1],this.e[2*k])}
    this.N=new Float32Array(p.n*3);this.R0=new Float32Array(p.n*9);this.R1=new Float32Array(p.n*9);this.frames(X,this.R0);
    this.W=64;this.Hh=Math.ceil(p.bones/64);const sz=this.W*this.Hh*4;this.tp=new Float32Array(sz);this.tq=new Float32Array(sz);this.tr=new Float32Array(sz);
    for(let i=0;i<p.bones;i++)for(let k=0;k<3;k++)this.tr[i*4+k]=X[i*3+k];
    const deg=new Uint8Array(p.n);this.adj=new Int32Array(p.n*12).fill(-1);for(let k=0;k<p.ne;k++)for(const[i,j]of[[this.e[2*k],this.e[2*k+1]],[this.e[2*k+1],this.e[2*k]]])if(deg[i]<12)this.adj[i*12+deg[i]++]=j;
    this.head=new Int32Array(1<<14);this.next=new Int32Array(p.n);this.pa=new Uint16Array(p.n*48);this.pd=new Float32Array(p.n*24);this.np=0;
    this.q=new Float32Array(p.bones*4);this.over(H,buf,B);this.form(p.form||FORM);this.rig();this.skin();
  }
  normals(x){const N=this.N,f=this.f;N.fill(0);for(let k=0;k<f.length;k+=3){const a=f[k]*3,b=f[k+1]*3,c=f[k+2]*3,ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],vx=x[c]-x[a],vy=x[c+1]-x[a+1],vz=x[c+2]-x[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const i of[a,b,c]){N[i]+=nx;N[i+1]+=ny;N[i+2]+=nz}}}
  frames(x,R){this.normals(x);const N=this.N,ns=this.p.ns+this.p.nt;
    for(let i=0;i<ns;i++){const a=i*3,r=this.ref[i]*3;let nx=N[a],ny=N[a+1],nz=N[a+2],l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;let tx=x[r]-x[a],ty=x[r+1]-x[a+1],tz=x[r+2]-x[a+2],d=tx*nx+ty*ny+tz*nz;tx-=d*nx;ty-=d*ny;tz-=d*nz;l=Math.hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l;
      const k=i*9;R[k]=tx;R[k+1]=ty;R[k+2]=tz;R[k+3]=nx;R[k+4]=ny;R[k+5]=nz;R[k+6]=ty*nz-tz*ny;R[k+7]=tz*nx-tx*nz;R[k+8]=tx*ny-ty*nx}}
  skin(){const p=this.p,ns=p.ns+p.nt,q=this.q,X=this.X,T=this.tie,xs=this.x,x=this.xd||(this.xd=new Float32Array(p.n*3));x.set(xs);if(this.ty)for(let k=0;k<T.length;k++){const a=T[k][0]*3;x[a]=this.ty[k*3];x[a+1]=this.ty[k*3+1];x[a+2]=this.ty[k*3+2]}if(p.ds){const e=this.ev===undefined?1:this.ev;this.ev=e+((this.held?1:0)-e)*.12;if(this.ev>.02)this.even(x,p.ds,this.ev)}this.frames(x,this.R1);const A=this.R0,B=this.R1;
    for(let i=0;i<ns;i++){const k=i*9;/* M = B^T A as columns: rotates rest into now */
      const m=(r,c)=>B[k+r]*A[k+c]+B[k+3+r]*A[k+3+c]+B[k+6+r]*A[k+6+c],m0=m(0,0),m4=m(1,1),m8=m(2,2),t=m0+m4+m8;let a,b,c,w;
      if(t>0){const s=.5/Math.sqrt(t+1);w=.25/s;a=(m(2,1)-m(1,2))*s;b=(m(0,2)-m(2,0))*s;c=(m(1,0)-m(0,1))*s}
      else if(m0>m4&&m0>m8){const s=2*Math.sqrt(1+m0-m4-m8);w=(m(2,1)-m(1,2))/s;a=.25*s;b=(m(0,1)+m(1,0))/s;c=(m(0,2)+m(2,0))/s}
      else if(m4>m8){const s=2*Math.sqrt(1+m4-m0-m8);w=(m(0,2)-m(2,0))/s;a=(m(0,1)+m(1,0))/s;b=.25*s;c=(m(1,2)+m(2,1))/s}
      else{const s=2*Math.sqrt(1+m8-m0-m4);w=(m(1,0)-m(0,1))/s;a=(m(0,2)+m(2,0))/s;b=(m(1,2)+m(2,1))/s;c=.25*s}
      q[i*4]=a;q[i*4+1]=b;q[i*4+2]=c;q[i*4+3]=w}
    if(p.pin){ // sewn pieces: share the turn with the neighbours, so a thin tip never spins on its own
      const A=this.adj,Q=this.q2||(this.q2=new Float32Array(p.bones*4));for(let r=0;r<(p.qs||2);r++){Q.set(q);for(let i=0;i<ns;i++){const k=i*4;let a=Q[k]*2,b=Q[k+1]*2,c=Q[k+2]*2,w=Q[k+3]*2;for(let g=i*12;g<i*12+12;g++){const j=A[g]*4;if(j<0)break;if(j>=ns*4)continue;const s=Q[k]*Q[j]+Q[k+1]*Q[j+1]+Q[k+2]*Q[j+2]+Q[k+3]*Q[j+3]<0?-1:1;a+=s*Q[j];b+=s*Q[j+1];c+=s*Q[j+2];w+=s*Q[j+3]}const l=Math.hypot(a,b,c,w)||1;q[k]=a/l;q[k+1]=b/l;q[k+2]=c/l;q[k+3]=w/l}}}
    // cords: shortest turn from the rest direction to the current one
    for(const[o,n]of p.chains)for(let i=0;i<n;i++){const a=(o+Math.max(0,i-1))*3,b=(o+Math.min(n-1,i+1))*3;let ux=X[b]-X[a],uy=X[b+1]-X[a+1],uz=X[b+2]-X[a+2],vx=x[b]-x[a],vy=x[b+1]-x[a+1],vz=x[b+2]-x[a+2],lu=Math.hypot(ux,uy,uz)||1,lv=Math.hypot(vx,vy,vz)||1;ux/=lu;uy/=lu;uz/=lu;vx/=lv;vy/=lv;vz/=lv;
      let w=1+ux*vx+uy*vy+uz*vz,qx=uy*vz-uz*vy,qy=uz*vx-ux*vz,qz=ux*vy-uy*vx;if(w<1e-3){w=1e-3;qx+=.02}const l=Math.hypot(qx,qy,qz,w),k=(o+i)*4;q[k]=qx/l;q[k+1]=qy/l;q[k+2]=qz/l;q[k+3]=w/l}
    // pouches and clips: rigid, carried by the cloth around them
    const P=this.tp;
    p.frames.forEach((js,m)=>{const i=p.n+m;let a=0,b=0,c=0,w=0,px=0,py=0,pz=0;const r=js[0]*4;for(const j of js){const k=j*4,s=q[k]*q[r]+q[k+1]*q[r+1]+q[k+2]*q[r+2]+q[k+3]*q[r+3]<0?-1:1;a+=s*q[k];b+=s*q[k+1];c+=s*q[k+2];w+=s*q[k+3]}
      const l=Math.hypot(a,b,c,w)||1;a/=l;b/=l;c/=l;w/=l;q[i*4]=a;q[i*4+1]=b;q[i*4+2]=c;q[i*4+3]=w;
      for(const j of js){const dx=X[i*3]-X[j*3],dy=X[i*3+1]-X[j*3+1],dz=X[i*3+2]-X[j*3+2],tx=2*(b*dz-c*dy),ty=2*(c*dx-a*dz),tz=2*(a*dy-b*dx);px+=x[j*3]+dx+w*tx+b*tz-c*ty;py+=x[j*3+1]+dy+w*ty+c*tx-a*tz;pz+=x[j*3+2]+dz+w*tz+a*ty-b*tx}
      const n=js.length;P[i*4]=px/n;P[i*4+1]=py/n;P[i*4+2]=pz/n});
    for(let i=0;i<p.n;i++){P[i*4]=x[i*3];P[i*4+1]=x[i*3+1];P[i*4+2]=x[i*3+2]}this.tq.set(q)}
  /* How much the cloth is squeezed or stretched, and which way: a small tensor per cage point in the rest pose. The shader folds the fabric by it. */
  squeeze(){const x=this.xd,X=this.X,e=this.e,N=(this.p.ns+this.p.nt),m=this.el.length,T=this.tt||(this.tt=new Float32Array(this.W*this.Hh*8)),A=this.sa||(this.sa=new Float32Array(N*7)),off=this.W*this.Hh*4;A.fill(0);
    for(let k=0;k<m;k++){const i=e[2*k],j=e[2*k+1];if(i>=N||j>=N)continue;const a=i*3,b=j*3;let dx=X[a]-X[b],dy=X[a+1]-X[b+1],dz=X[a+2]-X[b+2];const L=Math.sqrt(dx*dx+dy*dy+dz*dz);if(L<1e-5)continue;const ux=x[a]-x[b],uy=x[a+1]-x[b+1],uz=x[a+2]-x[b+2];let c=1-Math.sqrt(ux*ux+uy*uy+uz*uz)/L;c=c>.5?.5:c<-.4?-.4:c;dx/=L;dy/=L;dz/=L;
      for(const q of[i*7,j*7]){A[q]+=c*dx*dx;A[q+1]+=c*dy*dy;A[q+2]+=c*dz*dz;A[q+3]+=c*dx*dy;A[q+4]+=c*dx*dz;A[q+5]+=c*dy*dz;A[q+6]++}}
    let mx=0;for(let i=0;i<N;i++){const q=i*7,f=2/(A[q+6]||1),a=i*4,b=off+a;const g=(t,v)=>{T[t]+=(v*f-T[t])*.3;const z=T[t]<0?-T[t]:T[t];if(z>mx)mx=z};g(a,A[q]);g(a+1,A[q+1]);g(a+2,A[q+2]);g(b,A[q+3]);g(b+1,A[q+4]);g(b+2,A[q+5])}
    this.live=mx<.02?0:1}
  even(x,m,f){ // draw the movement a little smoother than the points move, so no zigzag shows between them (cords and straps keep their own place)
    const X=this.X,n=this.p.ns,A=this.adj,D=this.dd||(this.dd=new Float32Array(n*3)),s=.55*f;for(let r=0;r<m;r++){for(let i=0;i<n;i++){let a=0,b=0,c=0,k=0;for(let g=i*12;g<i*12+12;g++){const j=A[g];if(j<0)break;if(j>=n)continue;const q=j*3;a+=x[q]-X[q];b+=x[q+1]-X[q+1];c+=x[q+2]-X[q+2];k++}const q=i*3;if(k<3){D[q]=x[q];D[q+1]=x[q+1];D[q+2]=x[q+2];continue}D[q]=(1-s)*x[q]+s*(X[q]+a/k);D[q+1]=(1-s)*x[q+1]+s*(X[q+1]+b/k);D[q+2]=(1-s)*x[q+2]+s*(X[q+2]+c/k)}x.set(D)}}
  ease(){ // laces only: slow drift passes, shaking does not
    const x=this.x,T=this.tie,V=this.td,Y=this.ty||(this.ty=Float32Array.from({length:T.length*3},(_,k)=>x[T[k/3|0][0]*3+k%3]));
    for(let k=0;k<T.length;k++){const a=T[k][0]*3,b=k*3;let d=0;for(let c=0;c<3;c++){Y[b+c]+=V[b+c];d+=(x[a+c]-Y[b+c])**2}d=Math.sqrt(d);const f=T[k][1]<2?1:Math.min(1,.10+d/.012);for(let c=0;c<3;c++)Y[b+c]+=(x[a+c]-Y[b+c])*f}}
  pairs(){const x=this.x,X=this.X,n=this.n,c=.040,H=this.head,M=H.length-1,nx=this.next,R=this.p.rad||.031;H.fill(-1);let np=0;const max=this.pd.length,nn=this.p.ns+this.p.nt;
    const h=(a,b,d)=>((a*73856093)^(b*19349663)^(d*83492791))&M;
    for(let i=0;i<nn;i++){const a=Math.floor(x[i*3]/c),b=Math.floor(x[i*3+1]/c),d=Math.floor(x[i*3+2]/c);
      for(let u=-1;u<2;u++)for(let s=-1;s<2;s++)for(let t=-1;t<2;t++){let j=H[h(a+u,b+s,d+t)];while(j>=0){const dx=x[i*3]-x[j*3],dy=x[i*3+1]-x[j*3+1],dz=x[i*3+2]-x[j*3+2];if(dx*dx+dy*dy+dz*dz<c*c&&np<max){const ex=X[i*3]-X[j*3],ey=X[i*3+1]-X[j*3+1],ez=X[i*3+2]-X[j*3+2],r=Math.min(R,.92*Math.sqrt(ex*ex+ey*ey+ez*ez));let near=r<=.004;if(r<R&&!near)for(let q=i*12;q<i*12+12;q++){const m=this.adj[q];if(m<0)break;if(m===j){near=true;break}}if(!near){this.pa[np*2]=i;this.pa[np*2+1]=j;this.pd[np++]=r}}j=nx[j]}}
      const k=h(a,b,d);nx[i]=H[k];H[k]=i}
    this.np=np}
  /* Ties slide over the strap and the pouches. Pouches carry a small height map, the strap a row of flat patches. */
  over(H,buf,B){const p=this.p,m=p.pouch.length;this.pm=m;{const raw=new Int8Array(buf,B+p.ph,m*252),Q=this.ph=new Float32Array(m*252);for(let g=0;g<m;g++){let A=Float32Array.from(raw.subarray(g*252,g*252+252),q=>q<=-90?-99:q);for(let it=0;it<14;it++){const D=A.slice();for(let a=0;a<14;a++)for(let c=0;c<18;c++)for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const e=a+u,f=c+v;if(e<0||f<0||e>13||f>17)continue;const h=A[e*18+f]-15*Math.hypot(u,v);if(h>D[a*18+c])D[a*18+c]=h}A=D}
      for(let it=0;it<2;it++){const D=A.slice();for(let a=0;a<14;a++)for(let c=0;c<18;c++){let s=0,w=0;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const e=a+u,f=c+v,k=(u?1:2)*(v?1:2);if(e<0||f<0||e>13||f>17)continue;s+=k*A[e*18+f];w+=k}D[a*18+c]=Math.max(A[a*18+c]-2,s/w)}A=D}Q.set(A.map(h=>h*.001),g*252)}}const F=(o,n)=>new Float32Array(buf,B+o,n),k=p.ns_pad;
    this.sp=F(p.sp,k*3);this.so=F(p.so,k*3);this.su=F(p.su,k*3);this.sb=new Uint16Array(buf,B+p.sb,k*3);this.sw=F(p.sw,k*3);this.sq=new Float32Array(k*9);
    this.tie=[];for(const[o,n]of p.chains)for(let i=o;i<o+n;i++)this.tie.push([i,i-o]);if(p.flap){const root=new Set(p.velcro.filter(q=>q[3]===0).map(q=>q[0]));for(let i=p.ns;i<p.ns+p.nt;i++)this.tie.push([i,root.has(i)?2:9])}this.tv=new Int32Array(this.tie.length).fill(-1);this.tn=new Float32Array(this.tie.length*4);this.td=new Float32Array(this.tie.length*3);this.hg=p.hg?new Float32Array(buf,B+p.hg,ns0(p)):null;this.th=new Float32Array(this.tie.length).fill(p.gap||.011);
    // lining vertices that sit under the outer cloth, and the outer vertex each one hides behind
    const X=this.X,ns=p.ns;this.normals(X);const N=this.N;this.tk=[];this.tl=[];this.ti=[];
    if(!p.flap)for(let i=ns;i<ns+p.nt;i++){if(X[i*3+1]>.915)continue;let b=0,bd=9;for(let j=0;j<ns;j++){const d=(X[i*3]-X[j*3])**2+(X[i*3+1]-X[j*3+1])**2+(X[i*3+2]-X[j*3+2])**2;if(d<bd){bd=d;b=j}}
      const l=Math.hypot(N[b*3],N[b*3+1],N[b*3+2]),d=((X[i*3]-X[b*3])*N[b*3]+(X[i*3+1]-X[b*3+1])*N[b*3+1]+(X[i*3+2]-X[b*3+2])*N[b*3+2])/l;if(d<.004){this.ti.push(i);this.tk.push(b);this.tl.push(-.005)}}
    this.n1=new Float32Array(ns*3)}
  aim(){ // once per step: outer-cloth normals, nearest vertices, strap patches in their current place
    const p=this.p,ns=p.ns,x=this.x,N=this.N,U=this.n1,A=this.adj;this.normals(x);for(let i=0;i<ns*3;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;U[i]=N[i]/l;U[i+1]=N[i+1]/l;U[i+2]=N[i+2]/l}
    const D=(i,j)=>{const a=x[i*3]-x[j*3],b=x[i*3+1]-x[j*3+1],c=x[i*3+2]-x[j*3+2];return a*a+b*b+c*c};
    for(let k=0;k<this.ti.length;k++){const i=this.ti[k];let v=this.tk[k],bd=D(i,v);for(let g=0;g<6;g++){let b=v;for(let q=v*12;q<v*12+12;q++){const j=A[q];if(j<0)break;if(j<ns){const d=D(i,j);if(d<bd*.8){bd=d;b=j}}}if(b===v)break;v=b}this.tk[k]=v}
    const o=this.xp||(this.xp=x.slice()),G=this.tn,V=this.td,R2=.0049;for(let k=0;k<this.tie.length;k++){const i=this.tie[k][0]*3;let w=0,a=0,b=0,c=0,d=0,e=0,f=0,g=0,hh=0;const HG=this.hg;
      for(let j=0;j<ns*3;j+=3){const u=x[i]-x[j],t=x[i+1]-x[j+1],m=x[i+2]-x[j+2],r2=u*u+t*t+m*m;if(r2>R2)continue;let q=1-r2/R2;q*=q*q;w+=q;if(HG)hh+=q*HG[j/3];a+=q*U[j];b+=q*U[j+1];c+=q*U[j+2];d+=q*(x[j]*U[j]+x[j+1]*U[j+1]+x[j+2]*U[j+2]);e+=q*(x[j]-o[j]);f+=q*(x[j+1]-o[j+1]);g+=q*(x[j+2]-o[j+2])}
      this.tv[k]=w>.02?1:-1;if(w<=.02){V[k*3]=V[k*3+1]=V[k*3+2]=0;continue}if(HG)this.th[k]=hh/w+.002;const l=Math.hypot(a,b,c)||1;G[k*4]=a/l;G[k*4+1]=b/l;G[k*4+2]=c/l;G[k*4+3]=d/l;V[k*3]=e/w;V[k*3+1]=f/w;V[k*3+2]=g/w}
    o.set(x);
    if(!this.strapOn)return;const q=this.q,P=this.tp,X=this.X,S=this.sq,n=p.ns_pad;
    for(let k=0;k<n;k++){let a=0,b=0,c=0;for(let m=0;m<3;m++){const i=this.sb[k*3+m],w=this.sw[k*3+m];if(w<.001)continue;const dx=this.sp[k*3]-X[i*3],dy=this.sp[k*3+1]-X[i*3+1],dz=this.sp[k*3+2]-X[i*3+2],r=this.turn(i,dx,dy,dz,1);a+=w*(r[0]+P[i*4]);b+=w*(r[1]+P[i*4+1]);c+=w*(r[2]+P[i*4+2])}
      const i=this.sb[k*3];S[k*9]=a;S[k*9+1]=b;S[k*9+2]=c;let r=this.turn(i,this.so[k*3],this.so[k*3+1],this.so[k*3+2],1);S[k*9+3]=r[0];S[k*9+4]=r[1];S[k*9+5]=r[2];r=this.turn(i,this.su[k*3],this.su[k*3+1],this.su[k*3+2],1);S[k*9+6]=r[0];S[k*9+7]=r[1];S[k*9+8]=r[2]}}
  turn(i,x,y,z,s){const q=this.q,a=q[i*4]*s,b=q[i*4+1]*s,c=q[i*4+2]*s,w=q[i*4+3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x),R=this._r||(this._r=[0,0,0]);R[0]=x+w*tx+b*tz-c*ty;R[1]=y+w*ty+c*tx-a*tz;R[2]=z+w*tz+a*ty-b*tx;return R}
  sheets(){ // the lining stays behind the outer cloth, wherever the cloth goes
    const x=this.x,U=this.n1,T=this.ti;for(let k=0;k<T.length;k++){const a=T[k]*3,v=this.tk[k]*3,dx=x[a]-x[v],dy=x[a+1]-x[v+1],dz=x[a+2]-x[v+2],nx=U[v],ny=U[v+1],nz=U[v+2],d=dx*nx+dy*ny+dz*nz,e=d-this.tl[k];if(e<=0||dx*dx+dy*dy+dz*dz-d*d>.0012)continue;const c=Math.min(e*.3,.004),q=c*.9,o=this.o;x[a]-=nx*c;x[a+1]-=ny*c;x[a+2]-=nz*c;x[v]+=nx*c*.5;x[v+1]+=ny*c*.5;x[v+2]+=nz*c*.5;o[a]-=nx*q;o[a+1]-=ny*q;o[a+2]-=nz*q;o[v]+=nx*q*.5;o[v+1]+=ny*q*.5;o[v+2]+=nz*q*.5;for(let m=0;m<3;m++)x[a+m]-=(x[a+m]-o[a+m]-x[v+m]+o[v+m])*.15}}
  /* A lace point lies on whatever is under it. Two rules stop it from buzzing: the correction moves the
     previous position too, so being pushed out never turns into speed, and touching costs it its own motion. */
  cords(){const x=this.x,o=this.o,p=this.p,T=this.tie,n=p.n,V=this.td,G=this.tn,S=this.sq,GP=.006,tch=this.tc||(this.tc=new Float32Array(T.length));
    const push=(i,nx,ny,nz,c)=>{const a=i*3;x[a]+=nx*c;x[a+1]+=ny*c;x[a+2]+=nz*c;c*=.94;o[a]+=nx*c;o[a+1]+=ny*c;o[a+2]+=nz*c};
    for(let k=0;k<T.length;k++){const i=T[k][0],r=T[k][1];tch[k]*=.6;if(r<2)continue;
      if(this.tv[k]>0&&r>3){const d=x[i*3]*G[k*4]+x[i*3+1]*G[k*4+1]+x[i*3+2]*G[k*4+2]-G[k*4+3],e=this.th[k]-d;if(e>0&&e<.09){push(i,G[k*4],G[k*4+1],G[k*4+2],Math.min(e*.35,.003));tch[k]=1}else if(e>-.004)tch[k]=Math.max(tch[k],.5)}
      if(!this.strapOn)continue;const mid=k+1<T.length&&T[k+1][1]>r;
      for(let h=0;h<(mid?2:1);h++){const j=h?i+1:i;let X=x[i*3],Y=x[i*3+1],Z=x[i*3+2];if(h){X=(X+x[j*3])*.5;Y=(Y+x[j*3+1])*.5;Z=(Z+x[j*3+2])*.5}
        let sx=0,sy=0,sz=0,sw=0,bs=0;const add=(e,nx,ny,nz)=>{const w=e*e+1e-9;sx+=w*nx;sy+=w*ny;sz+=w*nz;sw+=w;if(e>bs)bs=e};
        for(let m=0;m<p.ns_pad;m++){const q=m*9,dx=X-S[q],dy=Y-S[q+1],dz=Z-S[q+2],r2=dx*dx+dy*dy+dz*dz;if(r2>.0020)continue;const s=dx*S[q+3]+dy*S[q+4]+dz*S[q+5],u=Math.abs(dx*S[q+6]+dy*S[q+7]+dz*S[q+8]);if(s>GP||s<-.03||u>.030||r2-s*s-u*u>.0003)continue;const e=GP-s-Math.max(0,u-.019)*1.6;if(e>0)add(e,S[q+3],S[q+4],S[q+5])}
        for(let m=0;m<this.pm;m++){const b=n+m,dx=X-this.tp[b*4],dy=Y-this.tp[b*4+1],dz=Z-this.tp[b*4+2];if(dx*dx+dy*dy+dz*dz>.04)continue;const R=this.turn(b,dx,dy,dz,-1),g=p.pouch[m],e0=R[0]+this.X[b*3]-g.p[0],e1=R[1]+this.X[b*3+1]-g.p[1],e2=R[2]+this.X[b*3+2]-g.p[2],
          s=e0*g.o[0]+e2*g.o[2],t=(e0*g.t[0]+e2*g.t[2])*100+6.5,u=e1*100+13.5;if(t<0||u<0||t>=13||u>=17)continue;const ti=t|0,ui=u|0,ft=t-ti,fu=u-ui,Q=m*252+ti*18+ui,H=this.ph,hi=(H[Q]*(1-fu)+H[Q+1]*fu)*(1-ft)+(H[Q+18]*(1-fu)+H[Q+19]*fu)*ft,e=hi+GP-s;
          if(e<=0||e>.06)continue;const O=this.turn(b,g.o[0],0,g.o[2],1);add(e,O[0],O[1],O[2])}
        if(!sw)continue;const l=Math.hypot(sx,sy,sz)||1,c=Math.min(bs*.35,.003);sx/=l;sy/=l;sz/=l;push(i,sx,sy,sz,c);if(h)push(j,sx,sy,sz,c);tch[k]=1;if(h)tch[k+1]=1}}
    for(let k=0;k<T.length;k++){const f=tch[k]*.30;if(f<.01)continue;const a=T[k][0]*3,q=1/this.sub;for(let c=0;c<3;c++)x[a+c]-=(x[a+c]-o[a+c]-V[k*3+c]*q)*f}}
  /* Zip and velcro. The zip is a list of point pairs from top to bottom: pairs below the slider are held together.
     Velcro is a set of short links; they let go from the loose end first, or one by one when pulled hard. */
  rig(){const p=this.p,X=this.X;if(p.roll){this.roll=[p.roll.a,p.roll.a];this.rollTo=this.roll.slice();this.arm=new Int8Array(p.n).fill(-1);for(const[i,s]of p.roll.sleeve)this.arm[i]=s}this.zipAt=this.zipTo=0;this.vel=this.velTo=0;this.held0=null;if(p.velcro&&p.velcro.length){this.off=new Uint8Array(p.velcro.length)}
    if(p.zip){const Z=p.zip,n=Z.length;let L=[0];for(let k=1;k<n;k++){const a=Z[k][0]*3,b=Z[k-1][0]*3;L.push(L[k-1]+Math.hypot(X[a]-X[b],X[a+1]-X[b+1],X[a+2]-X[b+2]))}this.zs=L.map(v=>v/L[n-1]);
      const left=new Set(Z.map(q=>q[0])),right=new Set(Z.map(q=>q[1]));this.lap=[];for(let i=0;i<p.ns;i++){let bd=9,bk=0;for(let k=0;k<n;k++){const a=Z[k][0]*3,d=Math.hypot(X[i*3]-X[a],X[i*3+1]-X[a+1],X[i*3+2]-X[a+2]);if(d<bd){bd=d;bk=k}}if(bd>.11)continue;const s=left.has(i)?-1:right.has(i)?1:X[i*3]<X[Z[bk][0]*3]?-1:1;if(X[i*3+2]<X[Z[bk][0]*3+2]-.09)continue;this.lap.push([i,s,1-bd/.11,this.zs[bk]])}}}
  cuffY(s,k='y'){const r=this.p.roll;return r[k+'0'][s]+(r[k+'1'][s]-r[k+'0'][s])*this.roll[s]}
  gear(dt){const p=this.p;if(this.roll)for(let s=0;s<2;s++)this.roll[s]+=Math.max(-dt*1.2,Math.min(dt*1.2,this.rollTo[s]-this.roll[s]));if(p.zip)this.zipAt+=Math.max(-dt*1.1,Math.min(dt*1.1,this.zipTo-this.zipAt));if(this.off){const v=this.vel;this.vel+=Math.max(-dt*1.4,Math.min(dt*1.1,this.velTo-this.vel));if(this.vel<v||this.vel===0&&this.velTo===0&&v>0)this.off.fill(0)}}
  fasten(h){const p=this.p,x=this.x;
    if(p.zip)p.zip.forEach(([a,b],k)=>{if(this.zs[k]<this.zipAt-1e-4)return;a*=3;b*=3;for(let c=0;c<3;c++){const m=(x[a+c]+x[b+c])*.5;x[a+c]+=(m-x[a+c])*.8;x[b+c]+=(m-x[b+c])*.8}});
    if(this.off){const V=p.velcro,o=1.02-this.vel*1.04;for(let k=0;k<V.length;k++){const q=V[k],root=q[3]===0;if(!root&&(this.off[k]||q[3]>o))continue;const a=q[0]*3,b=q[1]*3;let dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2];const L=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,e=L-q[2];if(!root&&this.grab&&e>.020){this.off[k]=1;continue}const s=-Math.max(-.004,Math.min(.004,e*.35))/L;dx*=s;dy*=s;dz*=s;x[a]+=dx*.8;x[a+1]+=dy*.8;x[a+2]+=dz*.8;x[b]-=dx*.2;x[b+1]-=dy*.2;x[b+2]-=dz*.2}}}
  stuck(){if(!this.off)return true;const V=this.p.velcro;let n=0,m=0;V.forEach((q,k)=>{if(q[3]>0){m++;if(!this.off[k])n++}});return this.velTo<.5&&n>m*.5}
  pull(){ // where the zip slider sits now: place, direction down the zip, outward
    const p=this.p,Z=p.zip,s=this.zipAt,P=this.tp,N=this.N;let k=1;while(k<Z.length-1&&this.zs[k]<s)k++;const t=Math.max(0,Math.min(1,(s-this.zs[k-1])/(this.zs[k]-this.zs[k-1]))),m=j=>[0,1,2].map(c=>(P[Z[j][0]*4+c]+P[Z[j][1]*4+c])/2),a=m(k-1),b=m(k),g=m(Math.min(Z.length-1,k+1)),n=[0,1,2].map(c=>N[Z[k][0]*3+c]+N[Z[k][1]*3+c]);const at=a.map((v,c)=>v+(b[c]-v)*t),d=g.map((v,c)=>v-a[c]);return{at,d,n}}
  step(dt){
    const x=this.x,o=this.o,v=this.v,w=this.w,n=this.n,S=this.sub,h=dt/S,i2=1/(h*h),X=this.X;
    if(this.tween>0){ // hang back up: glide home, then let gravity take over
      this.tween=Math.max(0,this.tween-dt/.9);const k=1-Math.exp(-dt*9);for(let i=0;i<n;i++)for(let c=0;c<3;c++){const t=X[i*3+c]+(c===1?this.lift:0);x[i*3+c]+=(t-x[i*3+c])*k}
      o.set(x);v.fill(0);if(!this.tween){for(let i=0;i<n;i++)for(let c=0;c<3;c++)x[i*3+c]=X[i*3+c]+(c===1?this.lift:0);o.set(x)}return}
    this.gear(dt);if(this.cR&&this.body&&this.held)this.reach();this.pairs();this.aim();this.t=(this.t||0)+dt;const wt=this.p.wind||1,air=this.calm?0:this.held?wt:0,ax=air*(.22*Math.sin(this.t*1.1)+.12*Math.sin(this.t*2.3+1))+(this.swx||0),az=air*(.20*Math.sin(this.t*.8+2)+.10*Math.sin(this.t*1.9))+(this.swz||0);
    const p0=this.p,g=this.grab,lie=!this.held&&!g, // cloth lying on the floor comes to rest
    damp=1-(p0.drag||1.1)*h,vm=.012/h*.9;
    // once it has landed it goes to sleep: it eases to a full stop, and wakes the moment anything touches it
    const busy=this.zipAt!==this.zipTo||this.off&&this.vel!==this.velTo;if(!lie||busy)this.rest=0;const nap=lie&&this.rest>.9?Math.max(0,1-(this.rest-.9)/1.3):1;if(lie&&nap===0&&this.rest>2.3)return;const was=lie&&nap<1?(this.x0||(this.x0=new Float32Array(n*3))):null;if(was)was.set(x);
    const solve=(e,l,m,al)=>{const A=al*i2;for(let k=0;k<m;k++){const a=e[2*k]*3,b=e[2*k+1]*3,wa=w[e[2*k]],wb=w[e[2*k+1]];let dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2];const L=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,s=-(L-l[k])/((wa+wb+A)*L);dx*=s;dy*=s;dz*=s;x[a]+=dx*wa;x[a+1]+=dy*wa;x[a+2]+=dz*wa;x[b]-=dx*wb;x[b+1]-=dy*wb;x[b+2]-=dz*wb}};
    {const t=this.held?1:p0.limp||1,q=this.limp||1;this.limp=q+(t-q)*Math.min(1,dt*(this.held?6:3))}
    for(let s=0;s<S;s++){
      for(let i=0;i<n;i++){const a=i*3;v[a]+=ax*h;v[a+1]-=9.81*h;v[a+2]+=az*h;let q=Math.hypot(v[a],v[a+1],v[a+2]);q=q>vm?vm/q*damp:lie&&q<.3?damp*.955:damp;for(let c=a;c<a+3;c++){v[c]*=q;o[c]=x[c];x[c]+=v[c]*h}}
      if(p0.zip&&this.zipAt>0&&this.held)for(const[i,s1,f,z]of this.lap)if(z<this.zipAt){const k=f*Math.min(1,(this.zipAt-z)*6)*(p0.part||9)*h*h;x[i*3]+=s1*k;x[i*3+2]-=k*.25}
      solve(this.e,this.el,this.el.length,p0.sk||2e-9);solve(this.b,this.bl,this.bl.length,(p0.bk||6e-6)*this.limp);solve(this.l,this.ll,this.ll.length,0);
      for(const[a0,k]of this.p.chains)for(let i=a0;i<a0+k-1;i++){const a=i*3,b=a+3;let dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2];const r=Math.hypot(X[a]-X[b],X[a+1]-X[b+1],X[a+2]-X[b+2]),L=Math.hypot(dx,dy,dz)+1e-9,q=-(L-r)/L*.5;dx*=q;dy*=q;dz*=q;x[a]+=dx;x[a+1]+=dy;x[a+2]+=dz;x[b]-=dx;x[b+1]-=dy;x[b+2]-=dz}
      for(const[a0,k,g0]of this.p.chains)if(!g0)for(let i=a0;i<a0+k-2;i++){const a=i*3,b=a+6;let dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2];const r=Math.hypot(X[a]-X[b],X[a+1]-X[b+1],X[a+2]-X[b+2])*.985,L=Math.hypot(dx,dy,dz)+1e-9;if(L>r)continue;const q=(r-L)/L*.12;dx*=q;dy*=q;dz*=q;x[a]+=dx;x[a+1]+=dy;x[a+2]+=dz;x[b]-=dx;x[b+1]-=dy;x[b+2]-=dz}
      this.fasten(h);
      if(this.held)for(const i of this.pin)for(let c=0;c<3;c++)x[i*3+c]+=(X[i*3+c]+(c===1?this.lift:0)-x[i*3+c])*.5;
      if(g)for(let k=0;k<g.i.length;k++){const a=g.i[k]*3;for(let c=0;c<3;c++)x[a+c]+=(g.t[c]+g.d[k*3+c]-x[a+c])*.35}
      const pa=this.pa,pd=this.pd;for(let k=0;k<this.np;k++){const a=pa[2*k]*3,b=pa[2*k+1]*3;let dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2];const L2=dx*dx+dy*dy+dz*dz,r=pd[k];if(L2>=r*r||L2<1e-12)continue;const L=Math.sqrt(L2),q=Math.min((r-L)*.5,.0016)/L;dx*=q;dy*=q;dz*=q;x[a]+=dx;x[a+1]+=dy;x[a+2]+=dz;x[b]-=dx;x[b+1]-=dy;x[b+2]-=dz;
        for(let c=0;c<3;c++){const va=x[a+c]-o[a+c],vb=x[b+c]-o[b+c],m=(va-vb)*.10;x[a+c]-=m;x[b+c]+=m}}
      if(s&1){this.cords();this.sheets()}
      const L=this.lift,nb=p0.ns+p0.nt;
      if(this.cR&&this.body&&this.held){const C=this.c1,N=this.near;for(let i=0;i<nb;i++){const a=i*3;if(N[a]===255)continue;for(let q=0;q<3;q++){const d=this.cone(C,N[a+q],x[a],x[a+1]-L,x[a+2])-.004;if(d>=0){if(q===0&&d>.03)break;continue}
            const c=Math.min(-d*.6,.003),k=c*.8;x[a]+=this.cx*c;x[a+1]+=this.cy*c;x[a+2]+=this.cz*c;o[a]+=this.cx*k;o[a+1]+=this.cy*k;o[a+2]+=this.cz*k;for(let e=0;e<3;e++)x[a+e]-=(x[a+e]-o[a+e])*.35}}}
      for(let i=0;i<n;i++){const a=i*3;if(x[a+1]<.006){x[a+1]=.006;x[a]-=(x[a]-o[a])*.7;x[a+2]-=(x[a+2]-o[a+2])*.7}}
      const ih=1/h;for(let k=0;k<n*3;k++)v[k]=(x[k]-o[k])*ih}
    this.ease();
    if(lie){let q=0;for(let k=0;k<this.p.ns*3;k++)q+=v[k]*v[k];q=Math.sqrt(q/this.p.ns);this.down=(this.down||0)+dt;if(q<.16||this.down>3.5)this.rest=(this.rest||0)+dt;else if(this.rest<.9)this.rest=0;if(was)for(let k=0;k<n*3;k++){x[k]=was[k]+(x[k]-was[k])*nap;o[k]=x[k];v[k]*=nap}}else this.down=0;
    // tug hard enough and it comes off the hook
    if(g&&this.held&&!g.tame){const a=g.i[0]*3,d=Math.hypot(g.t[0]+g.d[0]-x[a],g.t[1]+g.d[1]-x[a+1],g.t[2]+g.d[2]-x[a+2]);this.strain=d;const X=this.X;if(d>(p0.tug||.11)||Math.hypot(x[a]-X[a],x[a+1]-X[a+1]-this.lift,x[a+2]-X[a+2])>.42)this.drop()}
  }
  /* The invisible body: a few tapered capsules for hips and legs. Cloth rests on them. */
  form(list){const m=list.length;this.c1=new Float32Array(m*6);this.cR=new Float32Array(m*2);list.forEach((q,k)=>{this.c1.set(q.slice(0,6),k*6);this.cR.set(q.slice(6),k*2)});this.near=new Uint8Array((this.p.ns+this.p.nt)*3)}
  place(l){if(this.off){this.off.fill(0)}const X=this.X,x=this.x;if(l!==undefined)this.lift=l;for(let i=0;i<this.n*3;i++)x[i]=X[i]+(i%3===1?this.lift:0);this.o.set(x);this.v.fill(0);this.ty=this.xp=null;this.tween=0}
  reach(){const p=this.p,x=this.x,L=this.lift,C=this.c1,N=this.near,m=this.cR.length/2;for(let i=0;i<p.ns+p.nt;i++){let a=9,b=9,c=9,ia=0,ib=0,ic=0;const X=x[i*3],Y=x[i*3+1]-L,Z=x[i*3+2];for(let k=0;k<m;k++){const d=this.cone(C,k,X,Y,Z);if(d<a){c=b;ic=ib;b=a;ib=ia;a=d;ia=k}else if(d<b){c=b;ic=ib;b=d;ib=k}else if(d<c){c=d;ic=k}}N[i*3]=a>.10?255:ia;N[i*3+1]=ib;N[i*3+2]=ic}}
  cone(C,k,X,Y,Z){const o=k*6,ax=C[o],ay=C[o+1],az=C[o+2],bx=C[o+3]-ax,by=C[o+4]-ay,bz=C[o+5]-az,px=X-ax,py=Y-ay,pz=Z-az,L2=bx*bx+by*by+bz*bz,ra=this.cR[k*2],rb=this.cR[k*2+1];let t=L2>1e-10?(px*bx+py*by+pz*bz)/L2:0;
    if(L2>1e-10&&ra!==rb){const L=Math.sqrt(L2),qx=px-bx*t,qy=py-by*t,qz=pz-bz*t,s=(ra-rb)/L;t-=Math.sqrt(qx*qx+qy*qy+qz*qz)*s/Math.sqrt(Math.max(.05,1-s*s))/L}
    t=t<0?0:t>1?1:t;const dx=px-bx*t,dy=py-by*t,dz=pz-bz*t,l=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9;this.cx=dx/l;this.cy=dy/l;this.cz=dz/l;this.ct=t;return l-ra-(rb-ra)*t}
  drop(){this.held=false;this.body=false;this.onstate&&this.onstate()}
  hang(){this.held=true;this.tween=1;this.grab=null;this.onstate&&this.onstate()}
  pick(ro,rd){ // nearest cage vertex to the pointer ray, front-most first
    let b=-1,bs=1e9;const x=this.x;const cy=this.roll?[this.cuffY(0)-.012,this.cuffY(1)-.012]:null;for(let i=0;i<this.p.ns+this.p.nt;i++){if(cy&&this.arm[i]>=0&&this.X[i*3+1]<cy[this.arm[i]])continue;const dx=x[i*3]-ro.x,dy=x[i*3+1]-ro.y,dz=x[i*3+2]-ro.z,t=dx*rd.x+dy*rd.y+dz*rd.z,d=Math.hypot(dx-t*rd.x,dy-t*rd.y,dz-t*rd.z);if(d<.032){const s=t+d*2;if(s<bs){bs=s;b=i}}}return b}
  take(i,pt){const x=this.x,L=[],fl=this.p.flap&&i>=this.p.ns;for(let j=fl?this.p.ns:0;j<this.p.ns+this.p.nt;j++){const d=Math.hypot(x[j*3]-x[i*3],x[j*3+1]-x[i*3+1],x[j*3+2]-x[i*3+2]);if(d<.05)L.push([d,j])}L.sort((a,b)=>a[0]-b[0]);const I=L.map(q=>q[1]),D=[];for(const j of I)D.push(x[j*3]-pt[0],x[j*3+1]-pt[1],x[j*3+2]-pt[2]);this.grab={i:I,d:D,t:pt.slice()}}
}
