const {run,qa,url,snap}=require('./browse.cjs'),fs=require('fs'),path=require('path');
const [name='Stage21',tag='fit',w=1200,h=890]=process.argv.slice(2);
run(async page=>{
 await page.evaluate(()=>{
   const {M,LoomUI:U,UI,World:W,Transport:T,Loom:L,scene,canvas}=lab;
   U.show(true,true);L.conf.windOn=false;
   const get=s=>document.querySelector(s);
   const bust=get('#z-bust');
   window.adjust=v=>{
      bust.value=v;bust.dispatchEvent(new Event('input',{bubbles:true}));
      if(U.snapshot().bust!==v||get('#zNum-bust').textContent!==v+'%')throw Error('slider mismatch');
   };
   window.shoot=([look,value,a=0,t=0,src='live',height=3,show=true,UIshot=false])=>{
      if(L.conf.look!==look)U.action('look'+look);
      if(L.conf.look!==look)throw Error('wardrobe mismatch');
      adjust(value);
      const fit=src==='fit';
      const p=fit?lab.makePose({angles:L.standAngles}):T.sample(src,t);
      const cam=fit?[a,.018,height,5.14,0,.13,0,14]:[a,.02,height,5.1,.058,.2,0,14];
      scene.traverse(o=>{const m=o.material;if(o.isMesh&&m?.name?.startsWith('Bailong /')){
          if(m.uniforms.uCel)m.uniforms.uCel.value=0;
          if([1,2,11].includes(o.userData.region))o.visible=show;
      }});
      for(let i=0;i<26;i++)W.preview(t,{source:src,pose:p,cam,dt:1/30,studio:true,draw:i===25,delayed:true});
      if(UIshot){U.sync();U.render();return true}
      return canvas.toDataURL('image/jpeg',.973).split(',')[1]
   };
   shoot([0,50,.23,0,'live',4.75,true,true])
 });
 console.log('ready');await page.waitForTimeout(550);
 await snap(page,tag+'UI.jpg',false,98);
 const slider=page.locator('#z-bust'),b=await slider.boundingBox();
 if(!b||b.width<66)throw Error('slider size');
 await page.mouse.move(b.x+0.5*b.width,b.y+0.5*b.height);await page.mouse.down();
 await page.mouse.move(b.x+b.width-2,b.y+0.5*b.height,{steps:14});await page.mouse.up();
 if(await slider.inputValue()!=='100')throw Error('drag error');
 await slider.press('ArrowLeft');
 if(await slider.inputValue()!=='99')throw Error('arrow key');
 await page.locator('[data-z=bustHome]').click();
 if(await slider.inputValue()!=='50')throw Error('reset error');
 console.log('Pointer, keyboard and reset passed');
 const save=async (file,setup)=>{
    const b=await page.evaluate(x=>shoot(x),setup);fs.writeFileSync(path.join(qa,tag+file+'.jpg'),Buffer.from(b,'base64'))
 };
 for(const v of [100,0,50]){
   for(const k of [5,7]){
      await save('arms'+k+'-'+v,[k,v,-.54,6.4,'main',2.8,true]);
      await save('seam'+k+'-'+v,[k,v,.47,0,'live',2.4,false]);
      await save('turn'+k+'-'+v,[k,v,1.09,0,'fit',2.6,false])
   }
   await save('front'+v,[8,v,.01,0,'fit',2.21,false]);
   await save('side'+v,[8,v,1.55,0,'fit',2.21,false]);
   await save('oblique'+v,[8,v,.90,0,'fit',2.21,false]);
   await save('dress'+v,[0,v,.68,0,'live',2.43,true]);
   for(let k=0;k<=8;k++){
      await save('look'+k+'-'+v,[k,v,.27,0,'live',3.05,true]);
      if(v!==50)await save('dance'+k+'-'+v,[k,v,-.54,6.4,'main',3.25,true]);
   }
   console.log('complete',v)
 }
 console.log(await page.evaluate(()=>{const r=lab.LoomUI;adjust(68);r.action('look0');const s=r.snapshot();r.action('bustHome');const home=r.snapshot().bust;r.restore(s);return {home,bust:r.snapshot().bust,look:lab.Loom.conf.look}}))
},{name,width:+w,height:+h});
