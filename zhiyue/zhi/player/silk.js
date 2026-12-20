// Additional inertial forces. All internal simulation coordinates are relative to the actor.
// A turn carries each point with the torso only after a short angular lag.
const silkW={value:new T.Vector4()},silkLift={value:new T.Vector4()},skirtLimits={value:[V(),V(),V(),V(),V(),V()]};
const SilkRig=(()=>{
 let old=[0,0,0,0],lastV=V(),lastA=0,ad=0,open=0,twist=0,step=0,land=0,cool=0,baseY=0,st=0,warm=false;
 const force=V(),drift=V(),offset=V(),acc=V(),temp=V(),ax=V(),neckQ=Q(),wind=V();
 const limit=s=>max(-1,min(1,s));
 function clear(root){
   old=root.slice();ad=twist=open=step=land=lastA=cool=0;
   drift.setScalar(0);force.setScalar(0);offset.setScalar(0);lastV.setScalar(0);acc.setScalar(0);wind.setScalar(0);
   silkW.value.set(0,0,0,0);silkLift.value.set(0,0,0,root[1]);warm=true
 }
 function limb(i,name,front){
   const j=jointMap[name],b=rigBones[j];skirtLimits.value[i].copy(front?b.head:b.tail).applyMatrix4(poseMatrices[j])
 }
 function update(h,reset,p){
    const o=p.root;
    limb(0,'Thigh.R',1);limb(1,'Shin.R',1);limb(2,'Shin.R',0);
    limb(3,'Thigh.L',1);limb(4,'Shin.L',1);limb(5,'Shin.L',0);
    if(reset||!warm){clear(o);return}
    if(h<.00001)return;
    const r=max(.004,h),s=sin(o[3]),c=cos(o[3]);
    let dx=o[0]-old[0],dz=o[2]-old[2],dy=o[1]-old[1],da=atan2(sin(o[3]-old[3]),cos(o[3]-old[3]));
    if(abs(da)>.81||abs(dx)+abs(dz)+abs(dy)>1.21){clear(o);return}
    const a=clamp(da/r,-8.5,8.5),u=1-exp(-r*11.5),vh=1-exp(-r*6.65);
    const velocity=temp.set((dx*c-dz*s)/r,dy/r,(dz*c+dx*s)/r).clampLength(0,6.5);
    acc.subVectors(velocity,lastV).multiplyScalar(1/r).clampLength(0,29);
    if(lastV.y<-.46&&velocity.y>lastV.y)land=max(land,clamp((velocity.y-lastV.y)*1.68)*clamp(1-o[1]*2.8));
    land*=exp(-6.92*r);
    drift.lerp(acc,u);lastV.copy(velocity);ad=mix(ad,clamp((a-lastA)/r,-18,18),u);lastA=a;
    wind.lerp(velocity,vh);
    offset.set(-.11*wind.x-.0068*drift.x,0,-.117*wind.z-.0068*drift.z).clampLength(0,.404);
    force.set(-wind.x*2.76-.57*drift.x,-wind.y*1.18-.26*drift.y,-wind.z*2.59-.62*drift.z).clampLength(0,13.62);
    twist=mix(twist,clamp(-a*.119-ad*.0037,-.786,.786),u);
    open=mix(open,clamp(a*a*.046+abs(wind.y)*.066+land*.73),1-exp(-r*(abs(a)>1.5?7.55:5.1)));
    step=mix(step,min(1,Math.hypot(wind.x,wind.z)*.59),vh);
    silkW.value.set(offset.x,offset.z,twist,open);
    silkLift.value.set(land,step,clamp(-wind.y*.114,-.365,.429),o[1]);
    old[0]=o[0];old[1]=o[1];old[2]=o[2];old[3]=o[3];
 }
 function rootLag(x,y,z,b=1){
   const w=silkW.value;
   const swirl=clamp(3.84*w.z-ad*.225,-4.15,4.15)*b;
   return ax.set(force.x+z*swirl+x*w.w*2.53,force.y+w.w*1.92,force.z-x*swirl+z*w.w*2.53)
 }
 function tailFloor(p,r){
   const c=poseMatrices[jointMap.TailBase].elements;
   const dz=p.x*c[1]+p.y*c[5]+p.z*c[9]+c[13]+silkLift.value.w;
   const q=r-dz;
   if(q>0){p.x+=c[1]*q;p.y+=c[5]*q;p.z+=c[9]*q}
 }
 return {clear,update,rootLag,tailFloor}
})();
