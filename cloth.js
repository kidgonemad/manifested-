/* Live cloth: a coarse sewing-pattern cage solved with XPBD. The detailed pants ride on it.
   Units are metres, y is up. Everything runs on the main thread in typed arrays. */
class Cloth{
  constructor(H,buf,B){
    const p=H.phys,F=(o,n)=>new Float32Array(buf,B+o,n),U=(o,n)=>new Uint16Array(buf,B+o,n);
    this.n=p.n;this.nb=p.bones;this.ns=p.ns;this.p=p;
    this.X=F(p.x,p.bones*3);this.x=this.X.slice(0,p.n*3);this.o=this.x.slice();this.v=new Float32Array(p.n*3);
    this.e=U(p.e,p.ne*2);this.el=F(p.el,p.ne);this.b=U(p.b,p.nb*2);this.bl=F(p.bl,p.nb);this.l=U(p.l,p.nl*2);this.ll=F(p.ll,p.nl);this.f=U(p.f,p.nf*3);
    this.sd=new Uint8Array(buf,B+p.sd,p.sdf.n[0]*p.sdf.n[1]*p.sdf.n[2]);
    this.w=new Float32Array(p.n).fill(1);
    for(const[o,k]of p.chains)for(let i=o;i<o+k;i++)this.w[i]=2.5;
    let top=0;for(let i=p.ns;i<p.ns+p.nt;i++)top=Math.max(top,this.X[i*3+1]);
    this.pin=[];for(let i=p.ns;i<p.ns+p.nt;i++)if(this.X[i*3+1]>top-.035)this.pin.push(i);
    this.lift=.2;this.held=true;this.body=true;this.grab=null;this.tween=0;this.sub=8;this.ax=0;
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
    this.q=new Float32Array(p.bones*4);this.skin();
  }
  normals(x){const N=this.N,f=this.f;N.fill(0);for(let k=0;k<f.length;k+=3){const a=f[k]*3,b=f[k+1]*3,c=f[k+2]*3,ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],vx=x[c]-x[a],vy=x[c+1]-x[a+1],vz=x[c+2]-x[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const i of[a,b,c]){N[i]+=nx;N[i+1]+=ny;N[i+2]+=nz}}}
  frames(x,R){this.normals(x);const N=this.N,ns=this.p.ns+this.p.nt;
    for(let i=0;i<ns;i++){const a=i*3,r=this.ref[i]*3;let nx=N[a],ny=N[a+1],nz=N[a+2],l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;let tx=x[r]-x[a],ty=x[r+1]-x[a+1],tz=x[r+2]-x[a+2],d=tx*nx+ty*ny+tz*nz;tx-=d*nx;ty-=d*ny;tz-=d*nz;l=Math.hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l;
      const k=i*9;R[k]=tx;R[k+1]=ty;R[k+2]=tz;R[k+3]=nx;R[k+4]=ny;R[k+5]=nz;R[k+6]=ty*nz-tz*ny;R[k+7]=tz*nx-tx*nz;R[k+8]=tx*ny-ty*nx}}
  skin(){const p=this.p,ns=p.ns+p.nt,q=this.q,x=this.x,X=this.X;this.frames(x,this.R1);const A=this.R0,B=this.R1;
    for(let i=0;i<ns;i++){const k=i*9;/* M = B^T A as columns: rotates rest into now */
      const m=(r,c)=>B[k+r]*A[k+c]+B[k+3+r]*A[k+3+c]+B[k+6+r]*A[k+6+c],m0=m(0,0),m4=m(1,1),m8=m(2,2),t=m0+m4+m8;let a,b,c,w;
      if(t>0){const s=.5/Math.sqrt(t+1);w=.25/s;a=(m(2,1)-m(1,2))*s;b=(m(0,2)-m(2,0))*s;c=(m(1,0)-m(0,1))*s}
      else if(m0>m4&&m0>m8){const s=2*Math.sqrt(1+m0-m4-m8);w=(m(2,1)-m(1,2))/s;a=.25*s;b=(m(0,1)+m(1,0))/s;c=(m(0,2)+m(2,0))/s}
      else if(m4>m8){const s=2*Math.sqrt(1+m4-m0-m8);w=(m(0,2)-m(2,0))/s;a=(m(0,1)+m(1,0))/s;b=.25*s;c=(m(1,2)+m(2,1))/s}
      else{const s=2*Math.sqrt(1+m8-m0-m4);w=(m(1,0)-m(0,1))/s;a=(m(0,2)+m(2,0))/s;b=(m(1,2)+m(2,1))/s;c=.25*s}
      q[i*4]=a;q[i*4+1]=b;q[i*4+2]=c;q[i*4+3]=w}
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
  pairs(){const x=this.x,X=this.X,n=this.n,c=.036,H=this.head,M=H.length-1,nx=this.next,R=.024;H.fill(-1);let np=0;const max=this.pd.length;
    const h=(a,b,d)=>((a*73856093)^(b*19349663)^(d*83492791))&M;
    for(let i=0;i<n;i++){const a=Math.floor(x[i*3]/c),b=Math.floor(x[i*3+1]/c),d=Math.floor(x[i*3+2]/c);
      for(let u=-1;u<2;u++)for(let s=-1;s<2;s++)for(let t=-1;t<2;t++){let j=H[h(a+u,b+s,d+t)];while(j>=0){const dx=x[i*3]-x[j*3],dy=x[i*3+1]-x[j*3+1],dz=x[i*3+2]-x[j*3+2];if(dx*dx+dy*dy+dz*dz<c*c&&np<max){const ex=X[i*3]-X[j*3],ey=X[i*3+1]-X[j*3+1],ez=X[i*3+2]-X[j*3+2],r=Math.min(R,.92*Math.sqrt(ex*ex+ey*ey+ez*ez));let near=r<=.004;if(r<R&&!near)for(let q=i*12;q<i*12+12;q++){const m=this.adj[q];if(m<0)break;if(m===j){near=true;break}}if(!near){this.pa[np*2]=i;this.pa[np*2+1]=j;this.pd[np++]=r}}j=nx[j]}}
      const k=h(a,b,d);nx[i]=H[k];H[k]=i}
    this.np=np}
  dist(px,py,pz){const s=this.p.sdf,h=s.h,a=(px-s.o[0])/h,b=(py-s.o[1])/h,c=(pz-s.o[2])/h,ny=s.n[1],nz=s.n[2];if(a<0||b<0||c<0||a>=s.n[0]-1.01||b>=ny-1.01||c>=nz-1.01)return 9;const i=a|0,j=b|0,k=c|0,u=a-i,v=b-j,w=c-k,D=this.sd,o=(i*ny+j)*nz+k,sx=ny*nz;
    const m=(e,f,t)=>e+(f-e)*t;return(m(m(m(D[o],D[o+1],w),m(D[o+nz],D[o+nz+1],w),v),m(m(D[o+sx],D[o+sx+1],w),m(D[o+sx+nz],D[o+sx+nz+1],w),v),u)-128)*.001}
  pads(pos,bone){ // rest centre and outward direction of each pouch, from its own vertices
    const p=this.p,m=p.frames.length-2,C=new Float64Array(m*4);for(let i=0;i<bone.length;i++){const k=bone[i]-p.n;C[k*4]+=pos[i*3];C[k*4+1]+=pos[i*3+1];C[k*4+2]+=pos[i*3+2];C[k*4+3]++}
    this.pad=[];for(let k=0;k<m;k++){const n=C[k*4+3]||1,x=C[k*4]/n,y=C[k*4+1]/n,z=C[k*4+2]/n,l=Math.hypot(x,z);this.pad.push([x,y,z,x/l,z/l])}
    this.near=[];for(const[o,n]of p.chains)for(let i=o;i<o+n;i++)this.near.push(i)}
  cords(){if(!this.pad||!this.strapOn)return;const P=this.tp,q=this.q,X=this.X,x=this.x,n=this.p.n;
    for(let k=0;k<this.pad.length;k++){const b=(n+k)*4,c=this.pad[k],a0=-q[b],a1=-q[b+1],a2=-q[b+2],w=q[b+3],px=P[b],py=P[b+1],pz=P[b+2],r=(n+k)*3;
      for(const i of this.near){const dx=x[i*3]-px,dy=x[i*3+1]-py,dz=x[i*3+2]-pz;if(dx*dx+dy*dy+dz*dz>.04)continue;
        const tx=2*(a1*dz-a2*dy),ty=2*(a2*dx-a0*dz),tz=2*(a0*dy-a1*dx),ux=dx+w*tx+a1*tz-a2*ty+X[r]-c[0],uy=dy+w*ty+a2*tx-a0*tz+X[r+1]-c[1],uz=dz+w*tz+a0*ty-a1*tx+X[r+2]-c[2],s=ux*c[3]+uz*c[4],t=ux*c[4]-uz*c[3];
        if(s>.030||s<-.045||t*t+uy*uy>.0044)continue;const m=Math.min(.030-s,.012),ox=c[3]*m,oz=c[4]*m,vx=2*(-a1*oz),vy=2*(-a2*ox+a0*oz),vz=2*(a1*ox);
        x[i*3]+=ox+w*vx-a1*vz+a2*vy;x[i*3+1]+=w*vy-a2*vx+a0*vz;x[i*3+2]+=oz+w*vz-a0*vy+a1*vx}}}
  step(dt){
    const x=this.x,o=this.o,v=this.v,w=this.w,n=this.n,S=this.sub,h=dt/S,i2=1/(h*h),X=this.X;
    if(this.tween>0){ // hang back up: glide home, then let gravity take over
      this.tween=Math.max(0,this.tween-dt/.9);const k=1-Math.exp(-dt*9);for(let i=0;i<n;i++)for(let c=0;c<3;c++){const t=X[i*3+c]+(c===1?this.lift:0);x[i*3+c]+=(t-x[i*3+c])*k}
      o.set(x);v.fill(0);if(!this.tween){for(let i=0;i<n;i++)for(let c=0;c<3;c++)x[i*3+c]=X[i*3+c]+(c===1?this.lift:0);o.set(x)}return}
    this.pairs();this.t=(this.t||0)+dt;const air=this.calm?0:this.held?1:0,ax=air*(.22*Math.sin(this.t*1.1)+.12*Math.sin(this.t*2.3+1)),az=air*(.20*Math.sin(this.t*.8+2)+.10*Math.sin(this.t*1.9));
    const g=this.grab,damp=1-1.1*h,vm=.012/h*.9;
    const solve=(e,l,m,al)=>{const A=al*i2;for(let k=0;k<m;k++){const a=e[2*k]*3,b=e[2*k+1]*3,wa=w[e[2*k]],wb=w[e[2*k+1]];let dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2];const L=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,s=-(L-l[k])/((wa+wb+A)*L);dx*=s;dy*=s;dz*=s;x[a]+=dx*wa;x[a+1]+=dy*wa;x[a+2]+=dz*wa;x[b]-=dx*wb;x[b+1]-=dy*wb;x[b+2]-=dz*wb}};
    for(let s=0;s<S;s++){
      for(let i=0;i<n;i++){const a=i*3;v[a]+=ax*h;v[a+1]-=9.81*h;v[a+2]+=az*h;let q=Math.hypot(v[a],v[a+1],v[a+2]);q=q>vm?vm/q*damp:damp;for(let c=a;c<a+3;c++){v[c]*=q;o[c]=x[c];x[c]+=v[c]*h}}
      solve(this.e,this.el,this.el.length,2e-9);solve(this.b,this.bl,this.bl.length,6e-6);solve(this.l,this.ll,this.ll.length,0);
      for(const[a0,k]of this.p.chains)for(let i=a0;i<a0+k-1;i++){const a=i*3,b=a+3;let dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2];const r=Math.hypot(X[a]-X[b],X[a+1]-X[b+1],X[a+2]-X[b+2]),L=Math.hypot(dx,dy,dz)+1e-9,q=-(L-r)/L*.5;dx*=q;dy*=q;dz*=q;x[a]+=dx;x[a+1]+=dy;x[a+2]+=dz;x[b]-=dx;x[b+1]-=dy;x[b+2]-=dz}
      if(this.held)for(const i of this.pin)for(let c=0;c<3;c++)x[i*3+c]+=(X[i*3+c]+(c===1?this.lift:0)-x[i*3+c])*.5;
      if(g)for(let k=0;k<g.i.length;k++){const a=g.i[k]*3;for(let c=0;c<3;c++)x[a+c]+=(g.t[c]+g.d[k*3+c]-x[a+c])*.35}
      const pa=this.pa,pd=this.pd;for(let k=0;k<this.np;k++){const a=pa[2*k]*3,b=pa[2*k+1]*3;let dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2];const L2=dx*dx+dy*dy+dz*dz,r=pd[k];if(L2>=r*r||L2<1e-12)continue;const L=Math.sqrt(L2),q=Math.min((r-L)*.5,.0016)/L;dx*=q;dy*=q;dz*=q;x[a]+=dx;x[a+1]+=dy;x[a+2]+=dz;x[b]-=dx;x[b+1]-=dy;x[b+2]-=dz;
        for(let c=0;c<3;c++){const va=x[a+c]-o[a+c],vb=x[b+c]-o[b+c],m=(va-vb)*.10;x[a+c]-=m;x[b+c]+=m}}
      if(s&1)this.cords();
      const L=this.lift,bd=this.body;
      for(let i=0;i<n;i++){const a=i*3;
        if(bd){const d=this.dist(x[a],x[a+1]-L,x[a+2])-.004;if(d<0){const e=.012,gx=this.dist(x[a]+e,x[a+1]-L,x[a+2])-this.dist(x[a]-e,x[a+1]-L,x[a+2]),gy=this.dist(x[a],x[a+1]-L+e,x[a+2])-this.dist(x[a],x[a+1]-L-e,x[a+2]),gz=this.dist(x[a],x[a+1]-L,x[a+2]+e)-this.dist(x[a],x[a+1]-L,x[a+2]-e),l=Math.hypot(gx,gy,gz);
            if(l>1e-5&&l<.2){const p=Math.min(-d,.004)/l;x[a]+=gx*p;x[a+1]+=gy*p;x[a+2]+=gz*p;for(let c=0;c<3;c++)x[a+c]-=(x[a+c]-o[a+c])*.35}}}
        if(x[a+1]<.006){x[a+1]=.006;x[a]-=(x[a]-o[a])*.7;x[a+2]-=(x[a+2]-o[a+2])*.7}}
      const ih=1/h;for(let k=0;k<n*3;k++)v[k]=(x[k]-o[k])*ih}
    // tug hard enough and it comes off the hook
    if(g&&this.held){const a=g.i[0]*3,d=Math.hypot(g.t[0]+g.d[0]-x[a],g.t[1]+g.d[1]-x[a+1],g.t[2]+g.d[2]-x[a+2]);this.strain=d;const X=this.X;if(d>.11||Math.hypot(x[a]-X[a],x[a+1]-X[a+1]-this.lift,x[a+2]-X[a+2])>.42)this.drop()}
  }
  drop(){this.held=false;this.body=false;this.onstate&&this.onstate()}
  hang(){this.held=true;this.tween=1;this.grab=null;this.onstate&&this.onstate()}
  pick(ro,rd){ // nearest cage vertex to the pointer ray, front-most first
    let b=-1,bs=1e9;const x=this.x;for(let i=0;i<this.p.ns+this.p.nt;i++){const dx=x[i*3]-ro.x,dy=x[i*3+1]-ro.y,dz=x[i*3+2]-ro.z,t=dx*rd.x+dy*rd.y+dz*rd.z,d=Math.hypot(dx-t*rd.x,dy-t*rd.y,dz-t*rd.z);if(d<.032){const s=t+d*2;if(s<bs){bs=s;b=i}}}return b}
  take(i,pt){const x=this.x,L=[];for(let j=0;j<this.p.ns+this.p.nt;j++){const d=Math.hypot(x[j*3]-x[i*3],x[j*3+1]-x[i*3+1],x[j*3+2]-x[i*3+2]);if(d<.05)L.push([d,j])}L.sort((a,b)=>a[0]-b[0]);const I=L.map(q=>q[1]),D=[];for(const j of I)D.push(x[j*3]-pt[0],x[j*3+1]-pt[1],x[j*3+2]-pt[2]);this.grab={i:I,d:D,t:pt.slice()}}
}
