from pathlib import Path
import numpy as np
from PIL import Image
import json

out = Path("public")
out.mkdir(exist_ok=True)
rng = np.random.default_rng(7)
y,x = np.indices((512,512))
for name,base in [('road',69+rng.normal(0,10,x.shape)),('carbon',26+10*((x//6+y//6)%2)+5*np.sin(x+y))]:
    Image.fromarray(base.clip(0,255).astype('uint8')).convert('RGB').save(out/f'{name}.png')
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
