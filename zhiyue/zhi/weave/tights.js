// Extract the connected lower-body surface up to the sash. Keep the
// original four joint weights, including foot and toe joints. No rings
// are welded at the knee: the mesh is continuous through both legs.
function fittedTights(source,o,pos,idx,skin,jeans=false){
  const count=pos.length/3,parent=Int32Array.from({length:count},(_,i)=>i);
  function root(i){while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i]}return i}
  const faces=[];
  for(let i=0;i<idx.length;i+=3){
     const a=idx[i],b=idx[i+1],d=idx[i+2];
     if(Math.max(pos[3*a+1],pos[3*b+1],pos[3*d+1])>(jeans?4.638:4.052))continue;
     faces.push(a,b,d);parent[root(b)]=root(a);parent[root(d)]=root(a)
  }
  const feet=new Set();
  for(let k=0;k<count;k++)if(pos[k*3+1]<.32)feet.add(root(k));
  const normal=o.geometry.attributes.normal,m=new T.Matrix3().getNormalMatrix(o.matrixWorld);
  const r=V(),ind=[],xyz=[],hip=[],chart=[],weights=[],ids=[],remap=new Map();
  let top=0,bottom=8;
  function vertex(i){
     if(remap.has(i))return remap.get(i);
     const index=xyz.length/3;remap.set(i,index);
     const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2];
     top=max(top,y);bottom=min(bottom,y);
     const side=x>0?1:0,centres=skins[side].centers;
     const v=(2.86-y)/2.5,k=clamp(v*skins[side].N,0,skins[side].N),a=centres[Math.floor(k)],b=centres[Math.ceil(k)];
     const tx=mix(a.x,b.x,k%1),tz=mix(a.z,b.z,k%1);
     const theta=Math.atan2(x-tx,z-tz);
     chart.push((1+theta/TAU)%1,v,8+side);
     if(jeans)hip.push(o.neutralChart[3*i],o.neutralChart[3*i+1],z);
     const gap=.0068+.0024*exp(-((y-1.93)**2)/.083)-.0034*(1-grad(.21,.362,y));
     r.fromBufferAttribute(normal,i).applyMatrix3(m).normalize();
     xyz.push(x+gap*r.x,y+gap*r.y,z+gap*r.z);
     for(let f=0;f<4;f++){ids.push(skin.ids[4*i+f]);weights.push(skin.weights[4*i+f])}
     return index
  }
  for(let i=0;i<faces.length;i+=3)if(feet.has(root(faces[i])))
     ind.push(vertex(faces[i]),vertex(faces[i+1]),vertex(faces[i+2]));
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.BufferAttribute(new Float32Array(xyz),3));
  geom.setIndex(ind);geom.computeVertexNormals();
  const item=new T.Mesh(geom,silk);item.name='Moon_tights';
  item.chart=new Float32Array(chart);
  item.restBinding={ids:new Uint16Array(ids),weights:new Float32Array(weights)};
  if(jeans){item.hip=new Float32Array(hip);denim(source,item);return}
  source.add(item);fittedTights(source,o,pos,idx,skin,true);daySleeves(source);armFacing(source);armFacing(source,true);
  issues.push({tights:ind.length/3,vertices:xyz.length/3,top,bottom,connected:feet.size})
}
