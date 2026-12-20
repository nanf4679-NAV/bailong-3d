const fs=require('node:fs'), path=require('node:path'),cp=require('node:child_process');
process.chdir(__dirname);
const lab=process.env.CH_PROJECT||path.resolve(__dirname,'..');
const target=path.join(lab,'app');
const read=p=>fs.readFileSync(p,'utf8').replace(/\r/g,'');
const has=p=>fs.existsSync(p);
const maybe=p=>has(p)?read(p):'';
const arg=process.argv.slice(2),flag=s=>arg.includes(s),release=flag('--release');
const prod=(key,alt)=>arg.find(x=>x.startsWith(key+'='))?.split('=')[1]||alt;
if(!flag('--legacy'))arg.push('--unify');
function sub(s,a,b){
  if(!s.includes(a))throw new Error('Missing code segment - '+a.slice(0,120));
  return s.replace(a,()=>b)
}
function snip(s,a,b,add=''){
  const i=s.indexOf(a),j=s.indexOf(b,i);
  if(i<0||j<=i)throw Error('Missing block '+a+' '+b);
  return s.slice(0,i)+add+s.slice(j);
}
const base=read('../../index.html');
let source=base.slice(base.indexOf('<script type="module">')+'<script type="module">'.length,base.indexOf('let scaleQuality=1;'));
source=sub(source,"const fixed=location.search.includes('fixed');","const fixed=location.search.includes('fixed')||location.search.includes('test');");
const patch=(s,name)=>has(name)?require('./'+name)(s,{sub,snip,read,lab,base,flag}):s;
source=patch(source,'player/model.cjs');
if(!flag('--original-arms'))source=sub(source,'restTurn(turnSettings);','restTurn(turnSettings);\n'+read('player/neckline.js'));
if(flag('--unify'))source=patch(source,'player/fast.cjs');
source=patch(source,'weave/rig.cjs');
source=patch(source,'weave/tailor.cjs');
source=patch(source,'weave/hardware.cjs');
source=patch(source,'weave/merge13.cjs');
const stageOK=!flag('--plain')&&has('stage/stage.js')&&(flag('--stage')||release||has('player/backdrop.js'));
if(stageOK)source=patch(source,'stage/patch.cjs');
const danceOK=has('dance/dance.js')&&!flag('--test-dance')&&(flag('--dance')||release||has('player/use-dance'));
const audioFile=prod('--audio',path.join(lab,'music','tide.m4a'));
const musicOK=!flag('--mute')&&has(audioFile);
if(release&&(!stageOK||!danceOK||!musicOK))throw Error('Missing release components');
const stamps={stage:stageOK,choreo:danceOK,audio:musicOK};
const envTxt=musicOK&&has(path.join(lab,'music','envelope.json'))?read(path.join(lab,'music','envelope.json')):'null';
const reader=(p)=>'\n/* '+p+' */\n'+read(p)+'\n';
const jsFiles=['core','camera','score','director','idle15','travel','pose','sequencer','remix','mmd','io','util','loomInk','loomUI','controls','editors','ui','effects','play'];
if(release&&(!has('pmx/bridge.js')||!has('player/mmd.js')))throw Error('Motion exporter not ready');
const script=[source,'\n;{\nconst stamps='+JSON.stringify(stamps)+';\nconst musicBands='+envTxt+';\n',
  stageOK?reader('stage/stage.js'):'const moonStage=null;',
  danceOK?patch(reader('dance/dance.js'),'player/gesture.cjs'):reader('player/substitute.js'),
  maybe('player/backdrop.js'),
  reader('pmx/bridge.js'), 'const dragonMap='+read('pmx/map.json')+';',
  patch(patch('','player/picking.cjs'),'weave/pick.cjs'),
  ...jsFiles.filter(p=>has('player/'+p+'.js')).map(p=>reader('player/'+p+'.js').replace('/*FOLEY*/',()=>read('weave/foley.js'))),
  '\n}'].join('\n');
const kit=has('player/icons.cjs')?require('./player/icons.cjs'):null;
let header=read('player/app.html').replace('/*styles*/',()=>read('player/style.css')+'\n'+maybe('player/panels.css')+'\n'+maybe('player/compact.css')+'\n'+maybe('weave/ui.css'));
if(kit)header=kit(header);
const music=musicOK?'data:audio/mp4;base64,'+fs.readFileSync(audioFile).toString('base64'):'';
header=sub(header,'__MUSIC__',music);
const credit='GPT character design / illustration: ZipZipPipe, AI娘化, 148186519 P4. https://www.pixiv.net/artworks/148186519. For non-commercial use. 3D Bailong by nanf4679-NAV. https://github.com/nanf4679-NAV/bailong-3d';
const notices=[credit,read('../LICENSE'),read('../../LICENSE'),read('../../LICENSES/classic-MIT.txt'),read('../../LICENSES/three-MIT.txt'),maybe('player/notices.txt')].join('\n');
const result=header+'\n<!-- '+notices.replaceAll('--','—')+' -->\n<script type="module">'+script+'</script>\n</body></html>';
if(!has(target))fs.mkdirSync(target,{recursive:true});
const name=prod('--file','Stage21');
const fn=path.join(target,name+'.html');
fs.writeFileSync(fn,result);
console.log(stamps,name,(Buffer.byteLength(result)/1048576).toFixed(2)+' MiB');
if(!flag('--fast')){
 const r=cp.spawnSync(process.execPath,['--input-type=module','--check'],{input:script,windowsHide:true,encoding:'utf8',maxBuffer:25000000});
 if(r.status){console.error(r.stderr?.split('\n').map(x=>x.substring(0,205)).join('\n').slice(0,890));process.exit(1)}
}
