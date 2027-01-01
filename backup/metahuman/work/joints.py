import json,sys,numpy as np;M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/';n=json.load(open(M+sys.argv[1]+'.json'))['names'];j=np.fromfile(M+sys.argv[1]+'_joints.bin','<f4').reshape(-1,3);z=np.load(M+'scan.npz');J=dict(zip(z['names'],z['J']))
for u,v in dict(shoulder='upperarm',elbow='lowerarm',hand='hand').items():
    for s in 'lr':
        if f'{u}_{s}' in J:print(u,s,'char 1',J[f'{u}_{s}'].round(3),'mine',j[n.index(f'{v}_{s}')].round(3))
