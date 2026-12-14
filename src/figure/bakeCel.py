from pathlib import Path
import numpy as np,json,struct
b=Path('paintSource.glb').read_bytes()
n=struct.unpack_from('<I',b,12)[0]
j=json.loads(b[20:20+n]);raw=bytearray(b[28+n:])
meshdata={o['mesh']:o for o in j['nodes'] if 'mesh' in o}
def attribute(i):
 a=j['accessors'][i]
 view=j['bufferViews'][a['bufferView']]
 assert a['componentType']==5126 and a['type']=='VEC3' and view.get('byteStride',12)==12
 return np.frombuffer(b,'<f4',3*a['count'],28+n+view.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3)
def ramp(a,b,u):
 t=np.clip((u-a)/(b-a),0,1);return t*t*(3-2*t)
def mix(a,b,t):return np.multiply(a,1-t)+np.multiply(b,t)
seen=set()
for index,m in enumerate(j['meshes']):
 o=meshdata[index]
 zone=o['extras']['part']
 prim=m['primitives'][0];attrs=prim['attributes']
 material=j['materials'][prim['material']]
 rgb=material['pbrMetallicRoughness'].get('baseColorFactor',[1,1,1,1])[:3]
 normals=attribute(attrs['NORMAL'])
 col=attribute(attrs['COLOR_0'])*rgb if 'COLOR_0' in attrs else np.broadcast_to(rgb,normals.shape)
 t=normals @ np.array([[-.355],[.524],[.794]])
 if (zone=='Face' and 'Sculpted_face' in o['name']) or (zone=='Form' and 'Mannequin' in o['name']) or any(x in o['name'] for x in ['Lid_fold','Lid_margin','Inner_ear','Ear_fold']):
    c=(.91*col+[.092,.087,.098])*mix([.91,.733,.803],[1.,1.032,1.04],ramp(-.17,-.095,t))
 elif zone in ('Eye_R','Eye_L','Face'):
    c=col*1.03
 elif zone in ('Fringe','Hair_long','Hair_back'):
    c=mix(col,[1.,.956,1.],.44*ramp(.40,.85,col[:,0:1]))
    c*=mix([.68,.60,.79],[1.,.976,1.016],ramp(.388,.442,t))
    c=mix(c,1.,.61*ramp(.93,.953,t))*mix([.68,.593,.776],1.,ramp(.057,.116,t))
 else:c=col*mix([.68,.596,.817],[1.02,1.018,1.04],ramp(.24,.29,t))
 assert c.shape==normals.shape and np.isfinite(c).all()
 c=np.clip(c,0,1).astype('<f4');d=c.tobytes()
 if 'COLOR_0' in attrs and attrs['COLOR_0'] not in seen:
    i=attrs['COLOR_0'];a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
    offset=v.get('byteOffset',0)+a.get('byteOffset',0)
    assert len(d)==v['byteLength']
    raw[offset:offset+len(d)]=d
 else:
    a={'bufferView':len(j['bufferViews']),'componentType':5126,'type':'VEC3','count':len(c)}
    j['bufferViews'].append(dict(buffer=0,byteOffset=len(raw),byteLength=len(d),target=34962))
    i=attrs['COLOR_0']=len(j['accessors']);j['accessors'].append(a)
    raw.extend(d)
 seen.add(i)
 a['min']=c.min(axis=0).tolist();a['max']=c.max(axis=0).tolist()
for m in j['materials']:
 m['extensions']={'KHR_materials_unlit':{}}
 m['pbrMetallicRoughness']={'metallicFactor':0,'roughnessFactor':1}
j['extensionsUsed']=['KHR_materials_unlit']
j['buffers'][0]['byteLength']=len(raw)
js=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode('utf-8')
js+=b' '*(-len(js)%4)
assert len(raw)%4==0
d=struct.pack('<4sIII4s',b'glTF',2,28+len(raw)+len(js),len(js),b'JSON')+js+struct.pack('<I4s',len(raw),b'BIN\0')+raw
Path('../../outputs/白龙娘.glb').write_bytes(d)
print('Cel shading',len(seen),len(raw),len(d))
