// Embedded WASM has no network or operating-system imports. Use the pure
// JS reference path on file viewers which disable WebAssembly.
const FastWeave=(()=>{
   const src='@WEAVE_KERNEL@';
   let api=null,buff=null,head=0;
   if(!src||!globalThis.WebAssembly||location.search.includes('portableSolver'))return null;
   try{
      const bytes=Uint8Array.from(atob(src),s=>s.charCodeAt(0));
      api=new WebAssembly.Instance(new WebAssembly.Module(bytes),{}).exports;
      buff=api.memory.buffer;head=api.start()
   }catch(error){return null}
   const view=n=>{
      const offset=head;head+=4*n;
      if(head>buff.byteLength)throw Error('Weave buffer too small');
      return new Float32Array(buff,offset,n)
   };
   const body=view(16*15),arg=view(16);
   const put=(p,k,v)=>{p[k]=v.x;p[k+1]=v.y;p[k+2]=v.z};
   function updateBodies(){
      for(let i=0,k=0;i<bodies.length;i++,k+=16){
         const b=bodies[i];put(body,k,b.a);put(body,k+3,b.v);put(body,k+6,b.min);put(body,k+9,b.max);
         body[k+12]=b.s;body[k+13]=b.r;body[k+14]=b.dr
      }
   }
   function table(c){
      const {net,width,rows,uv,rest,n,inner,mass}=c;
      const rowsF=view(16*(rows+1)),nodes=view(32*n),edge=view(net.len*10);
      const ids=new Uint32Array(buff,edge.byteOffset,edge.length);
      for(let i=0,k=0;i<n;i++,k+=32){
         nodes[k+24]=mass[i];nodes[k+25]=inner?.[i]||0;nodes[k+30]=cos(TAU*uv[i][0]);nodes[k+31]=sin(TAU*uv[i][0])
      }
      for(let i=0,k=0;i<net.len;i++,k+=10){
         ids[k]=net.I[i];ids[k+1]=net.J[i];ids[k+2]=net.axis[i];
         edge[k+3]=net.l0[i];edge[k+4]=net.inv[i];edge[k+5]=net.ma[i]
      }
      return {rowsF,nodes,edge,cracks:false}
   }
   function advance(c,dt,p,grab,wind,wx,wz,e,air,density,damping){
      const {width,rows,x,old,goal,history,prevD,n,train,sleeve,sock,mass,normal,stress,weight,torn,net,slot}=c;
      const fast=c.fast??=table(c),{rowsF,nodes,edge}=fast;
      const base=SilkRig.rootLag(0,0,0),fx=base.x,fy=base.y,fz=base.z;
      const spin=SilkRig.rootLag(0,0,1,sleeve?.75:.51).x-fx,sw=silkW.value.w;
      for(let j=0,k=0;j<=rows;j++,k+=16){
         const v=j/rows;
         const free=sock?grad(0,.061,v)*(1-grad(.94,1,v)):grad(train?.139:.01,train?.62:.49,v);
         const drag=exp(-dt*((sock?8.3:2.51)+5.28*damping+(1-free)*2.35+density*.89+(c.warm>0?2.75:0)));
         const rate=sock?14.5+11.3*(1-e):train?5.32+(1-free)*9.8+(1-e)*1.528:3.15+7.3*(1-free)+(1-e)*1.53+(c.loop?.06:1.23);
         rowsF[k]=drag;rowsF[k+1]=dt*dt*rate*rate;rowsF[k+2]=sock?.05:free*(train?.49:.676)*(1.2-.56*density);
         rowsF[k+3]=free;
         if(sock)continue;
         rowsF[k+4]=(sleeve?11.28:8.97)*(1.02+.276*density);
         rowsF[k+5]=sw*1.8+1.72*silkLift.value.x+.713*(fy+sw*1.92);
         rowsF[k+6]=free*(.34+.66*v);
         const mag=wind*free*(.5+.67*v)*(.11+1.64*air)*(1-.49*density);
         const u=mag*(.82*sin(1.82*clock-3.71*v+.71*c.zone)+.47*sin(3.2*clock+3.52*v+c.zone)+.63*windBurst);
         const cross=.51*mag*sin(1.44*clock+c.zone);
         const a=clock*2.6-v*3.26,b=clock*2.32+v*3.8;
         const s=mag*.57*sin(a),q=mag*.57*cos(a),t=mag*.47*cos(b),r=mag*.47*sin(b);
         rowsF[k+8]=wx*u-wz*cross;rowsF[k+9]=wz*u+wx*cross;
         rowsF[k+10]=wx*s-wz*t;rowsF[k+11]=wz*s+wx*t;
         rowsF[k+12]=wx*q-wz*r;rowsF[k+13]=wz*q+wx*r;
         rowsF[k+14]=windBurst*.96*sin(1.47*clock);
         rowsF[k+15]=-windBurst*.96*cos(1.47*clock)
      }
      const warp=(sock?.102:.059)+e*(sock?.268:.335),bias=.44+.87*e;
      const flex=.13+3.9*e+1.91*(1-clamp(p.den/108));
      arg[0]=warp*1.22;arg[1]=warp*.727;arg[2]=bias;arg[3]=flex*2.18;arg[4]=flex*1.44;
      arg[5]=e;arg[6]=train?.846-.367*gather:sock?.97:.206;
      arg[7]=(train?.026:.012)+density*.043+damping*.017;
      arg[8]=dt*dt;arg[9]=(train?.042:.055)-silkLift.value.w;
      arg[10]=spin;arg[11]=sw*2.53;arg[12]=fx;arg[13]=fy;arg[14]=fz;arg[15]=grab?.tension||0;
      for(let i=0,k=0;i<n;i++,k+=32){
         put(nodes,k,x[i]);put(nodes,k+3,old[i]);put(nodes,k+6,goal[i]);
         put(nodes,k+9,history[i]);put(nodes,k+12,prevD[i]);
         if(sock)put(nodes,k+15,normal[i]);
         nodes[k+26]=weight[i];nodes[k+27]=torn[i];nodes[k+28]=0;nodes[k+29]=stress[i]
      }
      if(grab)applyPin(c,grab,0,nodes);
      if(c.hasTear||fast.cracks){
         for(let i=0,k=6;i<net.len;i++,k+=10)edge[k]=net.opening[i];
         fast.cracks=c.hasTear
      }
      const measure=grab||c.release>0||c.hasTear;
      api.solve(nodes.byteOffset,edge.byteOffset,rowsF.byteOffset,body.byteOffset,arg.byteOffset,width,rows,c.loop?1:0,slot,net.len,grab?7:sock?3:sleeve?5:4,grab?1:0,c.release>0?1:0,measure?1:0);
      for(let i=0,k=0;i<n;i++,k+=32){
         const a=x[i],b=old[i],d=prevD[i];
         a.x=nodes[k];a.y=nodes[k+1];a.z=nodes[k+2];
         b.x=nodes[k+3];b.y=nodes[k+4];b.z=nodes[k+5];
         history[i].copy(goal[i]);
         d.x=nodes[k+12];d.y=nodes[k+13];d.z=nodes[k+14];
         stress[i]=nodes[k+29]
      }
      if(grab){grab.stretch=mix(grab.stretch,arg[12],.27);grab.peak=mix(grab.peak,arg[13],.21)}
      if(fixed&&measure)for(let i=0,k=7;i<net.len;i++,k+=10)net.goalLen[i]=edge[k]
   }
   return {advance,updateBodies,get bytes(){return head-api.start()}}
})();
