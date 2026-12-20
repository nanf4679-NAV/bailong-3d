
// The sculpt started in a folded pose. Rebuild the fused section between
// the two metal bands in the current rest frame, before GPU batching.
(()=>{
 const body=figure.getObjectByName('Mannequin'),g=body.geometry;
 const {ids,weights}=body.restBinding,points=g.attributes.position,index=g.index.array;
 const dead=new Uint8Array(points.count),p=V(),q=V();
 const out={};
 for(const side of ['.R','.L']){
  const u=jointMap['UpperArm'+side],f=jointMap['Forearm'+side];
  const a=rigBones[u].head,b=rigBones[f].head,c=rigBones[f].tail;
  const up=new T.Line3(a,b),lo=new T.Line3(b,c);
  const cut=side==='.R'?.345:.389;
  let count=0;
  for(let i=0;i<points.count;i++){
   let pu=0,pf=0;
   for(let j=4*i;j<4*i+4;j++){
    if(ids[j]===u)pu+=weights[j];
    if(ids[j]===f)pf+=weights[j];
   }
   if(pu+pf<.55)continue;
   p.fromBufferAttribute(points,i).applyMatrix4(body.matrixWorld);
   let tu=up.closestPointToPointParameter(p,false),tl=lo.closestPointToPointParameter(p,false);
   if((pu>=pf?tu>cut:tl<.765)||(pu>.12&&pf>.12&&tu>cut+.025)){
     dead[i]=1;count++
   }
  }
  const pos=[],idx=[],bi=[],bw=[],col=[],n=32;
  function shaft(A,B,bone,profile,startCap,endCap){
   const axis=B.clone().sub(A),len=axis.length();axis.normalize();
   const right=axis.clone().cross(V(0,0,1)).normalize();
   const front=axis.clone().cross(right).normalize();
   const start=pos.length/3;
   const rings=[];
   if(startCap)for(let k=0;k<12;k++){
     const t=(k-12)/12*Math.PI/2;
     rings.push([.101*Math.sin(t)/len,.101*Math.cos(t)+.00001])
   }
   const curve=new T.CatmullRomCurve3(profile.map(([x,y])=>V(x,y,0)),false,'catmullrom',.42);
   for(let i=0;i<=36;i++){
     const v=curve.getPoint(i/36);rings.push([v.x,v.y])
   }
   if(endCap)for(let k=1;k<=12;k++){
     const t=k/12*Math.PI/2;
     rings.push([1+.102*Math.sin(t)/len,.102*Math.cos(t)+.00001])
   }
   for(let j=0;j<rings.length;j++){
    const [t,r]=rings[j];
    const stain=Math.exp(-Math.pow((bone===u?(1-t):t)*len/.18,2));
    for(let k=0;k<n;k++){
     const angle=k*Math.PI*2/n;
     const x=Math.cos(angle),y=Math.sin(angle);
     const at=A.clone().lerp(B,t).addScaledVector(right,r*x).addScaledVector(front,r*y*(1-.037*(1-stain)));
     pos.push(...at.toArray());
     col.push(1,.992-.056*stain,.986-.042*stain);
     bi.push(bone,0,0,0);bw.push(1,0,0,0);
     if(j){const i=start+(j-1)*n+k,d=start+(j-1)*n+(k+1)%n;idx.push(i,d,i+n,d,d+n,i+n)}
    }
   }
  }
  shaft(a,b,u,[[cut-.05,.126],[cut-.012,.136],[.443,.131],[.537,.123],[.675,.112],[.819,.105],[.916,.1014],[1,.102]],false,true);
  shaft(b,c,f,[[0,.101],[.106,.104],[.234,.111],[.322,.1105],[.44,.103],[.588,.091],[.71,.078],[.806,.068],[.844,.059]],true,false);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();
  const arm=mesh(body.parent,geo,skin);arm.name='Arm_retopo'+side;
  arm.restBinding={ids:new Uint16Array(bi),weights:new Float32Array(bw)};
  out[side]={count,n:pos.length/3,u,f,arm:[a.toArray(),b.toArray(),c.toArray()]};
 }
 const tri=[];
 for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2];
   if(dead[a]+dead[b]+dead[c]<2)tri.push(a,b,c)
 }
 g.setIndex(tri);figure.updateMatrixWorld(true);
 if(typeof window!=='undefined')window.__armQA={out,old:index.length,new:tri.length};
})();
