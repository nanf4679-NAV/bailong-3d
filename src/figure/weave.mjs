// Cloth in posed character space. The six panels have separate warp, weft,
// bias and bending links. Embroidery and piping share the surface coordinates.
const clothPlanes=[],fabricW=32,fabricH=192;
const fabricPixels=new Float32Array(fabricW*fabricH*8);
const fabricMap=new T.DataTexture(fabricPixels,fabricW,fabricH*2,T.RGBAFormat,T.FloatType);
fabricMap.needsUpdate=true;
const wA=V(),wB=V(),wC=V(),wD=V(),wQ=Q(),wI=Q();
function makeFabric(chart,bone){
  if(chart.sim)return chart.sim;
  const {s,k,fn}=chart,loop=k===0,cols=loop?20:9,rows=loop?25:14;
  const width=cols+Number(!loop),id=(s<0?0:3)+k,n=width*(rows+1);
  const ix=(u,v)=>v*width+(loop?(u+cols)%cols:clamp(u,0,cols));
  const cloth=chart.sim={id,k,s,bone,width,rows,cols,loop,ix,n,top:id*32,chart,hold:false};
  clothPlanes[id]=cloth;
  const rest=[],mass=new Float32Array(n),links=[],weight=new Float32Array(n),uv=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<width;i++){
    const v=j/rows,u=i/cols;
    rest.push(V(...fn(u,v)));
    mass[ix(i,j)]=j?mix(.24,1,remap(0,.22,v))*(j===rows?.78:1):0;
    uv.push([u,v]);
  }
  function edge(i,j,stiff){
    const a=mass[i]+mass[j];if(!a)return;
    links.push(i,j,rest[i].distanceTo(rest[j]),mass[i]*stiff/a,mass[j]*stiff/a);
  }
  for(let j=0;j<=rows;j++)for(let i=0;i<width;i++){
    const a=ix(i,j);
    if(i<cols)edge(a,ix(i+1,j),.81);
    if(j<rows){
      edge(a,ix(i,j+1),.94);
      if(i<cols){
        edge(a,ix(i+1,j+1),.32);
        edge(ix(i+1,j),ix(i,j+1),.32)
      }
    }
    if(i+2<width||loop)edge(a,ix(i+2,j),.132);
    if(j+2<=rows)edge(a,ix(i,j+2),.184)
  }
  const cp=()=>rest.map(p=>p.clone()),zero=()=>rest.map(()=>V());
  const center=V();for(let i=0;i<width;i++)center.add(rest[i]);center.divideScalar(width);
  Object.assign(cloth,{center,uv,rest,links:new Float64Array(links),mass,weight,x:cp(),old:cp(),goal:cp(),bind:cp(),smooth:zero(),held:zero(),
   previous:new T.Matrix4(),m:new T.Matrix4(),q:Q(),spin:Q(),base:V(),armRoom:new Float32Array(n),inner:new Float32Array(n)});
  // Use the authored dense grid as the binding surface for the embroidery.
  const buckets=cloth.buckets=new Map(),pos=chart.base.geometry.attributes.position;
  const key=(x,y,z)=>x*1048576+y*1024+z;
  const cell=x=>Math.floor(x*23);
  const dense=cloth.dense=[];
  for(let i=0;i<pos.count;i++){
    const p=V().fromBufferAttribute(pos,i);dense.push(p);
    const b=key(cell(p.x),cell(p.y),cell(p.z));
    if(!buckets.has(b))buckets.set(b,[]);
    buckets.get(b).push(i)
  }
  const stride=chart.U+Number(!loop);
  cloth.bindPoint=(o,j,p,dst,index)=>{
    let a=j;
    if(o!==chart.base){
      const x=cell(p.x),y=cell(p.y),z=cell(p.z);
      let best=Infinity;
      for(let r=1;r<=3&&best===Infinity;r+=2){
        for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++)for(let dz=-r;dz<=r;dz++){
          const pool=buckets.get(key(x+dx,y+dy,z+dz));if(!pool)continue;
          for(let h of pool){const dd=p.distanceToSquared(dense[h]);if(dd<best){a=h;best=dd}}
        }
      }
      if(best===Infinity){for(let h=0;h<dense.length;h++){const dd=p.distanceToSquared(dense[h]);if(dd<best){best=dd;a=h}}}
    }
    dst[index]=cols*(a%stride)/chart.U;
    dst[index+1]=cloth.top+rows*Math.floor(a/stride)/chart.VV;
  };
  return cloth
}
function fabricStart(){
  for(const c of clothPlanes){
    c.buckets.clear();c.dense.length=0;
    c.bindPoint=null;c.chart=null;
    for(let i=0;i<c.n;i++){
      const p=c.rest[i],x=p.x+.022,z=p.z-.027;
      c.inner[i]=min(Math.hypot(x,z),.389+.267*(1-remap(2.2,4.7,p.y)));
      const elbow=rigBones[jointMap[c.s>0?'Forearm.L':'Forearm.R']];
      const near=new T.Line3(elbow.head,elbow.tail).closestPointToPoint(p,true,V());
      c.armRoom[i]=min(near.distanceTo(p),.118)
    }
    paintFabric(c)
  }
}
let clothGrip=null,clothTime=0,clothLeft=0;
function pickFabric(part,point,code){
  let best=Infinity,c,focus;
  for(const a of clothPlanes){
    if(a.s!==(part===4?1:-1)||(code>=113&&code<=118&&code-113!==a.id))continue;
    for(let i=0;i<a.n;i++){
      const d=a.rest[i].distanceToSquared(point);
      if(d<best){best=d;c=a;focus=i}
    }
  }
  if(!c)return;
  const [u,v]=c.uv[focus];
  const h=max(v,c.loop?.16:.184);
  c.hold=false;
  for(let i=0;i<c.n;i++){
    const [x,y]=c.uv[i],d=abs(x-u),arc=c.loop?min(d,1-d):d;
    const near=bell(arc/(c.loop?.207:.47),(y-h)/(c.loop?.162:.238));
    const spread=bell(arc/(c.loop?.42:.98),(y-h)/.344);
    c.weight[i]=(.74*near+.26*spread)*remap(0,.137,y);
    c.held[i].copy(c.x[i]);
  }
  clothGrip={c,focus,delta:V(),aim:V(),v:h};
}
function dropFabric(pin=false){
  if(!clothGrip)return;
  const {c}=clothGrip;c.hold=pin;
  if(pin)c.pinInv=c.m.clone().invert();
  for(let i=0;i<c.n;i++){
    const p=c.x[i],q=c.old[i];
    if(pin)c.held[i].copy(p).applyMatrix4(c.pinInv);
    q.sub(p).clampLength(0,.026).multiplyScalar(pin?0:.71).add(p)
  }
  clothGrip=null
}
function unpinFabric(){for(const c of clothPlanes)c.hold=false}
function resetFabric(){
  clothGrip=null;clothTime=clothLeft=0;
  for(const c of clothPlanes){
    c.hold=false;c.previous.copy(poseMatrices[c.bone]);c.m.copy(c.previous);
    for(let i=0;i<c.n;i++){
      const p=c.bind[i].copy(c.rest[i]).applyMatrix4(c.m);
      c.x[i].copy(p);c.old[i].copy(p);c.goal[i].copy(p);c.weight[i]=0
    }
    paintFabric(c)
  }
  fabricMap.needsUpdate=true
}
const clothTwist=Q(),clothDown=V(0,-1,0),clothPose=Q(),clothPrev=Q();
function fabricFrame(c,t){
  const M=poseMatrices[c.bone];
  c.q.setFromRotationMatrix(M);clothPrev.setFromRotationMatrix(c.previous);
  c.q.copy(clothPrev.slerp(c.q,t));
  wB.setFromMatrixPosition(c.previous).lerp(wA.setFromMatrixPosition(M),t);
  c.m.makeRotationFromQuaternion(c.q).setPosition(wB);
  c.base.copy(c.center).applyMatrix4(c.m);
  // Hang below the new attachment instead of rotating the hem with the arm.
  const down=wA.copy(clothDown).applyQuaternion(c.q);
  const correction=clothTwist.setFromUnitVectors(down,clothDown);
  clothPose.copy(wI).slerp(correction,.94).multiply(c.q);
  for(let j=0;j<=c.rows;j++){
    const v=j/c.rows;
    c.spin.copy(c.q).slerp(clothPose,remap(0,c.loop?.51:.61,v));
    for(let i=j*c.width;i<(j+1)*c.width;i++){
      c.bind[i].copy(c.rest[i]).applyMatrix4(c.m);
      c.goal[i].subVectors(c.rest[i],c.center).applyQuaternion(c.spin).add(c.base)
    }
  }
}
function fabricStep(c,dt,phase){
  const {width,rows,n,x,old,links,goal,weight,held,loop,rest}=c;
  fabricFrame(c,phase);
  const grip=clothGrip?.c===c?clothGrip:null;
  const air=breeze.value,side=c.s,t=clothTime;
  if(grip)grip.aim.lerp(grip.delta,1-exp(-35*dt));
  const fore=jointMap[side>0?'Forearm.L':'Forearm.R'],bone=rigBones[fore];
  const A=wA.copy(bone.head).applyMatrix4(poseMatrices[fore]),B=wB.copy(bone.tail).applyMatrix4(poseMatrices[fore]).sub(A);
  const inv=1/max(.001,B.lengthSq());
  const motion=state[6];
  const lagX=motion.pos.x-motion.trail.x,lagZ=motion.pos.z-motion.trail.z;
  for(let j=0;j<=rows;j++){
    const v=j/rows,g=remap(0,.43,v),drag=exp(-dt*(4.2+2.41*(1-v)+Number(!loop)));
    const rate=(loop?4.35:5.89)+8.2*(1-g),stiff=dt*dt*rate*rate;
    const sw=air*g*(.4+.6*v);
    const force=1.021*sin(1.94*t-4.13*v+.64*side)+.493*sin(3.47*t+3.82*v+c.id);
    for(let i=j*width;i<(j+1)*width;i++){
      const p=x[i],q=old[i],a=goal[i];
      if(!j){p.copy(a);q.copy(p);continue}
      if(c.hold){p.copy(held[i]).applyMatrix4(c.m);q.copy(p);continue}
      const u=c.uv[i][0];
      wC.subVectors(p,q).multiplyScalar(drag).clampLength(0,.078);
      q.copy(p);
      const lift=max(0,p.y-a.y);
      p.add(wC).lerp(a,stiff);
      p.y-=dt*dt*(9.5*min(1,lift*5)+.97*min(1,abs(p.x-a.x)*3))*g;
      p.x+=dt*dt*(sw*(force+.46*sin(t*2.81+u*TAU-v*3.4))-74*g*lagX);
      p.z+=dt*dt*(sw*(.68*cos(2.37*t-u*TAU+3*v)+.54*sin(1.48*t+side))-57*g*lagZ);
      if(grip&&weight[i]>.001){
        wD.copy(held[i]).add(grip.aim);
        // A lifted handful buckles along a bias fold instead of telescoping.
        wD.z+=min(.23,max(0,grip.aim.y)*.46)*sin(PI*min(1,v/grip.v));
        p.lerp(wD,(.017+.122*weight[i]**3)*weight[i])
      }
    }
  }
  if(c.hold)return;
  // Restore the fold curvature after a corner rolls up. Use the change in
  // adjacent tangents, so a rigid translation or a swing is left intact.
  for(let i=0;i<n;i++)c.smooth[i].subVectors(x[i],goal[i]);
  for(let j=1;j<=rows;j++)for(let u=0;u<width;u++){
    const i=width*j+u,before=c.smooth[i-width],here=c.smooth[i];
    const after=c.smooth[j===rows?i:i+width];
    wC.copy(before).add(after).addScaledVector(here,-2);
    wD.copy(c.smooth[c.ix(u-1,j)]).add(c.smooth[c.ix(u+1,j)]).addScaledVector(here,-2);
    const flex=grip?.012:.036;
    x[i].addScaledVector(wC,flex).addScaledVector(wD,flex*.53);
  }
  for(let iteration=0;iteration<6;iteration++){
    const rev=(iteration&1)!==0;
    for(let l=rev?links.length-5:0;l>=0&&l<links.length;l+=rev?-5:5){
      const a=x[links[l]],b=x[links[l+1]],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
      const dl=1-links[l+2]/max(1e-7,sqrt(dx*dx+dy*dy+dz*dz));
      const sa=dl*links[l+3],sb=dl*links[l+4];
      a.x+=dx*sa;a.y+=dy*sa;a.z+=dz*sa;b.x-=dx*sb;b.y-=dy*sb;b.z-=dz*sb
    }
    if(iteration!==2&&iteration!==5)continue;
    for(let i=width;i<n;i++){
      const p=x[i],r=rest[i];
      const free=remap(.02,.265,c.uv[i][1]);
      if(p.y<4.96){
        const dx=p.x+.022,dz=p.z-.027,dist=sqrt(dx*dx+dz*dz);
        const inner=min(c.inner[i],.39+.29*(1-remap(2.18,4.66,p.y)));
        if(dist<inner){
          const h=free*(inner-dist)/max(dist,.001);p.x+=dx*h;p.z+=dz*h
        }
      }
      if(r.y>4.42){
        const m=clamp(wC.subVectors(p,A).dot(B)*inv);
        wC.addScaledVector(B,-m);
        const d=wC.length(),safe=c.armRoom[i];
        if(d<safe)p.addScaledVector(wC,(safe-d)/max(.0001,d)*.74)
      }
      p.y=max(.084,p.y)
    }
  }
}
function paintFabric(c){
  const {width,n,x,bind,ix,smooth,rows,cols,loop}=c;
  for(let j=0;j<=rows;j++)for(let u=0;u<width;u++){
    const i=ix(u,j),p=smooth[i].subVectors(x[i],bind[i]);
    if(j){
      p.multiplyScalar(.58);
      for(const k of [ix(u-1,j),ix(u+1,j),ix(u,j-1),ix(u,min(rows,j+1))]){
        p.addScaledVector(wC.subVectors(x[k],bind[k]),.105)
      }
    }
  }
  for(let j=0;j<=rows;j++)for(let u=0;u<=cols;u++){
    const i=ix(u,j),off=((c.top+j)*fabricW+u)*4;
    smooth[i].toArray(fabricPixels,off);
    const r=ix(u,min(j+1,rows)),l=ix(u,max(0,j-1)),a=ix(u+1,j),b=ix(u-1,j);
    wA.subVectors(bind[r],bind[l]);wB.subVectors(bind[a],bind[b]);
    wC.crossVectors(wA,wB).normalize();
    wA.add(smooth[r]).sub(smooth[l]);wB.add(smooth[a]).sub(smooth[b]);
    wD.crossVectors(wA,wB).normalize();
    wQ.setFromUnitVectors(wC,wD);
    if(wQ.w<.39)wQ.slerp(wI,.35);
    wQ.toArray(fabricPixels,off+fabricW*fabricH*4)
  }
}
function advanceFabric(dt){
  clothLeft+=dt;const steps=Math.floor(clothLeft*90+1e-7);
  if(!steps)return;
  clothLeft-=steps/90;
  for(let n=0;n<steps;n++){
    clothTime+=1/90;
    for(let c of clothPlanes)fabricStep(c,1/90,(n+1)/steps)
  }
  for(let c of clothPlanes){c.previous.copy(poseMatrices[c.bone]);paintFabric(c)}
  fabricMap.needsUpdate=true
}
