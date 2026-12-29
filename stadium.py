"""Bake reusable spectator parts, seating variation and camera waypoints."""
import json
from pathlib import Path
import numpy as np
from PIL import Image

rng=np.random.default_rng(23)
out=Path('public')
parts=[
 # x y z, dimensions, material, movement
 [0,.72,0,.38,.55,.25,0,1],[0,1.13,0,.25,.27,.25,1,1],
 [0,1.27,.035,.29,.09,.33,0,1],
]
for side in (-1,1):
    parts.extend([[side*.11,.43,.13,.16,.16,.44,2,0],
                  [side*.11,.23,.29,.15,.44,.15,2,0],
                  [side*.245,.69,.09,.11,.45,.13,1,2*side],
                  [side*.245,.48,.1,.13,.14,.13,1,2*side]])
poses=[[float(np.sin(a)),float(max(0,np.sin(a))**2)] for a in np.arange(64)*np.pi/32]
intro=[]
for t in np.linspace(0,1,151):
    f=t*t*(3-2*t)
    intro.append([float(11*np.sin(f*np.pi)),float(24-21.35*f),float(88-95*f),float(51-39*f)])
(out/'stadium.json').write_text(json.dumps(dict(parts=parts,poses=poses,intro=intro)))
grass=rng.normal(0,13,(512,512,1))+np.array([82,121,64])
Image.fromarray(grass.clip(0,255).astype('uint8')).save(out/'grass.png')
try:
    import bpy
except ImportError:
    print('Using instanced spectator components')
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for x,y,z,w,h,l,material,motion in parts:
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
        obj=bpy.context.object
        obj.scale=(w,l,h)
        obj.name=f'Fan_{material}_{motion}'
        if motion:
            for i,(wave,jump) in enumerate(poses):
                obj.location.z=y+jump*.22+(wave*.33 if abs(motion)==2 else 0)
                obj.rotation_euler.x=wave if abs(motion)==2 else 0
                obj.keyframe_insert(data_path='location',frame=i+1)
                obj.keyframe_insert(data_path='rotation_euler',frame=i+1)
    bpy.ops.export_scene.gltf(filepath=str((out/'fan.glb').resolve()),export_format='GLB',export_animations=True)
