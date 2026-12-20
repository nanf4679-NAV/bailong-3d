// Exports are created in memory. Only the WebGL canvas is captured, never the desktop.
const Files=(()=>{
 let recorder=null,data=[],stream=null,started=0,eventName='',lastRec=null,autoStop=false,oldClean=false;
 const date=()=>{const n=new Date;return [n.getFullYear(),n.getMonth()+1,n.getDate(),'-',n.getHours(),n.getMinutes(),n.getSeconds()].map(q=>q==='-'?q:String(q).padStart(2,'0')).join('')};
 function download(blob,name){
    const a=document.createElement('a');a.download=name;
    const link=a.href=URL.createObjectURL(blob);
    a.style.display='none';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(link),120000)
 }
 function text(s,name){download(new Blob([s],{type:'application/json;charset=utf-8'}),name)}
 function available(){
   if(!canvas.captureStream||typeof MediaRecorder==='undefined')return null;
   for(const type of ['video/mp4;codecs=avc1.4d002a,mp4a.40.2','video/mp4;codecs=avc1.42E02A,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']){
     if(MediaRecorder.isTypeSupported(type))return type
   }
   return null
 }
 function photo(double=true){
   if(M.recording)double=false;
   UI.close();
   let high=double?min(3840/max(innerWidth,innerHeight),2.15):Gfx.ratio;
   const oldM=M.studio;
   if(high>Gfx.ratio+.01)Gfx.resize(high);
   const oldOx=Lens.ox,oldOy=Lens.oy;
   // Preserve the composition of the user's viewport, with the control panes removed.
   Lens.offset(0,0);World.drawOnly();
   const w=canvas.width,h=canvas.height;
   canvas.toBlob(blob=>{
    if(blob){download(blob,'白龙娘-'+date()+'.png');note('已导出画面 · '+w+' × '+h)}
    else note('保存失败，请降低画质后重试')
   },'image/png');
   if(high>Gfx.ratio+.01)Gfx.resize();
   Lens.offset(oldOx,oldOy);World.drawOnly();
   flashElement($('flash'));Score.chime('camera')
 }
 function record(full=false){
    if(M.recording){stop();return}
    if(recorder){note('正在封装上一段录制，请稍候');return}
    const type=available();if(!type){note('此浏览器不支持录制，可使用 Chrome 或 Edge');return}
    UI.close();
    oldClean=M.clean;autoStop=full;eventName=full?'舞曲':'自由演出';
    const video=canvas.captureStream(30);
    stream=new MediaStream([...video.getVideoTracks(),...Score.audioTracks()]);
    try{
     recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:14e6,audioBitsPerSecond:220000});
    }catch(e){
     try{recorder=new MediaRecorder(stream,{videoBitsPerSecond:10e6})}
     catch{note('编码器不可用，请降低画质后重试');video.getVideoTracks().forEach(t=>t.stop());return}
    }
    const current=recorder;
    data=[];
    current.ondataavailable=e=>{if(e.data?.size)data.push(e.data)};
    current.onerror=e=>{note('录制中断，正在保存已录部分');stop()};
    current.onstop=()=>{
      const mime=current.mimeType||type,ext=mime.includes('mp4')?'mp4':'webm';
      const blob=new Blob(data,{type:mime});
      const name='白龙娘-'+eventName+'-'+date()+'.'+ext;
      data=[];lastRec={name,blob};
      if(blob.size>1000){download(blob,name);note('已导出 '+ext.toUpperCase()+' · '+(blob.size/1048576).toFixed(1)+' MB',4200)}
      else note('录制时间太短，请重新录制');
      video.getVideoTracks().forEach(t=>t.stop());
      if(current===recorder){recorder=null;stream=null}
    };
    if(full){
      if(M.mode==='pose')UI.mode('stage');
      if((M.mode==='compose'||M.source==='reel')&&Sequence.length)Transport.start('reel',true);
      else Transport.start(M.source==='import'?'import':'main',true);
      Lens.pick('director',true);UI.clean(true)
    }
    Gfx.hold(true);M.recording=true;M.dirty=true;started=wallTime();
    try{current.start(1000)}catch{stop();note('视频编码启动失败');return}
    $('recStop').hidden=false;update();
    if(!M.clean)note('画面录制中 · 按 V 结束')
 }
 function update(){
   if(!M.recording)return;
   const elapsed=wallTime()-started;
   setLabel($('recStop').querySelector('span'),commonTime(elapsed));
   if(elapsed>600)stop()
 }
 function stop(){
    if(!M.recording)return;
    M.recording=false;M.dirty=true;$('recStop').hidden=true;
    if(recorder?.state!=='inactive')recorder.stop();
    Gfx.hold(false);
    if(autoStop)UI.clean(oldClean);
    Gfx.resize()
 }
 function finished(){if(autoStop&&M.recording)setTimeout(()=>{if(autoStop&&M.recording)stop()},200)}
 async function read(file){
   if(!file)return;
   try{
     if(file.size>86*1024*1024)throw Error('文件较大，请选择 86 MB 以内的动作文件');
     if(/\.vmd$/i.test(file.name))await MotionIO.load(await file.arrayBuffer(),file.name);
     else Sequence.load(await file.text())
   }catch(e){note(e.message||'无法读取此文件',3800)}
 }
 return {download,text,photo,available,record,stop,update,read,finished,get recordingFull(){return autoStop&&M.recording},get previous(){return lastRec}}
})();
