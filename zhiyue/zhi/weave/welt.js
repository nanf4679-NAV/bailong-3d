// Two moving attachment frames. A tangential pull turns the welt and
// transmits a smaller shear through the leg. When the grip releases,
// the spring is still integrated in the same 90 Hz clock as the cloth.
const welt=(()=>{
 const state=[0,1].map(()=>({i:0,u:0,turn:0,slip:0,bite:0,spin:0,dy:0,speed:0}));
 const axes=Array.from({length:6},()=>new T.Vector4());
 values.wWelt={value:axes};
 const n=V(),up=V(),tan=V();
 function spring(s,k,v,goal,f,d){
    const dt=1/90;
    s[v]=(s[v]+dt*f*f*(goal-s[k]))/(1+dt*f*d);s[k]+=dt*s[v];
    if(!goal&&abs(s[k])<.00003&&abs(s[v])<.0005)s[k]=s[v]=0
 }
 function advance(reset){
   for(let j=0;j<2;j++){
      const c=panels[j+8],s=state[j],g=active?.c===c?active:c.pin;
      const enabled=conf.sock&&!conf.cut&&conf.look<7&&!values.clay.value&&anatomy.settings.enabled;
      const hold=enabled&&g&&!g.sliding&&!g.burst&&g.clickV<.172;
      if(!enabled||reset){for(const k of Object.keys(s))s[k]=0}
      if(hold){s.u=g.u;s.i=round(s.u*c.cols)%c.cols}
      const o=c.centers[0];
      up.copy(o).sub(c.centers[3]).normalize();
      tan.subVectors(c.bind[c.ix(s.i+1,0)],c.bind[c.ix(s.i-1,0)]).normalize();
      n.crossVectors(tan,up).normalize();
      const amt=hold?(1-grad(.022,.172,g.clickV))*clamp(anatomy.settings.amplitude,0,1.28):0;
      const x=amt?g.raw.dot(tan):0,y=amt?g.raw.dot(up):0;
      const stress=amt?Math.tanh(g.dist*9):0;
      const damp=clamp(anatomy.settings.damping,.66,1.5);
      spring(s,'turn','spin',amt*.288*Math.tanh(x/.144),hold?29:16,hold?1.79:1.26*damp);
      spring(s,'slip','dy',amt*.054*Math.tanh(y/.131),hold?26:15,hold?1.91:1.45*damp);
      spring(s,'bite','speed',amt*stress,hold?34:19,hold?1.8:1.53*damp);
      axes[3*j].set(o.x,o.y,o.z,s.turn);
      axes[3*j+1].set(up.x,up.y,up.z,s.slip);
      axes[3*j+2].set(n.x,n.y,n.z,s.bite);
   }
 }
 return {advance,state}
})();
