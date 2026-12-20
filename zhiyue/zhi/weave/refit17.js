// A one-time relaxation of the deltoid patch in the A pose. The folded
// rest frame is unsuitable for smoothing or computing normals on this seam.
function refineCaps17(torso,pose){
  const ga=torso.geometry,{position:ps,normal:ns}=ga.attributes,idx=ga.index.array;
  const {ids,weights}=torso.restBinding,chart=torso.neutralChart;
  const members=new Int32Array(ps.count).fill(-1),sel=[],toWorld=torso.matrixWorld;
  const ease=(lo,hi,t)=>{const u=clamp((t-lo)/(hi-lo));return u*u*(3-2*u)};
  for(let i=0;i<ps.count;i++){
    const x=abs(chart[3*i]),y=chart[3*i+1];if(y<5.163||x<.12||x>.84||y>5.909)continue;
    const mask=ease(.133,.229,x)*ease(5.18,5.37,y)*(1-ease(.667,.806,x))*(1-ease(5.821,5.894,y));
    if(!mask)continue;
    const back=new T.Matrix4(),d=back.elements;d.fill(0);
    for(let j=4*i;j<4*i+4;j++){
       if(!weights[j])continue;
       const a=pose[ids[j]].elements;
       for(let k=0;k<16;k++)d[k]+=a[k]*weights[j]
    }
    back.multiply(toWorld);
    const p=V().fromBufferAttribute(ps,i).applyMatrix4(back);
    members[i]=sel.length;
    sel.push({i,p,mask,n:V(),mean:V(),adj:[],back})
  }
  const faces=[];
  for(let i=0;i<idx.length;i+=3){
    const a=members[idx[i]],b=members[idx[i+1]],c=members[idx[i+2]];
    if(a<0||b<0||c<0)continue;
    const A=sel[a],B=sel[b],C=sel[c];
    A.adj.push(B);B.adj.push(C);C.adj.push(A);
    faces.push(A,B,C)
  }
  const u=V(),v=V();
  for(let it=0;it<12;it++){
    for(const {p,adj,mean} of sel){
       mean.setScalar(0);for(const b of adj)mean.add(b.p);
       if(adj.length)mean.multiplyScalar(1/adj.length);else mean.copy(p)
    }
    for(const a of sel)a.p.lerp(a.mean,.51*a.mask)
  }
  for(let j=0;j<faces.length;j+=3){
    const a=faces[j],b=faces[j+1],c=faces[j+2];
    u.subVectors(b.p,a.p).cross(v.subVectors(c.p,a.p));
    a.n.add(u);b.n.add(u);c.n.add(u)
  }
  const normal=new T.Matrix3();
  for(const a of sel){
    if(a.n.lengthSq()<1e-19||a.back.determinant()<.13)continue;
    normal.setFromMatrix4(a.back).transpose();
    v.fromBufferAttribute(ns,a.i).lerp(a.n.applyMatrix3(normal).normalize(),a.mask).normalize();
    ns.setXYZ(a.i,v.x,v.y,v.z);
    const p=a.p.applyMatrix4(a.back.invert());ps.setXYZ(a.i,p.x,p.y,p.z)
  }
}
