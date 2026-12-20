// Keep each material coordinate fixed on a moving, skinned stocking.
// Redistribute the same courses over a shorter interval of the original leg.
// Read exclusively from the bind surface; repeated edits are reversible.
const rolls=(()=>{
 const state=[0,1].map(()=>({goal:0,at:0,velocity:0,last:0,chart:null}));
 const tops=values.wRollTop={value:new T.Vector2(2.86,2.86)};
 const dot=values.wDots={value:0};
 const limit=.89;
 function set(a,b,dots=dot.value){
   state[0].goal=clamp(a,0,limit);state[1].goal=clamp(b,0,limit);
   dot.value=Number(!!dots)
 }
 function save(){return [...state.map(o=>o.goal),dot.value]}
 function load(v){
   if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))set(0,0,0);
   else set(...v)
 }
 // Most slack lives near the welt. Preserve the heel and a continuous
 // first derivative where the pile feathers into the relaxed stocking.
 function row(v,s){
   if(!s||v>=1)return v;
   const k=min(.82,1.04*s),stem=1-k,rest=(1-s)*.094;
   const f=clamp(v/k),m=f*f*(3-2*f);
   const a=.053*grad(0,.15,s)*(1-.49*s);
   const d=s+(rest+.036)*v+a*m;
   const end=s+(rest+.036)*k+a;
   const x=max(0,(v-k)/stem);
   return v<k?d:end+(1-end)*x+(x*x-x)*(1-end-(rest+.036)*stem)*(.97-x*.52)
 }
 function gap(u,v){
   const a=TAU*u;
   return 2.86-2.5*row(v,state[0].last)-(2.059+.066*cos(a)+.034*cos(4*a))
 }
 function capture(geo){
   const {position:p,bodyID:b,bodyW:w}=geo.attributes;
   return {geo,p,b,w,x:p.array.slice(),id:b.array.slice(),wt:w.array.slice()}
 }
 function project(j,o,s){
   const c=panels[8+j],{U,N}=skins[j];
   if(!o.chart){
     const mesh=depthShells.find(x=>x.id===12+j);
     if(!mesh)return;
     o.chart=capture(mesh.display.geometry)
   }
   const {geo,p,b,w,x,id,wt}=o.chart;
   const dst=p.array,B=b.array,W=w.array,fade=grad(.002,.17,s),dome=grad(.04,.68,s);
   const cache=o.wave??=Array.from({length:U},(_,i)=>{
     const a=TAU*i/U;
     return [sin(a),cos(a),sin(3*a+.84*j),cos(2*a+.7),sin(5*a),cos(4*a)]
   });
   for(let r=0;r<=N;r++){
      const v=r/N,y=row(v,s)*N,lo=Math.floor(y),f=y-lo,hi=min(lo+1,N);
      const depth=(y/N-s)*2.5;
      const top=1-grad(.022,.166,depth);
      const tail=1-grad(.085,.22+.042*dome,depth);
      const envelope=tail*fade*(1-grad(.83,1,v));
      const ph=depth*89+v*5.6;
      const rad=.013+.0065*dome;
      for(let i=0;i<U;i++){
        const index=r*U+i,a=lo*U+i,z=hi*U+i;
        const [sn,cs,sa,ca,sc,cc]=cache[i];
        let pad=0,slant=0;
        if(envelope>.00001){
           const wav=sa*1.07+ca*.88+sc*.34;
           const roll=ph+wav*(.47+.7*sin(ph*.38+sa))+.58*sin(ph*.53+ca*1.75)+.44*cs;
           const ridge=.5+.5*cos(roll-.49);
           const lip=.014*top*bell((depth-.03)/.025);
           const yGap=2.86-2.5*y/N-(2.059+.066*cs+.034*cc);
           const ring=(j===0&&conf.look<5?grad(.056,.114,abs(yGap))*grad(.636,.705,2.86-2.5*y/N):1);
           pad=grad(.0,.020,depth)*envelope*ring*(.002+rad*(.21+1.12*ridge*(.91+.20*sa*cos(ph*.42)))+lip+.002*ca);
           slant=ring*envelope*(.012*ca+.008*sa+.003*sc+.0015*sin(roll))
        }
        dst[index*3]=mix(x[a*3],x[z*3],f)+sn*pad;
        dst[index*3+1]=mix(x[a*3+1],x[z*3+1],f)+slant;
        dst[index*3+2]=mix(x[a*3+2],x[z*3+2],f)+cs*pad;
        // Interpolate already normalised skin influences by joint id.
        const k=index*4;
        for(let m=0;m<4;m++){B[k+m]=id[a*4+m];W[k+m]=(1-f)*wt[a*4+m]}
        if(f>0)for(let m=0;m<4;m++){
          const alpha=wt[z*4+m]*f;if(!alpha)continue;
          const bone=id[z*4+m];let q=0;
          while(q<3&&W[k+q]>0&&B[k+q]!==bone)q++;
          B[k+q]=bone;W[k+q]+=alpha
        }
      }
   }
   geo.computeVertexNormals();
   for(const att of [p,b,w])att.needsUpdate=true;
   for(let i=0;i<c.n;i++){
     const [u,v]=c.uv[i],a=round(v*N)*U+round(u*U);
     c.rest[i].fromBufferAttribute(p,a);
     for(let m=0;m<4;m++){
       c.skinI[4*i+m]=B[4*a+m];c.skinW[4*i+m]=W[4*a+m]
     }
   }
   const net=c.net;
   for(let k=0;k<net.len;k++){
     net.l0[k]=max(.00001,c.rest[net.I[k]].distanceTo(c.rest[net.J[k]]));
     if(c.fast)c.fast.edge[10*k+3]=net.l0[k]
   }
   tops.value.setComponent(j,2.86-2.5*s);
   o.last=s;c.init=false;c.release=0;c.relax=null;
   if(!j){c.ring=undefined;materials()}
 }
 function advance(n){
   for(let j=0;j<2;j++){
     const o=state[j],available=conf.sock&&!conf.cut&&conf.look<7;
     const target=available?o.goal:0;
     if(!available){o.at=0;o.velocity=0}
     const freq=active?.sliding&&active.zone===8+j?32:18;
     for(let k=0;k<n;k++){
        o.velocity=(o.velocity+(target-o.at)*freq*freq/90)/(1+2*freq/90);
        o.at=clamp(o.at+o.velocity/90,0,limit);
     }
     if(abs(target-o.at)<.00016&&abs(o.velocity)<.011){o.at=target;o.velocity=0}
     if(o.at!==o.last&&(abs(o.at-o.last)>.00006||o.at===target))project(j,o,o.at)
   }
 }
 function move(p){
    if(!p.c.sock||conf.cut||p.burst)return false;
    // Use distance along the fitted leg, not just the texture coordinate.
    // On a folded welt 7% of the chart may correspond to only two pixels.
    if(!p.sliding&&2.5*(row(p.clickV,state[p.zone-8].last)-state[p.zone-8].last)>.164)return false;
    const o=state[p.zone-8],d=-p.raw.y;
    if(!p.sliding){
      if(abs(d)<.057||abs(d)<.86*Math.hypot(p.raw.x,p.raw.z))return false;
      p.sliding=true;p.baseHeight=o.last;p.target.setScalar(0);p.aim.setScalar(0);
      p.c.release=0;p.c.relax=null
    }
    o.goal=clamp(p.baseHeight+(d-.031*Math.tanh(d/.02))/2.5,0,limit);
    p.c.hold=false;p.force=clamp(abs(o.goal-o.at)*3+.11);
    p.tension=p.force;p.stretch=0;hooks.drag?.(p);
    return true
 }
 return {state,set,save,load,move,advance,gap,row,get dots(){return dot.value}}
})();
