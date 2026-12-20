"""Make the 015 stage head from the 013 mesh and its expression targets.
From zhi/ run python weave/refine15.py (NumPy + SciPy). Only portrait15.json is written.
All distances below are in the source sculpt's millimetres.
"""
from pathlib import Path
import base64, json
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline
D=Path(__file__).resolve().parent
parts=json.loads((D/'portrait13.json').read_text('utf8'))
def unpack(s,kind='<i2'):
 return np.frombuffer(base64.b64decode(s),kind).reshape(-1,3)
def pack(x,kind='<i2'):
 assert np.isfinite(x).all() and abs(x).max()<=32767
 return base64.b64encode(np.rint(x).astype(kind).tobytes()).decode()
def rgb(s):return np.array(list(bytes.fromhex(s)),dtype=float)
def lerp(a,b,t):return a+(b-a)*t[:,None]
def G(x):return np.exp(-x*x)
def sm(a,b,v):
 t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def xyz(*args):return np.column_stack(args)
base=np.array([0,1604,0])
# Register nose, lip and eye heights in a shared continuous field. The orbital
# strip is moved as a whole and then tightened separately along the aperture.
Y=PchipInterpolator([1460,1482,1498,1516,1532,1545,1565,1576,1589,1605,1628,1650,1720],
                    [1460,1485,1502,1521,1536,1547,1558.5,1569.5,1582.5,1599,1625,1650,1720])
def warp(v):
 x,y,z=v.T;X=abs(x)
 forward=sm(10,58,z)
 orbit=sm(8,20,X)*sm(88,68,X)*sm(1550,1562,y)*sm(1612,1598,y)
 t=np.clip((X-21.1)/46.4,0,1)
 # Less arch in the medial third, a softly rising stroke at the outer corner.
 lid=(-.16*(y-1575.7) -1.57 + 1.05*sm(.55,1,t)
       -1.04*G((t-.22)/.22)*sm(1576,1584,y)
       +2.89*G((t-.13)/.185)*sm(1577,1568,y))
 ny=y+(Y(y)-y+lid*orbit)*forward
 nx=x*(1+.042*orbit*forward)
 # Narrow the line of the lips without scaling the oral cavity in height.
 nx-=x*.708*G(x/34)*G((y-1516.45)/14)*sm(54,86,z)
 # Tighten the jaw under the cheek. Retain the mental pad in profile.
 jaw=sm(5,37,z)*sm(13,41,X)*G((y-1508)/27)
 nx-=np.sign(x)*jaw*3.0
 nz=z-forward*(2.3*G(x/10)*G((y-1544)/8)+1.3*G(x/25)*G((y-1517)/4))
 nz+=1.5*G((X-46)/21)*G((y-1542)/18)*forward
 ny+=sm(66,83,z)*sm(5,40,X)*G((y-1498)/21)*1.16
 nx-=np.sign(x)*sm(64,78,z)*sm(0,26,X)*G((y-1491)/17)*1.39
 ny+=.53*G(x/2.65)*G((y-1516.9)/1.67)*sm(95,102,z)
 # Ease the temples into the orbital aperture at oblique angles. All
 # orbital rings, whites, lashes and blink targets share this deformation.
 socket=sm(12,20,X)*sm(80,65,X)*sm(1547,1563,y)*sm(1610,1594,y)*sm(22,54,z)
 nz+=socket*(-1.38*G((X-23)/13)+1.62*G((X-52)/16)+.75*G((X-40)/17)*G((y-1577)/12))
 # Taper the exposed white at the outer corner, break the continuous
 # semicircle at the tear duct and soften the slope of the upper lid.
 ny+=socket*(.92*G((t-.23)/.14)*sm(1575,1568,y)+1.22*G((t-.82)/.18)*sm(1574,1566,y)
              -.70*sm(1577,1586,y)*G((t-.52)/.31)+.81*G((t-.04)/.13))
 return xyz(nx,ny,nz)
def globe(X,H):
 # Same curved cap as the socket on which the white grid was originally built.
 x=X/.39;y=63+(1719-H)/.39
 dx=(x-115)/66;dy=(y-418+dx*12)/42
 cap=250.5-.47*(x-103)-.0064*(x-104)**2-.005*(y-424)**2
 cap-=.8*np.maximum(0,dx*dx+dy*dy-.94)**2+3.85*sm(136,155,x)*sm(403,429,y)
 polar=43.7*(1-G(x/52))+2.7*G(x/19)-12.7*G((x-171)/35)
 q=CubicSpline([246,293,330,370,396,420,443,460,482,509,536,572,603,633,665],
   [0,.048,.243,.644,.888,.995,.924,.728,.479,.342,.27,.237,.201,.117,0])(y)
 return .39*(cap-q*polar)
def prepare(v,k):
 x,y,z=v.T;X=abs(x);s=np.sign(x); a=v.copy()
 if k in (8,9,10,16,17,18):
  dx=X-40.56;dy=y-1578.72
  # Rebalance the outer iris, shorten the dragon pupil and give the
  # catchlight its own small offset. Carry every layer along the eyeball.
  if k in (8,16):u=dx*.016;w=dy*.021-1.93
  elif k in (9,17):u=dx*(-.122);w=dy*(-.27)-1.87
  else:u=1.37*s+(dx+3.12*s)*.32;w=-2.41+.47*(dy-5)
  a[:,0]+=(u+1.06)*s
  a[:,1]+=w
  a[:,2]=globe(abs(a[:,0]),a[:,1])+(.005 if k in (8,16) else .227 if k in (9,17) else .404)
 if k in (11,19):
  # Ink width is independent of lid opening. Do not raise the eyelid
  # when darkening the tapered lash.
  j=np.arange(len(x));t=(j//4)/51
  a[:208,1]+=np.sin(np.pi*t[:208])**2*np.array([-.55,-.1,.74,1.43])[j[:208]%4]
  a[208:289,1]+=np.sin(np.linspace(0,np.pi,27)).repeat(3)*1.36
  a[208:289,2]+=np.sin(np.linspace(0,np.pi,27)).repeat(3)*.48
  a[370:454,0]-=1.23*s[370:454]*np.sin(np.linspace(0,np.pi,21)).repeat(4)
  # Tie the lower blade of the wing to the moving canthus. The
  # wedge collapses as the blink closes, keeping the lash tip pointed.
  u=np.linspace(0,1,27)
  extent=np.clip((y[450]-y[430])/8.,0,1)
  lift=sm(.15,.47,u)*(1-sm(.47,1.,u))
  a[210:289:3,1]-=(.42+1.03*extent)*lift
  # Flatten the broad end of the line and thin the last third to a point.
  a[208:289,0]+=s[208:289]*np.repeat(sm(.65,1,u)*.72,3)
  a[208:289:3,1]-=.92*lift
  a[210:289:3,2]+=.96*lift
  a[208:289,1]-=np.repeat(sm(.59,1,u),3)*1.96
 if k in (13,21):
  j=np.arange(len(x));b=j.reshape(-1,5)[:,2].repeat(5)
  a[:,1]-=(y-y[b])*.75
  a[:,0]-=(x-x[b])*.64
  a[:,1]-=1.8+2.4*G((X-48)/20)
  a[:,2]+=.9
 if k in (12,20):
  j=np.arange(len(x));b=j.reshape(-1,3)[:,1].repeat(3)
  a[:,1]+=(y-y[b])*.36-.31
  a[:,2]+=.33
 return a
def soften(v):
 # Smooth the transition to the chin with the original quad neighbourhood.
 from scipy.sparse import csr_matrix
 tri=np.frombuffer(base64.b64decode(parts[0]['i']),'<u2').reshape(-1,6)
 q=tri[:,[0,1,2,4]]
 a=csr_matrix((np.ones(q.size),(q.ravel(),np.roll(q,-1,axis=1).ravel())),shape=(len(v),len(v)))
 a=a+a.T;a.data[:]=1;a=a.multiply(1/np.maximum(1,a.sum(axis=1))).tocsr()
 x,y,z=v.T
 m=sm(1519,1503,y)*sm(38,68,z)*sm(60,40,abs(x))
 for j in range(5):v+=.34*m[:,None]*(a@v-v)
 return v
def sculpt(v,k):
 if k==1:return v.copy()
 a=warp(prepare(v,k))
 if k==0:
  # Blend back over the oblique neck opening. The shared loop remains
  # exactly bit-identical with the stage bind even before body welding.
  a=soften(a)
  ids=np.array(parts[0]['neck'])
  for j,f in enumerate([0.,.31,.73]):
   i=ids-48*j;a[i]=v[i]+f*(a[i]-v[i])
 return a

def nasal_mark(face):
 # The single accent under the tip follows the actual triangles; it cannot float
 # off the profile as a camera-facing decal would.
 v=unpack(face['p'])/150+base
 idx=np.frombuffer(base64.b64decode(face['i']),'<u2').reshape(-1,3)
 tri=v[idx];tri=tri[tri[:,:,2].min(1)>99]
 def point(x,y):
  A,B,C=tri.transpose(1,0,2);U=B-A;V=C-A
  D=U[:,0]*V[:,1]-V[:,0]*U[:,1]
  D=np.where(abs(D)>1e-8,D,np.nan)
  u=((x-A[:,0])*V[:,1]-(y-A[:,1])*V[:,0])/D
  w=(-(x-A[:,0])*U[:,1]+(y-A[:,1])*U[:,0])/D
  z=(A[:,2]+U[:,2]*u+V[:,2]*w)[(u>=-1e-5)&(w>=-1e-5)&(u+w<=1.00001)].max()
  return [x,y,z+.21]
 ps=[];fc=[]
 for j,t in enumerate(np.linspace(0,1,14)):
  for q in [-1,0,1]:
   ps.append(point(.27-.61*t+q*(.045+.471*np.sin(t*np.pi)**.68),1539.45+2.83*t))
  if j:
   for i in [3*j-3,3*j-2]:fc.extend([i,i+1,i+3,i+1,i+4,i+3])
 return np.array(ps),pack(np.array(fc),'<u2')
for k,obj in enumerate(parts):
 v=unpack(obj['p'])/150+base
 x,y,z=v.T;X=abs(x)
 col=unpack(obj['rgb'],'u1').astype(float)
 nv=sculpt(v,k)
 if k==0:
  blush=G((X-46)/25)*G((y-1542)/14)*sm(19,62,z)
  col-=blush[:,None]*[0,13,8]
  lip=G(x/18)*G((y-1516.3)/2.7)*sm(94,105,z)
  col+=lip[:,None]*[7,32,27]
  for row,c in zip(obj['mouth'][4:8],['fff7ff','ffeff3','ce9096','633649']):col[row]=rgb(c)
 if k==2:
  nv,obj['i']=nasal_mark(parts[0]);col=np.tile(rgb('935865'),(len(nv),1))
 if k in (7,15):
  col=lerp(rgb('fff9fa'),rgb('b5a7c3'),sm(1571,1586,y))
 if k in (8,16):
  r=np.hypot((X-40.56)/12.87,(y-1578.72)/14.75)
  col=lerp(rgb('e0d4ef'),rgb('9383b6'),sm(1569,1583,y))
  col=lerp(col,rgb('463556'),sm(1578,1588,y))
  col=lerp(col,rgb('33223f'),sm(.815,.964,r)*(.95+.05*sm(1574,1579,y)))
  # The bounce on the lower half is an off-centre crescent.
  t=sm(1579.4,1578.1,y+.031*(X-39)**2)*sm(.97,.73,r)
  col+=t[:,None]*[16,14,17]
  col+=G((r-.62)/.11)[:,None]*[4,4,6]
 if k in (9,17):col[:]=rgb('423154')
 if k in (11,19):
  col=lerp(rgb('2c1427'),rgb('462937'),sm(1580,1592,y))
  col[208:289]=lerp(rgb('331927'),rgb('785262'),sm(56,74,X[208:289]))
 if k in (12,20):col[:]=rgb('996977')
 if k in (13,21):col[:]=rgb('886774')
 if k in (14,22):
  col=lerp(rgb('daa8b0'),rgb('693a53'),sm(47,63,X))
  col[156:]=rgb('f0d5d6')
 obj['p']=pack((nv-base)*150);obj['rgb']=pack(col.clip(0,255),'u1')
 morph={s:unpack(d)*.001 for s,d in obj['keys'].items()}
 for name,d in morph.items():
  if name.startswith('Arc.'):
   final=v+morph[name.replace('Arc.', 'Blink.')]
   nd=sculpt(.5*(v+final)+d,k)-.5*(nv+sculpt(final,k))
  elif name.startswith('Aim'):
   nd=.5*(sculpt(v+d,k)-sculpt(v-d,k))
  else:nd=sculpt(v+d,k)-nv
  obj['keys'][name]=pack(nd*1000)
 assert len(nv)==len(col) and np.frombuffer(base64.b64decode(obj['i']),'<u2').max()<len(nv)
(D/'portrait15.json').write_text(json.dumps(parts,separators=(',',':')),encoding='utf8')
print('015 head:',len(parts),'meshes')
