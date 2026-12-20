// All scene state lives here. The motion sampler stays independent of the display clock.
const $=id=>document.getElementById(id),all=(selector,node=document)=>[...node.querySelectorAll(selector)];
const TAU2=Math.PI*2, unwrap=(x,y=0)=>y+Math.atan2(Math.sin(x-y),Math.cos(x-y));
const shortAngle=(x,y,w)=>mix(x,unwrap(y,x),w);
const smooth=u=>{u=clamp(u);return u*u*u*(10+u*(-15+6*u))};
const blendRate=(s,t)=>1-Math.exp(-s*t);
const cleanNumber=(v,d=0)=>typeof v==='number'&&Number.isFinite(v)?v:d;
const sliceSafe=(a,n=3,lo=-Infinity,hi=Infinity,base=0)=>Array.from({length:n},(_,i)=>clamp(cleanNumber(a?.[i],base),lo,hi));
const stepStamp=(n,f=2)=>n.toFixed(f).replace(/\.?0+$/,'')||'0';
const wallTime=()=>performance.now()/1000;
const isTouch=()=>matchMedia('(pointer:coarse)').matches;
const preferQuiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
const uiNarrow=()=>innerWidth<800||innerWidth<innerHeight*1.03;
const storeBits={
  key:'lunar.garden.v1.',
  read(k,d){try{let s=localStorage.getItem(this.key+k);return s===null?d:JSON.parse(s)}catch{return d}},
  write(k,val){try{localStorage.setItem(this.key+k,JSON.stringify(val));return true}catch{return false}}
};
const prefs={quality:'auto',volume:.78,repeat:false,speed:1,follow:true,glow:true,under:true,effects:true,ink:true,wind:1,scene:'auto',...storeBits.read('prefs',{})};
const savePrefs=()=>storeBits.write('prefs',prefs);
const Act=Array.from(moonDance.actions).filter(a=>!['dance','main','idle'].includes(a.id)).map(o=>({...o,name:o.label||o.name}));
const actBy=id=>Act.find(o=>o.id===id),takeLen=80;
const chapters=['潮 起','游 鳞','凌 波','逐 月','归 海'];
const M={
  mode:'stage',source:'live',panel:'',film:'main',t:0,running:false,rate:clamp(prefs.speed,.35,2),duration:takeLen,
  frame:0,now:0,idle:0,locked:false,last:null,next:null,transition:null,
  jam:false,clean:false,recording:false,studio:false,stopTime:0,active:null,held:false,hover:null,
  disc:0,cover:0,kick:0,heat:.27,skin:.4,abrupt:0,action:'',recent:[],timeRatio:1,pulse:0,arm:null,
  look:{x:0,y:0,at:-20,sx:0,sy:0,hx:0,hy:0,attention:0,ack:0,smile:0,wink:0,tilt:0},dirty:true
};
const boneInfo=Object.fromEntries(joints3.map(j=>[j.key,j]));
function makePose(p=quietPose,light=false){
 const angles={};
 for(const {key} of joints3){
   const a=p?.angles?.[key];
   if(a||!light)angles[key]=sliceSafe(a,3,-720,720)
 }
 const lid=clamp(cleanNumber(p?.lid));
 return {angles,digits:handDigits.map(f=>sliceSafe(p?.digits?.[f.id],4,-Math.PI,Math.PI)),
  ball:sliceSafe(p?.ball,6,-25,25),eyes:sliceSafe(p?.eyes,11,-1.4,1.4),
  lid,lids:[clamp(cleanNumber(p?.lids?.[0],lid)),clamp(cleanNumber(p?.lids?.[1],lid))],
  fan:cleanNumber(p?.fan),whisk:cleanNumber(p?.whisk),wave:cleanNumber(p?.wave),
  root:sliceSafe(p?.root,4,-3000,3000),flush:clamp(cleanNumber(p?.flush,.11)),aura:clamp(cleanNumber(p?.aura,0))}
}
function poseMix(a,b,t,continuous=false){
 if(t<=0)return makePose(a); if(t>=1)return makePose(b);
 const pair=(x,y)=>mix(x,y,t), row=(x,y)=>x.map((v,i)=>pair(v,y[i]));
 const keys={},zero=[0,0,0];
 for(const {key} of joints3){
   const u=a.angles[key]||zero,v=b.angles[key]||zero;
   if(Math.max(...u.map((x,i)=>Math.abs(x-v[i])))<22){keys[key]=row(u,v);continue}
   const q=z=>Q().setFromEuler(new T.Euler(z[0]*degrees,z[1]*degrees,z[2]*degrees,'XYZ'));
   const r=new T.Euler().setFromQuaternion(q(u).slerp(q(v),t),'XYZ');
   keys[key]=[r.x/degrees,r.y/degrees,r.z/degrees]
 }
 const root=row(a.root,b.root);
 if(!continuous)root[3]=shortAngle(a.root[3],b.root[3],t);
 return {angles:keys,root,digits:a.digits.map((v,i)=>row(v,b.digits[i])),ball:row(a.ball,b.ball),eyes:row(a.eyes,b.eyes),
   lid:pair(a.lid,b.lid),lids:row(a.lids,b.lids),fan:pair(a.fan,b.fan),whisk:pair(a.whisk,b.whisk),wave:pair(a.wave,b.wave),
   flush:pair(a.flush,b.flush),aura:pair(a.aura,b.aura)}
}
function placeRoot(p,r){
 const [x,y,z,yaw]=p.root,c=cos(r[3]),s=sin(r[3]);
 p.root=[r[0]+c*x+s*z,r[1]+y,r[2]+c*z-s*x,r[3]+yaw];return p;
}
const Rigs=(()=>{
 const up=V(0,1,0),base=Q(),scratch=V();
 const toStage=v=>v.applyMatrix4(mannequin.matrixWorld);
 function point(key,end=1,pos=null,local=false){
    const i=jointMap[key],b=rigBones[i];if(!b)return V();
    let p=pos?pos.clone():b.head.clone().lerp(b.tail,end);
    p.applyMatrix4(poseMatrices[i]);return local?p:toStage(p)
 }
 function tip(id,j=3,local=false){
   let f=handDigits[id],v=idleHands[id].p[j].clone().applyMatrix4(poseMatrices[f.wrist]);
   return local?v:toStage(v)
 }
 function center(id){
    if(id==='face')return point('Head',0,V(-.069,6.30,.313));
    if(id==='sky')return point('Head',0,V(-.069,7.18,.02));
    if(id==='neck')return point('Neck',.35);
    if(id==='cloud')return point('UpperChest',0,puffOrigin.clone().applyMatrix4(companionFrame.value));
    if(id==='left'||id==='right'){const f=id==='left'?7:2;return tip(f,0).lerp(tip(f,3),.28)}
    if(id==='leftFoot'||id==='rightFoot')return point('Foot'+(id==='leftFoot'?'.L':'.R'),1);
    if(id==='bust')return point('Chest',.88);
    return point('Hips',.1);
 }
 function set(p){
    const r=p.root;mannequin.position.set(r[0],r[1],r[2]);mannequin.rotation.set(0,r[3],0);
    mannequin.updateMatrixWorld(true);idleBones(p);Loom.trackArms();
 }
 function attach(p){
   set(p);setLook(p.eyes);closeLids(p.lids[0],p.lids[1],p.eyes[4]);
   M.last=p;
 }
 function applyGaze(p,x,y,amt=1){
   const l=p.eyes;
   l[0]=mix(l[0],clamp(x),amt);l[1]=mix(l[1],clamp(-x),amt);
   l[2]=mix(l[2],clamp(-y),amt);l[3]=mix(l[3],clamp(y),amt);
 }
 function personal(p,dt){
    const g=M.look,weight=prefs.follow*(1-remap(1.2,4.2,M.now-g.at))*clamp(1-abs(unwrap(Lens.cam.a-p.root[3]))/.91);
    const k=blendRate(16,dt);
    g.sx=mix(g.sx,g.x*weight,k);g.sy=mix(g.sy,g.y*weight,k);
    g.attention=mix(g.attention,weight,blendRate(9,dt));
    // Only a real pause near her face elicits a smile. A gaze drifting
    // home as tracking fades must not read as fresh eye contact.
    const atFace=weight*(1-remap(.055,.53,Math.hypot(g.x,g.y)));
    g.ack=mix(g.ack,atFace,blendRate(atFace>g.ack?4.3:5.4,dt));
    g.hx=mix(g.hx,g.sx,blendRate(4.8,dt));g.hy=mix(g.hy,g.sy,blendRate(4.5,dt));
    if(g.attention+g.ack>.002||abs(g.sx)+abs(g.sy)+abs(g.hx)+abs(g.hy)>.012){
      const t=clamp(Math.hypot(g.sx,g.sy)*1.74+g.attention*.68);
      applyGaze(p,.76*g.sx+.16*(g.sx-g.hx),g.sy*.763,t);
      const contact=g.ack;
      p.eyes[4]+=contact*(1-p.eyes[4])*.244;
      p.eyes[8]+=contact*.093;
      p.angles.Head[1]+=g.hx*6.4;p.angles.Head[0]-=g.hy*3.78;
    }
    if(g.smile>0){
      const age=M.now-g.smile,w=smooth(age/.28)*smooth((2.15-age)/1.10);
      p.eyes[4]=mix(p.eyes[4],.98,w);p.eyes[5]=mix(p.eyes[5],.27,w);
      p.flush+=w*.62;p.angles.Head[2]+=g.tilt*w*6;
      p.lids[g.wink]=max(p.lids[g.wink],smooth(age/.16)*smooth((.7-age)/.3));
      if(age>2.15)g.smile=0
    }
    return p;
 }
 function eyeContact(side=0){
   M.look.smile=M.now+.001;M.look.wink=side;M.look.tilt=side?-1:1;
 }
 return {point,tip,center,set,attach,applyGaze,personal,eyeContact,toStage}
})();
const linkFrom=(sec=.32,src=M.last)=>{M.transition=src?{from:makePose(src),duration:sec,time:M.now}:null};
function blendChange(p){
  const x=M.transition;if(!x)return p;
  const w=(M.now-x.time)/Math.max(.001,x.duration);
  if(w>=1){M.transition=null;return p}
  return poseMix(x.from,p,satEase(w))
}
function releaseSilk(){
 Loom.pendants.release();M.held=false;unpinChains();unpinFabric();
 for(const st of state)st.goal.setScalar(0)
}
function resetDrape(){
 Loom.pendants.reset();resetChains();resetFabric();
 for(const s of state){
   for(const k of ['goal','pos','trail','speed'])s[k].setScalar(0)
 }
 M.abrupt=2
}
function commonTime(n,sub=false){
 const t=clamp(Number(n)||0,0,36000);
 return (Math.floor(t/60)+'').padStart(2,'0')+':'+(Math.floor(t%60)+'').padStart(2,'0')+(sub?'.'+Math.floor(10*t%10):'')
}
const askDraw=()=>M.dirty=true;
