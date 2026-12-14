from pathlib import Path
import sys, bpy
from mathutils import Vector
root=Path(__file__).resolve().parent
dest=root.parents[1]/'outputs'
bpy.ops.wm.open_mainfile(filepath=str(root/'paintRig.blend'),load_ui=True)
sc=bpy.context.scene
sc.view_settings.view_transform='Standard'
sc.view_settings.look='None'
sc.view_settings.exposure=0
sc.cycles.samples=8
sc.cycles.max_bounces=1
sc.cycles.use_denoising=False
sc.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.314,.317,.551,1)
sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value=1.
def part(o):
 z=o.get('part')
 if ('Sculpted_face' in o.name or 'Mannequin' in o.name or any(k in o.name for k in ['Lid_fold','Lid_margin','Inner_ear','Ear_fold'])):return '肌肤'
 if z in ('Face','Eye_L','Eye_R'):return '五官'
 if z in ('Fringe','Hair_back','Hair_long'):return '银发'
 return '衣饰'
def node(t,kind,xy,label):
 n=t.nodes.new(kind);n.location=xy;n.label=label;return n
def paint(m,what):
 t=m.node_tree
 bs=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED')
 out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL')
 src=bs.inputs['Base Color']
 bs.label='原始材质';bs.location=(-65,550)
 out.location=(785,-130)
 emit=node(t,'ShaderNodeEmission',(549,-130),'色块')
 t.links.new(emit.outputs[0],out.inputs[0])
 def wire(q):
    if src.is_linked:t.links.new(src.links[0].from_socket,q)
    else:q.default_value=src.default_value
 if what=='五官':
    wire(emit.inputs[0]);emit.inputs[1].default_value=1.03;return
 N=node(t,'ShaderNodeNewGeometry',(-879,-395),'朝向')
 dot=node(t,'ShaderNodeVectorMath',(-660,-384),'左上方主光');dot.operation='DOT_PRODUCT';dot.inputs[1].default_value=(-.346,-.817,.478)
 t.links.new(N.outputs['Normal'],dot.inputs[0])
 remap=node(t,'ShaderNodeMath',(-463,-383),'范围');remap.operation='MULTIPLY_ADD'
 t.links.new(dot.outputs['Value'],remap.inputs[0])
 remap.inputs[1].default_value=.5;remap.inputs[2].default_value=.5
 shade=node(t,'ShaderNodeValToRGB',(-218,-393),'明暗分区 · '+what)
 t.links.new(remap.outputs[0],shade.inputs[0])
 ramp=shade.color_ramp
 if what=='肌肤':
    steps=[(-.17,(.91,.733,.803)),(-.095,(1.,1.032,1.04))]
 elif what=='银发':
    steps=[(.058,(.463,.355,.613)),(.116,(.68,.60,.79)),(.388,(.68,.6,.79)),(.442,(1.,.99,1.016)),(.925,(1.,.99,1.016)),(.957,(1.115,1.125,1.1))]
 else:steps=[(.24,(.68,.596,.817)),(.29,(1.02,1.018,1.04))]
 a,b=ramp.elements
 for i,(v,c) in enumerate(steps):
    el=(a if not i else b) if i<2 else ramp.elements.new((v+1)*.5)
    el.position=(v+1)*.5;el.color=(*c,1.)
 ramp.interpolation='EASE'
 mul=node(t,'ShaderNodeMixRGB',(316,-128),'乘色');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1.
 if what in ('银发','肌肤'):
    mix=node(t,'ShaderNodeMixRGB',(60,-96),'底色')
    tint=.087 if what=='肌肤' else (.235 if src.is_linked and m.diffuse_color[0]>.65 else 0.)
    mix.inputs[0].default_value=tint;mix.inputs[2].default_value=(1.,.965,1.,1.)
    wire(mix.inputs[1]);t.links.new(mix.outputs[0],mul.inputs[1])
 else:wire(mul.inputs[1])
 t.links.new(shade.outputs[0],mul.inputs[2])
 t.links.new(mul.outputs[0],emit.inputs[0])
new={}
for o in sc.objects:
 if o.type!='MESH' or not o.active_material:continue
 m=o.active_material;what=part(o);key=(m,what)
 if key not in new:
    n=m.copy();n.name=what+' · '+m.name;paint(n,what);new[key]=n
 o.active_material=new[key]
print('Cel materials',len(new))
# A depth discontinuity pass outlines intersecting locks as well as silhouettes.
sc.view_layers[0].use_pass_z=True
tree=bpy.data.node_groups.new('白龙娘 · 轮廓描线','CompositorNodeTree')
sc.compositing_node_group=tree
tree.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
rl=node(tree,'CompositorNodeRLayers',(-1030,0),'深度与底色');rl.scene=sc
rl.layer=sc.view_layers[0].name
def mathnode(x,mode,a,b,label):
 n=node(tree,'ShaderNodeMath',(x,-218),label);n.operation=mode
 tree.links.new(a,n.inputs[0]);n.inputs[1].default_value=b
 return n.outputs[0]
z=mathnode(-805,'MINIMUM',rl.outputs['Depth'],18.,'排除背景')
f=node(tree,'CompositorNodeFilter',(-608,-215),'深度边缘')
f.inputs['Type'].default_value='Laplace';f.inputs['Factor'].default_value=1.
tree.links.new(z,f.inputs['Image'])
edges=mathnode(-406,'ABSOLUTE',f.outputs[0],0,'取边缘')
ramp=node(tree,'ShaderNodeValToRGB',(-200,-218),'线条浓度')
tree.links.new(edges,ramp.inputs[0])
a,b=ramp.color_ramp.elements
a.position=.00142;b.position=.0126;b.color=(.95,.95,.95,1.)
ramp.color_ramp.interpolation='EASE'
mix=node(tree,'ShaderNodeMix',(163,0),'深紫描边');mix.data_type='RGBA'
tree.links.new(ramp.outputs[0],mix.inputs[0])
tree.links.new(rl.outputs[0],mix.inputs[6])
mix.inputs[7].default_value=(.021,.008,.03,1.)
out=node(tree,'NodeGroupOutput',(408,0),'成片')
try:
 aa=node(tree,'CompositorNodeAntiAliasing',(410,0),'平滑线条')
 tree.links.new(mix.outputs[2],aa.inputs[0]);tree.links.new(aa.outputs[0],out.inputs[0]);out.location=(667,0)
except RuntimeError:
 tree.links.new(mix.outputs[2],out.inputs[0])
# An optional close-up camera uses the same lens and focus as the turntable portrait.
facam=sc.camera.copy()
facam.data=sc.camera.data.copy()
sc.camera.users_collection[0].objects.link(facam)
facam.name='面部相机 · 三渲二'
facam.location=(-.006,-1.567,1.587)
facam.rotation_euler=(Vector((-.021,-.074,1.579))-facam.location).to_track_quat('-Z','Y').to_euler()
facam.data.lens=95;facam.hide_set(True)

sc.render.use_compositing=True
sc.render.filepath='//白龙娘-渲染.png'
bpy.data.texts['操作说明'].write('三渲二材质可在着色器编辑器调整「明暗分区」。用 F12 渲染查看深度描线，材质预览只显示分色。\\n'.replace('\\n','\n'))
bpy.context.preferences.filepaths.save_version=0
if '--save' in sys.argv:
 bpy.ops.wm.save_as_mainfile(filepath=str(dest/'白龙娘.blend'),compress=True)
if '--preview' in sys.argv:
 pref=bpy.context.preferences.addons['cycles'].preferences
 try:
    pref.compute_device_type='OPTIX';pref.get_devices()
    for d in pref.devices:d.use=(d.type=='OPTIX')
    if any(d.use for d in pref.devices):sc.cycles.device='GPU'
 except:pass
 sc.render.resolution_percentage=100;sc.cycles.samples=4
 sc.render.resolution_x=632;sc.render.resolution_y=870
 sc.render.filepath=str(root/'inkBlendFull.png')
 bpy.ops.render.render(write_still=True)
 cam=sc.camera;cam.location=(.034,-.861,1.591)
 cam.rotation_euler=(Vector((-.03,-.079,1.588))-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=89
 sc.render.resolution_x=832;sc.render.resolution_y=710
 sc.render.filepath=str(root/'inkBlendFace.png')
 bpy.ops.render.render(write_still=True)
