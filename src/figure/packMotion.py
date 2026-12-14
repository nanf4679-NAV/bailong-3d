# Bake the FK and expression tracks, then fit looping rest-space morphs
# to actual strand guides and the six fabric lattices. The source is untouched.
import os
for key in ('OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','OMP_NUM_THREADS'):os.environ[key]='4'
from motionData import *
import hashlib
assert poses.shape[1]==len(J)==56 and abs(local[:,:,:3,3]-loc).max()<1e-5
assert np.max(abs(poses[-1]-poses[0]))<1e-6
A={'name':'Bailong • Idle 36s','samplers':[],'channels':[],'extras':{'segments':['0–9 Cloud','9–18 Wings','18–27 Listen','27–36 Bow']}}
g['animations']=[A]
out=bytearray(buf)
def put(a,kind='VEC3',bound=False,target=False):
 a=np.ascontiguousarray(a,dtype='<f4').reshape(-1,{'VEC3':3,'VEC4':4,'SCALAR':1}[kind])
 assert np.isfinite(a).all()
 v={'buffer':0,'byteOffset':len(out),'byteLength':a.nbytes}
 if target:v['target']=34962
 out.extend(a.tobytes())
 obj={'bufferView':len(g['bufferViews']),'componentType':5126,'count':len(a),'type':kind}
 if bound:obj.update(min=a.min(0).tolist(),max=a.max(0).tolist())
 g['bufferViews'].append(v);g['accessors'].append(obj)
 return len(g['accessors'])-1
times={i:put(np.linspace(0,36,i),'SCALAR',True) for i in (n,frames)}
cache={}
def track(node,path,x):
 x=np.ascontiguousarray(x,dtype='f4')
 assert np.max(abs(x[0]-x[-1]))<.00001,(path,node,x[0],x[-1])
 token=(path,x.shape,hashlib.sha256(x).digest())
 if token not in cache:
  sampler={'input':times[len(x)],'output':put(x,{'rotation':'VEC4','translation':'VEC3','weights':'SCALAR'}[path]),'interpolation':'LINEAR'}
  cache[token]=len(A['samplers']);A['samplers'].append(sampler)
 A['channels'].append({'sampler':cache[token],'target':{'node':node,'path':path}})
def quat(seq):
 q=R.from_matrix(seq[:,:3,:3]).as_quat()
 flips=np.sum(q[:-1]*q[1:],axis=1)<0
 q[1:]*=np.cumprod(1-2*flips)[:,None];return q
for j,nodeId in enumerate(J):
 q=quat(local[:,j])
 if np.dot(q[0],N[nodeId].get('rotation',[0,0,0,1]))<0:q=-q
 if np.ptp(q,axis=0).max()>1.e-5:track(nodeId,'rotation',q)
print('body channels',len(A['channels']))
# Cloud is a rigid group in the scene root's model coordinates.
puffs=[i for i,obj in enumerate(N) if obj.get('extras',{}).get('part')=='Spirit']
assert len(puffs)==15
parent=len(N)
for i in puffs:
 N[0]['children'].remove(i);N[i].pop('skin')
 attrs=M[N[i]['mesh']]['primitives'][0]['attributes']
 for k in ('JOINTS_0','WEIGHTS_0'):attrs.pop(k)
N.append({'name':'Cloud_Spirit_motion','children':puffs});N[0]['children'].append(parent)
track(parent,'rotation',quat(cloud));track(parent,'translation',cloud[:,:3,3])
lid=face[:,0]
squint=np.stack([1-abs(lid*2-1),np.maximum(lid*2-1,0)],axis=1)
blinkCount=0
for i,node,m,pr,p in meshes():
 if pr.get('targets'):
  assert len(pr['targets'])==2
  track(i,'weights',squint);blinkCount+=1
assert blinkCount==38
def targets(i,names,delta,values,normals=None):
 m=M[N[i]['mesh']];pr=m['primitives'][0]
 assert 'targets' not in pr and len(delta)==len(names)==values.shape[1]
 m['extras']={'targetNames':names};m['weights']=[0.]*len(names)
 shapes=pr['targets']=[]
 for ix,x in enumerate(delta):
  item={'POSITION':put(x,bound=True,target=True)}
  if normals is not None:item['NORMAL']=put(normals[ix],target=True)
  shapes.append(item)
 track(i,'weights',values)
for info,p,shapes in shapeData:
 diff,i=min((abs(p-v).max(),i) for i,node,m,pr,v in meshes() if node['name'].endswith('_'+info['name']) and len(v)==len(p))
 assert diff<1e-6
 names=[['To_cloud','Listen','Look_down','Look_up','Soft_smile'][k] for k in info['k']]
 targets(i,names,shapes[:,0],face[:,1:][:,info['k']],shapes[:,1])
print('face',blinkCount,len(shapeData),flush=True)
# Low-rank non-negative animation weights, including the constant offset.
# Both ends settle at the same pose and velocity.
ts=np.linspace(0,36,frames)
end=np.minimum(ts,36-ts)
win=np.clip(end/1.22,0,1);win=(win*win*(3-2*win)).astype('f4')
def reduce_modes(values,rank,cat,fit):
 flat=values.reshape(frames,-1)*win[:,None]
 X=fit.reshape(frames,-1)*win[:,None] if fit is not None else flat
 gram=X@X.T
 val,U=np.linalg.eigh(gram.astype('f8'))
 U=U[:,-rank:].astype('f4');U[0]=U[-1]=0
 basis=U.T@flat
 lo=U.min(0);scale=np.maximum(1e-8,U.max(0)-lo)
 coeff=(U-lo)/scale
 bias=lo@basis
 B=np.concatenate([bias[None],basis*scale[:,None]],axis=0)
 weights=np.c_[np.ones(frames,dtype='f4'),coeff]
 print('variance',cat,round(val[-rank:].sum()/val.sum(),6),'mode count',rank+1,flush=True)
 return B.reshape((rank+1,)+values.shape[1:]),weights
# Re-express each sampled displacement in the dominant bone's frame.
for category,rank,tag in [(8,6,'Tail'),(1,7,'Locks'),(3,7,'Silk')]:
 group=list(matches(category))
 count=sum(len(x[4]) for x in group);assert count==sum(len(ar) for ar in mapData[category])
 if category in [1,8]:
  use=np.array([j for a,L,k in D['strands'] if (category==8)==(k==8) for j in range(a,a+L+1)])
  position=hair[0,:,:3]
  H=hair[:,use,:]
  # Fit to displacement of guide centers. Recover the angular part from
  # the same modes to preserve the cross section of a curved lock.
  delta=H[:,:,4:7]-H[:,:,:3]
  omega=R.from_quat(H[:,:,8:12].reshape(-1,4)).as_matrix().astype('f4').reshape(frames,len(use),3,3)-np.eye(3,dtype='f4')
  data=np.concatenate([delta[:,:,:,None],omega],axis=-1)
  compact,weights=reduce_modes(data,rank,category,delta)
  co=np.zeros((rank+1,D['n'],3,4),dtype='f4');co[:,use]=compact
  del data,compact,omega,H
 else:
  silk=cloth[:,:,:,:3].copy()
  ids=[[] for _ in range(6)]
  for i,node,m,pr,p,uv in group:
   jid=att(pr['attributes']['JOINTS_0'])[:,0]
   assert np.max(jid)==np.min(jid)
   for ix in np.unique((uv[:,1]/32).astype(int)):ids[ix].append(int(jid[0]))
  for ix,bones in enumerate(ids):
   assert len(set(bones))==1,(ix,bones)
   row=slice(ix*32,ix*32+32)
   silk[:,row]=np.einsum('txyd,tdb->txyb',silk[:,row],poses[::3,bones[0],:3,:3].astype('f4'))
  co,weights=reduce_modes(silk,rank,category,None)
 for i,node,m,pr,p,uv in group:
  ix=uv[:,0].astype('i4');u=(uv[:,0]-ix).astype('f4')[None,:,None]
  if category in [1,8]:
   center=position[ix]+u[0]*(position[ix+1]-position[ix])
   c=co[:,ix]+u[...,None]*(co[:,ix+1]-co[:,ix])
   disp=c[:,:,:,0]+np.einsum('mndk,nk->mnd',c[:,:,:,1:],p-center)
  else:
   iy=uv[:,1].astype('i4');v=(uv[:,1]-iy).astype('f4')[None,:,None]
   a=co[:,iy,ix]*(1-u)+co[:,iy,ix+1]*u
   h=co[:,iy+1,ix]*(1-u)+co[:,iy+1,ix+1]*u
   disp=a*(1-v)+h*v
  if np.abs(disp).max()<.000025:continue
  targets(i,[tag+'_Offset']+[tag+'_'+str(k+1) for k in range(rank)],disp,weights)
 print('finished category',category,count,'bytes',len(out),flush=True)
for midx,mnode,mm,_,_ in meshes():
 mm['name']=mnode['name'];mm['extras']={**mm.get('extras',{}),'part':mnode['extras']['part']}
g['buffers'][0]['byteLength']=len(out)
header=json.dumps(g,ensure_ascii=False,separators=(',',':')).encode()
header+=b' '*(-len(header)%4)
with (d/'白龙娘-待机.glb').open('wb') as f:
 f.write(struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(out),len(header),b'JSON'))
 f.write(header);f.write(struct.pack('<I4s',len(out),b'BIN\0'));f.write(out)
print('animated glb',len(A['channels']),'channels',len(A['samplers']),'samplers',len(out))
