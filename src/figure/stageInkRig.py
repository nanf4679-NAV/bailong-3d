import bpy, os, math, numpy as np, time, sys
from mathutils import Vector
from pathlib import Path
here=Path(__file__).resolve().parent
dest=here.parents[1]/'outputs'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.name='白龙娘 · 月白'
sc.unit_settings.system='METRIC'
sc.render.fps=30
bpy.ops.import_scene.gltf(filepath=str(here/'paintSource.glb'),merge_vertices=False,disable_bone_shape=True)
bpy.context.view_layer.update()
objects=[o for o in sc.objects if o.type=='MESH']
print('Imported', len(objects),'mesh parts',len(bpy.data.materials),'materials')
def coll(name):
    v=bpy.data.collections.new(name);sc.collection.children.link(v);return v
def move(o,v):
    for k in list(o.users_collection):k.objects.unlink(o)
    v.objects.link(o)
controls=coll('00  拖拽控制器  |  G 移动 · Alt G 复原见说明')
controls.name='00  拖拽控制器  |  G 移动'
parts={
'01  素体 · 身体与五官':['Form','Face','Eye_L','Eye_R'],
'02  银白长发、发饰与龙角':['Fringe','Hair_long','Hair_back','Horn_L','Horn_R'],
'03  衣身与饰品':['Bodice'],
'04  臂环与袖口配饰':['Arm_L','Arm_R','Hands'],
'05  衣袖与长裙':['Sleeve_L','Sleeve_R','Gown','Lining'],
'06  腿饰与鞋履':['Legs','Heels'],
'07  双翼与鳞尾':['Wing_L','Wing_R','Tail'],
'08  云团与底座':['Spirit','Base']}
groups={};trees=coll('09  部件层级')
for name,zones in parts.items():
    collection=coll(name)
    for z in zones:groups[z]=collection
for o in list(sc.objects):
    if o.type=='EMPTY':
        o.empty_display_type='PLAIN_AXES';o.empty_display_size=.008;o.hide_select=True;o.hide_set(True)
        move(o,trees)
# Deform bones from the exported skin, reoriented to the authored hinge axes.
import json
info=json.loads((here/'bindinfo.json').read_text(encoding='utf-8'))
rig=next(o for o in sc.objects if o.type=='ARMATURE')
rig.name='全身 · 关节骨架';rig.data.name='Bailong · Body'
rigdata=rig.data
rigdata.display_type='STICK';rig.show_in_front=False
fingerlayer=coll('11  十指 · 指尖拖动  |  G 移动')
move(rig,coll('12  全身骨架  |  姿态模式旋转'))
def convert(v):return Vector((v[0],-v[2],v[1]))
bpy.ops.object.select_all(action='DESELECT')
rig.hide_set(False);rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
for j,row in enumerate(info):
    b=rigdata.edit_bones[row['name']]
    b.use_connect=False
for j,row in enumerate(info):
    b=rigdata.edit_bones[row['name']]
    b.head=convert(row['head']);b.tail=convert(row['tail'])
    x=convert(row['axis']);y=(b.tail-b.head).normalized()
    b.align_roll(x.cross(y).normalized())
    if row.get('flex') and info[row['parent']].get('flex'):b.use_connect=True
bpy.ops.object.mode_set(mode='OBJECT')
fingers=[]
for row in info:
    name=row['name']
    bone=rig.pose.bones[name];bone.rotation_mode='XYZ';bone.ik_stretch=0.
    bone.lock_scale=(True,True,True);bone.lock_location=(True,True,True)
    if not row.get('flex'):
        bone.bone.hide=False;bone.lock_rotation=(False,False,False)
        if name.startswith('Shin'):
            bone.lock_rotation=(False,True,True)
            limit=bone.constraints.new('LIMIT_ROTATION');limit.owner_space='LOCAL';limit.use_limit_x=True;limit.min_x=math.radians(-4);limit.max_x=math.radians(129)
        if name in ['Root','Hips']:bone.lock_location=(False,False,False)
        continue
    bend=row['flex'];splay=row['side']
    bone.lock_rotation=(False,True,not splay)
    bone.lock_ik_y=True;bone.lock_ik_z=not splay;bone.use_ik_limit_x=True
    bone.ik_min_x=math.radians(bend[0]);bone.ik_max_x=math.radians(bend[1])
    if splay:
        bone.use_ik_limit_z=True;bone.ik_min_z=-math.radians(splay);bone.ik_max_z=math.radians(splay)
        bone.ik_stiffness_z=.8
    if '_DIP.' not in name and '_IP.' not in name:continue
    bone.ik_stiffness_x=.36
    i=len(fingers);label=('右手' if i<5 else '左手')+' · '+['拇指','食指','中指','无名指','小指'][i%5]
    base=bpy.data.objects.new('Rest '+name,None);trees.objects.link(base)
    base.parent=rig;base.parent_type='BONE';base.parent_bone='Palm.'+name[-1];base.location=rig.data.bones[base.parent_bone].matrix_local.inverted() @ convert(row['tail'])-Vector((0,rig.data.bones[base.parent_bone].length,0));base.hide_select=True;base.hide_set(True)
    ctrl=bpy.data.objects.new(label,None);fingerlayer.objects.link(ctrl)
    ctrl.parent=base;ctrl.empty_display_type='SPHERE';ctrl.empty_display_size=.0174
    ctrl.color=(.52,.85,1.,1.);ctrl.show_in_front=True
    ctrl.lock_rotation=(True,True,True);ctrl.lock_scale=(True,True,True)
    ctrl['提示']='G 移动指尖，Alt G 还原。超过关节范围时，指尖停在可达位置。'
    fingers.append(ctrl)
    ik=bone.constraints.new('IK');ik.name='指尖 · 三节联动';ik.target=ctrl
    ik.chain_count=3;ik.use_tail=True;ik.use_stretch=False;ik.use_rotation=False;ik.iterations=180
for obj in objects:
    for mod in obj.modifiers:
        if mod.type=='ARMATURE':
            mod.use_deform_preserve_volume=True
bpy.context.view_layer.update()
assert len(fingers)==10
def tips():
    dep=bpy.context.evaluated_depsgraph_get();r=rig.evaluated_get(dep)
    return np.array([tuple(b.tail) for b in r.pose.bones if b.name.endswith(('DIP.R','DIP.L','_IP.R','_IP.L'))])
for i,c in enumerate(fingers):
    before=tips()
    c.location=(.012,-.007,.032 if i<5 else -.028)
    bpy.context.view_layer.update()
    changes=np.linalg.norm(tips()-before,axis=1)
    c.location=(0,0,0)
    bpy.context.view_layer.update()
    drift=np.max(np.abs(tips()-before))
    print('Test finger',i,c.name,round(changes.max(),6),np.sum(changes>.0001),round(drift,7))
    assert changes.max()>.001 and np.sum(changes>.0001)==1 and drift<.00005
print('Hand rig verified',len(fingers),len(rigdata.bones))
rig.select_set(False)


studio=coll('10  摄影棚')
def pos(x,y,z):
    return Vector((x*.25,-z*.25,.02775+.25*y))
def controller(name,loc,r,color=(.4,.83,1.,1.)):
    parent=bpy.data.objects.new('Anchor '+name,None);trees.objects.link(parent)
    parent.location=pos(*loc);parent.empty_display_size=.001;parent.hide_select=True;parent.hide_set(True)
    ctrl=bpy.data.objects.new(name,None);controls.objects.link(ctrl);
    ctrl.parent=parent;ctrl.empty_display_type='CIRCLE';ctrl.empty_display_size=r;ctrl.rotation_euler.x=math.pi/2
    ctrl.color=color;ctrl.show_in_front=True;ctrl.lock_rotation=(True,True,True);ctrl.lock_scale=(True,True,True)
    ctrl['提示']='选中后按 G 微调，Alt G 可还原。'
    return ctrl
ctrls=[
controller('01 · 身体',(0,4.73,.64),.061),
controller('02 · 发梢（画面左）',(-.689,5.68,.4),.043),
controller('03 · 发梢（画面右）',(.682,5.751,.4),.043),
controller('04 · 垂袖（画面左）',(-1.24,1.987,.84),.068),
controller('05 · 垂袖（画面右）',(1.248,3.019,.87),.068),
controller('06 · 裙摆',(.463,1.568,1.036),.078),
controller('07 · 小云团',(1.533,5.95,.79),.064),
controller('08 · 龙尾',(1.636,2.116,.297),.061)]
bpy.context.view_layer.update()
def smooth(a,b,x):
    u=np.clip((x-a)/(b-a),0,1);return u*u*(3.-2.*u)
def weight(o,slot,values):
    w=np.rint(np.clip(values,0,1)*40).astype(np.int16)
    if w.max()<=0:return
    v=o.vertex_groups.new(name=ctrls[slot].name)
    for i in np.unique(w):
        if i>0:v.add(np.where(w==i)[0].tolist(),int(i)/40.,'REPLACE')
    mod=o.modifiers.new('牵引 · '+ctrls[slot].name,'HOOK')
    mod.object=ctrls[slot];mod.matrix_inverse=ctrls[slot].matrix_world.inverted()@o.matrix_world
    mod.vertex_group=v.name;mod.strength=1.;mod.falloff_type='NONE'
def coords(o):
    a=np.empty(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',a)
    b=np.array(o.matrix_world);x=a.reshape(-1,3)@b[:3,:3].T+b[:3,3]
    return x
tests={}
for o in objects:
    z=o.get('part','')
    if not z:
        z=next((key for key in groups if o.name.startswith(key+'_')),'')
    if z not in groups: print('No matching group',o.name);continue
    move(o,groups[z])
    if z in ['Base','Legs','Heels']:continue
    if o.data.users>1:o.data=o.data.copy()
    p=coords(o);x=p[:,0]*4;y=(p[:,2]-.02775)*4
    ones=np.ones(len(x))
    if z in ['Fringe','Hair_back','Hair_long']:
        W=.78*(1-smooth(4.38,6.49,y))+.12*(1-smooth(6.25,6.65,y))
        if 'Hair_base' in o.name:W*=.24
        weight(o,1,W*(1-smooth(-.32,.32,x)))
        weight(o,2,W*smooth(-.32,.32,x))
    if z=='Sleeve_L':weight(o,3,1-smooth(2.16,5.243,y))
    if z=='Sleeve_R':weight(o,4,1-smooth(3.05,5.236,y))
    if z in ['Gown','Lining']:weight(o,5,(1-smooth(1.16,3.7,y))*smooth(.03,.6,y))
    if z=='Spirit':weight(o,6,ones)
    if z=='Tail':weight(o,7,1-smooth(2.483,4.15,y))
    if z not in ['Tail','Gown','Lining']:
        w=ones if z in ['Sleeve_L','Sleeve_R','Hair_back','Hair_long','Fringe','Spirit'] else ones if z.startswith('Wing') else smooth(4.17,4.81,y)
        weight(o,0,w)
    for m in o.modifiers:
        if m.type=='HOOK':
            idx=ctrls.index(m.object)
            if idx not in tests or len(o.data.vertices)>len(tests[idx].data.vertices):tests[idx]=o
print('Controllers',len(ctrls),'HOOK groups',sum(len(o.modifiers) for o in objects))
def ev(o):
    dep=bpy.context.evaluated_depsgraph_get();ob=o.evaluated_get(dep)
    return coords(ob)
for slot,o in tests.items():
    before=ev(o)
    ctrls[slot].location.x=.041
    bpy.context.view_layer.update()
    diff=np.max(np.abs(ev(o)-before))
    print('Handle',slot,o.name,'delta',round(diff,4))
    ctrls[slot].location.x=0
    bpy.context.view_layer.update()
    assert diff>.0001 and np.max(np.abs(ev(o)-before))<.00004
assert len(tests)==len(ctrls)
# Eyelid drivers. One keyed property per eye, including lashes and waterline.
for side,label in [('L','左眼'),('R','右眼')]:
    key='Blink.'+side
    rig[key]=0.0
    rig.id_properties_ui(key).update(min=0.,max=1.,soft_min=0.,soft_max=1.,default=0.,description=label+'闭合程度 · 睁眼 0 / 半闭 0.5 / 闭眼 1')
# Make the properties available in the evaluated rig before adding dependencies.
rig.update_tag()
bpy.context.view_layer.update()
lid_meshes=[]
for o in objects:
    keys=o.data.shape_keys
    if not keys:continue
    assert len(keys.key_blocks)==3, o.name
    for block in list(keys.key_blocks)[1:]:
        side=block.name[-1]
        assert side in ('L','R') and 'Blink' in block.name,block.name
        key='Blink.'+side
        driver=block.driver_add('value').driver
        driver.type='SCRIPTED'
        variable=driver.variables.new()
        variable.name='lid'
        variable.type='SINGLE_PROP'
        variable.targets[0].id=rig
        variable.targets[0].data_path='["'+key+'"]'
        driver.expression='min(2*lid,2-2*lid)' if 'Half' in block.name else 'max(0,2*lid-1)'
    lid_meshes.append(o)
assert len(lid_meshes)==38, len(lid_meshes)
print('Blink bindings',len(lid_meshes))
rig.update_tag()
bpy.context.view_layer.update()
for obj in lid_meshes:
    keys=obj.data.shape_keys
    for f in keys.animation_data.drivers:
        if not f.driver.is_valid:
            f.driver.is_valid=True
            f.driver.expression+=' '
    keys.update_tag()
bpy.context.view_layer.update()
for side in 'LR':
    o=next(o for o in lid_meshes if 'Lid_fold' in o.name and o.data.shape_keys.key_blocks.get('Blink.'+side))
    before=ev(o)
    for n in [.5,1.,0.]:
        rig['Blink.'+side]=n
        rig.update_tag()
        bpy.context.view_layer.update()
        travel=float(np.max(abs(ev(o)-before)))
        print('Blink',side,n,round(travel,6))
        if n>0:assert .015*n<travel<.029*n
        else:assert travel<.00002

# Studio presentation
w=bpy.data.worlds.new('Twilight');w.use_nodes=True
w.node_tree.nodes['Background'].inputs['Color'].default_value=(.28,.267,.44,1.)
w.node_tree.nodes['Background'].inputs['Strength'].default_value=.491;sc.world=w
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Portrait')
camera=bpy.data.objects.new('全身相机',cam);studio.objects.link(camera);camera.location=(-.495,-5.411,1.396);point(camera,(0,0,.92));sc.camera=camera;cam.lens=92
def light(name,xyz,power,rgb,width):
    data=bpy.data.lights.new(name,'AREA');obj=bpy.data.objects.new(name,data);studio.objects.link(obj)
    obj.location=xyz;point(obj,(0,0,1.015));data.energy=power;data.shape='DISK';data.size=width;data.color=rgb
    obj.hide_set(True)
light('主光',(-2.1,-2.7,3.8),215,(1.,.894,.818),2.3)
light('柔光',(2.3,-1.77,2.4),113,(.81,.885,1.),2.2)
light('边缘光',(.9,1.8,2.7),214,(.79,.84,1.),1.6)
light('面部',(.05,-2.28,1.659),38,(1.,.885,.87),1.16)
camera.hide_set(True)
sc.render.engine='CYCLES';sc.cycles.samples=36;sc.cycles.use_denoising=True
sc.render.resolution_x=1200;sc.render.resolution_y=1680;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
for o in list(bpy.context.selected_objects):o.select_set(False)
for ob in objects:ob.hide_select=False
ctrls[0].select_set(True);bpy.context.view_layer.objects.active=ctrls[0]
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        v=area.spaces.active
        v.shading.type='MATERIAL';v.shading.studio_light='studio.exr';v.shading.studiolight_background_alpha=0.;v.shading.studiolight_intensity=.866
        v.overlay.show_floor=False;v.overlay.show_axis_x=False;v.overlay.show_axis_y=False;v.overlay.show_extras=True;v.overlay.show_relationship_lines=False;v.overlay.show_cursor=False
        v.clip_start=.01;v.region_3d.view_location=(0,0,.92);v.region_3d.view_distance=3.08
        v.region_3d.view_rotation=camera.rotation_euler.to_quaternion();v.region_3d.view_perspective='ORTHO'
    elif area.type=='OUTLINER':
        area.spaces.active.use_filter_object_content=False
note=bpy.data.texts.new('操作说明')
note.write('12 全身骨架  选中骨架进入姿态模式，R 旋转，Alt R 清除旋转。膝关节沿局部 X 轴弯曲。\n白龙娘  /  造型与控制\n\n在 11 十指 集合选中单个指尖球，按 G 拖动，Alt G 还原这一指。指骨链已关闭缩放，极限姿势要留意指间穿插。\n在 00 拖拽控制器 中选中圆环，按 G 移动，左键确认，Alt G 还原。\n01 集合包含连通的身体和独立头部，头发、衣饰、鞋履与龙族特征均在其他集合。\n正面视图可按小键盘 1。各个部件使用 Hook 修改器，适合小幅调整。\n贴身衣料与配件按手办造型制作。大幅移动会相交。\n互动版网页提供分束拨发、分段尾部动作和转台，GLB 含指骨与蒙皮。\n')
note.write('选中 12 集合的骨架，打开物体属性下的自定义属性。Blink.L 与 Blink.R 对应角色左右眼，0 睁眼，0.5 半闭，1 闭合，可插入关键帧。\n')
sc.render.filepath='//白龙娘-渲染.png'
bpy.context.preferences.filepaths.save_version=0
sc['Attribution']='Bailong 3D by nanf4679-NAV | https://github.com/nanf4679-NAV/bailong-3d'
sc['License']='CC BY 4.0 | https://creativecommons.org/licenses/by/4.0/'
bpy.ops.wm.save_as_mainfile(filepath=str(here/'paintRig.blend'),compress=True)
print('SAVE_OK')
if '--render-check' in sys.argv:
    pref=bpy.context.preferences.addons['cycles'].preferences
    try:
        pref.compute_device_type='OPTIX';pref.get_devices()
        for d in pref.devices:d.use=(d.type=='OPTIX')
        if any(d.use for d in pref.devices):sc.cycles.device='GPU'
    except:pass
    sc.render.resolution_percentage=58;sc.cycles.samples=10;sc.render.filepath=str(here/'blender.png')
    bpy.ops.render.render(write_still=True)
