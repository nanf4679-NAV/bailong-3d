// Coarse fibres interact in head space. Keep the guide's rest curvature,
// length and artist-defined layering. All correction distances are scene units.
const Flow13=(()=>{
 let pairs=null,hp=null,elapsed=0;
 const d=V(),tmp=V(),rel=V(),axis=V(),err=V(),norm=V(),dv=V();
 const sockets=[];
 function part(p){
   const q=p.clone().applyMatrix4(hp);
   const back=1-ramp3(.033,.178,q.z),t=ramp3(.29,.428,abs(q.x))*bell((q.y+.125)/.21);
   // Separate front and rear tresses round the pinna at rest.
   if(t>.0001&&q.z>-.38){
      const near=ramp3(-.38,-.063,q.z);
      q.z+=t*near*(.068-.212*back);
      q.x-=Math.sign(q.x)*.052*t*near*(1-back);
      p.copy(q).applyMatrix4(head.matrixWorld)
   }
   return p
 }
 function bind(source){
   hp=head.matrixWorld.clone().invert();
   for(const side of [-1,1]){
     const a=V(.34*side,-.139,.073).applyMatrix4(head.matrixWorld),b=V(.595*side,-.099,.067).applyMatrix4(head.matrixWorld);
     sockets.push({a,dir:b.sub(a),iv:1/b.lengthSq()})
   }
   const point=V(),inv=new T.Matrix4();
   for(const key of ['Silvery_hair','Cascades']){
     source.getObjectByName(key)?.traverse(o=>{
       if(!o.isMesh||(!o.guide&&o.parent.name!=='Hair_base')||o.guide?.fringe)return;
       const g=o.geometry,p=g.attributes.position;
       inv.copy(o.matrixWorld).invert();
       for(let j=0;j<p.count;j++){
          point.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);
          if(point.y<5.805||point.y>6.91)continue;
          part(point).applyMatrix4(inv);p.setXYZ(j,point.x,point.y,point.z)
       }
       g.computeVertexNormals()
     })
   }
 }
 function guard(c,i,p){
   if(p.y<5.92||p.y>6.67)return;
   for(const a of sockets){
     rel.subVectors(p,a.a);
     const t=clamp(rel.dot(a.dir)*a.iv);
     rel.addScaledVector(a.dir,-t);
     const safe=.095-.059*t+(c.fringe?.011:.024),dist=rel.lengthSq();
     if(dist<safe*safe){
       if(dist<1e-10)rel.set(0,0,c.fringe?1:-1);
       rel.setLength(safe-Math.sqrt(dist));p.add(rel);
     }
   }
 }
 function prep(){
   pairs=[];
   const h=strands.filter(c=>!c.tail);
   for(const a of h){
     const thick=a.fringe?.029:a.temple?.048:.074;
     a.wake=0;a.aero=0;a.thick=thick;
     a.air=Array.from(a.r,()=>V());
   }
   // Closest adjacent strands at each sampled station. Rest clearance caps
   // contact so interleaved painted locks never push the haircut apart.
   for(let k=0;k<h.length;k++)for(let l=k+1;l<h.length;l++){
     const a=h[k],b=h[l];
     if(a.fringe!==b.fringe&&Math.abs(a.r[0].z-b.r[0].z)>.51)continue;
     let last=-1;
     for(let i=a.anchor+1;i<=a.N;i+=2){
       let f=-1,r=.226*.226;
       for(let j=b.anchor+1;j<=b.N;j++){
         const s=a.r[i].distanceToSquared(b.r[j]);
         if(s<r){f=j;r=s}
       }
       if(f<0||f===last||r<.0001)continue;
       last=f;
       const u=.5*(i/a.N+f/b.N);
       const radius=Math.min(Math.sqrt(r)*.85,(a.thick+b.thick)*(1-.47*u*u));
       pairs.push({a,b,i,j:f,radius,span:radius+.084,tip:u})
     }
   }
 }
 function interact(){
   for(const {a,b,i,j,radius,span,tip} of pairs){
     if((!a.flow&&!b.flow)||a.pinned&&b.pinned)continue;
     const x=a.x[i],y=b.x[j]; d.subVectors(x,y);
     const dd=d.lengthSq();if(dd>=span*span||dd<1e-11)continue;
     const len=Math.sqrt(dd);d.multiplyScalar(1/len);
     const ma=a.pinned||a.active?0:b.active||b.pinned?1:.5;
     const mb=b.pinned||b.active?0:a.active||a.pinned?1:.5;
     if(len<radius){
       const push=Math.min(.008,.235*(radius-len));
       x.addScaledVector(d,push*ma);y.addScaledVector(d,-push*mb);
       a.old[i].addScaledVector(d,push*ma*.94);b.old[j].addScaledVector(d,-push*mb*.94)
     }
     const friction=(1-ramp3(radius*.61,span,len))*(.068-.031*tip);
     dv.subVectors(x,a.old[i]).sub(y).add(b.old[j]);
     dv.addScaledVector(d,-Math.max(0,d.dot(dv))).clampLength(0,.015);
     a.old[i].addScaledVector(dv,ma*friction);b.old[j].addScaledVector(dv,-mb*friction);
     if(a.active&&!b.pinned)b.attention=Math.max(b.attention,.087);
     if(b.active&&!a.pinned)a.attention=Math.max(a.attention,.087)
   }
 }
 function step(n){
   if(!pairs)prep();
   let dirty=false;
   for(const c of strands){
     if(c.tail&&(tailIntent.pulse||tailIntent.wave||silkLift.value.y||silkW.value.z))c.attention=max(.15,c.attention);
     if(!c.tail&&(breeze.value>=.0001||Loom.wind>.01))c.attention=max(c.attention,.072);
     c.flow=!c.pinned&&(c.active||c.attention>.00001||!c.tail&&(poseWarm||c.settle<20));
     if(!c.tail&&!c.flow&&!c.pinned&&c.comb[c.N].lengthSq()>1e-6)c.flow=true
   }
   for(let k=0;k<n;k++){
     elapsed+=1/120;
     // An explicit comb reset rethreads the guide from its root, smoothly
     // leaving a sleeve even if the player pulled it to the opposite side.
     for(const c of strands)if(c.home>0&&!c.tail){
       if(c.active||c.pinned){c.home=0;continue}
       c.home=max(0,c.home-1/120);
       for(let i=c.anchor+1;i<=c.N;i++){
         const k=ramp3(.91,.64,c.home+.13*i/c.N)*ramp3(0,.24,c.home);
         c.x[i].lerp(c.r[i],k*.163);
         c.old[i].lerp(c.r[i],k*.163);
       }
     }
     interact();
     for(const c of strands)if(c.flow)solveGuide(c,1/120)
   }
   for(const c of strands)if(c.flow){writeGuide(c);dirty=true}
   if(dirty)bones.needsUpdate=true
 }
 function wind(c,i,p,h,drag){
   const t=elapsed,u=remap(c.anchor,c.N,i),phi=.62*c.r[i].x+.44*c.r[i].z;
   const ang=Loom.conf.angle*.0174533,force=(breeze.value+Loom.wind*.76)*(1-drag);
   const weight=clamp(c.length*.472,.24,1.37);
   const lag=u*(c.fringe?.46:c.temple?1.21:1.57);
   const ripple=(Math.sin(3.32*t+phi-4.9*lag)+.38*cos(6.19*t+phi*2-7.05*lag+.77*c.uid));
   const tip=Math.sin(8.66*t-6.77*lag+2.399*c.uid)*u*u;
   const gust=(ripple+.54*tip)*weight*u*force*(c.fringe?1.47:c.temple?3.8:5.7);
   const vel=c.air[i],a=c.x[i];
   tmp.set(cos(ang)*gust,.26*tip*gust,sin(ang)*gust);
   vel.lerp(tmp,1-exp(-h*(15.7-6.1*u)));
   p.addScaledVector(vel,h*h);
   // Drag opposite transverse velocity at lifted tips; avoid an elastic snap on release.
   if(!c.active&&c.attention>.04){
     const v=tmp.subVectors(a,c.old[i]);
     v.addScaledVector(c.axis[i-1],-v.dot(c.axis[i-1]));
     p.addScaledVector(v,-min(.125,h*(.24+32*v.length())*c.attention));
   }
 }
 function reset(){elapsed=0;for(const c of strands){c.home=0;if(c.air)for(const a of c.air)a.setScalar(0)}}
 return {part,bind,guard,step,wind,reset,get contacts(){return pairs?.length||0}}
})();
