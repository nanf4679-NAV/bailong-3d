const path=require('node:path'),fs=require('node:fs'),{spawnSync}=require('node:child_process');
const mode=process.argv[2]||'web',dir=path.join(__dirname,'src','figure');
const out=path.join(__dirname,'outputs');
const python=process.env.PYTHON||(process.platform==='win32'?'python':'python3');
const blender=process.env.BLENDER||'blender';
fs.mkdirSync(out,{recursive:true});
if(!['web','glb','blend','verify','all'].includes(mode))throw Error('Expected web, glb, blend, verify or all.');
function run(command,...args){
  console.log('>',path.basename(command),args.join(' '));
  const p=spawnSync(command,args,{cwd:dir,stdio:'inherit',windowsHide:true,env:{...process.env,PYTHONUTF8:'1'}});
  if(p.error)throw p.error;
  if(p.status!==0)throw Error('Failed: '+args.join(' ')+' ('+p.status+')');
}
const js=(...args)=>run(process.execPath,...args);
const py=file=>run(python,'-X','utf8',file+'.py');
const scene=(file,...extra)=>run(blender,'--background','--factory-startup','--disable-autoexec','--python-exit-code','2','--python',file+'.py','--',...extra);
if(['web','glb','all'].includes(mode)){
 js('build.cjs');fs.copyFileSync(path.join(dir,'viewer.html'),path.join(__dirname,'index.html'));
}
if(mode==='glb'||mode==='all'){
 js('export.mjs','--paint');py('bakeCel');
 js('idleOffline.cjs');js('idleLab.mjs');py('packMotion');
 js('runThreeTracks.mjs');
}
if(mode==='blend'||mode==='all'){
 if(!fs.existsSync(path.join(dir,'paintSource.glb')))throw Error('Build the GLB files first with npm run export.');
 scene('stageInkRig');scene('celBlend','--save');scene('idleStudio');
}
if(mode==='verify'||mode==='all'){
 js('runThreeTracks.mjs');scene('testLids');scene('verifyIdle');
}
console.log('Completed',mode);
