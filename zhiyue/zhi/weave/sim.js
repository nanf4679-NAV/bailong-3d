 function integrate(c,dt){
   const {width,rows,ix,mass,bind,n,goal,x,old,history,prevD,train,sleeve,sock,offsets,stress,normal}=c;
   const p=conf.mats[c.slot];
   const grip=active?.c===c?active:null,grab=grip||c.pin;
   const e=p.elastic*.01,air=p.air*.01,body=clamp((p.den-6)/99),damp=p.damp*.01;
   const w=conf.windOn?(breeze.value*.798+windBurst):0;
   const hd=conf.angle*.0174533,wx=cos(hd),wz=sin(hd);
   const floor=.074-silkLift.value.w;
   const g=(sleeve?11.28:8.97)*(1.02+.276*body);
   const step=dt*dt;
   c.warm=max(0,c.warm-dt);
   c.release=max(0,c.release-dt);
   if(grip){
     const inc=xc.subVectors(grip.target,grip.aim);
     grip.aim.addScaledVector(inc,1-exp(-dt*(sock?58:41)));
     grip.velocity=mix(grip.velocity,inc.length()*.58,1-exp(-dt*28));
     grip.t+=dt
   }
   if(FastWeave)return FastWeave.advance(c,dt,p,grab,w,wx,wz,e,air,body,damp);
   for(let j=0;j<=rows;j++){
     const v=j/rows;
     const free=sock?grad(0,.061,v)*(1-grad(.94,1,v)):grad(train?.139:.01,train?.62:.49,v);
     const drag=exp(-dt*((sock?8.3:2.51)+5.28*damp+(1-free)*2.35+body*.89+(c.warm>0?2.75:0)));
     const rate=sock?14.5+11.3*(1-e):train?5.32+(1-free)*9.8+(1-e)*1.528:3.15+7.3*(1-free)+(1-e)*1.53+(c.loop?.06:1.23);
     const follow=step*rate*rate,lag=sock?.05:free*(train?.49:.676)*(1.2-.56*body);
     const wind=w*free*(.5+.67*v)*(.11+1.64*air)*(1-.49*body);
     const gust=.82*sin(1.82*clock-3.71*v+.71*c.zone)+.47*sin(3.2*clock+3.52*v+c.zone)+.63*windBurst;
     const u0=silkW.value.w*1.8+1.72*silkLift.value.x;
     for(let k=j*width;k<(j+1)*width;k++){
        const a=x[k],b=old[k],q=goal[k],last=history[k],d=prevD[k];
        if(mass[k]<.0001){
           a.copy(q);b.copy(q);last.copy(q);d.setScalar(0);continue
        }
        xa.subVectors(a,b).addScaledVector(d,-1);
        clampVec(xa,sock?.064:.122);
        xb.subVectors(q,last);last.copy(q);b.copy(a);
        a.addScaledVector(xa,drag).addScaledVector(xb,1-lag).addScaledVector(d,lag);d.copy(xb);
        const close=grab?c.weight[k]:0;
        a.lerp(q,follow*(1-.93*close)*mass[k]);
        if(!sock){
           const u=c.uv[k][0];
           const lift=max(0,a.y-q.y),exposed=free*(.34+.66*v);
           const swing=wind*(gust+.57*sin(2.6*clock+u*TAU-v*3.26));
           const cross=wind*(.47*cos(2.32*clock-u*TAU+3.8*v)+.51*sin(1.44*clock+c.zone));
           const inert=SilkRig.rootLag(a.x,a.y,a.z,sleeve?.75:.51);
           a.x+=step*(wx*swing-wz*cross+exposed*inert.x);
           a.z+=step*(wz*swing+wx*cross+exposed*inert.z);
           a.y+=step*exposed*(u0+inert.y*.713-g*min(1,lift*5.6+abs(a.x-q.x)*.146)+windBurst*.96*sin(1.47*clock-u*6.2));
        }
        stress[k]*=.891
     }
   }
   // Rest curvature is applied to offsets. It damps small saw-tooth creases
   // without imposing a world-space spring on the bottom of the garment.
   for(let i=0;i<n;i++)offsets[i].subVectors(x[i],goal[i]);
   const bend=(train?.026:.012)+body*.043+damp*.017;
   for(let j=1;j<=rows;j++)for(let k=0;k<width;k++){
      const i=width*j+k,here=offsets[i];
      if(mass[i]<.0001)continue;
      const up=offsets[i-width],down=offsets[j===rows?i:i+width];
      xa.copy(up).add(down).addScaledVector(here,-2);
      xb.copy(offsets[ix(k-1,j)]).add(offsets[ix(k+1,j)]).addScaledVector(here,-2);
      const f=bend*mass[i]*(1-.84*c.torn[i]);
      x[i].addScaledVector(xa,f).addScaledVector(xb,f*.72)
   }
   computeLengths(c,p);
   project(c,grab?7:(sock?3:sleeve?5:4));
   if(grab||c.release>0||faults.length&&c.hasTear)measure(c,grab,dt);
 }
 function flush(c){
   if(c.sleeve){paintFabric(c);return}
   const {width,rows,n,bind,x,ix,smooth,cols,top,stress,offsets}=c;
   for(let i=0;i<n;i++)offsets[i].subVectors(x[i],bind[i]);
   for(let j=0;j<=rows;j++)for(let u=0;u<width;u++){
      const i=ix(u,j),d=smooth[i],f=(j>0?(c.sock?.091:.168):.0)*(1-.87*c.torn[i]);
      d.copy(offsets[i]).multiplyScalar(1-4*f);
      if(f>0)d.addScaledVector(offsets[ix(u-1,j)],f).addScaledVector(offsets[ix(u+1,j)],f).addScaledVector(offsets[ix(u,j-1)],f).addScaledVector(offsets[ix(u,j+1)],f)
   }
   crease(c);if(c.train)selvage(c);
   if(c.sock&&(active?.c===c||c.pin||c.relax||c.hasTear))supportCalf(c);
   if(c.zone===8&&conf.look<5)for(let i=0;i<n;i++){
      const d=cuffGap(c.uv[i][0],c.uv[i][1]);
      const delta=smooth[i];
      // Keep vertical travel on the same side of the clasp.
      const room=max(0,abs(d)-.082);
      if(delta.y*d<0)delta.y=clamp(delta.y,-.64*room,.64*room);
      const above=c.rest[i].y-.63;
      if(delta.y<0)delta.y=max(delta.y,-.64*max(0,above-.045));
      delta.multiplyScalar(grad(.095,.244,abs(d))*grad(.04,.212,above));
   }
   for(let j=0;j<=rows;j++)for(let u=0;u<=cols;u++){
      const i=ix(u,j),a=ix(u+1,j),b=ix(u-1,j),r=ix(u,j+1),l=ix(u,j-1);
      const k=((top+j)*TW+u)*4;
      smooth[i].toArray(flow,k);flow[k+3]=stress[i];
      xa.subVectors(bind[r],bind[l]);xb.subVectors(bind[a],bind[b]);
      xc.crossVectors(xa,xb).normalize();
      xa.add(smooth[r]).sub(smooth[l]);xb.add(smooth[a]).sub(smooth[b]);xd.crossVectors(xa,xb).normalize();
      qa.setFromUnitVectors(xc,xd);
      if(qa.w<.44)qa.slerp(identity,.34);
      qa.toArray(flow,k+TW*TH*4)
   }
 }
 function reset(force=false){
    active=null;lastPin=null;lastTension=0;left=0;needsReset=true;
    for(let c of sheets){c.pin=null;c.relax=null;c.hold=false;c.init=false;c.weight.fill(0)}
    if(force)step(0);
    values.wTouch.value.set(-1,0,0,0);values.wKeep.value.set(-1,0,0,0)
 }
 function step(dt){
    if(!sheets.length)return;
    const start=performance.now();
    const hz=90;
    left+=min(.08,max(0,dt));let steps=Math.floor(hz*left+1e-7);left-=steps/hz;
    if(!needsReset&&!steps)return;
    if(needsReset)steps=max(steps,1);
    rolls.advance(steps);contacts();FastWeave?.updateBodies();
    for(const c of sheets){
       if(!c.sleeve)sampleSkin(c);
       if(!c.init||needsReset){
         if(c.sleeve)c.previous.copy(poseMatrices[c.bone]);
         else for(let i=0;i<c.n;i++)c.basePrev[i].copy(c.baseNow[i]);
         targets(c,1,true);relocate(c)
       }
    }
    for(let s=1;s<=steps;s++){
       clock+=1/hz;
       const trend=wantGather-gather;
       gather=abs(trend)<.0004?wantGather:gather+clamp(trend*.097,-.0217,.028);
       const frac=s/steps;
       for(const c of sheets){
         targets(c,frac);
         // The opening lives in the material chart. After the damped return
         // the relaxed knit follows the moving leg even when a run remains.
         if(c.sock&&((!c.pin&&active?.c!==c&&c.release<=0)||(active?.c===c&&active.sliding))){
           for(let i=0;i<c.n;i++){
              c.old[i].copy(c.x[i]);c.x[i].copy(c.goal[i]);c.history[i].copy(c.x[i]);c.prevD[i].setScalar(0);c.stress[i]=0
           }
         }else {integrate(c,1/hz);recover(c,1/hz)}
       }
       welt.advance(needsReset&&s===1);
       clearance();
       if(active)advanceGrip(active,1/hz);
       if(faults.length)updateTears(1/hz);
       windBurst*=exp(-2.13/hz);
    }
    for(const c of sheets){
       if(c.sleeve)c.previous.copy(poseMatrices[c.bone]);else [c.baseNow,c.basePrev]=[c.basePrev,c.baseNow];
       flush(c)
    }
    fabricMap.needsUpdate=true;field.needsUpdate=true;needsReset=false;
    frameDT=performance.now()-start;perf=perf*.92+frameDT*.08
 }
