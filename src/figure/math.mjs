const {min,max,abs,pow,exp,round}=Math, clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const C=c=>new T.Color(c);
const fade=(a,b,t)=>C(a).lerp(C(b),clamp(t));
const tone=(a,t)=>C(a).multiplyScalar(t);
const bell=(x,y=0)=>exp(-x*x-y*y);
const white=0xfffafa, pearl=0xfffaff, lilac=0xc6bae5, ink=0x362640,iris=0x8b78c8,shadow=0x8175a2;
const skin=mat(0xffe2da,.71),silk=mat(0xfbf8ff,.43,.035), moon=mat(0xe6e0ff,.35,.1);
const silver=mat(0xc5c6df,.251,.53),silverHi=mat(0xfffaff,.22,.41),metalDark=mat(0x665c86,.29,.51),purple=mat(0x726396,.41,.24);
const amethyst=mat(0x9183e4,.18,.31),opal=mat(0xd7faff,.17,.22);
function interpolate(rows,t){
  const n=rows.length-1, ix=clamp(t)*n, j=min(n-1,Math.floor(ix)),u=ix-j;
  return rows[j].map((b,i)=>{
    let a=rows[max(0,j-1)][i],c=rows[j+1][i],d=rows[min(n,j+2)][i];
    return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
  })
}
const colors=new Map();
function surf(p,m,U,VV,fn,{rev=false,loop=false,caps=false,both=false}={}){
  const vertices=[],indices=[],vcols=[],L=loop?U:U+1;
  const tri=(a,b,c)=>rev?indices.push(a,c,b):indices.push(a,b,c);
  for(let i=0;i<=VV;i++)for(let j=0;j<L;j++){
    let a=i*L+j,b=i*L+(j+1)%L;
    const [x,y,z,rgb]=fn(j/U,i/VV);
    vertices.push(x,y,z);
    if(rgb)vcols.push(...(rgb.isColor?rgb:C(rgb)).toArray());
    if(i<VV&&j<U){tri(a,b,a+L);tri(a+L,b,b+L)}
  }
  if(loop&&caps)for(let i=1;i<L-1;i++){
    const n=L*VV;tri(0,i+1,i);tri(n,n+i,n+i+1)
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
  geo.computeVertexNormals();
  m=mat(m);
  if(vcols.length||both){
    const key=m.uuid+!!vcols.length+both;
    if(!colors.has(key)){
      const copy=m.clone();copy.vertexColors=!!vcols.length;
      if(both)copy.side=T.DoubleSide;
      colors.set(key,copy)
    }
    m=colors.get(key)
  }
  if(vcols.length)geo.setAttribute('color',new T.Float32BufferAttribute(vcols,3));
  return mesh(p,geo,m)
}
function lathe(p,m,rows,detail=48,steps=4,tweak){
  const r=rows.map(([y,x,z,w,f,b])=>[y,x,z,w,f,b??f]);
  return surf(p,m,detail,(r.length-1)*steps,(u,v)=>{
    const [y,x,z,w,f,b]=interpolate(r,v),a=TAU*u,s=sin(a),c=cos(a),q=[x+s*w,y,z+(c>=0?f:b)*c];
    return tweak?tweak(q,a,v):q
  },{loop:true,caps:true})
}
function strand(p,m,rows,N=16,steps=5,tint,ref=[0,0,1]){
  const r=rows.map(([x,y,z,w,d,tw])=>[x,y,z,w,d??w,tw??0]);
  let frame,old=-1;
  function at(t){
    const [x,y,z,w,d,tw]=interpolate(r,t);
    const dir=V(...interpolate(r,t+.00012).slice(0,3)).sub(V(...interpolate(r,t-.00012).slice(0,3))).normalize();
    const right=V(...ref).cross(dir).normalize().applyAxisAngle(dir,tw);
    const front=dir.clone().cross(right).normalize();
    return {o:V(x,y,z),right,front,w:max(.00006,w),d:max(.00006,d)}
  }
  function point(a,v){
    if(v!==old){old=v;frame=at(v)}
    const {o,right,front,w,d}=frame;
    return o.clone().addScaledVector(right,w*sin(a)).addScaledVector(front,d*cos(a)).toArray()
  }
  const obj=surf(p,m,N,(rows.length-1)*steps,(u,v)=>{
    const a=u*TAU,q=point(a,v);
    if(tint)q.push(tint(v,sin(a),cos(a),q,a));
    return q
  },{loop:true,rev:true,caps:true});
  obj.frames=(rows.length-1)*steps;obj.radial=N;obj.frame=at;obj.point=point;return obj
}
function stroke(p,m,pts,r,N=8){
  return strand(p,m,pts.map((a,i)=>[...a,r*(.06+.94*pow(Math.max(0,sin(PI*i/(pts.length-1))),.55))]),N,4)
}
function trim(p,m,fn,r,n=36,loop=false){
  return path(p,m,Array.from({length:n+(loop?0:1)},(_,i)=>fn(i/n).slice(0,3)),r,7,n*2,loop)
}
function line(p,m,points,r=.01,n=8){return path(p,m,points,r,n)}
// Rose cut on a kite-shaped girdle. Hard normals preserve the facet planes in the offline viewer and GLB.
function jewel(p,x,y,z,w,h,d=w*.65,m=amethyst){
 if(w<.013||h<.012||m===silverHi||m===silver){
   const a=mesh(p,new T.OctahedronGeometry(1,0),m,x,y,z);a.scale.set(w,h,d);return a
 }
 const g=new T.BufferGeometry(),pos=[],cols=[],idx=[];
 const contour=(a,r,Z)=>{
   let q=pow(abs(cos(a)),.75)+pow(abs(sin(a)),.75);
   let rad=r/pow(q,.71);
   return [rad*cos(a),rad*sin(a),Z]
 };
 const ice=m===opal,pale=m!==amethyst;
 const dark=ice?0x426f9b:pale?0x766892:0x453169;
 const high=ice?0xadfaf7:pale?0xefe7ff:0xc4aeff;
 function tri(a,b,c,i,t){
   const base=pos.length/3,seed=i*15.16+t*21;
   const gain=.56+.258*sin(seed)+.172*cos(12.16*i)+.1*a[1];
   const color=fade(dark,high,gain);
   const flash=clamp(.79*sin(i*8.7-2*t)+.196+t*.063);
   for(const [k,P] of [a,b,c].entries()){
     const col=color.clone().lerp(C(0xf5fbff),flash*(k===0?.86:k===1?.14:.41));
     pos.push(...P);cols.push(...col.toArray())
   }
   idx.push(base,base+1,base+2)
 }
 const n=12;
 for(let i=0;i<n;i++){
   const a=i*TAU/n,b=(i+1)*TAU/n;
   const A=contour(a,1,.014),B=contour(b,1,.014),D=contour(a,.65,.672),E=contour(b,.65,.672);
   const F=contour((a+b)*.5,.392,.921),H=contour(a-(b-a)*.5,.392,.921);
   tri(A,B,D,i,1);tri(B,E,D,i,2);tri(D,E,F,i,3);tri(H,D,F,i,4);
   tri(H,F,[0,.018,1],i,5);
   tri(B,A,[0,-.011,-.8],i,1)
 }
 g.setIndex(idx);
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 g.computeVertexNormals();
 const stone=mat(0xffffff,.19,.229).clone();stone.vertexColors=true;
 const a=mesh(p,g,stone,x,y,z);a.scale.set(w,h,d);a.name='Rose_cut';return a
}
function drop(p,x,y,z,w,h,gem=amethyst){
 const a=group(p,'Crystal',x,y,z);
 const pts=[[0,h/2,0],[w/2,0,0],[0,-h/2,0],[-w/2,0,0],[0,h/2,0]];
 for(let i=1;i<=4;i++)rod(a,silverHi,pts[i-1],pts[i],.039*w,.039*w,8);
 for(let i=0;i<4;i++){
   const [x,y]=pts[i];
   ball(a,silver,x*.94,y*.94,.009*w,.06*w,.061*w,.084*w,9);
   rod(a,silver,[x*.73,y*.73,0],[x*.95,y*.95,0],.034*w,.059*w,7)
 }
 jewel(a,0,0,0,w*.376,h*.376,w*.238,gem);
 return a
}
function tassel(p,x,y,z,L=.34){
 const a=group(p,'Pendant',x,y,z);
 ball(a,silverHi,0,0,0,.021,.024,.021,14);
 jewel(a,0,-.054,0,.032,.047,.028);
 for(let j of [-1,1]){
   stroke(a,silverHi,[[0,-.011,0],[j*.026,-.035,.001],[j*.035,-.055,0],[j*.026,-.073,.001],[0,-.095,0]],.0038,7)
 }
 ball(a,silver,0,-.099,0,.02,.018,.02,12);
 lathe(a,silverHi,[[-.131,0,0,.027,.026],[-.12,0,0,.022,.021],[-.114,0,0,.015,.015],[-.105,0,0,.015,.015]],28,2,(q,u,v)=>{
   q[1]+=.0063*sin(u*8)*(1-v);return q
 });
 ring(a,metalDark,0,-.111,0,.0158,.0031,24,6).rotation.x=PI/2;
 surf(a,mat(0xffffff,.58),64,15,(u,v)=>{
   const t=u*TAU,groove=sin(t*16+v*.726);
   const r=.018+.021*pow(1-v,1.38)+.0021*groove+.002*cos(t*3+v);
   const col=fade(0xaea0cc,0xfffbff,.64+.23*groove-.137*cos(PI*v)-.24*pow(v,8));
   return [r*sin(t),-.117-L*(1-v)-(.008*sin(t*5)+.004*groove)*pow(1-v,5),r*cos(t),col]
 },{loop:true,caps:true}).name='Silk_fringe';
 return a
}
function knot(p,x,y,z,r,a=0){
 const g=group(p,'Woven_flower',x,y,z);g.rotation.y=a;g.scale.setScalar(r);
 for(let i=0;i<6;i++){
   const j=i*PI/3,pts=[];
   for(let k=0;k<28;k++){
     const t=k*TAU/28,w=.539+.406*cos(t),d=.33*sin(t)+.221*cos(t);
     pts.push([w*cos(j)-d*sin(j),w*sin(j)+d*cos(j),.134*sin(t*2-.27)+.027])
   }
   path(g,metalDark,pts,.115,9,43,true);
   path(g,silk,pts.map(([x,y,z])=>[x,y,z+.064]),.099,9,43,true);
 }
 ring(g,silver,.0,.0,.174,.184,.03,24,8);
 ball(g,silverHi,0,0,.219,.153,.153,.147,19);
 return g
}
// Raised, tapered brocade ribbons traced on the final folded surface.
// Coordinates in each drawing stay in fabric space through fitting, motion and skinning.
function brocade(parent,surface,name='Lotus_brocade'){
 const verts=[],cols=[],idx=[];
 function line(points,width,color=0xaea4d2,base=.006,taper=.92,steps=30){
   const from=verts.length/3;
   for(let i=0;i<=steps;i++){
     const t=i/steps,p=interpolate(points,t),q=interpolate(points,t+.002),r=interpolate(points,t-.002);
     const a=V(...surface(...p,base)),b=V(...surface(...q,base)),c=V(...surface(...r,base));
     const axis=b.sub(c).normalize();
     const up=V(...surface(...p,base+.006)).sub(a).normalize();
     const dx=V(...surface(p[0]+.0001,p[1],0)).sub(V(...surface(p[0]-.0001,p[1],0)));
     const dy=V(...surface(p[0],p[1]+.0001,0)).sub(V(...surface(p[0],p[1]-.0001,0)));
     const n=dx.cross(dy).normalize();if(n.dot(up)<0)n.negate();
     const right=n.clone().cross(axis).normalize();
     a.addScaledVector(n,base*(1-n.dot(up))*.8);
     const radius=width*(1-taper+taper*pow(max(0,sin(t*PI)),.68));
     for(let j=0;j<5;j++){
       const u=(j-2)*.5,shine=1-u*u;
       const pos=a.clone().addScaledVector(right,u*radius).addScaledVector(up,radius*shine*.39);
       const shade=fade(color,0xfffaff,.08+.35*shine+.13*u);
       verts.push(...pos.toArray());cols.push(...shade.toArray());
       if(i<steps&&j<4){
         const k=from+i*5+j;
         idx.push(k,k+5,k+1,k+1,k+5,k+6)
       }
     }
   }
 }
 function bloom(x,y,dx,dy,scale=1){
   function draw(points,s,w,c,level=.006){
     line(points.map(([a,b])=>[x+s*dx*a,y+dy*b]),w*scale,c,level,.953,24)
   }
   for(const s of [-1,1]){
     draw([[0,0],[.117,.234],[.103,.46],[0,.78]],s,.012,0xa895c4);
     draw([[0,.105],[.253,.27],[.412,.56],[.44,.745],[.305,.65],[.202,.49],[.226,.387]],s,.009,0x9887b8);
     draw([[.06,.02],[.334,.098],[.683,.44],[.83,.483],[.606,.457],[.474,.429],[.358,.332]],s,.009,0xb4a3cd);
     draw([[.233,.025],[.489,.079],[.75,.237],[.695,.339],[.613,.268],[.677,.249]],s,.0075,0xa695c3);
     draw([[0,.675],[.069,.792],[0,1]],s,.006,0xa596c0)
   }
   draw([[0,.205],[0,.43],[0,.562]],1,.009,0x86bdc6,.009)
 }
 function finish(){
   const g=new T.BufferGeometry();
   g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
   g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
   const m=mat(0xffffff,.365,.22).clone();m.vertexColors=true;m.side=T.DoubleSide;
   const obj=mesh(parent,g,m);obj.name=name;return obj
 }
 return {line,bloom,finish}
}
