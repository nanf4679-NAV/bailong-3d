// A workbench over the same model and the same render loop as the MMD stage.
const LoomUI=(()=>{
 const L=Loom,A=L.anatomy.settings,C=L.conf,root=$('loom'),s=Shuttle.mark;
 const areas=['裙摆','水袖','绫袜','发丝'],symbols=['dress','sleeve','sock','hair'];
 const colors=['霜白','天青','桃夭','竹露','藤紫','墨蓝','流金','雾紫','玄黑','朱砂','碧玉','靛青'];
 const looks=['霜月','绛霞','青莲','星阙','花信','西装','水手服','街头','打底'];
 const hairStyles=['柔亮','飘逸','厚长','蓬松'];
 const flags=['sound','vibrate','side','sock','tear','windOn','embroidery'];
 const sliders={bust:[0,100,'%','胸部大小'],amplitude:[0,140,'%','软组织幅度'],damping:[60,155,'%','缓冲阻尼'],den:[8,100,'D','纱线粗细'],elastic:[0,100,'%','弹性'],gloss:[0,100,'%','光泽'],damp:[0,100,'%','阻尼'],air:[0,100,'%','迎风面积'],breeze:[0,160,'%','风力'],angle:[-180,180,'°','风向'],power:[0,130,'%','侧光强度'],foley:[0,125,'%','布料音量']};
 const hairLabel={den:'发束厚度',elastic:'柔顺度',gloss:'光泽',damp:'摩擦力'};
 function stockingStyle(cut){
    if(cut===1)return {...L.preset(0,2,8),den:47,elastic:72,gloss:72,damp:58};
    if(cut===2)return {...L.preset(1,2,0),den:68,elastic:64,gloss:56,damp:63};
    return L.defaults()[2]
 }
 const sockSaved=[0,1,2].map(stockingStyle);
 const init=JSON.parse(JSON.stringify(C));
 let on=false,rotate=false,collapsed=false,mechanics=false,slot=0,hasBoot=false;
 let hint=0,needRender=true,wasHold=false,recent=0,wasStressed=false,params=[0,0],focused=-1,screenKey='';
 const phone=()=>innerWidth<=685||innerWidth<innerHeight*.945;
 const narrow=()=>!phone()&&(innerHeight<570||innerWidth<878);
 const btn=(id,icon,label='',title=label,cls='')=>'<button type="button" data-z="'+id+'" class="'+cls+'" aria-label="'+title+'" title="'+title+'">'+(icon?s(icon):'')+(label?'<span>'+label+'</span>':'')+'</button>';
 const bar=key=>{
    const [lo,hi,unit,label]=sliders[key];
    return '<label class="zParam"><span id="zName-'+key+'">'+label+'</span><input type="range" data-yarn="'+key+'" id="z-'+key+'" min="'+lo+'" max="'+hi+'" step="1" aria-label="'+label+'"><output id="zNum-'+key+'" for="z-'+key+'"></output></label>'
 };
 const check=(id,sign,label,title=label)=>btn(id,sign,label,title,'zFlag');
 const pigment=(k,i)=>'<button type="button" class="zColor" data-z="color'+i+'" title="'+colors[i]+'" aria-label="'+colors[i]+'" style="--pig:'+k+'">'+s('check')+'</button>';
 const pickers=areas.map((n,i)=>btn('area'+i,symbols[i],n,'聚焦'+n)).join('');
 const mark=(which,active)=>{for(const e of all('[data-z="'+which+'"]',root))e.setAttribute('aria-pressed',!!active)};
 const html=()=>[
 '<aside id="zPanel" aria-label="材质面板">',
  '<div id="zHead">'+s('crest')+'<h2>云裳织坊</h2><div class="zEdge"></div>',
   btn('undo','undo','','撤销破损或修补 · Ctrl + Z'),btn('redo','redo','','重做 · Ctrl + Y'),btn('fold','fold','','收起面板')+'</div>',
  '<div id="zParts">'+pickers+'</div>',
  '<div id="zCuts" hidden>'+btn('cut0','','长筒袜','原版长筒袜')+btn('cut1','','墨缎连裤袜','玄黑 · 后缝与侧线')+btn('cut2','','霜花连裤袜','霜白 · 花藤刺绣')+'</div>',
  '<div id="zScroll">',
   '<div id="zBasic">',
   '<div id="zWard" role="group" aria-label="成衣">'+looks.map((name,i)=>btn('look'+i,'',name,['霜月 · 原画白裙','绛霞 · 交领金绣','青莲 · 双层荷叶裙','星阙 · 星辰礼服','花信 · 蝶结花瓣裙','职场 · 收腰西装与高跟鞋','海风 · 水手领与百褶裙','街头 · 短夹克与牛仔裤','素练 · 贴身训练服'][i])).join('')+'</div>',
    '<div id="zBust">'+bar('bust')+btn('bustHome','refresh','','恢复胸部大小到 50%')+'</div>',
    '<div id="zTest">'+btn('fit','','站姿','换装站姿 · B','zText')+btn('trimView','','收起长发','暂时隐藏长发、翼、尾和云团','zText')+btn('baseView','','查看底模','训练服试身，暂时隐藏全部头发和龙饰','zText')+btn('bodyTools','','骨肌','骨架与肌肉设置','zText')+'</div>',
    '<div id="zBodyTune" hidden><div class="zFlags">'+btn('clay','','素模检查','单独查看灰色人体网格与关节，再点恢复穿搭')+'</div><div class="zFlags">'+btn('rigShow','','骨肌透视','查看关节及肌肉活动 · J')+btn('pressSoft','','按压','按住皮肤或贴身衣料轻拖 · K')+btn('flexDemo','','屈伸','在站姿下循环屈臂抬膝')+'</div><div class="zGroup">'+['amplitude','damping'].map(bar).join('')+'</div><div id="zRigRead">青色放松 · 橙色收缩</div></div>',
    '<div class="zFlags" id="zLoupe" hidden>'+btn('onyx','','玄黑 20D','应用轻薄黑色细针织法')+btn('onyx60','','玄黑 60D','更厚实的细密黑色针织')+btn('loupe','','近看织纹','靠近右腿查看针织纹理')+'</div>',
    '<div class="zFlags" id="zPile" hidden>'+btn('pileDots','','点纹堆袜','左右分别堆到脚踝和膝下，抓住袜口可继续上下拖动')+btn('pileFlip','','左右互换','交换两侧袜口高度')+btn('pileFlat','','拉平袜口','两侧回到大腿，不修补破口')+'</div>',
    '<div id="zDrops" hidden>'+['右袜下拉','左袜下拉'].map((s,i)=>'<label class="zParam"><span>'+s+'</span><input type="range" data-drop="'+i+'" min="0" max="100" step="1" id="zd'+i+'" aria-label="'+s+'"><output for="zd'+i+'" id="zdo'+i+'"></output></label>').join('')+'</div>',
    '<div class="zTitle"><span id="zMaterialTitle">织法</span><b id="zLiveName"></b>',btn('tuck','dress','拢裙','拢起裙摆两侧，查看左右两层绫袜 · Z','zText'),btn('whole','','同步配色','将此颜色同步到三层衣料，保留发色','zText'),'</div>',
    '<div id="zSamples">'+L.sets.map((m,i)=>'<button class="zSample" data-z="sample'+i+'" aria-label="'+m.name+'"><canvas width="174" height="96"></canvas><span>'+m.name+'</span><b>'+s('check')+'</b></button>').join('')+'</div>',
    '<div class="zPalette">'+L.tintList.map(pigment).join('')+'</div>',
    '<div class="zGroup">'+['den','elastic','gloss'].map(bar).join('')+'</div>',
    '<div class="zFine">'+btn('more','settings','风向与物理','调节风、摩擦和侧光，存取方案','zText')+btn('embroidery','crest','银绣','裙摆与水袖的金银刺绣','zText zEmbroider')+btn('default','refresh','还原本层','只还原当前层材质','zText')+'</div>',
   '</div>',
   '<div id="zExtra" hidden>',
    '<div class="zTitle">'+btn('less','back','返回材质','返回材质','zText')+'<b>物理与环境</b></div>',
    '<div class="zGroup">'+['damp','air'].map(bar).join('')+'</div>',
    '<div class="zGroup">'+['breeze','angle','power','foley'].map(bar).join('')+'</div>',
    '<div class="zFiles" id="zListen">'+['摩擦','绷紧','断线'].map((s,i)=>btn('hear'+i,'sound',s,'试听'+s+' · 不改动织物')).join('')+'</div>',
    '<div class="zFlags">'+check('vibrate','flash','触感','触屏设备的振动回馈')+check('sock','sock','绫袜','显示或隐藏绫袜')+btn('zero','refresh','重置','恢复所有材质、风和光照')+'</div>',
    '<div class="zFiles">'+btn('import','send','读入方案','读取本地织月 JSON')+btn('save','load','保存方案','保存体型、材质和破口为本地 JSON')+'</div>',
   '</div>',
   '<div class="zFlags" id="zFx">'+check('windOn','gust','微风')+check('side','light','侧光')+check('sound','sound','音效','布料摩擦、绷紧、断线和风声，梳发无声')+'</div>',
   '<div id="zStress">',
    '<div class="zTitle"><span id="zWhat">受力</span><b id="zForce">0%</b><span id="zDamage">织物完好</span></div>',
    '<div class="zGauge"><i id="zCharge"></i></div>',
    '<div id="zMend">'+btn('tear','','拉断纱线','持续用力拉扯时允许局部断线','zToggle')+btn('sew','sew','修补','修复破口 · R','zSew')+'</div>',
   '</div>',
  '</div>',
 '</aside>',
 '<button id="zOpen" data-z="expand" aria-label="展开织月面板" title="展开织月面板">'+s('crest')+'<span id="zOpenName">材质</span>'+s('more')+'</button>',
 btn('help','','?','织月操作指南 · /','zHelp')+'<div id="zBot"><div id="zGuide">'+s('hand')+'<span id="zHint"></span></div>',
 '<div id="zDock">',
  btn('full','open','全身','全身 · 0')+btn('sideView','side','侧看','绕角色旋转 90°')+btn('spin','orbit','','仅旋转视角，锁定布料抓取','zSpin')+'<i></i>'+
  btn('minus','minus','','拉远')+'<button id="zFactor" data-z="scaleHome" title="回到全景" aria-label="回到全景">1.00×</button>'+btn('plus','plus','','拉近')+'<i></i>'+
  btn('hold','pin','定住','定住抓点 · L，关闭时松开')+btn('wind','gust','扬风','吹起发梢和衣摆 · X')+'<i></i>'+btn('play','play','起舞','回到舞台播放 · Enter','zPlay'),
 '</div></div>',
 '<div id="zPoint"><div id="zRing"><i></i></div><small id="zHit"></small></div>',
 '<div id="zPins"></div>',
 '<input id="zFile" type="file" accept=".json,application/json" hidden>'
 ].join('');
 function readValue(k){if(k==="bust")return Shape21.value;if(k==="amplitude"||k==="damping")return round(A[k]*100);return k==='power'||k==='breeze'?round(C[k]*100):k==='angle'||k==='foley'?C[k]:C.mats[slot][k]}
 function updateField(k){
    const input=$('z-'+k),text=$('zNum-'+k),v=readValue(k),[lo,hi,unit,label]=sliders[k];
    const desc=slot===3&&hairLabel[k]||label;
    input.value=v;input.setAttribute('aria-label',desc);
    input.style.setProperty('--fill',100*(v-lo)/(hi-lo)+'%');
    if(k==='bust')input.setAttribute('aria-valuetext',v+'%'+(v===50?'（默认）':''));
    text.textContent=v+(slot===3&&k==='den'?'':unit);
    $('zName-'+k).textContent=desc
 }
 function dropUI(){
    $('zDrops').hidden=slot!==2||C.cut!==0||!C.sock;
    if($('zDrops').hidden)return;
    const levels=L.rolls.save();
    for(let i=0;i<2;i++){
       const v=round(levels[i]*100/.89),input=$('zd'+i);
       input.value=v;input.style.setProperty('--fill',v+'%');$('zdo'+i).textContent=v+'%'
    }
 }
 function sync(){
   if(!hasBoot)return;
   const obj=C.mats[slot],hair=slot===3;
   areas[0]=C.look===7?'牛仔裤':C.look===8?'训练服':'裙摆';
   areas[1]=C.look>=5?'上装':'水袖';
   for(let j=0;j<3;j++){
      const b=root.querySelector('[data-z="area'+j+'"]');
      b.querySelector('span').textContent=areas[j];b.title='聚焦'+areas[j];b.setAttribute('aria-label',b.title);
      b.disabled=j===2&&C.look>=7
   }
   root.classList.toggle('zClosed',collapsed);
   root.classList.toggle('zDetail',mechanics);
   $('zBasic').hidden=mechanics;$('zExtra').hidden=!mechanics;
   $('zMaterialTitle').textContent=hair?'发束':'织法';
   $('zLiveName').textContent=colors[obj.tint]+' · '+(hair?hairStyles[obj.index]:obj.name);
   $('zOpenName').textContent=areas[slot];
   mark('fit',fitting);
   mark('bodyTools',toolsOpen);mark('rigShow',A.inspect);mark('pressSoft',A.press);mark('flexDemo',!!M.flexDemo);
   $('zBodyTune').hidden=!toolsOpen;$('zLoupe').hidden=slot!==2;$('zPile').hidden=slot!==2;dropUI();
   root.querySelector('[data-z="flexDemo"] span').textContent=M.flexDemo?'停止':'屈伸';
   mark('clay',!!L.values.clay.value);
   root.querySelector('[data-z="clay"] span').textContent=L.values.clay.value?'恢复穿搭':'素模检查';
   mark('trimView',L.values.wForm.value===1);
   mark('baseView',L.values.wForm.value===2);
   root.querySelector('[data-z="trimView"] span').textContent=L.values.wForm.value===1?'恢复长发':'收起长发';
   root.querySelector('[data-z="baseView"] span').textContent=L.values.wForm.value===2?'恢复造型':'查看底模';
   root.querySelector('[data-z="fit"] span').textContent=fitting?'回待机':'站姿';
   const whole=root.querySelector('[data-z="whole"]');
   $('zCuts').hidden=slot!==2;
   for(const d of [20,60])root.querySelector('[data-z="'+(d===20?'onyx':'onyx60')+'"]').classList.toggle('knitChosen',C.sock&&C.mats[2].tint===8&&C.mats[2].den===d);
   looks.forEach((_,i)=>mark('look'+i,i===C.look));
   for(let i=0;i<3;i++)mark('cut'+i,C.cut===i&&C.sock);
   whole.hidden=hair||slot===2;
   root.querySelector('[data-z="embroidery"]').hidden=hair;
   const tuck=root.querySelector('[data-z="tuck"]');
   tuck.hidden=slot!==2||C.look>=5;
   if(C.look>=5)root.querySelector('[data-z="embroidery"]').hidden=true;
   root.querySelector('[data-z="sock"]').hidden=C.look>=7;
   tuck.querySelector('span').textContent=L.spread?'放下裙摆':'拢裙';
   mark('tuck',L.spread);
   for(let j=0;j<4;j++){
      const mat=root.querySelector('[data-z="sample'+j+'"]'),title=hair?hairStyles[j]:L.sets[j].name;
      mat.querySelector('span').textContent=title;
      mat.setAttribute('aria-label',title);
      Shuttle.swatch(mat.querySelector('canvas'),j,L.tintList[obj.tint],hair);
      mark('area'+j,slot===j);mark('sample'+j,obj.index===j)
   }
   L.tintList.forEach((a,i)=>mark('color'+i,i===obj.tint));
   for(const k in sliders)updateField(k);
   for(const n of flags)mark(n,C[n]);
   mark('spin',rotate);mark('hold',M.held);
   wasHold=M.held;
   root.querySelector('[data-z="hold"] span').textContent=M.held?'松开':'定住';
   root.querySelector('[data-z="tear"] span').textContent=C.tear?'允许拉裂':'保护织物';
   root.querySelector('[data-z="vibrate"]').disabled=!navigator.vibrate;
   root.querySelector('[data-z="fold"]').title=phone()?'收起材质':'收起面板';
   syncRepair();needRender=true
 }
 function syncRepair(){
    if(!hasBoot)return;
    const n=L.faults.length;
    $('zDamage').textContent=n?n+' 处破损':'织物完好';
    $('zDamage').classList.toggle('damaged',n>0);
    for(const [k,state] of [['sew',n],['undo',L.undoPile.length],['redo',L.redoPile.length]])root.querySelector('[data-z="'+k+'"]').disabled=!state
 }
 function offset(){
   if(!on)return [0,0];
   return params
 }
 function layout(){
   const mobile=phone();
   const key=[innerWidth,innerHeight,collapsed,mobile,mechanics].join('.');
   if(key===screenKey)return;
   screenKey=key;
   const panel=$('zPanel');
   root.classList.toggle('zPhone',mobile);root.classList.toggle('zShort',narrow());
   const rect=panel.getBoundingClientRect();
   const occupied=collapsed?0:mobile?max(0,innerHeight-rect.top)+7:max(0,innerWidth-rect.left)+7;
   const header=mobile?(innerWidth<=670?96:72):min(80,innerHeight*.097);
   const lower=mobile?occupied+64:narrow()?64:min(142,max(98,innerHeight*.158));
   const x=mobile?0:occupied*.5;
   const y=(lower-header)*.5;
   params=[x,y];
   root.style.setProperty('--zOffset',round(x*2)+'px');
   root.style.setProperty('--zDeck',round(mobile?occupied:0)+'px')
 }
 function lens(zone=-1,instant=false,angle=null){
    if(!on)return;
    focused=zone;L.values.wScope.value=0;
    if(zone!==2&&L.spread){L.spread=false;sync()}
    layout();
    const mobile=phone();
    const [dx,dy]=params,rx=mannequin.rotation.y;
    const wh=(innerWidth-dx*2)/innerHeight;
    const usable=clamp(1-(mobile?2*dy+190:narrow()?108:max(132,min(195,innerHeight*.207)))/innerHeight,.28,.935);
    let presets=[
      [3.16,1.54,.025,.38,-.125,.082,3.36],
      [3.45,2.47,-1.052,.28,-.19,.061,2.57],
      L.spread?[2.48,1.437,-.04,.165,.034,.049,1.487]:[2.11,1.52,-.29,.635,.153,.026,1.255],
      [3.74,5.77,-.081,.275,-.208,.016,3.12],
      [7.87,3.79,0,.12,.032,.037,5.18]
    ];
    if(C.look>=5){
       presets[0]=C.look>=7?[5.29,2.27,0,.14,.05,.045,3.25]:[3.54,3.37,.02,.09,.05,.07,2.87];
       presets[1]=[3.71,5.14,-.086,.15,.01,.028,3.13];
       presets[2]=[3.047,1.34,.02,.11,-.11,.034,2.136]
    }
    if(zone===2&&L.rolls.save().some(v=>v>0))presets[2]=[3.51,1.588,.0,.129,.014,.038,1.94];
    const [h,y,x,z,a,e,width]=presets[zone===-1?4:zone];
    const minH=zone===-1?7.72:zone===2?1.75:h*.927;
    const scale=max(h,minH/usable,width/wh),lh=min(26,scale);
    if(zone===-1)$('zFactor').dataset.base=lh;
    const p=V(x,y,z).applyMatrix4(mannequin.matrixWorld);
    const args={a:angle??(rx+a),e,r:0,x:p.x,y:p.y,z:p.z,h:lh,f:zone===3?14.7:18};
    if(instant){
       Lens.pick('free',true);Object.assign(Lens.cam,args);Object.assign(Lens.target,args)
    }else Lens.flyTo(args,preferQuiet?.141:.625);
    mark('full',zone<0);
    M.dirty=true
 }
 function spin(dir){
    focused=-2;const target=Lens.mode==='free'?Lens.target:Lens.cam;
    Lens.flyTo({a:target.a+dir},preferQuiet?.141:.635);mark('full',false)
 }
 function zoom(dir){
   focused=-2;
   Lens.zoom(dir,innerWidth*.5-params[0],innerHeight*.5-params[1]);mark('full',false)
 }
 function show(v=true,boot=false){
    if(!hasBoot||v===on)return;
    if(v){
       if(M.mode!=='stage')UI.mode('stage');
       if(M.clean)UI.clean(false);
       Controls.clear();UI.close();
       if(M.running)Transport.pause();
       rotate=false;collapsed=phone()||narrow();mechanics=false;
    }
    root.hidden=!v;on=v;screenKey='';
    document.body.classList.toggle('weaving',v);
    $('loomTab').setAttribute('aria-pressed',v);
    if(v){
       hint=0;recent=0;sync();layout();lens(-1,boot);render()
    }else{
       if(L.values.wForm.value===2)restoreView();
       if(fitting)leaveFitting();L.values.wForm.value=0;L.values.clay.value=0;L.anatomy.clear();toolsOpen=false;L.values.wScope.value=0;
       Controls.clear();rotate=false;L.spread=false;
       $('zPoint').hidden=true;
       if(focused<0&&focused!==-2)Lens.pick('hero')
    }
    M.dirty=true;if(!boot)UI.render(true)
 }
 function select(k,focus=false){
    slot=k;
    if(focus){
       rotate=false;
       L.spread=k===2&&C.look<5;
       if(k===2&&!C.sock){C.sock=true;L.materials()}
       if(phone()||narrow())collapsed=true
    }
    sync();layout();if(focus)lens(slot)
 }
 function fold(state){
   collapsed=state;sync();layout();if(focused>=-1)lens(focused,false,focused<0?null:Lens.target.a)
 }
 function preset(id){
    const old=C.mats[slot];let value=L.preset(id,slot,old.tint);
    if(slot===3){
       const [den,elastic,gloss,air,damp]=[[54,59,64,54,48],[24,78,76,85,24],[93,41,42,29,81],[48,89,31,78,68]][id];
       Object.assign(value,{den,elastic,gloss,air,damp})
    }
    C.mats[slot]=value
 }
 function snapshot(){
   return {format:'Zhiyue.Weave',version:1,bust:Shape21.value,rolls:L.rolls.save(),conf:JSON.parse(JSON.stringify(C)),runs:L.snapshot()}
 }
 function restore(data){
    if(data?.format!=='Zhiyue.Weave'||data.version!==1||!Array.isArray(data.conf?.mats)||data.conf.mats.length!==4||!Array.isArray(data.runs))throw Error('请读取织月保存的方案');
    const obj=data.conf,mats=[];
    if(Number.isFinite(data.bust))Shape21.set(data.bust);
    M.dirty=true;
    beforeView=null;L.values.wForm.value=0;
    C.foley=clamp(cleanNumber(obj.foley,100),0,125);
    for(let i=0;i<4;i++){
       const src=obj.mats[i],v=L.preset(clamp(round(cleanNumber(src?.index)),0,3),i,clamp(round(cleanNumber(src?.tint)),0,L.tintList.length-1));
       for(const key of ['den','elastic','gloss','air','damp']){
          const [a,b]=sliders[key];
          v[key]=clamp(round(cleanNumber(src?.[key],v[key])),a,b)
       }
       mats.push(v)
    }
    const cuts=data.runs.filter(x=>x&&typeof x==='object').slice(0,14);
    releaseSilk();Controls.clear();
    C.look=clamp(round(cleanNumber(obj.look,0)),0,looks.length-1);
    L.rolls.load(data.rolls);C.mats=mats;C.cut=clamp(round(cleanNumber(obj.cut)),0,2);
    sockSaved[C.cut]={...C.mats[2]};
    for(const n of flags)C[n]=typeof obj[n]==='boolean'?obj[n]:init[n];
    for(const n of ['breeze','power','angle']){
       const [a,b]=sliders[n];C[n]=clamp(cleanNumber(obj[n],init[n]),a,n==='angle'?b:b*.01)
    }
    if(!C.sound||C.foley===0)Shuttle.hush();
    if(C.look>=7&&slot===2)slot=0;L.spread=false;L.reset();L.restoreCuts(cuts);L.redoPile.length=L.undoPile.length=0;L.materials();sync();layout()
 }
 async function loadFile(f){
    if(!f)return;
    try{
       if(f.size>512000)throw Error('请读取织月保存的小型 JSON 文件');
       restore(JSON.parse(await f.text()));
       if(!on)show(true);
       note('已读入材质和破损状态')
    }catch(e){note(e instanceof SyntaxError?'文件内容无法识别':e.message)}
 }
 function restoreFaults(redo){
    if(L.roll(redo))note(redo?'已重做织物变化':'已撤销织物变化',1130);
    syncRepair()
 }
 function startShow(){
    show(false);UI.close();Transport.start('main',true);Lens.pick('director')
 }
 function gust(){
    C.windOn=true;L.gust(1);Shuttle.sound('wind',.52,slot);
    Shuttle.pulse(10);sync()
 }
 function repair(){
    if(!L.faults.length)return;
    L.mend();Shuttle.sound('settle',.59,slot);
    note('破口已修补 · Ctrl + Z 可撤销',1580);syncRepair()
 }
 const wardrobe=[];
 function outfitDefaults(next){
    const mats=L.defaults();
    if(next){
       mats[0]=L.preset(next===1?2:0,0,[0,9,10,11,2,8,11,5,5][next]);
       mats[1]={...L.preset(next===3?0:1,1,[0,9,10,11,2,8,0,9,5][next]),den:next===3?51:28};
       mats[2]=stockingStyle(next===2||next===4||next===6?2:1)
    }
    if(next>=5){mats[0].den=88;mats[1]={...L.preset(0,1,mats[1].tint),den:90}}
    return mats
 }
 function changeLook(next){
    const last=C.look;
    if(next===last){if(phone()||narrow())fold(true);lens(-1);return}
    wardrobe[last]={...snapshot(),undo:L.undoPile.slice(),redo:L.redoPile.slice()};
    if(!wardrobe[next]){
       const mats=outfitDefaults(next);
       wardrobe[next]={conf:{look:next,cut:[0,1,2,1,2,1,2,0,0][next],mats},runs:[]}
    }
    const spec=wardrobe[next],a=spec.conf;
    releaseSilk();L.unpin();L.reset();L.spread=false;
    L.rolls.load(spec.rolls);C.look=next;C.cut=a.cut;C.sock=true;
    C.mats.splice(0,3,...a.mats.slice(0,3).map(v=>({...v})));
    sockSaved[C.cut]={...C.mats[2]};
    L.restoreCuts(spec.runs);L.undoPile.splice(0,Infinity,...(spec.undo||[]));L.redoPile.splice(0,Infinity,...(spec.redo||[]));
    L.materials();slot=0;
    if(phone()||narrow())collapsed=true;
    sync();layout();lens(-1);note('已换上「'+looks[next]+'」');M.dirty=true
 }
 let fitting=false,returnSource='live',beforeView=null,toolsOpen=false;
 function restoreView(){
    const was=beforeView;beforeView=null;
    L.values.wForm.value=was?.mode||0;
    if(!was)return;
    M.flexDemo=null;A.press=was.press;A.inspect=was.inspect;toolsOpen=was.tools;L.anatomy.end();
    if(C.look!==was.look)changeLook(was.look);
    if(!was.standing&&fitting)leaveFitting();
    select(was.slot)
 }
 function leaveFitting(){
    M.flexDemo=null;fitting=false;M.previewFit=null;M.source=returnSource;
    if(M.source==='live')Steps.prime(true);
    linkFrom(.47)
 }
 function fittingPose(){
    const pose=makePose({angles:L.standAngles});
    pose.root=[-.028,.047,0,0];
    for(let f of handDigits){
       const a=pose.digits[f.id];
       for(let j=0;j<3;j++)a[j]=clamp((f.fi?[.113,.178,.111]:[.23,.18,.12])[j]-f.initial[j],f.low[j],f.high[j]);
       a[3]=f.fi?[0,-.047,-.011,.021,.054][f.fi]*(f.side?1:-1):0
    }
    return pose
 }
 function toggleFitting(){
    if(fitting){
       leaveFitting()
    }else{
       const prior=M.last;
       returnSource=M.source;M.source='pose';M.previewFit=fittingPose();linkFrom(.53,prior);
       fitting=true
    }
    if(phone()||narrow())fold(true);
    sync();lens(-1);M.dirty=true
 }
 function action(k){
    if(k==='bustHome'){Shape21.set(50);updateField('bust');M.dirty=true;return}
    if(k==='clay'){
       releaseSilk();L.values.wScope.value=0;
       L.values.clay.value=1-L.values.clay.value;
       toolsOpen=true;L.anatomy.end();sync();layout();M.dirty=true;return
    }
    if(/^(area|look|cut|baseView|trimView|onyx|sample|tuck|reset|sock)/.test(k))L.values.clay.value=0;
    if(k==='fit')return toggleFitting();
    if(k==='bodyTools'||k==='rigShow'||k==='pressSoft'||k==='flexDemo'){
       if(k==='bodyTools')toolsOpen=!toolsOpen;
       else toolsOpen=true;
       if(k==='rigShow')A.inspect=!A.inspect;
       if(k==='pressSoft'){A.press=!A.press;if(A.press&&!A.amplitude)A.amplitude=1;L.anatomy.end()}
       if(k==='flexDemo'){
          if(!fitting)toggleFitting();
          M.flexDemo=M.flexDemo?null:{start:M.now};
       }
       if(k==='bodyTools'&&toolsOpen)$('zScroll').scrollTop=0;
       sync();layout();M.dirty=true;return
    }
    if(k.startsWith('pile')){
       releaseSilk();L.unpin();
       const [r,l,d]=L.rolls.save();
       if(C.cut){sockSaved[C.cut]={...C.mats[2]};C.cut=0;C.mats[2]={...sockSaved[0]}}
       if(k==='pileDots'){
          C.mats[2]={...L.preset(0,2,8),den:28,elastic:62,gloss:29,damp:65};
          L.rolls.set(.810,.473,1)
       }else if(k==='pileFlip')L.rolls.set(l,r,d);
       else L.rolls.set(0,0,d);
       C.sock=true;L.spread=C.look<5;L.materials();sync();lens(2);M.dirty=true;
       note(k==='pileFlat'?'已拉平 · 保留织纹与破口':'上下拖动袜口 · 松手停留');return
    }
    if(k==='onyx'||k==='onyx60'){
       const [a,b]=L.rolls.save();L.rolls.set(a,b,0);
       C.sock=true;C.mats[2]={...L.preset(0,2,8),den:20,elastic:60,gloss:38,damp:64};
       if(k==='onyx60')Object.assign(C.mats[2],{den:60,elastic:54,gloss:28,damp:70});
       sockSaved[C.cut]={...C.mats[2]};L.materials();sync();note('玄黑 '+C.mats[2].den+'D · 细针织');return
    }
    if(k==='loupe'){
       if(C.look>=7)return;
       if(L.values.wScope.value){L.values.wScope.value=0;lens(2);sync();return}
       C.sock=true;L.spread=C.look<5;L.materials();
       const z=L.lastZone===9?9:8;
       const q=L.fabricCoords(z,z===8?.993:.007,.578).applyMatrix4(mannequin.matrixWorld);
       if(narrow()||phone())fold(true);
       focused=-2;
       const target={a:mannequin.rotation.y+(z===8?-.094:.094),e:.012,r:0,x:q.x,y:q.y,z:q.z,h:phone()?.781:.515,f:14};
       Lens.pick('free',true);Object.assign(Lens.cam,target);Object.assign(Lens.target,target);
       L.values.wScope.value=z;
       sync();mark('full',false);M.dirty=true;return
    }
    if(k.startsWith('hear')){
       if(!C.sound||!C.foley||!prefs.volume){note('请开启音效并调高布料音量和主音量');return}
       const sample=slot===3?0:slot;
       const n=Number(k.slice(-1));
       Shuttle.hush();
       Shuttle.sound(['slide','strain','rip'][n],[.98,.91,.86][n],sample,[.5,.81,1][n]);
       note('试听 · '+areas[sample]+' · '+['摩擦','绷紧','断线'][n],960);return
    }
    if(k==='baseView'||k==='trimView'){
       const mode=k==='baseView'?2:1;
       if(mode===2&&L.values.wForm.value===2){
          restoreView();sync();lens(-1);M.dirty=true;return
       }
       if(mode===2)beforeView={press:A.press,inspect:A.inspect,tools:toolsOpen,mode:L.values.wForm.value,standing:fitting,look:C.look,slot};
       else beforeView=null;
       const now=L.values.wForm.value===mode?0:mode;
       L.values.wForm.value=now;
       if(now===2){
          A.press=true;toolsOpen=true;
          if(C.look!==8)changeLook(8);
          if(!fitting)toggleFitting();
       }
       if(slot===3)select(0);
       sync();lens(-1);M.dirty=true;return
    }
    if(k.startsWith('look')){
       L.values.wScope.value=0;
       if(beforeView){A.press=beforeView.press;A.inspect=beforeView.inspect;toolsOpen=beforeView.tools;M.flexDemo=null}
       beforeView=null;
       if(L.values.wForm.value===2)L.values.wForm.value=0;
       changeLook(+k.slice(-1));sync();return
    }
    if(k.startsWith('area')){if(k==='area3')L.values.wForm.value=0;if(k==='area2'&&C.look>=7)return;mechanics=false;select(+k.slice(-1),true);return}
    if(k.startsWith('cut')){
       const next=+k.slice(-1);
       sockSaved[C.cut]={...C.mats[2]};
       C.cut=next;C.sock=true;C.mats[2]={...sockSaved[next]};
       $('zScroll').scrollTop=0
    }
    if(k.startsWith('color'))C.mats[slot].tint=+k.slice(-1);
    if(k.startsWith('sample')){preset(+k.slice(-1));if(slot===2){const [r,l]=L.rolls.save();L.rolls.set(r,l,0)}}
    if(flags.includes(k)){
       C[k]=!C[k];
       if(k==='sound'){if(C.sound)Shuttle.sound('slide',.54,slot);else Shuttle.hush()}
       if(k==='vibrate'&&C.vibrate)Shuttle.pulse(21);
       if(k==='sock'&&!C.sock){L.values.wScope.value=0;if(L.sheets.some(c=>c.sock&&c.pin))releaseSilk();L.spread=false}
    }
    if(k==='default'){C.mats[slot]=slot===2?stockingStyle(C.cut):outfitDefaults(C.look)[slot];if(slot===3)brushHome()}
    if(k==='zero'||k==='default'&&slot===2)L.rolls.set(0,0,0);
    if(k==='zero'){
       L.anatomy.clear();A.amplitude=1;A.damping=1;beforeView=null;toolsOpen=false;
       L.values.wForm.value=0;if(fitting)leaveFitting();
       L.reset();
       releaseSilk();brushHome();wardrobe.length=0;Object.assign(C,JSON.parse(JSON.stringify(init)));for(let i=0;i<3;i++)sockSaved[i]=stockingStyle(i);
       note('材质、风向和光照已还原')
    }
    if(k==='tuck'&&C.look<5){
       L.spread=!L.spread;C.sock=true;slot=2;
       if(phone()||narrow())collapsed=true;
       sync();layout();lens(2)
    }
    if(k==='whole')for(const a of C.mats.slice(0,3))a.tint=C.mats[slot].tint;
    if(k==='save'){Files.download(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}),'织月 · '+looks[C.look]+' · '+colors[C.mats[slot].tint]+'.weave.json');return}
    if(k==='import'){$('zFile').click();return}
    if(k==='more'||k==='less'){mechanics=k==='more';$('zScroll').scrollTop=0}
    if(k==='fold'||k==='expand')return fold(k==='fold');
    if(k==='full'||k==='scaleHome'){if(phone()||narrow()){collapsed=true;sync();layout()}lens(-1);return}
    if(k==='sideView')return spin(Math.PI*.5);
    if(k==='plus'||k==='minus')return zoom(k==='plus'?-.231:.231);
    if(k==='help'){UI.open('help');return}
    if(k==='spin'){rotate=!rotate;note(rotate?'只旋转视角，再点轨道图标恢复抓取':'已恢复抓取',1480)}
    if(k==='hold')UI.hold();
    if(k==='wind')return gust();
    if(k==='undo'||k==='redo')return restoreFaults(k==='redo');
    if(k==='sew')return repair();
    if(k==='play')return startShow();
    L.materials();sync();layout();
    if(!['hold','sound','tear','vibrate','side','windOn','spin','less','more'].includes(k))Shuttle.sound('tap',.15,slot)
 }
 // Keyboard grips use the same ID and UV pass as a mouse. Find a visible
 // patch on the chosen layer before taking a handle, never grab through it.
 let kb=null;
 const arrows=new Set(),isArrow=k=>/^Arrow(Left|Right|Up|Down)$/.test(k);
 function takeKeyGrip(){
    if(M.active||L.active||kb)return;
    if(slot===3){
       note('发丝可用拖动梳理，键盘抓取时请选择一层衣料',1820);return
    }
    const tries=[
      [[1,.093,.715],[1,.045,.774],[1,.166,.719],[1,.684,.691],[1,.473,.722],[1,.891,.675]],
      [[2,.863,.712],[2,.931,.616],[5,.083,.625],[2,.335,.68],[5,.49,.51],[5,.86,.66]],
      [[8,.934,.586],[8,.016,.602],[9,.112,.575],[8,.126,.451],[8,.795,.431],[9,.934,.49],[9,.21,.45]]
    ][slot];
    const inspect=(x,y)=>{
       if(x<2||x>innerWidth-params[0]*2-2||y<2||y>innerHeight-params[1]*2-2)return;
       const hit=ray(x,y);
       if(!hit?.zone||L.kind(hit.zone)!==slot)return;
       const g=L.begin(hit.zone,hit.u,hit.v);if(!g)return;
       const world=hit.point.clone().applyMatrix4(mannequin.matrixWorld);
       kb={dx:0,dy:0,world,dir:V(0,0,1).applyQuaternion(camera.quaternion).applyQuaternion(mannequin.quaternion.clone().invert())};
       return true
    };
    for(const [z,u,v] of tries){
       const pt=Lens.projectLocal(L.fabricCoords(z,u,v));
       if(pt.show&&inspect(pt.x,pt.y))return
    }
    if(inspect(innerWidth*.5-params[0],innerHeight*.5-params[1]))return;
    note('当前画面里没找到可抓取的'+areas[slot]+'，点部位名称重新对焦',2200)
 }
 function moveKeys(dt){
    if(!on||!arrows.size||M.panel||M.studio)return;
    const x=Number(arrows.has('ArrowRight'))-Number(arrows.has('ArrowLeft'));
    const y=Number(arrows.has('ArrowDown'))-Number(arrows.has('ArrowUp'));
    if(!x&&!y)return;
    if(kb&&L.active){
       const k=(slot===2?.78:1.57)*dt/Lens.cam.h*innerHeight;
       kb.dx+=x*k;kb.dy+=y*k;
       Loom.move(Lens.localMotion(kb.dx,kb.dy,kb.world),kb.dir,kb.dx,kb.dy)
    }else if(!kb&&!M.active&&!L.active){
       focused=-2;Lens.orbit(-x*innerHeight*.748*dt,y*innerHeight*.601*dt)
    }
 }
 function endKeys(keep=M.held){
    if(kb){L.release(keep);kb=null}
    arrows.clear()
 }
 function keyRelease(e){
    if(e.code==='Space'&&kb)endKeys();
    arrows.delete(e.code)
 }
 function key(e){
    const k=e.code,mod=e.metaKey||e.ctrlKey;
    if((k==='Enter'||k==='Space')&&e.target?.matches('button:focus-visible'))return false;
    if(e.altKey)return false;
    if(k==='KeyU'&&!mod&&!M.recording){
       if(!e.repeat)show(!on);e.preventDefault();return true
    }
    if(!on||M.panel)return false;
    if(mod){
       if((k==='KeyZ'||k==='KeyY')&&!e.repeat){restoreFaults(k==='KeyY'||e.shiftKey);e.preventDefault();return true}
       if(k==='KeyS'){e.preventDefault();if(!e.repeat)action('save');return true}
       return false
    }
    if(isArrow(k)){
       if(!e.repeat){arrows.add(k);moveKeys(.037)}
       e.preventDefault();return true
    }
    if(k==='Space'){
       if(!e.repeat)takeKeyGrip();
       e.preventDefault();return true
    }
    if(k==='Slash'){
       if(!e.repeat)UI.open('help');e.preventDefault();return true
    }
    if(/^(Digit|Numpad)1$/.test(k)&&!L.active&&!M.held&&!M.active?.chain)return false;
    if(/^(Digit|Numpad)2$/.test(k)&&!L.faults.length)return false;
    const table={KeyJ:'rigShow',KeyK:'pressSoft',KeyB:'fit',Digit1:'hold',Digit2:'sew',Numpad1:'hold',Numpad2:'sew',Digit0:'full',Numpad0:'full',Minus:'minus',Equal:'plus',NumpadAdd:'plus',NumpadSubtract:'minus',KeyR:'sew',KeyL:'hold',KeyX:'wind',KeyZ:'tuck',KeyN:collapsed?'expand':'fold',Enter:'play'};
    if(k==='Escape'){show(false);return true}
    if(!table[k])return false;
    e.preventDefault();if(!e.repeat||k==='Minus'||k==='Equal')action(table[k]);return true
 }
 function combing(){
    if(on)select(3);

 }
 function mount(){
    root.innerHTML=html();hasBoot=true;
    Shape21.mount();updateField('bust');
    $('zPoint').hidden=true;
    $('loomTab').addEventListener('click',()=>{if(!on)show(true);else fold(!collapsed)});
    $('zFile').addEventListener('change',ev=>{ev.stopPropagation();const f=ev.target.files?.[0];ev.target.value='';loadFile(f)});
    root.addEventListener('click',e=>{
       e.stopPropagation();
       const b=e.target.closest('[data-z]');if(!b||b.disabled)return;
       if(e.detail>0)b.blur();
       action(b.dataset.z)
    });
    root.addEventListener('input',e=>{
       const el=e.target,k=el.dataset.yarn;
       if(el.dataset.drop!==undefined&&slot===2&&!C.cut){
           const v=L.rolls.save();
           v[Number(el.dataset.drop)]=Number(el.value)*.0089;L.rolls.set(...v);dropUI();
           M.dirty=true;return
       }
       if(!k||!sliders[k])return;
       const v=+el.value;
       if(k==='bust'){Shape21.set(v);updateField(k);M.dirty=true;return}
       if(k==='amplitude'||k==='damping'){A[k]=v/100;if(!A.amplitude){A.press=false;mark("pressSoft",false);L.anatomy.end()}M.dirty=true}
       else if(k==='foley'){
           C.foley=v;if(!v)Shuttle.hush()
       }else if(k==='angle'||k==='breeze'||k==='power'){
           C[k]=k==='angle'?v:v/100;
           const feature=k==='power'?'side':'windOn';
           C[feature]=true;mark(feature,true)
       }else C.mats[slot][k]=v;
       updateField(k);L.materials()
    });
    root.addEventListener('pointerup',e=>{if(e.target.type==='range')e.target.blur()});
    window.addEventListener('drop',e=>{
       const f=e.dataTransfer?.files?.[0];
       if(f&&/\.weave\.json$/i.test(f.name)){e.preventDefault();e.stopImmediatePropagation();loadFile(f)}
    },true);
    for(const type of ['wheel','pointermove'])canvas.addEventListener(type,e=>{
       if(!on||focused===-2)return;
       if(type==='wheel'||e.buttons!==0&&M.active&&!M.active.part&&M.active.dist>=3){
          focused=-2;mark('full',false)
       }
    },{passive:true});
    window.addEventListener('resize',()=>{
       if(!on)return;
       if(narrow()||phone())collapsed=true;
       sync();layout();if(focused>=-1)lens(focused,true)
    });
    L.hooks.began=p=>{
       if(on)select(p.c.slot);
       Shuttle.sound('touch',.43,p.c.slot);
       recent=wallTime();hint=1;
       wasStressed=false
    };
    L.hooks.drag=p=>{
       const last=p.rubPoint??=V();
       const slip=p.raw.distanceTo(last);last.copy(p.raw);
       const k=clamp((1-exp(-min(p.velocity*1.9+slip,.34)*19))*(.48+.55*p.tension)*(p.burst?.38:1));
       if(!p.dropped&&p.dist>.016&&k>.018)Shuttle.sound('slide',k,p.c.slot,p.tension)
    };
    L.hooks.force=p=>{
       if(p.sliding)return;
       if(!p.burst&&p.tension>.38&&p.tension>(p.soundLoad||0)+.085){
          Shuttle.sound('strain',.24+.63*p.tension,p.c.slot,p.tension);p.soundLoad=p.tension
       }
       if(p.tension<(p.soundLoad||0)-.14)p.soundLoad=p.tension;
       if(!p.burst&&!wasStressed&&p.tension>.78){Shuttle.pulse(8);wasStressed=true}
       if(p.tension<.62)wasStressed=false
    };
    L.hooks.ended=p=>{
       if(p.sliding)dropUI();
       recent=wallTime();
       if(p.used&&!p.pinned)Shuttle.sound('settle',.09+.757*p.tension,p.c.slot)
    };
    L.hooks.growth=p=>Shuttle.sound('run',.36+.38*p.tension,p.c.slot,p.tension);
    L.hooks.ripped=p=>{
       hint=2;Shuttle.sound('rip',.51+.41*p.tension,p.c.slot,p.tension);Shuttle.pulse([17,21,13]);
       if(!M.clean)note('断线了 · R 修补，Ctrl + Z 撤销',2080)
    };
    L.hooks.damage=syncRepair;
    if(!location.search.includes('classic'))show(true,true)
 }
 function hudPins(){
    const box=$('zPins');
    let n=0;
    for(const c of L.sheets){
       if(!c.pin||c.sock&&!C.sock)continue;
       const loc=Lens.projectLocal(c.x[c.pin.main]);if(!loc.show)continue;
       let b=box.children[n++];
       if(!b){b=document.createElement('i');b.innerHTML=s('pin');box.appendChild(b)}
       b.style.transform='translate('+round(loc.x-12)+'px,'+round(loc.y-23)+'px)'
    }
    while(box.children.length>n)box.lastElementChild.remove()
 }
 function render(){
   if(!on||!hasBoot||M.clean)return;
   if(kb&&!L.active)endKeys();
   if(wasHold!==M.held)sync();
   const p=L.active,a=M.active,now=wallTime(),f=p?.tension||0,chain=a?.chain;
   const tip=$('zPoint');
   const scale=($('zFactor').dataset.base||9.75)/Lens.cam.h;
   const mag=scale.toFixed(2)+'×';if($('zFactor').textContent!==mag)$('zFactor').textContent=mag;
   let text='',x=0,y=0;
   if(p){
     const pt=Lens.projectLocal(p.hand);
     x=pt.x;y=pt.y;
     text=p.burst?'断线 · '+round(100*f)+'%':L.names[p.zone]+'  '+round(100*f)+'%';
     if(M.held&&!p.burst)text+=' · 定住'
   }else if(chain){
     x=a.ox;y=a.oy;text=(a.part===2?'梳理发束':'龙尾')+(M.held?' · 定住':'');

   }
   tip.hidden=!text;
   if(text){
     tip.style.transform='translate('+round(x)+'px,'+round(y)+'px)';
     tip.classList.toggle('zDanger',f>.81||!!p?.burst);
     tip.classList.toggle('zRight',x>innerWidth-175-params[0]*2);
     tip.classList.toggle('zDown',y<105);
     $('zRing').style.setProperty('--force',round(f*360)+'deg');
     if($('zHit').textContent!==text)$('zHit').textContent=text
   }
   if(!collapsed){
      const tension=p?f:chain?clamp(a.dist/innerHeight*2.1):0;
      const stress=round(tension*100)+'%';
      if($('zForce').textContent!==stress||needRender){
         $('zForce').textContent=stress;$('zCharge').style.transform='scaleX('+tension.toFixed(3)+')';
         $('zStress').classList.toggle('zDanger',tension>.8)
      }
      const label=p?L.names[p.zone]+' 张力':chain?'牵引':'张力';
      if($('zWhat').textContent!==label)$('zWhat').textContent=label
   }
   if(M.held||$('zPins').childElementCount)hudPins();
   const mobile=phone()||narrow()||isTouch(),visible=now-recent<2.9;
   if(toolsOpen&&!collapsed&&M.frame%4===0){
      let best=L.anatomy.nodes.reduce((a,b)=>b.force>a.force?b:a);
      $('zRigRead').textContent=A.inspect?'青松 · 橙紧　'+best.label+' '+round(100*best.force)+'%':A.press?'轻按或拖动身体 · 松开后回落':'打开透视查看骨架和肌肉收缩'
   }
   const micro=L.values.wScope.value>0;
   const lb=root.querySelector('[data-z="loupe"] span');
   if(lb.textContent!==(micro?'退出微距':'近看织纹'))lb.textContent=micro?'退出微距':'近看织纹';
   const msg=micro?'微距 · 拖动织物 · 按 0 回全身':A.press?'按住身体轻拖 · 右键旋转 · K 切换按压':L.values.wForm.value===2?'底模试身 · 旋转查看体态 · 点「恢复造型」返回':rotate?'旋转模式 · 点击轨道图标恢复抓取':p?.burst||hint===2&&visible?'断线后点「修补」恢复':p?f>.853?(C.tear&&(!p.c.train||p.clickV>.494)?'接近极限 · 继续拉动会断线':'织物已受力'):M.held?'松手后抓点将固定':mobile?'松手让衣料垂落':'按 L 定住抓点 · 松手自然垂落':chain?'顺着发束梳理 · 松手后发梢缓缓垂落':M.held?'固定中 · 点「松开」恢复自然垂落':C.look>=7?'上装和裤装跟随骨骼 · 拖动发丝梳理':C.look>=5?'可拖动裙摆、绫袜和发丝 · 上装随肩臂活动':mobile?'拖动衣料、发丝或挂饰 · 双指缩放':'可拖动衣料、发丝和挂饰　·　右键旋转　·　滚轮缩放';
   if($('zHint').textContent!==msg)$('zHint').textContent=msg;
   needRender=false
 }
 return {mount,render,show,offset,combing,key,moveKeys,keyRelease,endKeys,sync,select,action,snapshot,restore,lens,get on(){return on},get rotate(){return rotate},get slot(){return slot}}
})();
