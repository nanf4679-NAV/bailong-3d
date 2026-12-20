// A single, deterministic simulation ticks the editor, the offline viewer and the movie renderer.
const World=(()=>{
 let frameDt=0,wall=0,previousRoot=null,lastMatrix=null,transportT=0,perf=0,acc=0,frames=0,fps=0,first=true,freeze=0;
 let captureState=null,manual=null,stageData=null,glints=0;
 const v=V(),rot=Q(),wind=V();
 let backdrop=null;
 function macroRender(){
   if(!backdrop){
      const bg=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);
      const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
        depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:'varying vec2 v;void main(){vec3 a=vec3(.25,.364,.393),b=vec3(.051,.101,.124);gl_FragColor=vec4(mix(a,b,.72*v.y+.21*length(v-.5)),1.);}'
      }));
      quad.frustumCulled=false;bg.add(quad);backdrop={bg,ortho}
   }
   const prev=renderer.autoClear;renderer.setRenderTarget(null);renderer.autoClear=false;renderer.clear();
   // Direct capture has no cel edge pass. Preserve canvas alpha when
   // compositing a transparent opening over the studio backdrop.
   renderer.render(backdrop.bg,backdrop.ortho);
   for(const {display} of Loom.depthShells)display.material.blending=T.NormalBlending;
   try{renderer.render(mannequin,camera)}finally{
      for(const {display} of Loom.depthShells)display.material.blending=T.CustomBlending;
      renderer.autoClear=prev
   }
 }
 function drawOnly(){
   renderer.info.reset();Ink16.draw();
   const mode=Loom.values.wScope;
   if(mode.value&&Lens.cam.h>1.222)mode.value=0;
   if(mode.value)macroRender();
   else{film.render(scene,camera,Lens.dist);Loom.anatomy.draw()}
 }
 function stage(t,p,dt,seek){
   const energy=Score.energy(M.jam?M.t:t,M.studio),moving=M.source==='live'&&!!M.action;
   const a=Signals.energy(),accent=M.source==='main'?Math.exp(-5.46*(t*2%1)):(moving?a*.664:.12);
   const power=M.source==='main'?Math.max(0,...[4,8,16,24,32,40,46,48,56,64,76].map(x=>smooth((t-x+.066)/.093)*(1-smooth((t-x)/1.14)))):moving&&['wings','jump','spin','heart','kiss'].includes(M.action)?a:0;
   M.kick=clamp((energy[0]*.67+energy[2]*.39)*(.41+.74*accent)+.32*power+.33*(p.hit||0));
   const strength=moving?Math.max(.396,a*.863):M.source==='live'?.278:M.source==='pose'?.177:.176;
   M.heat=clamp(Math.max(strength,energy[0]*.4+energy[1]*.409+energy[2]*.243,p.aura*.83));
   const active=(M.source==='main'||M.jam||M.source==='reel'&&Sequence.timeline.some(c=>c.cutAt!=null))&&prefs.scene==='auto',phase=active?'auto':prefs.scene==='auto'?'moon':prefs.scene;
   const idx=active?['moon','tide','bloom','tide','dawn'][Math.min(4,Math.floor((t%80)/16))]:phase;
   const tint={moon:0x9dcaff,tide:0x74f6eb,bloom:0xffafdc,dawn:0xffc27e,void:0xf7e6ff}[idx]||0xa9ceff;
   actorPalette.value.lerp(new T.Color(tint),seek?1:blendRate(1.28,dt));
   actorParams.value.set(prefs.glow?M.kick:0,t,p.flush,p.eyes[5]);
   const hands=[Rigs.center('right'),Rigs.center('left')],feet=[Rigs.center('rightFoot'),Rigs.center('leftFoot')];
   stageData={time:t,beat:t*2,phase,quality:Gfx.level,energy:M.heat,root:p.root,hands:hands.map(w=>w.toArray()),feet:feet.map(w=>w.toArray()),burst:prefs.glow?power:0,
     trails:prefs.glow?M.source==='pose'?.035:M.source==='live'?(moving?.54:.166):.737:0,motion:prefs.glow?(preferQuiet&&!M.studio?.4:1):0,seek,dt};
   if(moonStage)moonStage.tick(stageData);
   if(typeof FX!=='undefined')FX.tick(stageData)
 }
 function animate(p,dt,seek=false,opt={}){
   Rigs.attach(p);
   const free=M.source==='live',posing=M.source==='pose',t=opt.time??(free||posing?M.now:M.t);
   if(seek)resetDrape();
   const newPose=Transport.settle();seek=seek||newPose;
   Loom.anatomy.update(dt,seek);
   Loom.bodyHull.update();
   const staticOnly=!Loom.anatomy.busy&&!Loom.busy&&!free&&!posing&&!M.running&&!M.studio&&!M.active&&!M.transition;
   freeze=staticOnly?freeze+dt:0;
   const windPower=(posing?.265:free?.832:1.12)*prefs.wind+(p.fan||0)*.31;
   // Wall time still advances the transport. Bound the number of expensive
   // catch-up solves after an OS scheduling stall or a GPU readback.
   const maxSolve=M.studio||fixed?.083:1/30;
   const fxDt=staticOnly&&freeze>.55&&!seek?0:Math.max(0,Math.min(maxSolve,dt));
   rhythm.value=t;breeze.value=Loom.conf.windOn?clamp(windPower*Loom.conf.breeze*1.42,0,2.17):0;
   if(typeof SilkRig!=='undefined')SilkRig.update(fxDt,seek,p);
   if(fxDt>0)motionStep(fxDt);else if(seek)motionStep(1/80);
   Loom.pendants.update(Math.min(dt,maxSolve),seek,t);
   Controls.reconcile();
   if(M.abrupt>0)--M.abrupt;
   Lens.update(dt,seek||opt.hard||first||!!opt.cam,opt.cam);
   stage(t,p,dt,seek);
   if(opt.draw!==false)drawOnly();
   if(!M.studio&&typeof MotionIO!=='undefined'&&MotionIO.capturing)MotionIO.grab();
   if(!M.studio&&!opt.delayed){UI.render(first);LoomUI.render()}
   first=false;M.frame++;
 }
 function step(dt,hard=false){
    M.now+=dt;Steps.gamepad(dt);LoomUI.moveKeys(dt);
    const p=Transport.clock(dt);
    animate(p,dt,false,{hard});
    return M.frame
 }
 function raf(t){
   const el=wall?max(.0001,(t-wall)*.001):1/60;wall=t;
   if(!M.baking&&(!document.hidden||M.recording)){
    const dt=Math.min(.098,el);acc+=el;frames++;
    if(acc>1){fps=frames/acc;acc=frames=0}
    Gfx.adjust(el);
    step(dt)
   }
   requestAnimationFrame(raf)
 }
 function preview(t,options={}){
   const {cam=null,source='main',dt=1/30,seek=false,draw=true,pose=null}=options;
   M.source=source;M.t=t;M.now=options.now??t;M.studio=options.studio??M.studio;
   if(!!options.director&&Lens.mode!=='director')Lens.pick('director',true);
   const p=pose?makePose(pose):Transport.sample(source,t);
   const data=Array.isArray(cam)?Lens.shot(cam[2],cam[3],cam[4],cam[5],cam[0],cam[1],cam[6]||0,cam[7]||0):cam;
   animate(p,dt,seek,{draw,cam:data,time:t,hard:true,delayed:options.delayed})
 }
 function boot(){
   renderer.info.autoReset=false;
   Gfx.configure();UI.bootstrap();Steps.home(true);
   Rigs.attach(Drift15(0));
   Lens.pick('hero',true);LoomUI.mount();step(.002,true);
   const sp=$('splash');sp.classList.add('leave');
   if(!fixed){
     setTimeout(()=>{sp.hidden=true},540);
     requestAnimationFrame(raf)
   }else sp.hidden=true;
   window.ready=true
 }
 return {boot,drawOnly,step,preview,animate,get fps(){return fps},get effects(){return stageData}}
})();
if(fixed){
 window.lab={Ink16,Flow13,grabChain,releaseChain,brushHome,simulate,get dragged(){return dragged},figure,head,Porcelain13,Loom,LoomUI,clothPlanes,strands,M,Steps,Sequence,Poser,Transport,World,Lens,Rigs,UI,Score,Controls,Gfx,stage:moonStage,Files,Director,makePose,poseMix,moonDance,joints3,jointMap,rigBones,poseMatrices,handDigits,idleHands,companionFrame,stamps,ray,renderer,camera,mannequin,scene,film,canvas,render:World.drawOnly,
  motion:typeof MotionIO!=='undefined'?MotionIO:null,prefs,BeatPlan,get last(){return M.last},
  jump(n=1,dt=1/30){for(let i=0;i<n;i++)World.step(dt)},
  info(){return {m:M.mode,src:M.source,t:M.t,root:M.last?.root,camera:Lens.cam,renderer:renderer.info.render,mem:renderer.info.memory,action:M.action,frame:M.frame}}};
 window.forceDraw=World.drawOnly;window.cacheStats=window.lab.info
}
try{World.boot()}catch(e){sceneError(e);throw e}
