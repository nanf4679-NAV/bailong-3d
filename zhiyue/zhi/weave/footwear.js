   // An elevated counter and a tapered heel. The shoe and skinned foot
   // share the arch deformation, but the heel tip stays on the floor.
   const day=(o,n)=>{o.traverse(v=>{if(v.isMesh)v.robe=n});return o};
   day(lathe(shoe,silk,[[.062,0,-.061,.021,.021],[.092,0,-.061,.019,.019],[.185,0,-.06,.022,.024],[.253,0,-.051,.038,.041],[.31,0,-.041,.078,.074],[.329,0,-.03,.092,.094]],38,5),57);
   day(lathe(shoe,silverHi,[[.059,0,-.061,.022,.022],[.081,0,-.061,.022,.022]],28,2),54);
   // Padded heel counter and piping. Keep the leather closed around
   // the foot through the raised heel, even during a pointed toe.
   day(lathe(shoe,silk,[[.387,0,.009,.096,.119],[.452,0,.008,.106,.143],[.49,0,.003,.109,.137],[.516,0,-.005,.109,.124],[.537,0,-.009,.101,.113]],56,5),57);
   day(trim(shoe,silverHi,t=>[.112*sin(TAU*t),.507-.019*cos(TAU*t),-.003+.137*cos(TAU*t)],.004,64,true),54);
   for(const K of [60,70,80]){
      if(K===60)day(lathe(shoe,silk,[[.061,0,-.052,.075,.066],[.11,0,-.033,.088,.09],[.145,0,-.023,.089,.098]],28,3),K+7);
      if(K===60){
         day(surf(shoe,silk,18,8,(u,v)=>profile((u-.5)*2.83,.415+.127*v,.012),{both:true}),67);
         day(trim(shoe,silverHi,t=>profile((t-.5)*.91,.474,.028),.008,22),64)
      }else{
         day(surf(shoe,silk,44,56,(u,v)=>{
           const [z,x,w,b]=interpolate(last,v);
           const a=TAU*u,k=Math.sign(cos(a))*pow(abs(cos(a)),.31);
           const base=.059+.043*pow(v,8);
           return [x+(w+.005)*1.04*Math.sign(sin(a))*pow(abs(sin(a)),.49),mix(base,b+.051,.5+.5*k),z]
         },{loop:true,caps:true,rev:true}),K+7);
         for(let side of [-1,1]){
           for(let k=0;k<2;k++)day(trim(shoe,silk,t=>{
             const v=.252+.194*t+.075*k;
             return profile(side*(1.98-1.2*t),v,.012)
           },.011,22),K===80?86:71)
         }
         for(let j=0;j<4;j++)day(trim(shoe,silk,t=>profile((t-.5)*1.504,.38+.056*j,.016),.008,24),K===80?82:73);
         day(lathe(shoe,silk,[[.196,0,.029,.11,.144],[.283,0,.012,.116,.143],[.384,0,-.015,.118,.136],[.435,0,-.025,.115,.136],[.449,0,-.027,.101,.123]],42,5),K+7);
         day(trim(shoe,silk,t=>[.118*sin(t*TAU),.415+.009*cos(t*TAU),-.028+.136*cos(t*TAU)],.009,38,true),K===80?86:71)
      }

      if(K===80){
         // Moulded outsole channel, stitched quarters and crossed laces.
         for(const side of [-1,1]){
            day(trim(shoe,silk,t=>{const [z,x,w,b]=interpolate(last,.105+.761*t);
              return [x+side*(w+.007)*1.052,b+.014,z]},.005,48),88);
            day(surf(shoe,silk,28,9,(u,v)=>profile(side*(1.21+.55*v),.152+.391*u+.096*v,.01),{both:true}),88);
            for(let i=0;i<4;i++){
              const v=.316+.062*i;
              day(trim(shoe,silk,t=>profile(side*(1.-2*t)*.802,v+.052*t,.021+.006*side),.008,21),82);
              day(ball(shoe,silverHi,...profile(side*.801,v,.018),.014,.012,.014,12),86)
            }
         }
      }
   }
