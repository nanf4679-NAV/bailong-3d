// One skull for the display, expression controls and hair proxy.  Units in mm
// in the binary.  Model-space expression offsets are sparse after binding.
const Porcelain13=(()=>{
 const ramp3=(a,b,x)=>{let q=Math.min(1,Math.max(0,(x-a)/(b-a)));return q*q*(3-2*q)};
 const decode=(s,K=Int16Array)=>new K(Uint8Array.from(atob(s),ch=>ch.charCodeAt(0)).buffer);
 const scale=[.004025,.00396,.00369],tracks=[];
 const planes=new Map();let eyes=Array(11).fill(0),lr=[0,0],last=[],faceMesh;
 // @THROAT17
 function create(p){
   const detailMat=mat(0xffffff,.69).clone();detailMat.side=T.DoubleSide;
   const face=group(p,'Porcelain'),npx=169,stride=170,depth=new Float32Array(stride*stride).fill(-.125);
   // Head-local z-buffer of the actual face and eye rims. Sample in constant
   // time during substeps without touching the stage depth buffer.
   function project(g){
     const a=g.attributes.position.array,I=g.index.array,scale=npx/.99;
     for(let i=0;i<I.length;i+=3){
       const j=I[i]*3,k=I[i+1]*3,l=I[i+2]*3;
       if(Math.max(a[j+2],a[k+2],a[l+2])<0)continue;
       const X=(a[j]+.495)*scale,Y=(a[j+1]+.495)*scale,A=(a[k]-a[j])*scale,B=(a[k+1]-a[j+1])*scale,C=(a[l]-a[j])*scale,D=(a[l+1]-a[j+1])*scale,det=A*D-B*C;
       if(Math.abs(det)<1e-8)continue;
       const xmin=Math.max(0,Math.ceil(X+Math.min(0,A,C))),ymin=Math.max(0,Math.ceil(Y+Math.min(0,B,D))),xmax=Math.min(npx,X+Math.max(0,A,C)),ymax=Math.min(npx,Y+Math.max(0,B,D));
       for(let y=ymin;y<=ymax;y++)for(let x=xmin;x<=xmax;x++){
         const u=((x-X)*D-(y-Y)*C)/det,v=((y-Y)*A-(x-X)*B)/det;
         if(u>=0&&v>=0&&u+v<=1)depth[y*stride+x]=Math.max(depth[y*stride+x],a[j+2]*(1-u-v)+a[k+2]*u+a[l+2]*v+.012)
       }
     }
   }
   p.fringeSurface=(x,y)=>{
     const u=(x+.495)*npx/.99,v=(y+.495)*npx/.99;
     if(u<0||v<0||u>=npx||v>=npx)return -.13;
     const i=Math.floor(u),j=Math.floor(v),k=j*stride+i;
     return mix(mix(depth[k],depth[k+1],u-i),mix(depth[k+stride],depth[k+stride+1],u-i),v-j)
   };
   for(const {n,c,p:pack,i,rgb,keys,neck,mouth} of __PORTRAIT13__){
     // Pupil, limbus and catchlights now share the actual white surface.
     if(c===5||c===14||c===13)continue;
     const pos=Float32Array.from(decode(pack),(v,j)=>v*scale[j%3]/150+(j%3===2?.021:0));
     // Part the ears out from behind the heavy side falls. Preserve the
     // rolled helix and the inset root, rotate the visible portion as a unit.
     if(c===11)for(let j=0;j<pos.length;j+=3){
       const x=Math.abs(pos[j])-.306,z=pos[j+2]-.072;
       const t=ramp3(-.052,.08,x-z*.53),theta=.83*t;
       pos[j]=Math.sign(pos[j])*(.306+1.09*(x*cos(theta)-z*sin(theta)));
       pos[j+1]+=.018*t+.11*(pos[j+1]+.145);
       pos[j+2]=.072+x*sin(theta)+z*cos(theta)
     }
     if(neck)shapeJaw17(pos,neck);
     const color=Float32Array.from(decode(rgb,Uint8Array),x=>x<11?x/3294.6:((x/255+.055)/1.055)**2.4);
     // Local colour field follows the bridge of the nose through skinning.
     if(c===0)for(let j=0;j<pos.length;j+=3){
       const x=pos[j]/scale[0],y=pos[j+1]/scale[1]+1604,z=(pos[j+2]-.021)/scale[2];
       const light=Math.exp(-((x/5.1)**2)-((y-1547.7)/5.3)**2)*ramp3(108,114,z);
       color[j]+=.134*light;color[j+1]+=.29*light;color[j+2]+=.328*light;
     }
     const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(color,3));
     g.setIndex(new T.BufferAttribute(decode(i,Uint16Array),1));g.computeVertexNormals();
     if([0,4,5,7,8].includes(c))project(g);
     const sk=c===0||c===11;
     const o=mesh(face,g,sk?skin:detailMat);o.paintIndex16=c;
     o.name=({0:'Sculpted_face',11:'Inner_ear',5:'Iris_prism',14:'Dragon_pupil',13:'Catchlight'})[c]||n;
     const channels=[];
     for(const [key,str] of Object.entries(keys)){
       const ix=key.endsWith('.L')?0:1,k=key.split('.')[0];
       channels.push([({Blink:0,Arc:2,AimX:4,AimY:5})[k]+(k.startsWith('Aim')?0:ix),Float32Array.from(decode(str),(v,i)=>v*scale[i%3]/1000)])
     }
     if(c===0||c===8||c===1||c===2||c===16||c===18){
       const smile=new Float32Array(pos.length),open=smile.slice(),pout=smile.slice(),arch=smile.slice(),raise=smile.slice();
       for(let j=0;j<pos.length;j+=3){
         const x=pos[j]/scale[0],y=pos[j+1]/scale[1]+1604,z=(pos[j+2]-.021)/scale[2],X=abs(x);
         if(c===8){raise[j+1]=.015;arch[j+1]=.00064*(X-48);arch[j+2]=-.00019*(X-48);continue}
         if(z<52||y>1543||y<1480)continue;
         const r=Math.exp(-((X/25)**2)-((y-1521.6)/14)**2)*ramp3(53,90,z);
         const low=1-ramp3(1520.25,1522.38,y);
         const corner=bell((X-8)/9,(y-1521.6)/9)*ramp3(80,98,z);
         smile[j+1]=.009*corner-.0014*r;smile[j]=x*.00087*r;open[j]=x*.00083*r;
         open[j+1]=r*(.006-.039*low);open[j+2]=-r*.003*low;
         pout[j]=-x*r*.00116;pout[j+2]=r*.014;
       }
       // Use the authored upper/lower lip rows. Separating by height distorts
       // the commissures since the seam sits lower at either corner.
       if(mouth)for(let a=0;a<mouth.length;a++)for(let i=0;i<48;i++){
         const j=mouth[a][i]*3,ang=PI*i/24,k=sin(ang),t=1-Math.abs(k);
         const amp=[.1,.28,.54,.77,.93,1,1,.94,.81][a];
         open[j+1]=amp*(k>0?.009:.031)*k;
         open[j]=.017*amp*pos[j]/.036;
         open[j+2]=.0024*k;
         smile[j+1]=(.012*cos(ang)**2-.0008)*Math.sqrt(amp);
         smile[j]=.012*amp*pos[j]/.039;
         pout[j]=-pos[j]*.37*amp;pout[j+2]=.0115*amp
       }
       if(c===8)channels.push([9,raise],[10,arch]);else channels.push([6,smile],[7,open],[8,pout])
     }
     if(neck){
       faceMesh={o,neck};const a=g.attributes.normal,q=V(),b=V();
       for(let j=0;j<a.count;j++){
         q.fromBufferAttribute(g.attributes.position,j);
         if(q.z<.158)continue;
         const amount=ramp3(.158,.275,q.z)*(1-ramp3(.255,.39,abs(q.x)))*ramp3(-.459,-.417,q.y);
         b.set(2.2*q.x,1.85*(q.y+.14),1).normalize();
         q.fromBufferAttribute(a,j).lerp(b,amount).normalize();a.setXYZ(j,q.x,q.y,q.z)
       }
     }
     if(channels.length)planes.set(o,channels)
   }
 }
 function join(torso){
   const {o,neck}=faceMesh;
   const src=torso.geometry.attributes.position,idx=o.geometry.attributes.position;
   const mat=torso.matrixWorld.clone().invert().multiply(o.matrixWorld);
   const {ids,weights}=torso.restBinding;
   const pt=V(),off=V();let n=src.count;
   throat17(torso,mat,neck,idx);
   const rings18=cervical18(torso,o,neck,mat);
   // The body has one more subdivision than the head. Put the 48 additional
   // boundary points at exact mid-edge locations, including their skin weights.
   const edges=new Map(),tri=torso.geometry.index.array;
   for(let f=0;f<tri.length;f+=3)for(let i=0;i<3;i++){
     const a=tri[f+i],b=tri[f+(i+1)%3];
     if(a<48||b<48){
       const hi=max(a,b),lo=min(a,b);
       if(!edges.has(hi))edges.set(hi,new Set());
       edges.get(hi).add(lo)
     }
   }
   const seam=[],valence=new Uint16Array(n);for(const j of tri)valence[j]++;
   for(const [j,adj] of edges)if(adj.size===2&&valence[j]===2){
     const [a,b]=adj;
     pt.fromBufferAttribute(src,a).lerp(off.fromBufferAttribute(src,b),.5);
     src.setXYZ(j,pt.x,pt.y,pt.z);
     ids.set([jointMap.Neck,jointMap.Head,0,0],4*j);
     weights.set([.66,.34,0,0],4*j);seam.push(j);
   }
   if(seam.length!==48)throw Error('Neck boundary mismatch '+seam.length);
   const tint=new Float32Array(n*3).fill(1);
   for(let j=0;j<n;j++){
     const y=torso.neutralChart[j*3+1],x=abs(torso.neutralChart[j*3]);
     if(y<5.7||x>.231)continue;
     const t=ramp3(5.72,5.924,y)*(1-ramp3(.164,.231,x));
     tint[j*3]-=.061*t;tint[j*3+1]-=.129*t;tint[j*3+2]-=.108*t;
   }
   torso.geometry.setAttribute('color',new T.BufferAttribute(tint,3));
   torso.geometry.computeVertexNormals();
   weldNormals18(torso,o,neck,rings18,mat)
 }
 function bind(o,geo,first){
   const keys=planes.get(o);if(!keys)return;
   const L=o.geometry.attributes.position.count,m=new T.Matrix3().setFromMatrix4(o.matrixWorld),tmp=V(),attr=geo.attributes.position;
   for(let j=0;j<L*3;j+=3){
     const list=[];
     for(const [id,d] of keys)if(d[j]||d[j+1]||d[j+2]){
       tmp.fromArray(d,j).applyMatrix3(m);list.push([id,tmp.x,tmp.y,tmp.z])
     }
     if(list.length){
       const idx=first*3+j;tracks.push({attr,idx,base:attr.array.slice(idx,idx+3),list})
     }
   }
 }
 function drive(){
   const [a,b]=lr,m=[a,b,4*a*(1-a),4*b*(1-b),eyes[0]-eyes[1],eyes[3]-eyes[2],eyes[4],eyes[5],eyes[6],eyes[8],eyes[9]];
   if(m.every((x,k)=>x===last[k]))return;
   Ink16.uniforms.aim17.value.set(m[4]||0,m[5]||0);
   const dirty=new Map();
   for(const {attr,idx,base,list} of tracks){
     let x=base[0],y=base[1],z=base[2],ok=false;
     for(let k=0;k<list.length;k++){
       const q=list[k],t=m[q[0]]||0;if(t!==last[q[0]])ok=true;
       x+=q[1]*t;y+=q[2]*t;z+=q[3]*t
     }
     if(!ok)continue;
     const p=attr.array;p[idx]=x;p[idx+1]=y;p[idx+2]=z;
     const range=dirty.get(attr);if(!range)dirty.set(attr,[idx,idx+3]);else range[1]=idx+3;
   }
   for(const [a,[start,end]] of dirty){a.addUpdateRange(start,end-start);a.needsUpdate=true}
   last=m
 }
 return {create,join,bind,look(e){eyes=e;drive()},lid(a,b){lr=[a,b];drive()}}
})();
function makeFace(p){Porcelain13.create(p)}
