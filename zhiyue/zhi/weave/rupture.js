 // Project the load into material space. The two tangents are sampled
 // from the moving reference sheet so this also works on a turning actor.
 function traction(p){
    const {c,u,v}=p,i=round(u*c.cols),j=round(v*c.rows);
    const at=(x,y)=>c.goal[c.ix(c.loop?(x+c.cols)%c.cols:clamp(x,0,c.cols),clamp(y,0,c.rows))];
    const U=at(i+1,j).clone().sub(at(i-1,j)).normalize();
    const D=at(i,j+1).clone().sub(at(i,j-1));
    D.addScaledVector(U,-D.dot(U)).normalize();
    let x=U.dot(p.raw),y=D.dot(p.raw);
    if(Math.hypot(x,y)<.076*p.dist){x=p.dx;y=p.dy}
    return Math.atan2(y*(p.c.sock?.84:1),x)
 }
 // Grow independently at each tip. A change of direction must not
 // shorten the other tip or restore springs that have already failed.
 function extendFault(f,c,dh,dw,side){
    const limit=c.sock?.349:c.train?.58:.49;
    const add=max(0,min(limit-f.h,dh));
    const width=max(f.w,min(limit*.36,f.w+dw));
    if(!add&&width===f.w)return false;
    const pos=f.h*(1+f.skew)+add*(1+clamp(side,-.42,.42));
    f.h+=add;f.w=width;
    f.skew=clamp(pos/f.h-1,-.43,.43);
    return true
 }
 function damageStep(p,dt){
   const c=p.c,mat=conf.mats[c.slot];
   if(!conf.tear||(c.train&&p.clickV<=.494)||(c.sleeve&&p.clickV<=.139))return;
   const threshold=.775+.0021*mat.den+.00142*mat.elastic;
   const ratio=(.815*p.force+.185*min(1.35,p.stretch*2.65+.43*p.peak))/threshold;
   const rate=p.raw.distanceTo(p.prevPull||p.raw)/p.reach;
   (p.prevPull??=V()).copy(p.raw);
   const overload=max(0,ratio-.915);
   const work=overload*(dt*12.1+1.72*min(.18,rate));
   p.energy=max(0,p.energy+work-(ratio<.88?dt*1.6:0));
   if(!p.burst&&p.energy>.41&&p.t>.071&&p.force>.84&&p.peak>.105){
       p.burst=1;fracture(p);p.escape=p.target.clone();p.after=0;p.leftover=0;
   }
   if(!p.burst||!faults.includes(p.crack))return;
   p.after+=dt;
   // Broken fibres shed some load; retain the grip on the near lip.
   const fraction=(c.sock?.61:.34)*(1-exp(-p.after*12));
   p.target.copy(p.escape).multiplyScalar(1-fraction);
   p.tension*=1-.087*fraction;

   p.leftover+=overload*(min(rate,.16)*1.16+dt*2.1*exp(-p.after*7));
   if(p.leftover>.042){
      let f=p.crack,dir=traction(p),angle=dir-f.tilt;
      const fine=c.sock?1-grad(18,48,mat.den):0;
      const gain=min(.27,p.leftover),limit=c.sock?.312-.115*fine:c.train?.58:.42;
      p.leftover=0;
      if(!extendFault(f,c,gain*limit*(.72+.28*abs(cos(angle))),gain*limit*(.174+.144*fine),f.skew+.26*sin(dir)))return;
      f.curve=clamp(f.curve+gain*.58*sin(angle),-.48,.48);

      advanceRoute(f,p);changed();hooks.growth?.(p)
   }
 }
 function updateTears(dt){
    for(let i=0;i<faults.length;i++){
       const f=faults[i],p=active,c=panels[f.zone];
       let mode=0;
       if(p&&p.c===c){
          const d=Math.hypot(wrap(p.u-f.u,c)*f.co,(p.v-f.v)*f.span);
          mode=p.tension*exp(-((d/(f.h+.21))**2))*(.35+.75*abs(cos(traction(p)-f.tilt)));
       }
       const rebound=c.sock?(.088+.098*abs(cos(f.tilt)))*(1-grad(19,47,conf.mats[c.slot].den)):0;
       const target=.228+.15*f.seed+rebound+(.726-rebound*.53)*mode;
       f.open=mix(f.open,target,1-exp(-dt*(target>f.open?18:5.9)));
       values.wCuts.value[2*i+1].w=f.open
    }
 }
 function fracture(p){
    const c=p.c,u=c.loop?p.u:clamp(p.u,.022,.978);
    const v=c.train?clamp(p.v,.544,.978):c.sock?clamp(p.v,.054,.953):clamp(p.v,.19,.977);
    const dir=traction(p),co=p.co,span=c.span;
    let prior=null,nearest=Infinity;
    for(const f of faults){
       if(f.zone!==p.zone)continue;
       const x=wrap(u-f.u,c)*f.co,y=(v-f.v)*span;
       const t=y*cos(f.tilt)-x*sin(f.tilt);
       const d=Math.hypot(x*cos(f.tilt)+y*sin(f.tilt)-sampleRoute(f,t)[0],max(0,abs(t-f.h*f.skew)-f.h));
       if(d<nearest&&d<f.w*.68+.044&&f.h<(c.sock?.349:c.train?.58:.49)){
          nearest=d;prior=f
       }
    }
    remember();
    if(prior){
       const bias=((v-prior.v)*span*cos(prior.tilt)-wrap(u-prior.u,c)*co*sin(prior.tilt))/max(.03,prior.h);
       extendFault(prior,c,.016+prior.h*.21,prior.w*.14,prior.skew+.28*sin(dir)+.37*bias);
       prior.curve=clamp(prior.curve+.19*sin(dir-prior.tilt),-.48,.48);
       p.crack=prior
    }else{
       if(faults.length===maxTears)faults.shift();
       const seed=jitter(faults.length*14.16+u*16+v*39.5+p.velocity*3.17+dir*.671);
       const scale=(c.sock?.103:c.train?.185:.156)*(.61+.48*p.stretch+.27*p.peak+.98*p.velocity);
       const fine=c.sock?1-grad(18,48,conf.mats[c.slot].den):0;
       const h=scale*(.91+.2*seed)*(1-.29*fine),w=scale*(.91+.2*seed)*(.248+.11*abs(cos(dir))+.125*p.stretch+.119*fine);
       p.crack={zone:p.zone,u,v,w,h,seed,tilt:dir,open:.31,co,span,skew:.39*(seed-.5),curve:.21*sin(dir*2+.63*seed),version:2};
       faults.push(p.crack)
    }
    advanceRoute(p.crack,p);changed();hooks.ripped?.(p)
 }
 function decodeFault(x){
    const c=panels[x.zone],v=clamp(x.v,x.zone===1?.544:.04,.98);
    const co=c.sock?1.04:c.train?mix(3.34,7.7,v):c.loop?mix(.89,2.7,v):.76,span=c.span;
    const modern=x.version===2;
    const h=clamp(modern?x.h:x.h*span,.012,.58);
    const w=clamp(modern?x.w:x.w*co,.004,.174);
    const tilt=modern?clamp(x.tilt,-PI,PI):-Math.atan2(x.tilt*co,h);
    return {zone:x.zone,u:clamp(x.u),v,h,w,co,span,tilt,seed:clamp(x.seed),open:.24,version:2,trace:cleanTrace(x.trace),
       curve:Number.isFinite(x.curve)?clamp(x.curve,-.48,.48):0,skew:Number.isFinite(x.skew)?clamp(x.skew,-.43,.43):0}
 }
