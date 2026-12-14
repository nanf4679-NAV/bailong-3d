// Lighting lives in view space so the two shadow tones stay legible on the turntable.
const celStyle={value:1};
function inkMaterial(display){
 const m=display.material;
 if(!m?.isMeshStandardMaterial)return;
 const {region,layer}=display.userData;
 const kind=layer===1?'skin':layer===2?'ink':[1,2,11].includes(region)?'hair':'silk';
 const old=m.onBeforeCompile,cache=m.customProgramCacheKey();
 const paint={
    skin:`painted=(baseC*.91+vec3(.092,.087,.098))*mix(vec3(1.,1.032,1.04),vec3(.91,.733,.803),1.-smoothstep(-.17,-.095,lambert));`,
    ink:`painted=baseC*1.03;`,
    hair:`float sky=smoothstep(.388,.442,lambert);
      vec3 pale=mix(baseC,vec3(1.,.956,1.),.44*smoothstep(.40,.85,baseC.r));
      painted=pale*mix(vec3(.68,.60,.79),vec3(1.,.976,1.016),sky);
      painted=mix(painted,vec3(1.),hot*.61);
      painted*=mix(vec3(.68,.593,.776),vec3(1.),smoothstep(.057,.116,lambert));`,
    silk:`painted=baseC*mix(vec3(1.02,1.018,1.04),vec3(.68,.596,.817),shadow);`
 };
 m.onBeforeCompile=function(shader,renderer){
    old.call(this,shader,renderer);
    shader.uniforms.uCel=celStyle;
    shader.fragmentShader='uniform float uCel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(uCel>.5){
        vec3 baseC=diffuseColor.rgb;
        float lambert=dot(normal,normalize(vec3(-.38,.56,.83)));
        float shadow=1.-smoothstep(.24,.29,lambert);
        float hot=smoothstep(.93,.953,lambert);
        vec3 painted;
        ${paint[kind]}
        outgoingLight=painted;
      }
      #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>cache+'_cel_'+kind;
}

function makeFilm(renderer){
 const dims=new T.Vector2(1,1);
 const color=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType,samples:4,depthBuffer:true,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
 const occlusion=new T.WebGLRenderTarget(1,1,{depthBuffer:false,format:T.RedFormat});
 const flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const uvCode='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const uniforms={uCel:celStyle,rgb:{value:color.texture},zBuffer:{value:color.depthTexture},size:{value:dims},focusZ:{value:9.59},frustum:{value:.55465},aoTex:{value:occlusion.texture}};
 function quad(frag){
  const mat=new T.ShaderMaterial({uniforms,vertexShader:uvCode,fragmentShader:`
  uniform float uCel; uniform sampler2D rgb,zBuffer,aoTex;
  uniform vec2 size;
  uniform float focusZ,frustum;
  varying vec2 v;
  float readZ(vec2 p){return .14*140./(140.-textureLod(zBuffer,p,0.).r*139.86);}
  float noise(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711056,.00583715))));}
  `+frag,depthTest:false,depthWrite:false});
  const q=new T.Mesh(new T.PlaneGeometry(2,2),mat);q.frustumCulled=false;return q
 }
 const aoPass=quad(`
  vec3 pos(vec2 p){return vec3((p-.5)*size/size.y*frustum,-1.)*readZ(p);}
  vec3 shortest(vec3 a,vec3 b){return dot(a,a)<dot(b,b)?a:b;}
  void main(){
    vec3 P=pos(v);
    if(-P.z>focusZ+4.5){gl_FragColor=vec4(1.);return;}
    vec2 pix=1./size;
    vec3 dx=shortest(pos(v+vec2(pix.x,0.))-P,P-pos(v-vec2(pix.x,0.)));
    vec3 dy=shortest(pos(v+vec2(0.,pix.y))-P,P-pos(v-vec2(0.,pix.y)));
    vec3 N=normalize(cross(dx,dy));
    float s=noise(gl_FragCoord.xy),u=s*6.28318;
    vec2 vdir=vec2(cos(u),sin(u))*(.46/-P.z)*vec2(size.y/size.x,1.);
    float total=0.;
    for(int k=0;k<20;k++){
      float f=(float(k)+.36+s*.7)*.05;
      vec3 dp=pos(v+vdir*(f*f*.96+.04))-P;
      float d2=dot(dp,dp)+.00002;
      float q=max(0.,dot(N,dp)*inversesqrt(d2)-.096);
      total+=q*(1.-smoothstep(.0005,.104,d2));
      vdir=mat2(-.737369,.67549,-.67549,-.737369)*vdir;
    }
    gl_FragColor=vec4(max(.23,1.-total*.137));
  }
 `);
 const edgePass=quad(`
  // Detect occlusion boundaries by comparing opposite samples. Uniform depth
  // gradients on sloping surfaces cancel. Thin the inner lines in long shots.
  float edgePair(vec2 unitDir,float z,float radius,float depthScale){
    vec2 vdir=unitDir*radius/size;
    float za=readZ(v+vdir)-z,zb=readZ(v-vdir)-z;
    float gap=abs(za+zb);
    return smoothstep(.007,.037,gap/depthScale)*.63+smoothstep(.038,.112,max(za,zb)/depthScale)*.34;
  }
  float inkAt(float z,float r,float falloff){
    float a=edgePair(vec2(1.,0.),z,r,falloff);
    float b=edgePair(vec2(0.,1.),z,r,falloff);
    float c=edgePair(vec2(.707107,.707107),z,r,falloff);
    float d=edgePair(vec2(.707107,-.707107),z,r,falloff);
    return max(max(a,b),max(c,d));
  }
  void main(){
    float z=readZ(v);if(z>focusZ+4.5){gl_FragColor=vec4(0.);return;}
    float viewH=focusZ*frustum;
    float nearView=1.-smoothstep(1.25,6.55,viewH);
    float r=clamp((.82+.78*nearView)*pow(size.y/752.,.85),.73,4.8);
    float scale=mix(2.15,1.,nearView);
    float a=inkAt(z,r,scale);
    float b=inkAt(z,r*.66,scale);
    float rim=mix(a,b,.39);
    float strength=mix(.78,1.,nearView)*min(1.,r*1.08);
    gl_FragColor=vec4(strength*(1.-pow(max(0.,1.-rim),1.65)));
  }

`);
 const film=quad(`
  vec3 shadeCel(vec3 c,float z){
    vec2 px=.68/size;
    float center=texture2D(aoTex,v).r;
    float ring=texture2D(aoTex,v+px).r+texture2D(aoTex,v-px).r
       +texture2D(aoTex,v+px*vec2(-1.,1.)).r+texture2D(aoTex,v+px*vec2(1.,-1.)).r;
    float a=clamp(.668*center+.102*ring,0.,.975);
    return mix(c,vec3(.022,.008,.029),a);
  }
  vec3 shoulder(vec3 x){
    vec3 k=max(x-.71,vec3(0));
    return min(x,vec3(.71))+.304*(1.-exp(-k*3.29));
  }
  void main(){
    float z=readZ(v);
    vec3 c=texture2D(rgb,v).rgb;
    if(uCel>.5){
      if(z<focusZ+4.5)c=shadeCel(c,z);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      return;
    }
    float dist=z-focusZ;
    float n=noise(gl_FragCoord.xy);
    float coc=(smoothstep(2.7,16.,dist)*.0032+.0025*smoothstep(1.25,3.3,-dist))*size.y;
    if(coc>.35){
      float a=n*6.283185;
      vec2 dir=vec2(cos(a),sin(a))*coc/size;
      float w=1.;
      for(int k=0;k<18;k++){
        vec2 p=v+dir*sqrt((float(k)+.32)/18.);
        float f=smoothstep(1.,2.7,z<focusZ?focusZ-readZ(p):readZ(p)-focusZ);
        c+=textureLod(rgb,p,0.).rgb*f;
        w+=f;
        dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
      }
      c/=w;
    }
    if(dist<4.5){
      float w=0.,oc=0.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 a=vec2(float(i),float(j));
        vec2 p=v+1.33*a/size;
        float q=1./(1.+abs(readZ(p)-z)*76.);
        oc+=textureLod(aoTex,p,0.).r*q;
        w+=q;
      }
      c*=pow(vec3(oc/w),vec3(.96,1.11,1.19));
    }
    c=mix(c,vec3(.776,.867,.999),.032*smoothstep(2.,16.,dist));
    c*=1.-.16*dot(v-.5,v-.5);
    c=shoulder(c*vec3(1.064,1.073,1.094));
    c+=vec3(.0027,.004,.0085);
    c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.075);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(n-.5)*.008;
  }
 `);
 return {
    resize(){
      renderer.getDrawingBufferSize(dims);
      for(let t of [color,occlusion])t.setSize(dims.x,dims.y);
      uniforms.zBuffer.value=color.depthTexture
    },
    render(scene,camera,d){
      uniforms.focusZ.value=d;uniforms.frustum.value=2/camera.projectionMatrix.elements[5];
      renderer.setRenderTarget(color);renderer.render(scene,camera);
      renderer.setRenderTarget(occlusion);renderer.render(celStyle.value<.5?aoPass:edgePass,flat);
      renderer.setRenderTarget(null);renderer.render(film,flat);
    }
 }
}
