 // Configuration-space cloth. We keep the rest weave, moving skin and hanging
 // pose distinct. The solver runs in a fixed actor-local frame at 90 Hz.
 const xa=V(),xb=V(),xc=V(),xd=V(),xe=V(),xa0=V(),xa1=V(),qa=Q(),M0=new T.Matrix4(),identity=Q();
 const jointsNow=[],bodies=[],heightMin=.021;
 let active=null,clock=0,left=0,needsReset=true,perf=0,frameDT=0,windBurst=0;
 let hooks={},gather=0,wantGather=0;
 const foldAngle=a=>Math.atan2(sin(a),cos(a));
 function clampVec(q,limit){
    const l=q.x*q.x+q.y*q.y+q.z*q.z;
    if(l>limit*limit)q.multiplyScalar(limit/sqrt(l));
    return q
 }
 function prepare(c){
   const {zone,n,ix,width,cols,rows,mass,rest,loop}=c;
   c.slot=kind(zone);c.sock=c.slot===2;c.train=c.slot===0;c.sleeve=c.slot===1;
   c.span=c.sock?2.51:c.train?4.23:c.loop?(c.s<0?4.23:3.05):2.51;
   c.band=c.sock?1.03:c.train?5.42:c.loop?1.61:1.04;
   c.history=rest.map(p=>p.clone());c.prevD=rest.map(()=>V());
   c.normal=rest.map(()=>V());c.stress=new Float32Array(n);c.torn=new Float32Array(n);
   c.offsets=rest.map(()=>V());c.init=false;c.warm=1;
   c.crease=new Float32Array(n);
   if(!c.sleeve){
     c.centers=Array.from({length:rows+1},()=>V());
     c.basePrev=rest.map(p=>p.clone());
     c.baseNow=rest.map(p=>p.clone())
   }
   const I=[],J=[],l0=[],way=[],r=[],ang=[];
   const pair=(i,j,axis)=>{
      const w=mass[i]+mass[j];if(w<=1e-6)return;
      const len=rest[i].distanceTo(rest[j]);if(len<.0001)return;
      I.push(i);J.push(j);way.push(axis);l0.push(len);r.push(1/w);ang.push(mass[i]/w)
   };
   for(let j=0;j<=rows;j++)for(let u=0;u<width;u++){
     const i=ix(u,j);
     if(u<cols)pair(i,ix(u+1,j),0);
     if(j<rows){
       pair(i,ix(u,j+1),1);
       if(u<cols){
         pair(i,ix(u+1,j+1),2);pair(ix(u+1,j),ix(u,j+1),2)
       }
     }
     if(u+2<width||loop)pair(i,ix(u+2,j),3);
     if(j+2<=rows)pair(i,ix(u,j+2),4);
   }
   c.net={len:I.length,I:new Uint16Array(I),J:new Uint16Array(J),axis:new Uint8Array(way),
     l0:new Float32Array(l0),goalLen:new Float32Array(l0),ma:new Float32Array(ang),inv:new Float32Array(r),
     eps:new Float32Array(I.length),stress:new Float32Array(I.length),opening:new Float32Array(I.length)};
   c.links=null;
   c.stiff=new Float32Array(5);c.release=0;c.settling=0;
 }
 function bodyPoint(name,u,q){
    const ix=jointMap[name],b=rigBones[ix];
    return q.copy(b.head).lerp(b.tail,u).applyMatrix4(poseMatrices[ix])
 }
 function shape(i,a,b,r,s=r,pad=0){
    const o=bodies[i]??={a:V(),v:V(),b:V(),min:V(),max:V()};
    o.a.copy(a);o.b.copy(b);o.v.subVectors(b,a);o.s=1/max(.0001,o.v.lengthSq());
    o.r=r;o.dr=s-r;
    o.min.copy(a).min(b).addScalar(-max(r,s)-pad);
    o.max.copy(a).max(b).addScalar(max(r,s)+pad)
 }
 function contacts(){
   let i=0;
   for(const s of ['.R','.L']){
      bodyPoint('Thigh'+s,.13,xa);bodyPoint('Shin'+s,0,xb);shape(i++,xa,xb,.241,.188,.06);
      bodyPoint('Shin'+s,1,xa);shape(i++,xb,xa,.199,.124,.06);
      bodyPoint('Foot'+s,1,xb);shape(i++,xa,xb,.122,.143,.04);
   }
   for(const s of ['.R','.L']){
      bodyPoint('UpperArm'+s,.04,xa);bodyPoint('Forearm'+s,0,xb);shape(i++,xa,xb,.149,.13);
      bodyPoint('Forearm'+s,1,xa);shape(i++,xb,xa,.135,.082);
      bodyPoint('Palm'+s,.66,xb);shape(i++,xa,xb,.085,.11)
   }
   bodyPoint('Hips',0,xa);bodyPoint('Spine',1,xb);shape(i++,xa,xb,.447,.335);
   bodyPoint('Chest',.12,xa);bodyPoint('UpperChest',.8,xb);shape(i++,xa,xb,.355,.413);
   bodyPoint('Head',.24,xa);bodyPoint('Head',.85,xb);shape(i++,xa,xb,.448,.482)
 }
 function sampleSkin(c){
   const {rest,skinI:A,skinW:W,baseNow}=c;
   for(let i=0;i<c.n;i++){
     const p=rest[i],x=p.x,y=p.y,z=p.z,u=baseNow[i];
     let a=0,b=0,d=0;
     for(let k=i*4;k<i*4+4;k++){
        const w=W[k];if(!w)continue;
        const m=poseMatrices[A[k]].elements;
        a+=(m[0]*x+m[4]*y+m[8]*z+m[12])*w;
        b+=(m[1]*x+m[5]*y+m[9]*z+m[13])*w;
        d+=(m[2]*x+m[6]*y+m[10]*z+m[14])*w
     }
     u.set(a,b,d)
   }
 }
 function targets(c,t,now=false){
    if(c.sleeve){fabricFrame(c,t);return}
    const {width,rows,bind,goal,rest,baseNow,basePrev}=c;
    const w=silkW.value,L=silkLift.value;
    for(let j=0;j<=rows;j++){
       const u=j/rows,k=grad(.215,1.,u),h=k*k,centre=c.centers[j].setScalar(0);
       const yaw=-w.z*h*.77,cs=cos(yaw),sn=sin(yaw);
       const boat=h*(.21*w.w+.091*L.x+.028*L.y+L.z*.126);
       for(let i=j*width;i<(j+1)*width;i++){
          const b=bind[i].copy(basePrev[i]).lerp(baseNow[i],t);
          const p=goal[i].copy(b);
          if(!c.sock&&k>0){
             const x=b.x-.05,z=b.z,f=c.uv[i][0]*TAU;
             const crease=.012*sin(13*f+j*.17+clock*.88)+.026*sin(6*f+clock*.52);
             const flare=1+h*w.w*(.177+crease);
             p.x=.05+flare*(cs*x-sn*z)+.501*k*w.x;
             p.z=flare*(sn*x+cs*z)+.501*k*w.y;
             p.y=max(.063-L.w,p.y+boat+.57*w.w*h*crease);
             if(conf.look===4){
                // Bias cut: shorten the front, retain a longer back train.
                // Change the solver target rather than scaling the final image.
                const fore=.5+.5*cos(f-.49);
                const rise=k*(.65+.35*k);
                p.y+=rise*(.47+1.06*fore+.076*sin(9*f));
                p.x+=(p.x-.064)*(.122*sin(PI*k)-.168*h);
                p.z+=(p.z+.026)*(.103*sin(PI*k)-.126*h)
             }
             // Suppress stretch at the waist. The two lower selvages sweep
             // apart along a curved arc, stacking slack into vertical pleats.
             if(gather>.00001&&u>.345){
               const side=c.uv[i][0],left=side>.5,edge=left?1-side:side;
               const slip=gather*grad(.346,.598,u)*(1-grad(.834,1.32,u));
               const pull=slip*(1-grad(.0,left?.227:.318,edge));
               const arc=(left?-.366:.813)*pull;
               const pleat=.103*pull*sin((edge*39+u*.32)*PI);
               p.x+=(left?-.277:.55)*pull+pleat*.33;
               p.z-=arc*arc*.71+(left?.145:.083)*pull;
               p.z+=pleat;
               p.y+=pull*(.129+.051*sin(16.2*u+.125)+.034*cos(edge*43.8));
             }
          }
          centre.add(b)
       }
       centre.multiplyScalar(1/width);
       if(c.sock){
          for(let i=j*width;i<(j+1)*width;i++){
             c.normal[i].subVectors(bind[i],centre).normalize()
          }
       }
    }
 }
 function contact(c,i,p,k,force){
    const {goal,bind,uv}=c,v=uv[i][1],q=goal[i],v0=c.mass[i];
    if(c.sock){
      // A stocking can slide tangentially. The calf is a hard lower bound
      // on radial distance, even if the pointer passes through the silhouette.
      const b=bind[i],n=c.normal[i],u=xc.subVectors(p,b),r=u.dot(n);
      if(r<.00065)p.addScaledVector(n,.00065-r);
      const tangent=u.addScaledVector(n,-r),slip=tangent.lengthSq();
      // The backing is a one-sided constraint. Once lifted clear of
      // the leg the yarn can be pulled sideways, without rolling through it.
      const range=.112+min(.591,max(0,r)*2.45+min(.494,c.weight[i]*1.72));
      if(slip>range*range)p.addScaledVector(tangent,range/sqrt(slip)-1);
      if(force&&r<.0026&&c.release>0)c.old[i].lerp(p,.14);
      return
    }
    const floor=(c.train?.042:.055)-silkLift.value.w;
    if(p.y<floor){
      p.y=floor;
      if(force){
        const prev=c.old[i];prev.y=max(prev.y,floor);
        prev.x+=.38*(p.x-prev.x);prev.z+=.38*(p.z-prev.z)
      }
    }
    if(c.sleeve&&p.y<4.82){
       const len=(p.x+.022)**2+(p.z-.027)**2;
       const margin=.036+.14*grad(3.86,1.14,p.y);
       const rr=min(c.inner[i]+margin,.407+.337*(1-grad(1.8,4.6,p.y)));
       if(len<rr*rr){
          let w=(rr/max(.002,sqrt(len))-1)*grad(.018,.276,v);
          p.x+=(p.x+.022)*w;p.z+=(p.z-.027)*w
       }
    }
    const high=c.sleeve?bodies.length:6;
    for(let l=0;l<high;l++){
       const cap=bodies[l],lo=cap.min,hi=cap.max;
       if(p.x<lo.x||p.x>hi.x||p.z<lo.z||p.z>hi.z||p.y<lo.y||p.y>hi.y)continue;
       const a=cap.a,b=cap.v,x=p.x-a.x,y=p.y-a.y,z=p.z-a.z;
       const u=clamp((x*b.x+y*b.y+z*b.z)*cap.s);
       const dx=x-b.x*u,dy=y-b.y*u,dz=z-b.z*u;
       const r=cap.r+cap.dr*u+(l%3===1&&l<6?.027*sin(u*PI):0);
       const d=dx*dx+dy*dy+dz*dz;
       if(d>=r*r)continue;
       const limit=c.sleeve&&v<.205?grad(.01,.205,v):c.train?v0:1;
       const h=limit*(r/max(.00001,sqrt(d))-1)*.96;
       p.x+=dx*h;p.y+=dy*h;p.z+=dz*h;
       if(force&&k>.2&&d<r*r*.965){
          const prev=c.old[i];prev.lerp(p,.134*limit)
       }
    }
 }
 function relocate(c){
    const {n,x,old,goal,history,prevD,stress}=c;
    for(let i=0;i<n;i++){
       x[i].copy(goal[i]);old[i].copy(x[i]);history[i].copy(x[i]);prevD[i].setScalar(0);stress[i]=0
    }
    c.init=true;c.warm=.24;c.release=0
 }
 function computeLengths(c,a){
   const {goal,net,train,sock,sleeve}=c,{l0,I,J,axis,goalLen,eps,stress,opening,inv}=net;
   const e=a.elastic*.01,body=clamp(a.den/108),t=1-e;
   const warp=(sock?.102:.059)+e*(sock?.268:.335),bias=.44+.87*e,flex=.13+3.9*e+1.91*(1-body);
   const K=c.stiff;K[0]=warp*1.22;K[1]=warp*.727;K[2]=bias;K[3]=flex*2.18;K[4]=flex*1.44;
   const ratio=train?.846-.367*gather:sock?.97:.206;
   for(let k=0;k<net.len;k++){
      const pa=goal[I[k]],pb=goal[J[k]],x=pa.x-pb.x,y=pa.y-pb.y,z=pa.z-pb.z;
      const r=sqrt(x*x+y*y+z*z);
      goalLen[k]=max(.00023,l0[k]+(r-l0[k])*ratio);
      eps[k]=K[axis[k]]*inv[k]+opening[k]*27;
      stress[k]=0
   }
 }
 // XPBD distance constraints. Lambda survives the iterations of one step.
 // Shear is deliberately softer than the warp to allow bias-cut wrinkles.
 function project(c,passes){
   const {net,x,old,mass,n,goal,weight,uv,train,sock}=c;
   const {len,I,J,axis,goalLen,eps,stress,ma,opening}=net;
   const grip=active?.c===c?active:null,pinned=c.pin||null;
   const p=grip||pinned;
   const h=(grip?.tension||pinned?.tension||0);
   const stretch=conf.mats[c.slot].elastic*.01;
   for(let j=0;j<passes;j++){
     if(p)applyPin(c,p,j);
     const rev=j%2!==0;
     for(let l=rev?len-1:0;l>=0&&l<len;l+=rev?-1:1){
       if(opening[l]>.99)continue;
       const a=x[I[l]],b=x[J[l]],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
       const mag=sqrt(dx*dx+dy*dy+dz*dz+.00000000001);
       const err=mag-goalLen[l],q=eps[l],corr=(err-q*stress[l])/(1+q);
       stress[l]+=corr;
       let inc=corr/mag;
       if(j+1===passes&&axis[l]<=1&&err>0&&opening[l]<.05){
         const maxRatio=sock?.43+stretch*.78:.17+stretch*.38;
         inc=max(inc,(err-goalLen[l]*maxRatio)*.8/mag)
       }
       const u=ma[l]*inc,w=inc-u;
       a.x+=dx*u;a.y+=dy*u;a.z+=dz*u;
       b.x-=dx*w;b.y-=dy*w;b.z-=dz*w
     }
     if(j===1||j===passes-1){
       for(let i=c.width;i<n;i++){
         if(mass[i]<.0001)continue;
         const a=x[i];contact(c,i,a,h,j===passes-1);
         if(j===passes-1){
            const d=goal[i],r=c.sock?.78:train?1.91:2.83;
            const xx=a.x-d.x,yy=a.y-d.y,zz=a.z-d.z,rr=xx*xx+yy*yy+zz*zz;
            if(rr>r*r){
               const inv=r/sqrt(rr);a.set(d.x+xx*inv,d.y+yy*inv,d.z+zz*inv)
            }
         }
       }
     }
   }
 }
