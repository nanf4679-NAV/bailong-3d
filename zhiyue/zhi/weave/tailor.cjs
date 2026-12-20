module.exports=function(s,{sub,read}){
 const r=(a,b)=>{s=sub(s,a,b)};
 // Refine the cheek-to-chin line on the same field sampled by eyelids,
 // lip curves and hair contacts. Keep skull, ear roots and eye line fixed.
 r('[-.468,.0005,.247,.001,.001],[-.466,.022,.246,.028,.035]', '[-.468,.0005,.284,.001,.001],[-.466,.019,.278,.029,.035]');
 r('[-.457,.052,.223,.075,.078],[-.434,.11,.171,.146,.136]','[-.457,.044,.24,.076,.078],[-.434,.104,.179,.146,.136]');
 r('[-.405,.169,.094,.232,.206],[-.372,.215,.052,.282,.27]','[-.405,.186,.096,.234,.206],[-.372,.253,.053,.283,.27]');
 r('[-.339,.247,.036,.308,.319],[-.301,.28,.022,.329,.345]','[-.339,.301,.036,.309,.319],[-.301,.33,.022,.328,.345]');
 r('[-.257,.317,.011,.346,.371],[-.206,.35,.002,.359,.393]','[-.257,.342,.011,.345,.371],[-.206,.354,.002,.359,.393]');
 r('[-.149,.373,-.004,.371,.403]','[-.149,.372,-.004,.371,.403]');
 r('[-.087,.385,-.009,.383,.411],[-.02,.392,-.012,.392,.408]','[-.087,.377,-.009,.383,.411],[-.02,.39,-.012,.392,.408]');
 r('const plane=.071*bell((y+.147)/.164)+.116*bell((y+.32)/.099)','const plane=.318*bell((y+.139)/.141)+.235*bell((y+.296)/.12)');
 r('const cheek=.0104*bell((X-.186)/.119,(y+.242)/.084)','const cheek=.0112*bell((X-.208)/.108,(y+.251)/.071)');
 r('const haze=bell((X-.201)/.104,(y+.242)/.055)','const haze=bell((X-.202)/.094,(y+.23)/.05)');
 r('.103*bell((X-.302)/.062,(y+.259)/.109)', '.11*bell((X-.285)/.076,(y+.247)/.12)+.034*bell((X-.22)/.07,(y+.31)/.074)');
 // Keep the anklet, stones and clasp outside the new instep in bind pose.
 r('.098*sin(t*TAU),.317-.021*cos(t*TAU),.107*cos(t*TAU)-.015','.109*sin(t*TAU),.323-.018*cos(t*TAU),.131*cos(t*TAU)-.011');
 r('.098*sin(a),.318-.021*cos(a),.107*cos(a)-.01','.109*sin(a),.324-.018*cos(a),.131*cos(a)-.01');
 r('drop(shoe,-.008*s,.323,.117','drop(shoe,-.008*s,.327,.128');
 r('   const band=(a,t,d=0)=>[x-.009',read('weave/footwear.js')+'\n   const band=(a,t,d=0)=>[x-.009');

 // Move the elbow back out of the camera plane and carry the open
 // palm forward. Apply the correction only to the relaxed live pose.
 r('  return {angles,digits,ball,lid,eyes:', `  for(const [key,offset] of Object.entries({
   'UpperArm.L':[26.6,39.2,-.06],'Forearm.L':[-5.2,-10.2,0],'Palm.L':[-4,-24,27],
   'UpperArm.R':[1.18,1.06,-5.94],'Forearm.R':[5.1,1.08,0],'Palm.R':[.44,2.85,-1.9]
  }))angles[key]=offset.map((v,j)=>v+(angles[key]?.[j]||0));
  ball[2]+=.196*(1-ball[5]);
  return {angles,digits,ball,lid,eyes:`);
 r('const upperQ=Q().setFromEuler','figure.userData.neckFrame=neck;const upperQ=Q().setFromEuler');
 r('.147+.054*(1-t)**2+.003*pow(t,5)', '.166+.064*(1-t)**2+.004*pow(t,5)');
 r('knot(p,-.049,5.766,.207,.057)', 'knot(p,-.049,5.766,.231,.057)');
 r('shift*u-.21*arch','shift*u-.051*arch');
 r('resizeLegs();','resizeLegs();\n'+read('weave/figure.js'));
 r('function arms(body,raw=false){',read('weave/profile20.js')+'\nfunction arms(body,raw=false){');
 // Recut the standing collar transition. The old outer panel bulged
 // sideways into the shoulder beyond the edge of its bias facing.
 r('[5.496,-.034,.005,.336,.259,.216],[5.628,-.042,.012,.286,.209,.223],[5.722,-.044,.013,.216,.155,.171]',
   '[5.496,-.034,.005,.315,.267,.216],[5.628,-.042,.012,.211,.227,.215],[5.722,-.044,.013,.151,.163,.161]');
 r('surf(p,silk,172,192,','const bodice=surf(p,silk,172,192,');
 r(' // Legs and court shoes',read('weave/attire.js')+'\n'+read('weave/modern.js')+'\n // Legs and court shoes');
 r('const {x,y,z}=p;\n   if(y<=4.15)return out.copy(p);',`let {x,y,z}=p;
   if(y<=4.15)return out.copy(p);
   // Shared contour field for the rib cage, front panel, closures and trims.
   const cx=.07-.111*ramp3(4.15,5.6,y),offset=x-cx;
   const waist=bell((y-4.734)/.245),rib=bell((y-5.292)/.193);
   const front=ramp3(.021,.302,z),centre=1-ramp3(.29,.492,abs(offset));
   const fullness=front*centre*rib;
   x+=offset*(.042*rib-.011*waist)*centre;
   z+=.069*fullness*(.836+.164*bell((abs(offset)-.16)/.113))-.009*z*waist*centre;
   y+=.016*fullness;
   const lift20=profile20(offset,y-.063,z);
   x+=.72*offset*lift20;
   z+=.936*lift20;
   `);
 r('[4.35,.063,-.004,.475,.322,.305]', '[4.35,.063,-.004,.456,.325,.311]');
 r('[4.773,.021,.003,.294,.217,.221]','[4.773,.021,.003,.315,.232,.239]');
 r('[4.961,.008,.008,.317,.231,.232]','[4.961,.008,.008,.332,.249,.239]');
 // Gold armlets keep their clearance on the thicker deltoid.
 r('[...f(A,B,.255+inset),.159],[...f(A,B,.282+inset),.16],[...f(A,B,.416+inset),.149],[...f(A,B,.445+inset),.153]',
   '[...f(A,B,.255+inset),.179],[...f(A,B,.282+inset),.18],[...f(A,B,.416+inset),.166],[...f(A,B,.445+inset),.17]');
 r('[...f(B,D,.596),.107],[...f(B,D,.665),.098],[...f(B,D,.809),.084],[...f(B,D,.985),.081]',
   '[...f(B,D,.69),.128],[...f(B,D,.776),.117],[...f(B,D,.97),.102],[...f(B,D,s>0?1.155:1.192),.098]');
 // Recut the fans around a higher off-centre root; narrow the lateral
 // silhouette above the temples. All strokes use the same guide curves.
 r('[18,462,199,16,11],[-79,469,187,65,20],[-192,415,208,97,27]', '[9,484,205,15,11],[-77,468,202,52,21],[-181,404,211,85,27]');
 r('[23,461,204,12,9],[106,477,177,55,21],[207,415,210,84,22]', '[18,487,201,11,9],[105,476,188,49,20],[201,412,205,76,23]');
 r('[17,432,267,3,2],[-6,472,258,15,8],[-17,547,238,26,13]', '[12,429,275,3,2],[-12,485,254,16,8],[-32,558,226,27,13]');
 r('[-14,608,205,27,15],[23,665,165,23,12],[92,699,138,18,9]', '[-27,624,199,29,15],[13,677,175,23,12],[91,711,139,18,9]');
 r('[138,691,119,11,6],[165,651,106,.138,.13]', '[145,704,112,11,6],[166,666,108,.138,.13]');
 // Reveal the outer canthus and let each brow taper under a thin strand.
 // Move the guide and its shaded edges together, with the roots unchanged.
 r('[-218,133,368,75,14],[-234,39,354,35,10]', '[-222,133,365,59,14],[-243,39,354,19,10]');
 r('[-227,-44,351,11,5],[-209,-103,351,.11,.098]', '[-235,-44,351,8,4],[-221,-128,351,.1,.098]');
 r('[-149,54,411,14,6],[-143,-43,397,8,4],[-100,-109,393,.098,.081]', '[-138,54,410,11,6],[-141,-43,397,6,4],[-100,-109,393,.098,.081]');
 r('[-335,-39,288,46,15],[-332,-132,265,28,13],[-299,-222,270,17,9]',
   '[-367,-39,263,39,15],[-373,-132,234,19,13],[-326,-235,253,17,9]');
 r('[346,-67,274,41,15],[322,-160,277,24,10],[285,-215,288,9,4]',
   '[377,-67,254,28,14],[362,-160,263,21,10],[327,-223,288,10,5]');
 r('[346,-86,278,35,12],[314,-161,294,23,10],[269,-219,306,12,6]',
   '[381,-86,269,23,12],[367,-168,294,17,10],[302,-257,313,12,6]');
 r('[273,57,332,66,14]', '[286,57,323,61,14]');
 r('[282,-20,322,36,11],[292,-65,303,16,6],[303,-99,289,.123,.12]',
   '[298,-20,322,32,11],[303,-65,306,14,6],[315,-116,295,.123,.12]');
 r('[153,151,397,42,11],[168,45,388,21,7],[191,-36,369,8,4],[223,-94,343,.1,.1]',
   '[149,151,397,34,11],[159,45,388,17,7],[186,-36,369,5,4],[223,-94,343,.1,.1]');
 r('[-331,174,249,94,26],[-369,7,235,73,24]', '[-345,174,241,84,26],[-385,7,226,56,21]');
 r('[-376,-134,218,58,21],[-344,-251,236,39,16]', '[-392,-134,209,49,21],[-362,-251,224,35,16]');
 r('[-77,68,439,59,17],[-72,-12,437,53,15]', '[-71,68,439,52,17],[-61,-12,437,42,15]');
 r('const flower=knot(hair,',`// Use local coordinates before the atlas rotation.
 hair.updateWorldMatrix(true,true);
 const crownEase=(l,h,v)=>{let t=clamp((v-l)/(h-l));return t*t*(3-2*t)};
 const backToHair=hair.matrixWorld.clone().invert(),hp=V();
 hair.traverse(o=>{
   if(!o.isMesh)return;
   let mat=backToHair.clone().multiply(o.matrixWorld),inv=mat.clone().invert();
   let g=o.geometry.clone(),pos=g.attributes.position;
   for(let j=0;j<pos.count;j++){
     hp.fromBufferAttribute(pos,j).applyMatrix4(mat);
     const {x,y,z}=hp;
     if(y<.172||y>.758)continue;
     const topMix=crownEase(.174,.457,y)*(1-crownEase(.548,.67,y));
     const ridge=bell((x-.017)/.137);
     hp.x=x*(1-.089*topMix)-.011*topMix;
     hp.y+=topMix*(.018*ridge-.017*crownEase(.103,.36,abs(x))+.016*x+.009*bell((x-.158)/.093));
     hp.applyMatrix4(inv);pos.setXYZ(j,hp.x,hp.y,hp.z)
   }
   g.computeVertexNormals();o.geometry=g
 });
 const flower=knot(hair,`);
 r('detail=new Uint8Array(vc),fabricUV=', 'ward=new Float32Array(vc),detail=new Uint8Array(vc),fabricUV=');
 r('if(tagD)detail.fill', 'let horn=false;for(let parent=o;parent;parent=parent.parent)if(parent.name.startsWith("Pearl_horn"))horn=true;const pn=partOf(o),style=horn?-8:o.robe||(o.name==="Satin_vamp"?-2:o.name==="Pearl_sole"?-3:o.name==="Mannequin"?-5:pn==="Cloud_step"||pn==="Steps"||pn.startsWith("Silk_sleeve")||pn==="Frost_silk"?-1:0);if(style)ward.fill(style,vi,vi+p.count);if(tagD)detail.fill');
 r("geo.setAttribute('fabricUV',", "geo.setAttribute('couture',new T.BufferAttribute(ward,1));geo.setAttribute('fabricUV',");
 r('vec3 point=(m*vec4(poseLocal(p),1.)).xyz;',`vec3 dayPoint=poseLocal(p);
    if(wLook==5.&&p.y<.86&&(couture==-2.||couture==-3.||couture==-5.||couture==-4.||PART>=12)){
       float along=p.z-(p.x<0.?.634:-.32);
       dayPoint.y+=.19*(1.-smoothstep(-.008,.349,along))*(1.-smoothstep(.317,.86,p.y));
    }
    vec3 point=(m*vec4(dayPoint,1.)).xyz;`);
 return s
}
