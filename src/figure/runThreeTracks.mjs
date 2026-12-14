import {AnimationMixer,Vector3} from 'three';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const raw=fs.readFileSync('../../outputs/白龙娘-待机.glb');

import {Object3D,AnimationClip,QuaternionKeyframeTrack,VectorKeyframeTrack,NumberKeyframeTrack,PropertyBinding} from 'three';
const jsonLength=raw.readUInt32LE(12),g=JSON.parse(raw.subarray(20,20+jsonLength).toString('utf8'));
const attr=i=>{
 const a=g.accessors[i],v=g.bufferViews[a.bufferView];assert.equal(a.componentType,5126);
 return new Float32Array(raw.buffer,raw.byteOffset+28+jsonLength+(v.byteOffset||0)+(a.byteOffset||0),a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type]));
};
const root=new Object3D();
const objs=g.nodes.map(n=>{
 const o=new Object3D();o.name=PropertyBinding.sanitizeNodeName(n.name);
 if(n.translation)o.position.fromArray(n.translation);
 if(n.scale)o.scale.fromArray(n.scale);
 if(n.rotation)o.quaternion.fromArray(n.rotation);
 if(n.mesh!=null){o.meshIndex=n.mesh;const m=g.meshes[n.mesh];if(m.weights)o.morphTargetInfluences=m.weights.slice()}
 return o;
});
g.nodes.forEach((n,i)=>{for(const j of n.children||[])objs[i].add(objs[j])});
for(const i of g.scenes[g.scene].nodes)root.add(objs[i]);
const animation=g.animations[0];
const tracks=animation.channels.map(ch=>{
 const k=ch.target.path,s=animation.samplers[ch.sampler],o=objs[ch.target.node];
 const [klass,prop]=({rotation:[QuaternionKeyframeTrack,'quaternion'],translation:[VectorKeyframeTrack,'position'],weights:[NumberKeyframeTrack,'morphTargetInfluences']})[k];
 return new klass(o.uuid+'.'+prop,attr(s.input),attr(s.output));
});
const gltf={scene:root,animations:[new AnimationClip(animation.name,-1,tracks)]};
const clip=gltf.animations[0],mix=new AnimationMixer(root);
assert.equal(gltf.animations.length,1);assert.equal(clip.duration,36);assert.equal(clip.tracks.length,581);
const all=[];root.traverse(o=>{if(o.meshIndex!=null)all.push(o)});
assert.equal(all.length,1835);assert.equal(all.filter(x=>x.morphTargetInfluences).length,534);
const act=mix.clipAction(clip).play();
const bone=n=>objs[g.skins[0].joints[n==='Head'?38:41]].getWorldPosition(new Vector3());
const look=all.find(m=>m.name.startsWith('Eye_L_002_')),lid=all.find(m=>m.name.startsWith('Eye_L_007_'));
const data=[];
for(const t of [0,2.83,3.93,5,11.8,20.9,23,30,36]){
 mix.setTime(t);root.updateMatrixWorld(true);
 const head=bone('Head'),foot=bone('FootR'),puff=all.find(m=>m.name.startsWith('Spirit_001_')).localToWorld(new Vector3(1.606,6.016,.60));
 data.push({head,foot,puff,look:look.morphTargetInfluences[0],lid:lid.morphTargetInfluences[1]});
 for(const obj of all)if(obj.morphTargetInfluences)assert.ok(obj.morphTargetInfluences.every(Number.isFinite));
}
assert.ok(data[1].look>.99&&data[7].lid>.99);
assert.ok(data[2].puff.y>data[3].puff.y+.06);
assert.ok(data.every(s=>s.foot.distanceTo(data[0].foot)<1e-6));
assert.ok(data[7].head.distanceTo(data[0].head)>.01);
assert.ok(data.at(-1).head.distanceTo(data[0].head)<1e-6);
console.log('Three.js playback OK',clip.name,clip.duration,clip.tracks.length,all.length,'meshes, pupil, lids, feet and puff verified');
