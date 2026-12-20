// Coordinates are in the model's world units. Elevation is measured from the horizon.
const Lens=(()=>{
 const shot=(h,y,x=0,z=0,a=.042,e=.018,r=0,f=0)=>({a,e,r,h,y,x,z,f});
 const front=shot(5.6,4.86,.025,.04,.052,.008),cam={...front};
 const aspect=()=>innerWidth/innerHeight;
 const views=['hero','wide','face','track','orbit','free','director'];
 const labels=['半身','全身','特写','跟随','环绕','自由','运镜'];
 let target={...front},key='hero',mode='hero',previous='hero',lensStart=0,blend=null,locked=null,yaw0=0,travel=0;
 let focus=V(),dist=16,ox=0,oy=0,view={},userOffset={x:0,y:0,z:0};
 function shifted(){
   if(M.clean||M.studio)return [0,0];
   if(LoomUI.on)return LoomUI.offset();
   const panel=M.mode!=='stage'||['book','action','record','video'].includes(M.panel);
   if(!panel){
       const slim=innerWidth<670&&innerHeight>innerWidth;
       return [slim&&mode==='hero'&&M.source==='live'?innerWidth*.058:0,0]
   }
   const style=document.querySelector('.drawer.current')?.getBoundingClientRect();
   if(!style||style.width===0||style.height===0)return [0,0];
   if(uiNarrow()&&style.width>innerWidth*.75)return [0,Math.max(0,(innerHeight-style.top-108)*.5)];
   return [min(innerWidth*.25,style.width*.5),0]
 }
 function frame(id='hero',still=false){
   const p=mannequin.position,rx=M.last?.root[3]||0,v=Rigs.center('face'),c=Rigs.center('bust');
   const top=Rigs.center('sky'),ar=max(.255,aspect()),fh=innerHeight;
   const safe=M.clean||M.studio?0:clamp((fh<521?63:111)/fh,.065,.202);
   const [sx,sy]=shifted(),mobilePanel=sy>0&&uiNarrow();
   const portion=mobilePanel?clamp((fh-2*sy-221)/fh,.245,.643):1;
   const width=Math.max(.33,ar*(1-(sx*2)/innerWidth));
   let prevA=cam.a;
   if(id==='face'){
     let h=max((mobilePanel?1.93:2.09)/portion,1.965/width),a=(still?rx:0)+.066;
     return shot(h,v.y+.068-h*safe*.08,v.x-.032,v.z-.176,a,.004,0,13.4)
   }
   if(id==='left'||id==='right'||id==='feet'){
     const left=id==='left',u=id==='feet'?Rigs.center('rightFoot'):Rigs.center(id);
     return shot(max((id==='feet'?1.76:.973)/portion,.843/width),u.y+.01,u.x,u.z,rx+(id==='feet'?-.42:left?.136:-.175),id==='feet'?.26:left?.41:.092,0,15)
   }
   if(id==='hero'){
     const base=max(5.46,min(8.95,3.81/width),5.13/portion);
     const actualY=mobilePanel?4.95+(p.y||0)*.68:max(4.25+(p.y||0)*.67,top.y+.127-base*.373);
     return shot(base,actualY-base*safe*.009,p.x+.015+(v.x-p.x)*.106,p.z+.04+.25*(v.z-p.z-.3),.041,.011,0,22.75)
   }
   const walk=id==='track',spin=id==='orbit',manual=id==='wide';
   const uiTop=M.clean||M.studio?0:clamp((fh*.09),53,94);
   const uiBottom=M.clean||M.studio?0:M.mode==='pose'?69:clamp(fh*.123,83,124);
   const slot=mobilePanel?portion:clamp(1-(uiTop+uiBottom)/fh,.625,1);
   const base=max((walk?8.35:7.732)/slot,(walk?5.04:4.72)/width);
   const lift=remap(.25,1.02,p.y);const h=base+(walk?Math.min(.74,travel*1.1):0)+.33*lift;
   const y=3.63+(mobilePanel?0:(uiTop-uiBottom)*h/(2*fh))+p.y*.51+.12*lift;
   return shot(h,y,p.x,p.z,walk?yaw0:spin?yaw0+(M.now-lensStart)*.225:.035,walk?.142:spin?.109+.052*sin((M.now-lensStart)*.62):.057,0,walk?27:mobilePanel?clamp(h*1.61,24,37):22)
 }
 function copy(v){return {a:v.a,e:v.e,r:v.r,h:v.h,x:v.x,y:v.y,z:v.z,f:v.f}}
 function pick(id,instant=false){
    if(id==='director'&&M.source==='live')id='wide';
    if(id!=='free'&&id!=='director'&&id!=='orbit')previous=id;
    if(id==='track'&&mode==='track')return;
    lensStart=M.now;yaw0=cam.a;key=id;mode=id;
    if(id==='free'){target=copy(cam);blend=null}
    else {
      target=frame(id,true);
      if(instant){blend=null;Object.assign(cam,target)}
      else blend={from:copy(cam),t:lensStart,span:preferQuiet?.18:.63}
    }
    M.dirty=true;return id
 }
 function free(){
    if(mode!=='free')pick('free');
    return target
 }
 function orbit(dx,dy){
   const goal=free();
   goal.a-=dx*Math.PI/max(265,innerHeight)*.78;
   goal.e=clamp(goal.e+dy*Math.PI/max(320,innerHeight)*.63,-.738,1.398);
   goal.r*=.74
 }
 function pan(dx,dy){
    const goal=free(),scale=goal.h/innerHeight;
    const delta=V(-dx*scale,dy*scale,0).applyQuaternion(camera.quaternion);
    goal.x=clamp(goal.x+delta.x,-15,15);goal.y=clamp(goal.y+delta.y,-1.2,13.8);goal.z=clamp(goal.z+delta.z,-15,15)
 }
 function zoom(amount,clientX=innerWidth*.5,clientY=innerHeight*.5){
    const goal=free(),factor=clamp(Math.exp(amount),.56,1.86);
    const old=goal.h;
    goal.h=clamp(old*factor,Loom.values.wScope.value?.19:.485,17.2);
    const s=1-goal.h/old;
    if(s>0&&Number.isFinite(clientX)&&Number.isFinite(clientY)){
      const d=V((clientX+ox-innerWidth*.5)/innerHeight,(innerHeight*.5-clientY-oy)/innerHeight,0).applyQuaternion(camera.quaternion).multiplyScalar(s*old*.935);
      goal.x+=d.x;goal.y+=d.y;goal.z+=d.z;
    }else if(s<0){
      const k=clamp(-s*.521)*remap(1.2,7.7,goal.h);
      goal.x=mix(goal.x,mannequin.position.x,k);goal.z=mix(goal.z,mannequin.position.z,k);
      goal.y=mix(goal.y,mannequin.position.y+3.53,k)
    }
    goal.f=0
 }
 function flyTo(data,time=.52){
   free();target={...cam,...data};blend={from:copy(cam),t:M.now,span:time}
 }
 function offset(nx=ox,ny=oy){
    if(abs(nx)+abs(ny)<.0001)camera.clearViewOffset();
    else camera.setViewOffset(innerWidth,innerHeight,nx,ny,innerWidth,innerHeight)
 }
 function apply(s){
    camera.aspect=aspect();camera.fov=s.f||23-11*remap(5.2,6.1,s.y)*(1-remap(2.28,4.7,s.h));
    offset();camera.updateProjectionMatrix();
    dist=s.h/(2*Math.tan(camera.fov*Math.PI/360));
    focus.set(s.x,s.y,s.z);
    camera.position.set(sin(s.a)*cos(s.e),sin(s.e),cos(s.a)*cos(s.e)).multiplyScalar(dist).add(focus);
    camera.lookAt(focus);if(s.r)camera.rotateZ(s.r);
    camera.updateMatrixWorld(true);
 }
 function mixC(a,b,t){
   const out={};for(const k in cam){
     const u=k==='f'?a.f||23:a[k],v=k==='f'?b.f||23:b[k];
     out[k]=k==='a'?shortAngle(u,v,t):mix(u,v,t)
   }return out
 }
 function update(dt,hard=false,exact=null){
   const [u,v]=shifted(),speed=hard?1:blendRate(10.4,dt);
   ox=mix(ox,u,speed);oy=mix(oy,v,speed);
   travel=mix(travel,Math.min(1,(M.walkSpeed||0)/3.2),speed);
   let dest=target;
   if(exact)dest=exact;
   else if(mode==='director'){
     if(M.source==='main')dest=Director.main(M.t);
     else if(M.source==='reel'||M.source==='import')dest=Director.custom(M.t);
     else dest=frame('wide');
   }else if(mode!=='free')dest=frame(mode,M.mode==='pose');
   let w=hard||exact||mode==='director'?1:blendRate(mode==='free'?(M.active?27:16):mode==='track'?7.9:mode==='hero'?5.8:11.8,dt);
   if(blend&&!hard&&!exact){
      const s=(M.now-blend.t)/blend.span;
      if(s<1){Object.assign(cam,mixC(blend.from,dest,smooth(s)));w=0}
      else{blend=null;w=1}
   }else if(hard)blend=null;
   if(w===1)Object.assign(cam,dest);
   else if(w)Object.assign(cam,mixC(cam,dest,w));
   apply(cam)
 }
 function project(v){
    const p=v.clone().project(camera);
    return {x:(p.x+1)*innerWidth*.5,y:(1-p.y)*innerHeight*.5,z:p.z,show:p.z<1&&p.z>-1&&Math.abs(p.x)<1.02&&Math.abs(p.y)<1.02}
 }
 function projectLocal(v){return project(v.clone().applyMatrix4(mannequin.matrixWorld))}
 function localMotion(dx,dy,worldAt=null){
   let h=cam.h;
   if(worldAt)h*=max(.03,-worldAt.clone().applyMatrix4(camera.matrixWorldInverse).z/dist);
   return V(dx,-dy,0).multiplyScalar(h/innerHeight).applyQuaternion(camera.quaternion).applyQuaternion(mannequin.quaternion.clone().invert())
 }
 return {shot,frame,cam,pick,update,apply,free,orbit,pan,zoom,flyTo,project,projectLocal,localMotion,offset,mixC,labels,views,
   get target(){return target},get mode(){return mode},get previous(){return previous},get dist(){return dist},get ox(){return ox},get oy(){return oy},
   set yaw(value){yaw0=value},get yaw(){return yaw0},get focus(){return focus}}
})();
