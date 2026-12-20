// Articulated pose editor. The solver can rotate a joint, never translate an isolated fingertip.
const Poser=(()=>{
 let edited=makePose(),history=[],later=[],part='body',sel='Palm.L',finger=6,lane=1,show=true,useIK=true,liveDrag=null;
 let dirty=1,kept=null,inertia=null;
 const views=['body','hands','face'];
 const sides=['.R','.L'],sideOf=key=>key.endsWith('.L')?1:0;
 const rangeFor=(f,j)=>j===3?[-f.splay,f.splay]:[f.low[j],f.high[j]];
 const markerNames=[
   ['Head','头部',.61],['UpperChest','胸口',.43],['Hips','骨盆',.08],
   ...sides.flatMap((s,i)=>[['UpperArm','肩',.032],['Forearm','肘',.011],['Palm','腕',.057],
     ['Wing','翼',1],['Shin','膝',0],['Foot','踝',0]].map(([k,t,f])=>[k+s,(i?'左':'右')+t,f])),
   ['TailBase','尾',.92]
 ];
 const displayGroups=[
  ['躯干',['Head','Neck','UpperChest','Chest','Spine','Hips','TailBase','Wing.R','Wing.L']],
  ['右侧',['Clavicle.R','UpperArm.R','Forearm.R','Palm.R','Thigh.R','Shin.R','Foot.R','Toes.R']],
  ['左侧',['Clavicle.L','UpperArm.L','Forearm.L','Palm.L','Thigh.L','Shin.L','Foot.L','Toes.L']]
 ];
 const facePresets={
   '清冷':[[0,0,0,0,0,0,0,0,0,0],[0,0],.075,.0],
   '轻笑':[[0,0,0,.08,.94,.11,0,0,.16,.06],[.18,.18],.47,-.24],
   '眨眼':[[0,.08,0,.04,1,.32,0,0,.1,.18],[1,0],.58,.21],
   '小憩':[[0,0,.18,0,.39,.018,.18,0,-.04,0],[1,1],.28,.07],
   '惊喜':[[0,0,0,.16,.22,.83,.77,0,.94,-.05],[0,0],.48,.14],
   '认真':[[.018,0,.08,0,-.41,0,0,0,-.09,1],[.08,.08],.055,.0],
   '委屈':[[0,.33,.61,0,-.86,.21,.04,0,.26,-.98],[.325,.325],.71,.0],
   '歌唱':[[0,0,0,.18,.61,.94,.27,0,.49,-.47],[.113,.113],.315,.15]
 };
 const gestures=['原姿','放松','摊开','握拳','指向','剪刀手','小指约定','摇滚','点赞'];
 const gestureKeys={
   '放松':[-.24,-.32,-.187,-.157,-.095],
   '摊开':[-.81,-.98,-.978,-.914,-.91],
   '握拳':[1,.93,.924,.928,.873],
   '指向':[.78,-.965,.867,.889,.838],
   '剪刀手':[.97,-.971,-.973,.889,.823],
   '小指约定':[.967,.923,.935,.886,-.861],
   '摇滚':[.89,-.98,.894,.909,-.85],
   '点赞':[-.978,.932,.947,.963,.851]
 };
 const cfg=()=>({part,sel,finger,lane,show,useIK});
 function backUp(){return {data:makePose(edited),selection:cfg()}}
 function push(){
   const h=backUp();if(history.length&&!inertia&&JSON.stringify(history[history.length-1].data)===JSON.stringify(h.data))return;
   history.push(h);if(history.length>75)history.shift();later=[];inertia=null
 }
 function changed(rebuild=false){
    dirty++;inertia=null;M.dirty=true;askDraw();
    Rigs.set(edited);
    if(M.mode==='pose'){if(rebuild)UI.pose();else UI.poseValues()}
 }
 function undo(forward=false){
    let a=forward?later:history,b=forward?history:later;
    if(!a.length)return;b.push(backUp());let v=a.pop();
    edited=v.data;({part,sel,finger,lane}=v.selection);changed(true)
 }
 function use(p,clear=true){
   if(clear){history=[];later=[]}else push();
   edited=makePose(p);edited.root[3]=unwrap(edited.root[3]);
   M.last=makePose(edited);Rigs.set(edited);
   if(clear&&part==='hands')part='body';
   dirty++;inertia=null;liveDrag=null;return edited
 }
 function sample(){return makePose(edited)}
 function pick(k,focus=false){
    if(Object.hasOwn(boneInfo,k)){
     sel=k;part='body';if(k.includes('.'))lane=sideOf(k);
    }else if(k==='face')part=k;
    else if(k==='hands')part=k;
    else if(typeof k==='number'&&handDigits[k]){
      finger=k;lane=handDigits[k].side;sel='Palm'+sides[lane];part='hands'
    }else if(k==='body')part='body';
    else return;
    if(focus)Lens.pick(part==='face'?'face':part==='hands'?(lane?'left':'right'):'wide');
    UI.pose()
 }
 function selectBone(i){
    const b=rigBones[i];if(!b)return false;
    if(typeof b.digit==='number')pick(b.digit,true);
    else if(boneInfo[b.name])pick(b.name);
    return true
 }
 function chooseSide(v){
    lane=v;finger=v*5+(finger%5);sel='Palm'+sides[v];pick('hands',true)
 }
 function setAxis(name,j,v,begin=false){
   const a=boneInfo[name];if(!a||!a.ranges[j])return;
   if(begin)push();edited.angles[name][j]=clamp(v,...a.ranges[j]);changed()
 }
 function digitAxis(i,j,v,begin=false){
   const f=handDigits[i];if(!f)return;
   if(begin)push();
   const val=v*degrees-(j<3?f.initial[j]:0);
   edited.digits[i][j]=clamp(val,...rangeFor(f,j));changed()
 }
 function setState(id,v,begin=false){
   if(begin)push();v=cleanNumber(v);
   if(id==='flush')edited.flush=clamp(v);
   else if(id==='horizontal')Rigs.applyGaze(edited,v,edited.eyes[3]-edited.eyes[2]);
   else if(id==='vertical')Rigs.applyGaze(edited,edited.eyes[0]-edited.eyes[1],v);
   else if(id.startsWith('L'))edited.lids[+id[1]]=clamp(v);
   else if(id.startsWith('X'))edited.root[+id[1]]=v;
   else edited.eyes[+id]=clamp(v,-1,1);
   changed()
 }
 function resolveState(id){
    if(id==='flush')return edited.flush;
    if(id==='horizontal')return edited.eyes[0]-edited.eyes[1];
    if(id==='vertical')return edited.eyes[3]-edited.eyes[2];
    if(id.startsWith('L'))return edited.lids[+id[1]];
    if(id.startsWith('X'))return edited.root[+id[1]];
    return edited.eyes[+id]
 }
 function face(id){
    const a=facePresets[id];if(!a)return;
    push();edited.eyes=sliceSafe(a[0],11,-1,1);edited.lids=a[1].slice();edited.flush=a[2];changed(true)
 }
 function hand(id,which=lane){
    push();applyHand(edited,id,which);changed(true)
 }
 function applyHand(dst,id,which){
    const g=gestureKeys[id];
    for(let j=0;j<5;j++){
      const k=which*5+j,f=handDigits[k],q=g?curlAt(f,g[j]):[0,0,0,0];
      if(g){
        const sign=which?1:-1;
        if(id==='剪刀手'||id==='摊开'){
          const s=(id==='剪刀手'?[-6,11,-10,0,0]:[4,4.8,0,-3,-6])[j];q[3]=clamp(s*degrees*sign,-f.splay,f.splay)
        }
        if(id==='点赞'&&!j)q[3]=sign*f.splay*.78;
        if(!j&&g[j]>.83){
          const tuckedThumb=tucked(f);q[0]=tuckedThumb[0];q[1]=tuckedThumb[1];q[2]=tuckedThumb[2];q[3]=sign*.37*f.splay
        }
      }
      dst.digits[k]=q.map((v,u)=>clamp(v,...rangeFor(f,u)))
    }
    return dst
 }
 function zero(full=false){
   push();if(full){const a=makePose();a.root=[0,0,0,0];edited=a;releaseSilk();resetDrape()}
   else if(part==='hands'){for(let i=lane*5;i<lane*5+5;i++)edited.digits[i]=openHandPose()}
   else if(part==='face'){edited.lids=[0,0];edited.eyes=Array(11).fill(0);edited.flush=.11}
   else edited.angles[sel]=[0,0,0];
   changed(true)
 }
 function applyAction(id){
   const t=Steps.moveTime(id)*({bow:.55,wave:.489,heart:.55,jump:.46,kiss:.43,wings:.58}[id]||.49);
   const s=Steps.sample(id,t);
   use(placeRoot(s,[edited.root[0],0,edited.root[2],0]),false);changed(true)
 }
 function markers(){
    if(!show||M.mode!=='pose'||M.clean||part==='face')return [];
    if(part==='hands'){
      return handDigits.slice(lane*5,lane*5+5).map(f=>({id:f.id,name:f.label,active:f.id===finger,p:Rigs.tip(f.id),...Lens.project(Rigs.tip(f.id))}))
    }
    return markerNames.map(([key,title,f])=>{
       const p=Rigs.point(key,f);return {id:key,p,name:title,active:key===sel,...Lens.project(p)}
    })
 }
 // Solve (J W J^T + lambda I) in the view plane. Do not scale any bone.
 function solve(rows,target,fn,cycles=6,damp=.078){
    let dist=Infinity;
    for(let pass=0;pass<cycles;pass++){
      const base=fn(),dx=target.x-base.x,dy=target.y-base.y;
      dist=Math.hypot(dx,dy);
      if(dist<.39)break;
      let xx=0,xy=0,yy=0;
      for(const r of rows){
        const orig=r.t[r.i];r.t[r.i]=orig+r.step;
        const p=fn();r.t[r.i]=orig;
        const x=(p.x-base.x)*r.mul/r.step,y=(p.y-base.y)*r.mul/r.step;
        r.x=x;r.y=y;xx+=x*x;xy+=x*y;yy+=y*y
      }
      const reg=Math.max((xx+yy)*damp*damp,.000002);
      xx+=reg;yy+=reg;
      const det=xx*yy-xy*xy;
      if(det<1e-15)break;
      const rx=(yy*dx-xy*dy)/det,ry=(xx*dy-xy*dx)/det;
      let factor=1;
      for(const r of rows){
       const v=(r.x*rx+r.y*ry)*r.mul;
       r.dv=v;factor=Math.max(factor,abs(v/r.limit))
      }
      for(const r of rows){
       const v=r.t[r.i],delta=r.dv/factor;
       r.t[r.i]=clamp(v+delta,Math.min(v,r.lo),Math.max(v,r.hi))
      }
    }
    return dist
 }
 function fingerDrag(id,x,y,p,opts){
   const f=handDigits[id],a=edited.digits[id],b=a.slice(),s=f.side,j=opts.joint??2;
   const out=idleHands[id].p,tmp=idleHands[id].q;
   const weight=(k)=>k===0?.88:k===1?1:k===2?.58:.56;
   const rows=[0,1,2,3].filter(k=>k<=j||k===3).map(k=>{
     const [lo,hi]=rangeFor(f,k);
     return {i:k,t:a,mul:weight(k),step:.006,lo,hi,limit:.176}
   });
   const fn=()=>{
     fingerFK(f,a,out,tmp);
     const hit=out[Math.min(j+1,3)].clone();
     return Lens.projectLocal(hit.applyMatrix4(poseMatrices[f.wrist]))
   };
   const base=fn();
   return function drag(dx,dy){
      if(opts.shift||opts.alt){
        const spread=opts.alt;
        if(spread)a[3]=clamp(b[3]+dx*.009,-f.splay,f.splay);
        else{
          let level=dy*max(.009,Lens.cam.h*1.13/innerHeight);
          const c=curlAt(f,clamp(level,-1,1));
          for(let k=0;k<3;k++)a[k]=clamp(b[k]+c[k],f.low[k],f.high[k])
        }
      }else{
        const dist=solve(rows,{x:base.x+dx,y:base.y+dy},fn,7,.113);
        if(j===1&&f.fi){
          a[2]=clamp((a[1]+f.initial[1])*.638-f.initial[2],f.low[2],f.high[2])
        }else if(j===2&&f.fi){
          const pip=a[1]+f.initial[1];
          a[2]=clamp(a[2],Math.max(f.low[2],pip*.30-f.initial[2]-.145),Math.min(f.high[2],pip*.858-f.initial[2]+.148))
        }
      }
   }
 }
 function jointDrag(k,x,y,p,opts){
   const fields=k.split('.'),side=fields[1]?'.'+fields[1]:'',f=fields[0];
   const active=edited.angles[k],orig=active.slice(),r=boneInfo[k].ranges,scale=clamp(292/innerHeight,.156,.82);
   const ik=useIK&&!opts.alt&&['Palm','Foot','Forearm','Shin','Toes','Wing'].includes(f);
   if(ik){
     const spec={
       Palm:[['UpperArm',.86],['Forearm',1.16],['Clavicle',.249],['Palm',.117]],
       Foot:[['Thigh',1],['Shin',1.227],['Foot',.133]],Forearm:[['UpperArm',1],['Clavicle',.249]],
       Shin:[['Thigh',1]],Toes:[['Thigh',.314],['Shin',.434],['Foot',1],['Toes',.554]],Wing:[['Wing',1]]
     }[f];
     const rows=[];
     for(const [b,w] of spec){
       const a=boneInfo[b+side];
       a.ranges.forEach(([lo,hi],i)=>rows.push({i,t:edited.angles[b+side],mul:w*(i===1?.53:1),step:.176,lo,hi,limit:8}))
     }
     const end=f==='Palm'||f==='Foot'?.14:f==='Wing'||f==='Toes'?.98:0;
     const fn=()=>{updateRig(edited.angles);return Lens.project(Rigs.point(k,end))};
     const base=fn();
     return (dx,dy)=>{
        if(opts.shift){
          const a=spec[0][0]+side,raw=edited.angles[a];
          raw[0]=clamp(liveDrag.from.angles[a][0]-dy*scale,...boneInfo[a].ranges[0]);
          if(boneInfo[a].ranges[2])raw[2]=clamp(liveDrag.from.angles[a][2]+dx*scale,...boneInfo[a].ranges[2])
        }else solve(rows,{x:base.x+dx,y:base.y+dy},fn,6,.079)
     }
   }
   const oldRoot=edited.root.slice();
   return (dx,dy)=>{
      if(k==='Hips'&&opts.shift){
        const delta=V(dx,-dy,0).multiplyScalar(Lens.cam.h/innerHeight).applyQuaternion(camera.quaternion);
        edited.root=[oldRoot[0]+delta.x,clamp(oldRoot[1]+delta.y,-.07,3.6),oldRoot[2]+delta.z,oldRoot[3]];
        Steps.within(edited.root);return
      }
      const sign=f==='Thigh'||f==='UpperArm'?-1:1;
      const cap=(j,v)=>{if(r[j])active[j]=clamp(v,...r[j])};
      cap(0,orig[0]+dy*scale*sign);
      const sideAxis=r[2]&&(opts.shift||['UpperArm','Thigh','Clavicle','Palm','Foot'].includes(f))?2:r[1]?1:0;
      if(sideAxis)cap(sideAxis,orig[sideAxis]+dx*scale*(sideAxis===2&&f==='Head'?-1:1));
      else cap(0,orig[0]+(dy+dx*.33)*scale*sign)
   }
 }
 function begin(k,x,y,opts={}){
    if(typeof k!=='number'&&!Object.hasOwn(boneInfo,k))return false;
    push();pick(k,false);
    const from=makePose(edited),fn=typeof k==='number'?fingerDrag(k,x,y,null,opts):jointDrag(k,x,y,null,opts);
    liveDrag={k,x,y,from,fn};return true
 }
 function drag(x,y){
    const o=liveDrag;if(!o)return;o.fn(x-o.x,y-o.y);changed()
 }
 function stop(){if(liveDrag){liveDrag=null;changed()}}
 function freeze(cam=false){
    return Sequence.addPose(edited,cam?Lens.cam:null,cam?'world':'local')
 }
 return {views,displayGroups,facePresets,gestures,markers,sample,use,pick,selectBone,chooseSide,applyAction,begin,drag,stop,push,undo,zero,freeze,face,hand,applyHand,
   setAxis,digitAxis,setState,resolveState,get state(){return cfg()},get data(){return edited},get revision(){return dirty},get canUndo(){return history.length>0},get canRedo(){return later.length>0},
   set visible(b){show=b;dirty++},set ik(b){useIK=b}}
})();
