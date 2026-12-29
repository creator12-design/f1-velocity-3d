from pathlib import Path
import numpy as np
from PIL import Image
import json

out = Path("public")
out.mkdir(exist_ok=True)
rng = np.random.default_rng(7)
y,x = np.indices((512,512))
def noise(size, width=1024, height=1024):
    patch = rng.normal(0, 1, (size, size)).astype('float32')
    # Periodic interpolation keeps neighbouring tiles continuous.
    grid = np.arange(size+1)
    rows = np.asarray([np.interp(np.arange(width)*size/width, grid, np.r_[row,row[0]]) for row in patch])
    return np.asarray([np.interp(np.arange(height)*size/height, grid, np.r_[col,col[0]]) for col in rows.T]).T

carbon=26+10*((x//6+y//6)%2)+5*np.sin(x+y)
Image.fromarray(carbon.astype('uint8')).convert('RGB').save(out/'carbon.png')
rng.normal(0,10,x.shape)  # preserve the original world seed sequence
world_rng=rng
rng=np.random.default_rng(811)
fine=rng.normal(0,1,(1024,1024))
asphalt=86+fine*13+noise(240)*5+noise(31)*3+noise(6)*3
asphalt+=np.where(fine>1.8,13,0)
asphalt+=np.tile(rng.normal(0,1.8,1024),(1024,1))
Image.fromarray(asphalt.clip(20,169).astype('uint8')).save(out/'road.png')
gravel=noise(170)*24+noise(20)*8+fine*10
Image.fromarray((gravel[:,:,None]+[175,150,116]).clip(0,255).astype('uint8')).resize((512,512)).save(out/'gravel.png')
cloud=sum(noise(size)*weight for size,weight in [(6,39),(14,22),(31,14),(70,8),(156,4),(300,2)])
Image.fromarray((cloud+128).clip(0,255).astype('uint8')).save(out/'clouds.png')
rng=world_rng
tracks = {
    'Alpine Ring': [[0,0],[0,330],[80,430],[240,410],[320,290],[170,160],[225,60],[390,60],[460,-90],[310,-280],[120,-320],[0,-230]],
    'Harbour Sprint': [[0,0],[0,220],[70,300],[170,240],[110,100],[240,30],[310,-130],[190,-200],[0,-150]],
    'Summit GP': [[0,0],[0,490],[90,570],[230,480],[160,300],[340,190],[465,340],[570,220],[540,-120],[310,-330],[210,-180],[90,-260],[0,-190]]
}
data = dict(tracks=tracks,gears=[0,23,36,48,60,71,81,90,100],
            intro=[[float(8*np.sin(t)),float(2+4*t),float(-8*np.cos(t))] for t in np.linspace(2,0,120)],
            bounce=(.035*np.sin(np.linspace(0,2*np.pi,60))).tolist(),
            hills=rng.uniform(55,185,80).tolist())
(out/'world.json').write_text(json.dumps(data))
assert len(data['intro'])==120 and all(len(t)>7 for t in tracks.values())
