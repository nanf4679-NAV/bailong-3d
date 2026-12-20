// Every chart is tied to the actor's real mesh, in bind space. The lower leg
// sections come from triangle / plane intersections after the pose correction.
const Loom=(()=>{
 const panels=new Array(10), sheets=[],skins=[],issues=[],depthShells=[];
 const TW=80,TH=128,flow=new Float32Array(TW*TH*8);
 const field=new T.DataTexture(flow,TW,TH*2,T.RGBAFormat,T.FloatType);
 field.needsUpdate=true;
 const names=['','裙摆','右水袖','右袖 · 外纱','右袖 · 内纱','左水袖','左袖 · 外纱','左袖 · 内纱','右绫袜','左绫袜'];
 const byRegion=z=>z===1?5:z>=8?z===8?12:13:z<5?3:4;
 const uniqueName=z=>z===1?'裙摆':z>=8?'绫袜':z===0?'发丝':'水袖';
 const kind=z=>z===1?0:z>=8?2:z===0?3:1;
 const loopAt=z=>z===2||z===5||z===8||z===9;
 const grad=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const jitter=(x)=>{let t=Math.sin(x*4317.9873+.735)*37139.594;return t-Math.floor(t)};
 const tintList=['#f7f3ff','#9fcfff','#f2afc2','#89d8d4','#6260ac','#302d55','#f6d096','#e5d1ff','#191728','#b21c39','#5ac5ae','#192457'];
 const sets=[
    {key:'silk',name:'云缎',den:45,elastic:38,gloss:69,air:54,damp:47},
    {key:'gossamer',name:'轻纱',den:16,elastic:62,gloss:34,air:90,damp:28},
    {key:'damask',name:'织锦',den:94,elastic:18,gloss:48,air:25,damp:67},
    {key:'rib',name:'罗纹',den:32,elastic:73,gloss:38,air:46,damp:60}
 ];
 function preset(i,slot=0,tint=0){return {...sets[i],index:i,tint,slot}}
 const defaults=()=>[preset(0,0),{...preset(1,1),den:28,elastic:50},preset(3,2),{...preset(0,3),den:54,elastic:59,gloss:64,damp:48}];
 const translucent=[];
 const conf={mats:defaults(),look:0,cut:0,embroidery:true,breeze:.64,angle:12,sound:true,foley:100,vibrate:true,tear:true,side:true,sock:true,live:true,power:.7,windOn:true};
 const maxTears=14;
 let trackArmFrames=()=>{};
 const values={clay:{value:0},wScope:{value:0},wForm:{value:0},wHand:{value:[V(),V()]},wArm:{value:Array.from({length:8},()=>V())},wLook:{value:0},wPleat:{value:[new T.Vector4(),new T.Vector4(),new T.Vector4()]},weaveField:{value:field},wYarn:{value:Array.from({length:4},()=>new T.Vector4())},wPigment:{value:Array.from({length:4},()=>new T.Vector3())},
    wGlint:{value:new T.Vector4()},wPath:{value:Array.from({length:maxTears},()=>new T.Vector4())},wCuts:{value:Array.from({length:2*maxTears},()=>new T.Vector4())},wCount:{value:0},wTouch:{value:new T.Vector4(-1,0,0,0)},wTug:{value:new T.Vector4()},wKeep:{value:new T.Vector4()},wMode:{value:new T.Vector4()}};
 function materials(){
   values.wLook.value=conf.look;
   if(depthShells.length)layerKnit()
   // Build the full constraint graph once. In daywear the decorative
   // cuff is absent, so release its anchors on both solver paths.
   const c=panels[8],ring=conf.look<5;
   if(c?.net&&c.ring!==ring){
      c.ring=ring;
      const {mass,uv,net,fast}=c;
      for(let i=0;i<c.n;i++){
         const [u,v]=uv[i];
         mass[i]=grad(.012,.076,v)*(1-grad(.93,.995,v))*(ring?grad(.102,.229,abs(cuffGap(u,v))):1);
         if(fast)fast.nodes[i*32+24]=mass[i]
      }
      for(let i=0;i<net.len;i++){
         const a=mass[net.I[i]],b=mass[net.J[i]];
         net.inv[i]=1/max(1e-8,a+b);net.ma[i]=a*net.inv[i];
         if(fast){fast.edge[i*10+4]=net.inv[i];fast.edge[i*10+5]=net.ma[i]}
      }
   }
   for(let i=0;i<4;i++){
     const a=conf.mats[i],o=C(tintList[a.tint]||tintList[0]);
     values.wYarn.value[i].set(a.den*.01,a.elastic*.01,a.gloss*.01,a.index);
     values.wPigment.value[i].set(o.r,o.g,o.b);
     values.wGlint.value.setComponent(i,a.tint===0?0:1)
   }
   values.wMode.value.set(conf.side?1:0,conf.sock?1+conf.cut:0,conf.power,conf.embroidery?1:0);
   for(const {o,m,slot} of translucent){
     const v=conf.mats[slot],t=v.index===1||v.den<24;
     if(t!==m.transparent){
        m.transparent=t;m.depthWrite=true;m.forceSinglePass=false;m.needsUpdate=true;
        o.renderOrder=t?(slot===0?3:4):0
     }
   }
 }
 materials();
 function stockings(source){
    const o=refitFoundation(source);
    if(!o?.geometry)throw Error('Leg mesh unavailable');
    const p=o.geometry.attributes.position,idx=o.geometry.index?.array,skinData=jointSkin(o);
    const g=V(),pos=new Float32Array(3*p.count);
    for(let j=0;j<p.count;j++)g.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld).toArray(pos,j*3);
    bodyHull.capture(o,pos,skinData);
    lining(source,o,pos,idx,skinData);
    const U=160,N=216,footRows=48,top=2.86,foot=.36,dy=(top-foot)/N;
    const grid=Array.from({length:2},()=>Array.from({length:N+1},()=>[]));
    for(let k=0,f=idx?idx.length:p.count;k<f;k+=3){
      const a=idx?idx[k]:k,b=idx?idx[k+1]:k+1,d=idx?idx[k+2]:k+2;
      const y0=pos[a*3+1],y1=pos[b*3+1],y2=pos[d*3+1],yMin=min(y0,y1,y2),yMax=max(y0,y1,y2);
      if(yMin>top||yMax<foot)continue;
      const kind=(pos[a*3]+pos[b*3]+pos[d*3])>0?1:0;
      const ids=[a,b,d];
      for(let j=max(0,Math.ceil((top-yMax)/dy));j<=min(N,Math.floor((top-yMin)/dy));j++){
        const y=top-dy*j;
        let first=null;
        for(let l=0;l<3;l++){
           const ii=ids[l],jj=ids[(l+1)%3],x=ii*3,t=jj*3;
           if((pos[x+1]<y)===(pos[t+1]<y))continue;
           const alpha=(y-pos[x+1])/(pos[t+1]-pos[x+1]);
           const point={x:mix(pos[x],pos[t],alpha),z:mix(pos[x+2],pos[t+2],alpha),ii,jj,alpha};
           if(first){grid[kind][j].push([first,point]);break}
           first=point
        }
      }
    }
    for(let s=0;s<2;s++){
      const ids=new Uint16Array(U*(N+footRows+1)*4),weights=new Float32Array(ids.length),points=[],centers=[];
      let misses=0,lo=8,hi=0;
      const wts=new Float64Array(rigBones.length);
      for(let j=0;j<=N;j++){
        const line=grid[s][j];
        let x0=3,z0=3,x1=-3,z1=-3;
        for(const [a,b] of line){
          x0=min(x0,a.x,b.x);x1=max(x1,a.x,b.x);z0=min(z0,a.z,b.z);z1=max(z1,a.z,b.z)
        }
        const cx=(x1+x0)*.5,cz=(z1+z0)*.5,y=top-j*dy;
        centers.push(V(cx,y,cz));
        if(!line.length)throw Error('Empty leg chart '+s+' / '+j);
        for(let i=0;i<U;i++){
           const a=TAU*i/U,sn=sin(a),cs=cos(a);
           let best=0,edge=null,k=0;
           for(const e of line){
             const p=e[0],q=e[1],ex=q.x-p.x,ez=q.z-p.z;
             const det=ex*cs-ez*sn;
             if(abs(det)<1e-10)continue;
             const h=((cx-p.x)*cs-(cz-p.z)*sn)/det;
             if(h<-.0001||h>1.0001)continue;
             const r=(p.x+h*ex-cx)*sn+(p.z+h*ez-cz)*cs;
             if(r>best){best=r;edge=e;k=clamp(h)}
           }
           if(!edge){misses++;best=(x1-x0+z1-z0)*.25;edge=line[0]}
           lo=min(lo,best);hi=max(hi,best);
           const border=j<=8?.0038*bell((j-1.2)/1.22)+.0017*bell((j-6.5)/1.45):0;
           const r=best+.0063+.0026*bell((y-1.93)/.29)+border;
           points.push([cx+r*sn,y,cz+r*cs]);
           const base=4*(j*U+i);
           wts.fill(0);
           for(let a=0;a<2;a++){
              const {ii,jj,alpha}=edge[a],v=a?k:1-k;
              for(let t=0;t<4;t++){
                wts[skinData.ids[4*ii+t]]+=v*(1-alpha)*skinData.weights[4*ii+t];
                wts[skinData.ids[4*jj+t]]+=v*alpha*skinData.weights[4*jj+t]
              }
           }
           let w=0,h=0;
           for(let it=0;it<wts.length&&h<4;it++)if(wts[it]>1e-6){
              ids[base+h]=it;weights[base+h++]=wts[it];w+=wts[it]
           }
           if(w>0){for(let h=0;h<4;h++)weights[base+h]/=w}
           else{ids[base]=jointMap['Shin'+(s?'.L':'.R')];weights[base]=1}
        }
      }
      // Continue the last simulated row over the heel, instep and toe box.
      // This part is tucked into the shoe. It follows the foot bones and
      // does not take rows or stretch length away from the calf solver.
      const sole=[
        [.36,0,.095,.105,0,0],[.327,.005,.092,.103,.084,0],
        [.286,.018,.088,.106,.335,.002],[.239,.049,.081,.104,.626,.006],
        [.209,.112,.079,.076,1.045,.009],[.19,.201,.094,.046,1.43,.018],
        [.169,.295,.108,.053,1.53,.035],[.155,.379,.089,.047,1.565,.045],
        [.15,.434,.055,.031,Math.PI/2,.049],[.146,.46,0,0,Math.PI/2,.048]
      ];
      const ankle=centers[N],footId=jointMap['Foot'+(s?'.L':'.R')],toeId=jointMap['Toes'+(s?'.L':'.R')];
      if(!Number.isInteger(footId))throw Error('foot joint');
      for(let j=1;j<=footRows;j++){
        const u=j/footRows*(sole.length-1),k=min(sole.length-2,Math.floor(u)),h=u-k;
        const [y,z,w,d,a,dx]=sole[k].map((b,i)=>{
          const p=sole[max(0,k-1)][i],c=sole[k+1][i],q=sole[min(sole.length-1,k+2)][i];
          return b+.5*h*(c-p+h*(2*p-5*b+4*c-q+h*(3*b-3*c+q-p)))
        });
        for(let i=0;i<U;i++){
           const th=TAU*i/U,front=cos(th),old=N*U+i,base=points.length*4;
           const A=points[old],f=grad(0,1.36,u),toes=grad(.219,.368,z);
           points.push([ankle.x+mix(A[0]-ankle.x,sin(th)*w+(s?dx:-dx),f),
               y+sin(a)*d*front,ankle.z+z+mix(A[2]-ankle.z,cos(a)*d*front,f)]);
           const blend=grad(.0,2.2,u);
           wts.fill(0);
           for(let t=0;t<4;t++)wts[ids[4*old+t]]+=(1-blend)*weights[4*old+t];
           wts[footId]+=blend*(1-toes);wts[toeId]+=blend*toes;
           for(let t=0,r=0;t<wts.length&&r<4;t++)if(wts[t]>0){
              ids[base+r]=t;weights[base+r++]=wts[t]
           }
        }
      }
      const surface=surf(source,silk,U,N+footRows,(u,v)=>points[round(v*(N+footRows))*U+round(u*U)],{loop:true,rev:true});
      surface.name=s?'Woven_left':'Woven_right';surface.restBinding={ids,weights};
      skins.push({o:surface,centers,misses,lo,hi,U,N})
    }
    fittedTights(source,o,pos,idx,skinData)
 }
 // Project each trim vertex to the nearby triangles, retaining sub-cell UVs.
 // A nearest-vertex lookup alone shears bands at high magnification.
 function bindTrain(source){
    const base=source.getObjectByName('Lunar_train'),p=base.geometry.attributes.position;
    const hash=new Map(),key=(x,y,z)=>x*1048576+y*1024+z,bin=x=>Math.floor(x*19),d=[];
    const nodes=269,U=268,N=148;
    if(p.count!==nodes*(N+1))throw Error('Dress mesh changed');
    for(let k=0;k<p.count;k++){
      const a=V().fromBufferAttribute(p,k).applyMatrix4(base.matrixWorld);
      d.push(a);
      const n=key(bin(a.x),bin(a.y),bin(a.z));
      if(!hash.has(n))hash.set(n,[]);
      hash.get(n).push(k)
    }
    const q=V(),bary=V(),tri=new T.Triangle();
    let missing=0;
    function bind(o,j,a,dst,k){
      if(o.clothChart){dst[k]=o.clothChart[2*j];dst[k+1]=o.clothChart[2*j+1];dst[k+2]=1;return}
      if(o===base){dst[k]=j%nodes/U;dst[k+1]=1-Math.floor(j/nodes)/N;dst[k+2]=1;return}
      let best=100,h=0;
      const x=bin(a.x),y=bin(a.y),z=bin(a.z);
      for(let m=1;m<6&&best===100;m+=2){
        for(let i=x-m;i<=x+m;i++)for(let l=y-m;l<=y+m;l++)for(let r=z-m;r<=z+m;r++){
          const list=hash.get(key(i,l,r));if(!list)continue;
          for(const n of list){
            const o=d[n].distanceToSquared(a);if(o<best){h=n;best=o}
          }
        }
      }
      if(best===100){missing++;for(let i=0;i<d.length;i++){const l=d[i].distanceToSquared(a);if(l<best){h=i;best=l}}}
      const u=h%nodes,v=Math.floor(h/nodes);
      let xx=u,yy=v;
      for(let i=max(u-1,0);i<=min(U-1,u);i++){
       for(let l=max(v-1,0);l<=min(N-1,v);l++){
        const t=l*nodes+i;
        for(let side=0;side<2;side++){
          if(!side)tri.set(d[t],d[t+1],d[t+nodes]);
          else tri.set(d[t+nodes+1],d[t+nodes],d[t+1]);
          tri.closestPointToPoint(a,q);const e=q.distanceToSquared(a);
          if(e<best&&tri.getBarycoord(q,bary)){best=e;xx=i+(side?1-bary.y:bary.y);yy=l+(side?1-bary.z:bary.z)}
        }
       }
      }
      dst[k]=xx/U;dst[k+1]=1-yy/N;dst[k+2]=1
    }
    return {bind,base,get missing(){return missing}}
 }
 let dressMap;
 function before(source){
    stockings(source);source.updateMatrixWorld(true);
    dressMap=bindTrain(source);pendants.capture(source)
 }
 function mapVertex(region,o,j,p,uv,k,c,link,id){
    if(region===5||region===10) dressMap.bind(o,j,p,uv,k);
    else if(region===14){uv[k]=o.chart[j*3];uv[k+1]=o.chart[j*3+1];uv[k+2]=o.chart[j*3+2]}
    else if(region===12||region===13){
      const {U,N}=skins[region-12];uv[k]=j%U/U;uv[k+1]=Math.floor(j/U)/N;uv[k+2]=region-4
    }else if(c){
      uv[k]=link[id]/c.cols;uv[k+1]=(link[id+1]-c.top)/c.rows;uv[k+2]=c.id+2;
    }
 }
 // The right leg cuff lives in rest space, before shin/thigh blending.
 // Follow the scalloped metal band and the lowered pendant at -0.483 rad.
 function cuffGap(u,v){
    return rolls.gap(u,v)
 }
 function garment(o,zone,loop,cols,rows,U,N,invertV,top){
    const width=cols+Number(!loop),n=width*(rows+1),ix=(u,v)=>clamp(v,0,rows)*width+(loop?(u+cols)%cols:clamp(u,0,cols));
    const pos=o.geometry.attributes.position,B=jointSkin(o);
    let rest=[],uv=[],mass=new Float32Array(n),skinI=new Uint16Array(n*4),skinW=new Float32Array(n*4);
    for(let j=0;j<=rows;j++)for(let i=0;i<width;i++){
       const u=i/cols,v=j/rows,id=ix(i,j);
       const a=round((invertV?1-v:v)*N)*(U+Number(!loop))+round(u*U);
       rest.push(V().fromBufferAttribute(pos,a).applyMatrix4(o.matrixWorld));uv.push([u,v]);
       for(let l=0;l<4;l++){skinI[id*4+l]=B.ids[a*4+l];skinW[id*4+l]=B.weights[a*4+l]}
       mass[id]=zone===1?grad(.122,.284,v)*mix(1,.67,grad(.91,1,v)):grad(.012,.076,v)*(1-grad(.93,.995,v));

    }
    const cp=()=>rest.map(a=>a.clone()),zero=()=>rest.map(a=>V());
    return {zone,n,loop,width,rows,cols,ix,top,mass,rest,uv,skinI,skinW,goal:cp(),bind:cp(),x:cp(),old:cp(),smooth:zero(),weight:new Float32Array(n),held:zero(),hold:false}
 }
 function register(){
    panels[1]=garment(dressMap.base,1,false,67,37,268,148,true,0);
    for(const c of clothPlanes){c.zone=c.id+2;panels[c.zone]=c}
    for(let i=0;i<2;i++)panels[8+i]=garment(skins[i].o,8+i,true,20,36,skins[i].U,skins[i].N,false,40+40*i);
    issues.push({mapMiss:dressMap.missing},...skins.map(({misses,lo,hi})=>({misses,lo,hi})));
    dressMap=null;
    for(const c of panels.slice(1)){sheets.push(c);prepare(c)}
 }
