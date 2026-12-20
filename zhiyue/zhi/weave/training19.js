// A separate tensioned shell. Transfer the surface's armhole weights,
 // form the bridge in the neutral pose, then map it back to the bind.
function training19(body){
  const mesh=body.geometry,points=mesh.attributes.position;
  const chart=body.neutralChart,depth=body.neutralDepth;
  const {ids,weights}=body.restBinding;
  const remap=new Int32Array(points.count).fill(-1);
  const positions=[],patterns=[],indices=[],links=[],mixes=[];
  const p=V(),a=V(),g=new T.Matrix4(),n=V();
  const bell=(d,w)=>Math.exp(-((d/w)**2));
  const S=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  for(let i=0;i<points.count;i++){
     const x=chart[3*i],y=chart[3*i+1],z=depth[i],arm=-chart[3*i+2];
     if(y<4.29||y>5.88||abs(x)>.557||arm>.78)continue;
     const m=g.elements;m.fill(0);
     for(let j=i*4;j<4*i+4;j++){
       const mat=poseMatrices[ids[j]].elements;
       if(weights[j])for(let k=0;k<16;k++)m[k]+=mat[k]*weights[j];
     }
     if(g.determinant()<.06)continue;
     g.multiply(body.matrixWorld);
     p.fromBufferAttribute(points,i).applyMatrix4(g);
     n.set(x*.78,0,z).normalize();
     const h=y-5.174,ax=abs(x);
     const front=S(.032,.208,z)*(1-S(.25,.395,ax));
     const high=bell(h,.237+.078*S(-.091,.102,h));
     const yoke=S(5.56,5.734,y);
     const ridge=.0045*bell(y-4.492,.032)+.0019*bell(y-4.565,.017);
     const ease=.014+.004*S(5.235,5.49,y)+.007*bell(y-5.043,.187)+ridge;
     a.copy(p).addScaledVector(n,ease*(1-yoke*.51));
     // The cross-grain bridges the centre and the lower rib cage.
     const target=.253+(.139-.024*bell(ax,.131))*high-.032*ax*ax-.49*ax*ax*ax*ax-.044*S(5.42,5.58,y);
     const gap=target+profile20(x,y,z)-p.z;
     a.z+=front*.5*(gap+Math.sqrt(gap*gap+.00019))*S(4.76,4.96,y)*(1-S(5.42,5.59,y));
     a.y+=.011*yoke;
     a.applyMatrix4(g.invert());
     remap[i]=positions.length/3;
     positions.push(a.x,a.y,a.z);
     const pattern=S(5.26,5.52,y);
     patterns.push(mix(x,p.x,pattern),mix(y,p.y,pattern),mix(z,p.z,pattern)-.842);
     for(let j=i*4;j<4*i+4;j++){links.push(ids[j]);mixes.push(weights[j])}
  }
  const tri=mesh.index.array;
  for(let i=0;i<tri.length;i+=3){
     const a=remap[tri[i]],b=remap[tri[i+1]],c=remap[tri[i+2]];
     if(a>=0&&b>=0&&c>=0)indices.push(a,b,c);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const panel=new T.Mesh(geo,silk);panel.name='Training_yoke';panel.robe=81;
  // Transfer the same displacement as the underlying point. This keeps
  // the ease and the bridge across the sternum through the full range.
  panel.bustDelta=new Float32Array(positions.length);
  for(let i=0;i<remap.length;i++)if(remap[i]>=0){
     const k=3*i;panel.bustDelta.set(body.bustDelta.subarray(k,k+3),remap[i]*3)
  }
  panel.neutralChart=new Float32Array(patterns);
  panel.restBinding={ids:new Uint16Array(links),weights:new Float32Array(mixes)};
  body.parent.add(panel);panel.updateMatrixWorld(true)
}
