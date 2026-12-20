 // Sum uneven, energy-limited grains on the music bus. Only the cloth
 // solver requests them. No idle loop or sound follows a hair guide.
 const recentSound=new Map(),voices=new Set();
 function hush(){
   for(const v of voices){
     const t=v.src.context.currentTime;
     v.gain.gain.cancelScheduledValues(t);
     v.gain.gain.setTargetAtTime(0,t,.009);v.src.stop(t+.047)
   }
   recentSound.clear()
 }
 function sound(kind,intensity=.4,slot=0,force=0){
    if(!Loom.conf.sound||Loom.conf.foley===0||M.studio||slot===3&&kind!=='wind')return;
    const now=wallTime(),swipe=kind==='slide',pluck=kind==='strain',rip=kind==='rip',run=kind==='run',snap=rip||run,gust=kind==='wind',settle=kind==='settle';
    const gap=swipe?.035:pluck?.091:snap?.04:.024;
    if(now-(recentSound.get(kind)??-1)<gap)return;
    const ac=Score.init();if(!ac||!Score.master||ac.state==='closed')return;
    recentSound.set(kind,now);
    const cloth=Loom.conf.mats[slot],dense=cloth.den*.01,knit=slot===2;
    const length=gust?.69:rip?.296:run?.116:pluck?.176:swipe?.154:settle?.275:.118;
    const sr=ac.sampleRate,buf=ac.createBuffer(1,Math.ceil(sr*length),sr),data=buf.getChannelData(0);
    const amp=Math.min(1,intensity),rand=Math.random;
    const pitch=(knit?1.17:slot===1?1.08:.925)*(.92+rand()*.16)*(1.16-.48*dense);
    const band=(f)=>1-Math.exp(-6.28318*f/sr);
    const a=band((gust?630:pluck?1310:swipe?(knit?2340:slot===1?2980:1630):settle?1150:2910)*pitch),b=band(750*pitch),d=band(125),e=band(143);
    let high=0,mid=0,bass=0,mod=0,body=0,side=0;
    const fundamental=2*Math.cos(6.283*(270+force*180)*pitch/sr);
    const loss=1-595/sr;
    for(let i=0;i<data.length;i++){
       const u=i/data.length;
       high+=a*((rand()*2-1)-high);mid+=b*(high-mid);bass+=d*(mid-bass);
       mod+=e*(rand()-.5-mod);
       const slope=swipe?.42+.45*force:snap?.56:settle?.38:.29;
       const value=loss*(fundamental*body-loss*side)+.0019*48000/sr*(mid-bass);
       side=body;body=value;
       const noise=((high-mid)*slope*.72+(mid-bass)*.86+.89*body)*(.72+8.1*mod);
       const env=swipe||gust?Math.sin(Math.PI*u)**1.65:
          (1-Math.exp(-45*u))*Math.exp(-4.6*u)*(1-u);
       data[i]=noise*env*(snap?.37:pluck?.21:gust?.58:settle?.53:.44);
    }
    // Each thread has its own pitch, damping and microscopic tension drop.
    if(snap||pluck||settle){
      const count=rip?(knit?17:25):pluck?5:settle?9:6;
      for(let j=0;j<count;j++){
        const t=(j+rand()*.92)/count,offset=Math.floor((.026+.712*Math.pow(t,1.24))*data.length);
        const strength=(.35+.65*rand())*(1-t*.59)*(pluck?.29:settle?.148:run?.78:1);
        const f=pitch*(pluck?210+force*225+rand()*146:settle?160+266*rand():388+rand()*1120);
        const tau=(pluck?.012:.0052)+rand()*.0061;
        let phase=0,kink=0;
        for(let k=0;k<sr*.065&&offset+k<data.length;k++){
           const age=k/sr;
           phase+=6.283*f*(.57+.67*Math.exp(-age*238))/sr;
           kink+=.58*(rand()-.5-kink);
           data[offset+k]+=strength*Math.exp(-age/tau)*(1-Math.exp(-age*5300))*
             ( .37*Math.sin(phase)+.168*Math.sin(phase*2.347)+.78*kink)
        }
      }
    }
    // Staggered yarn bundles catch and give way. Short filtered bursts
    // bridge the isolated snaps, with a rougher weave on heavy cloth.
    if(rip||run){
       const groups=run?4:knit?10:15;
       for(let j=0;j<groups;j++){
          const t=(j+.67*rand())/groups;
          const base=Math.floor(sr*length*(.02+.77*t));
          const a=band((2500+rand()*2950)*pitch),b=band((460+rand()*584)*pitch);
          const dt=sr*(.009+.017*rand())*(run?.62:1);
          const vol=(.49+rand()*.51)*(.65+.39*dense)*(1-t*.56);
          let lp=0,hp=0;
          for(let k=0;k<dt*3.5&&k+base<data.length;k++){
             lp+=a*(rand()*2-1-lp);hp+=b*(lp-hp);
             const x=k/dt;
             data[base+k]+=(lp-hp)*vol*Math.exp(-x*1.84)*(1-Math.exp(-42*x))
          }
       }
       for(let i=0;i<data.length;i++)data[i]=Math.tanh(data[i]*1.24)*.93;
    }
    if(rip||run){
       for(let i=0;i<data.length;i++){
          const t=i/sr;
          data[i]+=.092*Math.sin(6.28*t*(102+90*Math.exp(-t*27)))*Math.exp(-t*34)*(1-Math.exp(-t*890))
       }
    }
    const src=ac.createBufferSource(),gain=ac.createGain(),voice={src,gain};
    src.buffer=buf;gain.gain.value=amp*((Loom.conf.foley??100)*.01)*(rip?.49:run?.32:pluck?.482:swipe?.252:settle?.323:.292);
    voices.add(voice);src.connect(gain).connect(Score.master);
    src.onended=()=>{voices.delete(voice);src.disconnect();gain.disconnect()};src.start()
 }
