
// A small illuminated heart traced by the two index fingertips. The same
// timing function is shared by live emotes, the full piece and edited clips.
const FX=(()=>{
 const groupFX=new T.Group();groupFX.name='白龙 / 掌心';scene.add(groupFX);
 function motif(star=false){
   const c=document.createElement('canvas');c.width=c.height=384;
   const g=c.getContext('2d');g.translate(192,192);
   const glow=g.createRadialGradient(0,0,3,0,0,184);
   glow.addColorStop(0,star?'#ffffffe8':'#fff6dbac');glow.addColorStop(.48,star?'#ffdc8a3f':'#ff827435');glow.addColorStop(1,'#ff806300');
   g.fillStyle=glow;g.fillRect(-192,-192,384,384);
   const p=new Path2D();
   if(star){
     p.moveTo(0,-182);for(let i=0;i<4;i++){
       const f=(x,y)=>[x*Math.cos(i*Math.PI/2)-y*Math.sin(i*Math.PI/2),x*Math.sin(i*Math.PI/2)+y*Math.cos(i*Math.PI/2)];
       p.quadraticCurveTo(...f(9,-9),...f(182,0))
     }
     g.shadowBlur=22;g.shadowColor='#ffbb69';g.fillStyle='#fffeec';g.fill(p)
   }else{
     p.moveTo(0,108);p.bezierCurveTo(-7,97,-126,26,-119,-47);p.bezierCurveTo(-112,-115,-43,-121,0,-70);
     p.bezierCurveTo(43,-121,112,-115,119,-47);p.bezierCurveTo(126,26,7,97,0,108);
     g.lineJoin='round';g.shadowBlur=22;g.shadowColor='#ff6886';g.fillStyle='#ff718568';g.fill(p);
     for(const [w,col] of [[31,'#ff718549'],[17,'#ff8e94ae'],[8,'#fff3bd'],[3.25,'#ffffff']]){
        g.strokeStyle=col;g.lineWidth=w;g.stroke(p)
     }
     for(let i=0;i<4;i++){g.beginPath();g.moveTo(-73,5+i*2);g.bezierCurveTo(-110,-43,-84,-103,-43,-80);g.lineWidth=3;g.strokeStyle='#fffcce68';g.stroke()}
   }
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
 }
 const light=motif(true),heart=motif();
 function sprite(tex){
   const node=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,depthTest:true,toneMapped:false}));
   node.renderOrder=144;groupFX.add(node);return node
 }
 const seal=sprite(heart),lights=Array.from({length:28},(_,j)=>sprite(j>23?heart:light));
 const front=V(),p=V(),right=V(),up=V();
 function tick(e){
   groupFX.visible=false;
   if(!prefs.glow||prefs.scene==='void')return;
   let id='',t=0,main=false;
   if(M.source==='live'&&Steps.trigger){
     id=Steps.trigger.id;t=M.now-Steps.trigger.start
   }else if(M.source==='main'){id='dance';t=M.t}
   else if(M.source==='reel'){
      const v=Sequence.timeline[Sequence.slot(M.t)];if(!v)return;
      id=v.id;t=v.cutAt!=null?v.cutAt+(M.t-v.startAt)*v.cutLength/v.duration:(M.t-v.startAt)*v.sec/v.duration%Steps.moveTime(id)
   }
   if(id==='dance'){t=1.19+(t-67.68)*1.36;id='heart';main=true}
   if(id!=='heart'&&id!=='kiss'||t<1.07||t>3.42)return;
   const kiss=id==='kiss',age=kiss?(t-1.35)/1.35:(t-1.13)/2.18;
   if(age<=0||age>=1)return;
   groupFX.visible=true;
   front.set(0,0,1).applyQuaternion(camera.quaternion);
   right.set(1,0,0).applyQuaternion(camera.quaternion);
   up.set(0,1,0).applyQuaternion(camera.quaternion);
   if(!kiss){
      p.copy(Rigs.tip(1)).lerp(Rigs.tip(6),.5).lerp(Rigs.tip(0).lerp(Rigs.tip(5),.5),.455);
      p.addScaledVector(up,smooth((age-.66)/.34)*.274).addScaledVector(front,.131)
   }else{
      p.copy(Rigs.center('right')).addScaledVector(up,.066+.49*age).addScaledVector(right,-.444*age).addScaledVector(front,.192+.671*age)
   }
   const show=smooth(age/.15)*(1-smooth((age-(kiss?.58:.69))/.26)),power=smooth((age-(kiss?.21:.46))/.47);
   const pulse=.069*sin(age*23-.84)+.046*sin(age*11.2);
   const s=(kiss?.203+.267*age:main?.224:.247)*(1+pulse+.4*power)*(.21+.79*smooth(age/.16));
   seal.position.copy(p);seal.scale.setScalar(s);
   seal.material.rotation=.082*sin(age*8);seal.material.opacity=show;
   for(let i=0;i<lights.length;i++){
      const a=lights[i],mini=i>23,j=i*1.523,angle=i*2.39996+age*(.28+sin(j)*.29);
      const f=clamp((age-(mini?.41:.04)*(.62+.34*sin(i*13)))/(mini?.57:.81));
      let radius=(.017+(mini?.89:.694)*(1-(1-f)**1.97))*(.683+.365*cos(4*j))*(1+.35*power);
      const factor=mini?.106:.027+.037*Math.max(0,cos(j+f*12));
      a.position.copy(p).addScaledVector(right,radius*cos(angle)).addScaledVector(up,radius*sin(angle)+f*.11).addScaledVector(front,.21*f*sin(j));
      a.material.opacity=smooth(f/.172)*smooth((1-f)/.49)*(1-smooth((age-.797)/.203))*(mini?.84:.99);
      a.scale.setScalar(factor*(.42+.58*sin(f*Math.PI)));a.material.rotation=mini?sin(j+age*4)*.38:.42*cos(f*5+j)
   }
 }
 return {tick}
})();
