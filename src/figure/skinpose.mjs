// Dual-quaternion skinning is restricted to the weighted vertices. It preserves the
// volume at a curved knuckle, while one-bone spans and fingernails move as rigid pieces.
const digitMeshes=[],handDQ=rigBones.map(()=>[0,0,0,1,0,0,0,0]);
function bindDisplay(display,links){
  if(!links.length)return;
  const {position,normal}=display.geometry.attributes;
  const perFinger=Array.from({length:10},()=>[]);
  for(const {offset,ids,weights} of links)for(let i=0;i<ids.length;i+=4){
    let mask=0;
    for(let j=0;j<4;j++){
      const b=rigBones[ids[i+j]];
      if(b.flex&&weights[i+j]>0)mask|=1<<b.digit;
    }
    if(!mask)continue;
    const record={v:offset+(i>>2),ids,weights,i};
    for(let j=0;j<10;j++)if(mask>>j&1)perFinger[j].push(record);
  }
  digitMeshes.push({display,perFinger,position,normal,rest:position.array.slice(),normals:normal.array.slice()});
}
function moveFinger(f,angles){
  f.angles=angles.slice();
  fingerFK(f,angles,f.current,f.rot);
  for(let j=0;j<3;j++){
    const q=f.rot[j],d=handDQ[f.first+j],off=f.bind[j].clone().applyQuaternion(q).negate().add(f.current[j]);
    const t=new T.Quaternion(off.x/2,off.y/2,off.z/2,0).multiply(q);
    q.toArray(d,0);t.toArray(d,4);
  }
  const tmp=V(),rotation=Q(),dual=Q();
  for(const {perFinger,position,normal,rest,normals} of digitMeshes){
    let items=perFinger[f.id];if(!items.length)continue;
    let lo=Infinity,hi=0;
    for(const {v,ids,weights,i} of items){
      let x=0,y=0,z=0,w=0,s=0,t=0,u=0,h=0;
      for(let j=0;j<4;j++){
        let a=weights[i+j];if(a<=0)break;
        const b=handDQ[ids[i+j]];
        if(b[0]*x+b[1]*y+b[2]*z+b[3]*w<0)a=-a;
        x+=b[0]*a;y+=b[1]*a;z+=b[2]*a;w+=b[3]*a;
        s+=b[4]*a;t+=b[5]*a;u+=b[6]*a;h+=b[7]*a
      }
      const r=1/sqrt(x*x+y*y+z*z+w*w);
      rotation.set(x*r,y*r,z*r,w*r);
      dual.set(2*s*r,2*t*r,2*u*r,2*h*r).multiply(rotation.conjugate());
      rotation.conjugate();
      tmp.fromArray(rest,3*v).applyQuaternion(rotation);
      position.setXYZ(v,tmp.x+dual.x,tmp.y+dual.y,tmp.z+dual.z);
      tmp.fromArray(normals,3*v).applyQuaternion(rotation);normal.setXYZ(v,tmp.x,tmp.y,tmp.z);
      lo=min(lo,v);hi=max(hi,v)
    }
    for(const a of [position,normal]){a.addUpdateRange(3*lo,3*(hi-lo+1));a.needsUpdate=true}
  }
}
