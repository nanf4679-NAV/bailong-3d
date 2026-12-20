// Pose the unclothed form first. Section samples use the body's four
// weights, independent of outfit and independent of the cloth solver.
// A low-resolution convex envelope is only the collision proxy. The
// visible body keeps its original sculpt, hands and face.
const bodyHull=(()=>{
 const N=24,H=74,minY=3.02,dy=.039;
 const pixels=new Float32Array(H*N*4);
 const tex=new T.DataTexture(pixels,N,H,T.RGBAFormat,T.FloatType);
 tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
 values.wHull={value:tex};
 const vx=Array.from({length:N},(_,i)=>sin(TAU*i/N));
 const vz=Array.from({length:N},(_,i)=>cos(TAU*i/N));
 const points=[],support=new Float32Array(H*N),ring=new Float32Array(H*N);
 let skin=null,delta=null;
 function capture(o,pos,binding){
    skin=binding;delta=o.bustDelta;points.length=0;
    const a=o.neutralChart;
    // Keep shoulder roots, never fingers or the free arm crossing the torso.
    for(let i=0;i<a.length/3;i++){
       const x=abs(a[3*i]),y=a[3*i+1];
       if(y<2.86||y>5.88||a[3*i+2]<-.285||x>.637||
           y>5.43&&x>.416-.38*(y-5.43))continue;
       points.push({j:i*4,x:pos[3*i],y:pos[3*i+1],z:pos[3*i+2]})
    }
 }
 function update(){
    if(!skin||values.clay.value)return;
    const {ids,weights}=skin;
    const gain=Shape21.factor;
    support.fill(-20);
    for(let k=0;k<points.length;k++){
       const point=points[k],j=point.j,u=j*3/4;
       const x=point.x+gain*delta[u],y=point.y+gain*delta[u+1],z=point.z+gain*delta[u+2];
       let X=0,Y=0,Z=0;
       for(let i=j;i<j+4;i++){
          const w=weights[i];if(w<1e-6)continue;
          const id=ids[i],m=(id===44||id===52?values.wSwing17.value[id===52?1:0]:poseMatrices[id]).elements;
          X+=w*(m[0]*x+m[4]*y+m[8]*z+m[12]);
          Y+=w*(m[1]*x+m[5]*y+m[9]*z+m[13]);
          Z+=w*(m[2]*x+m[6]*y+m[10]*z+m[14])
       }
       const r=round((Y-minY)/dy);
       if(r<0||r>=H)continue;
       for(let i=0,d=r*N;i<N;i++){
          const p=X*vx[i]+Z*vz[i];if(p>support[d+i])support[d+i]=p
       }
    }
    // Smooth only one ring above and below, then bound the polygon with
    // a small allowance for motion of the compliant skin.
    for(let r=0;r<H;r++)for(let i=0;i<N;i++){
       const d=r*N+i,v=support[d],a=support[d-N]??v,b=support[d+N]??v;
       ring[d]=v< -10?(a>-10&&b>-10?.5*(a+b):v):.56*v+.22*((a< -10?v:a)+(b< -10?v:b))
    }
    for(let r=0;r<H;r++){
       const d=r*N,cx=.5*(ring[d+6]-ring[d+18]),cz=.5*(ring[d]-ring[d+12]);
       for(let i=0;i<N;i++){
          const o=4*(d+i);let extent=1.13;
          for(let a=-5;a<=5;a++){
             const u=(i+a+N)%N;
             extent=min(extent,(ring[d+u]-cx*vx[u]-cz*vz[u])/vz[abs(a)])
          }
          pixels[o]=cx;pixels[o+1]=cz;pixels[o+2]=max(0,extent);
          pixels[o+3]=ring[d]<-10?0:1
       }
    }
    tex.needsUpdate=true
 }
 // Same radial section as clearBody in shell.glsl, for CPU anchors.
 function clear(p,ease){
    if(p.y<3.05||p.y>5.785)return;
    const y=clamp((p.y-minY)/dy,0,H-1.001),r=Math.floor(y),b=4*N*r,t=y-r;
    const x=p.x-mix(pixels[b],pixels[b+4*N],t),z=p.z-mix(pixels[b+1],pixels[b+4*N+1],t);
    const radius=Math.hypot(x,z),u=((Math.atan2(x,z)/TAU+1)%1)*N,i=Math.floor(u);
    const l=b+4*i+2,k=b+4*((i+1)%N)+2;
    const boundary=mix(mix(pixels[l],pixels[l+4*N],t),mix(pixels[k],pixels[k+4*N],t),u-i);
    const d=boundary+ease-radius;
    const scale=.5*(d+Math.sqrt(d*d+.00032))*grad(3.05,3.48,p.y)*(1-grad(5.53,5.785,p.y))*mix(pixels[b+3],pixels[b+4*N+3],t)/max(.06,radius);
    p.x+=x*scale;p.z+=z*scale
 }
 return {capture,update,clear}
})();
