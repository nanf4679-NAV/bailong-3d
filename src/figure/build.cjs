const fs=require('fs');process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const files=['base','math','face','hair','clothes','arms','digitdata','fingerrig','skinpose','nails','foundation','dragon','setup','skeleton','turn'];
if(!fs.existsSync('form.bin') && !process.argv.includes('--blockout')) throw Error('Missing body asset: form.bin');
const lib=files.map(s=>read(s+'.mjs')).join('\n').replace('BAKED_MESH',!process.argv.includes('--blockout')&&fs.existsSync('form.bin')?fs.readFileSync('form.bin').toString('base64'):'');
fs.writeFileSync('sculpt.mjs',lib+'\nexport {T,figure,body,head,rigBones,handDigits,fingerWeights,bindGLB,fingerFK,nearestDigit,jointMap,joints3,poseMatrices,jointAngles,updateRig,jointSkin};');
const three=require('node:path').resolve(require('node:path').dirname(require.resolve('three')), '..')+'/';
let core=read(three+'build/three.core.min.js'),mod=read(three+'build/three.module.min.js');
// Bake the exact bind weights at build time, keeping the offline viewer responsive.
const table=require('node:child_process').execFileSync(process.execPath,['precompute.mjs'],{encoding:'utf8',maxBuffer:8000000,windowsHide:true});
const webLib=lib.replace('const nail=o.name.match',`
  if(o.name==='Mannequin'){
    const text=atob('${table}'),bytes=Uint8Array.from(text,ch=>ch.charCodeAt(0));
    const values=new Float32Array(bytes.buffer),offsets=new Uint32Array(bytes.buffer);
    for(let k=0;k<weights.length;k+=4)weights[k]=1;
    for(let j=0;j<values.length;j+=6){
      const k=offsets[j];
      for(let i=0;i<4;i++){ids[k+i]=bytes[4*j+4+i];weights[k+i]=values[j+2+i]}
    }
    return o.fingerWeights={ids,weights}
  }
  const nail=o.name.match`);

const code=webLib.replace("import * as T from 'three';","const T=await import(libUrl);")+read('dynamics.mjs')+'\n'+read('weave.mjs')+'\n'+read('fingerpose.mjs')+'\n'+read('physics.mjs')+'\n'+read('film.mjs')+'\n'+read('idle.mjs')+'\n'+read('view.mjs')+'\n'+read('interaction.mjs');
const html=(fs.existsSync('skin.html')?read('skin.html'):'<!doctype html><meta charset="utf-8"><style>body{margin:0;background:radial-gradient(ellipse at 50% 42%,#a69dc0,#423a62);overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>')+`
<!-- Bailong 3D | nanf4679-NAV | https://github.com/nanf4679-NAV/bailong-3d
Model: CC BY 4.0 | https://creativecommons.org/licenses/by/4.0/
${read('../../LICENSE')}
${read(three+'LICENSE')}-->
<script type="module">
const blob=src=>URL.createObjectURL(new Blob([src],{type:"text/javascript"}));
const coreUrl=blob(${JSON.stringify(core)});
const libUrl=blob(${JSON.stringify(mod)}.replaceAll('./three.core.min.js',coreUrl));
${code}
</script>`;
fs.writeFileSync('viewer.html',html);
