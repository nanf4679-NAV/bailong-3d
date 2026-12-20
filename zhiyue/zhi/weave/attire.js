 // Alternate outer garments. Use the same material-space coordinates for
 // each skirt panel, piping and lining so pulling one seam carries its trim.
 {
   const label=(o,k)=>{o.traverse(n=>{if(n.isMesh)n.robe=k});return o};
   for(const o of p.children)if(o!==train)label(o,2);
   bodice.robe=1;
   const ramp3Upper=t=>{const f=clamp((t-.821)/.129);return f*f*(3-2*f)};
   function insert(k,U,N,fn){
     const chart=[];
     const o=surf(train,silk,U,N,(u,v)=>{
        const [s,t,d]=fn(u,v);chart.push(s,1-t);
        return dress(s,t,d*(1-ramp3Upper(t))-.018*ramp3Upper(t))
     },{both:true});
     o.clothChart=new Float32Array(chart);o.robe=k;return o
   }
   function flap(k,U,N,fn){
     insert(k,U,N,fn);
     for(const [t0,t1] of [[0,.015],[.045,.051]]){
       insert(k+1,U,2,(u,v)=>{
          let [s,t,d]=fn(u,mix(t0,t1,v));return [s,t,d+.005]
       })
     }
   }
   function edge(k,fn,n=68,r=.006){return label(trim(p,silverHi,fn,r,n),k)}
   function face(k,fn,U=72,N=18){return label(surf(p,silk,U,N,fn,{both:true}),k)}
   function bead(k,pt,size=.016){label(ball(p,silverHi,...pt,size,size,size,10),k)}
   function claspAt(k,pt,size){
     const stone=label(drop(p,...pt,size,size*1.51,opal),k-2);stone.traverse(n=>{if(n.name==="Rose_cut")n.robe=k})
   }
   // Raised metal filigree follows the neckline, with a separate faceted stone.
   function crest(id,v,lift,rays,width,height){
      const at=(x,y,z=0)=>top(x*width,v+y*height,lift+z);
      for(let i=0;i<rays;i++){
         const a=i*TAU/rays;
         edge(id+2,t=>{
            const s=sin(t*PI),l=.17+.82*s,w=.172*sin(2*t*PI);
            return at(l*sin(a)+w*cos(a),l*cos(a)-w*sin(a),.012*s)
         },23,.0048);
         bead(id+2,at(1.014*sin(a),1.014*cos(a),.013),.009)
      }
      claspAt(id+4,at(0,0,.038),.084)
   }
   // Vermilion crossed lapels, a deep gathered waistband and brocade aprons.
   for(const s of [-1,1]){
      const lapel=(u,v,d=0)=>{
        const a=s*(-.99+1.955*u)+.012;
        return top(a,.61+.351*u+.054*(v-.5),.053+.008*s+.012*sin(PI*v)+d)
      };
      face(11,lapel);
      for(const v of [0,.16,1])edge(12,u=>lapel(u,v,.004));
      for(let i=1;i<9;i++)bead(12,lapel(i/10,.68,.006),.009)
   }
   for(let k=0;k<2;k++){
     const sash=(u,v,d=0)=>top(u*TAU,.191+.106*v+.044*(k?1:-1)*sin(u*TAU),.033+k*.021+.013*sin(v*PI)+d);
     face(k?11:13,sash,104,16);
     for(let j of [0,1])edge(12,u=>sash(u,j,.002),112)
   }
   crest(10,.246,.095,8,.30,.058);
   crest(10,.817,.088,5,.197,.034);
   for(let s of [-1,1]){
      edge(12,t=>top(s*(.11+.74*t),.243-.057*sin(PI*t)+.036*t*s,.104),49,.004);
      for(let i=1;i<8;i++){let t=i/8;bead(12,top(s*(.11+.74*t),.243-.057*sin(PI*t)+.036*t*s,.105),.008)}
   }
   for(let j=0;j<6;j++){
     const start=j/6;
     flap(15,40,46,(u,v)=>{
        const s=start+(.003+u*.994)/6;
        const lo=.185+.104*(1-sin(PI*u))+.069*sin(j*1.97);
        return [s,mix(lo,.976,v),.031+.049*(1-v)*sin(PI*u)+.011*cos(6*PI*u)]
     });
   }
   // Kingfisher: layered lotus leaves with an undulating silver selvage.
   for(let row=0;row<2;row++){
      const collarLeaf=(u,v,d=0)=>{
        const a=u*TAU;
        const base=.764+.049*row+.062*(1-cos(a))-.056*cos(6*a+.5*row);
        return top(a,mix(base,.985,v),.049+.042*row+.067*(1-v)+d)
      };
      face(row?21:23,collarLeaf,156,22);
      for(const v of [0,.113])edge(22,u=>collarLeaf(u,v,.004),164);
      for(let j=0;j<6;j++)bead(22,collarLeaf((j-.5*row/TAU)/6,0,.004),.019)
   }
   crest(20,.745,.178,7,.235,.044);
   for(let j=0;j<3;j++){
     const band=(u,v,d=0)=>top(TAU*u,.168+.038*j+.036*v+.026*cos(3*TAU*u+j*.83),.037+.024*sin(v*PI)+d);
     face(j===1?21:23,band,92,8);edge(22,u=>band(u,.06,.004),96,.004)
   }
   claspAt(24,top(0,.242,.077),.089);
   for(let row=0;row<2;row++){
     for(let j=0;j<9;j++){
       flap(row?27:25,30,32,(u,v)=>{
          const s=(j+.004+.992*u)/9;
          const lo=.346+.23*row+.08*sin(4*PI*s+row)+.157*(1-Math.pow(Math.max(.00001,sin(PI*u)),.63));
          return [s,mix(lo,.978,v),.034+.047*row+.081*(1-v)*sin(PI*u)+.009*cos(TAU*3*u)]
       })
     }
   }
   // Astral: dark fitted waist, pale wing-shaped lapels and a scalloped
   // half-overskirt with two graduated arcs of celestial points.
   const basque=(u,v,d=0)=>{
      const a=u*TAU;
      return top(a,mix(.099+.055*(1-cos(3*a)),.451+.037*cos(4*a),v),.052+.019*sin(PI*v)+d)
   };
   face(31,basque,128,28);
   for(let v of [0,.06,.934,1])edge(32,u=>basque(u,v,.003),128);
   for(let j=0;j<14;j++)edge(32,v=>basque((j+.28*sin(v*PI))/14,v,.005),32,.004);
   for(let s of [-1,1]){
      const lapel=(u,v,d=0)=>top(s*(.045+1.51*u),.64+.242*u+.154*v*(1-u)+.078*sin(PI*u),.046+.075*u+.035*sin(PI*v)+d);
      face(33,lapel);
      for(let v of [0,.17,1])edge(32,u=>lapel(u,v,.004));
      for(let i=1;i<12;i++)bead(32,lapel(i/12,.28,.009),.013)
   }
   crest(30,.334,.092,8,.279,.069);
   crest(30,.788,.118,4,.162,.039);
   for(const s of [-1,1])for(let j=0;j<2;j++){
      const chain=t=>top(s*(.065+.9*t),.794+.077*t-(.094+.037*j)*sin(PI*t),.089+.017*j);
      edge(32,chain,55,.0036);
      for(let i=1;i<11;i++)bead(32,chain(i/11),i%3?.005:.011)
   }
   // Peach blossom: an asymmetrical ballet skirt with three flounces.
   // Keep a separate upper edge for each row; the gathered lower edges
   // ride on the same moving cloth coordinates, including the turned hems.
   for(let j=0;j<3;j++){
      flap(45+(j===1?2:0),224,16,(u,v)=>{
         const a=u*TAU,b=22*a+1.47*j;
         const t=.058+.226*j+.034*cos(9*a-j*.43)+.015*sin(b);
         return [u,mix(t,t+.323,v),.042+.029*j+(.079+.054*cos(b))*(1-v)**2]
      })
   }
   const ribbon=(a,v,d=0)=>top(TAU*a,.154+.159*v+.04*sin(TAU*a),.048+.02*sin(PI*v)+d);
   face(41,ribbon,116,14);
   for(const v of [0,.077,.92,1])edge(42,u=>ribbon(u,v,.003),104);
   for(let s of [-1,1]){
      const bow=(u,v,d=0)=>{
         const t=sin(PI*u),f=.5-v;
         const bend=.038*sin(TAU*u),scale=.22+.78*pow(t,.76);
         const width=.042+.61*t-.082*f*f*t+.037*f;
         const arc=.136+.074*t+.079*sin(TAU*u)+.016*cos(TAU*v*2+.44)*scale;
         return top(s*width,.223+.046*t+.114*f*scale+.25*bend,arc+d)
      };
      face(43,bow,54,15);
      for(let v of [0,1])edge(42,u=>bow(u,v,.005),48);
      const fold=(u,v,d=0)=>top(s*(.033+u*1.38),.72+.127*u+.072*v+.026*sin(u*PI*3),.045+.039*v+.027*sin(PI*u*10)*v*v+d);
      face(43,fold,80,12);
      edge(42,u=>fold(u,1,.002),78);
      for(let j=0;j<9;j++)bead(42,fold(j/9,.174,.008),.012);
   }
   const knotWrap=(u,v,d=0)=>top((u-.5)*.247,.19+.068*v,.274+.024*sin(u*PI)+.018*sin(v*PI)+d);
   face(41,knotWrap,28,13);
   for(let u of [.02,.98])edge(42,v=>knotWrap(u,v,.005),20,.004);
   claspAt(44,top(0,.224,.322),.077);
   claspAt(44,top(0,.728,.107),.093);
   const starSkirt=(u,v)=>{
      const low=.193+.41*Math.pow(Math.abs(u*2-1),2.8)+.083*cos(TAU*7*u);
      return [.027+.946*u,mix(low,.973,v),.049+.033*(1-v)*cos(13*TAU*u)]
   };
   flap(35,196,52,starSkirt);
   for(let j=0;j<7;j++){
      insert(36,42,2,(u,v)=>starSkirt((j+u)/7,.132+.018*v-.071*sin(PI*u)));
   }
 }
