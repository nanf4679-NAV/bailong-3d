module.exports=function(s,{sub,snip,read}){
  const swap=(a,b)=>{s=sub(s,a,b)},cut=(a,b,d='')=>{s=snip(s,a,b,d)};
  swap('vec3 posePoint(vec3 p){',read('weave/jewels.glsl')+'\n'+read('weave/shell.glsl')+'\n'+read('weave/volume.glsl')+'\n  vec3 posePoint(vec3 p){');
  const parts=['surface','bodyHull','anatomy','gather15','welt','pendants','girdle17','refit17','foundation','training19','workwear','lining','tights','drape','kernel','folds','sim','fibres','rupture','grip'].map(f=>read('weave/'+f+'.js')).join('\n').replace('// @OVERLAY@',read('weave/anatomyView.js')).replace('@SURFACE@',read('weave/base13.b64').trim()).replace('@WEAVE_KERNEL@',read('weave/shuttle.b64').trim());
  swap('const clothPlanes=[]',parts+'\nconst clothPlanes=[]');
  swap('surf(train,silk,268,148,','const clothOuter=surf(train,silk,268,148,');
  swap('for(const u of [0,1]){\n   trim(train,',"clothOuter.name='Lunar_train';\n for(const u of [0,1]){\n   trim(train,");
  swap('cols=loop?20:9,rows=loop?25:14','cols=loop?28:13,rows=loop?30:19');
  cut('  function edge(i,j,stiff){','  const cp=()=>rest.map(');
  cut('function pickFabric(part,point,code){','const clothTwist=',[
    'function dropFabric(pin=false){Loom.release(pin);clothGrip=null}',
    'function unpinFabric(){Loom.unpin()}',
    'function resetFabric(){clothGrip=null;Loom.reset()}',
    ''
  ].join('\n'));
  cut('function fabricStep(c,dt,phase){','function paintFabric(c){');
  cut('function advanceFabric(dt){','function tucked(f){','function advanceFabric(dt){Loom.step(dt)}\n');
  swap('smooth[i].toArray(fabricPixels,off);','smooth[i].toArray(fabricPixels,off);fabricPixels[off+3]=c.stress?c.stress[i]:0;');
  swap('const tags={Silvery_hair:1','const tags={Moon_tights:14,Woven_right:12,Woven_left:13,Silvery_hair:1');
  swap('source.updateMatrixWorld(true);\n  function tag(o){','source.updateMatrixWorld(true);Loom.before(source);\n  function tag(o){');
  swap('detail=new Uint8Array(vc);','detail=new Uint8Array(vc),fabricUV=new Float32Array(vc*3);');
  swap('if(cloth)cloth.bindPoint(o,j,tmp,joints,2*(vi+j));',[
    'if(cloth)cloth.bindPoint(o,j,tmp,joints,2*(vi+j));',
    '        if(o.neutralChart)fabricUV.set(o.neutralChart.subarray(j*3,j*3+3),3*(vi+j));else if(cloth||region===5||region===10||region>=12)Loom.mapVertex(region,o,j,tmp,fabricUV,3*(vi+j),cloth,joints,2*(vi+j));'
  ].join('\n'));
  swap("geo.setAttribute('dye',new T.BufferAttribute(detail,1));","geo.setAttribute('dye',new T.BufferAttribute(detail,1));geo.setAttribute('fabricUV',new T.BufferAttribute(fabricUV,3));");
  swap('  fabricStart();\n  return root','  fabricStart();Loom.register();Loom.materials();\n  return root');
  swap('const state=Array.from({length:12}', 'const state=Array.from({length:15}');
  swap('uniform int PART; uniform vec3 grasp',read('weave/shift.glsl')+read('weave/limbs.glsl')+'\n  uniform int PART; uniform vec3 grasp');
  cut('      vec3 a=vec3(.065,3.782,.008);','    }else if (PART==7)', '      // GPU cloth displacement is evaluated after skeletal skinning.\n');
  swap('const uniforms={...source,','const uniforms={...Loom.values,wKnitSide:{value:0},...source,');
  swap('next.name="Bailong / "+id;',[
    // Resolve the closest stretched sheet before blending colour. Back faces
    // and folded triangles otherwise paint a second layer through the gap.
    'if(id===12||id===13||id===14){',
    ' next.transparent=true;next.depthWrite=true;next.side=T.DoubleSide;next.forceSinglePass=false;display.renderOrder=1;',
    ' const depth=new T.ShaderMaterial({uniforms,vertexColors:true,vertexShader:next.vertexShader,fragmentShader:'+JSON.stringify(read('weave/cover.glsl').replace('/*KNIT_BOUNDARY*/',read('weave/boundary.glsl')))+',side:T.DoubleSide,transparent:true,depthWrite:true,colorWrite:false});',
    ' depth.forceSinglePass=true;depth.polygonOffset=true;depth.polygonOffsetUnits=2;',
    ' next.blending=T.CustomBlending;next.blendSrc=T.SrcAlphaFactor;next.blendDst=T.OneMinusSrcAlphaFactor;next.blendSrcAlpha=T.OneFactor;next.blendDstAlpha=T.ZeroFactor;',
    ' const shell=new T.Mesh(display.geometry,depth);shell.renderOrder=.5;shell.frustumCulled=false;shell.visible=false;display.add(shell);',
    // Both legs of the tights share one draw. When stretched across each
    // other, composite the far leg before resolving the near sheet.
    ' let rear=null;',
    ' if(id===14){',
    '   const material=new T.ShaderMaterial({uniforms:{...uniforms,wKnitSide:{value:9}},vertexColors:true,vertexShader:next.vertexShader,fragmentShader:next.fragmentShader,transparent:true,side:T.DoubleSide});',
    '   rear=new T.Mesh(display.geometry,material);rear.renderOrder=.7;rear.frustumCulled=false;rear.visible=false;display.add(rear);',
    ' }',
    ' Loom.depthShells.push({shell,id,display,rear});',
    '}',
    'if(id===3||id===4||id===5||id===10)Loom.translucent.push({o:display,m:next,slot:(id===3||id===4)?1:0});',
    ' next.name="Bailong / "+id;'
  ].join('\n'));
  // Hair is a set of length-constrained guide chains. Friction holds a
  // parting, never a vertical lift. The same wind drives both solvers.
  // Preserve the coverage of translucent knit in the otherwise unused
  // film alpha channel. No ink should follow an invisible hole in air.
  swap('float rim=mix(a,b,.39);','float rim=mix(a,b,.39)*smoothstep(.003,.39,texture2D(rgb,v).a);');
  swap('const factor=c.tail?.21:c.fringe?.44:c.temple?.62:mix(.68,.48,i/c.N);',[
     'const brush=Loom.conf.mats[3];',
     '      const friction=.62+.73*brush.damp*.01;',
     '      const factor=c.tail?.183:clamp((c.fringe?.48:c.temple?.648:mix(.765,.586,i/c.N))*friction,.18,.96);'
  ].join('\n'));
  swap('f.z+=res.z*factor*.68;f.y=f.y*.32+res.y*(c.tail?.067:.019);','f.z+=res.z*factor*.727;f.y=f.y*.12+res.y*(c.tail?.057:.005);');
  swap('clamp((c.fringe?.139:.29)*c.length,.055,.55)','clamp((c.fringe?.149:.319)*c.length,.055,.65)');
  swap('c.old[i].copy(c.x[i]).addScaledVector(v,-.74);','c.old[i].copy(c.x[i]).addScaledVector(v,-(c.tail?.59:.74));');
  swap('const f=h*h*breeze.value*v*l*w*(c.fringe?1.2:c.temple?2.05:2.52);',[
     'const yarn=Loom.conf.mats[3],dir=Loom.conf.angle*.0174532925,pressure=Loom.conf.windOn?Loom.wind:0;',
     '  const f=h*h*(breeze.value+pressure*.672)*v*l*w*(.386+.0133*yarn.air)*(1.245-.0055*yarn.den)*(c.fringe?.96:c.temple?1.91:2.21);'
  ].join('\n'));
  swap('a.x+=gust*f;\n  a.z+=f*(.64*cos(q*.73+phi)+.47*sin(3.04*t-v*2));',[
     'const F=gust+pressure*1.85,B=.64*cos(q*.73+phi)+.47*sin(3.04*t-v*2);',
     '  a.x+=f*(cos(dir)*F-sin(dir)*B);a.z+=f*(sin(dir)*F+cos(dir)*B);',
     '  a.y+=f*pressure*.416;'
  ].join('\n'));
  swap('const omega=tail?4.74:clamp((c.fringe?10.9:8.02)/Math.sqrt(c.length),4.77,15.33);',[
     'const lock=Loom.conf.mats[3],friction=lock.damp*.01;',
     '  const omega=tail?4.74:clamp((c.fringe?11.4:7.64)/Math.sqrt(c.length),4.12,15.03)*(1.238-lock.elastic*.00486);'
  ].join('\n'));
  swap('const drag=active?rate*1.67:rate*(tail?1.31:1.18)+.48;', 'const drag=active?rate*1.67:rate*(tail?1.31:.76+friction*1.22)+.39;');
  swap('targetP.add(c.comb[i]);',[
    'const brushed=c.comb[i];',
    '      if(!tail&&brushed.lengthSq()>1e-10){',
    '         const contact=exp(-h*(.044+.643*(1-friction)*(1-friction)+.13*Loom.wind));',
    '         brushed.x*=contact;brushed.z*=contact;brushed.y*=exp(-h*5.3);',
    '      }',
    '      targetP.add(brushed);'
  ].join('\n'));
  swap('(!poseWarm&&breeze.value<.0001)','(!poseWarm&&breeze.value<.0001&&Loom.wind<.01&&c.settle>22)');
  swap('if(!c.tail&&breeze.value>=.0001)c.attention=', 'if(!c.tail&&(breeze.value>=.0001||Loom.wind>.01))c.attention=');
  swap('float r=clamp((.82+.78*nearView)*pow(size.y/752.,.85),.73,4.8);','float r=clamp((.91+.49*nearView)*pow(size.y/752.,.804),.759,4.6);');
  swap('float a=clamp(.668*center+.102*ring,0.,.975);',[
   'float a=clamp(.511*center+.123*ring,0.,.964);',
   '    a*=.943+.057*smoothstep(.17,.89,center);'
  ].join('\n'));
  swap('return mix(c,vec3(.022,.008,.029),a);','return mix(c,vec3(.018,.009,.032)+min(c,vec3(.85))*.006,a);');
  return s
}
