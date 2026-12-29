"""Produce a triangulated monocoque with Python or Blender."""
import math, struct, json
from pathlib import Path
out = Path(__file__).resolve().parent/'public'/'car.glb'
verts, faces = [], []
for z,w,h in [(-1.95,.19,.43),(-1.48,.37,.72),(-.72,.49,1.02),(-.35,.48,.69),(.45,.43,.63),(1.27,.25,.52),(2.24,.13,.30)]:
    for i in range(16):
        a=math.pi*i/8
        verts.append((w*math.cos(a), .14+(h-.14)*(.5+.5*math.sin(a)),z))
        if z!=-1.95:
            n=len(verts)-1
            m=n+1 if i<15 else n-15
            faces.extend([(n-16,m-16,n),(n,m-16,m)])
for i in range(1,15):
    faces.extend([(0,i+1,i),(96,96+i,97+i)])
try:
    import bpy
except ImportError:
    raw=b''.join(struct.pack('<3f',*v) for v in verts)
    idx=b''.join(struct.pack('<3H',*f) for f in faces)
    buf=raw+idx
    doc=dict(asset=dict(version="2.0"),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0)],
        meshes=[dict(primitives=[dict(attributes=dict(POSITION=0),indices=1)])],
        buffers=[dict(byteLength=len(buf))],bufferViews=[dict(buffer=0,byteLength=len(raw)),dict(buffer=0,byteOffset=len(raw),byteLength=len(idx))],
        accessors=[dict(bufferView=0,componentType=5126,count=len(verts),type="VEC3",min=list(map(min,zip(*verts))),max=list(map(max,zip(*verts)))),
                   dict(bufferView=1,componentType=5123,count=len(faces)*3,type="SCALAR")])
    js=json.dumps(doc).encode()
    js+=b' '*(-len(js)%4)
    out.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(buf),len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh=bpy.data.meshes.new('Velocity')
    mesh.from_pydata([(x,-z,y) for x,y,z in verts],[],faces)
    obj=bpy.data.objects.new('Chassis',mesh)
    bpy.context.collection.objects.link(obj)
    for frame,height in [(1,0),(10,.025),(20,0)]:
        obj.location.z=height
        obj.keyframe_insert(data_path='location',frame=frame)
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_animations=True)
assert out.read_bytes()[:4]==b'glTF'
