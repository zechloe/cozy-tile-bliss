// The kitten while she moves, drawn live from the same 3D model as her pictures. She really turns and steps, so no picture
// ever has to fade into the next one. While she sleeps, the ready-made pictures are used, because they cost the phone nothing
const Kitten3D=(()=>{
const W=160,H=152,Q=2,S=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},lm=(a,b,k)=>a+(b-a)*k,PI2=Math.PI*2;
// ---- her poses. Front paws first, then the back ones; the tail is a curve of four points
const stand=()=>({hip:[-.47,.62,0],ch:[.27,.65,0],head:[.60,1.08,0],hy:0,hp:-.02,hr:0,paw:[[.30,.075,.165],[.30,.075,-.165],[-.50,.075,.18],[-.50,.075,-.18]],top:[[.28,.50,.15],[.28,.50,-.15],[-.46,.50,.17],[-.46,.50,-.17]],tail:[[-.74,.74,0],[-1.10,.78,0],[-1.10,1.20,0],[-.93,1.52,0]],eye:.55,rh:.315,rc:.295,haunch:0,ear:[0,0]}),
 lie=()=>({hip:[-.40,.33,.03],ch:[.20,.30,0],head:[.50,.44,.02],hy:.10,hp:-.10,hr:-.06,paw:[[.58,.075,.21],[.56,.075,-.22],[-.14,.075,.40],[-.12,.075,-.40]],top:[[.22,.24,.16],[.22,.24,-.16],[-.36,.26,.20],[-.36,.26,-.20]],tail:[[-.66,.24,-.02],[-1.02,.12,-.30],[-.66,.10,-.76],[-.02,.10,-.56]],eye:0,rh:.335,rc:.30,haunch:1,ear:[0,0]}),
 low=()=>{const p=lie();p.head=[.52,.66,0];p.hp=.03;p.hr=0;p.hy=.05;p.eye=.55;p.ch[1]=.36;return p},
 stretch=()=>{const p=stand();p.hip=[-.50,.72,0];p.ch=[.24,.36,0];p.head=[.62,.62,0];p.hp=.10;p.paw[0]=[.74,.075,.17];p.paw[1]=[.74,.075,-.17];p.top[0]=[.32,.28,.15];p.top[1]=[.32,.28,-.15];p.tail[1]=[-1,1,0];p.tail[2]=[-1.15,1.35,0];p.tail[3]=[-1,1.70,0];p.eye=.12;return p};
const mix=(a,b,k)=>{if(typeof a==='number')return lm(a,b,k);if(Array.isArray(a))return a.map((v,i)=>mix(v,b[i],k));const o={};for(const n in a)o[n]=mix(a[n],b[n],k);return o};
function walk(f){const p=stand(),ph=[0,.5,.62,.12];for(let i=0;i<4;i++){let a=f+ph[i];a-=Math.floor(a);let x,y=0;if(a<.58)x=lm(1,-1,a/.58);else{const k=(a-.58)/.42;x=lm(-1,1,k*k*(3-2*k));y=Math.sin(k*Math.PI)}p.paw[i][0]+=x*.205;p.paw[i][1]+=y*.125;p.top[i][0]+=x*.03}
 const b=Math.sin(f*PI2*2+.6),w=Math.sin(f*PI2);p.hip[1]+=.014*b;p.ch[1]-=.012*b;p.head[1]+=.012*Math.sin(f*PI2*2+1.6);p.hip[2]=.018*w;p.hr=.025*w;p.tail[2][2]+=.10*w;p.tail[3][2]+=.26*Math.sin(f*PI2-.7);p.tail[1][2]+=.03*w;return p}
// on the way down or up the tail swings round behind her instead of through her
const swing=(p,w)=>{p.tail[1]=mix(p.tail[1],[-1.15,.35,-.35],w*.45);p.tail[2]=mix(p.tail[2],[-1.35,.45,-.45],w*.55);p.tail[3]=mix(p.tail[3],[-1.30,.70,-.60],w*.60)};
function wake(x){const L=lie(),B=low();if(x<=.30){L.eye=.55*S(.02,.30,x);return L}if(x<.58){L.eye=.55;return mix(L,B,S(.30,.58,x))}const q=S(.58,1,x),p=mix(B,stand(),q),w=4*q*(1-q);swing(p,w);p.paw.forEach((a,i)=>a[1]+=.05*w*(i%2?1:.4));return p}
function flop(x){const q=S(0,1,x),p=mix(stretch(),lie(),q),w=4*q*(1-q);p.eye=lm(.12,0,q);swing(p,w);return p}
// asleep: the same movements as the pictures, so she can wake from the middle of any of them
function nap(k,x){const p=lie(),b=k==='e'||k==='g'?0:x<.42?S(0,.42,x):1-S(.42,.90,x);p.rh+=.054*b;p.rc+=.040*b;p.hip[1]+=.034*b;p.ch[1]+=.022*b;p.head[1]+=.034*b;p.hp+=.050*b;
 if(k==='t'){const q=S(.05,.45,x)*(1-S(.55,.97,x));p.tail[3][1]+=.36*q;p.tail[2][1]+=.12*q;p.tail[3][0]-=.10*q;p.tail[3][2]-=.06*q}
 if(k==='f'){const q=S(.05,.18,x)*(1-S(.20,.36,x))+.8*S(.40,.52,x)*(1-S(.55,.80,x));p.tail[3][1]+=.24*q;p.tail[3][0]+=.10*q;p.tail[2][1]+=.04*q}
 if(k==='e'||k==='g')p.ear[k==='e'?1:0]=(k==='e'?1.2:1.15)*(S(0,.18,x)*(1-S(.24,.46,x))+.75*S(.48,.62,x)*(1-S(.68,1,x)));return p}
// facing right, everything that leans to one side leans to the other
const flip=p=>{p.head[2]*=-1;p.hy*=-1;p.hr*=-1;p.tail.forEach(t=>t[2]*=-1);for(const i of[0,2]){const a=p.paw[i],b=p.paw[i+1];p.paw[i]=[b[0],b[1],-b[2]];p.paw[i+1]=[a[0],a[1],-a[2]]}return p};
const pose=(k,x,right)=>{const p=k==='walk'?walk(x):k==='wake'?wake(x):k==='stretch'?mix(stand(),stretch(),x):k==='flop'?flop(x):k==='stand'?stand():nap(k,x);return right&&k!=='walk'?flip(p):p};
// ---- drawing. First her shape and colours at twice the size, then the outline and the whiskers
const VS='#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}';
const F1=`#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 oc;layout(location=1) out vec4 od;
uniform vec3 hip,ch,head,paw[4],top[4],kn[4],TL[13],tc;uniform mat3 R;uniform vec4 sz;uniform vec2 ear;uniform float eye,tr;uniform vec2 rot;
int id;float tt;
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2,out float t){vec3 pa=p-a,ba=b-a;t=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*t)-mix(r1,r2,t);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k1<1e-5?-r.x:k0*(k0-1.)/k1;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
const vec3 HR=vec3(.43,.385,.485);
float dhead(vec3 q){float d=ell(q,HR);d=smin(d,ell(q-vec3(.13,-.13,0.),vec3(.345,.25,.43)),.12);vec3 m=vec3(q.x,q.y,abs(q.z));return smin(d,ell(m-vec3(.385,-.125,.062),vec3(.085,.072,.085)),.05);}
float dear(vec3 q,float s,float e,out float hollow){vec3 b=vec3(-.02,.17,.265*s),t=s>0.?vec3(-.05+.13*e,.515-.10*e,.395+.17*e):vec3(-.05-.13*e,.515-.085*e,-.395-.075*e);vec3 p=vec3((q.x+.02)/.55-.02,q.yz);float h;float d=cone(p,b,t,.225,.024,h)*.62;vec3 a=normalize(t-b);float z=dot(vec3(0.,-a.z,a.y),q-b);hollow=(q.x>.012&&h>.10&&h<.80&&abs(z)<.140*(1.-h*.92))?1.:0.;return d;}
float map(vec3 p){float t,d;d=cone(p,hip,ch,sz.x,sz.y,t);tt=t;id=1;
 d=smin(d,ell(p-(mix(hip,ch,.45)+vec3(0.,-.03,0.)),vec3(.5,.30,.31)),.10);
 float hn=sz.z;if(hn>.02){vec3 r=vec3(.12+.18*hn,.10+.17*hn,.06+.13*hn);d=smin(d,ell(p-(hip+vec3(.10,-.09,-.21)),r),.09);d=smin(d,ell(p-(hip+vec3(.10,-.09,.21)),r),.09);}
 float u;d=smin(d,cone(p,ch,head+vec3(-.08,-.10,0.),.24,.25,u),.10);
 float legs=1e9;for(int i=0;i<4;i++){float r=i<2?.118:.128,q=cone(p,top[i],kn[i],r*1.22,r,u);q=smin(q,cone(p,kn[i],paw[i]+vec3(-.02,.05,0.),r,r*.86,u),.05);q=smin(q,ell(p-(paw[i]+vec3(.045,.012,0.)),vec3(.150,.082,.118)),.05);legs=min(legs,q);}
 d=smin(d,legs,.085);
 float tl=length(p-tc)-tr;if(tl<.12){tl=1e9;float w=0.;for(int i=0;i<12;i++){float q=cone(p,TL[i],TL[i+1],.088,.088,u);if(q<tl){tl=q;w=(float(i)+u)/12.;}}if(tl<d){id=4;tt=w;}}d=smin(d,tl,.03);
 vec3 q=(p-head)*R;float bd=length(q)-.86;if(bd<d){float h=dhead(q);if(h<d)id=2;d=smin(d,h,.035);float o;float r=dear(q,-1.,ear.x,o);if(r<d){id=5;tt=2.+o*.5;}d=smin(d,r,.03);r=dear(q,1.,ear.y,o);if(r<d){id=5;tt=1.+o*.5;}d=smin(d,r,.03);}
 return d;}
const vec3 ORA=vec3(.957,.592,.235),DAR=vec3(.345,.290,.275),WHI=vec3(1.,.985,.955),PIN=vec3(.945,.600,.600),INK=vec3(.165,.098,.082);
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
vec3 colour(vec3 p,int I,float t,out float flt){flt=0.;
 if(I==4)return t>.80||(t>.26&&t<.40)||(t>.53&&t<.67)?DAR:ORA;
 if(I==5){float a=floor(t);return t-a>.3?PIN:a==1.?ORA:DAR;}
 if(I==2){vec3 q=(p-head)*R;float u=q.z/HR.z,w=q.y/HR.y,f=q.x/HR.x;vec3 c=WHI;float ed=.035*sin(w*9.+1.);
  float lo=mix(-.30,mix(-.12,.30,1.-smoothstep(.45,.95,abs(u)))+.02*sin(u*14.),smoothstep(-.25,.35,f)),gap=f>.1?mix(.05,.17,1.-smoothstep(.25,.9,w)):mix(0.,.05,smoothstep(-.3,.1,f));
  if(w>lo&&u>gap+ed-.02)c=ORA;if(w>lo&&u<-gap+ed)c=DAR;
  if(f>0.){float y=q.y,z=q.z;for(int k=0;k<2;k++){float s=k==0?-1.:1.,a=(z-.220*s)/.116,b=(y+.020)/.116,o=eye,k1=sqrt(max(0.,1.-a*a*.98)),bot=-.62*k1,tp=mix(bot+.02,.60*k1,1.),lid=mix(bot,mix(.06,.46,clamp(o*2.-1.,0.,1.))+.24*(1.-a*a)-.06*a*s,clamp(o*2.,0.,1.));lid=min(lid,tp);if(o<.04)lid=bot;
    if(abs(a)<1.&&b>bot&&b<lid){flt=1.;vec3 e=vec3(.86,.80,.42);float pr=length(vec2(a,(b-.02)*.80));if(pr<.52)e=vec3(.13,.09,.08);if(length(vec2(a-.20,b-lid+.42))<.15&&o>.3)e=vec3(1.);if(pr>=.52&&b>lid-.20)e*=.72;c=e;}
    if(abs(a)<1.05&&abs(b-lid)<.125){flt=1.;c=INK;}if(o>.1&&abs(a)<.93&&abs(b-bot)<.075){flt=1.;c=INK;}}
   float ny=y+.068;if(ny<.030&&ny>-.030&&abs(z)<.040*(ny+.040)/.070+.004){flt=1.;c=vec3(.93,.50,.50);}
   vec2 v=vec2(y,abs(z));float m=seg(v,vec2(-.098,0.),vec2(-.128,0.));for(int i=0;i<6;i++){float A=float(i)/6.*2.5,B=float(i+1)/6.*2.5;m=min(m,seg(v,vec2(-.128-.040*sin(A),.040-.040*cos(A)),vec2(-.128-.040*sin(B),.040-.040*cos(B))));}if(m<.0100){flt=1.;c=INK;}}
  return c;}
 vec3 ax=normalize(ch-hip),r=p-hip;float al=dot(r,ax)/length(ch-hip);vec3 up=normalize(vec3(0.,1.,0.)-ax*ax.y),sd=cross(ax,up);float a=dot(r,up)/.33,b=dot(r,sd)/.33,h=atan(b,a),lw=1.36+.30*sin(al*6.5+(b>0.?.6:2.4));if(al>.60)lw-=(al-.60)*4.6;
 if(abs(h)<lw&&al<.98){vec3 K[6]=vec3[6](vec3(.58,.62,.125),vec3(.42,-.62,.14),vec3(.04,.80,.145),vec3(-.05,-.62,.12),vec3(.26,1.30,.075),vec3(.14,-1.32,.085));for(int i=0;i<6;i++){vec2 e=vec2(al-K[i].x,h-K[i].y);if(length(e*vec2(.9,.36))<K[i].z*(1.+.10*sin(5.*atan(e.y,e.x)+float(i))))return DAR;}return ORA;}
 return WHI;}
vec3 tol(vec3 v){return vec3(v.x*rot.x+v.z*rot.y,v.y,-v.x*rot.y+v.z*rot.x);}
void main(){float cp=cos(.40),sp=sin(.40),Sc=${W*Q}./2.72;float X=(gl_FragCoord.x-${W*Q/2}.)/Sc,Y=(gl_FragCoord.y-${H*Q}.*(1.-.795))/Sc;vec3 dir=tol(vec3(0.,-sp,-cp)),lig=tol(normalize(vec3(-.45,.95,.62))),U=tol(vec3(0.,cp,-sp)),RR=tol(vec3(1.,0.,0.)),o=RR*X+U*Y-dir*3.;
 oc=vec4(0.);od=vec4(1.);vec3 C=vec3(-.1,.75,0.);float b=dot(C-o,dir);if(length(o+dir*b-C)>1.45)return;float t=b-1.5;bool hit=false;vec3 p=o;for(int n=0;n<90;n++){if(t>5.2)break;p=o+dir*t;float d=map(p);if(d<.0016){hit=true;break;}t+=d*.84;}if(!hit)return;
 map(p);int I=id;float T=tt;vec2 e=vec2(.0045,-.0045);vec3 n=normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));
 float fl;vec3 c=colour(p,I,T,fl);float df=dot(n,lig)*.5+.5,s=smoothstep(.36,.60,df),ao=clamp(map(p+n*.10)/.10,0.,1.);s=min(s,.25+.75*smoothstep(.25,.85,ao));if(fl<.5){c=mix(c,vec3(1.),smoothstep(.90,.985,df)*.10);c*=mix(vec3(.80,.735,.745),vec3(1.),s);}
 oc=vec4(c,1.);float z=clamp((t-1.)/5.,0.,.9999)*255.;od=vec4(floor(z)/255.,fract(z),0.,1.);}`;
const F2=`#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D A,B;uniform vec3 wk[42];out vec4 o;
float dep(ivec2 q){if(q.x<0||q.y<0||q.x>=${W*Q}||q.y>=${H*Q})return 1e3;vec4 v=texelFetch(B,q,0);return v.x>.999?1e3:(v.x*255.+v.y)/255.*5.+1.;}
void main(){vec4 sum=vec4(0.);ivec2 b=ivec2(gl_FragCoord.xy)*${Q};for(int j=0;j<${Q};j++)for(int i=0;i<${Q};i++){ivec2 q=b+ivec2(i,j);float d0=dep(q),near=9.,inn=9.;for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){float r=length(vec2(x,y));if(r>3.6)continue;float d1=dep(q+ivec2(x,y));if(d0>1e2){if(d1<1e2)near=min(near,r);}else if(d1<1e2&&d0-d1>.13)inn=min(inn,r);}
 float ln=d0>1e2?clamp(3.1-near,0.,1.):clamp(2.1-inn,0.,1.);
 vec2 P=vec2(q)+.5;for(int w=0;w<6;w++)for(int k=0;k<6;k++){vec3 a=wk[w*7+k],c=wk[w*7+k+1];vec2 e=c.xy-a.xy,f=P-a.xy;float h=clamp(dot(f,e)/dot(e,e),0.,1.);if(mix(a.z,c.z,h)<d0+.02)ln=max(ln,clamp(1.25-.35*float(k)/6.-length(f-e*h),0.,1.)*.95);}
 vec4 c=texelFetch(A,q,0);vec3 K=vec3(.165,.098,.082);sum+=vec4(mix(c.rgb*c.a,K,ln),max(c.a,ln));}o=sum/${Q*Q}.;}`;
let gl=null,cv=null,p1,p2,ok=false,tex=[],fb,u1={},u2={},pend=0;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return p};
// The phone prepares her once, in the background, before she is needed
function init(){if(gl||pend)return;pend=1;try{cv=document.createElement('canvas');cv.width=W;cv.height=H;gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});if(!gl)return;cv.addEventListener('webglcontextlost',()=>{ok=false;gl=null;pend=0});
 const par=gl.getExtension('KHR_parallel_shader_compile');p1=prog(VS,F1);p2=prog(VS,F2);const G=gl,fin=()=>{if(gl!==G)return;if(par&&!gl.getProgramParameter(p1,par.COMPLETION_STATUS_KHR))return setTimeout(fin,60);if(!gl.getProgramParameter(p1,gl.LINK_STATUS)||!gl.getProgramParameter(p2,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(p1),gl.getProgramInfoLog(p2));return}
  for(const[p,u,n]of[[p1,u1,['hip','ch','head','paw','top','kn','TL','tc','tr','R','sz','ear','eye','rot']],[p2,u2,['A','B','wk']]])for(const k of n)u[k]=gl.getUniformLocation(p,k);
  fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);for(let i=0;i<2;i++){tex[i]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex[i]);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,W*Q,H*Q);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,tex[i],0)}gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.bindVertexArray(gl.createVertexArray());ok=true;draw(stand(),Math.PI*.75)};fin()}catch(e){gl=null}}
// one picture of her: the pose, and which way she faces (0 right, a quarter turn toward us)
function draw(G,th){if(!ok)return null;const c=Math.cos,s=Math.sin,[cy,sy,cp,sp,cr,sr]=[c(G.hy),s(G.hy),c(G.hp),s(G.hp),c(G.hr),s(G.hr)],mul=(a,b)=>{const o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]);return o};
 const R=mul([cy,0,-sy,0,1,0,sy,0,cy],mul([cp,-sp,0,sp,cp,0,0,0,1],[1,0,0,0,cr,-sr,0,sr,cr]));
 const kn=G.paw.map((b,i)=>{const a=G.top[i],L2=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2,bend=Math.sqrt(Math.max(0,.52*.52-L2))*.42+.015;return[lm(a[0],b[0],.52)+(i<2?-bend*.75:bend*.9),lm(a[1],b[1]+.06,.52)+bend*.25,lm(a[2],b[2],.52)+(i%2?-1:1)*bend*.35]});
 const T=[];for(let i=0;i<=12;i++){const t=i/12,u=1-t,k=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];T.push([0,1,2].map(j=>k.reduce((z,v,n)=>z+v*G.tail[n][j],0)))}const tc=[0,1,2].map(j=>(Math.min(...T.map(t=>t[j]))+Math.max(...T.map(t=>t[j])))/2),tr=Math.max(...T.map(t=>Math.hypot(t[0]-tc[0],t[1]-tc[1],t[2]-tc[2])))+.088;
 const F=a=>new Float32Array(a.flat()),ct=c(th),st=s(th),C=c(.40),D=s(.40),tol=(x,y,z)=>[x*ct+z*st,y,-x*st+z*ct],dir=tol(0,-D,-C),U=tol(0,C,-D),RR=tol(1,0,0),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],Sc=W*Q/2.72,wk=[];
 for(const g of[-1,1])for(let w=0;w<3;w++)for(let n=0;n<7;n++){const t=.02+n/6*.98,q=[.33-.10*t,-.115-.018*w+(.045-.055*w)*t-.05*t*t,g*(.19+.42*t)],p=[0,1,2].map(i=>G.head[i]+R[i*3]*q[0]+R[i*3+1]*q[1]+R[i*3+2]*q[2]);wk.push([dot(p,RR)*Sc+W*Q/2,H*Q*(1-.795)+dot(p,U)*Sc,dot(p,dir)+3])}
 gl.useProgram(p1);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,W*Q,H*Q);gl.uniform3fv(u1.hip,G.hip);gl.uniform3fv(u1.ch,G.ch);gl.uniform3fv(u1.head,G.head);gl.uniform3fv(u1.paw,F(G.paw));gl.uniform3fv(u1.top,F(G.top));gl.uniform3fv(u1.kn,F(kn));gl.uniform3fv(u1.TL,F(T));gl.uniform3fv(u1.tc,tc);gl.uniform1f(u1.tr,tr);gl.uniformMatrix3fv(u1.R,true,R);gl.uniform4f(u1.sz,G.rh,G.rc,G.haunch,0);gl.uniform2fv(u1.ear,G.ear);gl.uniform1f(u1.eye,G.eye);gl.uniform2f(u1.rot,ct,st);gl.disable(gl.BLEND);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.useProgram(p2);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);for(let i=0;i<2;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i])}gl.uniform1i(u2.A,0);gl.uniform1i(u2.B,1);gl.uniform3fv(u2.wk,F(wk));gl.drawArrays(gl.TRIANGLES,0,3);return cv}
return{init,pose,mix,draw,get ready(){return ok}}})();
