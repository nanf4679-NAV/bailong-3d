from pathlib import Path
import json,struct,numpy as np
d=Path('../../outputs')
b=(d/'白龙娘.glb').read_bytes()
sz=int.from_bytes(b[12:16],'little')
g=json.loads(b[20:20+sz])
buf=memoryview(b)[28+sz:]
sk=g['skins'][0]
J=sk['joints']
N=g['nodes']
M=g['meshes']
def att(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0)
 return np.frombuffer(buf,{5123:'<u2',5121:'u1',5125:'<u4',5126:'<f4'}[a['componentType']],a['count']*{'VEC3':3,'VEC4':4,'MAT4':16,'SCALAR':1}[a['type']],off).reshape(a['count'],-1)
if __name__=='__main__':
 print(len(b),g['scenes'],len(N),len(M),g.keys())
 for i in [0,1,J[0],J[1],J[2],J[3],J[13],J[-2]]:print(i,str(N[i])[:239])
 print('joint list',[(i,N[j]['name']) for i,j in enumerate(J)])
 hits=set()
 for i,n in enumerate(N):
  if 'mesh' not in n:continue
  m=M[n['mesh']];p=m['primitives'][0]
  if n['extras']['part'] in hits and not (n['name'].startswith('Eye_L') or 'Lip' in n['name'] or 'Brow' in n['name']):continue
  hits.add(n['extras']['part'])
  print(i,n['name'],n['extras']['part'],m.get('name'),len(p.get('targets',[])),g['accessors'][p['attributes']['POSITION']]['count'])
 print('blink',str(next(m for m in M if m['primitives'][0].get('targets')))[:390])
