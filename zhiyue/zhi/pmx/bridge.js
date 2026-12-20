// All positions here are in MMD *units*, in Three right-handed axes. Reverse z once (and quaternion x/y) at the VMD file boundary.
function makeBailongBridge(T,map) {
 const vec=(x=[0,0,0])=>new T.Vector3().fromArray(x), q=(x=[0,0,0,1])=>new T.Quaternion().fromArray(x).normalize(), M=x=>x?new T.Matrix4().fromArray(x):new T.Matrix4();
 const R=m=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(m)).normalize(),Y=vec([0,1,0]),D=Math.PI/180;
 const list=map.bones,J=Object.fromEntries(list.map(b=>[b.name,b.i])),S=map.scale;
 const seq=[...list.slice(33),...list.slice(1,33)];
 const signed=(r,v)=>{let a=2*Math.atan2(r.x*v.x+r.y*v.y+r.z*v.z,r.w);return a>Math.PI?a-2*Math.PI:a< -Math.PI?a+2*Math.PI:a};
 const set=(bones,n,r=new T.Quaternion(),p=new T.Vector3())=>bones[n]={pos:p.toArray(),rot:r.toArray()};
 function encodeFrame(f){
   const bones={},morphs={},root=f.root||[0,0,0,0],src=f.bones||f.poseMatrices||[],qs=list.map((b,i)=>R(src[i]?.isMatrix4?src[i]:M(src[i])).multiply(q(b.base)));
   set(bones,'全ての親',q().setFromAxisAngle(Y,root[3]||0),vec(root).multiplyScalar(S));
   for(const b of seq)set(bones,b.ja,qs[b.parent].clone().invert().multiply(qs[b.i]));
   // The physical knee has a slight front bias to prevent the rear leg
   // hitting the backwards bend singularity. Cancel the shifted FK pivot.
   const bias=vec([0,0,.254*S]);
   bones['左ひざ'].pos=bias.clone().applyQuaternion(q(bones['左ひざ'].rot)).sub(bias).toArray();
   const tm=src[J.TailBase],tail=vec([-1.659,.333,.326]).applyMatrix4(tm?.isMatrix4?tm:M(tm));
   const liftY=Math.max(0,.333-tail.y-(root[1]||0));
   morphs['尾上げ']=Math.min(1,liftY/.713);
   // The two silk lengths hang from a rotating arm. Preserve the collar's
   // attachment but keep their centre of mass below the attachment point.
   for (const [side,j,s] of [['L','左',1],['R','右',-1]]) {
     const i=J['UpperArm.'+side], b=list[i], a=qs[i];
     const dr=vec(b.tail).sub(vec(b.head)), ray=dr.clone().applyQuaternion(a);
     const lift=Math.max(-.26,Math.min(1,(ray.y-dr.y)/1.4));
     const yaw=signed(qs[J.Chest],Y)*.76;
     const outward=s*(.122*lift+.095*Math.max(-.3,Math.min(.7,s*(ray.x-dr.x))));
     const fall=q().setFromEuler(new T.Euler(-s*.118*lift,yaw,outward,'YXZ'));
     set(bones,j+'袖芯',a.clone().invert().multiply(fall));
   }
   if(f.ball?.length===16||f.ball?.isMatrix4){
     const a=f.ball.isMatrix4?f.ball:M(f.ball),c=vec(map.cloud);set(bones,'雲',R(a),c.clone().applyMatrix4(a).sub(c).multiplyScalar(S))
   }
   for(const side of ['L','R']){
     const foot=list[J['Foot.'+side]],toe=list[J['Toes.'+side]];
     const here=b=>vec(b.head).applyMatrix4(src[b.i]?.isMatrix4?src[b.i]:M(src[b.i]));
     const anchor=here(foot),fi=qs[foot.i].clone().invert();
     const d=here(toe).sub(anchor).applyQuaternion(fi).sub(vec(toe.head).sub(vec(foot.head)));
     set(bones,foot.ja[0]+'足ＩＫ',qs[foot.i],anchor.sub(vec(foot.head)).multiplyScalar(S));
     set(bones,foot.ja[0]+'つま先ＩＫ',fi.multiply(qs[toe.i]),d.multiplyScalar(S))
   }
   const e=f.eyes||[];
   for(const [i,k] of map.morphs.entries()){
     let v=e[i]||0;if(i===10)v=f.flush??v;
     morphs[k]=Math.max(0,v);if([0,1,2,3,4,8,9].includes(i))morphs['逆'+k]=Math.max(0,-v)
   }
   let [l,r]=f.lids||[f.lid||0,f.lid||0],m=Math.min(l,r);morphs['まばたき']=m;morphs['ウィンク']=l-m;morphs['ウィンク右']=r-m;
   return {bones,morphs};
 }
 function decodeFrame(frame){
   const {bones={},morphs={}}=frame;
   const get=k=>q(bones[k]?.rot),p=k=>vec(bones[k]?.pos).multiplyScalar(1/S),w=k=>morphs[k]||0;
   const angles={},digits=[],qs=list.map(()=>q()),ms=list.map(()=>M());
   const ancestor=get('全ての親'),offset=p('全ての親').add(p('センター').add(p('グルーブ')).applyQuaternion(ancestor));
   const root=[...offset.toArray(),signed(ancestor,Y)];
   for(const b of seq){
     let local=get(b.ja);
     if(b.name==='Hips')local.premultiply(get('グルーブ')).premultiply(get('センター'));
     if(b.name.startsWith('Thigh.'))local.premultiply(get('下半身'));
     if(b.name.startsWith('Forearm.'))local.premultiply(get(b.ja[0]+'腕捩'));
     if(b.name.startsWith('Palm.'))local.premultiply(get(b.ja[0]+'手捩'));
     const world=qs[b.parent].clone().multiply(local).multiply(q(b.base).invert());
     qs[b.i]=world.clone().multiply(q(b.base));
     const rel=q(list[b.parent].base).multiply(local).multiply(q(b.base).invert());
     let pt=vec(b.origin),delta=pt.clone().sub(pt.applyQuaternion(rel));
     ms[b.i].makeRotationFromQuaternion(rel).setPosition(delta).premultiply(ms[b.parent]);
     if(!b.flex){
       const ax=q(b.rotation),r0=ax.clone().invert().multiply(rel).multiply(ax);
       let v=new T.Euler().setFromQuaternion(r0,'XYZ');
       angles[b.name]=[v.x/D*(b.name.startsWith('Thigh.')?-1:1),v.y/D,v.z/D]
     }
   }
   for(const f of map.fingers){
     const qa=get(list[f.first].ja),span=vec(f.span),flex=vec(f.axes[0]);
     let splay=signed(qa,span),a0=signed(q().setFromAxisAngle(span,-splay).multiply(qa),flex);
     if(f.id%5===0){
       // Opposition is coupled to CMC flexion. Remove that roll and the flexion
       // in the correct order; the remaining rotation must lie on the span axis.
       const basis=vec(f.basis),side=f.id>4?1:-1,rv=q(),tail=q();
       const cost=a=>{
         const u=Math.min(1,Math.max(0,(a/D-16)/27));
         rv.setFromAxisAngle(basis,-side*u*u*(3-2*u)*16*D).multiply(qa).multiply(tail.setFromAxisAngle(flex,-a));
         const e=rv.x*span.x+rv.y*span.y+rv.z*span.z;
         return (rv.x-e*span.x)**2+(rv.y-e*span.y)**2+(rv.z-e*span.z)**2;
       };
       let lo=-14*D,hi=76*D;
       for(let i=0;i<44;i++){
         const a=(2*lo+hi)/3,b=(lo+2*hi)/3;
         if(cost(a)<cost(b))hi=b;else lo=a
       }
       a0=.5*(lo+hi);cost(a0);splay=signed(rv,span);
     }
     digits[f.id]=[a0-f.initial[0],...([1,2].map(i=>signed(get(list[f.first+i].ja),vec(f.axes[i]))-f.initial[i])),splay];
   }
   const cloud=vec(map.cloud),cb=get('雲'),ball=M().makeRotationFromQuaternion(cb).setPosition(p('雲').add(cloud).sub(cloud.clone().applyQuaternion(cb)));
   const blink=w('まばたき')+w('笑い'),lids=[blink+w('ウィンク')+w('ウィンク２'),blink+w('ウィンク右')+w('ｳｨﾝｸ２右')].map(v=>Math.min(1,v));
   const eyes=map.morphs.map(k=>w(k)-w('逆'+k));eyes[4]+=w('笑い')+w('にやり')+w('笑顔');eyes[5]+=w('え')+.3*w('い');eyes[6]+=.66*w('う');eyes[8]-=w('下');
   return {angles,digits,root,bones:ms.map(m=>m.toArray()),poseMatrices:ms.map(m=>m.toArray()),ball:ball.toArray(),eyes,flush:eyes[10],lids,lid:Math.min(...lids),whisk:0,wave:0,fan:0}
 }
 return {encodeFrame,decodeFrame,scale:S,model:map.model,ik:map.ik}
}
