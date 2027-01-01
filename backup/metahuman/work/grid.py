# grid.py <png|photo> <out> : both eyes x9 with a 10 px grid (864 x 1152 pixels)
import sys;from PIL import Image,ImageDraw
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';p=S+'ref/front.jpg' if sys.argv[1]=='photo' else sys.argv[1];a=Image.open(p).convert('RGB');k=a.size[1]/1152;out=Image.new('RGB',(1000,1010),'white')
for i,x0 in enumerate((280,474)):
    q=a.crop([v*k for v in(x0,460,x0+100,510)]).resize((1000,500),3);q=q.point(lambda v:min(255,int((v/255)**.75*255)));d=ImageDraw.Draw(q)
    for g in range(0,101,10):d.line((g*10,0,g*10,500),fill=(0,200,255));d.text((g*10+2,1),str(x0+g),fill=(255,255,0))
    for g in range(0,51,10):d.line((0,g*10,1000,g*10),fill=(0,200,255));d.text((2,g*10+2),str(460+g),fill=(255,255,0))
    out.paste(q,(0,i*508))
out.save(S+'lane/meta/'+sys.argv[2],quality=88)
