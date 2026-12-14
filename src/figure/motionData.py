from readIdle import *
from scipy.spatial.transform import Rotation as R
from scipy.spatial import cKDTree
D=json.loads(Path('animSettings.json').read_text())
n=D['count'];dynamics=range(0,n,3);frames=len(dynamics)
def take(f,*shape):
 return np.fromfile(f,dtype='<f4',count=np.prod(shape)).reshape(shape)
with open('animMotion.bin','rb') as f:
 poses=np.empty((n,56,4,4),dtype='f8');cloud=np.empty((n,4,4));face=np.empty((n,6))
 hair=[];cloth=[]
 for i in range(n):
  poses[i]=take(f,56,4,4).transpose(0,2,1);cloud[i]=take(f,4,4).T;face[i]=take(f,6)
  if i%3==0:
   hair.append(take(f,D['n'],12));cloth.append(take(f,D['fh'],D['fw'],4))
 assert f.read(1)==b''
hair=np.stack(hair);cloth=np.stack(cloth)
print('animation',poses.shape,cloud.shape,hair.shape,cloth.shape,flush=True)
parents={c:i for i,node in enumerate(N) for c in node.get('children',[])}
indices=[J.index(parents[j]) if parents[j] in J else 0 for j in J]
ib=att(sk['inverseBindMatrices']).reshape(56,4,4).transpose(0,2,1).astype('f8')
rest=np.linalg.inv(ib)
def world(x):
 w=poses@rest
 return np.linalg.inv(w[:,indices])@w
local=world(poses)
loc=np.array([N[j].get('translation',[0,0,0]) for j in J])
print('local pos diff',abs(local[:,:,:3,3]-loc).max(), 'loop',np.max(abs(poses[-1]-poses[0])), 'solvers',np.max(np.abs(hair[-1]-hair[0])),np.max(abs(cloth[-1]-cloth[0])))
shapeData=[];mapData={}
with open('animStatic.bin','rb') as f:
 for info in D['shapes']:
  count=info['n']
  p=take(f,count,3)
  shapes=take(f,len(info['k']),2,count,3)
  shapeData.append((info,p,shapes))
 for info in D['parts']:
  count=info['n'];p=take(f,count,3);uv=take(f,count,2)
  keep=uv[:,0]>=0
  if keep.any():mapData.setdefault((1 if info['reg'] in [1,2] else 3 if info['reg'] in [3,4] else 8),[]).append(np.c_[p[keep],uv[keep]])
 assert not f.read(1)
def meshes():
 for i,node in enumerate(N):
  if 'mesh' not in node:continue
  m=M[node['mesh']];pr=m['primitives'][0]
  yield i,node,m,pr,att(pr['attributes']['POSITION'])
def matches(category):
 array=np.vstack(mapData[category])
 tree=cKDTree(array[:,:3])
 for i,node,m,pr,p in meshes():
  part=node['extras']['part']
  if category==1 and part not in ('Fringe','Hair_back','Hair_long'):continue
  if category==3 and part not in ('Sleeve_L','Sleeve_R'):continue
  if category==8 and part!='Tail':continue
  dist,k=tree.query(p,k=1,distance_upper_bound=.00002)
  if np.isfinite(dist).mean()>.98:yield i,node,m,pr,p,array[k.clip(max=len(array)-1),3:]
if __name__=='__main__':
 for cat in mapData:
  print('map',cat,len(np.vstack(mapData[cat])),sum(len(p) for i,node,m,pr,p,uv in matches(cat)))
 for info,p,shapes in shapeData:
  dist,i=min((abs(p-v).max(),i) for i,node,m,pr,v in meshes() if node['name'].endswith('_'+info['name']) and len(p)==len(v))
  print('shape',N[i]['name'],dist)
 print('key differences',[(N[J[j]]['name'],round(float(abs(local[:,j,:3,3]-loc[j]).max()),5)) for j in range(56) if np.max(abs(local[:,j,:3,3]-loc[j]))>.00001])
