// Build the relaxed three-quarter stance in the actual bind geometry. The
// same rest matrices, mesh and hand space are shared by the viewer and glTF.
const turnSettings={yaw:-55,roll:11.5,face:-10.0,tilt:11.9,nod:.82,lift:.042,shift:.079,side:-.088,reach:.144};
function restTurn(options){
 const {yaw,roll,face,tilt,nod,lift,shift,side,reach}=options;
 const J=jointMap,oldHead=head.matrixWorld.clone();
 const skull=V(side,6.365+lift,reach),skullQ=Q().setFromEuler(new T.Euler(nod*degrees,face*degrees,tilt*degrees,'YXZ'));
 const headDelta=new T.Matrix4().makeRotationFromQuaternion(skullQ).setPosition(skull).multiply(oldHead.clone().invert());
 const pivot=V(-.04,5.61,.005);
 const heading=yaw*degrees,bank=roll*degrees;
 // Decouple the dress hem from the thorax. The two staggered eases keep a
 // continuous ribcage through the waist, clavicles and base of the collar.
 function torso(p,out){
   const {x,y,z}=p;
   if(y<=4.15)return out.copy(p);
   const w=ramp3(4.15,5.28,y),u=ramp3(4.3,5.55,y);
   const a=heading*(.81*w+.19*u),b=bank*u;
   const ax=mix(.058,pivot.x,ramp3(4.15,5.6,y));
   const X=(x-ax)*cos(b),Z=z-.005;
   const arch=ramp3(4.15,4.779,y)*(1-ramp3(4.99,5.68,y));
   const near=ramp3(5.324,5.59,y)*ramp3(.08,.345,x-ax);
   return out.set(ax+X*cos(a)+Z*sin(a)+shift*u-.21*arch,
     y+(x-ax)*sin(b)+.009*u+.028*near+.021*u*ramp3(.08,.34,ax-x),
     .005+Z*cos(a)-X*sin(a)+.028*u+.088*near+.042*arch)

 }
 // The head pivots at the atlas under the skull, not at the top of the collar.
 const atlas=rigBones[J.Head].head.clone();
 const base=torso(rigBones[J.Neck].head,V());
 const nextAtlas=base.clone().lerp(skull,.498);
 nextAtlas.z-=.018;
 // Re-centre the cervical spine directly below the cranium. Keep the
 // horizontal displacement small at the throat and let it rise into the nape.
 const rootDelta=nextAtlas.clone().sub(atlas.clone().applyMatrix4(headDelta));

 const neckTemp=V(),center=V();
 function neck(p,out){
   const y=p.y;
   if(y<=5.674)return torso(p,out);
   // Let the vertebrae and throat follow the inclination of the upper neck
   // progressively. A rigid cross section here keeps the collar from shearing.
   const t=ramp3(5.674,6.055,y),g=ramp3(5.68,5.904,y);
   const x=-.044-.063*(y-5.70),z=.016+.079*(y-5.7);
   center.set(x,y,z);
   torso(center,out);
   out.lerp(neckTemp.copy(center).applyMatrix4(headDelta),t);
   out.addScaledVector(rootDelta,ramp3(5.687,6.043,y));
   const a=heading*(1-.56*t),b=bank+.058*g;
   const X=p.x-x,Z=p.z-z;
   const dx=X*cos(a)+Z*sin(a),dz=Z*cos(a)-X*sin(a);
   out.x+=mix(X*cos(bank)*cos(heading)+Z*sin(heading),dx*cos(b),g);
   out.y+=mix(X*sin(bank),dx*sin(b)-.057*dz,g);
   out.z+=mix(Z*cos(heading)-X*cos(bank)*sin(heading),dz,g);
   return out
 }
 const upperQ=Q().setFromEuler(new T.Euler(0,heading,bank,'YXZ'));
 const transforms=new Map(),elbows=[];
 function segment(a,b,c,d){
   const q=Q().setFromUnitVectors(b.clone().sub(a).normalize(),d.clone().sub(c).normalize());
   return new T.Matrix4().makeRotationFromQuaternion(q).setPosition(c.clone().sub(a.clone().applyQuaternion(q)))
 }
 // Meet the raised wrists using a pole in front of the body for the near elbow.
 for(const [s,label] of [[-1,'.R'],[1,'.L']]){
   const clav=J['Clavicle'+label],arm=J['UpperArm'+label],fore=J['Forearm'+label];
   const a=rigBones[arm].head,b=rigBones[fore].head,wrist=rigBones[fore].tail;
   const delta=s>0?V(-.097,.114,.145):V(-.09,.089,.095),d=wrist.clone().add(delta);
   const start=torso(a,V()),axis=d.clone().sub(start),len=axis.length();
   const u=a.distanceTo(b),v=wrist.distanceTo(b);
   if(len>u+v||len<abs(u-v))throw Error('Wrist target beyond anatomical reach');
   const h=(len*len+u*u-v*v)/(2*len),r=sqrt(max(0,u*u-h*h));axis.normalize();
   const root=start.clone().addScaledVector(axis,h);
   const pole=(s>0?V(.59,5.052,.907):V(-.76,4.78,.104)).sub(root).projectOnPlane(axis).normalize();
   const middle=root.addScaledVector(pole,r);
   const up=segment(a,b,start,middle),lo=segment(b,wrist,middle,d);
   const palm=J['Palm'+label],hand=new T.Matrix4().makeTranslation(...delta.toArray());
   transforms.set(palm,hand);
   for(const f of handDigits)if(f.wrist===palm)for(let j=0;j<3;j++)transforms.set(f.first+j,hand);
   transforms.set(arm,up);transforms.set(fore,lo);
   elbows.push({clav,arm,fore,start,middle,d:d.clone(),up,lo,palm,delta});
 }
 // Preserve the original anatomical weights before changing the silhouette.
 // This avoids selecting the far arm as part of the torso in the new pose.
 const groups=[];
 figure.traverse(o=>{
   if(!o.isMesh)return;
   const part=partOf(o);
   if(!['Frost_silk','Foundation','Drape_L','Drape_R','Silk_sleeve_R','Silk_sleeve_L','Cascades','Silver_fall','Moonwing_L','Moonwing_R'].includes(part))return;
   const skinData=jointSkin(o);
   o.restBinding=skinData;
   groups.push({o,part,skinData})
 });
 const tmp=V(),aux=V(),pos=V(),blend=V(),result=V(),guides=new Set();
 const armSpan=elbows.map(({arm})=>new T.Line3(rigBones[arm].head,rigBones[arm].tail));
 function locks(p,out){
   // Only the roots follow the full skull correction. Fade to the trailing
   // lengths behind the shoulders instead of turning them into the arms.
   const w=ramp3(5.42,6.39,p.y),u=ramp3(3.46,5.77,p.y)*(1-w);
   const a=.24*heading*u;
   out.set(p.x*cos(a)+p.z*sin(a)+.056*u,p.y+.018*u,p.z*cos(a)-p.x*sin(a)-.075*u);
   return out.lerp(aux.copy(p).applyMatrix4(headDelta),w)
 }
 for(const {o,part,skinData} of groups){
   const skinPart=part==='Foundation',tailHair=part==='Cascades'||part==='Silver_fall',drape=part.startsWith('Drape');
   const wing=part.startsWith('Moonwing'),sleeve=part.startsWith('Silk_sleeve');
   const {ids,weights}=skinData;
   if(skinPart&&o.name!=='Mannequin'){
     if(o.name.endsWith('_nail'))o.position.add(elbows[+o.name.startsWith('L_')].delta);
     continue
   }
   if(tailHair&&o.guide)guides.add(o.guide);
   const arm=elbows[part.endsWith('_R')?1:0];
   const mat=transforms.get(ids[0])||arm.up;
   const world=o.matrixWorld,local=world.clone().invert();
   if(!skinPart)o.geometry=o.geometry.clone();
   const g=o.geometry,points=g.attributes.position;
   for(let i=0;i<points.count;i++){
     pos.fromBufferAttribute(points,i).applyMatrix4(world);
     const y=pos.y;
     if(skinPart){
       if(y<4.15)continue;
       neck(pos,blend);result.setScalar(0);
       if(y>5.19){
         const x=pos.x+.044,z=pos.z-.016;
         const hue=g.attributes.color;
         const under=ramp3(5.77,5.894,y+.034*cos(x*11)-.11*x);
         const trap=ramp3(5.54,5.76,y)*(1-ramp3(.124,.275,abs(x)));
         const soft=ramp3(5.872,5.961,y-.29*x+.03*z);
         const shade=clamp(.31*under+.12*trap+.65*soft);
         const rose=.14*bell((y-5.69)/.079,(abs(x)-.342)/.195)
          +.16*bell((y-5.458)/.136,(x-.382)/.111)+.19*bell((y-5.35)/.089,(x-.43)/.092);
         hue.setXYZ(i,1-.354*shade,1-.612*shade-rose,1-.459*shade-rose*.62)
       }
       for(let k=4*i;k<4*i+4;k++){
         const w=weights[k];if(!w)continue;
         const id=ids[k],m=transforms.get(id);
         if(m)tmp.copy(pos).applyMatrix4(m);
         else if(id===1||id===17||rigBones[id].flex)tmp.copy(pos);
         else tmp.copy(blend);
         result.addScaledVector(tmp,w)
       }
       // Retain the shoulder cap while the skin under the arm band follows
       // the humerus. Do this in the bind frame, before any hand movement.
       if(y>4.93&&y<5.64&&abs(pos.x+.035)>.303){
         const side=pos.x>0?1:0;
         const l=armSpan[side],t=l.closestPointToPointParameter(pos,true);
         const r=l.at(t,tmp).distanceTo(pos);
         const strength=ramp3(.043,.218,t)*(1-ramp3(.494,.72,t))*(1-ramp3(.154,.187,r));
         if(strength>.0001){
           const {up,arm}=elbows[side];
           result.lerp(tmp.copy(pos).applyMatrix4(up),strength);
           const k=i*4;
           let high=k;
           for(let j=k+1;j<k+4;j++)if(weights[j]<weights[high])high=j;
           for(let j=k;j<k+4;j++)if(ids[j]===arm){high=j;break}
           ids[high]=arm;
           for(let j=k;j<k+4;j++)weights[j]*=1-strength;
           weights[high]+=strength
         }
       }
       // Preserve the rib cage under the deltoid. Exclude the forearm,
       // hand and upper arm before fading into the armpit.
       if(pos.x>.18&&pos.x<.422&&y<5.542&&y>4.97){
         const k=.72*(1-ramp3(.313,.422,pos.x))*(1-ramp3(5.264,5.542,y));
         result.lerp(blend,k);
         const m=i*4;
         let slot=m;
         for(let j=m+1;j<m+4;j++)if(weights[j]<weights[slot])slot=j;
         for(let j=m;j<m+4;j++)if(ids[j]===J.UpperChest){slot=j;break}
         if(ids[slot]!==J.UpperChest){weights[slot===m?m+1:m]+=weights[slot];weights[slot]=0;ids[slot]=J.UpperChest;}
         for(let j=m;j<m+4;j++)weights[j]*=1-k;
         weights[slot]+=k
       }
       if(pos.x>.182&&pos.x<.596&&y>5.47&&y<5.847){
         const weight=bell((pos.x-.36)/.154,(y-5.625)/.118)*ramp3(.183,.253,pos.x);
         result.x+=.029*weight;
         result.y+=.026*weight;
         result.z+=.054*weight;
       }
     }else if(drape){
       result.copy(pos);
     }else if(sleeve)result.copy(pos).applyMatrix4(mat);
     else if(tailHair)locks(pos,result);
     else if(wing){
       torso(pos,result);result.lerp(pos,ramp3(.27,1.01,abs(pos.x)))
     }else neck(pos,result);
     result.applyMatrix4(local);points.setXYZ(i,result.x,result.y,result.z)
   }
   g.computeVertexNormals();
   g.boundingBox=null;g.boundingSphere=null
 }
 for(const o of guides){
   const frame=o.frame,inv=o.matrixWorld.clone().invert();
   o.frame=t=>{const f=frame(t);locks(f.o.clone().applyMatrix4(o.matrixWorld),f.o).applyMatrix4(inv);return f}
 }
 head.position.copy(skull);head.quaternion.copy(skullQ);
 const aimBone=(id,a,b,q=Q())=>{
   const bone=rigBones[id];
   const localX=V(1,0,0).applyQuaternion(bone.rotation).applyQuaternion(q);
   const dir=b.clone().sub(a).normalize();
   localX.projectOnPlane(dir).normalize();
   bone.rotation.copy(makeRotation(localX,dir));bone.head.copy(a);bone.tail.copy(b)
 };
 for(const k of ['Spine','Chest','UpperChest','Neck','Head']){
   const id=J[k],b=rigBones[id];
   if(k==='Head'){
     const end=skull.clone().add(V(0,.347,0).applyQuaternion(skullQ));
     aimBone(id,nextAtlas,end,skullQ)
   }else if(k==='Neck'){
     aimBone(id,torso(b.head,V()),nextAtlas,upperQ.clone().slerp(skullQ,.56))
   }else aimBone(id,torso(b.head,V()),torso(b.tail,V()),Q().slerp(upperQ,ramp3(4.13,5.29,b.head.y+.23)))
 }
 for(const {arm,fore,clav,start,middle,d,up,lo,palm,delta} of elbows){
   rigBones[palm].head.add(delta);rigBones[palm].tail.add(delta);
   for(const f of handDigits)if(f.wrist===palm){
     for(const list of [f.bind,f.current,f.defaultPose])for(const v of list)v.add(delta)
   }
   aimBone(clav,torso(rigBones[clav].head,V()),start,upperQ);
   aimBone(arm,start,middle,Q().setFromRotationMatrix(up));
   const axis=middle.clone().sub(start).cross(d.clone().sub(middle)).normalize();
   aimBone(fore,middle,d,Q().setFromRotationMatrix(lo));
   rigBones[fore].rotation.copy(makeRotation(axis,d.clone().sub(middle).normalize()))
 }
 for(let k of ['Wing.R','Wing.L']){
   const i=J[k],b=rigBones[i];aimBone(i,torso(b.head,V()),b.tail.clone())
 }
 figure.updateMatrixWorld(true);updateRig()
}
restTurn(turnSettings);
