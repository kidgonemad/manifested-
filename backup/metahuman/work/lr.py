# lr.py <png> : both sides of the face, photo and ours (Lab)
import sys,numpy as np;from PIL import Image;from skimage.color import rgb2lab
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';P=rgb2lab(np.asarray(Image.open(S+'ref/front.jpg').convert('RGB')));Q=rgb2lab(np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((864,1152),3)))
R={'fore L':(310,390,300,370),'fore R':(480,560,300,370),'cheek L':(255,330,565,640),'cheek R':(535,610,565,640),'nose L':(395,425,560,620),'nose R':(445,475,560,620),'under nose L':(330,380,620,660),'under nose R':(490,540,620,660),'jaw L':(270,320,700,760),'jaw R':(550,600,700,760),'neck':(380,480,900,950)}
for k,(x0,x1,y0,y1) in R.items():p=P[y0:y1,x0:x1].mean((0,1));q=Q[y0:y1,x0:x1].mean((0,1));print(k.ljust(13),'photo %5.1f %5.1f %5.1f'%tuple(p),' ours %5.1f %5.1f %5.1f'%tuple(q),' diff %+5.1f %+5.1f %+5.1f'%tuple(q-p))
