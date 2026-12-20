// Character-relative locomotion. A turn changes the next step's frame of reference.
const Steps=(()=>{
 const keys=new Set(),pad={x:0,z:0,yaw:0,boost:false,connected:false,id:'',prev:[]};
 const travelIds=['walk','back','glide','sideL','sideR','turnL','turnR'];
 let root=[0,0,0,0],walk=null,walkStart=0,taking=null,analog=[0,0],lastInput=0;
 let xvel=0,zvel=0,vr=0,legs=0,stick=null,drift=null;
 const actHot=['wave','heart','spin','wings','kiss','bow','point','sleep','cloud','jump'];
 const names={walk:'向前走',back:'向后退',sideR:'向左移',sideL:'向右移',turnR:'向左转',turnL:'向右转',glide:'滑翔',spin:'旋舞',wings:'展翼',jump:'跃起',heart:'比心',wave:'挥手',kiss:'飞吻',bow:'谢幕',sleep:'小憩',point:'点星',cloud:'逗云',rest:'停留',blink:'眨眼',happy:'微笑',nod:'点头',shake:'摇头',lookL:'看左边',lookR:'看右边',wink:'眨单眼',pose:'定格',dance:'镜海潮生'};
 const faces=['wink','happy','nod','shake','lookL','lookR'];
 const moveTime=id=>actBy(id)?.duration||({nod:1.85,happy:2.5,lookL:2.5,lookR:2.5,wink:1.5,shake:2.1,rest:2,dance:80})[id]||2;
 const isMove=id=>travelIds.includes(id);
 const single=()=>actHot.filter(id=>actBy(id)).concat(faces);
 const drive=(id,sec)=>{
    const a=actBy(id),speed=Math.abs(a?.speed)||(id==='glide'?2:id==='walk'?1.2:1),k=sec*speed;
    if(id==='walk'||id==='glide'||id==='back')return [0,0,id==='back'?-k:k,0];
    if(id==='sideR'||id==='sideL')return [id==='sideR'?-k:k,0,0,0];
    if(id==='turnL'||id==='turnR')return [0,0,0,(id==='turnR'?-1:1)*sec*Math.PI/(2*moveTime(id))];
    return [0,0,0,0]
 };
 function within(r,cap=6.2){
   const n=Math.hypot(r[0],r[2]);
   if(n>cap){r[0]*=cap/n;r[2]*=cap/n}
   return r
 }
 function position(start,id,sec,gain=1){
   const [x,y,z,dy]=drive(id,sec*gain),[a,b,c,u]=start;
   return within([a+x*cos(u)+z*sin(u),b+y,c+z*cos(u)-x*sin(u),u+dy])
 }
 function smoothAction(id,t){
   const d=moveTime(id),q=clamp(t/d),s=smooth(q/.26)*smooth((1-q)/.34);
   const a=Drift15(.12+.32*t);
   a.eyes[4]=s*.64;a.angles.Head[2]+=-s*3;a.flush=.13+s*.234;
   if(id==='wink'){a.lids[0]=smooth((q-.035)/.159)*smooth((.568-q)/.15);a.eyes[4]=s*.99;a.eyes[5]=s*.165;a.angles.Head[2]+=-s*9}
   if(id==='nod'){a.angles.Head[0]+=s*(7-11*cos(4*Math.PI*q));a.lids=[s*.32,s*.32]}
   if(id==='shake'){a.angles.Head[1]+=s*sin(4.4*Math.PI*q)*19;a.eyes[4]=-s*.523;a.eyes[9]=s*-.46}
   if(id==='lookL'||id==='lookR'){
    const dir=(id==='lookL'?-1:1)*s;
    a.angles.Head[1]+=dir*28;a.angles.UpperChest[1]+=dir*6;
    Rigs.applyGaze(a,dir*.78,.041,s)
   }
   if(id==='happy'){a.lids=[s,s];a.eyes[4]=s;a.eyes[5]=s*.425;a.eyes[8]=.38*s;a.flush=.82*s;a.angles.Head[2]+=s*7}
   return a
 }
 function sample(id,sec,raw=false){
   const dur=moveTime(id);
   if(faces.includes(id))return smoothAction(id,sec);
   if(id==='rest')return Drift15(0);
   if(id==='idle')return Drift15(sec);
   const t=isMove(id)?((sec%dur)+dur)%dur:clamp(sec,0,dur);
   const d=moonDance.sample(id,t);
   const a=makePose(d);
   a.aura=clamp(cleanNumber(d.energy,a.aura));a.hit=clamp(cleanNumber(d.impact));
   return a
 }
 function home(instant=false){
    if(!instant)linkFrom(.51);
    keys.clear();walk=null;walkStart=M.now;root=[0,0,0,0];
    xvel=zvel=vr=legs=M.walkSpeed=0;taking=null;M.action='';M.dirty=true;analog=[0,0];
 }
 function prime(keep=true){
    if(keep&&M.last){
     root=within([M.last.root[0],0,M.last.root[2],unwrap(M.last.root[3])]);
    }else root=[0,0,0,0];
    M.idle=0;walk=null;taking=null;M.action='';xvel=zvel=vr=M.walkSpeed=0;M.dirty=true
 }
 function take(id,quiet=false){
    const task=actBy(id);
    if(!task&&!faces.includes(id))return;
    if(M.mode==='compose'){Sequence.addAction(id);return}
    if(M.mode==='pose'){Poser.applyAction(id);return}
    if(M.source!=='live')Transport.live(true);
    if(taking&&taking.id==='spin')root[3]=unwrap(M.last.root[3]);
    linkFrom(id==='jump'?.145:.257);
    taking={id,start:M.now,duration:moveTime(id)};
    M.action=id;M.recent=[id,...M.recent.filter(k=>k!==id)].slice(0,8);M.dirty=true;
    const full=isMove(id)||['spin','jump','bow','wings'].includes(id);
    if(full&&['hero','face','left','right','feet'].includes(Lens.mode))Lens.pick('wide');
    if(!quiet){Score.chime('go');Signals.show(id)}
 }
 const activeKey=k=>keys.has(k)?1:0;
 function keydown(code){
    keys.add(code);if(code.startsWith('Shift'))return;
    enterWalk();
 }
 function enterWalk(){
    if(M.mode!=='stage')return;
    if(M.source!=='live')Transport.live(true);
    if(!['track','free','orbit','wide'].includes(Lens.mode))Lens.pick('track')
 }
 function release(){keys.clear();analog=[0,0];stick=null}
 function setPad(x,z){analog=[x,z];if(x||z)enterWalk()}
 function gamepad(dt){
    if(!navigator.getGamepads||fixed)return;
    let p;try{p=Array.from(navigator.getGamepads()).find(a=>a?.connected)}catch{return}
    if(!p){if(pad.connected){pad.connected=false;pad.x=pad.z=pad.yaw=0;pad.boost=false;M.dirty=true}return}
    if(!pad.connected){pad.id=p.id;pad.connected=true;M.dirty=true}
    if(M.mode!=='stage'||document.hidden||M.panel==='help'){pad.x=pad.z=pad.yaw=0;return}
    const a=i=>{let v=p.axes[i]||0;return abs(v)<.17?0:Math.sign(v)*clamp((abs(v)-.17)/.83)};
    const get=i=>+!!p.buttons[i]?.pressed;
    const once=i=>get(i)&&!pad.prev[i];
    pad.x=a(0);pad.z=-a(1);pad.yaw=get(5)-get(4);pad.boost=!!get(7);
    if(pad.x||pad.z||pad.yaw)enterWalk();
    if(once(9))Transport.toggle();
    if(once(8))UI.clean();
    if(once(10))UI.home();
    if(a(2)||a(3))Lens.orbit(-a(2)*dt*innerHeight*.74,a(3)*dt*innerHeight*.63);
    if(get(12)||get(13))Lens.zoom((get(13)-get(12))*dt*1.12);
    for(const [i,id] of [[0,'jump'],[1,'spin'],[2,'wave'],[3,'wings'],[14,'heart'],[15,'kiss']])if(once(i))take(id);
    pad.prev=p.buttons.map(b=>b.pressed)
 }
 function update(dt){
    M.idle+=dt;
    let z=clamp(activeKey('KeyW')+activeKey('ArrowUp')-activeKey('KeyS')-activeKey('ArrowDown')+analog[1]+pad.z,-1,1);
    let x=clamp(activeKey('KeyD')+activeKey('ArrowRight')-activeKey('KeyA')-activeKey('ArrowLeft')+analog[0]+pad.x,-1,1);
    let r=clamp(activeKey('KeyE')-activeKey('KeyQ')+pad.yaw,-1,1);
    const b=activeKey('ShiftLeft')||activeKey('ShiftRight')||pad.boost,n=Math.max(1,Math.hypot(z,x));
    z/=n;x/=n;
    const go=Math.hypot(z,x)>.07||abs(r)>.07;
    let id=abs(z)>=abs(x)?(z<0?'back':b?'glide':'walk'):x>0?'sideL':'sideR';
    if(Math.hypot(z,x)<.07&&r)id=r>0?'turnL':'turnR';
    const canLayer=taking&&['wave','point','wink','happy','nod','shake','lookL','lookR','heart','kiss','wings'].includes(taking.id);
    if(go&&taking&&taking.id!=='jump'&&!canLayer){
     if(taking.id==='spin')root[3]=unwrap(M.last.root[3]);taking=null
    }
    const now=M.now;
    if(taking){
       let elapsed=now-taking.start,dur=taking.duration;
       if(elapsed>=dur){
         if(isMove(taking.id))root=position(root,taking.id,dur);
         taking=null;M.idle=0;M.action='';M.dirty=true;linkFrom(.327)
       }
    }
    const gesture=taking?.id||'',jumping=gesture==='jump';
    let u=go&&(jumping||!gesture)?id:go?id:'';
    const next=gesture||u;
    if(next!==M.action){M.action=next;M.dirty=true}
    let kx=x*(Math.abs(actBy('sideL')?.speed)||1),kz=z*(Math.abs(actBy(z<0?'back':b?'glide':'walk')?.speed)||(b?2:1.2));
    if(b&&abs(x)>abs(z))kx*=1.48;
    let kv=r*Math.PI*.5;
    const blend=blendRate(go?13:18,dt);
    xvel=mix(xvel,kx,blend);zvel=mix(zvel,kz,blend);vr=mix(vr,kv,blend);
    root[3]=unwrap(root[3]+vr*dt);const yaw=root[3];
    root[0]+=(cos(yaw)*xvel+sin(yaw)*zvel)*dt;
    root[2]+=(cos(yaw)*zvel-sin(yaw)*xvel)*dt;
    within(root);M.walkSpeed=Math.hypot(zvel,xvel);
    if(gesture){
       const t=now-taking.start;
       const pos=isMove(gesture)?position(root,gesture,t):root;
       let p=sample(gesture,t);
       const gait=go&&canLayer&&id!=='glide';
       if(gait){
          if(id!==walk){walk=id;walkStart=now}
          legs+=dt*clamp(Math.hypot(kx,kz,r),.37,2)/(Math.abs(actBy(walk)?.speed)||1);
          const gaitPose=sample(id,legs);
          const weight=smooth((now-walkStart)/.207);
          let combined=makePose(gaitPose);
          for(const key of Object.keys(p.angles)){
            if(!/^(Hips|Thigh|Shin|Foot|Toes|TailBase)/.test(key))combined.angles[key]=p.angles[key].slice()
          }
          combined.digits=p.digits;combined.eyes=p.eyes;combined.lids=p.lids;combined.flush=p.flush;combined.ball=p.ball;
          p=poseMix(p,combined,weight)
       }else if(walk){walk=null;linkFrom(.22)}

       return placeRoot(p,pos)
    }
    if(go){
       if(id!==walk){
         walk=id;walkStart=now;linkFrom(.211)
       }
       const pace=clamp(Math.hypot(kx,kz,r),.367,2);
       const speed=Math.abs(actBy(walk)?.speed)||1;
       legs+=dt*pace/speed;
       let p=sample(id,legs);
       return placeRoot(p,root)
    }
    if(walk){walk=null;M.idle=.038;linkFrom(.355)}
    const a=Rigs.personal(sample('idle',M.idle),dt);
    return placeRoot(a,root)
 }
 function align(x,z,yaw){root=[x,0,z,yaw];within(root)}
 return {home,prime,take,gamepad,keydown,release,setPad,update,align,position,within,sample,keys,moveTime,isMove,names,faces,actHot,single,travelIds,pad,
   get trigger(){return taking},get root(){return root},get walking(){return !!walk}}
})();
