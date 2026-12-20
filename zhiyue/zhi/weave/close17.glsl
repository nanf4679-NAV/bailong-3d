// The eye white already follows the aperture and is occluded by both lids.
// Evaluate ink in its continuous head coordinates to keep the colour disc
// on the cornea at grazing angles and while the pupil is moving.
uniform vec2 aim17;
float inside17(float d){
  float aa=max(.001,.55*fwidth(d));
  return 1.-smoothstep(1.-aa,1.+aa,d);
}
vec3 cornea17(vec3 white,vec3 p){
  vec2 c=vec2(sign(p.x)*.17445,-.1395)+aim17*vec2(.017,.009);
  vec2 t=(p.xy-c)/vec2(.054,.0465);
  float r=length(t);
  float top=smoothstep(-.64,.87,t.y);
  vec3 ink=mix(vec3(.633,.547,.878),vec3(.064,.032,.112),top);
  ink+=vec3(.084,.092,.105)*(1.-smoothstep(-.129,-.055,t.y-.114*t.x*t.x))*(1.-smoothstep(.77,.986,r));
  float ring=smoothstep(.862,.983,r);
  ink=mix(ink,mix(vec3(.29,.21,.413),vec3(.043,.022,.059),smoothstep(-.94,-.02,t.y)),ring);
  float pupil=inside17(length((t-vec2(0.,.003))/vec2(.108,.241)));
  vec2 spark=t-vec2(-.187,.359);
  float glow=inside17(length(spark/vec2(.112,.058)));
  glow+=inside17(length((spark+vec2(.178,.128))/vec2(.032,.031)));
  glow+=.42*inside17(length((t-vec2(.392,-.523))/vec2(.038,.034)));
  ink=mix(ink,vec3(.058,.033,.094),pupil);
  ink=mix(ink,vec3(1.,.968,1.),min(1.,glow));
  return mix(white,ink,inside17(r));
}
// Continuous colour fields avoid creases from skinny triangles in the
// blink and vowel loops. Preserve the dark inset of the actual mouth.
vec3 softFace17(vec3 old,vec3 n,vec3 v,vec3 p,vec3 tone){
  float x=abs(p.x),y=p.y;
  float front=smoothstep(.036,.244,p.z)*(1.-smoothstep(.291,.37,x));
  float fall=1.-smoothstep(-.16,.92,dot(n,normalize(vec3(-.36,.43,.81))));
  float edge=pow(1.-clamp(dot(n,v),0.,1.),2.);
  vec2 b=vec2((x-.172)*8.3,(y+.227)*15.3);
  vec2 f=vec2(x*42.,(y+.216)*43.);
  float blush=exp(-dot(b,b));
  float pearl=exp(-dot(f,f));
  vec3 c=vec3(.987,.796,.773)*mix(vec3(1.),vec3(.779,.648,.776),fall);
  c+=blush*vec3(.036,-.129,-.081)+pearl*vec3(.112,.19,.23);
  c+=edge*vec3(.059,.069,.106);
  float cap=fringe16(p)*smoothstep(-.188,-.053,y);
  c*=mix(vec3(1.),vec3(.911,.786,.84),cap);
  vec2 lip=vec2(x*27.,(y+.345)*72.);
  c-=exp(-dot(lip,lip))*vec3(.004,.093,.068);
  float inner=(1.-smoothstep(.10,.48,tone.g))*(1.-smoothstep(.034,.062,x))*smoothstep(.272,.329,-y);
  c=mix(c,old,inner);
  return mix(old,c,front*smoothstep(-.475,-.403,y));
}
