# eyes.py <png> : eyes of the photo above ours
import sys;from PIL import Image
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';a=Image.open(S+'ref/front.jpg').convert('RGB');b=Image.open(sys.argv[1]).convert('RGB').resize((864,1152),3);B=(255,425,605,535);c=Image.new('RGB',(1050,665),'white')
c.paste(a.crop(B).resize((1050,330),3),(0,0));c.paste(b.crop(B).resize((1050,330),3),(0,335));c.save(S+'lane/meta/eyes.jpg',quality=88)
