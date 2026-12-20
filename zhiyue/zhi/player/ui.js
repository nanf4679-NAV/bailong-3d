const UI=(()=>{
 const {btn,row,title,little,range,strip,opt,toggle,tile,section,part}=Skin;
 const root=$('panes'),floaters=$('floaters');
 const zones={auto:'随乐章',moon:'月阙',tide:'碧潮',bloom:'花汀',dawn:'曙金',void:'素幕'};
 const viewNames={hero:'半身',wide:'全身',face:'特写',track:'跟随',orbit:'环绕',director:'运镜',free:'自由',left:'左手',right:'右手',feet:'鞋履'};
 const iconCam=n=>n==='left'||n==='right'?'hand':n==='feet'?'target':n;
 let savedVol=.78,stamp='',oldRunning=false,sceneName='',lastLive='',lastKey='',lastMode='',viewStamp='',lastBlock='',oldRate='',oldVol=0,trackSig='',lastEpoch=-1,partNames=[],cleanId=0,seed=0,markers='',width=0,oldPixels=-1,drawTime=-1,oldTransport='',extraTime=-1;
 let tip='',videoMsg='';
 function shortcuts(){
   $('steps').innerHTML=Steps.actHot.slice(0,6).map((id,i)=>'<button data-step="'+id+'" title="'+Steps.names[id]+' · '+(i+1)+'"><strong>'+Steps.names[id]+'</strong><span class="ring">'+icon(id)+'</span><small>'+(i+1)+'</small></button>').join('')+
    '<button class="library" data-panel="action" title="全部动作与中文口令"><strong>更多</strong><span class="ring">'+icon('grid')+'</span></button>'
 }
 function buildRail(){
    const data=M.jam?[[0,'即兴伴奏',M.duration]]:M.source==='reel'?Sequence.timeline.map((s,i)=>[s.startAt,Sequence.title(s),s.endAt]):M.source==='import'?[[0,MotionIO.title,M.duration]]:chapters.map((c,i)=>[i*16,c,i*16+16]);
    partNames=data;
    const total=M.duration||1,zone=$('sections'),scale=zone.getBoundingClientRect().width;
    let last=-Infinity,n=0;
    zone.innerHTML=data.map(([at,label,end],i)=>{
      if(at/total*scale-last<52)return '';
      let w=Math.max(1,(end-at)/total*100),x=at/total*100;
      last=at/total*scale;n++;
      if(x>95||w<2)return '';
      return '<button style="left:'+x+'%;max-width:'+Math.max(w*.87,4.6)+'%" data-go="part" data-val="'+i+'" title="'+safeText(commonTime(at)+' '+label)+'">'+safeText(label)+'</button>'
    }).join('');
    $('ticks').innerHTML=data.map(([at],i)=>i?'<i style="left:'+at/total*100+'%"></i>':'').join('');
    $('timeline').setAttribute('aria-valuemax',String(total));
    $('duration').textContent=commonTime(total);lastBlock='unset';oldPixels=-1
 }
 function drawWave(now){
    const c=$('waveform'),rect=c.getBoundingClientRect();if(rect.width<1||rect.height<1)return;
    const ctx=c.getContext('2d'),dpr=Math.min(2.24,devicePixelRatio||1);
    let w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
    let x=Math.round(now*w);
    if(c.width!==w||c.height!==h){c.width=w;c.height=h}
    else if(x===oldPixels)return;
    oldPixels=x;ctx.clearRect(0,0,w,h);ctx.lineCap='round';
    const count=Math.floor(w/(3.5*dpr));
    const gap=w/count;ctx.lineWidth=1.37*dpr;
    for(let j=0;j<count;j++){
      let at=(j+.42)*gap;
      let p=j/count,t=p*(M.duration||80);
      let a;
      if(musicBands&&Score.original){
       const k=Math.floor(((t%.00001+t)%80)*60);
       a=(musicBands[1][k]*.58+musicBands[2][k]*.27+musicBands[0][k]*.15)/255
      }else a=.43+.194*sin(j*1.667)+.034*cos(j*.078)+.109*cos(j*1.133);
      const hh=h*clamp(.051+a*.432,.06,.5);
      ctx.strokeStyle=at<=x?'rgba(255,222,159,.93)':'rgba(183,215,243,.63)';
      ctx.beginPath();ctx.moveTo(at,h*.5-hh);ctx.lineTo(at,h*.5+hh);ctx.stroke()
    }
 }
 function tickRail(){
    if(M.mode==='pose')return;
    const sig=[M.source,M.jam,M.duration,Sequence.version,Score.title,innerWidth,innerHeight].join('/');
    if(sig!==trackSig){buildRail();trackSig=sig}
    const t=M.source==='live'&&!M.jam?0:M.t;
    const fraction=clamp(t/(M.duration||1));
    setLabel($('time'),commonTime(t));
    setLabel($('titleSong'),M.jam?'即兴伴奏':M.source==='reel'?'我的编舞':M.source==='import'?MotionIO.title:!Score.original?Score.title:'镜海潮生');
    const x=(fraction*100).toFixed(4)+'%';
    $('head').style.left=x;$('advanced').style.width=x;$('timeline').setAttribute('aria-valuenow',t.toFixed(3));
    const here=Math.max(0,partNames.findLastIndex(s=>s[0]<=t+.0001));
    if(lastBlock!==here){
      all('button',$('sections')).forEach(e=>e.classList.toggle('on',+e.dataset.val===here));
      all('i',$('ticks')).forEach((e,j)=>e.classList.toggle('visited',j<here));lastBlock=here;
      all('[data-go=clip]',root).forEach((e,i)=>e.classList.toggle('here',M.running&&i===here))
    }
    drawWave(fraction)
 }
 function sceneLabel(){
    return prefs.scene==='auto'?(M.source==='main'||M.jam||M.source==='reel'&&Sequence.timeline.some(c=>c.cutAt!=null))?'随乐章':'月阙':zones[prefs.scene]||'月阙'
 }
 function jointOverlay(){
   const host=$('jointMap'),s=Poser.state,key=[s.part,s.sel,s.finger,s.show,M.mode,M.clean].join('.');
   const list=Poser.markers();
   if(markers!==key||host.children.length!==list.length){
     markers=key;host.innerHTML=list.map(o=>'<div class="pin'+(o.active?' active':'')+'"><i></i><span>'+safeText(o.name)+'</span></div>').join('')
   }
   for(let j=0;j<list.length;j++){
     const e=host.children[j],p=list[j];
     e.style.transform='translate3d('+p.x.toFixed(2)+'px,'+p.y.toFixed(2)+'px,0)';
     e.style.display=p.show?'block':'none'
   }
 }
 function render(force=false){
   const r=force||M.dirty;
   let hud=$('boneRec');
   if(!hud){hud=document.createElement('button');hud.id='boneRec';hud.dataset.go='capBones';hud.style.cssText='position:fixed;top:11%;left:50%;z-index:110;transform:translateX(-50%);color:#fce5bc;padding:9px 15px;background:#281b32e8;border-radius:30px;border:1px solid #ffcc8866;font:13px var(--text)';document.body.appendChild(hud)}
   hud.hidden=!MotionIO.capturing;document.body.classList.toggle('cap-on',!hud.hidden);
   if(!hud.hidden)setLabel(hud,'● 动作记录 '+commonTime(MotionIO.recTime)+'　停止 O');
   if(r||lastLive!==M.action||lastMode!==M.source||oldRunning!==M.running){
     document.body.dataset.source=M.source;document.body.dataset.mode=M.mode;
     document.body.dataset.running=M.running?'yes':'no';
     document.body.classList.toggle('drawerOpen',M.panel==='action'||M.panel==='record');
     for(const e of all('[data-mode]',$('modes')))press(e,e.dataset.mode===M.mode&&!LoomUI.on);
     for(const e of all('[data-panel]'))e.classList.toggle('on',e.dataset.panel===M.panel);
     for(const e of all('[data-step]'))e.classList.toggle('hot',e.dataset.step===M.action);
     $('play').innerHTML=icon(M.running?'pause':'play');$('play').title=M.running?'暂停 Enter':'播放 Enter';$('play').setAttribute('aria-label',M.running?'暂停':'播放');
     $('repeat').setAttribute('aria-pressed',String(prefs.repeat));
     $('audioLevel').value=String(Math.round(prefs.volume*100));paintSlider($('audioLevel'));
     $('audioBtn').innerHTML=icon(prefs.volume>0?'volume':'mute');
     $('audioBtn').title=prefs.volume>0?'静音 M':'开启声音 M';
     $('rate').textContent=M.rate.toFixed((M.rate*10)%1===0?1:2)+'×';
     $('controlLive').style.visibility=M.mode==='stage'&&M.source!=='live'?'':'hidden';
     const label=sceneLabel(),sceneId=prefs.scene==='auto'?M.source==='main'?'spark':'moon':prefs.scene;
     $('skyName').textContent=label;$('skyIcon').innerHTML=icon(sceneId);
     $('full').hidden=!document.fullscreenEnabled;$('full').innerHTML=icon(document.fullscreenElement?'reduce':'full');
     $('record').classList.toggle('recording',M.recording);
     lastLive=M.action;lastMode=M.source;oldRunning=M.running;
     M.dirty=false
   }
   if(viewStamp!==Lens.mode||r){
    const k=Lens.mode;viewStamp=k;
    $('camBtn').innerHTML=icon(iconCam(k))+'<span>'+viewNames[k]+'</span>'+icon('down');
    if(M.panel==='view')all('[data-go=view]').forEach(b=>b.classList.toggle('on',b.dataset.val===k))
   }
   if(!M.clean&&(r||M.running||drawTime!==M.t||trackSig==='')){
     tickRail();drawTime=M.t
   }
   if(M.mode==='pose'||$('jointMap').childElementCount)jointOverlay();
   Files.update()
 }
 function open(id){
    if(LoomUI.on&&['record','action','video'].includes(id))LoomUI.show(false);
    if(M.panel===id){close();return}
    if(id==='record'&&M.recording){Files.stop();return}
    close(false);
    const isDrawer=['action','record'].includes(id);
    if(isDrawer&&M.mode!=='stage'&&id==='action'){mode('stage');return}
    M.panel=id;M.dirty=true;
    if(isDrawer){
      if(id==='action')Editors.palette();
      else exportsPanel();
      return
    }
    let h='',name='',c='popover pop-'+id,footer='';
    switch(id){
      case 'help':return help();
      case 'settings':
        name='舞台设置';
        h=title('渲染精度')+
          strip('画质','quality',[['auto','自动'],['soft','流畅'],['normal','清晰'],['high','精细'],['ultra','超清']],prefs.quality)+
          little(canvas.width+' × '+canvas.height+'　 WebGL 2　 '+Math.round(World.fps||0)+' FPS')+
          range('风力','wind',Math.round(prefs.wind*100),0,155,1,'%')+
          toggle('赛璐璐描线','pref',prefs.ink,'ink')+
          toggle('视线跟随指针','pref',prefs.follow,'follow')+
          toggle('星光与动作轨迹','pref',prefs.glow,'glow')+
          toggle('操作音效','pref',prefs.effects,'effects')+
          toggle('松手保留发丝与衣袖','hold',M.held)+
          row(btn('silk','梳理发丝','regen','ghost grow')+btn('help','操作指南','help','ghost grow'))+
          row(btn('clean','隐藏界面','eye','flat')+btn('full','切换全屏','full','flat'),'spaced');
        break;
      case 'scene':
        name='选择舞台';
        h='<div class="stages">'+Object.entries(zones).map(([k,n])=>btn('scene',n,k==='auto'?'spark':k,'stageThumb '+k+(prefs.scene===k?' on':''),{'data-val':k})).join('')+'</div>'+little('「随乐章」会在主舞曲中自动切换景色。');
        break;
      case 'view':
        name='镜头';
        h='<div class="views">'+Lens.views.map(k=>btn('view',viewNames[k],iconCam(k),Lens.mode===k?'on':'',{'data-val':k})).join('')+'</div>'+little('拖动空白处旋转，右键平移，滚轮缩放。');
        break;
      case 'speed':
        name='播放速度';
        h='<div class="choiceGrid">'+[.5,.75,1,1.25,1.5,2].map(n=>btn('rate',n+'×','',M.rate===n?'on':'',{'data-val':n})).join('')+'</div>';break;
      case 'beats':name='随音乐编舞';c+=' pop-track';h=BeatPlan.form();break;
      case 'track':
        name='曲目与动作';
        h='<div class="selectList">'+btn('main','镜海潮生 · 80 秒','moon',M.source==='main'?'on':'')+
          btn('analyze','随音乐编舞','spark')+
          btn('jam',M.jam?'结束即兴伴奏 · Y':'即兴伴奏 · Y','note',M.jam?'on':'')+
          btn('myChoreo','我的编舞 · '+Sequence.list.length+' 段','compose',M.source==='reel'?'on':'')+
          (typeof MotionIO!=='undefined'&&MotionIO.length?btn('lastImport',MotionIO.title,'film',M.source==='import'?'on':''):'')+
          btn('loadMotion','打开 VMD 或编舞文件','upload')+
          btn('loadAudio','选择本地音乐','note')+(!Score.original?btn('resetAudio','恢复原创配乐','reset'):'')+
          btn('export','录制与导出','camera2')+'</div>';
        h+=range('音量','volume',Math.round(prefs.volume*100),0,100,1,'%');break;
    }
    floaters.innerHTML='<section class="'+c+'">'+(name?'<div class="popTitle"><h3>'+name+'</h3>'+btn('close','','close','square',{title:'关闭','aria-label':'关闭'})+'</div>':'')+h+footer+'</section>';
    all('input[type=range]',floaters).forEach(paintSlider)
 }
 function exportsPanel(){
    const t=Files.available(),fmt=t?t.includes('mp4')?'MP4':'WebM':'';
    const head='只记录舞台画面和声音，不录桌面与麦克风。';
    let h=title('画面')+row(btn('photo','导出高清 PNG','camera','wideLine'));
    h+=title('视频',fmt?'<span class="tag">'+fmt+' · 30 FPS</span>':'')+little(t?head:'当前浏览器无法录制，请改用桌面版 Chrome 或 Edge。');
    if(t)h+=row(btn('recordMain',M.mode==='compose'?'录制整段编舞':'从头录制整段','film','gold grow'))+
           row(btn('recordFree','录制我的操控','capture','wideLine'))+little('按 V 随时开始或结束自由录制。录制时请保持窗口可见、尺寸不变。');
    if(Files.previous)h+=row(btn('downloadRec','再次保存上一段视频','save','flat'));
    h+=title('MikuMikuDance 动作')+row(btn('loadMotion','载入 VMD','upload','ghost grow')+btn('vmd',M.source==='live'?'导出定格':'导出动作','save','ghost grow'))+
       little('舞台播放时导出当前整段动作，调姿时保存单帧。动作文件请与配套的白龙娘 PMX 搭配使用。')+
       row(btn('goCompose','打开编舞台','compose','wideLine'));
    h+=title('控制录制')+row(btn('capBones',MotionIO.capturing?'结束记录':'记录骨骼 · O','pose','ghost grow')+btn('capCamera','导出运镜','director','ghost grow'))+little('按 O 开始记录操作，再按 O 停止。录下的动作与镜头可分别保存。')+(MotionIO.lastRecording?row(btn('takeExport','保存动作','save','ghost grow')+btn('takeCamera','保存镜头','save','ghost grow')):'');
    keepExport(section('exports','录制与导出','',h))
 }
 function keepExport(html){root.innerHTML=html}
 function help(){
    const keys=[['W A S D','前进、左移、后退、右移'],['Q / E','向左或向右转身'],['Shift + W','滑翔'],['空格','跃起'],['1 – 6','挥手、比心、旋舞、展翼、飞吻、谢幕'],['7 8 9 0','点星、小憩、逗云、跃起'],['Enter','播放或暂停'],['Y','即兴伴奏 · 边操作边听歌'],['C / B','切换镜头或舞台'],['H / F','隐藏界面或切换全屏'],['P / V','拍照或开始、结束录制'],['O','开始或停止记录骨骼与运镜'],['R / Esc','归位或返回自由操控'],['I / G','编舞或调姿'],['K / J','调姿时存入编舞或显示控制点'],[', / .','暂停并前后移动一帧'],['Ctrl + Z / Y','撤销或重做'],['T / L / M','描线、保留拖拽、静音']];
    if(LoomUI.on)keys.splice(0,keys.length,...[
       ['U','进入或离开织月'],['方向键','环绕查看角色'],['空格 + 方向键','按住空格抓取所选织物，再按方向键牵动'],['L / 1','定住或松开。数字 1 在抓取时生效'],['Z','拢起或放下两侧裙摆'],['X','吹起一阵风'],['R / 2','修补所有破口。完好时数字 2 比心'],['Ctrl + Z / Y','撤销或重做破损与修补'],['+ / - / 0','放大、缩小或回到全身'],['N','收起或展开材质面板'],['Ctrl + S','保存配色、物理参数与破口'],['T','切换描线与柔和光照'],['H / F','隐藏界面或切换全屏'],['P / V','拍照或录制'],['Enter','回到舞台起舞'],['W A S D','移步'],['G / I','调姿或编舞'],['/','操作指南']
    ]);
    const tips=LoomUI.on?[
       ['hand','捏住一小片','直接在裙摆、水袖和绫袜上拖动。打开「定住」再松手，其他部分仍会垂落。每块布可以留一个抓点。'],
       ['orbit','看细节','点部位名称对焦，滚轮缩放。拖空白、右键或按住 Shift 旋转，中键或 Alt 平移。触屏可用双指平移和缩放。'],
       ['regen','观察抽丝','选「绫袜」时两侧裙边会拢起。张力到顶并维持片刻才会断线，腰头、肩缝和发丝受保护。'],
       ['settings','搭配材质','切换织法和颜色。打开「风向与物理」调整风力、摩擦和侧光，也能把配置存成文件。'],
       ['spark','拨开发丝','顺着发束轻轻梳开，发梢顺重力落下。摩擦力越高，分缝保留越久。点「还原本层」可重新梳顺。'],
       ['camera2','留下画面','P 拍照，V 开始或结束录制。VMD 只保留角色骨骼和镜头等动作，衣料细节请用视频记录。']
    ]:[
      ['hand','摸摸她','点脸会眨眼，点云团会互动。拖动发丝、水袖、裙摆、龙尾与翅膀，松手后会自然摆动。'],
      ['orbit','选个角度','拖动空白处旋转视角，右键拖动平移，滚轮或双指缩放。双击空白处切换全身和半身。'],
      ['compose','编一段舞','输入“向右走两步，挥手，转一圈，比心”。动作口令在本地匹配，可拖动片段排序。'],
      ['pose','定格与关节','在舞曲任意一帧进入调姿，拖动关节或指尖，保存到编舞台。在“表情”里能单独调整两只眼。'],
      ['spark','手柄支持','左摇杆移动，右摇杆转镜头，肩键转身，右扳机滑翔。A 跃起，B 旋舞，X 挥手，Y 展翼，开始键播放。']
    ];
    floaters.innerHTML='<div class="modalWrap"><section class="modal"><div class="drawerHead"><h2>操作指南</h2>'+btn('close','','close','square',{title:'关闭','aria-label':'关闭'})+'</div><div class="helpBody"><div class="tips">'+tips.map(([ico,b,p])=>'<article>'+icon(ico)+'<div><h3>'+b+'</h3><p>'+p+'</p></div></article>').join('')+'</div><div class="helpKeys">'+keys.map(([k,n])=>'<p><kbd>'+k+'</kbd><span>'+n+'</span></p>').join('')+'</div></div><div class="credit">GPT 白龙娘原型与原画　ZipZipPipe《AI娘化》· Pixiv 148186519 第 4 张<br>三维模型　nanf4679-NAV　　配乐与舞台　《镜海潮生》　　仅供非商业欣赏与学习</div></section></div>'
 }
 function restorePane(){
    if(M.mode==='compose')Editors.compose(false);
    else if(M.mode==='pose')Editors.pose(false);
    else root.innerHTML=''
 }
 function close(restore=true){
    const old=M.panel;M.panel='';M.dirty=true;floaters.innerHTML='';
    if(old==='action'||old==='record'){
      if(restore)restorePane();else root.innerHTML=''
    }
 }
 function mode(next){
    if(LoomUI.on)LoomUI.show(false);
    if(!next||!['stage','pose','compose'].includes(next))return;
    if(M.clean)clean(false);
    Controls.clear();close(false);
    const was=M.mode;M.mode=next;
    if(was===next&&next!=='stage'){restorePane();return}
    if(next==='pose'){
       Transport.pose();Editors.pose(true);
       if(Poser.state.part==='face')Lens.pick('face');else Lens.pick('wide')
    }else if(next==='compose'){
       Transport.revise(Sequence.index);Editors.compose(true);Lens.pick('wide')
    }else{
       root.innerHTML='';
       if(was==='pose'||was==='compose'&&!Sequence.length){
          if(was==='pose')M.last=Poser.sample();Transport.live(true);Lens.pick('hero')
       }else if(was==='stage'&&M.source!=='live'){Transport.live(true)}
       else if(was==='compose'&&!M.running){Transport.goto(0,'reel')}
    }
    M.dirty=true;render(true)
 }
 function reveal(){
    if(!M.clean||M.recording||M.studio)return;
    document.body.classList.add('showReturn');clearTimeout(cleanId);
    cleanId=setTimeout(()=>document.body.classList.remove('showReturn'),2130)
 }
 function clean(v=!M.clean){
   M.clean=!!v;document.body.classList.toggle('clean',M.clean);
   document.body.classList.remove('showReturn');
   if(M.clean){close();if(!M.recording&&!M.studio)reveal()}
   trackSig='';M.dirty=true
 }
 async function full(){
    try{
       if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()
    }catch{note('此窗口暂不支持全屏，可按 F11')}
 }
 function volume(){
    if(prefs.volume>0){savedVol=prefs.volume;Score.setVolume(0)}
    else{Score.setVolume(savedVol||.78);Score.revive()}
    M.dirty=true
 }
 function hold(){
    if(M.held)releaseSilk();else M.held=true;
    note(M.held?'定住已开，拖动后松手可固定':'已松开，恢复自然垂落');
    if(M.mode==='pose')Editors.pose()
 }
 function home(){
    if(M.mode==='pose'){Poser.zero(true);Lens.pick('wide');return}
    if(M.mode==='compose'){Transport.revise(0);Lens.pick('wide');return}
    Controls.clear();close();Transport.live(false);releaseSilk();resetDrape();Lens.pick('hero');M.dirty=true;Score.chime('end')
 }
 function scene(v){
    if(!(v in zones))return;prefs.scene=v;savePrefs();M.dirty=true;note(zones[v]);close()
 }
 function nextScene(){
    const order=['moon','tide','bloom','dawn','void','auto'];
    scene(order[(order.indexOf(prefs.scene)+1)%order.length])
 }
 function view(k){
    if(k==='director'&&M.source==='live'){Transport.start('main',true)}
    Lens.pick(k);close();note(viewNames[k]+'镜头')
 }
 function nextCamera(){
    const list=['hero','wide','face','orbit','track'];if(M.source!=='live'&&M.mode!=='pose')list.push('director');
    view(list[(list.indexOf(Lens.mode)+1)%list.length])
 }
 function doButton(go,b,t){
   if(Editors.go(go,b,t))return;
   switch(go){
    case 'play':Transport.toggle();break;
    case 'analyze':BeatPlan.choose();break;
    case 'makeBeat':BeatPlan.make();break;
    case 'openAudio':$('inputAudio').click();break;
    case 'jam':Transport.jam();break;
    case 'main':close();if(M.mode!=='stage')mode('stage');Transport.start('main',true);Lens.pick('director',true);break;
    case 'live':Transport.live(true);Lens.pick('wide');break;
    case 'myChoreo':close();if(Sequence.length)Transport.start('reel',true);else mode('compose');break;
    case 'show':clean(false);break;
    case 'clean':clean();break;
    case 'close':close();break;
    case 'exitPane':if(M.panel==='record'||M.panel==='action')close();else mode('stage');break;
    case 'home':home();break;
    case 'full':full();break;
    case 'photo':Files.photo();break;
    case 'help':open('help');break;
    case 'export':open('record');break;
    case 'repeat':prefs.repeat=!prefs.repeat;savePrefs();M.dirty=true;note(prefs.repeat?'循环播放已开启':'循环已关闭');break;
    case 'volume':volume();break;
    case 'hold':hold();press(t,M.held);break;
    case 'silk':releaseSilk();brushHome();resetDrape();note('已梳理发丝和衣袖');close();break;
    case 'capBones':close();MotionIO.capturing?MotionIO.end():MotionIO.begin();break;case 'capCamera':MotionIO.exportCurrent(true);break;case 'takeExport':MotionIO.exportCurrent(false,'capture');break;case 'takeCamera':MotionIO.exportCurrent(true,'capture');break;case 'recordMain':Files.record(true);break;
    case 'recordFree':Files.record(false);break;
    case 'stop':Files.stop();break;
    case 'downloadRec':if(Files.previous)Files.download(Files.previous.blob,Files.previous.name);break;
    case 'loadMotion':$('inputMotion').click();break;
    case 'lastImport':close();Transport.start('import',true);break;
    case 'loadAudio':$('inputAudio').click();break;
    case 'resetAudio':close();Score.alternate(null);break;
    case 'part':{const marker=partNames[+b];if(!marker)break;Transport.goto(marker[0]);break}
    case 'scene':scene(b);break;
    case 'view':view(b);break;
    case 'rate':Score.pace(+b);M.dirty=true;close();break;
    case 'quality':prefs.quality=b;savePrefs();Gfx.configure();close();open('settings');break;
    case 'pref':prefs[b]=!prefs[b];if(b==='ink')setInk(prefs.ink);press(t,prefs[b]);savePrefs();M.dirty=true;break
   }
 }
 function bootstrap(){
   shortcuts();Editors.mount();Controls.mount();
   document.addEventListener('click',e=>{
      const button=e.target.closest('button');
      if(!button){if(e.target.classList.contains('modalWrap'))close();return}
      const data=button.dataset;
      if(button.hasAttribute('disabled'))return;
      if(data.mode)mode(data.mode);
      else if(data.step){Steps.take(data.step);if(M.panel==='action'&&uiNarrow())close()}
      else if(data.panel)open(data.panel);
      else if(data.go)doButton(data.go,data.val,button);
      if(e.detail>0&&button.matches(':focus'))button.blur();
      render()
   });
   document.addEventListener('fullscreenchange',()=>{M.dirty=true});
   document.addEventListener('input',e=>{
      const el=e.target;
      if(el.id==='audioLevel'||el.dataset.axis==='volume'){Score.setVolume(+el.value/100);Score.revive();M.dirty=true;paintSlider(el)}
      if(el.dataset.axis?.startsWith('remix'))paintSlider(el);
      if(el.dataset.axis==='wind'){prefs.wind=+el.value/100;paintSlider(el);savePrefs()}
   });
   document.addEventListener('change',async e=>{
      const el=e.target;if(!el.files?.length)return;
      const f=el.files[0];el.value='';close();
      if(el.id==='inputSequence'||el.id==='inputMotion')await Files.read(f);
      if(el.id==='inputAudio'&&await Score.alternate(f))open('track')
   });
   window.addEventListener('dragover',e=>{if(e.dataTransfer?.types?.includes('Files'))e.preventDefault()});
   window.addEventListener('drop',async e=>{
      const f=e.dataTransfer?.files?.[0];if(!f)return;e.preventDefault();
      if(f.type.startsWith('audio/')){if(await Score.alternate(f))open('track')}else await Files.read(f)
   });
   window.addEventListener('resize',()=>{trackSig='';Gfx.resize();M.dirty=true;if(fixed)World.step(0,true)});
   setInk(prefs.ink);if(!document.fullscreenEnabled)$('full').hidden=true;
   render(true)
 }
 return {bootstrap,open,close,mode,hold,clean,reveal,home,volume,full,scene,nextScene,view,nextCamera,render,pose:Editors.pose,poseValues:Editors.poseValues,clips:Editors.clips}
})();
