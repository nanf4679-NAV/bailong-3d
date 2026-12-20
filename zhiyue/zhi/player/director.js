// Shot list in 4/4 time. Each endpoint = [vertical span, focus height, azimuth, elevation, roll, lead, lens].
const Director=(()=>{
 const scenes=[
 [0,2,'face',[2.21,.026,-.103,.015,-.043,.038,13.2],[1.77,.037,.056,.0,-.013,-.051,13.2]],
 [2,4,'body',[5.2,4.94,.411,.076,.073,.22,23],[6.24,4.52,.185,.013,.036,.06,23]],
 [4,8,'body',[9.91,3.23,-.39,.112,-.065,-.31,26],[8.36,3.56,.074,.043,.0,.045,24]],
 [8,11,'hand',[4.36,.064,-.251,.049,-.027,.112,21],[3.17,.155,.25,.01,.042,-.112,18]],
 [11,14,'body',[5.44,4.92,-.22,-.088,-.051,-.16,25],[6.21,4.67,.043,.041,.023,.2,26]],
 [14,16,'body',[7.87,3.6,.404,.046,.059,.053,25],[11.03,3.13,.774,.237,.091,-.335,26]],
 [16,20,'body',[9.31,3.48,-.441,-.078,-.076,.094,26],[8.27,3.546,.283,.072,.031,-.147,26]],
 [20,22,'body',[5.57,5.054,.517,.032,.04,.25,21],[4.34,5.45,.226,-.022,-.026,-.205,20]],
 [22,24,'body',[8.82,3.44,-.114,.259,-.045,-.312,26],[10.93,3.18,-.816,.428,-.078,.227,26]],
 [24,28,'body',[9.2,3.42,.478,.137,.086,.292,24],[8.44,3.54,-.316,-.033,-.049,-.235,25]],
 [28,30,'eyes',[2.84,.0,-.209,-.018,-.083,-.17,16.5],[2.46,.046,.063,.014,.018,.028,16]],
 [30,32,'body',[5.32,5.06,-.21,.04,-.066,.13,23],[7.58,3.95,.067,-.038,-.092,.089,26]],
 [32,36,'body',[11.72,3.461,.036,-.104,-.052,.075,30],[9.48,3.822,-.665,-.012,.064,-.196,27]],
 [36,40,'body',[9.37,3.57,-.18,.187,.064,-.27,28],[10.26,3.263,1.402,.501,.106,.217,26]],
 [40,42,'body',[5.453,4.888,.539,-.087,.079,-.131,23],[6.27,4.79,-.081,.046,-.051,.15,22]],
 [42,46,'body',[10.37,3.517,-.605,.088,-.09,-.074,28],[8.618,3.564,.329,.117,.078,.05,26]],
 [46,48,'face',[2.564,.039,.077,.064,.078,.05,14],[1.879,.01,-.061,.007,.024,-.025,13]],
 [48,51,'body',[9.72,3.383,-.352,-.073,-.095,-.157,29],[8.668,3.493,.335,.03,.012,.15,26]],
 [51,53,'body',[6.1,4.846,.489,.1,.023,-.015,25],[4.215,5.244,-.11,.048,-.049,.105,22]],
 [53,56,'body',[9.07,3.671,.561,.359,.078,.249,29],[10.568,3.421,-.45,.628,-.101,-.124,29]],
 [56,60,'body',[10.118,3.43,-.63,.102,-.091,.214,26],[8.45,3.452,.285,-.075,.075,-.058,26]],
 [60,62,'hand',[4.983,.047,.408,-.03,.038,.136,22],[3.857,.04,-.056,.033,-.028,-.18,20]],
 [62,64,'body',[8.703,3.62,-.29,.035,-.054,-.138,26],[11.614,3.407,.391,.31,.096,.285,27]],
 [64,67.5,'body',[9.72,3.386,.229,.168,.047,.126,24],[7.314,4.125,-.137,.013,-.044,-.151,24]],
 [67.5,69.18,'heart',[2.96,-.032,.367,.018,-.027,-.05,16],[2.375,.018,.284,.025,.016,.015,14]],
 [69.18,71,'cloud',[4.66,.032,-.19,.14,-.074,.059,20],[3.442,.03,.117,.046,.031,.104,18]],
 [71,74,'body',[6.767,4.295,-.31,.108,-.027,.051,24],[8.83,3.564,.091,.023,.019,-.033,25]],
 [74,76,'face',[2.622,-.013,.169,.043,.017,-.074,15],[2.372,-.002,-.028,-.015,-.01,.033,14]],
 [76,80,'body',[7.6,3.964,.045,.048,.014,.011,24],[10.948,3.27,-.159,.107,-.015,.0,25]]
 ];
 function fromSpec(s,t){
   const [t0,t1,kind,a,b]=s;
   let u=clamp((t-t0)/(t1-t0)),fraction=mix(u,satEase(u),.44);
   if(t0===76)fraction=1-(1-u)**2;
   let [h,y,az,el,r,x,f]=a.map((v,i)=>mix(v,b[i],fraction));
   const root=mannequin.position,ar=camera.aspect||innerWidth/innerHeight;
   let pos=V(root.x,root.y*.65,root.z),ry=M.last?.root[3]||0;
   let depth=0;
   if(kind==='body'){
     const torso=Rigs.center('bust'),top=Rigs.center('sky');
     const near=clamp((7.97-h)/2.69);
     pos.x=mix(pos.x,torso.x,near*.671);
     pos.z=mix(pos.z,torso.z,near*.534);
     const aim=top.y+.18-h*.442-pos.y;
     y=mix(y,Math.max(y,aim),near*.92);
     h=max(h,h*clamp(.779/ar,1,1.53))
    }else if(kind==='heart'){
     pos=Rigs.center('face').lerp(Rigs.center('right').lerp(Rigs.center('left'),.5),.415);
     h=max(h,2.24/ar)
   }else if(kind==='face'||kind==='eyes'){
     pos=Rigs.center('face');az+=ry;depth=-.08;
     h=max(h,1.711/ar)
   }else{
     pos=Rigs.center('face');
     const near=kind==='cloud'?Rigs.center('cloud'):Rigs.center('left');
     pos.lerp(near,.354);h=max(h,3.283/ar);az+=ry*.57;
     if(kind==='hand')h=max(h,3.45+Math.min(1.632,abs(pos.y-near.y)*.49))
   }
   const motion=preferQuiet&&!fixed?.55:1;
   const impact=clamp(M.kick)*motion;
   const powerful=[16,32,40,48,56,64,76].includes(t0)?Math.exp(-max(0,t-t0)*6.38):0;
   h*=1-.021*powerful-.0039*impact;
   r*=motion;r+=powerful*.0093*motion;
   return Lens.shot(h,pos.y+y,pos.x+x*cos(az),pos.z+depth-x*sin(az),az,el,r,f)
 }
 function main(t){
    const s=scenes.find(v=>t<v[1])||scenes[scenes.length-1];
    return fromSpec(s,t)
 }
 function custom(t){
    const saved=M.source==='reel'?Sequence.eye(t):null;if(saved)return saved;
    if(M.source==='import'&&MotionIO.hasCam)return MotionIO.camera(t);
    const p=mannequin.position,u=t%16;
    let r=Lens.frame('wide',true);
    const s=sin(t*.572);
    if(u>=9&&u<12&&Math.abs(unwrap(M.last?.root?.[3]||0))<1.48){
      r=Lens.frame('hero');r.h+=.412;r.y-=.199;r.r=.024*s
    }
    r.a=.364*s;r.e=.091+.068*cos(.822*t);
    r.h+=.395*cos(.711*t);return r
 }
 return {main,custom,scenes,fromSpec}
})();

const Transport=(()=>{
 let reset=true,endFlag=false,pausedTime=null;
 const timeLen=(src=M.source)=>src==='reel'?Sequence.length:src==='import'?MotionIO.length:takeLen;
 function pause(){
    Score.pause();M.running=false;M.dirty=true;pausedTime=M.now
 }
 function live(keep=true){
    pause();M.jam=false;M.source='live';M.film='main';M.duration=takeLen;M.t=0;M.idle=.001;M.cover=0;M.locked=false;M.dirty=true;
    if(keep){linkFrom(.465);Steps.prime(true)}
    else Steps.home();
    if(Lens.mode==='director')Lens.pick('wide');
    endFlag=false
 }
 function resume(){
    if(M.mode==='pose'){UI.mode('stage');return}
    if(M.source==='live'&&!M.jam){
        start(M.mode==='compose'?'reel':M.film,true);return
    }
    if(!M.duration)return;
    if(M.t>=M.duration-.011){M.t=0;reset=true}
    M.running=true;Score.play(M.t);M.dirty=true;endFlag=false
 }
 function start(src='main',fromStart=false){
    if(src==='reel'&&!Sequence.length){note('先添加动作，或用一句话编舞');return}
    if(src==='import'&&!(typeof MotionIO!=='undefined'&&MotionIO.length))return;
    Steps.release();M.jam=false;
    const other=M.source!==src;
    if(other||fromStart){M.t=0;reset=true}
    M.source=src;M.film=src;M.duration=timeLen(src);M.action='';M.transition=null;M.look.smile=0;M.locked=false;
    if(src==='main'&&other||src==='import'&&MotionIO.hasCam&&other)Lens.pick('director',true);
    else if(src==='reel'&&(['hero','face','left','right','feet'].includes(Lens.mode)||other))Lens.pick('wide');
    if(M.mode==='pose')M.mode='stage';
    resume()
 }
 function toggle(){
   if(M.running)pause();else resume()
 }
 function goto(t,src=M.source,instant=false){
    if(M.jam&&src==='live'){M.t=clamp(t,0,M.duration);Score.sync(M.t);M.dirty=true;return}
    M.jam=false;
    if(src==='live'||src==='pose')src=M.mode==='compose'?'reel':M.film;
    if(src==='reel'&&!Sequence.length)return;
    if(src!==M.source){
       if(M.source==='live'){Steps.release();if(src==='main')Lens.pick('director',true)}
       reset=true;M.action='';
    }
    M.transition=null;M.duration=timeLen(src);M.source=M.film=src;
    const n=clamp(t,0,M.duration);
    reset=reset||instant||Math.abs(n-M.t)>.183;M.t=n;
    Score.sync(n);M.dirty=true;endFlag=false
 }
 function revise(i){
    const s=Sequence.timeline[i];
    pause();M.jam=false;M.source='reel';M.film='reel';M.duration=Sequence.length;M.dirty=true;M.action='';M.transition=null;
    M.t=s?s.startAt+s.duration*(s.id==='pose'?.98:.461):0;
    if(M.duration<=0)M.t=0;
    Score.sync(M.t);reset=true;endFlag=false;
    Steps.release()
 }
 function pose(){
    pause();M.jam=false;M.source='pose';M.action='';M.locked=false;M.dirty=true;M.transition=null;Steps.release();
    Poser.use(M.last||makePose());if(Lens.mode==='director')Lens.free()
 }
 function sample(src,t){
   if(src==='main')return Steps.sample('dance',t);
   if(src==='reel')return Sequence.sample(t);
   if(src==='import')return MotionIO.sample(t);
   if(src==='pose'){
      const q=M.previewFit?makePose(M.previewFit):Poser.sample();
      if(M.previewFit&&M.flexDemo){
         const t=M.now-M.flexDemo.start;
         const R=.5-.5*Math.cos(Math.PI*t*.75),L=.5-.5*Math.cos(Math.PI*t*.5);
         q.angles['Forearm.R'][0]+=103*R;q.angles['Forearm.L'][0]+=102*L;
         q.angles['Thigh.L'][0]-=27*L;q.angles['Shin.L'][0]+=47*L;
      }
      return q
   }
   return Steps.sample('idle',t)
 }
 function jam(){
   if(M.mode!=='stage')UI.mode('stage');
   UI.close();
   if(M.jam){live(true);note('已退出即兴伴奏');return}
   const pos=M.running?M.t:0;
   if(M.source!=='live')live(true);
   M.jam=true;M.t=pos%Score.duration;M.duration=Score.duration;
   if(Lens.mode!=='free')Lens.pick('wide');resume();
   note('即兴伴奏 · 用方向键和数字键表演，再按 Y 退出',3500)
 }
 function clock(dt){
    if(M.jam&&Score.duration>.01)M.duration=Score.duration;
    if(M.running){
      const time=Score.tick(dt);
      if(time>=M.duration){
        if(prefs.repeat&&!Files.recordingFull&&M.duration>.011){
           M.t=time%M.duration;Score.sync(M.t);reset=true
        }else{
           M.t=M.duration;pause();endFlag=true;
           if(M.recording)Files.finished();
           if(M.clean&&!M.studio&&!M.recording)UI.clean(false)
        }
      }else M.t=time
    }
    const p=M.source==='live'?Steps.update(dt):sample(M.source,M.t);
    return blendChange(p)
 }
 function settle(){
   if(reset){resetDrape();M.abrupt=2;reset=false;return true}return false
 }
 return {live,pause,resume,pose,jam,toggle,start,goto,revise,clock,sample,settle,get finished(){return endFlag},reset(){reset=true},label(src=M.source){
   return src==='reel'?'我的编舞':src==='import'?MotionIO.title:src==='pose'?'姿态工坊':src==='main'?'镜海潮生':'镜海潮生'
 }}
})();
