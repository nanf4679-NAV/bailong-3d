// A separate fitted underlayer, constructed from the neutral chart before
// stockings and outer garments. Skin weights and muscle response are shared.
// Geometry extends one triangle beyond the two scalloped cutting curves.
function lining(source,body,pos,idx,skin){
 const uv=body.neutralChart,depth=body.neutralDepth;
 const positions=[],sew=[],ids=[],weights=[],triangles=[],lookup=new Map();
 const normals=body.geometry.attributes.normal,mat=new T.Matrix3().getNormalMatrix(body.matrixWorld),d=V();
 const cut=new Float32Array(depth.length);
 for(let i=0;i<cut.length;i++){
    const x=abs(uv[3*i]),y=uv[3*i+1],z=depth[i];
    const top=4.129+.047*grad(.01,.54,x)-.016*z;
    const hem=3.26+.219*grad(.047,.572,x)+.069*grad(-.21,.19,z);
    cut[i]=min(top-y,y-hem)
 }
 function vertex(i){
    if(lookup.has(i))return lookup.get(i);
    const k=positions.length/3;lookup.set(i,k);
    const x=uv[3*i],y=uv[3*i+1],z=depth[i];
    const gap=.0035+.0009*exp(-((cut[i]-.049)**2)/.00084);
    d.fromBufferAttribute(normals,i).applyMatrix3(mat).normalize();
    positions.push(pos[3*i]+gap*d.x,pos[3*i+1]+gap*d.y,pos[3*i+2]+gap*d.z);
    sew.push(x,y,z);
    for(let j=4*i;j<4*i+4;j++){ids.push(skin.ids[j]);weights.push(skin.weights[j])}
    return k
 }
 for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2];
    if(max(cut[a],cut[b],cut[c])<-.027)continue;
    triangles.push(vertex(a),vertex(b),vertex(c))
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(triangles);geo.computeVertexNormals();
 const panel=new T.Mesh(geo,silk);panel.name='Pearl_lace_briefs';panel.robe=-11;
 panel.restBinding={ids:new Uint16Array(ids),weights:new Float32Array(weights)};
 panel.neutralChart=new Float32Array(sew);source.add(panel)
}
