import sys
from PIL import Image
M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/';out=sys.argv[1];h=int(sys.argv[2]);ims=[Image.open(p).convert('RGB') for p in sys.argv[3:]]
ims=[i.resize((round(i.width*h/i.height),h),Image.LANCZOS) for i in ims];s=Image.new('RGB',(sum(i.width for i in ims),h));x=0
for i in ims:s.paste(i,(x,0));x+=i.width
s.thumbnail((900,900));s.save(M+out,quality=88)
