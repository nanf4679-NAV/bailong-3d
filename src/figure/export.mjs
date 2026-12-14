import {T,figure,bindGLB,rigBones} from './sculpt.mjs';

import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';

import {writeFileSync} from 'node:fs';

globalThis.FileReader=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(data=>{this.result=data;this.onloadend?.({target:this})})}};

const seen=new Set(),mats=new Set(),geo=new Set(),counters=new Map();

let tri=0,verts=0,meshes=0;

const zoneMap={Foundation:'Form',Head:'Head',Porcelain:'Face',Iris_L:'Eye_L',Iris_R:'Eye_R',Pearl_horn_L:'Horn_L',Pearl_horn_R:'Horn_R',Silvery_hair:'Fringe',Silver_fall:'Hair_back',Cascades:'Hair_long',Frost_silk:'Bodice',Skirt:'Gown',Lining:'Lining',Steps:'Legs',Cloud_step:'Heels',Hands:'Hands',Silk_sleeve_R:'Arm_R',Silk_sleeve_L:'Arm_L',Drape_R:'Sleeve_R',Drape_L:'Sleeve_L',Moonwing_R:'Wing_R',Moonwing_L:'Wing_L',Pearl_dragon_tail:'Tail',Cloud_spirit:'Spirit',Moonstone_stand:'Base'};

function descend(o,zone='Bailong'){

  zone=o.userData.zone||zoneMap[o.name]||zone;

  if(o.isMesh){

    const part=o.name||o.parent?.name||zone;

    const id=counters.get(zone)||0;counters.set(zone,id+1);

    o.name=zone+'_'+String(id+1).padStart(3,'0')+'_'+part;

    o.userData.part=zone;

    const m=o.material;

    if(!mats.has(m)){

      m.name=zone+'_'+(m.vertexColors?'paint':m.metalness>.32?'silver':m.roughness<.29?'crystal':'satin')+'_'+m.color.getHexString();

      mats.add(m)

    }

    const g=o.geometry;

    if(!geo.has(g)){

      g.name=o.name;

      const n=g.attributes.normal;

      for(let i=0;i<n.count;i++){

        const q=new T.Vector3().fromBufferAttribute(n,i);

        if(q.lengthSq()<1e-12)q.set(0,1,0);else q.normalize();

        n.setXYZ(i,q.x,q.y,q.z)

      }

      for(const [key,a] of Object.entries(g.attributes))if(!a.array.every(Number.isFinite))throw Error(o.name+': invalid '+key);

      if(g.index&&!g.index.array.every(i=>i>=0&&i<g.attributes.position.count))throw Error(o.name+': bad indices');

      geo.add(g)

    }

    meshes++;tri+=(g.index?.count??g.attributes.position.count)/3;verts+=g.attributes.position.count

  }

  for(const child of o.children)descend(child,zone)

}

const baseOnly=process.argv.includes('--form');

if(baseOnly){

  const form=figure.getObjectByName('Foundation'),face=figure.getObjectByName('Porcelain');

  const body=figure.getObjectByName('Figure'),head=face.parent;

  figure.clear().add(body);body.clear().add(head,form);head.clear().add(face);

  const slate=new T.MeshStandardMaterial({color:0xc8d6e4,roughness:.69});

  for(let piece of form.children){piece.material=slate;piece.geometry.deleteAttribute('color')}face.children[0].geometry.deleteAttribute("color");

  for(const o of face.children)if(o.isMesh&&(o===face.children[0]||o.material.color.getHex()===0xffe2da))o.material=slate;
  face.traverse(o=>{if(o.isMesh&&['Lid_fold','Lid_margin','Inner_ear','Ear_fold'].includes(o.name)){o.material=slate;o.geometry.deleteAttribute('color')}});

}

function mark(o,zone){
  zone=zoneMap[o.name]||zone;if(o.isMesh)o.userData.zone=zone;
  for(const child of o.children)mark(child,zone)
}
mark(figure,'Bailong');bindGLB(figure);
writeFileSync(new URL('bindinfo.json',import.meta.url),JSON.stringify(rigBones.map(({name,head,tail,rotation,parent,flex,side})=>({name,head:head.toArray(),tail:tail.toArray(),axis:new T.Vector3(1,0,0).applyQuaternion(rotation).toArray(),parent,flex,side}))));
descend(figure);

figure.scale.setScalar(.25);figure.position.y=baseOnly?-.0256:.02775;figure.updateMatrixWorld(true);

figure.userData.credit='Bailong 3D by nanf4679-NAV, CC BY 4.0, https://github.com/nanf4679-NAV/bailong-3d';
const scene=new T.Scene();scene.name='White Dragon · Pearl';scene.add(figure);

const b=new T.Box3().setFromObject(figure,true);

console.log('Check',meshes,'meshes',geo.size,'geometries',mats.size,'materials',tri,'triangles',verts,'vertices');

console.log('Size in m',b.getSize(new T.Vector3()).toArray());

const data=await new GLTFExporter().register(writer=>({beforeParse(){
 const original=writer.processSkin.bind(writer);
 writer.processSkin=function(o){
   if(!this.json.skins)return original(o);
   this.json.nodes[this.nodeMap.get(o)].skin=0;return 0;
 }
}})).parseAsync(scene,{binary:true,trs:true});

writeFileSync(new URL(baseOnly?'../../outputs/白龙娘-素体.glb':process.argv.includes('--paint')?'paintSource.glb':'../../outputs/白龙娘.glb',import.meta.url),Buffer.from(data));

let j=JSON.parse(Buffer.from(data).toString('utf8',20,20+new DataView(data).getUint32(12,true)));

console.log(j.asset.version,j.skins?.length,j.skins?.[0]?.joints?.length,data.byteLength,j.meshes.length,JSON.stringify(Object.fromEntries(counters)));
