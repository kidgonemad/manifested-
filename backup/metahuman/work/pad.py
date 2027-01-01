import sys,numpy as np;M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/';sys.path.insert(0,M+'py')
from PIL import Image
from scipy.ndimage import distance_transform_edt,binary_erosion
im=np.asarray(Image.open(M+'face_color.png')).copy();b=im[-1,-1] if 0 else np.array([158,112,86]);hit=np.load(M+'hit.npy');hit=binary_erosion(hit,iterations=1)
i=distance_transform_edt(~hit,return_distances=False,return_indices=True);Image.fromarray(im[i[0],i[1]]).save(M+'face_pad.png')
