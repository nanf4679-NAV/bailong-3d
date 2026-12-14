import bpy, os, sys, math
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent
dest=root.parents[1]/'outputs'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.fps=30
bpy.ops.import_scene.gltf(filepath=str(dest/'白龙娘-待机.glb'),merge_vertices=False,disable_bone_shape=True)
sc.frame_start=0;sc.frame_end=1079
meshes=[o for o in sc.objects if o.type=='MESH']
rig=next(o for o in sc.objects if o.type=='ARMATURE')
puff=next(o for o in sc.objects if 'Cloud_Spirit_motion' in o.name)
print('objects',len(meshes),len(rig.pose.bones),len([o for o in meshes if o.data.shape_keys]),'actions',len(bpy.data.actions),'slot_count',sum(len(a.slots) for a in bpy.data.actions))
print('action ranges',[(a.name,tuple(a.frame_range)) for a in list(bpy.data.actions)[:5]])
print('mesh examples',[(o.name,o.active_material.name,o.get('part')) for o in meshes[148:152]])
assert len(meshes)==1835 and len(rig.pose.bones)==56
assert len([o for o in meshes if o.data.shape_keys])>300
assert len(bpy.data.actions)>0
print('root',list(rig.matrix_world.translation),'head',rig.pose.bones.get('Head'))
def mesh(key): return next(o for o in meshes if key in o.name or key in o.data.name or (o.parent and key in o.parent.name))
dg=bpy.context.evaluated_depsgraph_get()
def point(name,j):
 o=mesh(name).evaluated_get(dg);return (o.matrix_world @ o.data.vertices[j].co)
def bone(name):return rig.matrix_world@rig.pose.bones[name].head
def key(name):return list(mesh(name).data.shape_keys.key_blocks)[1].value
shots=[]
for f in [0,84,118,153,345,362,628,688,900,1080]:
 sc.frame_set(f);dg.update()
 pts=[bone('Head'),bone('Foot.R'),point('Spirit_001_',0),point('Tail_001_',-1),point('Wing_L_001_',-1),point('Sleeve_L_001_',-1),point('Hair_long_001_',-1)]
 print('frame',f,'cloud',list(round(x,4) for x in pts[2]),'eye',round(key('Eye_L_002_'),3),'lid',round(list(mesh('Eye_L_007_').data.shape_keys.key_blocks)[-1].value,2),flush=True)
 shots.append(pts)
sep=[max((p-q).length for p in series for q in series) for series in zip(*shots)]
print('movement [head foot cloud tail wing sleeve hair]',sep)
loop=max((p-q).length for p,q in zip(shots[0],shots[-1]))
print('loop error',loop)
assert sep[0]>.02 and sep[1]<.00001 and sep[2]>.05 and sep[4]>.011 and sep[5]>.005 and loop<.00004
print('IMPORT_AND_LOOP_OK')
