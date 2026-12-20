// Shape the connected skin before the atlas/torso turn. The leg centre
// moves in the sagittal plane in this stance. Never scale about world zero.
{
 const body=figure.getObjectByName('Mannequin'),geo=body.geometry,points=geo.attributes.position;
 const inv=body.matrixWorld.clone().invert(),p=V();
 const legs=[
  [.27,-.222,.64,.253,-.31],[.55,-.228,.59,.248,-.366],[.98,-.239,.539,.237,-.417],
  [1.26,-.252,.502,.222,-.455],[1.49,-.265,.487,.209,-.466],[1.71,-.279,.535,.196,-.418],
  [1.91,-.298,.564,.177,-.392],[2.13,-.294,.525,.186,-.394],[2.42,-.277,.467,.21,-.299],
  [2.67,-.261,.403,.226,-.226],[3,-.231,.302,.253,-.145],[3.32,-.193,.215,.273,-.078],[3.69,-.169,.113,.292,-.057]
 ];
 const gauss=(x,c,r)=>Math.exp(-(((x-c)/r)**2));
 for(let i=0;i<points.count;i++){
   p.fromBufferAttribute(points,i).applyMatrix4(body.matrixWorld);
   const {x,y,z}=p;
   if(y<.55||y>5.78)continue;
   if(y<3.69){
      const side=x<0?1:3;
      let j=1;while(legs[j][0]<y)j++;
      const a=legs[j-1],b=legs[j],t=(y-a[0])/(b[0]-a[0]);
      const cx=mix(a[side],b[side],t),cz=mix(a[side+1],b[side+1],t);
      const front=ramp3(-.12,.14,z-cz),outside=ramp3(-.06,.115,(x-cx)*Math.sign(x));
      const calf=gauss(y,1.47,.218),ankle=gauss(y,.79,.246);
      const knee=gauss(y,1.901,.114),shin=gauss(y,1.681,.103);
      const thigh=gauss(y,3.173,.601),low=gauss(y,2.349,.25);
      p.x+=(x-cx)*(-.076*ankle-.083*calf+.032*shin+.044*low+.086*thigh*(.12+.88*outside));
      p.z+=(z-cz)*(-.044*ankle-.079*calf+.039*low+.069*thigh);
      p.z+=.011*knee*front-.016*gauss(y,1.368,.226)*(1-front)-.016*calf*front;
   }
   if(y>3.18){
      const axis=.074-.116*ramp3(4.06,5.59,y);
      const X=x-axis;
      const trunk=1-ramp3(.324,.49,abs(X))*ramp3(4.38,4.72,y);
      const hip=gauss(y,3.828,.297),high=gauss(y,4.267,.193),waist=gauss(y,4.735,.255);
      p.x+=X*(.061*hip-.038*high+.046*waist)*trunk;
      p.z+=(.048*hip+.034*waist-.017*high)*z*trunk;
      p.z-=.043*gauss(y,3.742,.247)*ramp3(.026,.255,-z);
      // Front of the rib cage, sternum and lower fold. Taper clear of the axilla.
      const front=ramp3(.104,.265,z)*(1-ramp3(.261,.4,abs(X)))*(1-ramp3(.414,.49,z));
      const projection=gauss(y,5.269,.156)*gauss(abs(X),.157,.136);
      p.z+=front*(.044*projection-.013*gauss(y,5.072,.079)+.011*gauss(y,4.504,.213));
      p.y+=.014*front*projection;
      p.z+=.012*gauss(y,5.602,.071)*ramp3(.05,.2,z)*gauss(abs(X),.172,.121);
   }
   p.applyMatrix4(inv);points.setXYZ(i,p.x,p.y,p.z);
 }
 geo.computeVertexNormals();geo.boundingSphere=null;geo.boundingBox=null;
}
