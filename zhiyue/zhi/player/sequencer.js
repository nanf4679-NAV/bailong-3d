// Local choreographic score. Clip times are in seconds. A saved pose contains all joints and both hands.
const Sequence=(()=>{
 const key='score',MAX=128,MAXLEN=600;
 const list=[],undo=[],redo=[];let index=-1,revision=0,total=0,model=[],invalid=false,dragging=null;
 const customNames={pose:'定格',rest:'停留',idle:'呼吸',dance:'整曲'};
 const allowed=id=>actBy(id)||Steps.faces.includes(id)||Object.hasOwn(customNames,id);
 const title=c=>c.label||customNames[c.id]||Steps.names[c.id]||actBy(c.id)?.name||c.id;
 function normal(raw){
   if(!raw||typeof raw.id!=='string'||!allowed(raw.id))throw Error('找不到动作，可能来自其他版本');
   const id=raw.id;
   const dur=Steps.moveTime(id),isPose=id==='pose';
   const c={id,duration:clamp(cleanNumber(raw.duration,dur),.3,90),loops:Steps.isMove(id)?Math.round(clamp(cleanNumber(raw.loops,1),.5,24)*2)*.5:Math.round(clamp(cleanNumber(raw.loops,1),1,24)),blend:clamp(cleanNumber(raw.blend,isPose?.7:.19),0,1)};
   if(id==='dance'&&Number.isFinite(raw.cutAt)){
      c.cutAt=clamp(raw.cutAt,0,79.7);c.cutLength=clamp(cleanNumber(raw.cutLength,8),.3,80-c.cutAt);c.loops=1
   }
   if(raw.id==='wave'&&Poser.gestures.includes(raw.sign)){
      c.sign=raw.sign;c.hands=clamp(Math.round(cleanNumber(raw.hands,1)),0,2)
   }
   if(raw.label&&typeof raw.label==='string')c.label=raw.label.slice(0,24);
   if(isPose){
    c.pose=makePose(raw.pose);
    c.space=raw.space==='world'?'world':'local';
    if(raw.cam&&typeof raw.cam.h==='number'){
     const orig=Lens.shot(8.7,3.48);
     c.cam={};
     for(const k of Object.keys(orig))c.cam[k]=clamp(cleanNumber(raw.cam[k],orig[k]),-100,100);
     c.cam.h=clamp(c.cam.h,.5,20);c.cam.f=clamp(c.cam.f||23,9,50);
     c.cam.e=clamp(c.cam.e,-1.27,1.48);
    }
   }
   if(raw.view&&['hero','wide','face','orbit','track','director'].includes(raw.view))c.view=raw.view;
   return c
 }
 function check(a){
    if(!Array.isArray(a)||a.length>MAX)throw Error('最多可以编排 128 个片段');
    const out=a.map(normal);
    if(out.reduce((s,c)=>s+c.duration,0)>MAXLEN)throw Error('编排总时长不能超过 10 分钟');
    return out
 }
 function snapshot(){return JSON.stringify({list,index})}
 function remember(){undo.push(snapshot());if(undo.length>38)undo.shift();redo.splice(0)}
 function roll(back=false){
    const a=back?redo:undo,b=back?undo:redo;
    if(!a.length)return;
    b.push(snapshot());
    const s=JSON.parse(a.pop());list.splice(0,list.length,...s.list);index=s.index;
    compute();feedback()
 }
 function compute(){
    let start=[0,0,0,0],time=0,endP=null;
    model=[];
    for(const c of list){
     const sec=Steps.moveTime(c.id)*c.loops;
     const next=Steps.position(start,c.id,sec);
     const data={...c,start,startAt:time,endAt:time+c.duration,sec,next,prev:endP};
     data.endP=at(data,c.duration,true);
     if(c.id==='pose'&&c.space==='world'){
       data.next=[data.endP.root[0],0,data.endP.root[2],data.endP.root[3]];
     }
     endP=data.endP;start=data.next;
     model.push(data);time=data.endAt
    }
    total=time;index=Math.min(list.length-1,index);
    if(index<0&&list.length)index=0;
    revision++;M.dirty=true;
 }
 function feedback(preview=true){
   const writable=storeBits.write(key,{version:1,list});
   if(!writable&&!invalid){invalid=true;note('本地自动保存不可用，请用「保存编舞」下载文件')}
   if(M.mode==='compose'){
      Transport.revise(preview?index:-1);
      UI.clips()
   }
 }
 function at(c,t,end=false){
   const w=clamp(t/c.duration),id=c.id;
   if(id==='pose'){
      const h=makePose(c.pose);
      if(c.space==='world')return h;
      const y=h.root[1],yaw=h.root[3];
      h.root=[0,y,0,yaw];
      return placeRoot(h,c.start)
   }
   const u=c.sec*w,d=Steps.moveTime(id),a=Steps.isMove(id);
   let phase=a||id==='idle'?u:end||w>=1?d:u%d;
   if(id==='idle')phase=t;
   if(c.cutAt!=null)phase=c.cutAt+w*c.cutLength;
   const p=c.sign?makePose(moonDance.signal(phase,c.hands)):Steps.sample(id,phase);
   if(c.sign){
     const target=makePose(p);
     for(const side of [0,1])if(c.hands===side||c.hands===2)Poser.applyHand(target,c.sign,side);
     const w=smooth((phase-.23)/.64)*smooth((2.82-phase)/.66);
     for(let i=0;i<10;i++)for(let j=0;j<4;j++)p.digits[i][j]=mix(p.digits[i][j],target.digits[i][j],w);
     p.ball[0]+=.48*w;p.ball[1]+=.31*w
   }
   const base=a?Steps.position(c.start,id,u):c.start;
   return placeRoot(p,base)
 }
 function evalAt(t){
   const i=slot(t),c=model[i];if(!c)return makePose();
   const local=clamp(t-c.startAt,0,c.duration),a=at(c,local);
   if(c.prev&&c.blend>0){
     const span=c.id==='pose'?c.blend*c.duration:Math.min(c.cutAt!=null?.62:.43,c.duration*c.blend);
     if(local<span)return poseMix(c.prev,a,smooth(local/span))
   }
   return a
 }
 function slot(t){
   const k=model.findIndex(c=>t<c.endAt-1e-7);
   return k<0?model.length-1:k
 }
 function eye(t){
    const i=slot(t),c=model[i];if(!c)return null;
    if(c.cutAt!=null&&!c.view)return Director.main(c.cutAt+clamp((t-c.startAt)/c.duration)*c.cutLength);
    const view=v=>v?.cam||v?.view&&v.view!=='director'&&Lens.frame(v.view,true);
    const curr=view(c);
    if(!curr)return null;
    const prev=view(model[i-1]);
    if(!prev)return curr;
    return Lens.mixC(prev,curr,smooth((t-c.startAt)/Math.max(.161,c.duration*c.blend)))
 }
 function addGroup(items,replace=false,preview=true){
   if(!items.length)return false;
   try{
    const next=check(replace?items:list.concat(items));
    remember();list.splice(0,list.length,...next);index=list.length-1;compute();feedback(preview);Score.chime('add');
    return true
   }catch(e){note(e.message);return false}
 }
 function addAction(id){
   return addGroup([{id,duration:Steps.moveTime(id)}])
 }
 function addPose(p,cam=null,space='local'){
   const id=list.filter(c=>c.id==='pose').length+1;
   if(addGroup([{id:'pose',label:'定格 '+String(id).padStart(2,'0'),duration:1.75,space,pose:makePose(p),cam}])){note('已存入编舞 · 定格 '+id);return true}
   return false
 }
 function modify(i,props){
   if(!list[i])return;
   try{
    const c=check(list.map((v,j)=>i===j?{...v,...props}:v));
    remember();list.splice(0,list.length,...c);index=i;compute();feedback()
   }catch(e){note(e.message)}
 }
 function setDuration(i,d){
   modify(i,{duration:Math.round(clamp(d,.3,90)*20)/20})
 }
 function move(i,j){
   if(i<0||i>=list.length||j<0||j>=list.length||i===j)return;
   remember();const [m]=list.splice(i,1);list.splice(j,0,m);index=j;
   compute();feedback()
 }
 function copy(i=index){
   if(!list[i])return;
   const next=list.slice();next.splice(i+1,0,normal(list[i]));
   try{check(next)}catch(e){note(e.message);return}
   remember();list.splice(0,list.length,...next);index=i+1;compute();feedback()
 }
 function del(i=index){
    if(!list[i])return;
    remember();list.splice(i,1);index=Math.min(i,list.length-1);
    compute();feedback()
 }
 function clear(){
   if(!list.length)return;
   remember();list.splice(0);index=-1;compute();feedback();note('已清空编舞，可以撤销')
 }
 function select(i,preview=true){
   const c=model[i];if(!c)return;
   index=i;if(preview)Transport.revise(index);
   UI.clips()
 }
 function save(){
   const stream=JSON.stringify({format:'BailongChoreography',version:1,title:'白龙娘 · 我的编舞',rate:M.rate,list},null,2);
   Files.text(stream,'我的编舞.bailong.json');note('已下载编舞文件，可随时再打开')
 }
 function load(s){
   const o=JSON.parse(s);
   if(o.format!=='BailongChoreography'||o.version!==1)throw Error('这不是本播放器的编舞文件');
   const a=check(o.list);
   if(!a.length)throw Error('此编舞没有动作');
   if(M.mode!=='compose')UI.mode('compose');
   if(addGroup(a,true,false)){index=0;Transport.revise(0);UI.clips();note('已打开 '+list.length+' 个片段，可撤销')}
 }
 const chinese={'零':0,'半':.5,'一':1,'两':2,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10};
 function count(s){
   if(!s)return 1;if(!isNaN(+s))return +s;
   if(chinese[s])return chinese[s];
   if(s.includes('十')){const [a,b]=s.split('十');return (chinese[a]||1)*10+(chinese[b]||0)}
   return 1
 }
 const tokens=[
  ['dance','跳一支舞|整首|跳舞|表演整曲|镜海潮生|主舞|dance'],
  ['signal','(?:举起|抬起|伸出)?(?:左手|右手|双手|两只手)?(?:来个|来一个|摆个|做个|做一个|摆一个)?(?:比个耶|比耶|比个V|比V|剪刀手|胜利手势|点赞|点个赞|竖起大拇指|竖大拇指|握拳|握紧拳头|攥拳|摇滚|小指约定|拉钩|张开手掌|摊开手掌|摊开)'],
  ['lift','(?:举起|抬起|抬|举)(?:左手|右手|双手|两只手)|(?:左手|右手|双手|两只手)(?:举起|抬起|挥手|挥一挥|招手)'],
  ['heart','爱心|比(?:一)?个心|比心|送心|笔芯|heart'],
  ['wave','打(?:个)?招呼|挥(?:一)?挥手?|挥手|招(?:一)?招手?|招手|摆手|你好|再见|拜拜|wave|hello'],
  ['kiss','飞吻|亲(?:亲|一下|一口)|么么哒|kiss'],
  ['wings','展(?:开|一下)?(?:双)?(?:龙翼|双翼|翅膀|翼|翅)|张开(?:双)?翅膀|扇(?:动)?翅膀|亮翅|wings|飞起来'],
  ['spin','转(?:一|两|二|三|四|五|[1-9])?(?:个)?圈|旋转|旋舞|转身一周|旋身|spin'],
  ['jump','跳起来|腾空|跃起|起跳|跳跃|蹦|跳(?!舞)|jump'],
  ['bow','鞠躬|弯腰|行礼|谢幕|道谢|拜谢|bow'],
  ['cloud','(?:玩|接|抱|捧|逗|托|摸|抛)(?:一下|一抛|一玩)?(?:小)?云(?:团|朵)?|云朵|云团|cloud'],
  ['point','指向|指(?:一)?下|点星|指天|point'],
  ['sleep','困了|小憩|睡(?:觉)?|打瞌睡|sleep'],
  ['glide','滑翔|飞行|飞过|往前飞|向前飞|滑行|glide'],
  ['lookL','(?:看向|看|望向|头向|朝|向|往)左(?:边)?(?:看|望|转头)|看(?:向)?左(?:边)?|左顾'],
  ['lookR','(?:看向|看|望向|头向|朝|向|往)右(?:边)?(?:看|望|转头)|看(?:向)?右(?:边)?|右盼'],
  ['turnR','左转|转向左|(?:朝|向|往)左转|左拐'],
  ['turnL','右转|转向右|(?:朝|向|往)右转|右拐'],
  ['sideR','(?:向|朝|往)?左(?:边)?(?:移|挪|走|跨|侧步|平移|横移|迈)'],
  ['sideL','(?:向|朝|往)?右(?:边)?(?:移|挪|走|跨|侧步|平移|横移|迈)'],
  ['back','(?:往|向|朝)?后(?:退|走|移|挪|撤)|退后|倒退|退|back'],
  ['walk','(?:往|向|朝)?前(?:走|移|进|挪|迈)|走向我|走过来|走路|迈步|走|walk'],
  ['rest','停留|停顿|定格|等(?:待)?|暂停|停|保持|rest|pause'],
  ['idle','呼吸|待机|发呆|idle'],['wink','眨(?:一下|一只|单)?眼|wink'],
  ['nod','点(?:点)?头|同意|nod'],['shake','摇(?:摇)?头|不同意|shake'],['happy','微笑|笑(?:一笑|一下)?|开心|smile']
 ];
 // Deterministic, longest command first. Unknown phrases are never executed or sent elsewhere.
 const dictionary=tokens.map(([id,r])=>[id,new RegExp('^(?:'+r+')','i')]);
 const numPat=/([0-9]+(?:\.[0-9]+)?|[两半一二三四五六七八九十]+)\s*(秒钟|秒|拍|步|圈|遍|次|下|周|s)/i;
 function parse(src){
   const s=String(src).normalize('NFKC').slice(0,520).replace(/\s+/g,'').replace(/，|；|。|！|、|~|→|然后|接着|最后|紧接着|之后|再来|再做|再|并且|并|接下来/g,',');
   const items=[],unknown=[];
   for(let part of s.split(/[,\n;!？?]+|\.(?!\d)/).filter(Boolean)){
     const found=[];
     for(let j=0;j<part.length;){
       let best=null;
       for(const [id,r] of dictionary){const m=r.exec(part.slice(j));if(m&&(!best||m[0].length>best[1]))best=[id,m[0].length]}
       if(best){found.push({at:j,id:best[0]});j+=best[1]}else j++
     }
     if(!found.length){
       if(!/^(请|你好呀|小白|白龙娘|gpt|谢谢|麻烦你|开始|结束)$/i.test(part))unknown.push(part.slice(0,15));
       continue
     }
     for(const [j,c] of found.entries()){
       const id=c.id,line=part.slice(j===0?0:c.at,found[j+1]?.at??part.length),info=line.match(numPat);
       const amount=clamp(count(info?.[1]),.25,24),unit=info?.[2];
       const command=id==='signal'||id==='lift';
       const d=Steps.moveTime(command?'wave':id),pace=/慢慢|慢点|缓缓|缓慢/.test(line)?1.42:/快速|快点/.test(line)?.743:1;
       const length=unit==='秒'||unit==='秒钟'||unit==='拍'||unit==='s';
       let loops=length||!unit||unit==='下'&&amount===1?1:amount;
       let secs=length?amount*(unit==='拍'?.5:1):d*loops*pace;
       if(unit==='步'&&Steps.isMove(id)){
         loops=amount*.5;secs=d*loops*pace
       }
       if(length&&Steps.isMove(id))loops=Math.max(.5,Math.round(secs/d*2)/2);
       const view=/特写|近景/.test(line)?'face':/全身|远景/.test(line)?'wide':/环绕/.test(line)?'orbit':null;
       const entry={id,duration:Math.round(secs*20)/20,loops,view};

       if(command){
          entry.id='wave';entry.hands=/双手|两只手/.test(line)?2:line.includes('右手')?0:1;
          entry.sign=/耶|剪刀|胜利|比个?v/i.test(line)?'剪刀手':/赞|拇指/.test(line)?'点赞':/拳/.test(line)?'握拳':line.includes('摇滚')?'摇滚':/约定|拉钩/.test(line)?'小指约定':'摊开';
          entry.label=['右手','左手','双手'][entry.hands]+(id==='lift'?'举起':entry.sign);entry.view=view||'hero'
       }
       items.push(normal(entry))
     }
   }
   return {items,unknown}
 }
 function submit(raw,action='append'){
   const o=parse(raw);
   if(!o.items.length){note('没找到动作。试试“挥手，再转一圈，最后比心”');return false}
   const instant=action==='play';
   if(!addGroup(o.items,action!=='append',!instant))return false;
   if(instant){index=0;Transport.start('reel',true);Lens.pick('director',true)}
   note('已编入 '+o.items.length+' 个动作'+(o.unknown.length?' · 未识别「'+o.unknown.join('、')+'」':''));
   return true
 }
 const presets=[
   '向右走两步，挥手，转一圈，比心，飞吻，再鞠躬',
   '双手比耶，左手点赞，右手握拳，转一圈，鞠躬',
   '往左走两步，朝我挥挥手，滑翔，展翼，逗云，微笑',
   '点头，往前走两步，眨眼，比个心，后退两步，谢幕',
   '飞吻，跳起来，旋身，指天，转两圈，展翼，鞠躬'
 ];
 try{
   const old=storeBits.read(key,null);
   if(old?.version===1)list.push(...check(old.list));
 }catch{}
 compute();
 return {get list(){return list},get timeline(){return model},get index(){return index},get length(){return total},get version(){return revision},
   get canUndo(){return !!undo.length},get canRedo(){return !!redo.length},title,slot,sample:evalAt,eye,addGroup,addAction,addPose,modify,setDuration,move,copy,del,clear,select,roll,parse,submit,save,load,presets}
})();
