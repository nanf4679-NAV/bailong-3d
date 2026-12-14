function detailHands(p,base){
  const geo=base.geometry,xyz=geo.attributes.position;
  const paint=new Float32Array(xyz.count*3).fill(1),pos=V();
  for(const [side,h] of handHints.entries()){
    for(let i=0;i<xyz.count;i++){
      pos.fromBufferAttribute(xyz,i).multiplyScalar(1000);
      if(pos.y<5250||pos.z<245||(side?pos.x<1090:pos.x>=-215))continue;
      let blush=0;
      for(const [[x,y,z],r,a] of h.joints){
        const d=(pos.x-x)**2+(pos.y-y)**2+(pos.z-z)**2;
        blush+=a*exp(-d/(1.63*r*r))
      }
      paint[i*3+1]=1-.929*blush;paint[i*3+2]=1-.591*blush;
    }
  }
  base.material=skin.clone();base.material.vertexColors=true;
  geo.setAttribute('color',new T.BufferAttribute(paint,3));
  for(const [s,h] of handHints.entries())for(const [digit,[d,t,r,normal,heights]] of h.digits.entries()){
    const end=V(...t),axis=end.clone().sub(V(...d)).normalize();
    const wide=V(...normal).cross(axis).normalize(),up=axis.clone().cross(wide).normalize();
    const nail=surf(p,mat(0xffffff,.29,.025),20,23,(u,v)=>{
      const a=u*2-1,k=a*a;
      const D=mix(-1.237+.234*k,.427-.236*k,v);
      const W=a*(.458+.019*sin(PI*v)-.078*pow(v,4)-.092*pow(1-v,4));
      const cuticle=heights[round(23*v)*21+round(20*u)]/4096;
      const height=cuticle+.048+.021*(1-k)-.084*pow(k,4)-.089*pow(1-v,12)-.108*pow(v,17);
      const point=end.clone().addScaledVector(axis,r*D).addScaledVector(wide,W*r).addScaledVector(up,height*r).multiplyScalar(.001);
      const pink=fade(0xe6a39f,0xffdfd9,.24+.59*v+.11*cos(PI*a));
      pink.lerp(C(0xfff4ec),.79*clamp((v-.788-.023*k)*17));
      return [...point.toArray(),pink]
    },{both:true});
    nail.name=(s?'L':'R')+['_Thumb','_Index','_Middle','_Ring','_Little'][digit]+'_nail'
  }
}
