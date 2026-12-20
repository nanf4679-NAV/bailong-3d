// Couture tags are constant over each sewn panel. Thread coordinates on
// moving fabric are measured in its rest chart to prevent texture skating.

float etched(float d,float r){
   float a=clamp(fwidth(d)*.68,.00045,.16);
   return (1.-smoothstep(max(.0,r-a),r+a,abs(d)))*min(1.,r/a);
}
float rosette(vec2 p,float n){
   float a=atan(p.y,p.x);
   float r=length(p);
   return max(etched(r-.216-.079*cos(a*n),.017),1.-smoothstep(.033,.071,r));
}
vec4 daily(vec4 cloth,vec3 n,vec3 view){

      bool office=wLook==5.,school=wLook==6.;
      float y=texPoint.y;
      float facing=clamp(dot(n,view),.0,1.);
      float light=dot(n,normalize(vec3(-.59,.65,.69)));
      float rim=pow(1.-facing,3.);
      float silk=.48+.29*smoothstep(-.22,.794,light)+.18*smoothstep(.213,.26,light);
      float gloss=pow(max(0.,dot(n,normalize(view+vec3(-.66,.74,.43)))),23.);
      if(vRobe<-1.5&&vRobe>-3.5){
         vec3 shoe=office?vec3(.019,.015,.034):school?vec3(.084,.036,.039):vec3(.857,.84,.813);
         if(vRobe<-2.5)shoe=office||school?vec3(.01,.008,.017):vec3(.56,.56,.63);
         return vec4(shoe*silk+vec3(.84,.85,1.)*(.185*gloss+.076*rim),1.);
      }
      if(abs(vRobe+5.)<.1&&(wLook==5.||wLook==7.)&&vPanel.z<-.19&&vPanel.y>4.118)return vec4((wPigment[1]+(office?vec3(.017,.023,.039):vec3(0.)))*silk,1.);
      if(vRobe< -7.5)return cloth;
      if(vRobe< -5.5)return vec4((school?vec3(.973,.971,1.):wPigment[1]+(office?vec3(.017,.023,.039):vec3(0.)))*silk,1.);
      if(wLook==8.&&(abs(vRobe+5.)<.2||abs(vRobe-81.)<.15)){
         float x=abs(vPanel.x),h=vPanel.y;
         bool top=abs(vRobe-81.)<.15;
         if(!top&&(h>4.534||vPanel.z<-.44||x>.565))return cloth;
         float z=vPanel.z+.842;
         float front=smoothstep(-.086,.138,z);
         float scoop=mix(.098,.226,front);
         vec2 neckUV=vec2(x/.196,min(0.,h-5.734)/scoop);
         float neckline=(length(neckUV)-1.)*.196;
         float opening=.344-.014*smoothstep(5.36,5.644,h)+.139*(1.-smoothstep(5.068,5.454,h));
         float rimDist=min(neckline,(opening-x)*.95);
         if(top&&(h<4.451+.052*x||rimDist<0.))discard;
         float inset=top?etched(rimDist-.013,.0095):.0;
         float seam=top?etched(rimDist-.033,.0025):.0;
         float path=mix(.254,.301,smoothstep(4.466,5.075,h))-.041*smoothstep(5.078,5.58,h);
         float side=etched(x-path,.0045)*smoothstep(4.48,4.8,h)*(1.-smoothstep(5.03,5.58,h));
         float shape=smoothstep(-.52,.98,light);
         float fill=smoothstep(-.6,.93,dot(n,normalize(vec3(.73,.38,.62))));
         vec3 base=wPigment[0];
         vec3 sport=base*(.67+.76*shape+.32*fill)+vec3(.014,.021,.041)*(.39+.53*fill+.74*shape);
         sport+=vec3(.069,.089,.141)*rim+.015*gloss;
         if(top){
            float jacquard=smoothstep(path+.008,path+.021,x);
            float weave=.5+.5*cos(343.*h)*cos(334.*x+124.*h);
            sport*=1.-.128*jacquard+.072*jacquard*weave;
            float lobe=pow(max(0.,dot(n,normalize(view+vec3(-.34,.61,.74)))),12.);
            sport+=vec3(.008,.012,.022)*lobe;
         }
         float knit=.0012*cos(765.*x)*(1.-smoothstep(.001,.004,fwidth(x)));
         sport+=knit;
         float waist=h-.052*x;
         sport*=1.-.20*etched(waist-4.488,.031)-.26*etched(waist-4.453,.005);
         sport+=vec3(.09,.19,.24)*(.52*seam+.47*side+.42*etched(waist-4.515,.0035));
         return vec4(mix(sport,vec3(.112,.577,.61)*(.59+.34*shape+.15*fill),inset),1.);
      }
      if(vRobe<49.)return cloth;
      int item=int(mod(vRobe+.1,10.));
      vec3 ivory=vec3(.995,.982,1.);
      vec3 base=wPigment[0];
      vec3 mainTint=wPigment[1];
      vec3 navy=vec3(.022,.042,.107);
      vec3 swatch=mainTint;
      if(office&&item==1)swatch+=vec3(.017,.023,.039);
      if(item==2)swatch=ivory;
      if(item==3)swatch=wLook==8.?vec3(.32,.85,.84):office?mainTint*1.81+vec3(.049,.057,.074):school?base:navy;
      if(item==4)swatch=vec3(.953,.649,.271);
      if(item==5)swatch=base+(office?vec3(.013,.017,.03):vec3(0.));
      if(item==6)swatch=vec3(.592,.014,.056);
      if(item==7)swatch=office?vec3(.024,.016,.033):school?vec3(.072,.027,.019):ivory;
      if(item==8)swatch=vec3(.31,.36,.49);
      if(wLook==8.&&item==6)swatch=vec3(.066,.48,.51);
      if(item==9)swatch=mix(vec3(.074,.136,.245),base,.47);
      float crease=sin(texPoint.x*181.+texPoint.z*82.+y*2.)*(1.-smoothstep(.003,.014,fwidth(texPoint.x)));
      vec3 rgb=swatch*silk*(1.+.026*crease);
      rgb+=vec3(.68,.747,1.)*(rim*.042+gloss*(item==4?.41:item==3?.102:.029));
      float pitch=dot(texPoint,vec3(1.8,1.1,.42))*205.;
      float yarnVis=1.-smoothstep(.95,3.1,fwidth(pitch));
      if(item==9){
         float knee=exp(-pow(abs(y-1.88)*6.,2.));
         float crease=cos(31.*y+texPoint.z*16.)*.5+.5;
         rgb+=vec3(.022,.036,.053)*(.72+.28*sin(pitch)*yarnVis+crease*knee);
         rgb*=1.-.13*exp(-pow(abs(y-.445)*61.,2.));
         // Sew pocket and belt lines in the same chart as the hip skin.
         float x=abs(vPanel.x),v=vPanel.y;
         float fly=.057*smoothstep(3.958,4.019,v);
         float front=smoothstep(.07,.22,vPanel.z);
         float belt=smoothstep(4.231,4.26,v);
         float stitch=etched(abs(v-4.268)-.011,.0026);
         float pocket=4.226-.494*pow(max(0.,x-.166),.67);
         float hem=etched(abs(v-pocket)-.009,.0024)*front*smoothstep(.154,.177,x);
         float placket=etched(vPanel.x-fly,.003)*front*smoothstep(3.943,3.99,v)*(1.-belt);
         float loop=etched(abs(x-.292)-.026,.0032)*smoothstep(4.206,4.221,v);
         float stud=length(vec2(vPanel.x,v-4.339));
         rgb*=1.-.31*belt;
         rgb+=vec3(.194,.169,.139)*max(max(hem,placket),max(loop,stitch))*(.66+.34*sin(377.*(x+v)));
         rgb=mix(rgb,vec3(.82,.559,.295)*(silk+.23*etched(stud-.014,.003)),(1.-smoothstep(.02,.024,stud))*front);
      }else if(office){
         rgb+=vec3(.017,.018,.03)*(pow(max(0.,dot(n,normalize(view+vec3(.28,.76,.39)))),9.)+.14*crease);
         rgb*=1.+.029*yarnVis*cos(pitch);
      }else if(item==2)rgb+=.021*gloss;
      if(item==1||item==2||item==5||item==3){
         int layer=item==5?0:1;
         rgb+=vec3(.089,.102,.124)*gloss*wYarn[layer].z;
         rgb*=1.+.037*(wYarn[layer].x-.5);
      }
      if(wLook==7.&&abs(vPanel.z+3.375)<.025){
         float x=vPanel.x, pitch=vPanel.y*28.;
         float tape=1.-smoothstep(.053,.071,x);
         float fade=clamp(.56/(.003+fwidth(pitch)),0.,1.);
         float teeth=etched(x-.023,.019)*mix(.24,etched(fract(pitch)-.5,.089),fade);
         vec3 band=navy*silk+vec3(.023,.035,.047)+.065*etched(x-.053,.003);
         rgb=mix(rgb,band+vec3(.54,.59,.64)*teeth*(.36+.63*silk+.33*gloss),tape);
      }
      return vec4(rgb,1.);
}
vec4 atelier(vec4 cloth,vec3 n,vec3 view){
   int part=int(mod(vRobe+.1,10.));
   bool extra=vRobe>9.;
   bool body=vRobe>.5&&vRobe<2.5;
   bool panel=PART==5||PART==10, sleeve=PART==3||PART==4||abs(vRobe+9.5)<.6;
   if(!body&&!extra&&!panel&&!sleeve)return cloth;
   bool rose=wLook>3.5,red=wLook<1.5,jade=wLook>1.5&&wLook<2.5;
   vec3 metal=rose?vec3(1.,.796,.564):red?vec3(1.,.604,.203):jade?vec3(.774,1.,.922):vec3(1.,.788,.429);
   vec3 dye=wPigment[0];
   vec3 accent=rose?vec3(.508,.077,.166):red?vec3(.171,.018,.055):jade?vec3(.026,.278,.253):vec3(.071,.047,.224);
   vec3 pearl=rose?vec3(1.,.808,.868):red?vec3(1.,.769,.536):jade?vec3(.717,1.,.98):vec3(.598,.69,.99);
   float front=clamp(dot(n,view),0.,1.),light=dot(n,normalize(vec3(-.54,.49,.79)));
   float shine=pow(max(0.,dot(n,normalize(view+vec3(-.57,.57,.63)))),28.);
   float rim=pow(1.-front,2.8);
   float silk=.35+.37*smoothstep(-.16,.74,light)+.19*smoothstep(.31,.37,light)+.26*shine;
   vec3 foil=metal*(.41+.54*smoothstep(-.35,.8,light)+.46*rim)+shine*.59;
   if(extra&&part==4)return vec4(mix(cloth.rgb,rose?vec3(1.,.15,.24):red?vec3(.94,.074,.045):jade?vec3(.02,.57,.44):vec3(.27,.14,.94),.26)+.38*shine,1.);
   if((extra&&part%2==0)||(body&&part==2&&aDye>4.5)||(panel&&aDye>4.5))return vec4(mix(foil,cloth.rgb,.21),1.);
   if(body&&part==2){cloth.rgb=mix(cloth.rgb,foil,.46);return cloth;}
   vec2 uv=loomChart(floor(vPanel.z+.5));
   if(!panel&&!sleeve){
     float y=texPoint.y;
     vec3 swatch=extra?(part==1?accent:pearl):mix(dye,accent,.52);
     if(jade&&!extra)swatch=mix(pearl,accent,smoothstep(4.79,5.75,y)*.62);
     if(!red&&!jade&&!rose&&!extra)swatch=mix(dye,pearl,.24*smoothstep(5.,5.74,y));
     float warp=sin(y*313.+texPoint.x*54.)*(1.-smoothstep(.002,.009,fwidth(y)));
     float shaft=pow(max(0.,dot(n,normalize(view+vec3(.55,.34,.39)))),14.);
     vec3 sculpt=clamp(cloth.rgb,vec3(.04),vec3(1.));
     cloth.rgb=swatch*(silk+.018*warp)*mix(vec3(.21),vec3(1.),sculpt)+.098*pearl*(shaft+rim)+.028*sculpt;
     if(extra&&part==1&&y<5.01){
        vec2 weave=vec2(texPoint.x*9.+y*2.,y*11.);
        float fine=etched(abs(fract(weave.x)-.5)+abs(fract(weave.y)-.5)-.46,.019);
        cloth.rgb=mix(cloth.rgb,foil,.154*fine*(1.-smoothstep(.06,.26,fwidth(weave.y))));
     }
     if(!extra){
        float tint=.35+.65*smoothstep(-.3,.7,light);
        cloth.rgb+=pearl*.053*tint*pow(max(0.,dot(n,normalize(view+vec3(-.36,.57,.48)))),21.);
     }
     if(!extra){
       float seam=abs(texPoint.x+.026)-.032*sin(7.*y);
       float tracery=etched(seam-.2-.02*cos(y*24.),.003);
       cloth.rgb=mix(cloth.rgb,foil,tracery*.49);
     }
     return cloth;
   }
   if(vRobe< -8.5&&sleeve){
      // The fitted elbow and separate rolled hem use the same bolt as
      // the outer leaf. Their chart uses arm length instead of skirt UV.
      float t=vPanel.y;
      float across=abs(vPanel.x)-1.;
      float rib=.028*cos(37.699*across+2.4*t);
      float border=etched(t-1.349,.0036)+etched(t-1.314-.015*cos(37.699*across),.0039);
      border*=smoothstep(1.256,1.287,t);
      vec3 ground=mix(wPigment[1],accent,.245)*(silk+rib)+.067*pearl*(rim+shine);
      if(vRobe< -9.5)return vec4(foil,1.);
      return vec4(mix(ground,foil,clamp(border*.83,0.,1.)),1.);
   }
   if(vPanel.z<.5)return cloth;
   float h=uv.y;
   float u=uv.x;
   vec2 q=uv*(panel?vec2(24.,16.):vec2(9.,14.));
   float level=max(fwidth(q.x),fwidth(q.y));
   float visible=1.-smoothstep(.18,.51,level);
   vec3 tone=sleeve?wPigment[1]:dye;
   if(extra)tone=part==7?mix(pearl,dye,.29):mix(accent,dye,.34);
   vec3 deep=mix(tone,accent,.43);
   float w=.5+.5*cos(u*37.699+2.*h);
   vec3 field=mix(tone,deep,.55*w+.27*h);
   if(jade)field=mix(field,pearl,smoothstep(.24,.985,h)*(extra?.62:.88));
   if(rose)field=mix(field,pearl,.13+.47*smoothstep(.2,.95,h));
   if(!red&&!jade&&!rose)field=mix(field,vec3(.038,.029,.168),.36*(1.-h));
   vec3 rgb=field*(silk+.12*w)+pearl*(.064*rim+.101*shine);
   float pattern=0.;
   if(rose){
      vec2 p=fract(q*.72)-.5;
      pattern=.54*rosette(p,5.);
      pattern=max(pattern,.58*etched(length(p)-.095,.013));
      pattern=max(pattern,.37*etched(abs(p.x)+abs(p.y)-.785,.016));
   }else if(red){
      vec2 cell=q;
      cell.x+=.5*mod(floor(cell.y),2.);
      vec2 p=fract(cell)-.5;
      float petals=rosette(p,5.);
      float quatre=etched(abs(p.x)+abs(p.y)-.48,.012);
      pattern=max(.67*petals,.38*quatre)*(.37+.63*smoothstep(.28,.98,h));
   }else if(jade){
      float arch=sin(q.x*3.141593+2.3*h);
      float wave=fract(q.y+.23*arch)-.5;
      pattern=max(.44*etched(wave,.018),.32*etched(wave-.081,.009));
      pattern=max(pattern,rosette(fract(q*.5+vec2(.32,.11))-.5,6.)*.47);
   }else{
      vec2 id=floor(q);
      float seed=fract(32.135*sin(dot(id,vec2(22.137,15.883))));
      vec2 p=fract(q)-.5+.31*vec2(sin(seed*26.),cos(seed*48.));
      float radius=length(p);
      float flare=abs(p.x*p.y)+.095*radius;
      pattern=max((1.-smoothstep(.003,.023,flare))*step(.691,seed),.75*(1.-smoothstep(.002,.047,radius)));
      pattern=max(pattern,.46*etched(sin(q.x*.42)+.78*cos(q.y*.99),.013));
   }
   float border=etched(h-.943+.016*sin(6.283*q.x),.002)+etched(h-.929+.016*sin(6.283*q.x),.0012);
   float emb=wMode.w*clamp(pattern*visible+border*.89,0.,1.);
   cloth.rgb=mix(mix(rgb,cloth.rgb,extra?.09:.28),foil,emb);
   return cloth;
}
