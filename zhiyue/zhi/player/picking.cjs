// The one-pixel ID pass shares the actor's vertex deformer, including cloth and fingertip skinning.
module.exports=function makePick(s,{sub,snip,read,flag}){
 const src=read('../../src/figure/interaction.mjs');
 let hit=src.slice(src.indexOf('const pixel=new'),src.indexOf('function stopAction'));
 if(hit.length<1500||hit.length>9000)throw Error('Picking block not found');
 hit=sub(hit,'function ray(x,y){','function ray(x,y,poseMode=false){');
 hit=sub(hit,'camera.setViewOffset(innerWidth,innerHeight,Math.floor(x),Math.floor(y),1,1);',[
   'pickScene.position.copy(mannequin.position);pickScene.quaternion.copy(mannequin.quaternion);',
   'camera.setViewOffset(innerWidth,innerHeight,Math.floor(x+Lens.ox),Math.floor(y+Lens.oy),1,1);',
   'const clear=renderer.getClearAlpha(),original=renderer.getRenderTarget();renderer.setClearAlpha(0);'
 ].join('\n'));
 hit=sub(hit,'renderer.setRenderTarget(null);camera.clearViewOffset()','renderer.setRenderTarget(original);renderer.setClearAlpha(clear);Lens.offset()');
 hit=sub(hit,'canDrag?armCursor(f,joint,u,point):null','canDrag?{f,joint,u}:null');
 hit=sub(hit,'if(code>=130)return {bodyIndex:code-130};','if(code>=130)return code-130<rigBones.length?{bodyIndex:code-130}:null;');
 if(flag('--unify'))hit=hit.replace(/'#define PART '\+id\+'\\n'\+motionCode/,'motionCode').replace('const uniforms={editRig:', 'const uniforms={PART:{value:id},editRig:');if(!flag('--original-fabric'))hit=hit.replace('cloudModel:companionFrame','silkW,silkLift,legs:skirtLimits,cloudModel:companionFrame');return hit
}
