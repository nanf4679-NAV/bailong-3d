
// Offline rhythm analysis. The raw recording stays in the file selected by the user.
// The low, mid and high onsets are measured at 100 Hz, then scored against a tempo grid.
const BeatPlan=(()=>{
 let current=null,cached=null,pending=false,layout=0;
 function measure(a){
   const x=a.getChannelData(0),y=a.numberOfChannels>1?a.getChannelData(1):x;
   const fs=a.sampleRate,b=Math.round(fs/100),n=Math.floor(x.length/b),on=new Float32Array(n),body=new Float32Array(n);
   let lp=0,md=0,last=0,pm=0,ph=0;
   const g=1-Math.exp(-2*Math.PI*147/fs),f=1-Math.exp(-2*Math.PI*1400/fs);
   for(let i=0;i<n;i++){
     let low=0,mid=0,high=0;
     for(let j=i*b;j<(i+1)*b;j++){
       let u=(x[j]+y[j])*.5;
       lp+=g*(u-lp);md+=f*(u-md);
       low+=lp*lp;mid+=(md-lp)**2;high+=(u-md)**2
     }
     low=Math.sqrt(low/b);mid=Math.sqrt(mid/b);high=Math.sqrt(high/b);
     body[i]=Math.sqrt(low+mid+.67*high);
     on[i]=Math.min(1,Math.max(0,low-last)*1.54+Math.max(0,mid-pm)*.74+Math.max(0,high-ph)*1.58);
     last=last*.38+low*.62;pm=pm*.43+mid*.57;ph=ph*.26+high*.74
   }
   let a0=0,sum=0;
   for(let i=0;i<n;i++){
     a0=.926*a0+.074*on[i];on[i]=Math.max(0,on[i]-.75*a0)/(.02+a0);sum+=on[i]*on[i]
   }
   if(n<280||sum<.08)return {bpm:120,phase:0,duration:a.duration,body,weak:true};
   const corr=new Float32Array(317);
   for(let k=16;k<corr.length;k++){
      let c=0;for(let i=k;i<n;i++)c+=on[i]*on[i-k];
      corr[k]=c/sum
   }
   const score=h=>{
      let i=Math.floor(h);
      return mix(corr[i],corr[i+1],h-i)*.65+(corr[i]+corr[i+1]+corr[i+2]+corr[i-1])*.0875
   };
   let best=-1,bpm=120;
   for(let r=74;r<167;r+=.25){
     const h=60*fs/b/r;
     const s=(score(h)+.57*score(h*2)+.31*score(h*3)+.13*score(h*.5))*(1-.13*((r-118)/54)**2);
     if(s>best){bpm=r;best=s}
   }
   let peak=-1,phase=0;
   const period=60*fs/b/bpm;
   for(let i=0;i<period;i++){
     let val=0;
     for(let j=i;j<n-2;j+=period){
       const k=Math.round(j);
       val+=on[k]+.7*((on[k-1]||0)+(on[k+1]||0))+.28*((on[k-2]||0)+(on[k+2]||0))
     }
     if(val>peak){phase=i*b/fs;peak=val}
   }
   if(phase>30/bpm)phase-=60/bpm;
   return {bpm,phase,duration:a.duration,body,weak:best<.14}
 }
 async function choose(){
   if(pending)return;
   UI.close();
   const file=Score.file;
   if(!file)current={bpm:120,phase:0,duration:80,body:null,weak:false};
   else if(file!==cached||!current){
     pending=true;
     try{
       if(Score.duration>600.02||file.size>85*1048576)throw Error('节拍分析支持 10 分钟、85 MB 以内的音频');
       note('正在本地分析鼓点与段落',20000);
       const ctx=new OfflineAudioContext(1,1,16000);
       const a=await ctx.decodeAudioData(await file.arrayBuffer());
       if(file!==Score.file)return;
       current=measure(a);cached=file;note('拍速估计完成',700)
     }catch(e){note(e.message||'分析失败，请换一段音乐');return}
     finally{pending=false}
   }
   if(!file)cached=null;
   if(current.duration<2.9||current.duration>600.02){note('请选择 3 秒至 10 分钟的音乐');return}
   UI.open('beats')
 }
 function form(){
    const {btn,row,little,range}=Skin;
    return little(Score.title+' · '+commonTime(current.duration)+'　'+(current.weak?'鼓点不明显，可手动调速':'按 4/4 拍估算，可微调'))+
     range('每分钟拍数','remixBpm',Math.round(current.bpm),64,190,1,'')+
     range('首拍偏移','remixPhase',Math.round(current.phase*1000),-500,500,5,' ms')+
     little('按乐曲强弱重排主舞段落，穿插转身、展翼和手势。生成后可以继续修改，也可以撤销。')+
     row(btn('makeBeat','生成并播放','spark','gold grow')+btn('openAudio','换歌','upload','ghost'))+
     little(Sequence.list.length?'将替换当前编舞。可用 Ctrl + Z 撤销。':'歌曲只在本机处理，保存编舞文件不包含音乐。')
 }
 function score(bpm,phase,variant=0){
   const a=current,t=Math.min(600,a.duration),beat=60/bpm;
   let pos=0,out=[],lastSlice=-1,bar=0;
   const level=(from,to)=>{
     if(!a.body)return .5+.29*Math.sin(.22*from+.52);
     let x=0,n=0;
     for(let i=Math.max(0,Math.round(from*100));i<a.body.length&&i<to*100;i++){x+=a.body[i];n++}
     return x/Math.max(1,n)
   };
   const global=level(0,t)||.01;
   let used={};
   function segment(start,len,dur,label){
      return {id:'dance',cutAt:start,cutLength:len,duration:dur,blend:out.length?.35:0,label}
   }
   while(t-pos>.002&&out.length<128){
     const left=t-pos,accent=level(pos,pos+16*beat)/global;
     const slow=accent<.89,intense=accent>1.13;
     const idx=out.length,loop=idx+variant;
     let bars=idx>0&&(loop%4===1||loop%6===4)&&left>16*beat&&t<480?2:4;
     if(t>535&&bpm>155)bars=6;
     let next=phase+beat*(bar+bars)*4;
     if(next>t-5.7*beat||idx===127)next=t;
     let dur=Math.round((next-pos)*1000)/1000;
     if(dur<.3)break;
     const tail=next>=t-.002;
     let item;
     if(tail&&idx>0){
       item=dur<beat*10?{id:'bow',duration:dur,blend:.32,label:'谢幕'}:segment(72,8,dur,'归月');
     }else if(bars===2||dur<beat*9.3){
       let bank=slow?['heart','cloud','wave','kiss']:intense?['spin','wings','jump','spin']:['wave','heart','spin','point','cloud','wings'];
       let id=bank[(loop+Math.floor(pos/5))%bank.length];
       item={id,duration:dur,blend:.23,view:['wave','point','kiss','heart'].includes(id)?'hero':'wide'}
     }else{
       let pool=idx===0?[0,3,6]:intense?[4,5,7,3,6]:slow?[0,1,8,2,7]:[3,1,7,2,4,6,8,5];
       const roll=idx?Math.abs(Math.floor(accent*39)+loop*17)%pool.length:variant%pool.length;
       const choice=pool.slice(roll).concat(pool.slice(0,roll)).sort((a,b)=>(used[a]||0)-(used[b]||0));
       const chosen=choice.find(j=>lastSlice!==j)??choice[0];lastSlice=chosen;used[chosen]=(used[chosen]||0)+1;
       item=segment(chosen*8,8,dur,['潮起','举月','鱼影','流光','凌波','飞花','水袖','逐月','心愿'][chosen])
     }
     out.push(item);pos+=dur;bar+=bars;
     if(tail)break;
   }
   let d=out.reduce((s,v)=>s+v.duration,0);
   if(out.length)out.at(-1).duration=+Math.max(.3,out.at(-1).duration+Math.floor(t*1000)/1000-d-(t>599.99?.001:0)).toFixed(3);
   return out
 }
 function make(){
   const bpm=+document.querySelector('[data-axis=remixBpm]').value,shift=+document.querySelector('[data-axis=remixPhase]').value/1000;
   const clips=score(bpm,shift,layout++);
   UI.close();if(M.mode!=='stage')UI.mode('stage');
   if(Sequence.addGroup(clips,true,false)){
      Transport.start('reel',true);Lens.pick('director',true);
      note(bpm+' BPM · '+clips.length+' 段已排好，按 I 继续编辑',4200)
   }
 }
 return {choose,form,score,measure,make,get info(){return current}}
})();
