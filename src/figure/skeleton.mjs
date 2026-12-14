// Body coordinates in modelling units. Store joint transforms relative to rest.
const joints3=[],jointMap={},jointAngles={},poseMatrices=rigBones.map(()=>new T.Matrix4());
rigBones[0].name='Root';
function joint(key,label,parent,start,end,ranges,existing=-1,axis=[1,0,0]){
 const head=V(...start),tail=V(...end),y=tail.clone().sub(head).normalize();
 let x=V(...axis).projectOnPlane(y).normalize();
 const i=existing>=0?existing:rigBones.length;
 rigBones[i]={name:key,head,tail,parent:jointMap[parent]??0,rotation:makeRotation(x,y)};
 jointMap[key]=i;poseMatrices[i]=new T.Matrix4();
 jointAngles[key]=[0,0,0];joints3.push({key,label,ranges,i});
}
const coreRange=[[-24,32],[-40,40],[-23,23]];
joint('Hips','骨盆','',[.05,3.69,0],[.05,4.05,0],[[-25,25],[-45,45],[-25,25]]);
joint('Spine','腰部','Hips',[.05,4.05,0],[.04,4.58,0],coreRange);
joint('Chest','胸背','Spine',[.04,4.58,0],[-.02,5.22,0],coreRange);
joint('UpperChest','上胸','Chest',[-.02,5.22,0],[-.044,5.7,.02],coreRange);
joint('Neck','颈部','UpperChest',[-.044,5.7,.02],[-.065,5.98,.041],[[-19,27],[-32,32],[-20,20]]);
joint('Head','头部','Neck',[-.065,5.98,.041],[-.078,6.73,.074],[[-30,40],[-60,60],[-38,38]]);
for(const s of [-1,1]){
 const r=s<0,l=r?'右':'左',a=r?'.R':'.L',hip=r?[-.173,3.665,.089]:[.278,3.665,-.056],knee=r?[-.298,1.937,.55]:[.18,1.937,-.405],ankle=r?[-.223,.382,.619]:[.251,.382,-.332],ball=[ankle[0]+s*.036,.156,ankle[2]+.24];
 joint('Thigh'+a,l+'髋 · 大腿','Hips',hip,knee,[[-42,111],[-45,45],[-58,58]]);
 joint('Shin'+a,l+'膝 · 小腿','Thigh'+a,knee,ankle,[[-4,129]]);
 joint('Foot'+a,l+'踝 · 脚掌','Shin'+a,ankle,ball,[[-42,54],[-26,26],[-19,19]]);
 joint('Toes'+a,l+'脚趾','Foot'+a,ball,[ball[0]+s*.026,.145,ball[2]+.173],[[-38,38]]);
 const shoulder=r?[-.427,5.595,-.016]:[.357,5.595,.006],elbow=r?[-.719,4.659,.142]:[.779,4.812,.167],wrist=r?[-.63,5.291,.405]:[1.172,5.366,.455];
 const bend=V(...elbow).sub(V(...shoulder)).cross(V(...wrist).sub(V(...elbow))).normalize().toArray();
 joint('Clavicle'+a,l+'锁骨','UpperChest',[-.032,5.621,.013],shoulder,[[-24,24],[-20,20],[-26,26]],-1,[0,0,1]);
 joint('UpperArm'+a,l+'肩 · 上臂','Clavicle'+a,shoulder,elbow,[[-115,115],[-80,80],[-142,142]]);
 joint('Forearm'+a,l+'肘 · 前臂','UpperArm'+a,elbow,wrist,[r?[-127,12]:[-79,55],[-70,70]],-1,bend);
 joint('Palm'+a,l+'手腕','Forearm'+a,wrist,handDigits[r?2:7].bind[0].toArray(),[[-55,55],[-42,42],[-38,38]],r?1:17,handHints[r?0:1].basis[0]);
 joint('Wing'+a,l+'翼根','Chest',[s*.27,4.93,-.18],[s*1.44,4.36,-.45],[[-35,35],[-42,42],[-30,30]],-1,[0,0,1])
}
joint('TailBase','尾根','Hips',[.09,3.79,-.213],[.631,3.21,-.49],[[-19,19],[-26,26],[-17,17]]);
function updateRig(overlay=null){
 for(const {i,key} of joints3){
   const {parent,head,rotation}=rigBones[i],raw=jointAngles[key],extra=overlay?.[key];
   const a=extra?raw.map((v,k)=>v+extra[k]):raw;
   const rot=rotation.clone().multiply(Q().setFromEuler(new T.Euler(...a.map(v=>v*degrees),'XYZ'))).multiply(rotation.clone().invert());
   const sign=key.startsWith('Thigh')?-1:1;
   if(sign<0)rot.copy(rotation).multiply(Q().setFromEuler(new T.Euler(-a[0]*degrees,a[1]*degrees,a[2]*degrees))).multiply(rotation.clone().invert());
   const p=poseMatrices[i];p.makeRotationFromQuaternion(rot);p.setPosition(head.clone().sub(head.clone().applyQuaternion(rot)));p.premultiply(poseMatrices[parent]);
 }
 for(const f of handDigits)for(let j=0;j<3;j++)poseMatrices[f.first+j].copy(poseMatrices[f.wrist]);
}
updateRig();
const ramp3=(l,h,v)=>satEase((v-l)/(h-l));
function partOf(o){
 for(let n=o;n;n=n.parent)if(['Foundation','Head','Moonstone_stand','Frost_silk','Lining','Skirt','Drape_L','Drape_R','Silk_sleeve_L','Silk_sleeve_R','Cloud_step','Steps','Moonwing_L','Moonwing_R','Pearl_dragon_tail','Cloud_spirit','Cascades','Silver_fall','Silvery_hair'].includes(n.name))return n.name;
 return 'Head'
}
function resizeLegs(){
 figure.updateMatrixWorld(true);
 const p=V();
 figure.traverse(o=>{
  if(!o.isMesh)return;
  const z=partOf(o);if(!['Foundation','Steps','Lining','Skirt'].includes(z))return;
  const skin=z==='Foundation',dress=z==='Lining'||z==='Skirt';
  if(!skin)o.geometry=o.geometry.clone();
  const g=o.geometry,xyz=g.attributes.position,inv=o.matrixWorld.clone().invert();
  for(let j=0;j<xyz.count;j++){
    p.fromBufferAttribute(xyz,j).applyMatrix4(o.matrixWorld);
    const y=p.y;
    if(y<=.53||y>=3.6)continue;
    if(skin&&y<3.35){
      const r=p.x<0;const cx=r?-.23-.069*ramp3(.65,2.11,y)+.12*ramp3(2.24,3.55,y):.245-.064*ramp3(.65,2.11,y)+.11*ramp3(2.24,3.55,y);
      const bulge=.116*Math.exp(-((y-1.45)**2)/.145)+.101*Math.exp(-((y-2.79)**2)/.125)+.041*Math.exp(-((y-1.02)**2)/.114);
      p.x+=(p.x-cx)*bulge*ramp3(.54,.9,y)*(1-ramp3(3.08,3.35,y));
      p.z-=.026*Math.exp(-((y-1.55)**2)/.104);
    }
    p.y-=.174*ramp3(.55,2.055,y)*(1-ramp3(2.25,3.59,y));
    p.applyMatrix4(inv);xyz.setXYZ(j,p.x,p.y,p.z)
  }
  if(skin||dress)g.computeVertexNormals();
 });
}
resizeLegs();
function jointSkin(o){
 if(o.restBinding)return o.restBinding;
 const part=partOf(o),skin=part==='Foundation',base=skin?fingerWeights(o):null;
 const attr=o.geometry.attributes.position,n=attr.count,p=V();
 const ids=new Uint16Array(4*n),weights=new Float32Array(4*n);
 const one=(k,i)=>{ids[k]=i;weights[k]=1};
 const two=(k,a,b,t)=>{ids[k]=a;ids[k+1]=b;weights[k]=1-t;weights[k+1]=t};
 const J=jointMap;
 const arms=['.R','.L'].map(a=>{
   const upper=rigBones[J['UpperArm'+a]],fore=rigBones[J['Forearm'+a]];
   return {up:new T.Line3(upper.head,upper.tail),lo:new T.Line3(fore.head,fore.tail)}
 });
 const closest=V();
 if(part.startsWith('Drape')||part.startsWith('Silk_sleeve')){
   const a=part.endsWith('_L')?'.R':'.L';
   const middle=V();
   for(let i=0;i<n;i++)middle.add(p.fromBufferAttribute(attr,i));
   middle.multiplyScalar(1/n).applyMatrix4(o.matrixWorld);
   const pair=arms[a==='.R'?0:1];
   const fore=o.foreFall||!part.startsWith('Drape')&&pair.lo.closestPointToPoint(middle,true,closest).distanceTo(middle)<.275&&middle.z>.21;
   for(let i=0;i<n;i++)one(4*i,J[(fore?'Forearm':'UpperArm')+a]);
   return {ids,weights}
 }

 for(let i=0;i<n;i++){
   p.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);
   const {x,y,z}=p,k=4*i,r=x<0,s=r?'.R':'.L';
   if(base&&base.ids[k]&&base.ids[k]!==1&&base.ids[k]!==17||base&&base.ids[k+1]&&rigBones[base.ids[k+1]].flex){
     for(let j=0;j<4;j++){ids[k+j]=base.ids[k+j];weights[k+j]=base.weights[k+j]}continue
   }
   if(part==='Moonstone_stand'){one(k,0);continue}
   if(part==='Moonwing_L'||part==='Moonwing_R'){one(k,J['Wing'+s]);continue}
   if(part==='Pearl_dragon_tail'){one(k,J.TailBase);continue}
   if(part==='Cloud_spirit'){one(k,J.UpperChest);continue}
   if(part==='Head'||['Cascades','Silver_fall','Silvery_hair'].includes(part)){one(k,J.Head);continue}
   if(part==='Skirt'||part==='Lining'){
     const spread=ramp3(-.56,.56,x);
     const amt=(1-.32*ramp3(2.44,3.13,y))*(1-ramp3(3.25,3.89,y)),shank=.66*(1-ramp3(1.31,2.44,y));
     if(y>2.44){
       ids.set([J['Thigh.R'],J['Thigh.L'],J.Hips,0],k);
       weights.set([amt*(1-spread),amt*spread,1-amt,0],k);continue
     }
     ids.set([J['Thigh.R'],J['Thigh.L'],J['Shin.R'],J['Shin.L']],k);
     weights.set([(1-spread)*(1-shank),spread*(1-shank),(1-spread)*shank,spread*shank],k);continue
   }
   if(skin&&y>5.27&&(x>1.16||(x<-.304&&z>.285&&x>-.72))){one(k,J['Palm'+s]);continue}
   if((skin&&y<3.95)||part==='Steps'||part==='Cloud_step'){
     const thigh=J['Thigh'+s],shin=J['Shin'+s],foot=J['Foot'+s];
     if(part==='Cloud_step'){two(k,foot,J['Toes'+s],ramp3(.145,.32,z-(r?.62:-.333)));continue}
     if(y>3.23)two(k,thigh,J.Hips,ramp3(3.27,3.93,y)+ (1-ramp3(3.27,3.93,y))*(1-ramp3(.01,.157,abs(x-.045)))*ramp3(3.25,3.51,y));
     else if(y>1.05)two(k,shin,thigh,ramp3(1.663,2.224,y));
     else if(y<.27)two(k,foot,J['Toes'+s],ramp3(.145,.32,z-(r?.62:-.333)));
     else two(k,foot,shin,ramp3(.289,.527,y));
     continue
   }
   const sleeve=part.startsWith('Drape')||part.startsWith('Silk_sleeve');
   if(sleeve||skin&&y>4.46){
     const {up,lo}=arms[+!r],ua=J['UpperArm'+s],fa=J['Forearm'+s],palm=J['Palm'+s];
     const du=up.closestPointToPoint(p,true,closest).distanceTo(p),dl=lo.closestPointToPoint(p,true,closest).distanceTo(p);
     const reach=(r?-.028-x:x+.032);
     if(sleeve||((du<.216||dl<.19)&&reach>.246)){
       if(sleeve&&part.startsWith('Drape')){one(k,ua);continue}
       if(dl<.19&&du>.215||sleeve&&dl<du&&y>5.05){
          const t=lo.closestPointToPointParameter(p,false);
          two(k,fa,palm,ramp3(.895,1.049,t))
       }else if(du<.41&&up.closestPointToPointParameter(p,false)<.51){
          const t=ramp3(.25,.505,reach);
          const sh=ramp3(.25,.39,reach);
          ids.set([J.UpperChest,J['Clavicle'+s],ua],k);weights.set([1-sh,sh*(1-t),sh*t],k)
       }else two(k,ua,fa,ramp3(-.127,.127,du-dl));
       continue
     }
   }
   if(y>5.75)two(k,J.Neck,J.Head,ramp3(5.821,6.08,y));
   else if(y>5.46)two(k,J.UpperChest,J.Neck,ramp3(5.52,5.75,y));
   else if(y>4.86)two(k,J.Chest,J.UpperChest,ramp3(4.95,5.385,y));
   else if(y>4.27)two(k,J.Spine,J.Chest,ramp3(4.32,4.847,y));
   else two(k,J.Hips,J.Spine,ramp3(3.985,4.27,y));
 }
 if(skin&&n>50000)smoothSkin(o,ids,weights);
 return {ids,weights}
}


// Diffuse joint influences through connected skin, retaining the articulated hand weights.
function smoothSkin(o,ids,weights){
 const {position:p}=o.geometry.attributes,tri=o.geometry.index.array,n=p.count;
 const list=[],idx=new Int32Array(n).fill(-1),bones=new Set();
 for(let i=0;i<n;i++){
   const y=p.getY(i),x=p.getX(i),z=p.getZ(i);
   if(y<.26||y>6.22||y>5.26&&((x<-.318&&z>.288)||x>1.14))continue;
   idx[i]=list.length;list.push(i);
   for(let k=4*i;k<4*i+4;k++)if(weights[k])bones.add(ids[k])
 }
 const keys=[...bones],stride=keys.length,remap=rigBones.map((_,k)=>keys.indexOf(k));
 const N=list.length,deg=new Uint8Array(N),links=[];
 let a=new Float32Array(N*stride),b=new Float32Array(N*stride);
 for(let i=0;i<N;i++){
   let k=4*list[i];for(let j=0;j<4;j++)if(weights[k+j])a[i*stride+remap[ids[k+j]]]+=weights[k+j]
 }
 for(let j=0;j<tri.length;j++){
   const u=idx[tri[j]],v=idx[tri[j%3===2?j-2:j+1]];
   if(u>=0&&v>=0){links.push(u*stride,v*stride);deg[u]++}
 }
 const pairs=Uint32Array.from(links);
 for(let t=0;t<19;t++){
   b.fill(0);
   for(let k=0;k<pairs.length;k+=2){
     let u=pairs[k],v=pairs[k+1];
     for(let j=0;j<stride;j++)b[u+j]+=a[v+j]
   }
   for(let i=0;i<N;i++){
     if(!deg[i])continue;
     const t0=.59/deg[i];
     for(let j=i*stride,end=j+stride;j<end;j++)a[j]=.41*a[j]+t0*b[j]
   }
 }
 for(let i=0;i<N;i++){
   const k=list[i]*4;let total=0;
   for(let j=0;j<4;j++){
     let best=0,top=0;
     for(let l=0;l<stride;l++)if(a[i*stride+l]>top){top=a[i*stride+l];best=l}
     a[i*stride+best]=0;ids[k+j]=keys[best];weights[k+j]=top;total+=top
   }
   for(let j=0;j<4;j++)weights[k+j]/=total
 }
}
