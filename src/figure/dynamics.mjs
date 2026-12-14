// Curve skinning. Rest positions, simulated joints and rotations occupy three RGBA texels per node.
const strands=[],guideMap=new Map(),boneData=new Float32Array(12*2048);
const bones=new T.DataTexture(boneData,3,2048,T.RGBAFormat,T.FloatType);
bones.needsUpdate=true;
let nextBone=0;
const remap=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
function closest(c,p){
  let d=1e4,t=0;
  for(let i=0;i<c.N;i++){
    const a=c.r[i],v=c.axis[i],x=p.x-a.x,y=p.y-a.y,z=p.z-a.z;
    const h=clamp((x*v.x+y*v.y+z*v.z)/c.L[i]);
    let dd=(x-v.x*c.L[i]*h)**2+(y-v.y*c.L[i]*h)**2+(z-v.z*c.L[i]*h)**2;
    if(dd<d){d=dd;t=i+h}
  }
  return {t:Math.min(t,c.N-.0005),d};
}
// Sample the concave (forehead-facing) surface of each lock. World-space
// motion is converted to the bind frame of the skull, then restored exactly
// once by the skinning shader. Root vertices remain pinned to the parting.
function fringeGuard(c,guide){
  const local=head.matrixWorld.clone().invert();
  const outward=V(0,0,1).transformDirection(head.matrixWorld);
  const sample=head.fringeSurface;
  const rings=c.r.map((v,i)=>{
    const t=i===c.N?1:c.lengths.findIndex(len=>len>=i*c.length/c.N)/200;
    const f=guide.frame(t),offsets=[];
    for(let j=0;j<=6;j++){
      const pt=V(...guide.point(.5*PI+j*PI/6,t)).sub(f.o);
      offsets.push(pt)
    }
    const s=v.clone().applyMatrix4(local);
    return {offsets,room:max(0,min(.029,s.z-limitAt(s,offsets)-.0012))}
  });
  function limitAt(p,offsets){
    let depth=-1;
    for(const a of offsets)depth=max(depth,sample(p.x+a.x,p.y+a.y)-a.z);
    return depth
  }
  const pos=V();
  return function separate(p,i){
    pos.copy(p).applyMatrix4(local);
    if(pos.y>.32||pos.y<-.515||abs(pos.x)>.55)return false;
    const {offsets,room}=rings[i];
    const gap=limitAt(pos,offsets)+room-pos.z;
    if(gap<=0)return false;
    p.addScaledVector(outward,gap);
    return true
  }
}


function makeGuide(o,region){
  const tail=region===8,guide=tail?o.parent:o.guide;
  if(!guide)return null;
  if(guideMap.has(guide))return guideMap.get(guide);
  const path=tail?guide.guidePath:new T.CatmullRomCurve3(Array.from({length:47},(_,i)=>guide.frame(i/46).o.applyMatrix4(guide.matrixWorld)));
  const length=path.getLength(),N=tail?62:clamp(Math.ceil(length*9.25),10,31);
  const r=path.getSpacedPoints(N),first=nextBone;nextBone+=N+1;
  if(nextBone>2048)throw Error('joints');
  const axis=r.slice(1).map((v,i)=>v.clone().sub(r[i]).normalize()),L=r.slice(1).map((v,i)=>v.distanceTo(r[i]));
  const cp=()=>r.map(p=>p.clone()),zero=()=>r.map(()=>V()),anchor=tail?3:clamp(round((guide.temple?.294:guide.fringe?.209:guide.rear?.105:.176)*N),1,N-4);
  const c={temple:guide.temple,fringe:guide.fringe,rear:guide.rear,lengths:path.getLengths(200),rendered:cp(),dir:zero(),first,uid:strands.length,r,L,axis,N,length,anchor,tail,x:cp(),old:cp(),held:zero(),comb:zero(),influence:new Float32Array(N+1),active:false,pinned:false,attention:0,settle:0};
  if(c.fringe&&guide.lockKey!=='Ahoge')c.guard=fringeGuard(c,guide);
  if(guide.lockKey)c.forelock=guide.lockKey;
  if(guide.sleeveSide!==undefined){
    const radius=r.map((point,i)=>{
      let t=0;
      while(t<200&&c.lengths[t]<length*i/N)t++;
      const f=guide.frame(t/200);
      return clamp(.047+.53*max(f.w,f.d),.049,.118)
    });
    c.fall={side:guide.sleeveSide,radius}
  }
  strands.push(c);guideMap.set(guide,c);
  for(let i=0;i<=N;i++){
    const k=12*(first+i);r[i].toArray(boneData,k);r[i].toArray(boneData,k+4);boneData[k+11]=1;
  }
  return c
}
let dragged=null;
function grabChain(part,point,code){
  const tail=part===8;
  let sel=strands[code-20];
  if(!sel||sel.tail!==tail){
    let best=Infinity;
    for(let c of strands)if(c.tail===tail){let {d}=closest(c,point);if(d<best){best=d;sel=c}}
  }
  if(!sel)return;
  dragged={sel,delta:V(),related:[]};
  const a=closest(sel,point),focus=sel.r[round(a.t)];
  for(let c of strands){
    if(c.tail!==tail)continue;
    const {t,d}=closest(c,focus);
    const direct=c===sel;
    if(!direct&&(d>.065||c.pinned||Math.abs(c.r[0].z-sel.r[0].z)>.44))continue;
    // Let a fine bang slide across its neighbours without pulling the whole fringe.
    const transfer=sel.forelock&&c.forelock ? .224 : .34;
    const strength=direct ? 1 : transfer*exp(-d/(sel.forelock ? .013 : .023));
    const j=clamp(direct?a.t:t,c.anchor+1.6,c.N);
    c.active=true;c.pinned=false;c.attention=1;c.settle=0;c.at=j;c.strength=strength;
    dragged.related.push(c);
    const w=tail?max(4.9,9.6-4*j/c.N):max(2,j*.64);
    for(let i=0;i<=c.N;i++){
      c.held[i].subVectors(c.x[i],c.r[i]);
      const inf=tail?exp(-((i-j)**2)/(w*w))*(1-.2*remap(j,c.N+1,i)):
       (i<j?remap(c.anchor,j+.58,i):.33+.67*exp(-((i-j)**2)/(w*w*.44)));
      c.influence[i]=strength*inf*remap(c.anchor-1,tail?12:c.anchor+2.3,i);
    }
  }
}
function dropChain(c,remember=true){
  c.active=c.pinned=false;c.attention=1;c.settle=0;
  for(let i=c.anchor+1;i<=c.N;i++){
    const offset=V().subVectors(c.x[i],c.r[i]);
    if(remember){
      // Friction retains a swept parting. The vertical lift is allowed to fall away.
      const factor=c.tail?.21:c.fringe?.44:c.temple?.62:mix(.68,.48,i/c.N);
      const f=c.comb[i],res=offset.sub(f);
      f.x+=res.x*factor;f.z+=res.z*factor*.68;f.y=f.y*.32+res.y*(c.tail?.067:.019);
      f.clampLength(0,c.tail?.167:clamp((c.fringe?.139:.29)*c.length,.055,.55)*remap(c.anchor,c.N*.83,i));
    }
    const v=V().subVectors(c.x[i],c.old[i]).clampLength(0,c.tail?.013:.019);
    c.old[i].copy(c.x[i]).addScaledVector(v,-.74);
  }
}
function releaseChain(pin){
  if(!dragged)return;
  for(let c of dragged.related){
    if(pin){
      c.active=false;c.pinned=true;
      for(let i=0;i<=c.N;i++)c.old[i].copy(c.x[i])
    }else dropChain(c,dragged.delta.lengthSq()>.0005);
  }
  dragged=null
}
function brushHome(){
  for(const c of strands)if(!c.tail){
    c.pinned=false;c.active=false;c.attention=1;c.settle=0;
    for(const p of c.comb)p.setScalar(0)
  }
}
function unpinChains(){for(let c of strands)if(c.pinned)dropChain(c,true)}
function resetChains(){
  dragged=null;carryTime=0;hairTime=0;poseWarm=0;lastSkull.copy(poseMatrices[jointMap.Head]);prevLean.setScalar(0);
  for(let c of strands){
    c.active=c.pinned=false;c.attention=c.settle=0;
    for(let i=0;i<=c.N;i++){c.comb[i].setScalar(0);c.x[i].copy(c.r[i]);c.old[i].copy(c.r[i])}
    writeGuide(c)
  }
  bones.needsUpdate=true
}
const dP=V(),targetP=V(),boneQ=new T.Quaternion(),ta=V(),tb=V();
function ringLink(c,o,j,p){
  if(c.tail||!o.radial)return closest(c,p).t;
  const t=Math.floor(j/o.radial)/o.frames;
  const a=200*(o.binding?mix(...o.binding,t):t);
  const i=Math.min(199,Math.floor(a));
  return min(c.N-.0004,c.N*mix(c.lengths[i],c.lengths[i+1],a-i)/c.lengths[200])
}
function writeGuide(c){
  // Filter the changes in tangent along the lock, then reconstruct at the original segment lengths.
  const {x,r,rendered,dir,axis,L,N,anchor}=c;
  const width=c.tail?2.17:c.fringe?1.16:1.255;
  for(let i=0;i<N;i++){
    dir[i].subVectors(x[i+1],x[i]).normalize().sub(axis[i]);
  }
  rendered[0].copy(r[0]);
  for(let i=0;i<N;i++){
    if(i<anchor){rendered[i+1].copy(r[i+1]);continue}
    dP.setScalar(0);let sum=0;
    for(let j=max(0,i-5);j<=min(N-1,i+5);j++){
      const w=exp(-.5*((j-i)/width)**2);
      dP.addScaledVector(dir[j],w);sum+=w
    }
    dP.multiplyScalar(1/sum).add(axis[i]).normalize();
    let b=rendered[i+1].copy(rendered[i]).addScaledVector(dP,L[i]);
    if(c.guard){
      for(let n=0;n<2&&c.guard(b,i+1);n++){
        dP.subVectors(b,rendered[i]).setLength(L[i]);
        b.copy(rendered[i]).add(dP)
      }
    }
    if(c.tail&&b.y<.126){
      dP.y=clamp((.126-rendered[i].y)/L[i],-1,1);
      const scale=sqrt(max(0,1-dP.y*dP.y))/max(.00001,Math.hypot(dP.x,dP.z));
      dP.x*=scale;dP.z*=scale;b.copy(rendered[i]).addScaledVector(dP,L[i]);
    }
  }
  for(let i=0;i<=c.N;i++){
    const j=max(i-1,0),k=min(c.N,i+1),offset=(c.first+i)*12;
    ta.subVectors(c.r[k],c.r[j]).normalize();tb.subVectors(rendered[k],rendered[j]).normalize();
    boneQ.setFromUnitVectors(ta,tb);
    rendered[i].toArray(boneData,offset+4);boneQ.toArray(boneData,offset+8)
  }
}
// Hair is solved in head space. Move the shoulders and chest into the same
// frame before applying contacts. Air and gravity are independent of the view.
const hairContacts=[],lastSkull=new T.Matrix4(),toHead=new T.Matrix4(),skullDiff=new T.Matrix4();
const hairVec=V(),hairDelta=V(),hairDown=V(),prevLean=V(),swept=V(),hairSpring=Q();
let hairTime=0,poseWarm=0;
// A loose lock can slide behind a raised sleeve. Use the deformed rows of
// the two hanging cloth tubes, in head space, not the arm's rest capsule.
// Each row has a cheap broad-phase sphere and a closed polyline for contacts.
const velvetRows=[[],[]],velvetNearest=V(),velvetDir=V(),velvetDiff=V();
function sleeveSurfaces(){
  if(typeof clothPlanes==='undefined')return;
  const live=typeof clothGrip!=='undefined'&&clothGrip;
  if(live)poseWarm=max(poseWarm,1.9);
  for(let side=0;side<2;side++){
    const panel=clothPlanes[side?3:0],rows=velvetRows[side];
    if(!panel)continue;
    for(let j=0;j<=panel.rows;j++){
      const row=rows[j]??={center:V(),points:Array.from({length:panel.width},()=>V()),limit:0};
      const {center,points}=row;
      center.setScalar(0);
      for(let k=0;k<panel.width;k++)center.add(points[k].copy(panel.x[j*panel.width+k]).applyMatrix4(toHead));
      center.multiplyScalar(1/panel.width);
      let limit=0;
      for(const q of points)limit=max(limit,q.distanceToSquared(center));
      row.limit=(sqrt(limit)+.144)**2
    }
  }
}
function sweepSleeve(c,i,p){
  const rows=velvetRows[c.fall.side],rad=c.fall.radius[i];
  if(!rows.length||p.y>5.94)return;
  let best=rad*rad;
  for(let j=0;j<rows.length;j++){
    const row=rows[j],points=row.points;
    if(row.center.distanceToSquared(p)>row.limit)continue;
    for(let k=0;k<points.length;k++){
      const a=points[k],b=points[(k+1)%points.length];
      const e=velvetDir.subVectors(b,a),d=velvetDiff.subVectors(p,a);
      d.addScaledVector(e,-clamp(e.dot(d)/max(.000001,e.lengthSq())));
      const d2=d.lengthSq();if(d2>=best)continue;
      best=d2;velvetNearest.copy(d)
    }
  }
  if(best>=rad*rad)return;
  // Preserve the side of the cloth at grazing contact. No impulse along the
  // sleeve is introduced, so the lock can fall freely along a fold.
  const length=sqrt(best);
  if(length<.00001)velvetNearest.set(0,0,-1);
  else velvetNearest.multiplyScalar(1/length);
  p.addScaledVector(velvetNearest,min(.042,rad-length)*.76)
}


function strandColliders(dt){
  const hp=poseMatrices[jointMap.Head];
  toHead.copy(hp).invert();
  skullDiff.copy(toHead).multiply(lastSkull);
  const lean=state[6].pos;
  swept.subVectors(lean,prevLean);prevLean.copy(lean);
  const moving=!lastSkull.equals(hp)||swept.lengthSq()>1.e-9;
  lastSkull.copy(hp);
  if(moving)poseWarm=3;else poseWarm=max(0,poseWarm-dt);
  hairDown.set(0,-1,0).transformDirection(toHead);
  let next=0;
  for(const [name,radius] of [['UpperArm.L',.183],['UpperArm.R',.181],['Forearm.L',.138],['Forearm.R',.14],['Palm.R',.132],['Palm.L',.128],['Neck',.18],['Chest',.306],['UpperChest',.294]]){
    const j=jointMap[name],b=rigBones[j],m=poseMatrices[j];
    let a=hairContacts[next]??={start:V(),dir:V(),last:V(),end:V(),rest:new T.Line3(b.head,b.tail),radius};
    a.last.copy(a.end);a.start.copy(b.head).applyMatrix4(m).applyMatrix4(toHead);
    a.end.copy(b.tail).applyMatrix4(m).applyMatrix4(toHead);
    if(a.last.distanceToSquared(a.end)>1.e-8)poseWarm=3;
    a.dir.subVectors(a.end,a.start);
    a.inv=1/max(.0001,a.dir.lengthSq());next++
  }
  sleeveSurfaces();
  if(!moving)return;
  for(const c of strands){
    if(c.tail||c.pinned||c.active)continue;
    for(let i=c.anchor+1;i<=c.N;i++){
      const w=remap(c.anchor,c.N*.91,i)*(c.fringe?.31:.78);
      const p=c.x[i];
      hairDelta.copy(p).applyMatrix4(skullDiff).sub(p);
      hairDelta.x-=swept.x*(p.y-4.26)*.39;
      hairDelta.z+=swept.z*(p.y-4.26)*.42;
      hairDelta.clampLength(0,.22).multiplyScalar(w);
      p.add(hairDelta);c.old[i].add(hairDelta);
    }
  }
}
function deflect(c,i,p,r){
  if(p.y>6.01)return;
  if(!c.room)c.room=c.r.map(q=>hairContacts.map(a=>min(a.radius,a.rest.closestPointToPoint(q,true,hairVec).distanceTo(q))));
  for(let j=0;j<hairContacts.length;j++){
    const a=hairContacts[j],rad=c.room[i][j];
    const t=clamp(hairVec.subVectors(p,a.start).dot(a.dir)*a.inv);
    hairVec.addScaledVector(a.dir,-t);
    const d=hairVec.lengthSq();
    if(d<rad*rad){
      const push=min(.066,rad-sqrt(d));
      p.addScaledVector(hairVec,push*.84/max(.0001,sqrt(d)));
    }
  }
}
function hairForces(c,i,a,h,drive){
  const v=remap(c.anchor,c.N,i),t=hairTime,w=drive?1-drive:1;
  const phi=c.uid*2.39996,u=c.r[i].x*1.35;
  // A coherent gust crosses the locks. The tips lag behind the roots.
  const l=clamp(.47*c.length,.16,1.34);
  const q=1.68*t-2.54*v+u;
  const gust=1.32*sin(q)+.53*sin(t*3.19+1.4*u-v*3.8)+.558*sin(t*2.73+phi-v*3.26);
  const f=h*h*breeze.value*v*l*w*(c.fringe?1.2:c.temple?2.05:2.52);
  a.x+=gust*f;
  a.z+=f*(.64*cos(q*.73+phi)+.47*sin(3.04*t-v*2));
  const gravity=h*h*v*w*(c.fringe?4:14);
  a.x+=gravity*hairDown.x;a.z+=gravity*hairDown.z;
  a.y+=gravity*(hairDown.y+1)
}

function collide(c,i){
  const p=c.x[i],r=c.r[i],u=i/c.N;
  if(c.tail){
    const radius=.14+.337*(1-remap(.16,.98,u))+.031*bell((u-.85)/.094);
    p.y=max(p.y,radius);
    // The tail curves around the outside of the train. Prevent dragging through it.
    const size=.607+.57*(1-remap(.18,3.28,p.y));
    const inner=Math.hypot(r.x-.09,r.z+.051),d=Math.hypot(p.x-.09,p.z+.051);
    const safe=min(inner,size+radius-.023);
    if(u>.09&&d<safe){p.x=.09+(p.x-.09)*safe/max(.001,d);p.z=-.051+(p.z+.051)*safe/max(.001,d)}
    return
  }
  if(c.guard)c.guard(p,i);
  deflect(c,i,p,r);
  if(c.fall)sweepSleeve(c,i,p);
  if(p.y>5.87){
    dP.set(p.x-head.position.x,(p.y-head.position.y)*.822,p.z-head.position.z+.024);
    const safe=min(.427,Math.hypot(r.x-head.position.x,(r.y-head.position.y)*.822,r.z-head.position.z+.024));
    if(dP.lengthSq()<safe*safe){
      dP.setLength(safe);p.set(dP.x+head.position.x,dP.y/.822+head.position.y,dP.z+head.position.z-.024)
    }
  }else if(p.y>3.05){
    const w=.402+.125*bell((p.y-5.51)/.348)+.15*bell((p.y-3.84)/.63);
    const center=.044-.148*bell((p.y-4.995)/.596);
    dP.set(p.x-center,0,p.z*1.33);
    const safe=min(w,Math.hypot(r.x-center,r.z*1.33));
    if(dP.lengthSq()<safe*safe){dP.setLength(safe);p.x=center+dP.x;p.z=dP.z/1.33}
  }
}
const tailIntent={pulse:0,wave:0};
function solveGuide(c,h){
  const {tail,x,old,N,anchor,r,L,active}=c;
  const pull=active?dragged.delta:null;
  const mag=active?pull.length():0;
  if(!active){c.attention*=Math.exp(-h*(tail?1.48:2.56));c.settle+=h}
  const omega=tail?4.74:clamp((c.fringe?10.9:8.02)/Math.sqrt(c.length),4.77,15.33);
  const g=tail?2.61:12.92;
  const side=Math.sign(r[Math.ceil(N/2)].x+.05)||1;
  for(let i=anchor+1;i<=N;i++){
    const u=i/N,a=x[i],b=old[i],strength=c.influence[i];
    const drive=active?strength:0;
    const rate=active?mix(omega,tail?37:48,Math.sqrt(drive)):omega*(1.19-.41*u);
    const drag=active?rate*1.67:rate*(tail?1.31:1.18)+.48;
    const vel=exp(-drag*h),k=h*h*rate*rate;
    dP.subVectors(a,b).multiplyScalar(vel);
    b.copy(a);targetP.copy(r[i]);
    if(active){
      targetP.add(c.held[i]).addScaledVector(pull,strength);
      if(!tail){
        const arch=clamp(pull.y,0,.87)*strength*sin(PI*clamp(i/(c.at+.001)));
        targetP.x+=arch*side*.48;
        targetP.z+=strength*min(.198,mag*.296)*(r[i].z>0?1:-1);
      }
    }else{
      targetP.add(c.comb[i]);
      if(tail&&!c.pinned){
        const {pulse,wave}=tailIntent;
        const end=remap(.718,1,u),curl=remap(.845,1,u);
        targetP.x+=pulse*(.148*bell((u-.31)/.139)-.172*end)+wave*.079*end;
        targetP.y+=pulse*(.064*bell((u-.27)/.131)+.317*curl)+wave*.079*curl;
        targetP.z+=(pulse*.156+wave*.058)*end
      }
    }
    const lift=max(0,a.y-r[i].y);
    const mass=active?(1-drive)*min(mag,1)*.24:c.attention;
    a.add(dP).lerp(targetP,k);
    a.y-=g*h*h*mass*clamp(lift*4+.07)*remap(anchor,N*.71,i);
    if(!tail)hairForces(c,i,a,h,drive);
    // Rest-curvature constraint, stronger along the thick part of the tail.
    const bend=(tail?.087:.023)*(1-.58*u)*(1-.58*drive);
    if(i<N){
      const x0=x[i-1],x1=x[i+1],r0=r[i-1],r1=r[i+1],q=r[i];
      a.x+=bend*((x0.x-r0.x)+(x1.x-r1.x)-2*(a.x-q.x));
      a.y+=bend*((x0.y-r0.y)+(x1.y-r1.y)-2*(a.y-q.y));
      a.z+=bend*((x0.z-r0.z)+(x1.z-r1.z)-2*(a.z-q.z));
    }
    collide(c,i);
  }
  // Symmetric distance projections followed by inextensible forward kinematics.
  for(let j=0;j<(tail?10:6);j++){
    const back=j%2===0;
    for(let pi=anchor;pi<N;pi++){
      const i=back?N-1-pi+anchor:pi;
      const a=x[i],b=x[i+1];
      dP.subVectors(b,a);const d=dP.length();
      dP.multiplyScalar((d-L[i])/max(.00001,d));
      const f=i===anchor?0:.5;
      if(f)a.addScaledVector(dP,f);
      b.addScaledVector(dP,f-1)
    }
  }
  if(tail&&active&&c.at>5){
    // First solve the reach from the fixed sacrum to the selected vertebra.
    const j=round(c.at),w=remap(anchor+1,12,j);
    targetP.copy(r[j]).add(c.held[j]).addScaledVector(pull,w);
    const graspPos=x[j].clone().lerp(targetP,.125);
    const saved=x[j].clone();
    for(let pass=0;pass<7;pass++){
      x[j].copy(graspPos);
      for(let i=j-1;i>anchor;i--){
        dP.subVectors(x[i],x[i+1]).setLength(L[i]);
        x[i].copy(x[i+1]).add(dP)
      }
      for(let i=anchor+1;i<=j;i++){
        collide(c,i);
        dP.subVectors(x[i],x[i-1]).normalize();
        if(dP.dot(c.axis[i-1])<.82)dP.lerp(c.axis[i-1],.23).normalize();
        x[i].copy(x[i-1]).addScaledVector(dP,L[i-1])
      }
    }
    dP.subVectors(x[j],saved);
    for(let i=j+1;i<=N;i++)x[i].addScaledVector(dP,exp(-.5*((i-j)/4)**2))
  }
  for(let i=anchor;i<N;i++){
    const a=x[i],b=x[i+1];
    collide(c,i+1);
    dP.subVectors(b,a).normalize();
    const angle=tail?.54:c.fringe?.69:mix(.68,1.29,remap(anchor,N*.85,i));
    const dot=dP.dot(c.axis[i]);
    if(dot<cos(angle)){
      dP.addScaledVector(c.axis[i],-dot).setLength(sin(angle)).addScaledVector(c.axis[i],cos(angle)).normalize()
    }
    b.copy(a).addScaledVector(dP,L[i]);
  }
}
let carryTime=0;
function simulate(dt){
  let dirty=false;
  carryTime+=dt;const n=Math.floor(carryTime*120+1e-9);carryTime-=n/120;
  if(!n)return;
  strandColliders(n/120);hairTime+=n/120;
  for(let c of strands){
    if(c.tail&&(tailIntent.pulse||tailIntent.wave))c.attention=max(.15,c.attention);
    if(c.pinned||(!c.active&&c.attention<.00001&&(c.tail||(!poseWarm&&breeze.value<.0001))))continue;
    if(!c.tail&&breeze.value>=.0001)c.attention=max(c.attention,.072);
    for(let j=0;j<n;j++)solveGuide(c,1/120);
    writeGuide(c);dirty=true
  }
  if(dirty)bones.needsUpdate=true
}
