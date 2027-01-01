# crop.py <png> x0 y0 x1 y1 [out] : same crop (864 x 1152 pixels) of photo and picture side by side
import sys;from PIL import Image
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';b=Image.open(sys.argv[1]).convert('RGB');k=b.size[1]/1152;B=tuple(int(float(v)*k) for v in sys.argv[2:6]);a=Image.open(S+'ref/front.jpg').convert('RGB').resize(b.size,3);w=640;h=round(w*(B[3]-B[1])/(B[2]-B[0]));c=Image.new('RGB',(2*w+8,h),'white')
for i,I in enumerate((a,b)):c.paste(I.crop(B).resize((w,h),3),(i*(w+8),0))
c.save(S+'lane/meta/'+(sys.argv[6] if len(sys.argv)>6 else 'crop.jpg'),quality=88)
