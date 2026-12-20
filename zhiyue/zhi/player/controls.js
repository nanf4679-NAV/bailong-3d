// Pointer, touch, keyboard and controller routes. The one-pixel pass only runs on pointer down.
const Controls=(()=>{
 const points=new Map(),guide=$('dragTag');
 const zones=['视角','发丝','发丝','水袖','水袖','裙摆','身体','龙翼','龙尾','云团','裙摆','发丝','绫袜','绫袜'];
 let pinch=null,pad=null,lastTap=0,lastP=V(),scrub=null,preSequence=false;
 const movement=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowRight','ArrowDown','ArrowLeft','ShiftLeft','ShiftRight'];
 const form=target=>target instanceof HTMLElement&&(/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)||target.isContentEditable);
 const pressed=new Set();
 const limit=[0,0,1.156,1.532,1.532,.708,.587,.94,1.33,1.09];
 function tag(label,x,y){
    if(!label||M.clean||M.active?.fabric||LoomUI.on&&M.active?.chain)return;
    guide.style.display='block';guide.style.left=Math.min(innerWidth-113,x)+'px';guide.style.top=Math.max(54,y)+'px';
    if(label!==guide.textContent)guide.textContent=label
 }
 function pinchInfo(){
    const [a,b]=points.values();
    return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,d:Math.hypot(b.x-a.x,b.y-a.y)}
 }
 function end(active=M.active,keep=M.held){
    if(active?.jewel)Loom.pendants.release();
    if(active?.soft)Loom.anatomy.end();
    if(active?.chain)releaseChain(keep);
    if(active?.fabric){
       if(clothGrip===Loom.active)dropFabric(keep);
       else clothGrip=null
    }
    if(active?.part&&!keep)state[active.part].goal.setScalar(0);
    if(active?.j)Poser.stop();
    guide.style.display='none';M.active=null;
    document.body.classList.remove('grabbing')
 }
 // Solver-side slip and resets also end ownership of the pointer.
 function reconcile(){
    const a=M.active;
    if(a?.jewel&&!Loom.pendants.active){points.delete(a.id);end(a,false);return}
    if(!a?.fabric||clothGrip===Loom.active&&clothGrip)return;
    points.delete(a.id);pinch=null;end(a,false)
 }
 function clear(){
    LoomUI.endKeys(false);end(M.active,false);pinch=null;points.clear();pressed.clear();Steps.release();
    all('kbd.held').forEach(e=>e.classList.remove('held'));pad=null;
    $('pad').querySelector('b').style.transform='none'
 }
 function nearestMarker(x,y,touch=false){
    const d=touch?20:13;
    return Poser.markers().filter(p=>p.show).map(p=>({...p,gap:Math.hypot(p.x-x,p.y-y)})).filter(p=>p.gap<=d).sort((a,b)=>a.gap-b.gap)[0]
 }
 function down(e){
   LoomUI.endKeys();e.preventDefault();
   const x=e.clientX,y=e.clientY,touch=e.pointerType==='touch';
   canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});
   points.set(e.pointerId,{x,y});
   if(M.panel&&!['action','record'].includes(M.panel)){UI.close();points.delete(e.pointerId);return}
   end();
   if(points.size>1){pinch=pinchInfo();return}
   const pan=LoomUI.on?(e.button===1||e.altKey):(e.button===1||e.button===2||e.shiftKey&&M.mode!=='pose');
   const pose=M.mode==='pose',forced=pan||LoomUI.on&&(e.button===2||e.shiftKey||LoomUI.rotate)||e.ctrlKey||M.source==='main'&&M.running&&Lens.mode==='director'&&!e.altKey;
   const marker=pose&&!pan?nearestMarker(x,y,touch):null;
   let active=M.active={id:e.pointerId,x,y,ox:x,oy:y,pan,part:0,time:wallTime(),touch,dist:0};
   document.body.classList.add('grabbing');
   if(pose&&!forced&&(marker||!e.ctrlKey)){
      const hit=marker?null:ray(x,y,true);
      const index=marker?.id??hit?.bodyIndex;
      if(index!==undefined){
        const b=rigBones[index],k=marker?marker.id:b.digit??b.name;
        let name=typeof k==='number'?handDigits[k].label:boneInfo[k]?.label;
        if(Poser.begin(k,x,y,{alt:e.altKey,shift:e.shiftKey,joint:b?.digit!==undefined&&!marker?index-handDigits[b.digit].first:2})){
          active.j=true;active.label=name;tag(name,x,y);return
        }
      }
   }
   const hit=forced||pose?null:ray(x,y,false,touch?9:4);
   if(hit?.jewel!==undefined){
      const grip=Loom.pendants.begin(hit.jewel,hit.t);
      if(grip){
         active.jewel=true;active.label=grip.label;
         active.world=grip.point.clone().applyMatrix4(mannequin.matrixWorld);
         tag(grip.label,x,y);return
      }
   }
   let part=hit?.object?.userData?.region||0;
   if(part===1||part===11)part=2;if(part===10)part=5;
   if(part===6&&hit.tissueID!==undefined){
      const toward=V(0,0,1).applyQuaternion(camera.quaternion).applyQuaternion(mannequin.quaternion.clone().invert());
      if(Loom.anatomy.begin(hit.point,hit.tissueID,toward)){
         active.soft=true;active.world=hit.point.clone().applyMatrix4(mannequin.matrixWorld);
         tag('按压 · 轻拖',x,y);return
      }
   }
   if(part===6){
      active.face=hit.point.y>5.922;
      active.grip=hit.grip||null;
      active.human=hit.point;
      part=0
   }
   const label=pan?'平移':zones[part];
   Object.assign(active,{part,label});
   if(part){
     const st=state[part];
     if(!M.held||st.pos.lengthSq()<.0001||hit.point.distanceTo(st.origin)>.86)st.origin.copy(hit.point);
     st.speed.setScalar(0);st.goal.copy(st.pos);
     active.offset=M.held?st.pos.clone():V();active.world=hit.point.clone().applyMatrix4(mannequin.matrixWorld);
     if(part===2||part===8){if(part===2)LoomUI.combing();grabChain(part,hit.point,hit.code);active.chain=true;active.offset.setScalar(0);st.goal.setScalar(0)}
     if(hit.zone){
        clothGrip=Loom.begin(hit.zone,hit.u,hit.v);active.fabric=true;active.zone=hit.zone;
        active.offset.setScalar(0);st.goal.setScalar(0)
     }
     tag(label,x,y)
   }
 }
 function move(e){
   if(M.clean&&!M.studio)UI.reveal();
   const x=e.clientX,y=e.clientY;
   const earlier=points.get(e.pointerId);
   if(!earlier){
      if(M.source==='live'&&e.pointerType!=='touch'){
        const q=Lens.project(Rigs.center('face'));
        M.look.x=clamp((x-q.x)/Math.max(170,innerWidth*.38),-1,1);
        M.look.y=clamp((q.y-y)/Math.max(230,innerHeight*.67),-1,1);M.look.at=M.now
      }
      return
   }
   points.set(e.pointerId,{x,y});
   if(points.size>=2){
     const g=pinchInfo();
     if(pinch&&g.d>0){Lens.zoom(Math.log(Math.max(.001,pinch.d/g.d)),g.x,g.y);Lens.pan(g.x-pinch.x,g.y-pinch.y)}
     pinch=g;return
   }
   const a=M.active;if(!a||a.id!==e.pointerId)return;
   const dx=x-a.x,dy=y-a.y;
   a.ox=x;a.oy=y;a.dist=Math.max(a.dist,Math.hypot(dx,dy));
   if(a.dist<2.35)return;
   if(a.jewel){Loom.pendants.move(Lens.localMotion(dx,dy,a.world));tag(a.label,x,y);return}
   if(a.soft){Loom.anatomy.move(Lens.localMotion(dx,dy,a.world));tag("软组织",x,y);return}
   if(a.j){Poser.drag(x,y);tag(a.label,x,y);return}
   if(!a.part){
      const ddx=x-earlier.x,ddy=y-earlier.y;
      if(a.pan)Lens.pan(ddx,ddy);else Lens.orbit(ddx,ddy);
      return
   }
   const i=a.part,st=state[i],goal=st.goal.copy(Lens.localMotion(dx,dy,a.world));
   if(a.fabric){
      const dir=V(0,0,1).applyQuaternion(camera.quaternion).applyQuaternion(mannequin.quaternion.clone().invert());
      if(Loom.values.wScope.value){
          // Preserve fine initial travel, then allow a full load on a
          // small screen without forcing the pointer off the canvas.
          const span=Math.max(1,Math.min(innerHeight,innerWidth));
          const gain=2.92*innerHeight/(span*Math.max(.17,Lens.cam.h));
          goal.multiplyScalar(1+(gain-1)*clamp(Math.hypot(dx,dy)/(.28*span)))
      }
      Loom.move(goal,dir,dx,dy);goal.setScalar(0);return
   }
   const m=limit[i],len=a.offset.length();
   if(len>.00001)goal.addScaledVector(a.offset,m*Math.atanh(min(.98,len/m))/len);
   const z=goal.length();
   if(z>.00001)goal.multiplyScalar(m*Math.tanh(z/m)/z);
   if(a.chain&&dragged)dragged.delta.copy(goal).applyQuaternion(Q().setFromRotationMatrix(poseMatrices[i===8?jointMap.TailBase:jointMap.Head]).invert());

   tag(a.label,x,y)
 }
 function up(e){
    const one=points.size===1;points.delete(e.pointerId);
    if(points.size<2)pinch=null;
    const a=M.active;if(!a||a.id!==e.pointerId)return;
    const quick=a.dist<6&&one&&e.type==='pointerup'&&wallTime()-a.time<.523&&!a.pan;
    if(quick&&!a.j&&!a.jewel){
      const second=wallTime()-lastTap<.31&&Math.hypot(lastP.x-a.x,lastP.y-a.y)<36;
      lastTap=wallTime();lastP.set(a.x,a.y,0);
      if(second&&!a.part){
        if(a.face||a.human&&a.human.y>5.88)Lens.pick(Lens.mode==='face'?'hero':'face');
        else Lens.pick(Lens.mode==='wide'?'hero':'wide')
      }else if(a.part===9&&M.source==='live')Steps.take('cloud');
      else if((a.face||a.part===2&&state[2].origin.y>5.77)&&M.source==='live'){
         const q=Lens.project(Rigs.center('face'));Rigs.eyeContact(a.x<q.x?1:0);Score.chime('pop')
      }else if(a.part===7&&M.source==='live')Steps.take('wings');
      else if(a.grip&&M.source==='live')Steps.take('wave')
    }
    end(a,e.type==='pointerup'&&M.held)
 }
 function checkButtons(e){
    if(e.pointerType==='touch'||e.buttons!==0||!points.has(e.pointerId))return;
    up(e)
 }
 function keyHeld(k,val){for(let el of all('kbd',$('keyRow')))if(el.textContent===k.slice(-1)||el.textContent==='空格'&&k==='Space')el.classList.toggle('held',val)}
 function keyDown(e){
    const k=e.code;
    if(k==='Escape'){
      if(M.recording){Files.stop();return}
      if(M.clean){UI.clean(false);return}
      if(M.panel){UI.close();return}
      if(M.mode!=='stage'){UI.mode('stage');return}
      if(M.source!=='live'||M.jam){Transport.live(true);return}
    }
    if(form(e.target))return;
    if(LoomUI.key(e))return;
    if(e.altKey||e.metaKey)return;
    if(e.ctrlKey){
      if(k==='KeyZ'||k==='KeyY'){
        const rev=k==='KeyY'||e.shiftKey;
        if(M.mode==='pose')Poser.undo(rev);else if(M.mode==='compose')Sequence.roll(rev);else return;e.preventDefault()
      }
      if(k==='KeyS'&&M.mode==='compose'){e.preventDefault();Sequence.save()}
      return
    }
    if((k==='Enter'||k==='Space')&&(e.target?.matches('button')&&e.target.matches(':focus-visible')))return;
    if(k==='KeyO'){if(!e.repeat)MotionIO.capturing?MotionIO.end():MotionIO.begin();e.preventDefault();return}if(k==='KeyH'){if(!e.repeat)UI.clean();e.preventDefault();return}
    if(k==='KeyV'){if(!e.repeat)Files.record();e.preventDefault();return}
    if(M.panel==='help')return;
    if(k==='Enter'){e.preventDefault();if(!e.repeat)Transport.toggle();return}
    if(M.mode==='stage'&&movement.includes(k)){
       e.preventDefault();keyHeld(k,true);if(!e.repeat)Steps.keydown(k);return
    }
    if(e.repeat)return;
    if(k==='Space'){e.preventDefault();keyHeld(k,true);if(M.mode==='compose')Transport.toggle();else Steps.take('jump');return}
    if(/^Digit[0-9]$/.test(k)||/^Numpad[0-9]$/.test(k)){e.preventDefault();const id=Steps.actHot[(+k.slice(-1)+9)%10];if(id)Steps.take(id);return}
    if(k==='KeyC')UI.nextCamera();
    if(k==='KeyY')Transport.jam();
    if(k==='KeyR')UI.home();
    if(k==='KeyF')UI.full();
    if(k==='KeyP')Files.photo();
    if(k==='KeyB')UI.nextScene();
    if(k==='KeyM')UI.volume();
    if(k==='KeyL')UI.hold();
    if(k==='KeyK'&&M.mode==='pose')Poser.freeze();
    if(k==='KeyJ'&&M.mode==='pose'){Poser.visible=!Poser.state.show;UI.pose()}
    if(k==='KeyT'){prefs.ink=!prefs.ink;setInk(prefs.ink);savePrefs();M.dirty=true;note(prefs.ink?'赛璐璐描线':'柔和光影')}
    if(k==='KeyG')UI.mode(M.mode==='pose'?'stage':'pose');
    if(k==='KeyI')UI.mode(M.mode==='compose'?'stage':'compose');
    if(k==='Backspace'||k==='Delete'){if(M.mode==='compose'){e.preventDefault();Sequence.del()}}
    if(['Comma','Period'].includes(k)&&!['live','pose'].includes(M.source)){Transport.pause();Transport.goto(M.t+(k==='Comma'?-1:1)/30)}
 }
 function keyUp(e){LoomUI.keyRelease(e);Steps.keys.delete(e.code);keyHeld(e.code,false)}
 function seek(e,move=true){
    const bar=$('timeline'),q=bar.getBoundingClientRect();
    const f=clamp((e.clientX-q.left)/q.width);
    const t=M.duration*f;
    if(move)Transport.goto(t);
    $('railTip').style.display='block';$('railTip').style.left=f*100+'%';
    setLabel($('railTip'),commonTime(t,true))
 }
 function mount(){
    canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);
    // Browser chrome, other panels and captured drags may receive the
    // final event. The next button-free move also recovers a missed up.
    for(const typ of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(typ,up,true);
    window.addEventListener('pointermove',checkButtons,true);
    window.addEventListener('pagehide',clear);
    canvas.oncontextmenu=e=>e.preventDefault();
    canvas.addEventListener('wheel',e=>{e.preventDefault();Lens.zoom(e.deltaY*(e.deltaMode? .0375:.00135),e.clientX,e.clientY)},{passive:false});
    document.addEventListener('keydown',keyDown);
    document.addEventListener('keyup',keyUp);
    window.addEventListener('blur',clear);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
    const bar=$('timeline');
    bar.onpointerdown=e=>{
     if(M.mode==='pose'||!M.duration)return;
     e.preventDefault();bar.setPointerCapture(e.pointerId);scrub={was:M.running,move:0};
     if(scrub.was)Transport.pause();seek(e)
    };
    bar.onpointermove=e=>seek(e,!!scrub);
    bar.onpointerleave=e=>{if(!scrub)$('railTip').style.display='none'};
    bar.onpointerup=bar.onpointercancel=()=>{
      if(scrub?.was)Transport.resume();scrub=null;$('railTip').style.display='none'
    };
    bar.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight','Home','End'].includes(e.code)){
        e.preventDefault();e.stopPropagation();
        Transport.goto(e.code==='Home'?0:e.code==='End'?M.duration:M.t+(e.code==='ArrowLeft'?-1:1)*(e.shiftKey?.1:1))
      }
    };
    const padEl=$('pad');
    function steer(e){
      if(pad!==e.pointerId)return;
      const r=padEl.getBoundingClientRect(),x=(e.clientX-r.left-r.width*.5)/(r.width*.347),z=(r.top+r.height*.5-e.clientY)/(r.height*.347),s=Math.max(1,Math.hypot(x,z));
      Steps.setPad(x/s,z/s);
      padEl.querySelector('b').style.transform='translate('+x/s*r.width*.318+'px,'+(-z)/s*r.height*.318+'px)'
    }
    padEl.onpointerdown=e=>{pad=e.pointerId;padEl.setPointerCapture(pad);steer(e)};
    padEl.onpointermove=steer;
    padEl.onpointercancel=padEl.onlostpointercapture=padEl.onpointerup=e=>{pad=null;Steps.setPad(0,0);padEl.querySelector('b').style.transform='none'}
 }
 return {mount,clear,end,reconcile,nearestMarker,down,up,move}
})();
