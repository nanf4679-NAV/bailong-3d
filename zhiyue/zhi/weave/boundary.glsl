// Use the same instep boundary in the depth and colour passes. The
// intersection follows the ankle strap, with a small overlap inside it.
bool hiddenKnit(float zone){
   if(wMode.y<.5)return true;
   if(wMode.y<1.5)return PART==14;
   const float rise=.018;
   float joint=.324-rise*vCylinder.y;
   if(PART==14)return texPoint.y<joint-.004||(wKnitSide>0.&&zone!=wKnitSide);
   return texPoint.y>joint+.003;
}
