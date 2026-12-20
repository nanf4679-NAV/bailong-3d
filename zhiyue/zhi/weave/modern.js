// New patterns drafted in the neutral bind pose, before the rib cage turns.
// Tags ending in 1 / 2 / 3 / 4 are shell, blouse, facing and hardware.
{
 const mark=(o,key)=>{o.traverse(m=>{if(m.isMesh)m.robe=key});return o};
 const patch=(key,fn,U=68,N=18)=>mark(surf(p,silk,U,N,fn,{both:true}),key);
 const piping=(key,fn,d=.006,n=42)=>mark(trim(p,silk,fn,d,n),key);
 const button=(key,pt,r)=>mark(ball(p,silverHi,...pt,r,r,.66*r,16),key);
 const band=(key,y1,y2,r=.055)=>patch(key,(u,v)=>top(u*TAU,mix(y1,y2,v),r+.006*sin(PI*v)),112,8);
 const line=(key,pts,r)=>piping(key,t=>top(...interpolate(pts,t)),r);
 const eased=x=>{const t=clamp(x);return t*t*(3-2*t)};
 // The foundation's corsage and shoulder stations, with turn-space ease
 // taken out before cutting the jacket. Use the same chart for each detail.
 const dressBlock=[
  [3.948,.516,.297,.336],[4.152,.491,.288,.314],[4.35,.428,.276,.271],
  [4.576,.357,.249,.233],[4.773,.335,.254,.218],[4.961,.352,.263,.234],
  [5.109,.384,.282,.254],[5.244,.404,.321,.253],[5.37,.41,.304,.242],
  [5.496,.424,.251,.222],[5.628,.446,.189,.171],[5.722,.29,.143,.139],[5.785,.136,.108,.115]
 ];
 const top=(a,v,d=0)=>{
    const [y,cx,cz]=interpolate(rows,v),[,w,f,b]=interpolate(dressBlock,v);
    const x=sin(a),z=cos(a),front=max(z,0);
    const arch=.067*bell((y-5.247)/.221)*(.56+.44*bell((abs(x)-.42)/.396));
    const tuck=bell((y-4.549)/.28);
    const pressure=bell((y-4.266-.069*cos(3*a))/.063)*.007;
    const dart=-.005*bell((abs(x)-.688-.052*tuck)/.037)*bell((y-4.86)/.52);
    const ripple=.006*tuck*sin(27*y+5*cos(a*3))*(.29+.71*abs(x));
    let ease=d+pressure+dart+ripple;
    return [cx+x*(w+ease),y+.03*x*x*rampNeck(y),cz+z*((z>0?f:b)+ease+front*arch)]
 };
 // Each skirt is its own closed tube. Use separate vertices at the back
 // seam for the rest chart, and the original solver's full vertical range.
 function skirtPanel(key,N,M,fn){
    const chart=[];
    const skirt=surf(train,silk,N,M,(u,v)=>{
       let [a,b,d]=fn(u,v);
       chart.push(a,1-b);
       const phi=(a-.5)*TAU,s=sin(phi),c=cos(phi);
       let y,x,z,w,f,back;
       if(key<60){
          [y,x,z,w,f,back]=interpolate([
             [2.24,.021,.054,.554,.815,.728],[2.71,.035,.035,.592,.744,.651],
             [3.23,.04,.02,.596,.608,.554],[3.62,.059,.00,.58,.471,.466],
             [3.94,.068,0,.554,.363,.389],[4.19,.066,0,.522,.341,.356],
             [4.402,.049,0,.472,.313,.328],[4.536,.043,0,.414,.296,.293]
          ],b);
          w+=.008*cos(4*phi);
          // The two thighs are staggered. Align the front and back
          // panels to their shared diagonal in the bind pose.
          z-=.213*s*(1-eased((b-.07)/.508));
          y+=.022*(1-b)*cos(2*phi);
          d+=.0035*sin(phi*8+6*b)*(1-b);
       }else{
          [y,x,z,w,f,back]=interpolate([
             [2.712,.035,.012,.841,.904,.835],[2.983,.043,.005,.761,.793,.731],
             [3.341,.052,0,.68,.633,.577],[3.694,.057,0,.602,.492,.478],
             [4.031,.069,0,.557,.405,.391],[4.288,.064,0,.505,.351,.342],
             [4.556,.04,0,.397,.286,.298]
          ],b);
          const phase=(a*22+.046*b+.053*sin(3*phi))*TAU;
          const fold=(Math.atan2(sin(phase),.13+cos(phase))*.32-.24*cos(phase));
          d+=(.084*fold+.034*cos(5*phi-.7*b))*(1-eased((b-.05)/.83));
          y+=.042*sin(phi*5+.3)*(1-b)
       }
       return [x+(w+d)*s,y,z+((c>0?f:back)+d)*c]
    },{both:true});
    skirt.robe=key;skirt.clothChart=new Float32Array(chart)
 }
 skirtPanel(55,132,58,(u,v)=>[u,v,0]);
 skirtPanel(65,308,54,(u,v)=>[u,v,0]);
 for(const t of [.046,.078])skirtPanel(62,308,3,(u,v)=>[u,t+.012*v,.006]);
 // Tailored blazer. White placket, stand collar, notched revers, two
 // narrow welt pockets and a buttoned centre overlap.
 for(const K of [50,60,70]){
    const office=K===50,sail=K===60;
    if(!sail)for(const s of [-1,1]){
       patch(K+1,(u,v)=>{
          const a=s*(.59+1.987*u);
          const bulge=sin(u*PI);
          const pt=top(a,.598+.384*v,.051+bulge*(.043+.034*v));
          pt[1]+=.023*bulge*v;
          return pt
       },44,24)
    }
    patch(K+2,(u,v)=>top(u*TAU,mix(K===70?.256:.181,.983,v),.029+(sail?.032:.008)+.016*(1-v)**3),128,90);
    if(!sail){
       // Fold the tape back into each jacket edge, sharing the very same
       // vertex rows and skin weights. The zip cannot float off on profile.
       const chart=[],U=office?140:150;
       const coat=patch(K+1,(u,v)=>{
         const seam=office?-.042+.971*eased((v-.405)/.6):.36+.228*v;
         let d=.071+.036*(1-v)**4+.022*eased((v-.73)/.27);
         let a=mix(seam,TAU-seam,u);
         if(!office){
           const k=round(min(u,1-u)*U),side=u<.5?1:-1;
           let along;
           if(k<5){
             along=[.018,.001,0,.009,.056][k];
             d+=[-.031,-.016,.002,.009,.007][k];
             chart.push([-.03,-.018,0,.009,.056][k],v,-3.375)
           }else{
             along=mix(.075,PI-seam,(k-5)/70);
             chart.push(along,v,-3.375)
           }
           a=side*(seam+along)
         }
         return top(a,mix(office?.046:.262,.968,v),d)
       },U,94);
       if(!office)coat.neutralChart=new Float32Array(chart)
    }
    for(const side of [-1,1]){
       const s=side;
       if(office){
         const lapel=(u,v,d=0)=>{
            const a=interpolate([[.013,.006],[.152,.193],[.313,.327],[.546,.447],[.681,.508],[.756,.168],[.79,.418],[.923,.274],[1.052,.013]],v);
            return top(s*(a[0]+u*a[1]),mix(.428,.974,v),.087+.014*(1-u)+.006*sin(v*PI)+d)
         };
         patch(53,lapel,20,78);
         piping(53,t=>lapel(.035,t,.002),.004);
         for(let j=0;j<15;j++)piping(51,t=>lapel(.876,.072+.055*j+.024*t,.003),.0017,4);
         piping(51,t=>lapel(.928,t,.004),.0037);
         const shirt=(u,v)=>top(s*(.061+.68*u),.842+.136*v+.106*u*(1-v),.082);
         patch(52,shirt,30,12);
         const pocket=(u,v)=>top(s*(.39+.745*u),.229+.027*v-.045*u,.091);
         patch(53,pocket,36,6);piping(51,t=>pocket(t,.996),.005);
         line(53,[[s*1.142,.091,.098],[s*1.096,.307,.081],[s*1.159,.61,.078],[s*1.287,.793,.085]],.004)
       }else if(sail){
          const marine=(u,v,d=0)=>{
             const a=u*PI*s;
             const low=.611+.205*eased(u*2.1)-.136*eased((u-.53)*2.13);
             return top(a,mix(low,.987,v),.104+.021*(1-v)+d)
          };
          patch(63,marine,104,26);
          for(const v of [.067,.172])piping(62,u=>marine(u,v,.004),.007,91);
          const bow=(u,v)=>top(s*(.018+.495*sin(u*PI)),.633+(.5-v)*(.044+.108*sin(u*PI))+.028*sin(u*PI),.149+.047*cos(PI*u));
          patch(66,bow,48,12);
          patch(66,(u,v)=>top(s*(.016+.25*u+.189*v),.644-.194*v+.016*sin(PI*u),.148+.042*v+.019*cos(PI*u)),15,28)
       }else{
          for(let i=1;i<6;i++)piping(72,u=>top(s*(.59+.56*u),.794+i*.012+.084*u,.12),.005);
          line(73,[[s*.575,.297,.103],[s*.804,.392,.103],[s*.891,.445,.092]],.012)
       }
    }
    if(office){
       for(let j=0;j<3;j++)button(54,top(.016,.432-.119*j,.079+.028*j*j/5),.025);
       for(let j=0;j<4;j++)button(54,top(.012,.767-.081*j,.052),.011);
       line(54,[[.67,.71,.119],[.806,.701,.118],[.955,.743,.114]],.005);
       button(54,top(.681,.715,.12),.019)
    }else if(sail){
       mark(ball(p,silk,...top(0,.63,.191),.067,.073,.048,24),66);
       band(63,.195,.253,.102);
       piping(62,t=>top(TAU*t,.216,.112),.005,100)
    }else{
       band(71,.23,.299,.126);
       for(let j=0;j<3;j++)piping(72,u=>top(u*TAU,.246+.016*j,.14),.004,108);
       patch(71,(u,v)=>collar(u*TAU,v,.053+.05*sin(v*PI)),74,26);
       piping(73,u=>collar(u*TAU,.968,.061),.011,68)
    }
 }
}
