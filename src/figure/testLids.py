from pathlib import Path
import bpy, numpy as np
here=Path(__file__).resolve().parent
dest=here.parents[1]/'outputs'
bpy.ops.wm.open_mainfile(filepath=str(dest/'白龙娘.blend'),load_ui=False)
sc=bpy.context.scene
rig=next(o for o in sc.objects if o.type=='ARMATURE')
shapes=[o for o in sc.objects if o.type=='MESH' and o.data.shape_keys]
print('Lids after reload',len(shapes))
assert len(shapes)==38
bpy.context.view_layer.update()
def loc(o):
    v=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    a=np.empty(len(v.data.vertices)*3,np.float32)
    v.data.vertices.foreach_get('co',a)
    return a.reshape(-1,3) @ np.array(v.matrix_world)[:3,:3].T
eyes={k:next(o for o in shapes if 'Lid_fold' in o.name and o.data.shape_keys.key_blocks.get('Blink.'+k)) for k in 'LR'}
rest={k:loc(o) for k,o in eyes.items()}
for l,r in [(.5,0.),(1.,0.),(0.,.5),(.0,1.),(.27,.84),(1.,1.),(0.,0.)]:
    rig['Blink.L']=l;rig['Blink.R']=r
    rig.update_tag()
    bpy.context.view_layer.update()
    for o in shapes:
        keys=o.data.shape_keys
        for f in keys.animation_data.drivers:
            assert f.driver.is_valid and f.is_valid
        for block in list(keys.key_blocks)[1:]:
            x=l if block.name.endswith('.L') else r
            wanted=1-abs(2*x-1) if 'Half' in block.name else max(2*x-1,0.)
            assert abs(block.value-wanted)<.00001,(o.name,block.name,block.value,wanted)
    for side,n in zip('LR',[l,r]):
        diff=float(np.max(abs(loc(eyes[side])-rest[side])))
        print('LID CHECK',side,round(n,3),round(1000*diff,4),'mm')
        if n:assert .015*n<diff<.029*n
        else:assert diff<.00002
print('INDEPENDENT_EYES_PASS',len(shapes)*2)
