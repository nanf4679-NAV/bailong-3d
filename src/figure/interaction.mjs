if(fixed)document.body.classList.add('fixed');
else{
 const el=id=>document.getElementById(id),button=(id,fn)=>el(id).onclick=fn,pressed=(id,b)=>el(id).setAttribute('aria-pressed',String(b));
 const zoneNames=['转动视角','发丝','发丝','衣袖','衣袖','裙摆','身体','龙翼','龙尾','小云团'];
 const touches=new Map(),caster=new T.Raycaster(),hud=el('touch');
 let active=null,pinch=null,auto=false,alive=!matchMedia('(prefers-reduced-motion: reduce)').matches,mode='all',clean=false;
 const isSmall=()=>innerWidth<=810,flat=()=>innerHeight<=600&&innerWidth>innerHeight;
 const slowDevice=matchMedia('(pointer:coarse)').matches;
 if(slowDevice)el('guide').innerHTML='<b>拖动角色互动 · 滑动空白处旋转 · 双指缩放</b>';
 let hold=false;
 const guide=el('guide'),initialHint=guide.innerHTML;
 button('hold',()=>{
   hold=!hold;pressed('hold',hold);
   if(!hold){unpinChains();unpinFabric();for(const st of state)st.goal.setScalar(0)}
   guide.innerHTML=hold?'<b>定姿已开启 · 松手保留，关闭后自然垂落</b><br><span>拖动其他部位继续调整 · 相机按钮保存画面</span>':initialHint
 });
 button('save',()=>{
   draw(cam.a,cam.e,cam.h,cam.y,cam.x,cam.z);
   canvas.toBlob(b=>{
     if(!b)return;
     const url=URL.createObjectURL(b),a=document.createElement('a');
     a.download='白龙娘-'+Date.now()+'.png';a.href=url;a.click();
     setTimeout(()=>URL.revokeObjectURL(url),7000);
   },'image/png')
 });
 if(!document.fullscreenEnabled)el('full').hidden=true;
 const openViews=[false,false];
 let poseTransition=null;
 function stopTransition(){poseTransition=null}
 function handPreset(extend){
   const side=selected.side;stopTransition();
   const tracks=handDigits.filter(f=>f.side===side).map(f=>({f,from:f.angles.slice(),dest:extend==='friendly'?salute(f):extend?curlAt(f,-1):openHandPose()}));
   openViews[side]=!!extend;
   pick(side?'cloudHand':'lockHand');
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){
     for(const {f,dest} of tracks)moveFinger(f,dest);
     fingerUI()
   }else poseTransition={tracks,start:performance.now()};
 }
 const study={
   comb:['Head',.025,.009,2.484,5.965,-.302,.348,2.005],
   cascades:['Head',-.297,.016,1.862,4.726,-.939,-.227,1.316],
   hem:['UpperArm.L',.025,.023,4.217,4.235,.602,.568,2.39],
   portrait:['Head',.011,.006,1.09,6.244,-.13,.364,.922],
   gaze:['Head',.054,.012,1.88,6.463,-.063,.17,1.53],
   sash:['Hips',-.32,.094,1.79,4.112,.032,.266,1.46],
   pearl:['TailBase',2.551,.13,3.43,3.404,1.021,-.752,2.59],
   shoe:['Foot.R',-.498,.394,1.071,.431,-.236,.768,.91]
 };
 function showStudy(id){
   if(id==='tidy'){stopAction();brushHome();return}
   if(id==='ink'){
     if(inspect)toggleBody(false);
     setInk(!inkOn);return
   }
   if(!study[id])return;
   stopAction();bodyMode(false);if(inspect)toggleBody(false);pick(id)
 }
 el('studyPick').onchange=e=>{
   const id=e.target.value;e.target.selectedIndex=0;e.target.blur();showStudy(id)
 };
 function viewOf(id){
   const ar=camera.aspect,b=clean?0:flat()?.013:Math.min(.215,(isSmall()?109:90)/innerHeight);
   const top=clean||flat()?.013:(isSmall()?66:15)/innerHeight;
   const h=max(8.25/(1-b-top),4.966/ar);
   if(innerWidth<=640&&id==='all'&&document.body.classList.contains('inPose')){
      const f=max(8.23/max(.38,1-353/innerHeight),4.55/ar);
      return {z:0,a:.012,e:.063,h:f,y:3.47+90*f/innerHeight,x:0}
   }
   if(id==='lockHand'||id==='cloudHand'){
     const lock=id==='lockHand',height=max(.761/(1-b-top),.693/ar);
     if(openViews[lock?0:1]){
       const zoom=max(.644/(1-b-top),.592/ar);
       return {a:lock?-.82:-.81,e:lock?.325:.91,h:zoom,y:(lock?5.523:5.565)-.5*zoom*(b-top),x:lock?-.586:1.233,z:lock?.54:.645}
     }
     return {a:lock?.56:-.118,e:lock?.105:.128,h:height,y:(lock?5.502:5.580)-.47*height*(b-top),x:lock?-.588:1.231,z:lock?.534:.630}
   }
   if(study[id]){
     const [name,a,e,size,Y0,X0,Z0,width]=study[id],h=max(size/(1-b-top),width/ar);
     const v=V(X0,Y0,Z0).applyMatrix4(poseMatrices[jointMap[name]]);
     return {a,e,h,y:v.y-.5*h*(b-top),x:v.x,z:v.z}
   }
   if(id==='face'){
     const size=max(3.12/(1-b-top),2.04/ar);
     return {z:.135,a:.012,e:.014,h:size,y:5.952-.5*size*(b-top),x:ar>.87?.116:-.025}
   }
   return {z:0,a:id==='back'?PI:.012,e:id==='back'?.094:.063,h,y:3.484-.49*h*(b-top),x:0}
 }
 let to=viewOf('all'),cam={...to};
 const pick=(id)=>{
   stopSpin();mode=id;to=viewOf(id);document.body.classList.toggle('inStudy',!!study[id]);
   if(id==='lockHand'||id==='cloudHand'||id==='face'){
     const m=id==='face'?poseMatrices[jointMap.Head]:new T.Matrix4();
     const v=V(to.x,to.y,to.z).applyMatrix4(m);
     to.x=v.x;to.y=v.y;to.z=v.z;
   }
   panelOpen=id==='lockHand'||id==='cloudHand';
   if(panelOpen)bodyMode(false);
   if(panelOpen)selectDigit(handDigits[(id==='lockHand'?0:5)+selected.fi]);
   fingerUI();
   to.a=cam.a+atan2(sin(to.a-cam.a),cos(to.a-cam.a));
   for(let c of ['all','face','back'])pressed(c,id===c)
 };
 let panelOpen=false,selected=handDigits[1];
 const meter=el('curl');
 const digitBtns=fingerNames.map((name,i)=>{
    const b=document.createElement('button');b.innerText=name;
    b.onclick=()=>selectDigit(handDigits[selected.side*5+i]);el('digits').appendChild(b);return b
 });
 function selectDigit(f){selected=f;fingerUI()}
 function fingerUI(){
   el('gesture').hidden=!panelOpen;pressed('hands',panelOpen);
   document.body.classList.toggle('inHands',panelOpen);
   if(!panelOpen)return;
   pressed('focusR',selected.side===0);pressed('focusL',selected.side===1);
   for(let k=0;k<5;k++)digitBtns[k].setAttribute('aria-pressed',String(k===selected.fi));
   meter.value=round(curlLevel(selected)*100);
   meter.setAttribute('aria-label',selected.label+' 弯曲');
 }
 button('hands',()=>pick(panelOpen?(selected.side===0?'cloudHand':'lockHand'):'lockHand'));
 button('focusL',()=>pick('cloudHand'));button('focusR',()=>pick('lockHand'));
 button('extendHand',()=>handPreset(true));
 button('clearHand',()=>handPreset(false));
 meter.oninput=()=>{stopTransition();adjustCurl(selected,Number(meter.value)/100)};
 meter.onchange=fingerUI;
 meter.onkeydown=e=>{if(e.code.startsWith('Arrow')||['PageUp','PageDown','Home','End'].includes(e.code))e.stopPropagation()};
 button('clearDigit',()=>{stopTransition();moveFinger(selected,openHandPose());fingerUI()});


 let poseMode=false,focusJoint=joints3.find(j=>j.key==='Shin.R');
 const picker=el('jointPicker'),axesUI=el('axisList');
 for(const j of joints3)picker.add(new Option(j.label,j.key));
 const diagram=document.createElement('canvas');
 diagram.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:1;width:100%;height:100%';
 diagram.className='ui';document.body.appendChild(diagram);
 const ink=diagram.getContext('2d');let pins=[],bonesOn=true;
 button('drawRig',()=>{bonesOn=!bonesOn;pressed('drawRig',bonesOn)});
 function drawJoints(){
    pins=[];diagram.hidden=!poseMode||!bonesOn||clean;
    if(diagram.hidden)return;
    const dpr=Math.min(2,devicePixelRatio);
    if(diagram.width!==Math.round(innerWidth*dpr)||diagram.height!==Math.round(innerHeight*dpr)){
      diagram.width=Math.round(innerWidth*dpr);diagram.height=Math.round(innerHeight*dpr);
    }
    ink.setTransform(dpr,0,0,dpr,0,0);ink.clearRect(0,0,innerWidth,innerHeight);
    function project(p,i){
       const q=p.clone();
       if(inspect)q.y-=.039;
       q.applyMatrix4(poseMatrices[i]).project(camera);
       return {x:(1+q.x)*innerWidth*.5,y:(1-q.y)*innerHeight*.5}
    }
    ink.lineCap='round';
    for(const j of joints3){
      if(inspect&&/Wing|Tail/.test(j.key))continue;
      const b=rigBones[j.i],u=project(b.head,j.i),v=project(b.tail,j.i),sel=focusJoint===j;
      ink.beginPath();ink.moveTo(u.x,u.y);ink.lineTo(v.x,v.y);
      ink.lineWidth=sel?5:3.25;ink.strokeStyle='#24203b80';ink.stroke();
      ink.lineWidth=sel?3:1.55;ink.strokeStyle=sel?'#ffce8e':'#acedeec9';ink.stroke();
      pins.push({...u,j});
    }
    for(const {x,y,j} of pins){
      const sel=focusJoint===j;
      ink.fillStyle=sel?'#ffd79f':'#9af0ef';ink.strokeStyle='#282b46';ink.lineWidth=1.6;
      ink.beginPath();ink.arc(x,y,sel?5.6:3.6,0,TAU);ink.fill();ink.stroke();
      if(sel){ink.beginPath();ink.arc(x,y,9.5,0,TAU);ink.strokeStyle='#ffdda1';ink.stroke()}
    }
 }
 function pickPin(x,y){
    let best=slowDevice?15:10,hit=null;
    for(const p of pins){
       const d=Math.hypot(x-p.x,y-p.y);
       if(d<best){best=d;hit={bodyIndex:p.j.i}}
    }
    return hit
 }


 function syncAxes(){
   const a=jointAngles[focusJoint.key];
   [...axesUI.children].forEach((row,i)=>{row.children[1].value=a[i];row.lastChild.textContent=Math.round(a[i])+'°'})
 }
 function chooseJoint(j){
   focusJoint=j;picker.value=j.key;axesUI.replaceChildren();
   const labels=j.key.startsWith('Shin')?['屈膝']:j.key.startsWith('Thigh')?['抬腿','旋转','侧摆']:j.key.startsWith('Forearm')?['屈伸','旋转']:['屈伸','转动','侧摆'];
   j.ranges.forEach(([lo,hi],i)=>{
     const row=document.createElement('label'),slider=document.createElement('input');
     row.textContent=labels[i];slider.type='range';slider.min=lo;slider.max=hi;
     slider.onkeydown=e=>{if(e.code.startsWith('Arrow'))e.stopPropagation()};
     slider.oninput=()=>{jointAngles[j.key][i]=+slider.value;updateRig();syncAxes()};
     row.append(slider,document.createElement('output'));axesUI.appendChild(row)
   });syncAxes()
 }
 function bodyMode(on){
   if(!on){pins=[];diagram.hidden=true}
   poseMode=on;pressed('jointMode',on);el('posePanel').hidden=!on;document.body.classList.toggle('inPose',on);
   if(on){pick('all');chooseJoint(focusJoint)}else if(mode==='all'&&innerWidth<=640)to=viewOf('all')
 }
 picker.onchange=()=>chooseJoint(joints3.find(j=>j.key===picker.value));
 button('jointMode',()=>bodyMode(!poseMode));button('poseExit',()=>bodyMode(false));
 button('axisClear',()=>{jointAngles[focusJoint.key]=[0,0,0];updateRig();syncAxes()});
 function resetJoints(){for(const j of joints3)jointAngles[j.key]=[0,0,0];updateRig();syncAxes()}
 button('jointsClear',resetJoints);
 button('legTest',()=>{
   resetJoints();if(!inspect)toggleBody(true);
   jointAngles['Thigh.R'][0]=38;jointAngles['Shin.R'][0]=79;jointAngles['Foot.R'][0]=-21;
   chooseJoint(joints3.find(j=>j.key==='Shin.R'));updateRig();pick('all');to.a=-.94
 });
 function startJoint(hit,x,y,pointer){
    if(!poseMode||!hit)return false;
    const id=hit.bodyIndex;
    let j=joints3.find(o=>o.i===id);
    if(!j&&rigBones[id]?.flex)j=joints3.find(o=>o.i===handDigits[rigBones[id].digit].wrist);
    if(!j)return false;
    chooseJoint(j);
    active={id:pointer,part:0,j,start:{x,y},base:jointAngles[j.key].slice(),label:j.label};
    document.body.dataset.grab=j.label;show(j.label,x,y);return true;
 }
 button('friendly',()=>handPreset('friendly'));
 button('tuck',()=>{
   stopTransition();const thumb=handDigits[selected.side*5];selectDigit(thumb);
   poseTransition={tracks:[{f:thumb,from:thumb.angles.slice(),dest:tucked(thumb)}],start:performance.now()}
 });


 function freeView(){mode='free';for(let c of ['all','face','back'])pressed(c,false)}
 function stopSpin(){auto=false;pressed('spin',false)}
 function resetDrag(){
   stopTransition();bodyMode(false);resetJoints();openViews.fill(false);restoreDigits();clearTake();resetChains();resetFabric();touches.clear();pinch=null;active=null;hud.style.display='none';
   for(let a of state){a.pos.setScalar(0);a.speed.setScalar(0);a.goal.setScalar(0);a.trail.setScalar(0)}
 }
 function zoom(factor,x=innerWidth/2,y=innerHeight/2){
   freeView();
   const before=to.h;
   to.h=clamp(to.h*factor,.627,Math.max(13.2,5.67/camera.aspect));
   const dx=(x-innerWidth*.5)*(before-to.h)/innerHeight;
   to.y=clamp(to.y-(y-innerHeight*.5)*(before-to.h)/innerHeight,.21,6.96);
   to.x=clamp(to.x+dx*cos(cam.a),-1.97,1.97)
 }
 for(const id of ['all','face','back'])button(id,()=>pick(id));
 button('spin',()=>{auto=!auto;pressed('spin',auto);freeView()});
 function toggleBody(on){
   stopAction();inspectForm(on);pressed('form',on);
   el('form').textContent=on?'着装':'素体';
   guide.innerHTML=on?'<b>素体检查 · 拖动旋转</b><br><span>滚轮缩放 · 右键平移 · B 返回着装</span>':hold?'<b>定姿已开启 · 松手保留</b><br><span>拖动其他部位继续调整</span>':initialHint;
   el('hold').disabled=on;
 }
 button('form',()=>toggleBody(!inspect));
 button('reset',()=>{hold=false;pressed('hold',false);toggleBody(false);resetDrag();pick('all')});
 button('zoomin',()=>zoom(.762));button('zoomout',()=>zoom(1.3125));
 button('life',()=>{alive=!alive;pressed('life',alive)});
 pressed('life',alive);
 button('clean',()=>{clean=!clean;document.body.classList.toggle('hide',clean);if(mode!=='free')pick(mode)});
 button('show',()=>el('clean').click());
 button('full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}});
 window.addEventListener('resize',()=>{resize();if(mode!=='free')pick(mode)});
 const mouse=(x,y)=>new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight);
 // Pick the visible, deformed surface, including the original position of the point under the pointer.
 const pixel=new T.WebGLRenderTarget(1,1,{depthBuffer:true,magFilter:T.NearestFilter,minFilter:T.NearestFilter});
 const bytes=new Uint8Array(4),pickMats=new Map(),pickScene=new T.Scene();
 for(const o of mannequin.children){
   const id=o.userData.region;if(!id)continue;
   if(!pickMats.has(id)){
     const st=state[id===1?2:id];
     const uniforms={editRig:{value:0},cloudModel:companionFrame,posture:{value:poseMatrices},inspecting:inspection,boneMap:{value:bones},fabricMap:{value:fabricMap},grasp:{value:st.origin},pull:{value:st.pos},follow:{value:st.trail},lean:{value:state[6].pos},lag:{value:state[6].trail},timeMotion:rhythm,wind:breeze};
     const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
       vertexShader:'#define PART '+id+'\n'+motionCode+'\n varying vec3 originPos; varying float picked; varying float segment; void main(){vec4 w=bodyW;segment=bodyID.x;float hi=w.x;           if(w.y>hi){segment=bodyID.y;hi=w.y;}           if(w.z>hi){segment=bodyID.z;hi=w.z;}           if(w.w>hi)segment=bodyID.w;           picked=(PART==3||PART==4)&&joints.x>=0.?113.+floor(joints.y/32.):joints.y;originPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(posePoint(position),1.);}',
       fragmentShader:`uniform float editRig;varying vec3 originPos; varying float picked; varying float segment;
        void main(){
          if(editRig>.5){gl_FragColor=vec4(0.,0.,0.,(130.+floor(segment+.5))/255.);return;}vec3 p=originPos;
          if(abs(picked-6.)<.01 && p.y>5.14 && p.y<5.94 && p.z>.14 && (p.x>1.04||(p.x<-.12&&p.x>-.92))){
            float s=step(.96,p.x);
            gl_FragColor=vec4((p-vec3(mix(-.92,1.04,s),5.14,.14))/.8,(110.+s)/255.);
          }else gl_FragColor=vec4((p+vec3(3.,0.,3.))/vec3(6.,8.,6.),picked/255.);
        }`});
     pickMats.set(id,m)
   }
   const item=new T.Mesh(o.geometry,pickMats.get(id));item.frustumCulled=false;item.userData.layer=o.userData.layer;pickScene.add(item)
 }
 function ray(x,y){
   camera.setViewOffset(innerWidth,innerHeight,Math.floor(x),Math.floor(y),1,1);
   try{
     for(const o of pickScene.children){o.visible=!inspect||!!o.userData.layer;o.position.y=inspect?-.039:0}
     for(const m of pickMats.values())m.uniforms.editRig.value=poseMode?1:0;
     renderer.setRenderTarget(pixel);renderer.render(pickScene,camera);
     renderer.readRenderTargetPixels(pixel,0,0,1,1,bytes);
   }finally{
     renderer.setRenderTarget(null);camera.clearViewOffset()
   }
   const code=bytes[3],chain=strands[code-20],region=code>=113&&code<=118?(code<116?3:4):chain?(chain.tail?8:2):code;
   if(code>=130)return {bodyIndex:code-130};
   if(code===110||code===111){
     const side=code-110,point=V(side?1.04:-.92,5.14,.14).addScaledVector(V(bytes[0],bytes[1],bytes[2]),.8/255);
     const {f,joint,u,dist}=nearestDigit(point,side,true);
     const canDrag=dist<f.r*1.67&&(joint||u>.034||dist<f.r*1.09);
     return {object:{userData:{region:6}},point,grip:canDrag?armCursor(f,joint,u,point):null}
   }
   return region&&region<=11?{code,object:{userData:{region}},point:V(6*bytes[0]/255-3,8*bytes[1]/255,6*bytes[2]/255-3)}:null;
 }
 function stopAction(){
   if(active?.chain)releaseChain(hold);
   if(active?.fabric)dropFabric(hold);
   if(active?.part&&!hold)state[active.part].goal.setScalar(0);
   active=null;hud.style.display='none';document.body.dataset.grab=''
 }
 function pinchInfo(){
   let [a,b]=touches.values();
   return {d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}
 }
 const show=(name,x,y)=>{
   hud.style.display='block';hud.innerText=name;
   hud.style.left=clamp(x+15,4,innerWidth-126)+'px';hud.style.top=clamp(y-40,6,innerHeight-48)+'px';
 };
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerdown=e=>{
   e.preventDefault();canvas.setPointerCapture(e.pointerId);
   const x=e.clientX,y=e.clientY;
   touches.set(e.pointerId,{x,y});
   stopSpin();stopAction();
   if(touches.size>=2){pinch=pinchInfo();return}
   const pan=e.button===2||e.button===1||e.shiftKey;
   const hit=pan||e.altKey?null:(poseMode&&pickPin(x,y)||ray(x,y));
   if(startJoint(hit,x,y,e.pointerId))return;
   if(hit?.grip){
     stopTransition();
     const grip=hit.grip,f=grip.f,label=f.label;
     active={id:e.pointerId,part:0,grip,start:{x,y},label};
     selectDigit(f);show(label,x,y);document.body.dataset.grab=label;return
   }
   let part=inspect?0:hit?.object.userData.region||0;
   if(part===1||part===11)part=2;if(part===10)part=5;
   if(part===6&&hit.point.y<3.89)part=0;
   const label=pan?'平移':zoneNames[part];
   active={id:e.pointerId,part,pan,start:{x,y},label};
   if(part){
     const s=state[part];if(!hold||s.pos.lengthSq()<.0001||hit.point.distanceTo(s.origin)>.94)s.origin.copy(hit.point);active.offset=hold?s.pos.clone():V();
     s.speed.setScalar(0);s.goal.copy(s.pos);
     active.right=V(1,0,0).applyQuaternion(camera.quaternion);
     active.up=V(0,1,0).applyQuaternion(camera.quaternion);
     active.depth=cam.h/innerHeight;
     if(part===3||part===4){
       pickFabric(part,hit.point,hit.code);active.fabric=true;active.offset.setScalar(0);s.goal.setScalar(0)
     }
     if(part===2||part===8){
       grabChain(part,hit.point,hit.code);active.chain=true;active.offset.setScalar(0);s.goal.setScalar(0)
     }
     show(label,x,y)
   }
   document.body.dataset.grab=label
 };
 canvas.onpointermove=e=>{
   let prev=touches.get(e.pointerId);
   if(!prev)return;
   let x=e.clientX,y=e.clientY,dx=x-prev.x,dy=y-prev.y;
   touches.set(e.pointerId,{x,y});
   if(touches.size>1){
     const now=pinchInfo();
     if(pinch&&now.d>0){
       zoom(pinch.d/now.d,now.x,now.y);
       to.y=clamp(to.y+(now.y-pinch.y)*to.h/innerHeight,.18,6.97);
       to.x=clamp(to.x-(now.x-pinch.x)*to.h*cos(to.a)/innerHeight,-2,2)
     }
     pinch=now;return
   }
   if(!active||e.pointerId!==active.id)return;
   if(active.j){
     const {j,base,start}=active;
     const angle=jointAngles[j.key];
     angle[0]=clamp(base[0]+(start.y-y)*.54,...j.ranges[0]);
     const k=j.ranges.length-1;
     if(k)angle[k]=clamp(base[k]+(x-start.x)*.4,...j.ranges[k]);
     updateRig();syncAxes();show(j.label,x,y);return
   }
   if(active.grip){
     solveCursor(active.grip,x-active.start.x,y-active.start.y);
     fingerUI();show(active.label,x,y);return
   }
   if(!active.part){
     freeView();
     if(active.pan){
       to.y=clamp(to.y+dy*cam.h/innerHeight,.2,7);to.x=clamp(to.x-dx*cam.h*cos(to.a)/innerHeight,-2,2)
     }else{
       to.a-=dx*4.27/min(innerWidth,innerHeight);
       to.e=clamp(to.e+dy*2.48/innerHeight,-.53,1.22);
     }
     return
   }
   const i=active.part,st=state[i];
   const goal=st.goal.copy(active.right).multiplyScalar((x-active.start.x)*active.depth).addScaledVector(active.up,-(y-active.start.y)*active.depth);
   const limit=[0,0,1.27,1.46,1.46,.588,.476,.89,.952,.937][i];
   if(i===6)goal.y*=.55;
   const l0=active.offset.length();if(l0>0)goal.addScaledVector(active.offset,limit*Math.atanh(min(.98,l0/limit))/l0);
   const D=goal.length();
   if(D>0)goal.multiplyScalar(limit*Math.tanh(D/limit)/D);
   if(active.fabric&&clothGrip)clothGrip.delta.copy(goal);
   if(active.chain&&dragged)dragged.delta.copy(goal).applyQuaternion(Q().setFromRotationMatrix(poseMatrices[i===8?jointMap.TailBase:jointMap.Head]).invert());
   show(active.label,x,y);
 };
 function endPointer(e){
   if(!touches.has(e.pointerId))return;
   touches.delete(e.pointerId);pinch=null;stopAction()
 }
 canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=endPointer;
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*(e.deltaMode?.039:.00117)),e.clientX,e.clientY)},{passive:false});
 canvas.ondblclick=e=>{
   const hit=ray(e.clientX,e.clientY);
   if(poseMode)return;
   if(hit?.grip){moveFinger(hit.grip.f,openHandPose());fingerUI()}
   else if(!panelOpen)el('reset').click()
 };
 window.addEventListener('blur',()=>{stopAction();touches.clear();pinch=null});
 window.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.code==='Space'&&e.target.tagName==='BUTTON')return;
   if(e.repeat&&e.code==='KeyT')return;
   const macro={KeyT:'ink',KeyV:'portrait',Digit7:'gaze',Digit8:'sash',Digit9:'pearl',Digit0:'shoe'}[e.code];
   if(macro){
     e.preventDefault();showStudy(macro);return
   }
   if(['Digit4','Digit5'].includes(e.code)){
     pick(e.code==='Digit4'?'lockHand':'cloudHand');e.preventDefault();return
   }
   if(e.repeat&&e.code==='KeyI')return;
   const lookup={KeyI:'idleToggle',KeyB:'form',KeyP:'hold',KeyS:'save',KeyR:'reset',KeyH:'clean',KeyF:'full',Space:'spin',Digit6:'jointMode',Digit1:'all',Digit2:'face',Digit3:'back',Equal:'zoomin',Minus:'zoomout'};
   if(e.target.tagName==='SELECT'&&e.code.startsWith('Arrow'))return;
   if(lookup[e.code]){el(lookup[e.code]).click();e.preventDefault()}
   if(e.code==='ArrowLeft'||e.code==='ArrowRight'){freeView();stopSpin();to.a+=e.code==='ArrowRight'?.235:-.235}
 });
// Autoplay is deliberately independent of the ambient wind switch.
 let idleEnabled=alive,idleAt=0,oneShotEnd=0,idleNow=quietPose,fadeFrom=quietPose;
 let blendAge=0,blendSpan=.52,pauseAfter=0,wasPlaying=false,idleStatus='';
 const cueNames=['逗云','舒翼','侧耳','致意'];
 const idleToggle=el('idleToggle'),idlePick=el('idlePick');
 function idleBlend(span=.56){
   fadeFrom=idleNow;blendAge=0;blendSpan=span
 }
 function clearTake(){
   idleAt=0;oneShotEnd=0;pauseAfter=0;wasPlaying=false;
   idleNow=quietPose;idleBlend();idleApply(quietPose)
 }
 function idleUI(reason){
   const on=idleEnabled||!!oneShotEnd,word=reason||(on?cueNames[Math.floor(idleAt/9)%4]:'动作');
   const key=+on+'/'+word;
   if(key===idleStatus)return;
   idleStatus=key;
   idleToggle.title=(on?'停止待机':'开启待机')+'（I）';
   idleToggle.setAttribute('aria-label',idleToggle.title);pressed('idleToggle',on);
   el('idleName').textContent=word;
   idlePick.disabled=!!reason;el('cueLabel').title=reason?'退出定姿或姿势编辑，清除手动关节角度后可点播':'选择动作，关闭待机时单次播放';
 }
 button('idleToggle',()=>{
   if(idleEnabled||oneShotEnd){idleEnabled=false;oneShotEnd=0}
   else{idleEnabled=true;idleAt=0;pauseAfter=0}
   idleBlend();idleStatus=''
 });
 idlePick.onchange=()=>{
   if(idlePick.value==='')return;
   idleAt=9*Number(idlePick.value);oneShotEnd=idleEnabled?0:idleAt+9;
   idlePick.selectedIndex=0;idlePick.blur();pauseAfter=0;idleBlend(.38);idleStatus=''
 };
 function advanceIdle(dt){
   const editing=inspect||poseMode||panelOpen||!!poseTransition;
   const custom=joints3.some(j=>jointAngles[j.key].some(v=>abs(v)>1e-6));
   const blocked=editing||custom;
   const taken=!!(active?.part||active?.grip);
   if(taken)pauseAfter=1.03;else pauseAfter=max(0,pauseAfter-dt);
   const want=(idleEnabled||!!oneShotEnd)&&!blocked;
   idleUI(hold?'定姿':editing?'编辑':custom?'手动':'');
   // Orbiting a camera leaves the performance alone. A grabbed lock of
   // hair, cloth or digit keeps the pose at the exact frame of contact.
   if(!blocked&&(taken||hold||pauseAfter>0)&&want){
     if(active?.grip)idleBones(idleNow);
     return
   }
   if(wasPlaying!==want){idleBlend(editing?.28:.54);wasPlaying=want}
   blendAge=min(blendSpan,blendAge+dt);
   if(want){
     idleAt+=dt;
     if(oneShotEnd&&idleAt>=oneShotEnd){
       idleAt=0;oneShotEnd=0;wasPlaying=false;idleBlend(.43)
     }else if(!oneShotEnd&&idleAt>=idleLength)idleAt-=idleLength
   }
   if(!wasPlaying&&idleNow===quietPose){
     closeLids(hold||!alive||inspect||active||poseMode||panelOpen?0:naturalBlink(rhythm.value));return
   }
   const target=wasPlaying?idleSample(idleAt):quietPose;
   idleNow=idleMix(fadeFrom,target,satEase(blendAge/blendSpan));
   idleApply(idleNow)
 }
 idleUI('');
 let last=performance.now(),run=0,frames=0;
 function tick(now){
    requestAnimationFrame(tick);
    const dt=clamp((now-last)/1000,.0001,.065);last=now;
    if(document.hidden)return;
    if(poseTransition){
      const t=satEase((now-poseTransition.start)/360);
      for(const {f,from,dest} of poseTransition.tracks)moveFinger(f,handMotion(f,from,dest,!f.fi&&poseTransition.tracks.length>1&&dest[0]>0?satEase((t-.30)/.70):t));
      if(t>=1)stopTransition();
      fingerUI();
    }
    if(auto)to.a+=dt*.362;
    rhythm.value+=dt;
    breeze.value=mix(breeze.value,alive?1:0,1-Math.exp(-7*dt));
    advanceIdle(dt);
    if(!inspect)motionStep(dt);
    const k=1-Math.exp(-(touches.size?20:9)*dt);
    for(const key of Object.keys(cam))cam[key]=mix(cam[key],to[key],k);
    draw(cam.a,cam.e,cam.h,cam.y,cam.x,cam.z);
    drawJoints();
    if(run>3.44){
      if(frames/run<23&&scaleQuality>.58){scaleQuality*=.782;resize()}
      frames=run=0
    }
    run+=dt;frames++
 }
 requestAnimationFrame(tick)
}
