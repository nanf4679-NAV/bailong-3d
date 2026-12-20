const {run,qa,url}=require('./browse.cjs'),path=require('path'),fs=require('fs');
const [name='Stage21']=process.argv.slice(2);
const html=fs.readFileSync(path.join(url,name+'.html'),'utf-8');
const test=html.replace('try{World.boot()}','try{window.S=Shape21;LoomUI.mount();window.ready=true}');
if(test===html)throw Error('boot not found');
const probe='CheckShape'+process.pid;
fs.writeFileSync(path.join(url,probe+'.html'),test);
run(async page=>{
 const diag=await page.evaluate(()=>{
   const {figure:F,Rigs:R,makePose,poseMatrices:P,Loom:L,LoomUI:U}=lab;
   const assert=(t,msg)=>{if(!t)throw Error(msg)};
   R.attach(makePose({angles:L.standAngles}));
   const num=document.querySelector('#z-bust');
   const go=v=>{num.value=v;num.dispatchEvent(new Event('input',{bubbles:true}));assert(S.value===v,'range');L.bodyHull.update()};
   const snap=()=>{let arrays=[];lab.scene.traverse(o=>{if(o.userData.region===6&&o.geometry){const a=o.geometry.attributes;arrays.push(a.position.array,a.normal.array)}});return arrays};
   const arr=snap(),start=arr.map(a=>a.slice());
   const u=F.position.clone(),a=u.clone(),b=u.clone(),d=u.clone();
   const metrics=[];
   for(const v of [0,25,50,75,100]){
     go(v);
     const result={value:v,hull:Math.max(...L.values.wHull.value.image.data.filter((x,i)=>i%4===2&&Math.abs(Math.floor(i/96)-55)<=2))};
     for(const name of ['Anatomy','Training_yoke','Mandarin_facing','Armhole_facing']){
       const o=F.getObjectByName(name);if(!o)continue;
       const pos=o.geometry.attributes.position,{ids,weights}=o.restBinding;
       let front=-100,back=100,peak=0;
       for(let i=0;i<pos.count;i++){
          d.fromArray(o.bustDelta,3*i);peak=Math.max(peak,d.length());
          if(!o.neutralChart||Math.abs(o.neutralChart[3*i])>.48)continue;
          u.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).addScaledVector(d,S.factor);a.setScalar(0);
          for(let j=4*i;j<4*i+4;j++){
            if(!weights[j])continue;
            const id=ids[j],m=(id===44||id===52)&&j===4*i+3?L.values.wSwing17.value[id===52?1:0]:P[id];
            a.addScaledVector(b.copy(u).applyMatrix4(m),weights[j])
          }
          if(a.y>=5.155&&a.y<=5.205){front=Math.max(front,a.z);back=Math.min(back,a.z)}
       }
       result[name]={peak,front,back}
     }
     assert(result.Training_yoke.front>result.Anatomy.front+.01,'fit');
     metrics.push(result)
   }
   const changed=arr.map((a,i)=>a.reduce((r,x,k)=>r+(x!==start[i][k]),0));
   assert(changed.some(Boolean),'no changed geometry');
   const t=performance.now();for(let i=0;i<100;i++)S.set((73*i)%101,false);
   const ms=(performance.now()-t)/100;
   U.action('bustHome');
   assert(arr.every((a,i)=>a.every((x,k)=>x===start[i][k])),'centre drift');
   go(67);
   const saved=U.snapshot();for(let i=0;i<9;i++){U.action('look'+i);assert(U.snapshot().bust===67,'wardrobe')}
   go(0);U.restore(saved);assert(U.snapshot().bust===67,'read');
   delete saved.bust;go(41);U.restore(saved);assert(U.snapshot().bust===41,'legacy');
   go(72);
   return {metrics,ms,changed,groups:S.stats(),pendants:L.pendants.list.filter(c=>c.torso).map(c=>[c.key,c.bustDelta.toArray()])}
 });
 console.log(JSON.stringify(diag).slice(0,3500));
 await page.reload({waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>window.ready===true);
 const reloaded=await page.evaluate(()=>S.value);
 if(reloaded!==72)throw Error('persistence');
 fs.writeFileSync(path.join(qa,'checks.json'),JSON.stringify({reloaded,...diag},null,2));
 console.log('Persistence',reloaded,'OK')
},{name:probe,width:860,height:720}).finally(()=>fs.unlinkSync(path.join(url,probe+'.html')));
