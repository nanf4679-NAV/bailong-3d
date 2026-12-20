module.exports=(s,{sub,snip,read})=>{
 s=snip(s,'function idleSample(time){','// Compose without touching the editable FK angles');
 s=snip(s,'const soft=bell(ly/.101,Q/.91);','const fine=bell((Q+.656');
 const put=(x,y)=>s=sub(s,x,y);
 s=snip(s,'function makeFace(p){','function makeHorns(p){',read('weave/portrait13.js').replace('// @THROAT17',()=>read('weave/throat17.js')+'\n'+read('weave/jaw19.js')+'\n'+read('weave/cervical18.js')).replace('__PORTRAIT13__',()=>read('weave/portrait15.json'))+'\n');
 put('    for(const [o,first] of lids)', '    {let first=0;for(const o of objs){Porcelain13.bind(o,geo,first);first+=o.geometry.attributes.position.count}}\n    for(const [o,first] of lids)');
 put('const a=hairContacts[j],rad=c.room[i][j];',[
    'const a=hairContacts[j],outfit=Loom.conf.look;',
    '    let rad=c.room[i][j];',
    '    if(j<2&&outfit>=5&&outfit<=7){',
    '       const sleeve=outfit===7?.275:.236;',
    '       rad=max(rad,sleeve*remap(.05,.16,rad));',
    '    }',
    '    if(j>=7&&p.z>.04)rad+=.048*max(0,Shape21.factor)*remap(.04,.244,p.z);'
 ].join('\n'));
 put('function profile20(x,y,z){',read('weave/shape21.js')+'\nfunction profile20(x,y,z){');
 put('function torso(p,out){','function torso(p,out,gain21=1){');
 put('const lift20=profile20(offset,y-.063,z);','const lift20=gain21*profile20(offset,y-.063,z);');
 put('}else neck(pos,result);',[
   '}else{',
   '   neck(pos,result);',
   '   if(y>4.83&&y<=5.674&&pos.z>.015&&abs(pos.x)<.55){',
   '      torso(pos,tmp,0);tmp.subVectors(result,tmp);',
   '      if(tmp.lengthSq()>1e-14){',
   '         if(!o.bustDelta)o.bustDelta=new Float32Array(points.count*3);',
   '         tmp.toArray(o.bustDelta,i*3)',
   '      }',
   '   }',
   ' }'
 ].join('\n'));
 put('function setLook(values){','function setLook(values){Porcelain13.look(values);');
 put('function closeLids(t,other=t,smile=0){','function closeLids(t,other=t,smile=0){Porcelain13.lid(clamp(t),clamp(other));');
 put('function fringeGuard(c,guide){',read('weave/flow13.js')+'\nfunction fringeGuard(c,guide){');
 put('Loom.before(source);','Loom.before(source);Flow13.bind(source);');
 put('guide.frame(i/46).o.applyMatrix4(guide.matrixWorld)','(guide.fringe?guide.frame(i/46).o.applyMatrix4(guide.matrixWorld):Flow13.part(guide.frame(i/46).o.applyMatrix4(guide.matrixWorld)))');
 put('function resetChains(){','function resetChains(){Flow13.reset();');
 put('if(c.guard)c.guard(p,i);','if(c.guard)c.guard(p,i);Flow13.guard(c,i,p);');
 put('if(c.tail&&b.y<.126){','if(!c.tail&&b.y>5.92){Flow13.guard(c,i+1,b);dP.subVectors(b,rendered[i]).setLength(L[i]);b.copy(rendered[i]).add(dP)}\n    if(c.tail&&b.y<.126){');
 put('if(!tail)hairForces(c,i,a,h,drive);','if(!tail){hairForces(c,i,a,h,drive);Flow13.wind(c,i,a,h,drive)}');
 put('for(const p of c.comb)p.setScalar(0)','c.home=.97;for(const p of c.comb)p.setScalar(0)');
 s=snip(s,'  strandColliders(n/120);hairTime+=n/120;','// Cloth in posed character space.','  strandColliders(n/120);hairTime+=n/120;Flow13.step(n)\n}\n');
 put('const contact=exp(-h*(.044+.643*(1-friction)*(1-friction)+.13*Loom.wind));','const contact=exp(-h*((c.fringe?.12:.077)+.55*(1-friction)*(1-friction)+.18*Loom.wind+.075*min(1,c.settle*.33)));');
 put('hairDelta.clampLength(0,.22).multiplyScalar(w);','hairDelta.clampLength(0,.161).multiplyScalar(w*(c.temple?.89:c.rear?1.06:.79));');
 put('vec3 posePoint(vec3 p){',read('weave/hip13.glsl')+'\nvec3 posePoint(vec3 p){');
 put('vec3 point=(m*vec4(dayPoint,1.)).xyz;', 'vec3 point=(m*vec4(dayPoint,1.)).xyz+hipLift13(p);');
 // Ease the locks at the temple behind and in front of the pinna.
 put('[s*.447*x,-.094,-.043+.447*z,.13,.068]','[s*.447*x,-.094,-.087+.447*z,.121,.063]');
 // Lift the wisps above the side-view lash and move all associated
 // samples, ink lines and hair contacts through the same guide.
 put('[-235,-44,351,8,4],[-221,-128,351,.1,.098]', '[-251,-28,344,8,4],[-255,-85,332,.1,.098]');
 put('[298,-20,322,32,11],[303,-65,306,14,6],[315,-116,295,.123,.12]', '[307,-10,310,31,11],[319,-53,290,13,6],[330,-91,276,.123,.12]');
 // The editor uses offsets from the folded bind, not a zero-flex arm.
 put('r?[-127,12]:[-79,55]', 'r?[-111,26]:[-117,20]');
 put('const Porcelain13=(()=>{',read('weave/ink16.js')+'\nconst Porcelain13=(()=>{');
 put('Porcelain13.bind(o,geo,first);','Porcelain13.bind(o,geo,first);Ink16.bind(o,geo,first,region);Shape21.bind(o,geo,first);');
 put('c*=pow(vec3(oc/w),vec3(.96,1.11,1.19));','c*=pow(vec3(mix(1.,oc/w,texture2D(rgb,v).a)),vec3(.96,1.11,1.19));');
 put('    vec3 dayPoint=poseLocal(p);',[
   '    if((couture==-5. || couture==81.) && (b.w==44||b.w==52) && b.z==b.w-1){',
   '      m+=bodyW.w*(wSwing17[b.w==52?1:0]-posture[b.w]);',
   '    }',
   '    vec3 dayPoint=poseLocal(p);'
 ].join('\n'));
 put('+.071*pow(abs(sin(a)),3.1)*(1-t)**2','+.082*pow(abs(sin(a)),3.1)*(1-t)**2');
 // All components of one mounting must share the SAME bone even in
 // the folded source pose. Do not infer ownership by spatial proximity.
 put('function arms(body,raw=false){',read('weave/sleeve19.js')+'\nfunction arms(body,raw=false){');
 put('const cuff=strand(side,moon','const cuffStart19=side.children.length;\n   const cuff=strand(side,moon');
 put('let [x,y,z]=band.point(0,.548);','const pinStart19=side.children.length;');
 put('drop(side,x,y,z+.005,.092,.147,opal).rotation.z=s*.42;',[
   'const fo=band.frame(.526),a19=s*.61;',
   'const n19=fo.front.clone().multiplyScalar(cos(a19)).addScaledVector(fo.right,sin(a19));',
   'const pt19=fo.o.clone().addScaledVector(n19,fo.w+.005);',
   'const jewel19=drop(side,...pt19.toArray(),.093,.139,opal);',
   'const up19=V(...A).sub(V(...B)).normalize();',
   'jewel19.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(up19.clone().cross(n19),up19,n19));',
   'const pinEnd19=side.children.length;'
 ].join('\n   '));
 put('const drape=group(side,s>0?',[
   'for(const [k,group19] of side.children.entries()){',
   ' group19.traverse(o=>{if(o.isMesh)o.cuff19=k>=cuffStart19&&(k<pinStart19||k>=pinEnd19)})',
   '}',
   'const drape=group(side,s>0?'
 ].join('\n   '));
 s=snip(s,'   const middle=V();\n   for(let i=0;i<n;i++)middle.add','   for(let i=0;i<n;i++)one(4*i,J[(fore?', '   const fore=!!o.cuff19||(o.foreFall&&!o.pattern);\n');
 s=snip(s,'   // Each ring follows the cloth from the armband','   surf(drape,silk,160,149,',[
   '   const pleat=(a,v)=>5*a+s*(.68*sin(v*5.4)+.45*v)+.35*sin(3*a-4*v);',
   '   const sleeve=(u,v,d=0)=>bellCut19(s,0,u,v,d);',''
 ].join('\n'));
 s=snip(s,'   // Overlapping bias-cut leaves.','     const mark=drape.children.length;',[
   '   for(let i=0;i<2;i++){',
   '     const foldAngle=(u,v)=>8.98*u+.86*sin(v*(i?.72:.51)*9)+.62*(i?1:-1);',
   '     const flap=(u,v)=>bellCut19(s,1+i,u,v);',''
 ].join('\n'));
 put('     if(s>0&&i)for(const o of drape.children.slice(mark))o.foreFall=true;','');
 s=snip(s,'  c.base.copy(c.center).applyMatrix4(c.m);','function paintFabric(c){','  sleeveFrame19(c);\n}\n');
 return s
}
