// A row in the texture holds pivots in the bind and posed frames plus
// their rotation. Colour, shadow outlines and picking use the same pose.
const pendants=(()=>{
 const list=[],V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const labels={ear:'发簪垂珠',front:'胸前坠饰',collar:'领下水晶',chain0:'上层腰链',chain1:'下层腰链',lower:'长坠流苏',belt4:'腰坠',belt8:'腰坠',belt12:'腰坠'};
 const stride=17,data=new Float32Array(32*stride*12);
 const texture=new T.DataTexture(data,stride*3,32,T.RGBAFormat,T.FloatType);
 texture.magFilter=texture.minFilter=T.NearestFilter;texture.generateMipmaps=false;values.wJewels={value:texture};
 const oldWorld=new T.Matrix4(),delta=new T.Matrix4(),tempM=new T.Matrix4();
 const d=V3(),a=V3(),b=V3(),e=V3(),f=V3(),g=V3(),unit=V3(),gravity=V3(),stepQ=Q();
 let handle=null,warm=false;
 function weights(s,i){
   const w=[];
   for(let j=i*4;j<i*4+4;j++)if(s.weights[j]>0)w.push([s.ids[j],s.weights[j]]);
   return w
 }
 function posed(w,rest,out){
   const m=tempM.elements;m.fill(0);
   for(const [i,h] of w){
      const x=poseMatrices[i].elements;
      for(let j=0;j<16;j++)m[j]+=x[j]*h
   }
   return out.copy(rest).applyMatrix4(tempM)
 }
 function prepare(c){
    const key=c.key,wire=key.startsWith('chain');
    c.label=labels[key]||(key.startsWith('ankle')?'脚踝流苏':key.startsWith('leg')?'腿环小坠':key.startsWith('wrist')?'腕坠':'侧腰流苏');
    c.wire=wire;c.torso=key==='front'||key==='collar';c.waist=/^(belt|side|lower)/.test(key);
    c.r=[];c.skin=[];c.prev=[];c.x=[];c.base=[];c.q=[];c.raw=[];c.lengths=[];c.rot=Q();
    const add=(v,w)=>{
       if(c.r.length)c.lengths.push(v.distanceTo(c.r.at(-1)));
       c.r.push(v);c.skin.push(w);c.prev.push(v.clone());c.x.push(v.clone());c.base.push(v.clone());c.q.push(Q());
    };
    if(wire){
       const part=c.parts.find(p=>p.role==='wire'),pts=part.pts;
       const sample=i=>{
          const p=V3();
          for(let j=0;j<8;j++)p.add(pts[i*8+j]);
          return p.multiplyScalar(1/8)
       };
       for(let i=0;i<=16;i++){
          const t=i*6.5,k=Math.floor(t);add(sample(k).lerp(sample(Math.ceil(t)),t-k),weights(part.skin,8*k))
       }
    }else{
       // The top cap on a tassel is a ball. Its centre, not the upper
       // pole, is the point sewn to the fabric.
       const cap=/^(wrist|ankle|side)/.test(key),height=c.hi-c.lo;
       function section(y){
          const p=V3();let n=0;
          for(const part of c.parts)for(const v of part.pts)if(abs(v.y-y)<.013){p.add(v);n++}
          if(n)p.multiplyScalar(1/n);else p.copy(c.top).lerp(c.end,(c.hi-y)/height);
          p.y=y;return p
       }
       const fibre=c.parts.find(p=>p.role==='fibre');
       add(cap?section(c.hi-.024):c.top.clone(),c.w);
       if(key==='ear')add(section(c.hi-.207),c.w);
       if(key==='lower')add(section(c.hi-.318),c.w);
       if(fibre){
          const start=Math.max(...fibre.pts.map(p=>p.y));
          add(section(start),c.w);add(section(mix(start,c.lo,.55)),c.w)
       }
       add(section(c.lo+.001),c.w)
    }
    if(c.torso)c.hinge={yaw:0,pitch:0,vy:0,vp:0,old:V3(),velocity:V3(),rest:V3(),normal:V3(),side:V3()};
    c.n=c.r.length-1;c.span=c.lengths.reduce((s,t)=>s+t,0);
    for(let i=0;i<c.n;i++)c.raw.push(c.r[i+1].clone().sub(c.r[i]).normalize());
    c.parent=null;c.u=0;
    if(/^belt/.test(key)){
       c.parent=list.find(o=>o.key==='chain1');c.u=nearest(c.parent,c.top)
    }else if(key==='lower'){
       c.parent=list.find(o=>o.key==='belt12');c.u=nearest(c.parent,c.top)
    }
    for(const {o,pts,role} of c.parts){
       const uv=o.neutralChart=new Float32Array(pts.length*3);
       const bead=role==='bead'?nearest(c,pts.reduce((p,v)=>p.add(v),V3()).multiplyScalar(1/pts.length)):-1;
       for(let j=0;j<pts.length;j++){
          const p=pts[j];let t=0;
          if(wire)t=bead>=0?bead:Math.floor(j/8)/6.5;
          else{
             while(t<c.n-1&&p.y<c.r[t+1].y)t++;
             t+=clamp((c.r[t].y-p.y)/(c.r[t].y-c.r[t+1].y))
          }
          uv[j*3]=c.id;uv[j*3+1]=t;uv[j*3+2]=-6.75
       }
    }
    c.parts=null;
 }
 function nearest(c,p){
    let best=Infinity,x=0;
    for(let i=0;i<c.n;i++){
       const t=clamp(a.subVectors(p,c.r[i]).dot(c.raw[i])/c.lengths[i]);
       const sq=a.copy(c.r[i]).lerp(c.r[i+1],t).distanceToSquared(p);
       if(sq<best){best=sq;x=i+t}
    }
    return x
 }
 function at(c,t,out=V3(),arr=c.x){
    const i=clamp(Math.floor(t),0,c.n-1);
    return out.copy(arr[i]).lerp(arr[i+1],clamp(t-i))
 }
 function capture(source){
    const map=new Map(),mounts=[];list.length=0;
    source.traverse(o=>{
       if(o.bailSocket)mounts.push(o);
       if(!o.suspension)return;
       const {id,role,u}=o.suspension;
       if(!map.has(id)){
          const c={key:id,id:list.length,parts:[],hi:-100,lo:100,top:V3(),end:V3()};
          map.set(id,c);list.push(c)
       }
       const c=map.get(id),attr=o.geometry.attributes.position,p=V3(),pts=[],skin=jointSkin(o);
       for(let i=0;i<attr.count;i++){
          p.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);
          if(p.y>c.hi){c.hi=p.y;c.top.copy(p);c.w=weights(skin,i);
             if(id==='front'||id==='collar')c.bustDelta=o.bustDelta?V3().fromArray(o.bustDelta,3*i):V3()}
          if(p.y<c.lo){c.lo=p.y;c.end.copy(p)}
          pts.push(p.clone())
       }
       c.parts.push({role,u,pts,o,skin})
    });
    if(list.length>32)throw Error('Too many suspended groups');
    for(const c of list)prepare(c);
    // Find a real point on the silver cuff's first row after the
    // arm has been refitted. The tassel may belong to a different draw call.
    for(const o of mounts){
       const c=map.get("wrist"+o.bailSocket),a=o.geometry.attributes.position,w=jointSkin(o),p=V3();
       let best=Infinity;
       for(let j=0;j<32;j++){
          p.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld);
          const d=p.distanceToSquared(c.r[0]);
          if(d<best){best=d;c.mount=p.clone();c.skin[0]=weights(w,j)}
       }
    }
 }
 // Force limit is relative to the length of each ornament. A tiny drop
 // cannot be stretched to the same distance as a long silk fringe.
 function begin(id,t){
    const c=list[id];if(!c||!warm||values.clay.value)return null;
    t=clamp(t,c.wire?.6:.38,c.wire?c.n-.6:c.n);
    const p=at(c,t);
    handle={c,t,start:p.clone(),offset:V3(),point:p,label:c.label};
    return handle
 }
 function move(v){
    if(!handle)return;
    const c=handle.c;
    handle.offset.copy(v).clampLength(0,c.wire?.26:1.48*c.span);
 }
 function release(){handle=null}
 function reset(){warm=false;release()}
 // Short stones are hinges on the placket, not fabric particles.
 // Resolve in the placket's own frame so breathing never resamples
 // a different height ring of the collider every few pixels.
 function placket(c,elapsed,first){
    const j=c.hinge,collar=c.key==='collar',r=c.lengths[0],p=c.x[0],s=c.x[1];
    const grab=handle?.c===c?handle:null;
    // Shift the suspension, keeping the stone rigid and its chain length fixed.
    const gain=Shape21.factor;
    posed(c.skin[0],a.copy(c.r[0]).addScaledVector(c.bustDelta,gain),p);
    c.rot.setFromRotationMatrix(tempM).normalize();
    const facing=j.normal.set(collar?-.71:-.583,0,collar?.704:.813).normalize().applyQuaternion(c.rot);
    const side=j.side.set(collar?.704:.813,0,collar?.71:.583).normalize().applyQuaternion(c.rot);
    const bias=conf.look===3?(collar?.083:.09):conf.look>0?.068:collar?.016:.048;
    p.addScaledVector(facing,bias+(collar?0:.014*max(0,gain)));
    if(j.shape!==gain){j.shape=gain;j.old.copy(p);j.velocity.setScalar(0)}
    const axis=j.rest.copy(c.raw[0]).applyQuaternion(c.rot);
    axis.addScaledVector(facing,(collar?.573:.116)-axis.dot(facing)).normalize();
    if(first||j.old.distanceToSquared(p)>.25){
       j.old.copy(p);j.velocity.setScalar(0);j.yaw=j.vy=j.pitch=j.vp=0
    }
    // Deadband removes tiny posture noise. A real turn still carries
    // angular inertia. Keep the gem at one fixed link length.
    d.subVectors(p,j.old).multiplyScalar(1/elapsed);
    j.old.copy(p);j.velocity.lerp(d,1-exp(-elapsed*11));
    let yaw=0,pitch=0;
    if(grab){
       const u=grab.offset;
       yaw=.96*Math.tanh(u.dot(side)/(r*.66));
       pitch=.53*Math.tanh((u.dot(facing)-.78*u.y)/r);
    }else{
       const lag=j.velocity.dot(side);
       yaw=-Math.sign(lag)*Math.min(.22,.24*max(0,abs(lag)-.156));
       pitch=clamp(-.082*j.velocity.dot(facing),0,.14);
       if(pitch<.013)pitch=0
    }
    const n=Math.ceil(elapsed*120),h=elapsed/n,k=grab?29:14,damper=grab?1.92:1.27;
    for(let i=0;i<n;i++){
       j.vy=(j.vy+h*k*k*(yaw-j.yaw))/(1+h*k*damper);
       j.vp=(j.vp+h*k*k*(pitch-j.pitch))/(1+h*k*damper);
       j.yaw+=h*j.vy;j.pitch+=h*j.vp
    }
    if(!grab&&!yaw&&!pitch&&abs(j.yaw)+abs(j.pitch)+abs(j.vy)+abs(j.vp)<.002)j.yaw=j.pitch=j.vy=j.vp=0;
    d.copy(axis).multiplyScalar(cos(j.yaw)).addScaledVector(side,sin(j.yaw));
    d.addScaledVector(facing,max(-.06,j.pitch)+.11*abs(j.yaw));
    s.copy(p).addScaledVector(d.normalize(),r);
    publish(c)
 }
 function target(c,first){
    const wire=c.wire,top=c.base[0],end=wire?c.n:0;
    for(let i=0;i<=end;i++){
       posed(c.skin[i],c.mount||c.r[i],c.base[i]);
       if(wire||c.waist)bodyHull.clear(c.base[i],wire?.061:.064);
    }
    c.rot.setFromRotationMatrix(tempM).normalize();
    if(c.parent){
       const p=c.parent;
       at(p,c.u,top);at(p,c.u,a,p.r);
       top.add(b.subVectors(c.r[0],a).applyQuaternion(p.q[Math.floor(c.u)]));
    }
    if(!wire){
       for(let i=1;i<=c.n;i++){
          // Small metal pieces retain more of their mount's orientation.
          // Loose fringe tends more strongly toward gravity.
          const axial=c.key==='leg-1'?.55:i===1?.36:.21;
          d.copy(c.raw[i-1]).applyQuaternion(c.rot).multiplyScalar(axial).addScaledVector(gravity,1-axial);
          if(c.waist)d.z+=.104;
          if(c.key==='ear'){d.x+=.128;d.z+=.11}
          if(d.lengthSq()<.000001)d.copy(gravity);
          const v=c.base[i],u=c.base[i-1],len=c.lengths[i-1];
          v.copy(u).addScaledVector(d.normalize(),len);
          if(c.waist){
             // The hanging rest direction must itself clear the skirt.
             // Otherwise a release can settle on either side of a fold.
             if(c.waist&&v.y<3.92)v.z+=len*.12;
             bodyHull.clear(v,.075);
             d.subVectors(v,u).normalize();v.copy(u).addScaledVector(d,len);
          }
       }
    }
    if(first||c.x[0].distanceToSquared(top)>.49){
       for(let i=0;i<=c.n;i++){c.x[i].copy(c.base[i]);c.prev[i].copy(c.x[i])}
    }else{
       // Re-express the previous positions in this frame, so translating,
       // stepping and turning the dancer cause inertial sway.
       for(let i=0;i<=c.n;i++){
          c.x[i].applyMatrix4(delta);c.prev[i].applyMatrix4(delta)
       }
    }
 }
 const windDir=V3(),goal=V3(),lat=V3();
 function step(c,h,time){
    const end=c.n,wire=c.wire,X=c.x,B=c.base;
    const grab=handle?.c===c?handle:null;
    const drag=exp(-h*(wire?6.85:c.waist?6.42:5.42));
    const wind=clamp(.9*breeze.value+windBurst*.36,0,1.6);
    windDir.set(.77*sin(time*3.12+2*c.id),0,.37*cos(2.61*time+c.id)).multiplyScalar(wind);
    if(grab){
       goal.copy(grab.start).add(grab.offset);
       // A screen-space lift also pulls the ornament away from the cloth.
       goal.z+=.42*max(0,grab.offset.y)
    }
    for(let i=1;i<=(wire?end-1:end);i++){
       const x=X[i],old=c.prev[i];
       d.subVectors(x,old).multiplyScalar(drag).clampLength(0,2.36*h);
       old.copy(x);
       const k=wire?109:c.waist?62:36;
       a.subVectors(B[i],x).multiplyScalar(k).addScaledVector(windDir,wire?.35:.98);
       if(!wire)a.addScaledVector(gravity,c.waist?5.8:9.8);
       // Damped spring at the picked arc coordinate, not on the entire mesh.
       if(grab){
          let strength=wire?exp(-.29*(i-grab.t)**2):i===Math.ceil(grab.t)?1:i<grab.t?.63:.04;
          if(wire)f.copy(goal).sub(at(c,grab.t,e,B)).add(B[i]);
          else{
             const t=max(.23,grab.t);
             f.subVectors(goal,B[0]).multiplyScalar(clamp(i/t,.24,1.36)).add(B[0]);
          }
          a.addScaledVector(f.sub(x),strength*1370).addScaledVector(d,-strength*42/h);
       }
       x.add(d).addScaledVector(a,h*h)
    }
    // Both ends of a chain are sewn in place. All other ornaments have
    // a single suspension point and travel down a chain of rigid links.
    X[0].copy(B[0]);if(wire)X[end].copy(B[end]);
    if(wire){
       for(let n=0;n<18;n++)for(let j=0;j<end;j++){
          const i=n%2?end-1-j:j;
          d.subVectors(X[i+1],X[i]);
          const length=d.length(),rest=B[i].distanceTo(B[i+1]);
          if(length<=rest*1.005)continue;
          const u=i===0?0:i===end-1?1:.5;
          d.multiplyScalar((length-rest*1.005)/length);
          X[i].addScaledVector(d,u);X[i+1].addScaledVector(d,u-1);
       }
       for(let i=1;i<end;i++)bodyHull.clear(X[i],.048);
    }else for(let i=1;i<=end;i++){
       const x=X[i],anchor=X[i-1],len=c.lengths[i-1];
       if(c.waist)bodyHull.clear(x,.065);
       const ref=unit.subVectors(B[i],B[i-1]).normalize();
       d.subVectors(x,anchor);
       if(d.lengthSq()<1.e-10)d.copy(ref);
       d.normalize();
       // Stop the wire folding through its mount and the tassel doubling back.
       const limit=i===1?1.29:1.13;
       const axis=i===1?ref:b.subVectors(anchor,X[i-2]).normalize();
       const dot=d.dot(axis);
       if(dot<cos(limit)){
          lat.copy(d).addScaledVector(axis,-dot);
          if(lat.lengthSq()<1.e-10)d.copy(axis);
          else d.copy(axis).multiplyScalar(cos(limit)).addScaledVector(lat.normalize(),sin(limit))
       }
       if(c.waist||c.key==='leg-1'){
          const inward=c.key==='leg-1'?-.12:-.18;
          if(d.z<inward){d.z=inward;d.normalize()}
       }
       x.copy(anchor).addScaledVector(d,len)
    }
 }
 function publish(c){
    const X=c.x,end=c.n;
    for(let i=0;i<=end;i++){
       const k=Math.min(i,end-1),q=c.q[i];
       d.subVectors(X[k+1],X[k]).normalize();
       unit.copy(c.raw[k]).applyQuaternion(c.rot);
       q.setFromUnitVectors(unit,d).multiply(c.rot).normalize();
       const off=12*(stride*c.id+i);
       c.r[i].toArray(data,off);X[i].toArray(data,off+4);q.toArray(data,off+8);
       data[off+3]=end;
    }
 }
 function update(dt,seek,time){
    if(!list.length||values.clay.value||values.wScope.value){reset();return}
    if(!dt&&warm&&!seek&&!handle)return;
    mannequin.updateMatrixWorld(true);
    const world=mannequin.matrixWorld;
    delta.copy(world).invert().multiply(oldWorld);oldWorld.copy(world);
    gravity.set(0,-1,0).applyQuaternion(stepQ.copy(mannequin.quaternion).invert());
    const elapsed=clamp(dt||.016,.001,.066),n=Math.ceil(120*elapsed);
    for(const c of list){
       if(c.torso){placket(c,elapsed,seek||!warm);continue}
       target(c,seek||!warm);
       if((!warm||seek)&&!handle){
          // Let the links reach their hanging pose before the first
          // displayed frame. The caller still sees exactly one update.
          for(let j=0;j<96;j++)step(c,1/120,time)
       }
       for(let j=0;j<n;j++)step(c,elapsed/n,time);
       publish(c)
    }
    texture.needsUpdate=true;warm=true
 }
 return {capture,list,begin,move,release,reset,at,update,get active(){return handle}}
})();
