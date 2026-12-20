// Bone-local tendon anchors -> length and activation -> compliant volume.
// Actor units throughout. Inertial forces are measured in world space so
// whole-body translation and yaw move the tissue as well as joint motion.
const anatomy=(()=>{
 const data=new Float32Array(4*4*20);
 const tex=new T.DataTexture(data,4,20,T.RGBAFormat,T.FloatType);
 tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
 const dynamics=new T.Vector4(1,0,0,0);
 const grasp=new T.Vector4(0,0,0,0),offset=new T.Vector4(0,0,0,0);
 Object.assign(values,{wAnatomy:{value:tex},wCompliance:{value:dynamics},wContact:{value:grasp},wShear:{value:offset}});
 const names=['肱二头肌','肱三头肌','前臂屈肌群','三角肌','股四头肌','腘绳肌群','腓肠肌','臀肌','胸大肌','腹外斜肌'];
 const nodes=Array.from({length:20},(_,i)=>({
   i,label:(i<10?'右':'左')+names[i%10],from:V(),to:V(),toward:V(),r:0,
   mid:V(),anchor:V(),vel:V(),acc:V(),lag:V(),speed:V(),pull:V(),soft:V(),
   length:0,rest:0,force:0,bump:0,amplitude:0,damp:0,drive:0,cap:0
 }));
 const links=[[0,1,.41],[0,2,.13],[0,3,.36],[1,3,.34],[1,2,.12],[3,8,.23],[4,5,.38],[4,6,.1],[5,6,.18],[4,7,.22],[5,7,.32],[7,9,.17],[8,9,.15]];
 const settings={enabled:true,inspect:false,press:false,amplitude:1,damping:1};
 let initialized=false,overlay=null,contact=null,moving=false;
 const Y=V(0,1,0),Z=V(0,0,1);
 const dir=V(),force=V(),diff=V(),local=V(),iq=Q();
 const bone=(key,t=0)=>{
    const i=jointMap[key],b=rigBones[i];
    return b.head.clone().lerp(b.tail,t).applyMatrix4(poseMatrices[i])
 };
 const between=(u,v,t)=>u.clone().lerp(v,t);
 const axis=(u,v)=>v.clone().sub(u).normalize();
 const crossSection=(axis,direction,backup)=>{
    const d=direction.clone().addScaledVector(axis,-direction.dot(axis));
    if(d.lengthSq()<.0001)d.copy(backup).addScaledVector(axis,-backup.dot(axis));
    return d.normalize()
 };
 const set=(i,a,b,toward,r,length,rest,drive,amplitude,cap,freq)=>{
    const m=nodes[i];
    m.from.copy(a);m.to.copy(b);m.toward.copy(toward);
    m.mid.copy(a).lerp(b,.5);
    m.r=r;m.length=length;m.rest=rest;
    // A shortened belly thickens with approximately conserved volume.
    // Tendons are comparatively rigid and are excluded from this term.
    const ratio=clamp(length/rest,.54,1.47);
    m.drive=clamp(.71*drive+1.42*max(0,1-ratio));
    m.bump=clamp(.69*(1/Math.sqrt(ratio)-1)+.086*drive,-.067,.235)*amplitude;
    m.cap=cap;m.freq=freq;m.amplitude=amplitude
 };
 function anchors(){
   const sternum=bone('UpperChest',.46),ribs=bone('Chest',.23),pelvis=bone('Hips',.57);
   const chestFront=Z.clone().transformDirection(poseMatrices[jointMap.Chest]);
   const hipFront=Z.clone().transformDirection(poseMatrices[jointMap.Hips]);
   const lateral=axis(bone('Thigh.R'),bone('Thigh.L'));
   const shoulderLine=axis(values.wArm.value[0],values.wArm.value[4]);
   for(let k=0;k<2;k++){
      const i=k*10,side=k?'.L':'.R',s=k?1:-1;
      const [A,B,D]=values.wArm.value.slice(4*k,4*k+3);
      const u=axis(A,B),v=axis(B,D);
      const hu=A.distanceTo(B),ru=B.distanceTo(D);
      const elbow=Math.acos(clamp(u.dot(v),-1,1)),bend=grad(.04,2.49,elbow);
      const upFront=crossSection(u,chestFront,Y);
      const flex=crossSection(u,v,upFront);
      flex.lerp(upFront,1-grad(.102,.61,elbow)).normalize();
      const ext=flex.clone().negate();
      const outside=crossSection(u,shoulderLine.clone().multiplyScalar(s),chestFront);
      const rotation=Q().setFromUnitVectors(u,v);
      const lowerFront=flex.clone().applyQuaternion(rotation);
      const origin=between(A,B,.102).addScaledVector(flex,.037);
      const insert=between(B,D,.203).addScaledVector(lowerFront,.047);
      const bLen=origin.distanceTo(insert),bRest=hu*.898+ru*.203;
      const tLen=hu*.801+.059+.112*elbow;
      set(i,between(A,B,.12),between(A,B,.93),flex,.165,bLen,bRest,bend,1.04,.029,47);
      set(i+1,between(A,B,.078),between(A,B,.993),ext,.17,tLen,hu*.801+.071,.32*(1-bend),.91,.024,51);
      const front=between(A,B,.903).addScaledVector(flex,.073);
      const fore=between(B,D,.76).addScaledVector(lowerFront,.038);
      set(i+2,B,between(B,D,.955),lowerFront,.129,front.distanceTo(fore),.097*hu+.76*ru,.49*bend,.59,.016,57);
      const lift=grad(-.94,.85,u.y);
      const clav=bone('Clavicle'+side,.58),attachment=between(A,B,.372);
      const upper=between(clav,A,.49).addScaledVector(Y,.047);
      set(i+3,upper,attachment,outside,.231,upper.distanceTo(attachment),.452*hu,lift,.78,.033,44);

      const H=bone('Thigh'+side),K=bone('Shin'+side),F=bone('Foot'+side),toe=bone('Toes'+side);
      const thigh=axis(H,K),shin=axis(K,F);
      const thighLen=H.distanceTo(K),shank=K.distanceTo(F);
      const knee=Math.acos(clamp(thigh.dot(shin),-1,1));
      const kneeFlex=grad(.04,2.52,knee);
      const patella=crossSection(thigh,hipFront,lateral);
      const pole=crossSection(thigh,shin,patella.clone().negate()).negate();
      patella.lerp(pole,grad(.19,.84,knee)).normalize();
      const rear=patella.clone().negate();
      const calf=rear.clone().applyQuaternion(Q().setFromUnitVectors(thigh,shin));
      const tubercle=between(K,F,.128).addScaledVector(calf,-.079);
      const quadricep=between(H,K,.06).addScaledVector(patella,.112);
      const cap=K.clone().addScaledVector(patella,.146);
      // Extensor wraps over the patella. Flexor crosses behind the joint.
      const quadLength=quadricep.distanceTo(cap)+cap.distanceTo(tubercle)+.103*knee;
      const flexor=between(H,K,.064).addScaledVector(rear,.112);
      const flexEnd=between(K,F,.147).addScaledVector(calf,.082);
      const hamLength=flexor.distanceTo(flexEnd);
      set(i+4,between(H,K,.058),between(H,K,.984),patella,.304,quadLength,.94*thighLen+.128*shank+.013,.25*(1-kneeFlex),.74,.041,38);
      set(i+5,between(H,K,.037),between(H,K,.969),rear,.321,hamLength,.936*thighLen+.147*shank,kneeFlex,.91,.046,35);
      const heel=F.clone().addScaledVector(axis(F,toe),-.116);
      const gast=between(H,K,.913).addScaledVector(rear,.075);
      const footPitch=clamp(shin.dot(axis(F,toe)),0,1);
      set(i+6,K,between(K,F,.94),calf,.215,gast.distanceTo(heel),shank+.087*thighLen-.065,.67*footPitch+.21*kneeFlex,.89,.024,45);
      const back=hipFront.clone().negate().addScaledVector(lateral,.47*s).normalize();
      const glute=pelvis.clone().addScaledVector(lateral,.103*s).addScaledVector(back,.081);
      set(i+7,glute.clone().addScaledVector(Y,.193),between(H,K,.241),back,.409,glute.distanceTo(between(H,K,.265)),.681,.19,.66,.047,34);
      const torsoSide=shoulderLine.clone().multiplyScalar(s);
      const chestDir=chestFront.clone().addScaledVector(torsoSide,.24).normalize();
      const pec=sternum.clone().addScaledVector(chestFront,.096);
      const under=ribs.clone().addScaledVector(torsoSide,.177);
      const inset=between(A,B,.162);
      set(i+8,under,between(pec,inset,.57),chestDir,.388,pec.distanceTo(inset),.486,lift*.33,.34,.04,35);
      const low=pelvis.clone().addScaledVector(lateral,s*.203);
      set(i+9,low,under,chestDir,.417,low.distanceTo(under),.842,.041,.62,.036,36)
   }
 }
 const clampVec=(x,r)=>{
    const d=x.lengthSq();if(d>r*r)x.multiplyScalar(r/Math.sqrt(d));return x
 };
 function update(dt,seek){
   if(!settings.enabled&&!settings.inspect&&!contact){initialized=false;dynamics.x=0;moving=false;return}
   anchors();
   const reset=seek||!initialized||dt>.14;
   const delta=clamp(dt,0,.067);
   const n=Math.max(1,Math.ceil(delta*144)),step=delta/n;
   iq.copy(mannequin.quaternion).invert();
   for(const m of nodes){
      local.copy(m.mid).applyMatrix4(mannequin.matrixWorld);
      if(reset||m.anchor.distanceToSquared(local)>.61){
         m.anchor.copy(local);m.vel.setScalar(0);m.acc.setScalar(0);m.speed.setScalar(0);m.lag.setScalar(0);
         m.force=m.drive;m.shape=m.bump
      }else if(delta>.00001){
         diff.copy(local).sub(m.anchor).multiplyScalar(1/delta);
         force.copy(diff).sub(m.vel).multiplyScalar(1/delta);
         m.acc.lerp(clampVec(force,195),1-exp(-42*delta));
         m.anchor.copy(local);m.vel.copy(diff)
      }
      m.force=mix(m.force,m.drive,1-exp(-delta*19));
      m.shape=mix(m.shape,m.bump,1-exp(-delta*21));
      // Coupling uses displacement in a common inertial reference frame.
      // Bone velocity alone cannot shake the shape at constant speed.
      m.pull.copy(m.acc).multiplyScalar(-.53);
      if(!settings.enabled){m.pull.setScalar(0);m.speed.setScalar(0);m.lag.setScalar(0)}
   }
   moving=false;
   for(let sub=0;sub<n;sub++){
      for(const m of nodes)m.soft.copy(m.pull);
      for(let i=0;i<20;i+=10)for(const [a,b,c] of links){
         const u=nodes[i+a],v=nodes[i+b];
         diff.copy(u.lag).sub(v.lag).multiplyScalar(c*710);
         u.soft.sub(diff);v.soft.add(diff)
      }
      for(const m of nodes){
         const freq=m.freq*(1+.22*m.force),damping=(1.23+.25*m.force)*settings.damping;
         m.speed.addScaledVector(m.soft,step).addScaledVector(m.lag,-step*freq*freq);
         m.speed.multiplyScalar(1/(1+step*damping*freq));
         m.lag.addScaledVector(m.speed,step);
         if(m.lag.lengthSq()>m.cap*m.cap){
            clampVec(m.lag,m.cap);m.speed.multiplyScalar(.42)
         }
      }
   }
   for(const m of nodes){
      const k=m.i*16;
      m.from.toArray(data,k);data[k+3]=m.r;
      m.to.toArray(data,k+4);data[k+7]=m.shape;
      m.toward.toArray(data,k+8);data[k+11]=m.force;
      local.copy(m.lag).applyQuaternion(iq).toArray(data,k+12);data[k+15]=m.cap;
      if(m.lag.lengthSq()>1e-7||Math.abs(m.shape-m.bump)>.0003)moving=true
   }
   tex.needsUpdate=true;initialized=true;
   dynamics.x=settings.enabled?settings.amplitude:0;
   dynamics.y=settings.press&&settings.enabled?1:0;
   if(contact){
      const c=contact;
      local.copy(c.pt).applyMatrix4(poseMatrices[c.id]);
      grasp.set(local.x,local.y,local.z,c.radius);
      for(let i=0;i<n;i++){
         force.copy(c.target).sub(c.pos);
         c.speed.addScaledVector(force,step*(c.held?1580:625)).multiplyScalar(1/(1+step*(c.held?69:38)*settings.damping));
         c.pos.addScaledVector(c.speed,step);
         clampVec(c.pos,c.radius*.31)
      }
      offset.set(c.pos.x,c.pos.y,c.pos.z,c.id+1);moving=true;
      if(!c.held&&c.pos.lengthSq()<1e-8&&c.speed.lengthSq()<.00001){contact=null;grasp.w=0}
   }else grasp.w=0;
 }
 function begin(pt,id,view){
    if(!settings.press||!settings.enabled||id<=32||id===37||id===38||!poseMatrices[id])return false;
    const tag=rigBones[id].name;
    if(/Foot|Toes|Wing|Tail/.test(tag))return false;
    const radius=/Forearm/.test(tag)?.181:/UpperArm|Shin/.test(tag)?.218:.322;
    const needle=view.clone().normalize().multiplyScalar(-radius*.119);
    contact={id,radius,pt:pt.clone().applyMatrix4(poseMatrices[id].clone().invert()),target:needle.clone(),needle,pos:V(),speed:V(),held:true};
    return true
 }
 function move(delta){
   const c=contact;if(!c||!c.held)return;
   const d=delta.length(),cap=.224*c.radius;
   c.target.copy(c.needle);
   if(d>0)c.target.addScaledVector(delta,cap*Math.tanh(d/cap)/d)
 }
 function end(){
    if(contact){contact.held=false;contact.target.setScalar(0)}
 }
 function clear(){contact=null;grasp.w=0;initialized=false;settings.press=settings.inspect=false;dynamics.y=0}
 // @OVERLAY@
 return {nodes,settings,draw,update,begin,move,end,clear,get contact(){return contact},get busy(){return moving}}
})();
