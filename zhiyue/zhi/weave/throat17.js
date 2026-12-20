// Sculpt the unbroken line from the underside of the mandible into the
// cervical column. Work in skull space and retain the 48 shared vertices.
function shapeJaw17(pos,neck){
  // Carry the nape into the occipital curve before joining the ring.
  for(let j=0;j<pos.length;j+=3){
    const u=(1-ramp3(-.337,-.132,pos[j+1]))*(1-ramp3(-.116,.028,pos[j+2]));
    pos[j+2]-=.057*u;
  }
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,dx=sin(a),dz=cos(a);
    const weight=[1,.94,.72,.46];
    for(let j=0;j<4;j++){
      const k=3*(neck[i]-48*j),blend=weight[j];
      const depth=[.12,.126,.142,.174][j];
      const width=[.128,.131,.138,.148][j];
      const center=[-.046,-.039,-.022,.009][j];
      const y=[-.399,-.383,-.367,-.351][j]-[.042,.036,.036,.042][j]*dz;
      pos[k]+=blend*(width*dx-pos[k]);
      pos[k+1]+=blend*(y-pos[k+1]);
      pos[k+2]+=blend*(center+depth*dz-pos[k+2]);
    }
  }
}
// Form a tapered neck between the animated collar frame and the atlas.
// The progress coordinate follows the sloping rows around the throat.
function throat17(torso,mat,neck,idx){
  const src=torso.geometry.attributes.position,{ids,weights}=torso.restBinding;
  const pt=V(),off=V(),tmp=V();
  const n=src.count;
  const band=torso.neckFrame17,local=torso.matrixWorld.clone().invert();
  for(let j=0;j<n;j++){
    const x=torso.neutralChart[3*j],y=torso.neutralChart[3*j+1],z=torso.neutralDepth[j];
    if(y<5.79||Math.abs(x)>.225)continue;
    const front=clamp((z-.033)/.143,-1,1);
    const start=5.814-.012*front,apex=6.003-.05445*front;
    let u=clamp((y-start)/(apex-start));
    if(!u)continue;
    const dz=z-(.021+.013*u);
    const phi=Math.atan2(x,dz),a=sin(phi),b=cos(phi);
    const lo=5.837-.014*b;
    const qu=clamp((y-lo)/(apex-lo));
    const radius=.128+.002*(1-qu);
    const h=lo+.118*qu;
    tmp.set(-.044-.063*(h-5.70)+radius*a,h,.016+.079*(h-5.70)+radius*.967*b);
    band(tmp,pt);pt.applyMatrix4(local);
    const high=-.399-.042*b;
    off.set(.128*a,high-(1-qu)*.118,-.046+.12*b).applyMatrix4(mat);
    const follow=ramp3(.02,1.,qu);
    pt.lerp(off,follow);
    const w=ramp3(0.,.33,u);
    tmp.fromBufferAttribute(src,j);pt.lerp(tmp,1-w);
    if(j<48)pt.fromBufferAttribute(idx,neck[j]).applyMatrix4(mat);
    src.setXYZ(j,pt.x,pt.y,pt.z);
    ids.set([jointMap.Neck,jointMap.Head,0,0],4*j);
    const t=j<48?1:follow;
    weights.set([1-t,t,0,0],4*j)
  }
}
