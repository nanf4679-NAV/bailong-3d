import bpy, math, json
from mathutils import Vector
from pathlib import Path
here=Path(__file__).resolve().parent
dest=here.parents[1]/'outputs'
# Preserve the authored toon materials, light rig and compositor.
bpy.ops.wm.open_mainfile(filepath=str(dest/'白龙娘.blend'),load_ui=False)
sc=bpy.context.scene
sc.name='白龙娘 · 四时待机'
sc.render.fps=30;sc.render.fps_base=1
sc.frame_start=0;sc.frame_end=1079
sc.frame_set(0)
sc.sync_mode='FRAME_DROP'
sc.render.resolution_x=1440;sc.render.resolution_y=1440;sc.render.resolution_percentage=100
sc.render.filepath='//frames/Bailong_'
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.use_file_extension=True
sc.cycles.samples=16
sc.render.use_persistent_data=True
sc.tool_settings.use_keyframe_insert_auto=False
collections={k.name[:2]:k for k in bpy.data.collections}
source={o.name:(o.active_material,o.users_collection[0],o.get('part'),len(o.data.vertices)) for o in sc.objects if o.type=='MESH'}
assert len(source)==1835
# Work only in this background process, save exclusively to a new file.
bpy.data.batch_remove(ids=[o for o in sc.objects if o.type in {'MESH','EMPTY','ARMATURE'}])
for key in ('00','11'):
 if key in collections and not len(collections[key].objects):bpy.data.collections.remove(collections[key])
bpy.ops.import_scene.gltf(filepath=str(dest/'白龙娘-待机.glb'),merge_vertices=False,disable_bone_shape=True)
bpy.context.view_layer.update()
def move(o,col):
 if col not in list(o.users_collection):col.objects.link(o)
 for k in list(o.users_collection):
  if k!=col:k.objects.unlink(o)
meshes=[o for o in sc.objects if o.type=='MESH']
n=0
for o in meshes:
 name=o.name
 if name not in source:
  if o.data.name in source:name=o.data.name
  elif o.parent and o.parent.name in source:name=o.parent.name
  else:print('unmapped',o.name,o.data.name);continue
 m,col,part,count=source[name]
 assert len(o.data.vertices)==count,name
 o.active_material=m;o['part']=part;o['zone']=part
 move(o,col);n+=1
print('relinked cel shading',n,flush=True)
assert n==1835
rig=next(o for o in sc.objects if o.type=='ARMATURE')
rig.name='白龙娘 · 待机骨架';rig.data.name='Bailong • Animated'
rig.data.display_type='STICK';rig.show_in_front=False
rig.animation_data.action.name='白龙娘 · 逗云 · 舒翼 · 侧耳 · 致意'
move(rig,collections['12']);collections['12'].name='12  待机动画  |  56 根骨骼'
for o in list(sc.objects):
 if o.type=='EMPTY':
  move(o,collections['09']);o.empty_display_size=.01;o.hide_select=True;o.hide_set(True)
for o in list(bpy.context.selected_objects):o.select_set(False)
rig.select_set(True);bpy.context.view_layer.objects.active=rig
# Separate film camera. Original fixed cameras remain available.
data=bpy.data.cameras.new('待机跟拍');data.sensor_fit='VERTICAL';data.sensor_height=36
film=bpy.data.objects.new('待机跟拍 · 36 秒',data);collections['10'].objects.link(film)
film.rotation_mode='QUATERNION';film.hide_set(True)
def smooth(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
planes=json.loads((here/'animCamera.json').read_text())
for i,(yaw,pitch,h,y,x,z) in enumerate(planes):
 frame=i*3
 fov=23-11*smooth(5.52,6.04,y)*(1-smooth(2.22,4.3,h))
 dist=h/(8*math.tan(math.radians(fov/2)))
 data.lens=18/math.tan(math.radians(fov/2))
 target=Vector((x*.25,-z*.25,y*.25+.02775))
 film.location=target+Vector((math.sin(yaw)*math.cos(pitch),-math.cos(yaw)*math.cos(pitch),math.sin(pitch)))*dist
 film.rotation_quaternion=(target-film.location).to_track_quat('-Z','Y')
 for obj,prop in [(data,'lens'),(film,'location'),(film,'rotation_quaternion')]:obj.keyframe_insert(data_path=prop,frame=frame)
sc.camera=film
sc.timeline_markers.clear()
for name,f in [('掌心逗云',0),('舒展双翼',270),('侧耳回望',540),('低头致意',810)]:sc.timeline_markers.new(name,frame=f)
sc.frame_set(0)
t=bpy.data.texts.get('操作说明') or bpy.data.texts.new('操作说明')
t.clear()
t.write('白龙娘 · 36 秒待机动作\n\n按空格播放，0 到 1079 帧，每秒 30 帧。第 1080 帧与首帧同姿，循环时不重复占帧。\n四个时间标记对应逗云、舒翼、侧耳、致意。\n小键盘 0 切换跟拍机位。场景另保留全身相机与面部相机。\n12 待机动画中选中骨架，切到姿态模式后可编辑动画。头发、尾巴、衣袖和表情使用形态键。\n本工程按时间轴播放。需要指尖控制器时请用白龙娘.blend，需要拖动或单独点播请用互动版。\n')
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  v=area.spaces.active;v.shading.type='MATERIAL';v.shading.studio_light='studio.exr'
  v.shading.studiolight_background_alpha=0;v.shading.studiolight_intensity=.87
  v.overlay.show_overlays=False;v.clip_start=.01;v.region_3d.view_location=(0,0,.914)
  v.region_3d.view_distance=3.18;v.region_3d.view_rotation=bpy.data.objects['全身相机'].rotation_euler.to_quaternion();v.region_3d.view_perspective='ORTHO'
 elif area.type=='OUTLINER':area.spaces.active.use_filter_object_content=False
bpy.context.preferences.filepaths.save_version=0
sc['Attribution']='Bailong 3D by nanf4679-NAV | https://github.com/nanf4679-NAV/bailong-3d'
sc['License']='CC BY 4.0 | https://creativecommons.org/licenses/by/4.0/'
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'白龙娘-待机.blend'),compress=True)
print('ANIMATION_SAVED',len(meshes),len(rig.data.bones),len(bpy.data.actions),flush=True)
