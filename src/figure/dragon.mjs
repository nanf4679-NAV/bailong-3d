function dragon(parent){
  const left=group(parent,'Moonwing_L'),right=group(parent,'Moonwing_R');
  for(const s of [-1,1]){
    const root=s<0?left:right;
    const side=(x,y,z)=>[s*x,y+(s<0?-.035:0),z];
    const A=side(.211,5.158,-.132),B=side(.743,4.893,-.865),J=side(1.436,4.49,-1.052);
    const P=side(2.207,3.153,-1.258),Q=side(1.378,3.699,-1.372),R=side(.706,3.803,-1.112),S=side(.324,4.188,-.489);
    const tween=(x,y,u)=>x.map((v,i)=>mix(v,y[i],u));
    const curves=[
      [J,side(1.68,4.321,-1.089),side(1.95,4.04,-1.14),side(2.15,3.635,-1.192),P],
      [J,side(1.391,4.358,-1.157),side(1.365,4.163,-1.27),side(1.391,3.931,-1.346),Q],
      [J,side(1.142,4.429,-1.133),side(.944,4.277,-1.218),side(.819,4.056,-1.194),R],
      [J,side(1.154,4.637,-1.071),side(.895,4.796,-.987),B,side(.483,4.958,-.639),A]
    ];
    const rib=(rows,t)=>interpolate(rows,t);
    const web=mat(0xffffff,.427,.093);
    for(let k=0;k<2;k++){
      const arc=(u,v)=>{
        const a=rib(curves[k],v),b=rib(curves[k+1],v);
        const [x,y,z]=tween(a,b,u),h=sin(PI*u),rise=(k?.214:.252)*pow(v,3.52)*pow(max(h,0),.76);
        return [x+s*.026*h*sin(v*PI),y+rise,z-.106*h*sin(PI*v)-.046*h*v+.008*sin(PI*v)*h*cos(10*PI*u+.9*v)]
      };
      surf(root,web,72,54,(u,v)=>{
        let light=.126+.339*v+.358*sin(PI*u)+.091*cos(u*10+v*.76)+.047*cos(10*PI*u+.9*v);
        const col=fade(0x8e78b1,0xf7ebfa,light);
        col.lerp(C(0xd8f1ff),.46*bell((v-.812+.07*cos(u*6.14))/.16)*sin(u*PI));
        col.lerp(C(0xe5d9f5),.7*bell((v-.953)/.047));
        return [...arc(u,v),col]
      },{both:true}).name='Wing_membrane';
      trim(root,silverHi,u=>arc(u,1),.0076,61);
      trim(root,lilac,u=>arc(u,.969),.0037,55);
      // Fine branching supports run from the knuckle to the scalloped trailing edge.
      for(let j=1;j<5;j++){
        const rootLine=(v)=>j*.2+.029*sin(PI*v)*sin(j*.8+2*k);
        const ribs=Array.from({length:24},(_,i)=>{
          const t=i/23,v=.035+t*.951;
          return [...arc(rootLine(v),v),.00031+.005*pow(1-t,.77)+.00094*sin(PI*t)]
        });
        strand(root,mat(0xffffff,.418,.055),ribs,8,2,(t,S,C0)=>fade(0xbaabd7,0xfffaff,.54+.34*C0+.095*cos(7*t)));
        for(let s of [-1,1]){
          let pts=Array.from({length:11},(_,i)=>{
            const t=i/10,v=.57+.402*t+.033*sin(t*PI)*sin(j);
            return arc(rootLine(v)+s*.082*t**1.5,v)
          });
          stroke(root,mat(0xe4d6f6,.6),pts,.00236,7)
        }
      }
    }
    const web3=(u,v)=>{
      const a=rib(curves[2],u),b=rib(curves[3],u);
      let [x,y,z]=tween(a,b,v);
      return [x,y+.177*sin(PI*v)*pow(u,3.88),z-.176*sin(PI*v)*u]
    };
    surf(root,web,42,32,(u,v)=>[...web3(u,v),fade(0xa396c9,0xede8ff,.26+.5*u+.231*sin(v*PI))],{both:true});
    trim(root,silverHi,t=>web3(1,t),.013,40);
    for(const [i,arr] of curves.entries()){
      const thick=[.058,.036,.035,.071][i];
      let rows=arr.map(([x,y,z],j)=>{
        const t=j/(arr.length-1),r=i===3?thick*(.8+.37*t):thick*pow(1.009-t,.72);
        return [x,y,z,r,r*.827]
      });
      const bone=strand(root,mat(0xffffff,.366,.106),rows,28,9,(t,x,z)=>fade(0x9886b8,0xfffbff,.626+.266*z+.174*t+.086*cos(15*x)));
      if(i===0||i===3){
        const n=i===3?14:13;
        for(let h=0;h<n;h++){
          const cover=surf(root,mat(0xffffff,.334,.091),24,7,(u,v)=>{
            const a=u*TAU,t=(.047+(h+v+.171*cos(a*4+.36))* (i===0?.865:.714)/n);
            const {o,right,front,w,d}=bone.frame(t);
            const q=1.015+.158*pow(v,2)+.044*cos(4*a-.33);
            return [...o.addScaledVector(right,sin(a)*q*w).addScaledVector(front,cos(a)*q*d).toArray(),fade(0xb1a2cd,0xfffaff,.68+.128*cos(4*a)+.201*sin(PI*v)-.27*v**7)]
          },{loop:true,rev:true,both:true});
          cover.name='Carved_ridge'
        }
      }
    }
    const joint=ball(root,moon,...J,.074,.073,.066,22);
    const claw=strand(root,mat(0xffffff,.38,.09),[[...J,.058],[...side(1.435,4.552,-1.088),.05],[...side(1.428,4.606,-1.12),.032],[...side(1.393,4.658,-1.157),.001]],24,5,
      (t,x,c)=>fade(0xa698bb,0xfffcff,.36+.25*c+.47*t));
    for(let j of [-1,1]){
      const [x,y,z]=J;
      const charm=drop(root,x,y,z+.066*j,.092,.133,opal);
      charm.rotation.y=j<0?PI:0;
      charm.rotation.z=s*.41
    }
    for(let j=0;j<4;j++){
      const b=rib(curves[3],.27+.127*j);
      strand(root,silk,[[...b,.047],[b[0]+s*.098,b[1]+.004,b[2]+.018,.039],[b[0]+s*.172,b[1]+.049,b[2]+.035,.001]],12,4)
    }
  }
  const tail=group(parent,'Pearl_dragon_tail');
  const spine=[
    [.067,4.16,-.152,.212],[.09,3.971,-.728,.278],[.376,3.632,-1.175,.338],[.967,3.29,-1.218,.379],
    [1.502,2.858,-.758,.375],[1.687,2.315,-.612,.36],[1.539,1.706,-.634,.321],
    [1.119,1.253,-1.029,.278],[.476,1.012,-1.448,.231],[-.37,.895,-1.536,.196],
    [-1.11,.94,-1.251,.176],[-1.655,.962,-.843,.151],[-1.891,.757,-.291,.126],
    [-1.883,.486,.08,.096],[-1.648,.324,.338,.064],[-1.395,.355,.454,.034],[-1.239,.516,.503,.0006]
  ];
  const K=960,sp=new T.CatmullRomCurve3(spine.map(a=>V(...a.slice(0,3))),false,'catmullrom',.5);
  tail.guidePath=sp;sp.arcLengthDivisions=1500;const len=sp.getLength();
  const frames=sp.computeFrenetFrames(K,false);
  const rings=Array.from({length:K+1},(_,i)=>{
    const t=sp.getUtoTmapping(i/K);
    return {p:sp.getPoint(t),n:frames.normals[i],b:frames.binormals[i],r:interpolate(spine,t)[3]}
  });
  function R(t){
    const u=clamp(t)*K,j=min(Math.floor(u),K-1);
    return mix(rings[j].r,rings[j+1].r,u-j)
  }
  function sample(t,a,dr=0){
    const u=clamp(t)*K,j=min(Math.floor(u),K-1),f=u-j;
    const A=rings[j],B=rings[j+1],r=max(.0004,mix(A.r,B.r,f)+dr),x=cos(a)*r,y=sin(a)*r;
    const q=[];
    for(const axis of ['x','y','z'])q.push(mix(A.p[axis],B.p[axis],f)+x*mix(A.n[axis],B.n[axis],f)+y*mix(A.b[axis],B.b[axis],f));
    return q
  }
  surf(tail,0xbcb1da,44,232,(u,v)=>sample(v,TAU*u),{loop:true,caps:true});
  // Interlocked, individually curved porcelain scales
  const pos=[],idx=[],cols=[],num=12,sub=10,vsub=7;
  let row=0,t=.012;
  while(t<.998&&row<250){
    const rad=R(t),dt=(rad*.647+.011)/len;
    for(let i=0;i<num;i++){
      const a0=(i+.5*(row%2))*TAU/num-.21*t;
      let hue=.039*sin(3.427*i+row*1.12);
      const count=pos.length/3;
      for(let j=0;j<=vsub;j++)for(let k=0;k<=sub;k++){
        const u=k/sub*2-1,v=j/vsub;
        const a=a0+u*(TAU/num)*(.61-.047*v);
        const at=t+dt*mix(-.45,1.301-.841*pow(abs(u),1.345),v);
        const ridge=.0045+.011*v+.013*pow(1-u*u,2)*sin(v*PI*.853)
          +.0042*bell(u/.19)*sin(PI*v)+.0039*bell((v-.846)/.118)*clamp((1-abs(u))*4);
        const p=sample(at,a,(ridge-.004*pow(abs(u),2))*clamp(rad/.17));
        pos.push(...p);
        const col=fade(0x8974ac,0xfffdff,.289+.484*v+.177*(1-abs(u))+.082*cos(a*2.1)+hue);
        col.lerp(C(0xc4eeff),.238*bell((v-.62)/.19,(u+.3)/.38));
        col.lerp(C(0xfffbff),.33*bell((v-.801)/.142)+.161*bell(u/.22));
        col.lerp(C(0xf0dfff),.21*bell((u-.52)/.34,(v-.32)/.22));
        if(j===vsub)col.lerp(C(0xa290c2),.508);
        if(k===0||k===sub)col.multiplyScalar(.856);
        cols.push(...col.toArray());
        if(k<sub&&j<vsub){
          const h=count+j*(sub+1)+k;
          idx.push(h,h+1,h+sub+1,h+1,h+sub+2,h+sub+1)
        }
      }
    }
    t+=dt;row++
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  geom.setIndex(idx);geom.computeVertexNormals();
  const enamel=mat(0xffffff,.333,.105).clone();enamel.vertexColors=true;enamel.side=T.DoubleSide;
  mesh(tail,geom,enamel).name='Nacre_scales_'+(row*num);
  for(let j=0;j<24;j++){
    const t=.067+.0164*j,step=round(K*t),tangent=frames.tangents[step],n=V(0,0,1).cross(tangent).normalize(),r=R(t);
    const center=rings[step].p.clone().addScaledVector(n,r*.923);
    const point=(h,d,r0)=>[...center.clone().addScaledVector(n,h*r).addScaledVector(tangent,d*r).toArray(),r0*r,.73*r*r0];
    const rise=(.43-.173*j/24)*(.916+.089*cos(j*PI));
    strand(tail,silk,[point(0,-.16,.202),point(rise*.56,.019,.154),point(rise*.824,.202,.084),point(rise,.401,.04),point(rise*1.09,.523,.001)],22,4,
      (v,S,c)=>fade(0x9887b7,0xfffbff,.436+.442*v+.137*c+.13*cos(6*S)))
  }
}
function stand(figure){
  const a=group(figure,'Moonstone_stand');
  const base=mat(0xe5e3f5,.34,.135),rim=mat(0xa89cc5,.264,.47);
  lathe(a,base,[[-.111,0,0,2.133,2.133],[-.081,0,0,2.18,2.18],[-.023,0,0,2.188,2.188],[.022,0,0,2.151,2.151],[.063,0,0,2.086,2.086]],120,2);
  for(let [r,h,w,m] of [[2.19,-.041,.021,rim],[2.16,.019,.011,silverHi],[2.028,.064,.006,silver],[1.906,.062,.006,rim]]){
    ring(a,m,0,h,0,r,w,132,8).rotation.x=PI/2
  }
  for(let i=0;i<24;i++){
    const b=group(a,'Mica_inlay');b.rotation.y=i*TAU/24;
    for(let s of [-1,1]){
      trim(b,silver,t=>[s*.034*sin(t*PI),.066,1.966+.052*cos(PI*t)],.004,8);
      trim(b,rim,t=>[s*(.081+.146*t),.064,1.969+.013*sin(t*TAU)],.003,12)
    }
    jewel(b,0,.064,1.969,.019,.006,.028,opal)
  }
}
