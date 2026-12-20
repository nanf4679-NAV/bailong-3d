// Declarative controls shared by the right drawer and the floating menus.
const Skin=(()=>{
 const attrs=(a={})=>Object.entries(a).filter(([k,v])=>v!==false&&v!==null&&v!==undefined).map(([k,v])=>' '+k+'="'+safeText(v)+'"').join('');
 const btn=(go,txt='',id='',cls='',data={})=>'<button class="'+cls+'"'+attrs({'data-go':go||null,...data})+'>'+(id?icon(id):'')+(txt?'<span>'+safeText(txt)+'</span>':'')+'</button>';
 const row=(v='',cls='')=>'<div class="row '+cls+'">'+v+'</div>';
 const title=(a,b='')=>'<div class="minor"><h3>'+safeText(a)+'</h3>'+b+'</div>';
 const little=(val,t='')=>'<small class="explain '+t+'">'+safeText(val)+'</small>';
 const opt=(val,txt,on)=>'<option value="'+safeText(val)+'"'+(on?' selected':'')+'>'+safeText(txt)+'</option>';
 function range(l,k,x,a,b,step=1,unit='',d=0,extra=''){
  return '<label class="slider '+extra+'"><span>'+safeText(l)+'</span><input type="range" aria-label="'+safeText(l)+'" data-axis="'+safeText(k)+'" data-unit="'+safeText(unit)+'" data-decimals="'+d+'" min="'+a+'" max="'+b+'" step="'+step+'" value="'+x+'"><output>'+Number(x).toFixed(d)+safeText(unit)+'</output></label>'
 }
 function strip(l,cmd,items,value,a={}){
   return '<div class="tabs" role="group" aria-label="'+safeText(l)+'">'+items.map(([v,t])=>btn(cmd,t,'',v===value?'on':'',{'data-val':v,'aria-pressed':v===value?'true':'false',...a})).join('')+'</div>'
 }
 function toggle(t,go,v,prop=''){
    return '<button class="switch" data-go="'+go+'" data-val="'+safeText(prop)+'" aria-pressed="'+!!v+'"><span>'+t+'</span><i></i></button>'
 }
 function part(t,b=''){return '<div class="group">'+title(t)+b+'</div>'}
 function tile(id,key='',small=false){
    const glyph=({wink:'eye',happy:'face',nod:'hero',shake:'hero',lookL:'left',lookR:'right',walk:'pose',back:'undo',sideL:'right',sideR:'left',turnL:'redo',turnR:'undo',glide:'wings',rest:'wait',idle:'moon'})[id]||id;
    const n=Steps.names[id]||actBy(id)?.name||id;
    return '<button data-step="'+id+'" title="'+n+' · '+stepStamp(Steps.moveTime(id),2)+' 秒" class="tile'+(small?' small':'')+'">'+icon(glyph)+'<span>'+safeText(n)+'</span>'+(key?'<kbd>'+key+'</kbd>':'')+'</button>'
 }
 function section(id,name,description='',body='',right='',bottom=''){
   return '<section class="drawer current" id="'+id+'"><div class="drawerHead"><div><h2>'+safeText(name)+'</h2>'+(description?little(description):'')+'</div><div class="row mini">'+right+btn('exitPane','','close','square',{title:'关闭','aria-label':'关闭'})+'</div></div><div class="drawerScroll">'+body+'</div>'+bottom+'</section>'
 }
 return {attrs,btn,row,title,little,range,strip,opt,toggle,tile,section,part}
})();
const Editors=(()=>{
 let stamp='',scratch='',sample=0,dragItem=-1,touchStart=null,oldPhase=-1,activeGroup='main',lastPose=0;
 const {btn,row,title,little,range,strip,opt,toggle,tile,section,part}=Skin;
 const root=$('panes');
 const keep=(html,change=false)=>{
   const last=change?0:root.querySelector('.drawerScroll')?.scrollTop||0;
   root.innerHTML=html;root.querySelector('.drawerScroll').scrollTop=last;
   all('input[type=range]',root).forEach(paintSlider)
 };
 function actions(choreo=false){
   const tabs=strip('选择动作','group',[['main','动作'],['walk','移动'],['face','神态']],activeGroup);
   const g=activeGroup==='walk'?Steps.travelIds.concat('rest','idle'):activeGroup==='face'?Steps.faces:Steps.actHot;
   const right=choreo?'<div class="tileList compact">'+g.map(id=>tile(id,'',true)).join('')+'</div>':'<div class="tileList">'+g.map(id=>tile(id,activeGroup==='main'?(Steps.actHot.indexOf(id)+1)%10+'':'')).join('')+'</div>';
   return tabs+right
 }
 function field(full){
   return '<div class="spell"><textarea id="order" aria-label="本地中文动作口令" maxlength="520" rows="2" placeholder="向右走两步，挥手，转一圈，比心">'+safeText(scratch)+'</textarea>'+row(btn('example','换一句','regen','flat')+btn('submit',full?'添加到编舞':'立即表演',full?'add':'play','gold small',{title:'回车确认'}))+'</div><div id="parsePreview"></div>'
 }
 function palette(change=true){
    const body=actions()+title('一句话编舞','<span class="tag">离线口令</span>')+field(false)+little('试试「左手点赞，双手比耶，转两圈」。可以写次数、步数和停留秒数。')+row(btn('goCompose','打开编舞台','compose','wideLine'));
    keep(section('library','动作库','点选即演 · 数字键 1 至 0 快捷触发',body),change);
    parseView()
 }
 function parseView(){
    const box=$('parsePreview');if(!box)return;
    const p=Sequence.parse(scratch);let s='';
    if(p.items.length)s+='<span>'+p.items.slice(0,10).map(c=>safeText(Sequence.title(c))).join(' · ')+(p.items.length>10?' …':'')+'</span>';
    if(p.unknown.length)s+='<span class="warn">未识别 '+safeText(p.unknown.join('、').slice(0,36))+'</span>';
    box.innerHTML=s
 }
 function compose(change=true){
    const top=btn('compUndo','','undo','square',{title:'撤销','aria-label':'撤销',id:'compUndo'})+btn('compRedo','','redo','square',{title:'重做','aria-label':'重做',id:'compRedo'});
    const b=field(true)+row(btn('analyze','随音乐编舞','spark','wideLine'))+'<div id="compActs">'+actions(true)+'</div>'+title('动作顺序','<span id="stat"></span>')+
      '<div id="clips"></div><div id="clipDetail"></div>'+
      '<div class="opRow">'+btn('openComp','打开','upload','flat')+btn('saveComp','保存编舞','save','flat')+btn('clear','清空','bin','flat')+'</div>';
    const footer='<div class="drawerFoot">'+btn('composePlay','从头播放','play','gold grow',{id:'composePlay'})+btn('vmd','导出 VMD','save','ghost',{id:'compVmd'})+'</div>';
    keep(section('composer','编舞台','',b,top,footer),change);parseView();clips(false)
 }
 function clips(scroll=true){
   if(!$('clips'))return;
   const list=Sequence.timeline,index=Sequence.index,n=list.length;
   $('stat').textContent=n+' 段  /  '+Sequence.length.toFixed(2)+' 秒';
   $('compUndo').disabled=!Sequence.canUndo;$('compRedo').disabled=!Sequence.canRedo;
   $('composePlay').disabled=$('compVmd').disabled=!n;
   const holder=$('clips');
   holder.innerHTML=n?list.map((c,i)=>'<button data-go="clip" data-val="'+i+'" draggable="true" class="'+(index===i?'selected':'')+'" title="'+safeText(Sequence.title(c))+'"><i>'+String(i+1).padStart(2,'0')+'</i><span>'+safeText(Sequence.title(c))+'</span><small>'+c.duration.toFixed(2).replace(/0$/,'')+'s</small></button>').join(''):'<div class="empty">'+icon('compose')+'<span>选择动作或输入口令，组成第一段舞。</span></div>';
   if(scroll&&n){
      const focus=holder.querySelector('.selected');if(focus)holder.scrollLeft=focus.offsetLeft-holder.clientWidth*.5+focus.clientWidth*.5
   }
   let detail='';
   if(n&&list[index]){
     const c=list[index];
     const ops=btn('prevClip','','left','square',{title:'往前移动','aria-label':'往前移动',disabled:index<=0?'disabled':null})+btn('nextClip','','right','square',{title:'往后移动','aria-label':'往后移动',disabled:index>=n-1?'disabled':null})+btn('dupClip','','copy','square',{title:'复制','aria-label':'复制片段'})+btn('delClip','','bin','square',{title:'移除','aria-label':'删除片段'});
     detail=title(Sequence.title(c),row(ops,'mini'))+
     '<div class="editRow">'+
       '<label>时长（秒）<input type="number" step=".05" min=".3" max="90" id="clipDuration" value="'+c.duration+'"></label>'+
       '<label>镜头<select id="clipView">'+[['','自动'],['hero','半身'],['wide','全身'],['face','面部']].map(([v,n])=>opt(v,n,(c.view||'')===v)).join('')+'</select></label></div>'+
       (c.id==='pose'?range('过渡','clip:blend',Math.round(c.blend*100),0,100,1,'%')+row(btn('poseClip','继续调整定格','pose','wideLine')):'');
   }
   $('clipDetail').innerHTML=detail;all('input[type=range]',$('clipDetail')).forEach(paintSlider);
   if(scroll&&n){
      const view=root.querySelector('.drawerScroll'),end=$('clipDetail').getBoundingClientRect().bottom-view.getBoundingClientRect().bottom;
      if(end>0&&view.clientHeight>342)view.scrollBy({top:end+13,behavior:'smooth'})
   }
 }
 function digitsUI(data,s){
   const f=handDigits[s.finger],i=f.id;
   let mid=strip('左右手','handSide',[[0,'右手'],[1,'左手']],s.lane);
   mid+='<div class="digits">'+fingerNames.map((name,j)=>btn('digit',name,'',f.fi===j?'on':'',{'data-val':j+s.lane*5})).join('')+'</div>';
   mid+=title('手势')+'<div class="choiceGrid">'+Poser.gestures.map((name,j)=>btn('gesture',name,'','',{'data-val':name})).join('')+'</div>';
   mid+=title(f.label,btn('focus','聚焦','target','flat'));
   const labels=f.fi?['掌指关节','近端指节','远端指节','指间展开']:['拇指对掌','掌指关节','指间关节','向掌内收'];
   for(let j=0;j<4;j++){
      const init=j===3?0:f.initial[j],low=(j===3?-f.splay:f.low[j])+init,high=(j===3?f.splay:f.high[j])+init;
      const v=(data.digits[i][j]+init)/degrees;
      mid+=range(labels[j],'digit:'+i+':'+j,v,Math.round(low/degrees),Math.round(high/degrees),.5,'°')
   }
   mid+=little('拖动指尖，或按住 Shift 上下拖动整根手指。按住 Alt 可控制侧摆。');
   return mid
 }
 function facesUI(data){
   const mid='<div class="choiceGrid face">'+Object.keys(Poser.facePresets).map(name=>btn('facePreset',name,'','',{'data-val':name})).join('')+'</div>'+
    title('眼神',btn('focus','聚焦','target','flat'))+
    [['horizontal','左右视线',-100],['vertical','上下视线',-100],['L0','闭左眼',0],['L1','闭右眼',0],[8,'眉高',-100],[9,'眉形',-100]].map(([k,n,l])=>range(n,'exp:'+k,Poser.resolveState(String(k))*100,l,100,1,'%')).join('')+
    title('嘴型与脸颊')+
    [[4,'微笑',-100],[5,'张嘴',0],[6,'圆口',0],['flush','脸红',0],[7,'云团闭眼',0]].map(([k,n,l])=>range(n,'exp:'+k,Poser.resolveState(String(k))*100,l,100,1,'%')).join('');
   return mid
 }
 function bodyUI(data,s){
   const details=boneInfo[s.sel];
   const groups=Poser.displayGroups.map(([name,ls])=>'<optgroup label="'+name+'">'+ls.map(k=>opt(k,boneInfo[k].label,k===s.sel)).join('')+'</optgroup>').join('');
   const q='<div class="field"><label for="jointPick">关节</label><select id="jointPick">'+groups+'</select></div>';
   const mid=q+
    '<div class="choiceGrid bGrid">'+['Head','Hips','Palm.R','Palm.L','Foot.R','Foot.L','Wing.R','Wing.L','TailBase'].map((id,j)=>btn('joint',['头部','骨盆','右手','左手','右脚','左脚','右翼','左翼','尾根'][j],'',id===s.sel?'on':'',{'data-val':id})).join('')+'</div>'+
    title(details.label)+details.ranges.map(([l,h],j)=>range(['屈伸','旋转','侧摆'][j],'angle:'+s.sel+':'+j,data.angles[s.sel][j],l,h,.5,'°')).join('')+
    title('整体位置')+
    range('朝向','exp:X3',unwrap(data.root[3])/degrees,-180,180,1,'°')+
    range('腾空','exp:X1',data.root[1],-.1,3.6,.01,'',2)+
    toggle('拖腕、踝时联动四肢','ik',s.useIK)+little('拖金色关节点调姿。按住 Shift 拖骨盆可以移动角色，按住 Alt 拖手腕可单独旋转。');
   return mid
 }
 function pose(change=false){
    const s=Poser.state,data=Poser.data;
    const top=btn('poseUndo','','undo','square',{title:'撤销','aria-label':'撤销',id:'poseUndo'})+btn('poseRedo','','redo','square',{title:'重做','aria-label':'重做',id:'poseRedo'});
    const tabs=strip('调姿部位','poseTab',[['body','身体'],['hands','手指'],['face','表情']],s.part);
    const mid=s.part==='hands'?digitsUI(data,s):s.part==='face'?facesUI(data):bodyUI(data,s);
    const foot='<div class="drawerFoot">'+btn('zeroPart',s.part==='body'?'复位关节':s.part==='hands'?'复位手势':'复位表情','regen','ghost grow')+btn('zeroAll','全身复位','reset','ghost grow')+'</div>';
    keep(section('poseEdit','姿态工坊','',tabs+mid+'<div class="separator"></div>'+(s.part!=='face'?toggle('显示控制点','markers',s.show):'')+toggle('松手保留发丝与水袖','hold',M.held)+row(btn('goCompose','到编舞台查看定格','compose','wideLine'))+row(btn('vmd','导出当前姿势 VMD','save','wideLine')),top,foot),change||stamp!==s.part);
    stamp=s.part;poseValues()
 }
 function poseValues(){
    if(!$('poseUndo'))return;
    $('poseUndo').disabled=!Poser.canUndo;$('poseRedo').disabled=!Poser.canRedo;
    for(const el of all('[data-axis]',root)){
     const [type,k,j]=el.dataset.axis.split(':'),d=Poser.data;
     if(type==='angle')el.value=d.angles[k][j];
     if(type==='digit')el.value=(d.digits[k][j]+(+j===3?0:handDigits[k].initial[j]))/degrees;
     if(type==='exp')el.value=Poser.resolveState(k)*(k==='X3'?1/degrees:k==='X1'?1:100);
     paintSlider(el)
    }
 }
 function parseAxis(el){
    const [type,k,j]=el.dataset.axis.split(':'),v=+el.value;
    if(type==='angle')Poser.setAxis(k,+j,v);
    if(type==='digit')Poser.digitAxis(+k,+j,v);
    if(type==='exp')Poser.setState(k,v*(k==='X3'?degrees:k==='X1'?1:.01));
    paintSlider(el)
 }
 function go(a,b,t){
  const i=+b;
  switch(a){
   case 'group':activeGroup=b;if($('compActs'))$('compActs').innerHTML=actions(true);else palette(false);break;
   case 'example':scratch=Sequence.presets[sample++%Sequence.presets.length];$('order').value=scratch;parseView();break;
   case 'submit':{
     if(!scratch.trim()){go('example');$('order').focus();return}
     const live=!!$('library');
     if(Sequence.submit(scratch,live?'play':'append')){scratch='';if(live)UI.close();else{$('order').value='';parseView()}}
     break
   }
   case 'compUndo':Sequence.roll();break;
   case 'compRedo':Sequence.roll(true);break;
   case 'composePlay':Transport.start('reel',true);Lens.pick('director',true);break;
   case 'goCompose':UI.mode('compose');break;
   case 'clear':Sequence.clear();break;
   case 'openComp':$('inputSequence').click();break;
   case 'saveComp':Sequence.save();break;
   case 'prevClip':Sequence.move(Sequence.index,Sequence.index-1);break;
   case 'nextClip':Sequence.move(Sequence.index,Sequence.index+1);break;
   case 'dupClip':Sequence.copy();break;
   case 'delClip':Sequence.del();break;
   case 'clip':Sequence.select(i);break;
   case 'poseClip':{const c=Sequence.timeline[Sequence.index];UI.mode('pose');Poser.use(c.pose);pose(true);break}
   case 'vmd':MotionIO.exportCurrent();break;
   case 'handSide':Poser.chooseSide(i);break;
   case 'gesture':Poser.hand(b);break;
   case 'digit':Poser.pick(i);break;
   case 'facePreset':Poser.face(b);break;
   case 'joint':Poser.pick(b);break;
   case 'poseUndo':Poser.undo();break;
   case 'poseRedo':Poser.undo(true);break;
   case 'focus':Poser.pick(Poser.state.part,true);break;
   case 'poseTab':Poser.pick(b,true);break;
   case 'zeroPart':Poser.zero();break;
   case 'zeroAll':Poser.zero(true);break;
   case 'savePose':Poser.freeze(false);break;
   case 'keyCam':Poser.freeze(true);break;
   case 'ik':Poser.ik=!Poser.state.useIK;pose();break;
   case 'markers':Poser.visible=!Poser.state.show;pose();break;
   default:return false
  }
  return true
 }
 function mount(){
  root.addEventListener('input',e=>{
     const el=e.target;
     if(el.id==='order'){scratch=el.value;parseView()}
     if(el.dataset.axis)parseAxis(el)
  });
  root.addEventListener('change',e=>{
    const el=e.target;
    if(el.id==='jointPick')Poser.pick(el.value);
    if(el.id==='clipDuration')Sequence.setDuration(Sequence.index,+el.value);
    if(el.id==='clipView')Sequence.modify(Sequence.index,{view:el.value,cam:null});
    if(el.dataset.axis==='clip:blend')Sequence.modify(Sequence.index,{blend:+el.value/100});
  });
  root.addEventListener('keydown',e=>{
    if(e.target.id==='order'&&e.code==='Enter'&&!e.isComposing&&!e.shiftKey){e.preventDefault();go('submit')}
    if(e.target.dataset.axis&&M.mode==='pose'&&!e.repeat)Poser.push()
  });
  root.addEventListener('pointerdown',e=>{
    if(e.target.dataset.axis&&M.mode==='pose')Poser.push()
  });
  root.addEventListener('dragstart',e=>{
    const chip=e.target.closest('[data-go=clip]');if(chip){dragItem=+chip.dataset.val;e.dataTransfer.setData('text/plain',String(dragItem));e.dataTransfer.effectAllowed='move'}
  });
  root.addEventListener('dragover',e=>{if(e.target.closest('[data-go=clip]')&&dragItem>=0)e.preventDefault()});
  root.addEventListener('drop',e=>{
    const chip=e.target.closest('[data-go=clip]');if(chip&&dragItem>=0){e.preventDefault();Sequence.move(dragItem,+chip.dataset.val);dragItem=-1}
  });
  root.addEventListener('dragend',()=>dragItem=-1)
 }
 return {palette,compose,clips,pose,poseValues,go,mount}
})();
