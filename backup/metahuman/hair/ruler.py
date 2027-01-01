"""ruler.py <tag>: outline and hairline of <tag>_front.png against the photo (bridge/outline.py, written into this folder), numbers along the hairline"""
import sys,numpy as np;from PIL import Image
B='/tmp/claude-0/s/561182722596/scratchpad/v7/';t=sys.argv[1];H=B+'lane/hair/mh/';P0=Image.open(H+'e8_next_to_photo.jpg').convert('RGB').crop((0,0,864,1152));m0=Image.open(f'{H}{t}_front.png').convert('RGB').resize((864,1152),3)
n=Image.new('RGB',(1744,1152),'white');n.paste(P0,(0,0));n.paste(m0,(880,0));n.save(f'{H}{t}_next.jpg',quality=93);src=open(B+'bridge/outline.py').read().replace("'lane/hair/out/round3/turn_0.png'","B+'lane/hair/out/round3/turn_0.png'").replace("S.save('bridge/outline.jpg'","S.save(f'{H}{t}_outline.jpg'");sys.argv=['x',f'{H}{t}_next.jpg'];tag=t
exec(src.replace("for t,i,k in","for t_,i,k in").replace("t+'   green","t_+'   green"))
a,b=(dict((int(x),y) for x,y in L[k][0]) for k in'pm');d=[(x,int(b[x]-a[x])) for x in sorted(a) if x in b];print('hairline mine minus photo, px (+ = hair too low)',d[::4],'| mean',np.mean([abs(v) for _,v in d]).round(1))
sp,sm=skin(P0),skin(m0);o=[]
for y in range(330,480,20):
    f=lambda m:(np.nonzero(m[y])[0][[0,-1]] if m[y].any() else (0,0));p,q=f(sp),f(sm);o.append((y,int(q[0]-p[0]),int(p[1]-q[1])))
print('sides y, left, right (+ = hair covers more)',o)
def hair(i):
    v=np.asarray(i.convert('L'),float);return v
