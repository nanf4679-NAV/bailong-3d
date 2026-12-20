uniform int PART;
uniform int shading;
uniform float uCel,clay;
uniform vec2 polish;
uniform vec4 actorParams;
uniform vec3 actorPalette;
varying float aDye;
varying vec3 texPoint;
varying vec3 vViewPosition;
varying vec3 vNormal,vTissue;
varying vec3 vTone;
void main(){
  if(abs(vPanel.z+8.)<.25){
     float edge=.435-.254*smoothstep(5.297,5.784,vPanel.y);
     if(abs(vPanel.x)>edge)discard;
  }
  vec3 normal=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
  // Perturb the interpolated normal by the spatial gradient of the
  // soft-tissue displacement, without faceting the original skin.
  if(PART==6||PART>=12||PART==3||PART==4||PART==5||PART==10){
     vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
     vec3 before=cross(dx-dFdx(vTissue),dy-dFdy(vTissue));
     vec3 after=cross(dx,dy);
     if(dot(before,before)>1.e-22&&dot(after,after)>1.e-22)
        normal=normalize(normal+normalize(after)-normalize(before));
  }
  vec3 baseC=vTone;
  if(abs(vPanel.z+8.)<.25)baseC=vec3(.915,.883,1.);
  float lambert=dot(normal,normalize(vec3(-.38,.56,.83)));
  if(abs(vRobe+11.)<.1){
     vec3 border=cutLace(vPanel);
     if(min(border.x,border.y)<0.)discard;
     gl_FragColor=pearlLining(vPanel,normal,normalize(vViewPosition));return;
  }
  if(clay>.5){
     vec3 view=normalize(vViewPosition);
     float key=smoothstep(-.61,1.,lambert);
     float fill=pow(1.-clamp(dot(normal,view),0.,1.),2.);
     vec3 stone=mix(vec3(.185,.214,.316),vec3(.808,.846,.942),key);
     stone+=.12*fill+.071*pow(max(0.,dot(normal,normalize(view+vec3(-.48,.58,.6)))),24.);
     if(shading==2)stone*=.21+.79*clamp(dot(vTone,vec3(.26,.65,.09)),0.,1.);
     gl_FragColor=vec4(stone,1.);return;
  }
  float shadow=1.-smoothstep(.24,.29,lambert);
  float hot=smoothstep(.93,.953,lambert);
  vec3 painted,outgoingLight;
  if(uCel>.5){
    if(shading==1)painted=(baseC*.91+vec3(.092,.087,.098))*mix(vec3(1.,1.032,1.04),vec3(.91,.733,.803),1.-smoothstep(-.17,-.095,lambert));
    else if(shading==2)painted=baseC*1.03;
    else if(shading==3){
       float sky=smoothstep(.388,.442,lambert);
       vec3 pale=mix(baseC,vec3(1.,.956,1.),.44*smoothstep(.40,.85,baseC.r));
       painted=pale*mix(vec3(.68,.60,.79),vec3(1.,.976,1.016),sky);
       painted=mix(painted,vec3(1.),hot*.61);
       painted*=mix(vec3(.68,.593,.776),vec3(1.),smoothstep(.057,.116,lambert));
    }else painted=baseC*mix(vec3(1.02,1.018,1.04),vec3(.68,.596,.817),shadow);
  }else{
    vec3 V=normalize(vViewPosition);
    vec3 N=normal;
    vec3 R=reflect(-V,N);
    float gloss=1.-polish.x,steel=polish.y;
    float facing=max(.0,dot(N,V));
    float spec=pow(max(.0,dot(R,normalize(vec3(-.617,.767,.46)))),4.+66.*gloss);
    float rightLight=dot(N,normalize(vec3(.54,.68,.411)));
    float gold=pow(max(.0,dot(N,normalize(vec3(-.58,.32,-.77)))),2.);
    float paleRim=pow(1.-min(1.,facing),2.46);
    vec3 irradiance=vec3(.374,.369,.505)+smoothstep(-.17,.912,lambert)*vec3(.547,.516,.477);
    irradiance+=max(.0,rightLight)*vec3(.189,.218,.276)+vec3(1.,.8,.79)*gold;
    float glossY=.64+.36*sin(7.3*R.y+R.x*.4);
    vec3 reflected=mix(vec3(.147,.229,.476),vec3(1.625,1.662,1.753),smoothstep(-.21,.55,R.y))*glossY;
    painted=baseC*irradiance;
    painted+=paleRim*vec3(.22,.26,.363)*(.423+.577*max(.17,N.y))+.351*spec*gloss;
    painted=mix(painted,reflected*(baseC+.116),steel);
    if(shading==1)painted=mix(painted,baseC,.414);
    if(shading==2)painted=baseC;
  }
  /*PEARL*/
  if(vInk16.w<-.5&&uCel>.5)outgoingLight=porcelain16(outgoingLight,baseC,normal,Vp);
  if(abs(vInk16.w+1.)<.25&&uCel<.5)outgoingLight=softFace17(outgoingLight,normal,Vp,vInk16.xyz,baseC);
  if(abs(vInk16.w+5.)<.25)outgoingLight=cornea17(outgoingLight,vInk16.xyz);
  gl_FragColor=vec4(outgoingLight,1.);
  // The film pass reads a skin-specific AO weight from the opaque buffer.
  // Leave the transparency and the standalone fabric capture unchanged.
  if(PART==6 && wScope<.5 && uCel<.5){
     if(abs(vInk16.w+1.)<.25)gl_FragColor.a=mix(.17,.015,smoothstep(.086,.256,vInk16.z));
     else if(vInk16.w<-.5)gl_FragColor.a=.24;
     else if(abs(vRobe+5.)<.1)gl_FragColor.a=mix(1.,.39,smoothstep(5.2,5.59,vPanel.y))-.22*smoothstep(5.77,5.94,vPanel.y);
  }
}
