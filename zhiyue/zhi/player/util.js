const safeText=v=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(id,cls='')=>'<svg class="ico '+cls+'" aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const press=(node,on)=>node&&node.setAttribute('aria-pressed',String(!!on));
const setLabel=(node,t)=>{if(node&&node.textContent!==t)node.textContent=t};
const setTemplate=(node,t)=>{if(node&&node.innerHTML!==t)node.innerHTML=t};
function paintSlider(el){
   const val=clamp((+el.value-(+el.min))/(+el.max-(+el.min)));
   el.style.setProperty('--level',(100*val).toFixed(2)+'%');
   const output=el.parentElement?.querySelector('output');
   if(output){
     const precision=+(el.dataset.decimals||0);
     output.textContent=(+el.value).toFixed(precision)+(el.dataset.unit||'')
   }
}
function flashElement(el,cls='go'){el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)}
let noteHandle=null;
function note(message,delay=2480){
  const el=$('toast');if(!el)return;
  clearTimeout(noteHandle);el.textContent=message;el.hidden=false;
  noteHandle=setTimeout(()=>{el.hidden=true},delay)
}
const Signals=(()=>{
 let title='',when=-1,dur=0;
 function show(id){
    const value=Steps.names[id]||actBy(id)?.name||id;
    title=value;when=M.now;dur=Steps.moveTime(id);
    setLabel($('cue').querySelector('span'),value);flashElement($('cue'),'pop')
 }
 function close(){title='';when=-60}
 function energy(){const a=M.now-when;if(a<0||a>dur)return 0;return Math.max(0,sin(Math.PI*a/dur))**2}
 return {show,close,energy}
})();
const Gfx=(()=>{
 let auto=true,pixel=1,level=1,budget=0,samples=0,previous=null;
 let recSize=null,lastResize=0,qualityLabel='自动';
 const size=()=>Math.max(innerWidth,innerHeight);
 function configure(quality=prefs.quality){
    auto=quality==='auto';qualityLabel=({auto:'自适应',soft:'流畅',normal:'清晰',high:'精细',ultra:'超清'})[quality]||'自适应';
    level=quality==='soft'?0:quality==='normal'?1:quality==='ultra'||quality==='high'?2:isTouch()?1:2;
    pixel=fixed?1:clamp((auto?min(isTouch()?1.4:1.36,1920/size()):quality==='soft'?min(1,1250/size()):quality==='normal'?min(1.32,1792/size()):quality==='high'?min(1.63,2540/size()):min(2.24,3840/size())),.6,2.55);
    lastResize=0;resize()
 }
 function resize(multiple){
   if(recSize&&!multiple)return;
   const width=innerWidth,height=innerHeight;
   camera.aspect=width/height;camera.updateProjectionMatrix();
   const scale=multiple||pixel;
   renderer.setPixelRatio(scale);
   renderer.setSize(width,height,false);film.resize();renderer.getDrawingBufferSize(bg.material.uniforms.res.value);
   M.dirty=true;budget=0;samples=0;lastResize=M.now;
   askDraw()
 }
 function adjust(dt){
   if(fixed||!auto||recSize||document.hidden||M.now-lastResize<3.8||M.recording||M.studio||dt>.319||dt<.003||M.active)return;
   budget+=dt;samples++;
   if(budget>2.8){
      const fps=samples/budget;budget=samples=0;
      let next=pixel;
      if(fps<32.5&&pixel>.745){next=Math.max(.716,pixel*(fps<20?.80:.90));level=Math.min(level,1)}
      else if(fps>54&&pixel<Math.min(1.39,1840/size())-.04)next=Math.min(1.43,1920/size(),pixel+.09);
      if(abs(pixel-next)>.031){pixel=next;resize()}
   }
 }
 return {configure,resize,adjust,get level(){return level},get ratio(){return pixel},get label(){return qualityLabel},hold(v){recSize=v},get held(){return recSize}}
})();
