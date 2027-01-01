from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';M=S+'lane/meta/';F=ImageFont.load_default(26)
box=(23,36,825,1034);W,H=640,796
ph=Image.open(S+'ref/front.jpg').convert('RGB').crop(box).resize((W,H),1);k=.7
me=Image.open(M+'f_front.png').convert('RGB');me=me.crop([int(v*k) for v in box]).resize((W,H),1)
c=Image.open(S+'bench/w1/compare_face.jpg').convert('RGB');pg=c.crop((1840,70,2740,1190)).resize((W,H),1)
def row(ims,labs,out,h=H):
    s=Image.new('RGB',(sum(i.width for i in ims)+12*(len(ims)-1),h+44),'white');d=ImageDraw.Draw(s);x=0
    for i,l in zip(ims,labs):s.paste(i,(x,44));d.text((x+10,6),l,fill='#111',font=F);x+=i.width+12
    s.save(M+out,quality=90);t=s.copy();t.thumbnail((900,900));t.save(M+out.replace('.jpg','_s.jpg'),quality=88);print(out,s.size)
row([ph,me,pg],['Photo','MetaHuman in Humanoit, no hair','Photohuman, live'],'compare_front.jpg')
ims,labs=[],[]
for v,n in(('v1','45 degrees'),('v0','90 degrees')):
    a=Image.open(S+f'ref/{v}.png').convert('RGB');b=Image.open(M+f'f_{v}.png').convert('RGB');cw=int(a.width*.8);x0=int(a.width*.1);bx=(x0,250,x0+cw,250+int(cw*1.15));r=b.width/a.width
    for i,l in((a.crop(bx),'Photo, '+n),(b.crop([int(t*r) for t in bx]),'MetaHuman')):ims.append(i.resize((480,552),1));labs.append(l)
row(ims,labs,'compare_turn.jpg',552)
e=(230,400,640,600);row([Image.open(S+'ref/front.jpg').convert('RGB').crop(e).resize((820,400),1),Image.open(M+'f_front.png').convert('RGB').crop([int(t*k) for t in e]).resize((820,400),1)],['Photo','MetaHuman'],'compare_eyes.jpg',400)
