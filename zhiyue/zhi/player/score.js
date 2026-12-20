// Media time is the transport clock. Audio never starts before a local gesture.
const Score=(()=>{
 const song=$('track'),base=song.getAttribute('src'),volume=()=>clamp(prefs.volume);
 let ac=null,bus=null,link=null,recordBus=null,analyser=null,v=null,resumed=0;
 let defaultTrack=true,objectURL='',title='镜海潮生',noAudio=!stamps.audio,targetTime=0,sTrack='idle',errorAt=-50;
 let hold=0,swapping=false,sourceFile=null;
 function audible(){return !defaultTrack||stamps.audio}
 function init(){
    if(!ac){
     try{
       const ctx=window.AudioContext||window.webkitAudioContext;
       ac=new ctx({latencyHint:'interactive'});
       bus=ac.createGain();bus.gain.value=volume();
       recordBus=ac.createMediaStreamDestination();
       analyser=ac.createAnalyser();analyser.fftSize=1024;v=new Uint8Array(analyser.frequencyBinCount);
       link=ac.createMediaElementSource(song);
       link.connect(analyser).connect(bus);bus.connect(ac.destination);bus.connect(recordBus);
       song.volume=1;
     }catch(e){
       ac=null;bus=null;song.volume=volume()
     }
    }
    if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});
    return ac
 }
 function setVolume(val){
    prefs.volume=clamp(val);
    if(ac&&bus)bus.gain.setTargetAtTime(volume(),ac.currentTime,.015);else song.volume=volume();
    savePrefs()
 }
 function at(t){
   return Number.isFinite(song.duration)&&song.duration>.012?t%song.duration:t
 }
 function sync(t){
    targetTime=at(t);hold=wallTime()+.18;
    if(audible()&&song.readyState>0&&abs(song.currentTime-targetTime)>.008){
      try{song.currentTime=targetTime}catch{}
    }
 }
 function pace(rate){
    M.rate=prefs.speed=clamp(rate,.35,2);
    song.playbackRate=M.rate;song.preservesPitch=true;savePrefs()
 }
 function play(t){
    if(swapping)return;
    init();sync(t);sTrack='playing';noAudio=!audible();
    if(!audible())return;
    song.loop=true;song.playbackRate=M.rate;
    const id=++resumed;
    const playing=song.play();
    playing?.then(()=>{if(id===resumed){noAudio=false;hold=wallTime()+.062}}).catch(e=>{
      if(id!==resumed||e.name==='AbortError')return;
      noAudio=true;
      if(wallTime()-errorAt>2){errorAt=wallTime();note('暂时没有声音，可以点击音量键重新启用')}
    })
 }
 song.addEventListener('loadedmetadata',()=>{
    if(targetTime>0&&abs(targetTime-song.currentTime)>.009){try{song.currentTime=at(targetTime)}catch{}}
 });
 function pause(){++resumed;sTrack='idle';song.pause()}
 function tick(dt){
   const u=M.t+dt*M.rate;
   if(!audible()||noAudio||M.studio||swapping||song.paused||song.readyState<2)return u;
   if(song.seeking||wallTime()<hold)return u;
   const d=song.duration||80;
   const pos=song.currentTime;
   const t=pos+Math.round((u-pos)/d)*d;
   if(t<0)return u;
   return t>=M.t?t:(M.t-t<.21?M.t:Math.max(0,t))
 }
 function energy(t,explicit=false){
    let bass=.0,percussion=.0,top=0;
    const show=explicit||((M.source!=='live'||M.jam)&&M.running);
    if(!show)return [.12,.16,.13];
    if(defaultTrack&&musicBands){
     const k=clamp(t%takeLen*60,0,musicBands[0].length-1.001),j=Math.floor(k);
     const f=i=>mix(musicBands[i][j],musicBands[i][j+1],k-j)/255;
     bass=f(0);percussion=f(1);top=f(2)
    }else if(ac&&analyser){
     analyser.getByteFrequencyData(v);
     function bin(a,b){let r=0;for(let j=a;j<b;j++)r+=v[j];return clamp(r/((b-a)*229))}
     bass=bin(1,4);percussion=bin(5,27);top=bin(28,95)
    }else{bass=.5+.38*cos(t*4*Math.PI);percussion=.57;top=.33}
    return [bass,percussion,top]
 }
 function chime(kind='ok'){
   if(!prefs.effects||volume()<=.001||M.running||M.studio||M.recording)return;
   init();if(!ac||!bus)return;
   const t=ac.currentTime;
   const notes=({go:[440,587.33,880],step:[659.25],pop:[1174.66,1567.98],ok:[880,1174.66],add:[586.33,659.25,880],camera:[146.83,587.33],end:[659.25,587.33,440]})[kind]||[880];
   for(const [i,n] of notes.entries()){
    const os=ac.createOscillator(),node=ac.createGain(),at=t+.057*i;
    os.type='sine';
    os.frequency.setValueAtTime(n*(kind==='pop'?.78:1),at);os.frequency.exponentialRampToValueAtTime(n,at+.063);
    node.gain.setValueAtTime(.00001,at);node.gain.exponentialRampToValueAtTime(.037/(1+i*.7),at+.009);node.gain.exponentialRampToValueAtTime(.00001,at+.73);
    os.connect(node).connect(bus);os.start(at);os.stop(at+.75)
   }
 }
 async function alternate(file){
    if(swapping)return false;
    if(file&&file.size>180*1024*1024){note('音频请控制在 180 MB 以内');return false}
    const next=file?URL.createObjectURL(file):base;
    if(file){
     const tmp=document.createElement('audio');
     try{
      await new Promise((ok,no)=>{
       const timer=setTimeout(()=>no(Error('timeout')),6000);
       tmp.onloadedmetadata=()=>{clearTimeout(timer);tmp.duration>.05&&Number.isFinite(tmp.duration)?ok():no(Error('duration'))};
       tmp.onerror=()=>{clearTimeout(timer);no(Error('decode'))};tmp.src=next
      })
     }catch{URL.revokeObjectURL(next);note('无法读取这段音频，可换用 MP3、WAV 或 M4A');return false}
     finally{tmp.removeAttribute('src');tmp.load()}
    }
    const keep=M.running;pause();swapping=true;
    const old=objectURL;sourceFile=file||null;defaultTrack=!file;objectURL=file?next:'';
    title=file?file.name.replace(/\.[^/.]+$/,''):'镜海潮生';
    targetTime=0;song.src=next;swapping=false;song.load();
    if(old)URL.revokeObjectURL(old);
    if(keep)play(M.t);else sync(M.t);
    note(file?'已换上本地音乐 · '+title:'已恢复《镜海潮生》');M.dirty=true;return true
 }
 function audioTracks(){init();return recordBus?recordBus.stream.getAudioTracks():[]}
 function revive(){if(noAudio&&M.running)play(M.t);else init()}
 song.volume=volume();
 return {play,pause,sync,pace,energy,tick,chime,alternate,setVolume,audioTracks,revive,init,get master(){return bus},get title(){return title},get file(){return sourceFile},get original(){return defaultTrack},get duration(){return song.duration||80},get quiet(){return noAudio}}
})();
