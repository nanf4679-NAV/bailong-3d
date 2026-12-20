/* Fixed step of the atelier's XPBD mesh. Freestanding wasm32, no system calls.
   The layout is fixed-width for easy transfer to/from the vertex renderer.
   A Javascript reference solver remains in the player for restricted browsers.
   Build with node weave/compile.cjs /path/to/zig.exe
*/
typedef struct { float x,y,z; } Vec;
typedef struct {
   Vec p,old,q,history,prev,normal,offset,target;
   float mass,inside,weight,torn,pin,stress,cosu,sinu;
} Node;
typedef struct {
   unsigned i,j,axis;
   float rest,inv,ma,open,len,epsilon,lambda;
} Link;
typedef struct {
   Vec a,b,lo,hi;
   float scale,r,dr,pad;
} Body;
typedef struct {
   float drag,k,lag,free,gravity,exposedY,exposed,unused;
   float wx,wz,dx,dz,cx,cz,cy,dy;
} Row;
typedef struct {float k[5],e,ratio,bend,step,floor,turn,flare,x,y,z,tension;} Params;
_Static_assert(sizeof(Node)==128 && sizeof(Link)==40 && sizeof(Body)==64 && sizeof(Row)==64 && sizeof(Params)==64,"layout");
static unsigned char memory[4194304] __attribute__((aligned(16)));
__attribute__((export_name("start"))) unsigned pool(void){return (unsigned)&memory[0];}
static inline float low(float a,float b){return a<b?a:b;}
static inline float high(float a,float b){return a>b?a:b;}
static inline float sat(float x){return high(0.f,low(x,1.f));}
static inline float root(float x){return __builtin_sqrtf(x);}
static inline float grad(float a,float b,float x){float t=sat((x-a)/(b-a));return t*t*(3.f-2.f*t);}
static inline Vec plus(Vec a,Vec b){return (Vec){a.x+b.x,a.y+b.y,a.z+b.z};}
static inline Vec sub(Vec a,Vec b){return (Vec){a.x-b.x,a.y-b.y,a.z-b.z};}
static inline Vec scale(Vec a,float k){return (Vec){a.x*k,a.y*k,a.z*k};}
static inline Vec add(Vec a,Vec b,float k){return plus(a,scale(b,k));}
static inline Vec mix(Vec a,Vec b,float t){return add(a,sub(b,a),t);}
static inline float dot(Vec a,Vec b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float sq(Vec a){return dot(a,a);}
static inline Vec cap(Vec a,float k){float d=sq(a);return d>k*k?scale(a,k/root(d)):a;}
static inline void project(Node *nodes,Link *l,int last,float limit){
   if(l->open>.99f)return;
   Node *a=nodes+l->i,*b=nodes+l->j;
   Vec d=sub(b->p,a->p);float mag=root(sq(d)+1.e-11f),err=mag-l->len;
   float cor=(err-l->epsilon*l->lambda)/(1.f+l->epsilon);
   l->lambda+=cor;
   if(last&&l->axis<2&&err>0&&l->open<.05f)cor=high(cor,(err-l->len*limit)*.8f);
   float m=cor/mag,v=m*l->ma;
   a->p=add(a->p,d,v);b->p=add(b->p,d,v-m);
}
static inline void contact(Node *n,int slot,float v,int last,const Params *f,const Body *boxes,int released){
   Vec p=n->p;
   if(slot==2){
      Vec d=sub(p,n->q);float r=dot(d,n->normal);
      float slip=.112f+low(.591f,high(0,r)*2.45f+low(.494f,n->weight*1.72f));
      Vec tang=add(d,n->normal,-r);
      p=add(plus(n->q,cap(tang,slip)),n->normal,high(r,.00065f));
      if(last&&r<.0026f&&released)n->old=mix(n->old,p,.14f);
   }else{
      if(p.y<f->floor){
         p.y=f->floor;
         if(last){
            n->old.y=high(n->old.y,p.y);
            n->old.x+=.38f*(p.x-n->old.x);
            n->old.z+=.38f*(p.z-n->old.z);
         }
      }
      if(slot==1&&p.y<4.82f){
         float x=p.x+.022f,z=p.z-.027f,d=x*x+z*z;
         float rr=low(n->inside+.036f+.14f*grad(3.86f,1.14f,p.y),.407f+.337f*(1.f-grad(1.8f,4.6f,p.y)));
         if(d<rr*rr){
            float m=(rr/high(.002f,root(d))-1.f)*grad(.018f,.276f,v);
            p.x+=x*m;p.z+=z*m;
         }
      }
      int count=slot==1?15:6;
      for(int i=0;i<count;i++){
         const Body *box=boxes+i;
         if(p.x<box->lo.x||p.x>box->hi.x||p.y<box->lo.y||p.y>box->hi.y||p.z<box->lo.z||p.z>box->hi.z)continue;
         Vec rel=sub(p,box->a);
         float t=sat(dot(rel,box->b)*box->scale);
         Vec offset=add(rel,box->b,-t);
         float r=box->r+box->dr*t;
         if(i==1||i==4){float d=t*(1.f-t);r+=.027f*16.f*d/(5.f-4.f*d);}
         float d=sq(offset);
         if(d>=r*r)continue;
         float limit=slot==0?n->mass:grad(.01f,.205f,v);
         p=add(p,offset,limit*(r/high(.00001f,root(d))-1.f)*.96f);
         if(last&&f->tension>.2f&&d<r*r*.965f)n->old=mix(n->old,p,.134f*limit);
      }
   }
   if(last)p=plus(n->q,cap(sub(p,n->q),slot==0?1.91f:slot==1?2.83f:.78f));
   n->p=p;
}
__attribute__((export_name("solve")))
void solve(Node *restrict a,Link *restrict e,Row *restrict rows,Body *restrict boxes,Params *restrict f,
      int width,int h,int loop,int slot,int k,int passes,int grab,int released,int measure){
   const int count=width*(h+1);
   int sock=slot==2;
   const float step=f->step,limit=sock?.43f+.78f*f->e:.17f+.38f*f->e;
   for(int y=0;y<=h;y++){
      const Row b=rows[y];
      for(int x=0;x<width;x++){
         Node *n=a+y*width+x;
         Vec q=n->q;
         if(n->mass<.0001f){
            n->p=q;n->old=q;n->history=q;n->prev=(Vec){0,0,0};n->offset=n->prev;continue;
         }
         Vec v=cap(sub(sub(n->p,n->old),n->prev),sock?.064f:.122f);
         Vec d=sub(q,n->history);
         Vec p=add(add(add(n->p,v,b.drag),d,1.f-b.lag),n->prev,b.lag);
         n->prev=d;n->history=q;n->old=n->p;
         p=mix(p,q,b.k*n->mass*(1.f-(grab?.93f*n->weight:0.f)));
         if(!sock){
            const float wx=b.wx+n->cosu*b.dx+n->sinu*b.cx;
            const float wz=b.wz+n->cosu*b.dz+n->sinu*b.cz;
            float gx=f->x+p.z*f->turn+p.x*f->flare;
            float gz=f->z-p.x*f->turn+p.z*f->flare;
            float gy=b.exposedY-b.gravity*low(1.f,high(0,p.y-q.y)*5.6f+__builtin_fabsf(p.x-q.x)*.146f)+n->cosu*b.cy+n->sinu*b.dy;
            p.x+=step*(wx+b.exposed*gx);
            p.z+=step*(wz+b.exposed*gz);
            p.y+=step*b.exposed*gy;
         }
         n->p=p;n->offset=sub(p,q);n->stress*=.891f;
      }
   }
   for(int y=1;y<=h;y++){
      for(int x=0;x<width;x++){
         int i=y*width+x;
         Node *n=a+i;
         if(n->mass<.0001f)continue;
         Vec c=scale(n->offset,-2.f);
         Vec vert=plus(c,plus(a[i-width].offset,a[y==h?i:i+width].offset));
         int il=x?i-1:loop?i+width-1:i;
         int ir=x<width-1?i+1:loop?i-width+1:i;
         Vec horiz=plus(c,plus(a[il].offset,a[ir].offset));
         n->p=add(n->p,add(vert,horiz,.72f),f->bend*n->mass*(1.f-.84f*n->torn));
      }
   }
   for(int i=0;i<k;i++){
      Link *b=e+i;
      Vec d=sub(a[b->j].q,a[b->i].q);
      b->len=high(.00023f,b->rest+(root(sq(d))-b->rest)*f->ratio);
      b->epsilon=f->k[b->axis]*b->inv+b->open*27.f;
      b->lambda=0;
   }
   for(int it=0;it<passes;it++){
      if(grab)for(int i=width;i<count;i++){
         Node *n=a+i;
         if(n->pin>0.f)n->p=mix(n->p,n->target,n->pin*(it%2?.486f:.72f));
      }
      int last=it+1==passes;
      if(it%2)for(int i=k-1;i>=0;i--)project(a,e+i,last,limit);
      else for(int i=0;i<k;i++)project(a,e+i,last,limit);
      if(it==1||last){
         for(int y=1;y<=h;y++)for(int i=y*width;i<(y+1)*width;i++){
            if(a[i].mass>=.0001f)contact(a+i,slot,((float)y)/h,last,f,boxes,released);
         }
      }
   }
   if(measure){
      float sum=0,largest=0;int edges=0;
      for(int i=0;i<k;i++){
         Link *l=e+i;
         if(l->axis>1||l->open>.59f)continue;
         Node *x=a+l->i,*y=a+l->j;
         if(grab&&x->weight<.003f&&y->weight<.003f)continue;
         float strain=low(1.2f,high(0.f,root(sq(sub(x->p,y->p)))/l->len-1.f));
         x->stress=high(x->stress,strain);y->stress=high(y->stress,strain);
         if(grab&&x->weight+y->weight>.273f){sum+=strain;edges++;largest=high(largest,strain);}
      }
      f->x=edges?sum/edges:0;f->y=largest;
   }
}
