// Follow the quad strips from the common boundary. Height is not a
// suitable skin parameter: each loop is oblique under the jaw.
function neckLoops18(body){
  const tri=body.geometry.index.array,chart=body.neutralChart;
  const edges=new Map();
  function link(a,b){
    if(!edges.has(a))edges.set(a,new Set());
    if(!edges.has(b))edges.set(b,new Set());
    edges.get(a).add(b);edges.get(b).add(a)
  }
  for(let j=0;j<tri.length;j+=6){
    const a=tri[j],b=tri[j+1],c=tri[j+2],d=tri[j+4];
    if(chart[3*a+1]<5.72||Math.abs(chart[3*a])>.36)continue;
    link(a,b);link(b,c);link(c,d);link(d,a)
  }
  const rows=[[]],seen=new Set();
  for(let i=0;i<48;i++){
    const middle=[...edges.get(i)].filter(v=>edges.get((i+1)%48).has(v));
    if(middle.length!==1)throw Error('Unexpected cervical boundary');
    rows[0].push(i,middle[0]);
  }
  for(let i=0;i<16;i++){
    for(const v of rows[i])seen.add(v);
    const row=rows[i].map(j=>{
      const child=[...edges.get(j)].filter(k=>!seen.has(k));
      if(child.length!==1)throw Error('Missing neck strip '+i);
      return child[0]
    });
    if(new Set(row).size!==96)throw Error('Collapsed cervical strip');
    rows.push(row);
  }
  return rows
}
// Anchor both sides of the join to the actual skeletal column. The collar
// end is sampled from the already fitted base, independent of the camera.
function cervical18(torso,face,neck,mat){
  const rows=neckLoops18(torso),g=torso.geometry,body=g.attributes.position;
  const head=face.geometry.attributes.position;
  const inHead=face.matrixWorld.clone().invert(),fromBody=mat.clone().invert();
  const axisBone=rigBones[jointMap.Neck];
  const atlas=axisBone.tail.clone().applyMatrix4(inHead);
  const axis=atlas.clone().sub(axisBone.head.clone().applyMatrix4(inHead));
  axis.multiplyScalar(1/axis.y);
  const lower=rows[16].map(j=>V().fromBufferAttribute(body,j).applyMatrix4(fromBody));
  const root=lower.reduce((sum,p)=>sum.add(p),V()).multiplyScalar(1/96);
  const top=neck.map(j=>V().fromBufferAttribute(head,j));
  const old=top.reduce((sum,p)=>sum.add(p),V()).multiplyScalar(1/48);
  const goal=atlas.clone().addScaledVector(axis,old.y-atlas.y);
  const delta=goal.clone().sub(old);
  // Spread the translation into the occiput and underside of the jaw,
  // leaving the cheeks, expression loops and actual chin point alone.
  const ids=new Uint16Array(head.count*4),weights=new Float32Array(head.count*4);
  const scratch=V(),p=V(),rings=new Map();
  for(let j=0;j<4;j++)for(const id of neck)rings.set(id-48*j,j);
  const bind=(binding,j,k)=>{
    binding.ids.set([jointMap.Neck,jointMap.Head,0,0],4*j);
    binding.weights.set([1-k,k,0,0],4*j)
  };
  const skin=face.restBinding={ids,weights};
  const lastNormal=face.geometry.attributes.normal;
  const preserve=lastNormal.array.slice(),motion=new Float32Array(head.count);
  for(let i=0;i<head.count;i++){
    p.fromBufferAttribute(head,i);
    const row=rings.get(i);
    const fall=(1-ramp3(.101,.292,p.z))*(1-ramp3(.144,.26,abs(p.x)))*(1-ramp3(-.364,-.205,p.y));
    const f=row===undefined?fall:[1,.992,.96,.89][row];
    motion[i]=f;
    p.addScaledVector(delta,f);
    head.setXYZ(i,p.x,p.y,p.z);
    bind(skin,i,row===undefined?1:[.34,.508,.725,.895][row]);
  }
  fairJaw19(head,neck);
  face.geometry.computeVertexNormals();
  for(let i=0;i<head.count;i++){
    scratch.fromArray(preserve,i*3).lerp(p.fromBufferAttribute(lastNormal,i),motion[i]).normalize();
    lastNormal.setXYZ(i,scratch.x,scratch.y,scratch.z);
  }
  // Keep a near-elliptical section through the twist. Interpolating the two
  // endpoint positions directly would shorten both radii in the middle.
  const heights=[0,.064,.128,.194,.26,.331,.402,.475,.55,.629,.708,.753,.796,.84,.886,.94,1];
  for(let k=0;k<16;k++){
    const t=heights[k],s=1-t;
    const anchor=goal.clone().lerp(root,t);
    for(let i=0;i<96;i++){
      const v=rows[k][i],a=i*Math.PI/48;
      const dx=.128*sin(a),dz=.12*cos(a);
      const l=lower[i];
      const bottomX=l.x-root.x,bottomZ=l.z-root.z;
      const angle=Math.atan2(dx*bottomZ-dz*bottomX,dx*bottomX+dz*bottomZ)*t;
      const r=mix(Math.hypot(dx,dz),Math.hypot(bottomX,bottomZ),t)-.0028*4*s*t;
      const scale=r/Math.hypot(dx,dz);
      p.set((dx*cos(angle)-dz*sin(angle))*scale,mix(-.042*cos(a),l.y-root.y,t),(dx*sin(angle)+dz*cos(angle))*scale);
      p.add(anchor);
      if(!k&&!(i%2))p.fromBufferAttribute(head,neck[i/2]);
      p.applyMatrix4(mat);
      body.setXYZ(v,p.x,p.y,p.z);
      const w=.34*s*s+.02*t;
      bind(torso.restBinding,v,w);
    }
  }
  return rows
}
function weldNormals18(torso,face,neck,rows,mat){
  const bodyN=torso.geometry.attributes.normal,faceN=face.geometry.attributes.normal;
  const q=V(),p=V(),inv=mat.clone().invert();
  for(let k=0;k<48;k++){
    p.fromBufferAttribute(faceN,neck[k]).transformDirection(mat);
    p.add(q.fromBufferAttribute(bodyN,k)).normalize();
    bodyN.setXYZ(k,p.x,p.y,p.z);p.transformDirection(inv);
    faceN.setXYZ(neck[k],p.x,p.y,p.z)
  }
  for(let k=0;k<48;k++){
    p.fromBufferAttribute(bodyN,k).add(q.fromBufferAttribute(bodyN,(k+1)%48)).normalize();
    bodyN.setXYZ(rows[0][k*2+1],p.x,p.y,p.z)
  }
}
