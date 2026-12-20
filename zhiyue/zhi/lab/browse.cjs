const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const lab=process.env.CH_PROJECT||path.resolve(__dirname,'../..');
const url=path.join(lab,'app');
const qa=path.join(lab,'qa');fs.mkdirSync(qa,{recursive:true});
const {spawn}=require('node:child_process');
async function launch(opts={}){
 return await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),headless:true,args:['--enable-gpu','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--no-first-run','--no-default-browser-check','--disable-component-update','--disable-sync','--hide-scrollbars'],...opts})
}
async function page(b,{width=1344,height=756,name='lagoon',mode='?fixed',scale=1,failure=true,mobile=false}={}){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:scale,hasTouch:mobile,isMobile:mobile,locale:'zh-CN'});
 let errs=p.faults=[];
 p.on('pageerror',e=>{let s=e.stack?.slice(0,610)||e.message;console.error(s);errs.push(s)});
 p.on('console',m=>{let s=m.text();if(/GPU stall|ReadPixels/.test(s))return;if(m.type()==='error'){if(!errs.length)console.error(s.slice(0,1024));errs.push(s.slice(0,240))} else if(m.type()==='warning')console.log('warn',s.slice(-164))});
 await p.goto(pathToFileURL(name.endsWith('.html')?name:path.join(url,name+'.html')).href+mode,{waitUntil:'domcontentloaded',timeout:60000});
 if(errs.length&&failure)throw Error(errs[0]);
 await p.waitForFunction(()=>window.ready!==undefined||window.stopError,null,{timeout:180000});
 if(errs.length&&failure)throw Error(errs[0]);
 return p;
}
async function snap(p,file,only=false,quality=92){
 const ext=file.toLowerCase().endsWith('.png')?'png':'jpeg';
 let where=path.isAbsolute(file)?file:path.join(qa,file);
 if(only){
  const buf=await p.evaluate(([q,ext])=>{let c=document.querySelector('#stage')||document.querySelector('canvas');if(window.forceDraw)window.forceDraw();return c.toDataURL('image/'+ext,q/100).split(',')[1]},[quality,ext]);
  fs.writeFileSync(where,Buffer.from(buf,'base64'));
 }else await p.screenshot({path:where,type:ext,quality:ext==='png'?undefined:quality});
 if(p.faults.length)throw Error(p.faults.at(-1));
}
async function run(fn,opts){
 let b;try{b=await launch();const p=await page(b,opts);await fn(p,b);if(p.faults.length)throw Error(p.faults[0])}catch(e){console.error(String(e.stack||e).slice(0,1210));process.exitCode=1}finally{if(b)await b.close()}
}
module.exports={launch,page,snap,run,lab,url,qa};
if(require.main===module){
 const [file='snap',w=1280,h=720,mode='?fixed',name='lagoon']=process.argv.slice(2);
 run(async p=>{
  await snap(p,file+'.jpg');
  if(await p.evaluate(()=>!!window.preview))for(let [i,t,cam] of [[1,2.32,[.01,.018,1.38,6.31,.01,.16]],[2,6.3,[.11,.05,8.58,3.43,0,.11]],[3,11.72,[.04,.03,2.13,6.08,.05,.22]]]){
   await p.evaluate(([t,c])=>window.preview(t,c),[t,cam]);await snap(p,file+'-'+i+'.jpg',true);
  }
  console.log('ok',await p.evaluate(()=>window.cacheStats?.()));
 },{width:+w,height:+h,mode,name})
}
