# jawpaint.py <map in> <map out> [render_front.png] : along his real jaw outline (photo): occlusion band under the edge, printed dark line on the edge out, beard down to the edge
import sys;args=sys.argv[1:];sys.argv=['x','none','none','-'];sys.path.insert(0,'/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta')
src=open('/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/inv5.py').read();exec(src[:src.index("num,den=run(")])
V=view('front',M+args[2]);k=191/197;F=nd.binary_fill_holes(np.load(S+'lane/skin/face_photo.npy')>.5);F=nd.gaussian_filter(F.astype(float),3)>.5;D=np.where(F,nd.distance_transform_edt(F),-nd.distance_transform_edt(~F))
fx=(V['xi']-(428.5-501.5/k))*k;fy=(V['yi']-(491-538/k))*k;sd=lambda I:nd.map_coordinates(I,[fy.ravel(),fx.ravel()],order=1,mode='nearest').reshape(n,n);d=sd(D);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
low=(fy>765)&V['vis']&hit;tochin=(abs(fx-501)<75)
band=ss(0,-6,d)*(1-ss(-16,-34,d))*low                                    # neck, 2 to 12 mm below the edge
Y=lambda I:np.log(lum(unf(lin(I)))+.004);sel=np.zeros_like(V['ok']);sel[V['yi'][low&(d>0)].astype(int),V['xi'][low&(d>0)].astype(int)]=1;sel=nd.binary_closing(sel,iterations=2).astype(float);g=lambda I:nd.gaussian_filter(I*sel,2.5)/np.maximum(nd.gaussian_filter(sel,2.5),.05)
R_=V['samp'](g(Y(V['A']))-g(Y(V['B'])));edge=R_*ss(18,10,d)*ss(-1,1,d)*low*(~tochin);beard=ss(26,14,d)*ss(-3,1,d)*low*ss(86,68,abs(fx-501))
sy=lambda I:(I+I[:,::-1])/2;band,edge,beard=[nd.gaussian_filter(sy(I),1.2) for I in(band,edge,beard)];band,beard=np.clip(band*1.05,0,1),np.clip(beard*1.1,0,1);print('band px',(band>.5).sum(),'edge mean',edge[abs(edge)>.02].mean().round(3) if (abs(edge)>.02).any() else 0,'beard px',(beard>.5).sum())
up=lambda I:nd.zoom(I,2,order=1)[...,None];l=np.log(lin(np.asarray(Image.open(M+args[0]).convert('RGB')).astype(float)/255)+.002);l=l+up(-.40*band)*np.array([.95,1.05,1.08])+up(np.clip(edge,-.1,.4));b_=np.log(np.array([.020,.0165,.014]));tex=l-np.stack([nd.gaussian_filter(l[...,i],6) for i in range(3)],-1);l=l*(1-up(beard)*.85)+up(beard)*.85*(b_+tex.clip(-.5,.5))
o=np.clip(np.exp(l)-.002,0,1);o=np.where(o<=.0031308,o*12.92,1.055*o**(1/2.4)-.055);Image.fromarray((o*255+.5).astype('u1')).save(M+args[1])
