// Optional. Prebuilt kernel is base64-embedded in the source kit.
const path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const compiler=process.argv[2]||'zig';
const base=path.join(__dirname,'shuttle');
const out=base+'.wasm';
execFileSync(compiler,['cc','-target','wasm32-freestanding','-ffast-math','-fno-builtin','-O3','-fno-stack-protector','-nostdlib','-Wl,--no-entry','-Wl,--strip-all','-Wl,--export-memory','-o',out,base+'.c'],{stdio:'inherit'});
const bytes=fs.readFileSync(out), mod=new WebAssembly.Module(bytes);
const api=new WebAssembly.Instance(mod).exports;
if(!api.solve||!api.start||api.memory.buffer.byteLength-api.start()<4194304)throw Error('kernel not exported');
fs.writeFileSync(base+'.b64',bytes.toString('base64'));
console.log(bytes.byteLength+' bytes, no imports. Heap='+api.start()+' / '+api.memory.buffer.byteLength)
