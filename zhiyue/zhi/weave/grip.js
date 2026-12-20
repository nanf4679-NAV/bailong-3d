 // Handles are local patches, not a transform on the panel. A held point
 // moves with its attachment while the free side keeps folding.
 const faults=[],undoPile=[],redoPile=[];
 let lastZone=1,lastPin=null,lastTension=0;
 const wrap=(d,c)=>c.loop?d-Math.round(d):d;
 function atUV(c,u,v){
   const i=u*c.cols,j=v*c.rows,x=Math.floor(i),y=Math.floor(j);
   const a=c.x[c.ix(x,y)],b=c.x[c.ix(x+1,y)],p=c.x[c.ix(x,y+1)],q=c.x[c.ix(x+1,y+1)];
   return a.clone().lerp(b,i-x).lerp(xa1.copy(p).lerp(q,i-x),j-y)
 }
 function fabricCoords(zone,u,v){return atUV(panels[zone],u,v)}
 let nearestKnit=8;
 function layerKnit(front=nearestKnit){
    if(front===8||front===9)nearestKnit=front;
    for(const {shell,id,display,rear} of depthShells){
       shell.visible=!!(conf.sock&&(id===14?conf.cut>0&&
          (panels[8].hasTear||panels[9].hasTear):!conf.cut&&panels[id-4].hasTear));
       if(rear){
          rear.visible=shell.visible;
          display.material.uniforms.wKnitSide.value=rear.visible?nearestKnit:0;
          rear.material.uniforms.wKnitSide.value=17-nearestKnit
       }
       const near=id===14||id===nearestKnit+4;
       display.renderOrder=near?1.4:1;
       shell.renderOrder=display.renderOrder-.1;
    }
 }
 function begin(zone,u,v){
    if(active)release(false);
    const c=panels[zone];if(!c||c.sock&&!conf.sock)return;
    if(c.sock)layerKnit(zone);
    lastZone=zone;c.relax=null;
    const anchor=c.train?.217:c.sock?conf.cut?.059:.028:.079;
    const u0=clamp(u),gapToRing=zone===8&&conf.look<5?cuffGap(u0,v):10;
    const cap=zone===8&&conf.look<5?.853:c.sock?.94:1;
    const v0=clamp(v+(gapToRing<0?1:-1)*max(0,.167-abs(gapToRing))/2.5,anchor,cap);
    const i0=c.ix(round(u0*c.cols),round(v0*c.rows));
    const q=atUV(c,u0,v0),leg=c.sock,arm=c.sleeve,cur=conf.mats[c.slot];
    const gap=leg?.131:c.train?.284:c.loop?.215:.157;
    const co=c.train?mix(3.34,7.7,v0):arm?(c.loop?mix(.89,2.7,v0):.76):1.04;
    const vd=leg?.244:arm?.359:.525;
    const near=[],drag=[],recall=c.pin;
    if(c.pin&&lastPin===c)lastPin=null;
    c.pin=null;c.hold=false;
    let best=10,main=-1;
    for(let i=0;i<c.n;i++){
       let [x,y]=c.uv[i];
       const s=wrap(x-u0,c)*co,t=(y-v0)*c.span;
       const d=s*s/(gap*gap)+t*t/(vd*vd);
       if(zone===8&&conf.look<5&&gapToRing*cuffGap(x,y)<0){c.weight[i]=0;continue}
       const w=(.846*exp(-d*1.22)+.154*exp(-d*.27))*c.mass[i];
       c.weight[i]=w;c.held[i].subVectors(c.x[i],c.goal[i]);
       if(w>.001){
         near.push(i);drag.push([s,t]);if(d<best&&c.mass[i]>.12){best=d;main=i}
       }
    }
    if(main<0&&leg&&!conf.cut&&v<.076)main=i0;
    if(main<0)return;
    c.weight[main]=max(c.weight[main],.94);
    const path=leg?min(.743,.165+1.54*max(0,abs(gapToRing)-.092)):arm?min(1.89,.69+2.7*v0):min(1.726,.82+1.69*(v0-.216));
    const load=leg?.712:c.train?1.68:arm&&c.loop?1.97:1.47;
    const pin=active={c,zone,u:u0,v:v0,clickV:v,q,main,near,drag,aim:V(),target:V(),raw:V(),start:q.clone(),hand:q.clone(),gap,vd,co,velocity:0,path,
      tension:0,force:0,peak:0,energy:0,t:0,holdTime:0,burst:0,dropped:false,used:false,press:0,dx:0,dy:0,
      stretch:0,reach:load*(.719+.535*cur.elastic*.01+.46*cur.den*.01),pinned:false,dist:0,recall};
    if(c.sock)for(let i=0;i<c.n;i++)c.old[i].copy(c.x[i]);
    values.wTouch.value.set(zone,u0,v0,0);
    hooks.began?.(pin);
    return pin
 }
 function move(delta,toward,dx,dy){
    const p=active;if(!p||p.dropped)return;
    if(p.burst&&p.c.sock&&p.raw.distanceToSquared(delta)>.000016)p.lastSlip=p.t;
    p.raw.copy(delta);p.dist=delta.length();p.used=p.used||p.dist>.014;
    p.dx=dx;p.dy=dy;
    if(!p.used)return;
    if(rolls.move(p))return;
    const c=p.c,elastic=conf.mats[c.slot].elastic*.01;
    let len=p.dist;
    p.target.copy(delta);
    if(c.sock){
      const normal=c.normal[p.main],ft=normal.dot(p.target);
      const rim=conf.cut?0:1-grad(.015,.125,p.clickV);
      // Catch the face of the knit first, then allow its yarns to slide
      // a short distance around the calf under a tangential pull.
      p.target.addScaledVector(normal,max(0,-ft)*1.029);
      p.target.addScaledVector(normal,min(.213,len*.353)*(.91+.18*elastic));
      p.target.addScaledVector(toward,min(.102,len*.188));
      p.target.multiplyScalar(1-.83*rim)
    }else{
      p.target.addScaledVector(toward,min(.211,len*.188));
      if(p.target.y<0&&p.q.y<.65)p.target.y*=.54
    }
    const maxLen=p.path*(.9+.193*elastic);
    len=p.target.length();
    if(len>0)p.target.multiplyScalar(1/Math.pow(1+(len/maxLen)**3.18,1/3.18));
    if(p.escape)p.escape.copy(p.target);
    hooks.drag?.(p)
 }
 function applyPin(c,p,iteration,buffer=null){
    if(!p.used)return;
    const {near,drag,aim,gap,vd,main}=p;
    const pull=aim.length(),h=min(pull,.75),er=conf.mats[c.slot].elastic*.01;
    const w=iteration%2?.486:.72;
    for(let l=0;l<near.length;l++){
       let i=near[l];
       const k=c.weight[i];
       if(k<.008||c.mass[i]<.00001)continue;
       const theta=drag[l][0],u=drag[l][1];
       const w0=c.train||k<.051?0:sin(theta*PI/(gap*.624)+u*1.72)*(.034+.109*er)*h;
       const gather=.094*h*(1-k)*Math.cos(theta*PI/gap);
       xa.copy(c.goal[i]).add(c.held[i]).addScaledVector(aim,.41+.59*k);
       if(!c.sock){
          const sd=c.train?1:c.s;
          xa.z+=(w0+gather)*.78;xa.x+=sd*w0*.43;
          xa.y+=gather*.53-(1-k)*h*.044;
       }
       const d=i===main?(c.sock?.84:c.train?.669:.786):(.01+(c.sock?.61:.53)*k*k)*k;
       const k0=d*min(1,2.91*c.mass[i]);
       if(buffer){
           const idx=i*32;buffer[idx+21]=xa.x;buffer[idx+22]=xa.y;buffer[idx+23]=xa.z;buffer[idx+28]=k0
       }else c.x[i].lerp(xa,w*k0)
    }
 }
 function measure(c,p,dt){
    const {net,x,stress}=c;
    let sum=0,count=0,peak=0;
    const {len,I,J,axis,goalLen,opening}=net;
    for(let k=0;k<len;k++){
       if(axis[k]>1||opening[k]>.59)continue;
       const i=I[k],j=J[k];
       if(p&&c.weight[i]<.003&&c.weight[j]<.003)continue;
       const a=x[i],b=x[j],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
       const strain=clamp(sqrt(dx*dx+dy*dy+dz*dz)/goalLen[k]-1,0,1.2);
       stress[i]=max(stress[i],strain);stress[j]=max(stress[j],strain);
       if(p&&c.weight[i]+c.weight[j]>.273){sum+=strain;count++;peak=max(peak,strain)}
    }
    if(p){p.stretch=mix(p.stretch,count?sum/count:0,.27);p.peak=mix(p.peak,peak,.21)}
 }
 function advanceGrip(p,dt){
    if(!p.used)return;
    if(p.sliding){
       p.hand.copy(atUV(p.c,p.u,p.clickV));lastTension=p.tension;hooks.force?.(p);return
    }
    const c=p.c,i=p.main;
    const delta=xa.subVectors(c.x[i],c.goal[i]).sub(c.held[i]);
    p.hand.copy(c.x[i]);
    const slip=delta.distanceTo(p.raw),travel=delta.length();
    const attr=conf.mats[c.slot];
    const stretch=clamp((p.stretch*.64+.16*p.peak)/(.14+attr.elastic*.00245));
    const reach=p.reach;
    const a=(slip+.415*travel)/reach;
    const force=min(1.32,.432*a+.592*p.dist/reach+stretch*.293);
    p.force=force;
    p.tension=mix(p.tension,clamp(force),1-exp(-dt*25));
    if(force>=1.0)p.holdTime+=dt;else p.holdTime=max(0,p.holdTime-2*dt);
    p.press=min(1,force);
    values.wTug.value.set(p.target.x,p.target.y,p.target.z,p.stretch);
    values.wTouch.value.w=p.tension;lastTension=p.tension;
    damageStep(p,dt);
    hooks.force?.(p);
    // A torn knit can follow a moving finger for a short run. Once the
    // remaining loops slip, no pointer event is needed for it to settle.
    if(c.sock&&p.burst){
       p.tornAt??=p.t;
       if(p.t-(p.lastSlip??p.tornAt)>=.22||p.t-p.tornAt>=.52){
          p.dropped=true;
          release(false)
       }
    }
 }
 function release(pin=false){
    const p=active;if(!p)return;
    const {c}=p;
    active=null;
    if(p.sliding){c.pin=null;c.hold=false;c.release=0;c.relax=null}
    else if(pin&&p.used&&!p.burst){
       c.pin=p;p.pinned=true;c.hold=true;lastPin=c;
       p.aim.copy(p.target);
       values.wKeep.value.set(p.zone,p.u,p.v,1)
    }else{
       c.pin=null;c.hold=false;c.release=2.4;letFall(c,p);
       for(let i=0;i<c.n;i++){
         if(c.weight[i]<.001)continue;
         const a=c.x[i],b=c.old[i];
         xa.subVectors(b,a);clampVec(xa,c.sock?.032:.063);
         b.copy(a).addScaledVector(xa,p.burst?.47:.865);
       }
    }
    values.wTouch.value.set(-1,0,0,0);
    values.wTug.value.set(0,0,0,0);lastTension=0;hooks.ended?.(p)
 }
 function unpin(){
    for(const c of sheets)if(c.pin){letFall(c,c.pin);c.pin=null;c.release=2.6;c.hold=false}
    lastPin=null;values.wKeep.value.set(-1,0,0,0)
 }
 function snapshot(){return faults.map(o=>({...o,trace:cleanTrace(o.trace)}))}
 function remember(){
    undoPile.push(snapshot());if(undoPile.length>24)undoPile.shift();redoPile.length=0
 }
 function changed(){
   values.wCount.value=faults.length;
   for(const c of sheets){
     c.hasTear=false;c.net.opening.fill(0);c.torn.fill(0)
   }
   faults.forEach((f,index)=>{
      const c=panels[f.zone],{net,uv}=c;
      c.hasTear=true;
      const a=values.wCuts.value[2*index],b=values.wCuts.value[2*index+1];
      a.set(f.u,f.v,f.zone,f.tilt);b.set(f.w,f.h,f.seed,f.open);
      values.wPath.value[index].set(f.co,f.span,f.curve,f.skew);
      commitRoute(f,index);
      const ct=cos(f.tilt),st=sin(f.tilt);
      function local(pt){
         const u=wrap(pt[0]-f.u,c)*f.co,v=(pt[1]-f.v)*f.span;
         return [u*ct+v*st,-u*st+v*ct,u]
      }
      const chart=uv.map(local);
      for(let l=0;l<net.len;l++){
         const i=net.I[l],j=net.J[l],a=chart[i],b=chart[j];
         if(c.loop&&abs(a[2]-b[2])>.5*f.co)continue;
         // Intersect each material spring with actual, immutable segments.
         // Linearizing the entire crack over a long diagonal spring made
         // some prior cuts disappear when another tip was added.
         const low=min(a[1],b[1]),high=max(a[1],b[1]);
         if(low>f.h*(1+f.skew)||high<f.h*(f.skew-1))continue;
         const dx=b[0]-a[0],dy=b[1]-a[1];
         let cut=false;
         for(let end=0;end<2&&!cut;end++){
            const list=f.trace[end],sg=end?1:-1;
            const from=end?low:-high,to=end?high:-low;
            if(to<0||list.at(-1)[0]<from)continue;
            for(let k=1;k<list.length;k++){
               const r=list[k-1],t=list[k];
               if(t[0]<from)continue;
               if(r[0]>to)break;
               const x=r[1]-a[0],y=r[0]*sg-a[1];
               const vx=t[1]-r[1],vy=(t[0]-r[0])*sg;
               const det=dx*vy-dy*vx;
               if(abs(det)<1e-13)continue;
               const u=(x*vy-y*vx)/det,v=(x*dy-y*dx)/det;
               if(u>=-1e-7&&u<=1.0000001&&v>=-1e-7&&v<=1.0000001){cut=true;break}
            }
         }
         if(!cut)continue;
         net.opening[l]=1;c.torn[i]=c.torn[j]=1
      }
   });
   layerKnit(active?.zone??faults.find(f=>f.zone>7)?.zone??8);
   hooks.damage?.()
 }
 function roll(redo=false){
    const a=redo?redoPile:undoPile,b=redo?undoPile:redoPile;
    if(!a.length)return false;
    b.push(snapshot());faults.splice(0,faults.length,...a.pop());changed();return true
 }
 function mend(s=-1){
    if(!faults.length)return;
    remember();
    if(s===-1)faults.splice(0);
    else for(let i=faults.length-1;i>=0;i--)if(kind(faults[i].zone)===s)faults.splice(i,1);
    changed()
 }
 function restoreCuts(list){
    const ok=[];
    for(const x of list.slice(0,maxTears)){
       if(!Number.isInteger(x.zone)||x.zone<1||x.zone>9||!['u','v','h','w','tilt','seed'].every(k=>Number.isFinite(x[k])))continue;
       ok.push(decodeFault(x))
    }
    remember();faults.splice(0,faults.length,...ok);changed()
 }
 // Use the neutral bind for fitting only. Anatomical A pose matches both
 // palms to the thighs, thumbs forward and a small positive elbow flexion.
 const show19={...standAngles,
    'UpperArm.R':[40.0023,6.7509,-22.5822],'Forearm.R':[-100.4184,-22.2722,0],'Palm.R':[37.7271,-.7941,-5.6443],
    'UpperArm.L':[-175.2344,12.0757,-177.7034],'Forearm.L':[-107.0857,13.5472,0],'Palm.L':[8.1484,4.8248,33.9815]};
 return {pendants,welt,rolls,bodyHull,depthShells,standAngles:show19,anatomy,trackArms:()=>trackArmFrames(true),translucent,before,mapVertex,register,reset,step,panels,sheets,skins,field,values,names,sets,conf,tintList,materials,defaults,preset,issues,fabricCoords,byRegion,uniqueName,kind,loopAt,
   hooks,begin,move,release,unpin,mend,roll,restoreCuts,snapshot,faults,undoPile,redoPile,
   get kernel(){return FastWeave?.bytes||0},get active(){return active},get pin(){return lastPin},get perf(){return perf},get lastTension(){return lastTension},get lastZone(){return lastZone},
   get spread(){return !!wantGather},set spread(on){wantGather=Number(!!on)},get gather(){return gather},
   get busy(){return abs(wantGather-gather)>.0001||!!active||windBurst>.01||sheets.some(c=>c.pin||c.release>.12)},
   gust(x=1){windBurst=max(windBurst,x*2.65)},get wind(){return windBurst},get dt(){return frameDT}
 }
})();
