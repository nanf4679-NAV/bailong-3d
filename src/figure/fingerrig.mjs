// Rest coordinates use exactly the metacarpals / joint centres used to sculpt the hands.
// Each phalanx rotates in its parent's frame. Length is invariant; the palm is the zero link.
const degrees=PI/180;
const fingerNames=['拇指','食指','中指','无名指','小指'];
const handDigits=[],Q=()=>new T.Quaternion();
const satEase=x=>{const t=clamp(x);return t*t*(3-2*t)};
const VectorFromMM=p=>V(...p).multiplyScalar(.001);
// Default gesture in degrees relative to the neutral, extended hand.
// The knuckle row follows the metacarpal arch. Adjacent fingers share a palm,
// but the phalanges use their own flexion planes and separate distal axes.
const digitRest=[
 [10,17,13], [14,41,20], [44,61,38], [48,66,42], [53,67,43],
 [10,15,15], [10,15,6], [3,8,3], [12,30,14], [17,39,19]
];
const hingeLimits=[[43,41,53,19],[62,88,59,8],[68,93,61,4],[68,93,61,5],[68,91,61,9]];
const rigBones=[{name:'HandSupport',head:V(),tail:V(0,.1,0),rotation:Q(),parent:-1}];
const makeRotation=(x,y)=>Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y).normalize()));
for(let side=0;side<2;side++){
 const sign=side?'L':'R',palm=side?V(1.172,5.366,.455):V(-.630,5.291,.405);
 const wrist=rigBones.length;
 rigBones.push({name:'Palm.'+sign,head:palm,tail:palm.clone().add(side?V(.12,.046,.024):V(.071,.108,.05)),rotation:Q(),parent:0});
 for(let fi=0;fi<5;fi++){
   const id=5*side+fi,h=handHints[side],r=h.digits[fi][2]*.001,def=digitRest[id];
   const bind=h.joints.slice(4*fi,4*fi+4).map(v=>VectorFromMM(v[0]));
   const dir=bind.slice(1).map((v,j)=>v.clone().sub(bind[j]).normalize());
   const dorsal=V(...h.digits[fi][3]);
   const axes=dir.map((y,j)=>{
     const n=fi===0?dorsal.clone().lerp(V(...h.basis[2]),[.59,.18,0][j]):dorsal;
     return V().crossVectors(n,y).normalize()
   });
   const limits=hingeLimits[fi];
   const low=def.map(a=>-a),high=def.map((a,k)=>limits[k]-a);
   const name=['Thumb','Index','Middle','Ring','Little'][fi],first=rigBones.length;
   const joints=fi?['MCP','PIP','DIP']:['CMC','MCP','IP'];
   for(let j=0;j<3;j++){
     const rotation=makeRotation(axes[j],dir[j]);
     rigBones.push({name:name+'_'+joints[j]+'.'+sign,head:bind[j],tail:bind[j+1],rotation,parent:j?first+j-1:wrist,
        flex:[low[j],high[j]],side:j?0:limits[3],digit:id})
   }
   const span=V().crossVectors(axes[0],dir[0]).normalize();
   const f={id,fi,side,name,label:(side?'左手':'右手')+' · '+fingerNames[fi],r,bind,first,wrist,dir,span,axes,
     length:dir.map((_,j)=>bind[j+1].distanceTo(bind[j])),
     bisect:[dir[0],dir[0].clone().add(dir[1]).normalize(),dir[1].clone().add(dir[2]).normalize()],
     low:low.map(a=>a*degrees),high:high.map(a=>a*degrees),splay:limits[3]*degrees,initial:def.map(a=>a*degrees),
     angles:[0,0,0,0],current:bind.map(p=>p.clone()),rot:[Q(),Q(),Q()],radius:[1,.917,.754,.614].map(a=>a*r)};
   fingerFK(f,f.angles,f.current,f.rot);f.defaultPose=f.current.map(p=>p.clone());handDigits.push(f)
 }
}
function fingerFK(f,a,p,q){
  p[0].copy(f.bind[0]);
  q[0].setFromAxisAngle(f.span,a[3]);
  if(!f.fi){
    const opposition=satEase((a[0]+f.initial[0]-16*degrees)/(27*degrees));
    const h=handHints[f.side].basis;
    q[0].premultiply(Q().setFromAxisAngle(V(...h[0]),(f.side?1:-1)*opposition*16*degrees));
  }
  for(let k=0;k<3;k++){
    if(k)q[k].copy(q[k-1]);
    q[k].multiply(Q().setFromAxisAngle(f.axes[k],a[k]+f.initial[k]));
    p[k+1].subVectors(f.bind[k+1],f.bind[k]).applyQuaternion(q[k]).add(p[k])
  }
}
function nearestDigit(point,side,posed=false){
  let best=Infinity,digit=null,joint=0,u=0,dist=0;
  for(let k=side*5;k<side*5+5;k++){
    const f=handDigits[k],set=posed?f.current:f.bind;
    for(let j=0;j<3;j++){
      let a=set[j],b=set[j+1],x=b.x-a.x,y=b.y-a.y,z=b.z-a.z;
      const i=point.x-a.x,l=point.y-a.y,m=point.z-a.z;
      const h=clamp((x*i+y*l+z*m)/(x*x+y*y+z*z));
      const d=sqrt((i-h*x)**2+(l-h*y)**2+(m-h*z)**2);
      const score=d-.8*mix(f.radius[j],f.radius[j+1],h);
      if(score<best){best=score;digit=f;joint=j;u=h;dist=d}
    }
  }
  return {f:digit,joint,u,dist}
}
function fingerWeights(o){
  if(o.parent?.name!=='Foundation')return null;
  if(o.fingerWeights)return o.fingerWeights;
  const geo=o.geometry,p=geo.attributes.position,n=p.count;
  let ids=new Uint16Array(4*n),weights=new Float32Array(4*n);
  const nail=o.name.match(/^([RL])_(Thumb|Index|Middle|Ring|Little)_nail/);
  if(nail){
    const f=handDigits.find(h=>h.side===(nail[1]==='L'?1:0)&&h.name===nail[2]);
    for(let i=0;i<n;i++){ids[4*i]=f.first+2;weights[4*i]=1}
  }else{
    const anchor=new Float32Array(n),smooth=new Float32Array(n),radial=handHints.map(h=>V(...h.basis[0])),longitudinal=handHints.map(h=>V(...h.basis[1]));
    const points=[],pt=V(),r=V(),around=new Int32Array(n).fill(-1);
    for(let i=0;i<n;i++){
      pt.fromBufferAttribute(p,i);
      const left=pt.x>1.090&&pt.y>5.239;
      const right=pt.z>.207&&pt.x<-.221&&pt.x>-.724&&pt.y>5.28;
      weights[i*4]=1;
      if(!left&&!right)continue;
      const side=+left,wrist=handDigits[5*side].wrist;
      if(pt.distanceToSquared(rigBones[wrist].head)>.548**2)continue;
      ids[i*4]=wrist;
      const {f,joint,u,dist}=nearestDigit(pt,side);
      if(dist>.078)continue;
      around[i]=points.length;points.push(i);
      const along=j=>r.subVectors(pt,f.bind[j]).dot(f.bisect[j]);
      const s0=joint===0?satEase(.5+along(0)/(f.fi?.101:.124)):1;
      const s1=joint<=1?satEase(.5+along(1)/(f.r*2.56)):1;
      const s2=joint>=1?satEase(.5+along(2)/(f.r*1.71)):0;
      const rho=mix(f.radius[joint],f.radius[joint+1],u);
      const core=joint>0?(satEase((rho*1.425-dist)/(.21*rho))):satEase((rho*1.82-dist)/(.66*rho));
      const fromPalm=r.subVectors(pt,rigBones[wrist].head);
      const x=fromPalm.dot(radial[side]),y=fromPalm.dot(longitudinal[side]);
      // The first commissure is a saddle between two rays, not part of the thumb shaft.
      // Feather motion over the thenar pad and keep the nail bed on the terminal link.
      const thumbZone=f.fi?1:satEase((-x-.043-.035*(y-.086))/.057);
      const fixed=max(satEase((y-.213)/.042),satEase((-x-.097)/.030));
      const base=mix(s0*core*thumbZone,1,fixed);
      anchor[i]=fixed;
      smooth[i]=satEase((along(2)+.045)/.039);
      ids.set([wrist,f.first,f.first+1,f.first+2],4*i);
      weights.set([1-base,base*(1-s1),base*s1*(1-s2),base*s1*s2],4*i);
    }
    // Diffuse over actual triangle neighbours only, never across the gap between two fingers.
    const count=points.length,stride=rigBones.length,index=geo.index.array;
    let A=new Float32Array(stride*count),B=new Float32Array(A.length);
    for(let j=0;j<count;j++){
      for(let k=4*points[j];k<4*points[j]+4;k++)A[j*stride+ids[k]]+=weights[k]
    }
    const pinned=A.slice(),pairs=[],div=new Float32Array(count);
    for(let j=0;j<index.length;j++){
      const a=around[index[j]],b=around[index[j%3===2?j-2:j+1]];
      if(a<0||b<0)continue;
      div[a]++;pairs.push(a*stride,b*stride)
    }
    for(let pass=0;pass<99;pass++){
      B.fill(0);
      for(let j=0;j<pairs.length;j+=2){
        let a=pairs[j],b=pairs[j+1];
        for(let k=0;k<stride;k++)B[a+k]+=A[b+k]
      }
      for(let j=0;j<count;j++){
        if(!div[j])continue;const gain=pass<13?.65:.65*(1-smooth[points[j]]);
        const w=anchor[points[j]]*.019,t=gain/div[j];
        for(let a=stride*j,b=a+stride;a<b;a++)A[a]=(1-w)*((1-gain)*A[a]+t*B[a])+w*pinned[a]
      }
    }
    for(let j=0;j<count;j++){
      const start=j*stride,off=points[j]*4;
      const pin=anchor[points[j]]*.85;
      if(pin>0){
        const j0=ids[off+1];
        let keep=0;
        for(let k=0;k<stride;k++){
          if(k<j0||k>j0+2)A[start+k]*=1-pin;
          keep+=A[start+k];
        }
        for(let k=1;k<4;k++)A[start+j0+k-1]+=(1-keep)*weights[off+k];
      }
      let total=0;
      for(let k=0;k<4;k++){
        let mode=0,amount=.00012;
        for(let a=0;a<stride;a++)if(A[start+a]>amount){mode=a;amount=A[start+a]}
        if(!mode)amount=0;
        ids[off+k]=mode;weights[off+k]=amount;
        total+=amount;A[start+mode]=0
      }
      if(total<=0)throw Error('missing hand weights');
      for(let k=0;k<4;k++)weights[off+k]/=total
    }
  }
  return o.fingerWeights={ids,weights}
}
function bindGLB(root){
  const layers=root.getObjectByName('Foundation'),meshes=[...layers.children];
  // Bake the same default skin into both exported meshes. The glTF bind
  // matrices are defined in that pose, so importing the asset never double-bends it.
  for(const o of meshes)bindDisplay(o,[{offset:0,...fingerWeights(o)}]);
  for(const f of handDigits){
    moveFinger(f,[0,0,0,0]);
    for(let j=0;j<3;j++){
      const b=rigBones[f.first+j];
      b.head=f.current[j].clone();b.tail=f.current[j+1].clone();
      b.rotation.premultiply(f.rot[j]);
    }
  }
  const skins=[];
  root.traverse(o=>{if(o.isMesh&&partOf(o)!=='Moonstone_stand')skins.push(o)});
  const nodes=rigBones.map(v=>{const b=new T.Bone();b.name=v.name;return b});
  for(let i=0;i<nodes.length;i++){
    const v=rigBones[i],b=nodes[i],p=rigBones[v.parent];
    if(v.flex)b.userData={bendAxis:'X',flexionDegrees:v.flex,spreadDegrees:v.side};
    if(!p){layers.add(b);continue}
    nodes[v.parent].add(b);
    const rot=p.rotation.clone().invert();
    b.position.subVectors(v.head,p.head).applyQuaternion(rot);b.quaternion.copy(rot).multiply(v.rotation);
  }
  root.updateMatrixWorld(true);
  const skeleton=new T.Skeleton(nodes);
  for(const o of skins){
    const {ids,weights}=jointSkin(o);
    const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
    // Geometry baking must include the absolute eyelid shape targets as well.
    if(o.geometry.morphAttributes.position){
      const m3=new T.Matrix3().getNormalMatrix(o.matrixWorld);
      g.morphAttributes.position=o.geometry.morphAttributes.position.map(a=>a.clone().applyMatrix4(o.matrixWorld));
      g.morphAttributes.normal=o.geometry.morphAttributes.normal.map(a=>a.clone().applyNormalMatrix(m3));
    }
    g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));
    g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
    const m=new T.SkinnedMesh(g,o.material);
    m.name=o.name;m.castShadow=m.receiveShadow=true;
    m.userData.zone=o.userData.zone;o.removeFromParent();root.add(m);
    m.bind(skeleton,new T.Matrix4());
  }
  root.updateMatrixWorld(true)
}
