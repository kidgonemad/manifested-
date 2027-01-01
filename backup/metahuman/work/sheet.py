# sheet.py : S_0..S_7 + photo on one sheet, and how much each layer changes the picture
import os,sys,numpy as np;from PIL import Image,ImageDraw,ImageFont;from skimage.color import rgb2lab
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';M=S+'lane/meta/';B=[int(x) for x in os.environ.get('BOX','255,440,240,200').split(',')];names=['1  base color only','2  + pigment (redness, brown, spots)','3  + large folds','4  + pores and fine lines','5  + gloss per region','6  + light in the skin','7  + fuzz and stubble','8  + eyes, lashes, lips','PHOTO, same crop']
I=[Image.open(M+os.environ.get('TAG','S')+f'_{i}.png').convert('RGB') for i in range(8)];w,h=I[0].size;I.append(Image.open(S+'ref/front.jpg').convert('RGB').crop((B[0],B[1],B[0]+B[2],B[1]+B[3])).resize((w,h),3));W=640;H=int(h*W/w);C=Image.new('RGB',(W*3+20,(H+34)*3),'white');d=ImageDraw.Draw(C);f=ImageFont.load_default(20)
for i,a in enumerate(I):x,y=(i%3)*(W+10),(i//3)*(H+34);C.paste(a.resize((W,H),1),(x,y+30));d.text((x+4,y+4),names[i],fill='black',font=f)
C.save(M+(sys.argv[1] if len(sys.argv)>1 else 'layers_sheet')+'.jpg',quality=90);L=[rgb2lab(np.asarray(a.resize((W,H),1))) for a in I]
for i in range(1,8):e=np.linalg.norm(L[i]-L[i-1],axis=-1);print(names[i].ljust(38),'mean dE %.2f  strongest 5%% %.1f'%(e.mean(),np.quantile(e,.95)))
