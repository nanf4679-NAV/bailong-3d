// VMD 0002, 30 fps. File axes are left-handed. No external encoders are needed.
const MotionIO=(()=>{
 const bridge=makeBailongBridge(T,dragonMap),SJ=new TextDecoder('shift_jis'),codes=new Map();
 const names=new Map();
 let current=null,display='',camData=null,taking=null,recorded=null,busy=false;
 const FPS=30;
 function initTable(){
   if(codes.size)return;
   for(let i=0;i<256;i++)if(i<128||i>=161&&i<224)codes.set(SJ.decode(Uint8Array.of(i)),[i]);
   for(let i=0x81;i<=0xfc;i++)if(i<=0x9f||i>=0xe0)for(let j=0x40;j<=0xfc;j++){
     if(j===0x7f)continue;
     const k=SJ.decode(Uint8Array.of(i,j));if(k!=='�'&&!codes.has(k))codes.set(k,[i,j])
   }
 }
 function jp(s,n){
   const key=s+'_'+n;if(names.has(key))return names.get(key);
   initTable();const out=new Uint8Array(n);let j=0;
   for(const c of s){const u=codes.get(c)||[63];if(j+u.length>n)break;out.set(u,j);j+=u.length}
   names.set(key,out);return out
 }
 const linear=new Uint8Array(64);
 for(let j=0;j<4;j++)for(let i=0;i<16;i++){
    const n=i+j;
    linear[j*16+i]=n<16?[20,20,107,107][Math.floor(n/4)]:0
 }
 const lensCurve=Uint8Array.from(Array.from({length:6},()=>[20,107,20,107]).flat());
 class Output{
   constructor(n){this.buf=new ArrayBuffer(n);this.raw=new Uint8Array(this.buf);this.v=new DataView(this.buf);this.i=0}
   f(x){if(!Number.isFinite(x))throw Error('姿态含有无效坐标');this.v.setFloat32(this.i,x,true);this.i+=4}
   n(x){this.v.setUint32(this.i,x,true);this.i+=4}
   byte(x){this.v.setUint8(this.i++,x)}
   bytes(x){this.raw.set(x,this.i);this.i+=x.length}
   name(s,n){this.bytes(jp(s,n))}
 }
 class Input{
   constructor(buf){this.buf=buf;this.raw=new Uint8Array(buf);this.v=new DataView(buf);this.i=0}
   get left(){return this.raw.length-this.i}
   f(){const a=this.v.getFloat32(this.i,true);this.i+=4;if(!Number.isFinite(a)||abs(a)>1e7)throw Error('动作坐标无效');return a}
   n(){const a=this.v.getUint32(this.i,true);this.i+=4;return a}
   byte(){return this.v.getUint8(this.i++)}
   bytes(n){const a=this.raw.subarray(this.i,this.i+n);this.i+=n;return a}
   name(n){const b=this.bytes(n),i=b.indexOf(0);return SJ.decode(i<0?b:b.subarray(0,i))}
   count(size,lim=1000000){let n=this.n();if(n>lim||n*size>this.left)throw Error('动作数据长度异常');return n}
 }
 const header='Vocaloid Motion Data 0002';
 function buildFile(bones=[],morphs=[],cameras=[],at=0,writeIK=true){
   const ik=writeIK?bridge.ik:[];
   const n=50+6*4+111*bones.length+23*morphs.length+61*cameras.length+(ik.length?9+21*ik.length:0);
   const w=new Output(n);
   w.name(header,30);w.name(cameras.length?'カメラ・照明':bridge.model,20);
   w.n(bones.length);for(const b of bones){
    const {pos:x,rot:y}=b;
    w.name(b.name,15);w.n(b.frame);w.f(x[0]);w.f(x[1]);w.f(-x[2]);w.f(-y[0]);w.f(-y[1]);w.f(y[2]);w.f(y[3]);w.bytes(linear)
   }
   w.n(morphs.length);for(const {name,frame,weight} of morphs){w.name(name,15);w.n(frame);w.f(weight)}
   w.n(cameras.length);for(const c of cameras){
    w.n(c.frame);w.f(c.distance);for(const x of c.pos)w.f(x);for(const x of c.rot)w.f(x);
    w.bytes(lensCurve);w.n(c.fov);w.byte(0)
   }
   w.n(0);w.n(0);w.n(ik.length?1:0);
   if(ik.length){w.n(0);w.byte(1);w.n(ik.length);for(const k of ik){w.name(k,20);w.byte(0)}}
   if(w.i!==w.raw.length)throw Error('VMD 文件大小检查失败');
   return w.raw
 }
 function parse(buf){
   const f=new Input(buf);if(f.left<54||f.name(30)!==header)throw Error('请使用 VMD 0002 格式');
   const model=f.name(20),bones=new Map(),morphs=new Map(),cameras=[],ik=[];
   const add=(store,k,v)=>{if(!store.has(k))store.set(k,[]);store.get(k).push(v)};
   let end=0;
   const frame=()=>{let i=f.n();if(i>FPS*60*45)throw Error('导入时长上限为 45 分钟');end=Math.max(end,i);return i};
   const n=f.count(111,630000);
   for(let j=0;j<n;j++){
      const name=f.name(15),k=frame(),pos=[f.f(),f.f(),-f.f()],rot=[-f.f(),-f.f(),f.f(),f.f()];
      const bez=f.bytes(64).subarray(0,16);
      const lin=bez[0]===bez[4]&&bez[1]===bez[5]&&bez[2]===bez[6]&&bez[3]===bez[7]&&bez[8]===bez[12]&&bez[9]===bez[13]&&bez[10]===bez[14]&&bez[11]===bez[15];
      add(bones,name,{frame:k,pos,rot,curve:lin?null:bez})
   }
   const m=f.count(23,420000);for(let j=0;j<m;j++){let name=f.name(15);add(morphs,name,{frame:frame(),weight:f.f()})}
   const ct=f.left>=4?f.count(61,150000):0;for(let j=0;j<ct;j++){
     const k=frame(),distance=f.f(),pos=[f.f(),f.f(),f.f()],rot=[f.f(),f.f(),f.f()],curve=f.bytes(24),fov=f.n(),type=f.byte();
     cameras.push({frame:k,distance,pos,rot,curve,fov,type})
   }
   if(f.left>=4)f.bytes(f.count(28)*28);
   if(f.left>=4)f.bytes(f.count(9)*9);
   if(f.left>=4){
      let q=f.count(9);for(let z=0;z<q;z++){
        let time=f.n(),show=f.byte(),num=f.count(21);const values=Object.create(null);
        for(let y=0;y<num;y++){const k=f.name(20);values[k]=f.byte()}
        ik.push({time,show,values})
      }
   }
   if(!n&&!m&&!ct)throw Error('文件中没有动作、表情或镜头');
   for(const a of [...bones.values(),...morphs.values(),cameras])a.sort((u,v)=>u.frame-v.frame);
   return {model,bones,morphs,cameras,ik,frames:end,length:end/FPS,counts:[n,m,ct]}
 }
 function pair(a,t){
   const last=a.length-1;
   if(t<=a[0].frame)return [a[0],a[0],0];
   if(t>=a[last].frame)return [a[last],a[last],0];
   let l=0,r=last;
   while(r-l>1){const m=l+r>>1;if(a[m].frame<=t)l=m;else r=m}
   return [a[l],a[r],clamp((t-a[l].frame)/Math.max(1,a[r].frame-a[l].frame))]
 }
 function ease(c,i,x,lens=false){
   if(!c||!x||x===1)return x;
   const p=lens?i*4:i,b=lens?1:8,g=lens?2:4;
   const x1=c[p]/127,x2=c[p+b]/127,y1=c[p+g]/127,y2=c[p+g+b]/127;
   if(x1===y1&&x2===y2)return x;
   const bez=(a,b,u)=>u*(3*(1-u)*((1-u)*a+u*b)+u*u);
   let lo=0,hi=1;for(let k=0;k<12;k++){let mid=.5*(lo+hi);if(bez(x1,x2,mid)>x)hi=mid;else lo=mid}
   return bez(y1,y2,.5*(lo+hi))
 }
 function readPose(data,t){
   const frame=t*FPS,raw={bones:Object.create(null),morphs:Object.create(null)};
   for(const [name,list] of data.bones){
      const [a,b,w]=pair(list,frame);
      if(w<1e-6){raw.bones[name]=a;continue}
      const pos=a.pos.map((v,i)=>mix(v,b.pos[i],ease(b.curve,i,w)));
      const rot=Q().fromArray(a.rot).normalize().slerp(Q().fromArray(b.rot).normalize(),ease(b.curve,3,w)).toArray();
      raw.bones[name]={pos,rot}
   }
   for(const [name,list] of data.morphs){const [a,b,w]=pair(list,frame);raw.morphs[name]=mix(a.weight,b.weight,w)}
   const f=bridge.decodeFrame(raw),a=makePose(f);
   const c=V(...dragonMap.cloud),m=new T.Matrix4().fromArray(f.ball),delta=c.clone().applyMatrix4(m).sub(c);
   const r=new T.Euler().setFromRotationMatrix(m,'YXZ');
   a.ball=[delta.x,delta.y,delta.z,r.z,r.y,0];
   a.flush=clamp(f.eyes[10]||.11);a.root[1]=clamp(a.root[1],-2,15);
   return a
 }
 function cameraAt(d,t){
   const [a,b,w]=pair(d.cameras,t*FPS),s=k=>ease(b.curve,k,w,true);
   const p=a.pos.map((v,k)=>mix(v,b.pos[k],s(k))/bridge.scale);
   const [x,y,z]=a.rot.map((v,k)=>shortAngle(v,b.rot[k],s(3)));
   const rot=new T.Euler().setFromQuaternion(Q().setFromEuler(new T.Euler(x,y,-z,'XYZ')),'YXZ');
   const span=Math.abs(mix(a.distance,b.distance,s(4)))/bridge.scale;
   const angle=clamp(mix(a.fov,b.fov,s(5)),7,72);
   return Lens.shot(clamp(2*span*Math.tan(angle*degrees*.5),.46,29),p[1],p[0],-p[2],rot.y,-rot.x,rot.z,angle)
 }
 function lensKey(f,i){
   const q=Q().setFromEuler(new T.Euler(-f.e,f.a,f.r,'YXZ')),xyz=new T.Euler().setFromQuaternion(q,'XYZ');
   const fov=Math.round(f.f||23),z=-bridge.scale*f.h/(2*Math.tan(fov*degrees/2));
   return {frame:i,distance:z,pos:[f.x*bridge.scale,f.y*bridge.scale,-f.z*bridge.scale],rot:[xyz.x,xyz.y,-xyz.z],fov}
 }
 const capture=p=>{
   const eyes=Array.from(p.eyes);eyes[10]=p.flush;
   return bridge.encodeFrame({root:p.root,bones:poseMatrices,eyes,lids:p.lids,ball:companionFrame.value,flush:p.flush})
 };
 function same(a,b,face=false){
   if(face)return Math.abs(a.weight-b.weight)<2e-6;
   if(Math.abs(a.pos[0]-b.pos[0])+Math.abs(a.pos[1]-b.pos[1])+Math.abs(a.pos[2]-b.pos[2])>1.e-6)return false;
   let d=0;for(let j=0;j<4;j++)d+=a.rot[j]*b.rot[j];return 1-abs(d)<1.e-12
 }
 function append(store,name,frame,entry,face=false){
   if(!store.has(name))store.set(name,[]);
   const list=store.get(name),last=list[list.length-1],prior=list[list.length-2],item={name,frame,...entry};
   if(!face&&last){
      let d=0;for(let j=0;j<4;j++)d+=item.rot[j]*last.rot[j];
      if(d<0)item.rot=item.rot.map(v=>-v)
   }
   if(prior&&same(last,item,face)&&same(last,prior,face)){list[list.length-1]=item;return}
   list.push(item)
 }
 async function bake(src='main',options={}){
    if(busy)throw Error('上一段动作正在导出');
    const start=wallTime(),rate=options.rate||1;
    const duration=options.duration??(src==='main'?takeLen:src==='reel'?Sequence.length:src==='capture'?recorded?.length||0:src==='import'?current?.length||0:0);
    const length=Math.round(duration*FPS/rate);
    if(length>24000)throw Error('导出时间太长，请拆成十分钟以内的片段');
    if(src==='reel'&&!Sequence.length)throw Error('请先编入一个动作');
    const old=makePose(M.last||quietPose),prior=M.last,oldTime=M.t,oldKick=M.kick,oldSource=M.source;
    const bones=new Map(),morphs=new Map(),cameraKeys=[];
    busy=M.baking=true;
    let batch=wallTime();
    try{
     for(let i=0;i<=length;i++){
       const t=Math.min(duration,i*rate/FPS);
       let p=options.getPose?options.getPose(t):src==='live'?old:src==='capture'?sampleRecording(t):Transport.sample(src,t);
       if(!p)throw Error('没有可用的姿态');
       Rigs.set(p);M.last=p;M.source=src;M.t=t;M.kick=0;
       const f=capture(p);
       for(const [n,b] of Object.entries(f.bones))append(bones,n,i,b);
       for(const [n,weight] of Object.entries(f.morphs))append(morphs,n,i,{weight},true);
       if(options.camera){
         const s=src==='main'?Director.main(t):src==='capture'?sampleRecordingCam(t):Director.custom(t);
         if(s)cameraKeys.push(lensKey(s,i))
       }
       if(!fixed&&i%80===0&&wallTime()-batch>.086){
          note('正在写入动作　'+Math.round(100*i/(length||1))+'%',3500);
          await new Promise(r=>requestAnimationFrame(r));batch=wallTime()
       }
     }
     const b=Array.from(bones.values()).flat();
     const w=Array.from(morphs.values()).filter(arr=>arr.some(v=>v.weight>0)).flat();
     const data=buildFile(b,w),cam=cameraKeys.length?buildFile([],[],cameraKeys,0,false):null;
     return {data,cam,count:b.length,morphs:w.length,total:length,elapsed:wallTime()-start}
    }finally{
       Rigs.set(old);M.last=prior;M.t=oldTime;M.kick=oldKick;M.source=oldSource;busy=M.baking=false;M.dirty=true
    }
 }
 async function load(buffer,file='Motion.vmd'){
   const r=parse(buffer);
   Transport.pause();
   if(M.mode!=='stage')UI.mode('stage');
   const hasClip=r.bones.size||r.morphs.size;
   if(hasClip){
     const m=dragonMap.bones.filter(o=>r.bones.has(o.ja)).length;
     if(r.bones.size&&!m&&!r.bones.has('センター'))throw Error('没有可识别的白龙娘或标准 MMD 骨骼');
     current=r;display=file.replace(/\.vmd$/i,'').slice(0,45);
     if(r.cameras.length)camData=r;
     else if(camData&&Math.abs(r.length-camData.length)>.02)camData=null;
     M.film='import';Transport.goto(0,'import',true);
     if(camData)Lens.pick('director',true);else Lens.pick('wide');
     note(m>40?'已读入 '+commonTime(r.length)+' 的动作 · 播放查看':'已按同名骨骼载入，其他模型的 IK 和比例可能有差异',4100)
   }else{
     camData=r;
     if(!current){current=r;display='镜头轨道'}
     if(M.source!=='import')Transport.goto(0,'import',true);
     Lens.pick('director',true);note('已加载镜头轨道')
   }
 }
 async function exportCurrent(camera=false,source=M.source){
   if(!['main','reel','pose','live','capture','import'].includes(source))source='live';
   if(busy)return;
   if(source==='live'&&camera)source='main';
   Transport.pause();UI.close();
   try{
    const out=await bake(source,{camera});
    const data=camera?out.cam:out.data;if(!data)throw Error('当前没有镜头');
    const label=({main:'Jinghai',reel:'MyDance',pose:'Pose',live:'Snapshot',capture:'Performance',import:'Retarget'})[source];
    Files.download(new Blob([data],{type:'application/octet-stream'}),'Bailong-'+label+(camera?'-camera':'')+'.vmd');
    note('已导出 '+(camera?'镜头':'动作')+' · '+(out.total+1)+' 帧',3400)
   }catch(e){console.error(e);note(e.message,5000)}
 }
 function begin(){
   if(busy||taking)return;UI.close();taking={start:M.now,frames:[]};M.dirty=true;grab();$('toast').hidden=true
 }
 function grab(){
   if(!taking||busy||!M.last)return;
   const t=M.now-taking.start,last=taking.frames.at(-1);
   if(last&&t-last.t<1/40)return;
   taking.frames.push({p:makePose(M.last),cam:{...Lens.cam},t});
   if(t>=360)end()
 }
 function end(){
   if(!taking)return;
   if(taking.frames.length>1){recorded={frames:taking.frames,length:taking.frames.at(-1).t};note('已记录 '+commonTime(recorded.length,true)+'，可在录制面板导出 VMD',4500)}
   else note('请录制更长时间');
   taking=null;M.dirty=true
 }
 function framePair(t){
   const a=recorded.frames;
   let l=0,r=a.length-1;
   while(r-l>1){const j=(r+l)>>1;if(a[j].t<=t)l=j;else r=j}
   return [a[l],a[r],clamp((t-a[l].t)/max(.0001,a[r].t-a[l].t))]
 }
 function sampleRecording(t){const [a,b,u]=framePair(t);return poseMix(a.p,b.p,u)}
 function sampleRecordingCam(t){const [a,b,u]=framePair(t);return Lens.mixC(a.cam,b.cam,u)}
 function sample(t){return current?.bones.size||current?.morphs.size?readPose(current,t):Steps.sample('dance',t)}
 return {begin,end,grab,parse,readPose,buildFile,bake,load,exportCurrent,sample,cameraAt,bridge,capture,lensKey,jp,
  camera:t=>cameraAt(camData,t),get hasCam(){return !!camData},get title(){return display},get length(){return current?Math.max(current.length,1/30):0},
  get capturing(){return !!taking},get recTime(){return taking?M.now-taking.start:0},get lastRecording(){return recorded?.length||0}}
})();
