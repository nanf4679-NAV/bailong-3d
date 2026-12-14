function costume(parent){
 const p=group(parent,'Frost_silk');
 // Collar, shoulders and fitted bodice
 let rows=[
  [3.948,.076,0,.492,.358,.365],[4.152,.071,0,.506,.343,.328],[4.35,.063,-.004,.475,.322,.305],
  [4.576,.043,-.003,.366,.253,.265],[4.773,.021,.003,.294,.217,.221],[4.961,.008,.008,.317,.231,.232],
  [5.109,-.006,.007,.362,.274,.253],[5.244,-.013,.01,.398,.345,.245],[5.37,-.023,.009,.393,.347,.223],
  [5.496,-.034,.005,.336,.259,.216],[5.628,-.042,.012,.286,.209,.223],[5.722,-.044,.013,.216,.155,.171],[5.785,-.048,.016,.137,.121,.129]
 ];
 const rampNeck=y=>clamp((y-5.62)/.123);
 // Tension lines spring from the six frog closures. The diagonal lower folds
 // fan out from the hip knot and the laced panel at the side of the waist.
 function tucks(a,v,y){
   const ang=abs(atan2(sin(a),cos(a))),k=sin(a);
   let d=0,shade=0;
   const roll=(q,str)=>{
     const ridge=bell(q),gutter=bell((q+.94)*1.16);
     d+=str*(ridge-.25*gutter);
     shade+=str*(24*gutter-5*ridge)
   };
   if(ang<1.28&&v>.4){
     for(let j=0;j<6;j++){
       const u=v-.836+j*.065;
       const line=.052*ang+.022*sin(ang*4+j*1.12)*ang;
       roll((u-line)/(.009+.016*ang),(.009+.002*sin(j*3.9))*bell((ang-.214)/.279))
     }
   }
   roll((y-5.094-.087*k*k+.014*cos(k*5))/.044,.018*bell((ang-.598)/.572));
   roll((y-5.009-.068*k*k)/.028,.012*bell((ang-.383)/.422));
   roll((y-4.647-.199*(ang-.83)-.127*(ang-.49)**2)/.044,.021*bell((ang-.799)/.462));
   roll((y-4.539-.136*(ang-.63))/.032,.015*bell((ang-.823)/.36));
   roll((y-4.326-.201*(ang-.43)**2-.046*k)/.053,.025*bell((ang-.55)/.614));
   roll((y-4.20-.151*(ang-.29)**2-.042*k)/.038,.022*bell((ang-.39)/.59));
   const under=bell((y-5.075-.125*(k-.342)**2)/.061,(ang-.54)/.763);
   return [d,shade+.36*under+.091*bell((y-4.976)/.081,(ang-.648)/.66)]
 }
 function top(a,v,d=0){
   const [y,x,z,w,f,b]=interpolate(rows,v),s=sin(a),c=cos(a);
   const [pinch]=tucks(a,v,y);
   const round=.047*bell((y-5.269)/.177)*max(c,0)+.074*bell((y-5.254)/.146)*cos((abs(s)-.526)*4.28)*max(c,0)
     +.032*bell((y-5.214)/.145,(s-.816)/.333)*max(c,0);
   const sweep=pinch+round+.054*bell((y-5.259)/.156,(s-.879)/.272)+.005*bell((y-4.713)/.347);
   return [x+s*(w+d+sweep),y+.03*abs(s)**2*rampNeck(y),z+c*((c>0?f:b)+d+sweep)]
 }
 surf(p,silk,172,192,(u,v)=>{
   const a=TAU*u,q=top(a,v);
   const shade=tucks(a,v,q[1])[1];
   return [...q,fade(0xfffcff,0x9986be,.075+shade)]
 },{loop:true,both:true});

 const collar=(a,t,d=0)=>{
   const r=.147+.054*(1-t)**2+.003*pow(t,5)+d;
   return [-.044-.006*t+r*sin(a),5.719+.169*t-.031*cos(a)+.007*sin(a)*t+.071*pow(abs(sin(a)),3.1)*(1-t)**2,.016+.008*t+(.988-.034*t)*r*cos(a)]
 };
 surf(p,moon,68,22,(u,v)=>collar(u*TAU,v),{loop:true,both:true});
 for(let j of [0,.119,.886,1]){
   trim(p,j===1||!j?silver:silverHi,t=>collar(t*TAU,j),j===1||!j?.0076:.0032,50,true)
 }
 const ruyi=brocade(p,collar,'Cloud_collar');
 for(let j=0;j<8;j++)ruyi.bloom((j+.5)*TAU/8,.13,.437,.715,.363);
 ruyi.finish();
 knot(p,-.049,5.766,.207,.057);
 for(const s of [-1,1]){
   trim(p,silver,t=>top(s*(.07+1.221*pow(t,.944)),1-.496*t,.008),.011,48);
   trim(p,silverHi,t=>top(s*(.119+1.225*pow(t,.944)),1-.496*t,.009),.006,48);
   for(let j=0;j<4;j++){
     trim(p,silver,t=>top(s*(.846+.438*(j%2?1-t:t)),.185+.076*(j+t),.012),.007,24)
   }
   trim(p,metalDark,t=>top(s*.842,.085+t*.406,.007),.006,29);
   trim(p,silverHi,t=>top(s*1.282,.107+t*.392,.004),.008,29)
 }
 for(let j=0;j<6;j++){
   const v=.836-j*.065,pt=top(0,v,.011);
   const scale=j===0?.089:.061;
   const a=drop(p,...pt,scale,j?.093:.104,j%2?silverHi:moon);
   let p0=top(0,v+.01),p1=top(0,v-.01);
   a.rotation.x=atan2(p0[2]-p1[2],p0[1]-p1[1]);
   for(let s of [-1,1])trim(p,silver,t=>top(s*(.003+.17*sin(t*PI)),v-.041*t,.013),.00365,12)
 }
 const clasp=top(0,.435,.023);
 drop(p,...clasp,.087,.138,opal);
 const dart=brocade(p,top,'Vine_damask');
 for(let s of [-1,1]){
   const leaf=(pts,w,col)=>dart.line(pts.map(([a,b])=>[a*s,b]),w,col,.0052,.936,25);
   leaf([[.012,.362],[.142,.331],[.361,.284],[.541,.296],[.594,.33],[.495,.354],[.427,.336],[.476,.323],[.49,.334]],.007,0xc8bbde);
   leaf([[.126,.19],[.214,.247],[.412,.268],[.615,.238],[.732,.186],[.743,.127]],.0095,0xccbee0);
   leaf([[.143,.193],[.244,.234],[.407,.25],[.474,.227],[.385,.213],[.321,.227]],.0062,0xd1c7e5);
   leaf([[.046,.283],[.219,.295],[.502,.398],[.681,.428],[.736,.393],[.651,.386],[.648,.403]],.0068,0xd9cde7);
   leaf([[.175,.4],[.356,.368],[.455,.395],[.54,.419],[.689,.435]],.0073,0xd2c4e1);
   for(const v of [.182,.261,.339,.413,.481]){
     const a=s*(.845+.438*(round((v-.18)/.076)%2));
     ball(p,silverHi,...top(a,v,.018),.013,.013,.013,11);
   }
   leaf([[.12,.86],[.254,.776],[.463,.705],[.792,.647],[1.053,.597]],.0068,0xb09fc5);
   leaf([[.312,.743],[.479,.71],[.601,.669],[.709,.65],[.729,.681],[.67,.692],[.658,.676]],.0061,0xa99bc6);
 }
 dart.bloom(0,.154,.319,.132,.669);
 dart.finish();
 // Pleated train. The front seam opens into the stepped hem.
 const train=group(p,'Skirt');
 const levels=[
  [.108,.255,-.241,1.399,1.166,1.568,.296],
  [.241,.229,-.203,1.311,1.101,1.475,.306],
  [.552,.172,-.131,1.074,.948,1.219,.302],
  [1.021,.107,-.072,.884,.859,1.019,.395],
  [1.662,.074,-.013,.761,.759,.863,.433],
  [2.301,.064,.012,.674,.72,.706,.445],
  [2.815,.055,.017,.614,.651,.625,.375],
  [3.271,.051,.012,.577,.575,.537,.214],
  [3.648,.05,.003,.54,.48,.435,.041],
  [3.955,.075,0,.512,.384,.38,0],
  [4.181,.074,.002,.507,.349,.347,0]
 ];
 function dress(u,v,offset=0){
   let [y,x,z,w,f,b,opening]=interpolate(levels,v);w+=.009*pow(v,14);f-=.011*pow(v,30);b-=.008*pow(v,29);
   const wind=pow(1-v,2.12),seam=-.475-.147*sin(PI*v);
   const a=seam+opening+(TAU-2*opening)*u-.117*bell((y-2.006)/.917)*pow(1-u,6),s=sin(a),c=cos(a);
   const swing=.19*sin(a*9+1.5*v)+.134*cos(a*14-4*v)+.042*cos(a*23-6*v);
   const hitch=.043*bell((y-3.35-.347*(1-c)+.226*s)/.112,(a-.37)/.94)
      +.03*bell((y-3.58-.462*(1-c)+.145*s)/.101,(a-.22)/.821)
      +.033*bell((y-3.776-.265*(1-c)+.135*s)/.064,(a-.21)/.68);
   const fan=(.049*bell((a+.218+.262*(3.73-y))/.075)+.034*bell((a+.065+.145*(3.73-y))/.101))*bell((y-2.729)/1.028);
   const skirt=hitch+fan+(.052+.445*wind+.102*(1-v))*swing
      +.026*sin(a*18+3*v+.71*sin(v*12))*pow(1-v,1.4)+.011*cos(31*a-1.88*v)*wind;
   // Tuck the waist seam under the inner facing of the slanted sash all the way around.
   const join=clamp((v-.874)/.126)**2;
   y+=join*(.048-.108*s-.111*max(0,c));
   const edge=exp(-min(u,1-u)*40);
   const hem=wind*(.037+.039*sin(a*10+2*v)+.471*edge*pow(1-v,3));
   const lift=.074*sin(v*13+2)*edge-.064*bell((y-2.854)/.455)*pow(u,29);
   return [x+(w+skirt+offset)*s+wind*.273*max(0,s)+lift*c,max(.079,y+hem+wind*.045*max(0,c)+.021*sin(3*a+v*19)*(1-v)),z+((c>0?f:b)+skirt+offset)*c+.042*edge+.041*edge*bell((y-2.392)/.805)]
 }
 surf(train,silk,268,148,(u,v)=>{
   let tint=fade(0xd2c4e9,0xfffcff,.71+.215*cos(12*u*TAU+v*4)+.124*sin(21*u*TAU-8*v));
   return [...dress(u,v),tint]
 },{both:true});
 for(const u of [0,1]){
   trim(train,silverHi,t=>dress(u,t,.003),.01,82);
   trim(train,silver,t=>dress(u===0?.006:1-.006,t,.006),.0054,78)
 }
 for(const v of [.004,.044,.057,.098]){
   trim(train,v>.05?silverHi:silver,u=>dress(u,v,.009),v<.01?.012:.0068,192)
 }
 surf(train,moon,192,5,(u,v)=>dress(u,.044+.012*v,.008),{both:true});
 for(let i=0;i<38;i++){
   const u=.021+i*.02592;
   const v=.082+.002*cos(i);
   const du=.0053,dv=.023;
   for(let s of [-1,1]){
     trim(train,silver,t=>dress(u+s*du*sin(PI*t),v+dv*cos(PI*t),.011),.0054,10)
   }
 }
 for(const u of [.018,.049,.097,.925,.977]){
   let v=u===.018?.162:.111;
   const at=V(...dress(u,v,.022)),T1=V(...dress(u+.002,v,.016)).sub(V(...dress(u-.002,v,.016))).normalize();
   const T2=V(...dress(u,v+.005)).sub(V(...dress(u,v-.005))).normalize();
   const N=T1.clone().cross(T2).normalize();
   const brooch=knot(train,...at.addScaledVector(N,.019).toArray(),u===.018?.088:.074);
   brooch.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(T1,N.clone().cross(T1),N))
 }
 // Seed pearls and a scalloped border embroidered on the train
 for(let i=0;i<27;i++){
   let u0=.007+i*.03652;
   trim(train,silverHi,t=>dress(u0+.0365*t,.112+.022*sin(PI*t),.008),.0056,12);
   const q=dress(u0+.0182,.143,.012);
   ball(train,i%3===1?moon:silverHi,...q,.012,.019,.012,10);
 }
 for(let i=0;i<15;i++){
   let v=.145+i*.037;
   for(let u of [.012,.988]){
     const du=u<.5?1:-1;
     trim(train,silverHi,t=>dress(u+du*.0045*sin(PI*t),v+.037*t,.009),.004,10);
     ball(train,moon,...dress(u,v,.009),.0085,.0115,.0085,10)
   }
 }

 // Peaked lotus borders with alternating buds. Stitched on open cloth, never across the slit.
 const thread=brocade(train,dress);
 for(let j=0;j<16;j++){
   let x=.03125+j/16;
   thread.bloom(x,.135,.034,j%2?.079:.113,j%2?.87:1);
   if(j%2===0)for(let s of [-1,1]){
     const work=(pts,w)=>thread.line(pts.map(([u,v])=>[x+s*.029*u,.149+.128*v]),w,0xc7b6db,.005,.96,25);
     work([[0,.67],[.193,.429],[.612,.435],[.828,.631],[.709,.715],[.631,.596],[.719,.553]],.0068);
     work([[.244,.549],[.461,.637],[.57,.858],[.443,1],[.178,1.026],[0,1.421]],.0083)
   }
 }
 for(const u of [.019,.981]){
   const s=u>.5?-1:1;
   for(let j=0;j<5;j++){
     const v=.207+j*.094;
     thread.line([[u,v],[u+s*.016,v+.021],[u+s*.027,v+.056],[u+s*.021,v+.075],[u+s*.013,v+.06],[u+s*.02,v+.047]],.0078,0xbba7d3,.0059);
     thread.line([[u,v],[u+s*.007,v+.043],[u+s*.002,v+.094]],.0058,0xbba9d1,.0051)
   }
 }
 thread.finish();
 // Turned hem. Leave the slit and both leg volumes open.
 const facing=group(train,'Lining');
 surf(facing,moon,268,12,(u,t)=>{
    let q=dress(u,.155*t,-.016-.008*t);
    q[1]-=.005*(1-t);return q
 },{both:true,rev:true});
 surf(facing,moon,268,2,(u,t)=>dress(u,0,-.016*t),{both:true});
  // Asymmetric draped belt and double chain
 function belt(t,k=0,d=0){
   const a=TAU*t,s=sin(a),c=cos(a);
   const radius=.541+.006*k+.009*sin(k*PI)+d;
   return [.072+radius*s,4.277-.108*s-.111*max(0,c)-.137*k,.002+(.376+.036*k+d+.009*sin(k*PI))*c]
 }
 surf(p,moon,128,16,(u,v)=>belt(u,v),{loop:true,both:true});
 for(let k of [0,.135,.851,1])trim(p,k===0?metalDark:k===1?silver:silverHi,t=>belt(t,k,.002),k%1?.0036:.0087,92,true);
 const brocadeBelt=brocade(p,belt,'Sash');
 for(let j=0;j<24;j++){
   const x=j/24;
   for(let s of [-1,1]){
     brocadeBelt.line([[x,.232],[x+.015*s,.5],[x,.767]],.0057,0x9382b3,.005,.35,10);
     brocadeBelt.line([[x,.38],[x+.006*s,.5],[x,.62]],.0041,0x91bdca,.005,.47,8)
   }
 }
 brocadeBelt.finish();
 for(let k of [0,1]){
   let chain=t=>{
     let x=mix(-.354,.505,t),y=4.246-.208*t-(.278+.084*k)*sin(t*PI),z=.263+.242*sin(PI*t)+.03*sin(PI*t*2)**2;
     return [x,y,z]
   };
   trim(p,k?silverHi:silver,chain,.007,52);
   if(k===0)continue;
   for(let j=1;j<16;j++){
     let [x,y,z]=chain(j/16);
     ball(p,j%2?silverHi:purple,x,y,z,.012,.014,.012,10);
     if(j%4===0){
       drop(p,x,y-.039,z,.066,.099);tassel(p,x,y-.103,z,j===12?.237:.16+j*.006).rotation.x=-.205;
       if(j===12){
          line(p,silver,[[x,y-.114,z],[x,y-.36,z+.066],[x,y-.536,z+.129]],.005);
          drop(p,x,y-.523,z+.13,.095,.158);tassel(p,x,y-.604,z+.13,.21).rotation.x=-.244
       }
     }
   }
 }
 for(const s of [-1,1]){
   let x=s*.44+.075,y=4.14-.097*s;
   knot(p,x,y,.268,.132,s*.749);
   tassel(p,x+s*.028,y-.116,.302,.272)
 }
 // Legs and court shoes
 const limbs=group(parent,'Steps');
 for(const s of [-1,1]){
   const x=s<0?-.222:.253,z=s<0?.66:-.294;
   if(s<0){
     const strap=(a,t)=>[-.293+.165*sin(a),2.194+.078*t+.066*cos(a)+.034*cos(a*4),.536+.19*cos(a)];
     surf(limbs,moon,56,6,(u,v)=>strap(u*TAU,v),{loop:true,both:true});
     for(let t of [.012,.99])trim(limbs,silver,u=>strap(TAU*u,t),.009,50,true);
     const [px,py,pz]=strap(-.483,.513);
     drop(limbs,px,py,pz+.016,.095,.158,opal).rotation.y=-.396;
     const leg=(a,v,d)=>{const q=strap(a,v);q[0]+=d*sin(a);q[2]+=d*cos(a);return q};
     const legwork=brocade(limbs,leg,'Leg_cuff');
     for(let i=0;i<8;i++){
       const a=i*TAU/8;
       legwork.bloom(a,.063,.416,.87,.453);
       ball(limbs,silverHi,...leg(a,.011,.003),.009,.009,.009,11)
     }
     legwork.finish();
     jewel(limbs,px,py-.105,pz+.026,.019,.037,.016,silverHi)
   }
   const shoe=group(limbs,'Cloud_step',x,0,z-.026);
   shoe.rotation.y=s*.138;
   // The last uses instep, heel and toe clearances from the posed foot in local coordinates.
   // z, centre, half breadth, bottom and top. A fine upturn keeps the toe above the ground.
   const last=[
     [-.148,0,.002,.156,.225],[-.128,0,.069,.146,.289],[-.064,0,.105,.136,.325],
     [.001,0,.104,.131,.321],[.097,-.007*s,.099,.12,.296],[.196,-.009*s,.12,.094,.259],
     [.289,-.003*s,.135,.085,.239],[.352,0,.128,.085,.226],[.413,-.007*s,.092,.09,.209],
     [.477,-.015*s,.048,.105,.182],[.519,-.018*s,.005,.133,.148]
   ];
   const profile=(a,t,d=0)=>{
     const [zz,c,w,b,h]=interpolate(last,t);
     const X=sin(a),Y=cos(a),k=.54;
     return [c+(w+d)*Math.sign(X)*pow(abs(X),.862),b+(h-b)*k+((h-b)*(Y>0?1-k:k)+d)*Math.sign(Y)*pow(abs(Y),.678),zz]
   };
   surf(shoe,silk,64,82,(u,v)=>{
     const a=u*TAU;
     const t=fade(0xbbaad3,0xfffbff,.67+.278*cos(a)+.047*cos(4*a+3*v));
     return [...profile(a,v),t]
   },{loop:true,caps:true,rev:true}).name='Satin_vamp';
   // Sole and heel meet the upper continuously along the welt.
   surf(shoe,silver,44,76,(u,v)=>{
     const [zz,c,w,b,h]=interpolate(last,v);
     const a=u*TAU,X=sin(a),Y=cos(a);
     return [c+1.026*w*Math.sign(X)*pow(abs(X),.627),b+.003+(Y>0?.035:.022)*Math.sign(Y)*pow(abs(Y),.54)*clamp(w/.047),zz]
   },{loop:true,caps:true,rev:true}).name='Pearl_sole';
   lathe(shoe,silver,[[.063,0,-.059,.043,.041],[.077,0,-.059,.048,.046],[.113,0,-.059,.063,.06],[.139,0,-.06,.079,.074]],34,3);
   for(let u of [-1,1]){
     trim(shoe,silverHi,t=>profile(u*2.097,.024+.943*t,.002),.0041,42);
     trim(shoe,moon,t=>profile(u*(1.141+.48*sin(t*PI)),.207+.766*t,.004),.004,37);
     trim(shoe,silver,t=>profile(u*(.004+.842*sin(PI*t)),.688-.292*t,.003),.00365,35);
     const work=brocade(shoe,profile,'Vamp_vines');
     work.line([[.08*u,.73],[.46*u,.624],[.68*u,.593],[.98*u,.613],[1.02*u,.68],[.836*u,.703],[.757*u,.66]],.0054,0xb19fce,.0058);
     work.line([[.04*u,.704],[.28*u,.793],[.75*u,.821],[1.11*u,.812]],.0046,0xab96bf,.0048);
     work.finish()
   }
   const rose=knot(shoe,-.002*s,.242,.337,.056);rose.rotation.x=-1.352;
   trim(shoe,silver,t=>[.098*sin(t*TAU),.317-.021*cos(t*TAU),.107*cos(t*TAU)-.015],.011,46,true);
   const bow=drop(shoe,-.008*s,.323,.117,.067,.083,opal);bow.rotation.x=-.813;
   for(let i=0;i<9;i++){
     const a=(i-4)*.306;
     ball(shoe,silverHi,.098*sin(a),.318-.021*cos(a),.107*cos(a)-.01,.007,.008,.008,11)
   }
   const band=(a,t,d=0)=>[x-.009+(.103+d)*sin(a),.566+.055*t-.033*cos(a)+.012*sin(5*a)*sin(PI*t*.72),z-.078+(.118+d)*cos(a)];
   surf(limbs,moon,64,9,(u,v)=>band(u*TAU,v),{loop:true,both:true});
   for(let j of [0,1])trim(limbs,j?silverHi:silver,t=>band(t*TAU,j),.0061,45,true);
   for(let j=0;j<10;j++){
     const a=j*TAU/10;
     ball(limbs,silverHi,...band(a,.5,.004),.008,.012,.008,11);
     for(let l of [-1,1])trim(limbs,silverHi,t=>band(a+.628*t,.5+l*.337*sin(PI*t),.001),.0027,12)
   }
   drop(limbs,x-.009,.558,z+.05,.068,.094,opal);
   tassel(limbs,x+s*.111-.008,.55,z-.048,.109)
 }
}
