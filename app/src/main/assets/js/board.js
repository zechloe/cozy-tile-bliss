// Draws the tiles, their shadows, the chips and the sparkles with WebGL. It knows nothing about the rules.
// Every tile is a real rounded block seen from slightly below and to the right, so its face stays flat to the player
// and its lower and right sides show.
const Board=(()=>{
const T=.5,KX=.15,KY=.225,HH=.6325,R=.135,BV=.05;      // thickness, how far the sides show, half height, corner, edge rounding
const SX=KX*T,SY=KY*T;                                  // how far one layer moves up and to the left
let cv,gl,P={},buf={},tex,ready=false,vw=1,vh=1,dpr=1,lost=false,onReady=null,img=null,slot=new Map(),want='';const COLS=8,CW=256,CH=320;const big=d=>d.startsWith('outfit')?1.16:1;
// Outfits are tall and slim, so they are drawn a little larger than other pictures
const VS=`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 n;
layout(location=2)in vec4 a;layout(location=3)in vec4 b;layout(location=4)in vec4 c;
uniform vec2 V;out vec3 N,L;flat out float cell;flat out float bk;flat out vec4 U;out vec4 S;out float Q;
void main(){float cr=cos(b.x),sr=sin(b.x),cy=cos(b.y),sy=sin(b.y);vec3 q=vec3(p.x,p.y,p.z+${(T/2).toFixed(3)});
 q=vec3(q.x*cy+q.z*sy,q.y,-q.x*sy+q.z*cy);vec3 m=vec3(n.x*cy+n.z*sy,n.y,-n.x*sy+n.z*cy);q.z-=${(T/2).toFixed(3)};
 vec2 s=vec2(q.x-${KX.toFixed(3)}*q.z,q.y-${KY.toFixed(3)}*q.z);s=vec2(s.x*cr-s.y*sr,s.x*sr+s.y*cr);m.xy=vec2(m.x*cr-m.y*sr,m.x*sr+m.y*cr);
 vec2 w=(a.xy+s*a.z)/V*2.-1.;gl_Position=vec4(w.x,-w.y,1.-(a.w+q.z+2.)/32.,1.);N=m;L=p;S=vec4(b.w,c.x,c.y,n.z);Q=c.z;bk=floor(b.z/64.+.001);cell=b.z-bk*64.;float w0=abs(c.w);U=vec4(floor(w0/65536.),mod(floor(w0/256.),256.),mod(w0,256.),0.)/255.;U.w=c.w==0.?0.:c.w<0.?2.:1.;}`;
const FS=`#version 300 es
precision highp float;in vec3 N,L;flat in float cell;flat in float bk;flat in vec4 U;in vec4 S;in float Q;uniform sampler2D A;uniform vec3 K;uniform vec2 G;uniform float Z,BK;out vec4 o;
vec2 gx,gy;
vec3 pic(vec2 l,float c,vec3 e){vec2 u=l/vec2(.93,1.1625)+.5;if(u.x<.004||u.y<.004||u.x>.996||u.y>.996)return e;vec2 g=vec2(mod(c,G.x),floor(c/G.x));return textureGrad(A,(g+u)/G,gx,gy).rgb;}
void main(){gx=dFdx(L.xy)/vec2(.93,1.1625)/G;gy=dFdy(L.xy)/vec2(.93,1.1625)/G;vec3 n=normalize(N);if(n.z<-.02)discard;float lit=dot(n,normalize(vec3(-.42,-.62,.86)));
 bool back=L.z<${(-T*.60).toFixed(3)};vec3 base=U.w>0.?U.rgb*(back?.82:1.):back?(bk>.5?vec3(.72,.48,.91):K):vec3(1.,.995,.985);vec3 col=base*mix(back||U.w>0.?vec3(.60,.52,.62):vec3(.71,.67,.73),vec3(1.),smoothstep(-.28,.78,lit));
 // the seam between the white block and its coloured back
 col*=1.-.20*smoothstep(.022,.0,abs(L.z+${(T*.60).toFixed(3)}));
 if(S.w>.9){vec3 t=pic(L.xy,cell,U.w>0.?U.rgb*1.12:vec3(1.));col=vec3(1.,.997,.99)*t;float e=max(abs(L.x)/.5,abs(L.y)/${HH.toFixed(4)});col*=1.-.035*smoothstep(.72,1.,e);if(U.w>1.5){float d=L.x+L.y*.55-Z;col+=vec3(1.,.97,.86)*(.34*exp(-d*d*46.)+.16*exp(-(d+.34)*(d+.34)*260.));}}
 if(S.w<-.9){vec3 t=pic(vec2(-L.x,L.y),bk,bk>.5?vec3(.72,.48,.91):BK>.5?K:vec3(1.));if(BK>.5||bk>.5)col=t;else{float fl=smoothstep(.04,.22,1.-min(t.g,t.b));col=mix(K*1.06,t,fl);vec2 d=abs(L.xy)-vec2(.37,.50);float r=length(max(d,0.))+min(max(d.x,d.y),0.)-.03;col=mix(col,vec3(1.,.93,.96),.75*smoothstep(.016,.004,abs(r)));}}
 float gl=smoothstep(.80,1.,lit)*(1.-smoothstep(.86,.985,abs(n.z)));col+=gl*.16;
 col=mix(col,col*vec3(.70,.60,.66)+vec3(.045,.02,.03),S.x);                       // covered
 vec3 y=vec3(1.,.42,.70);col=mix(col,mix(col*vec3(1.,.80,.89),y,.95*(1.-smoothstep(.02,.12,min(.5-abs(L.x),${HH.toFixed(4)}-abs(L.y))))),S.y); // hint
 col=mix(col,col*vec3(1.,.80,.88)+vec3(.02,.0,.01),Q);
 o=vec4(col*S.z,S.z);}`;
const VS2=`#version 300 es
precision highp float;layout(location=0)in vec2 p;layout(location=1)in vec4 a;layout(location=2)in vec4 b;layout(location=3)in vec4 c;uniform vec2 V;out vec2 u;flat out vec4 B;flat out vec4 C;flat out vec2 H;
void main(){float r=b.w;vec2 q=p*a.zw;q=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r));vec2 w=(a.xy+q)/V*2.-1.;gl_Position=vec4(w.x,-w.y,1.-(b.x+2.)/32.,1.);u=p;B=b;C=c;H=a.zw;}`;
const FS2=`#version 300 es
precision highp float;in vec2 u;flat in vec4 B;flat in vec4 C;flat in vec2 H;out vec4 o;
void main(){float t=B.y,k=0.;if(t<.5){float bl=B.z;float rd=bl*1.9;vec2 q=abs(u*H)-(H-bl*1.55-rd);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-rd;k=1.-smoothstep(-bl*1.1,bl*1.35,d);k*=k*(1.6-.6*k);}
 else if(t<1.5){float d=length(u);k=exp(-d*d*4.5)*(1.-smoothstep(.8,1.,d));}
 else if(t<2.5){float d=length(u);k=smoothstep(.13,.0,abs(d-.82))*.9+.25*smoothstep(.82,.2,d)*0.;}
 else{vec2 q=abs(u);float d=pow(q.x,.62)+pow(q.y,.62);k=1.-smoothstep(.78,.98,d);k+=.5*exp(-dot(u,u)*9.);k=min(k,1.);}
 float a=k*C.a;o=vec4(C.rgb*a,t<.5?a:a*B.z);}`;
const VS3=`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec4 a;layout(location=2)in vec4 b;layout(location=3)in vec4 c;layout(location=4)in vec4 d;
uniform vec2 V;uniform float t;uniform float g;out vec3 w;flat out vec3 C;
void main(){float e=t-b.w;if(e<0.||e>c.w){gl_Position=vec4(9.);return;}
 float k=1.5;vec2 v=a.zw*(1.-exp(-k*e))/k;vec2 at=a.xy+v+vec2(0.,g*e*e*.5);
 float an=d.w*e+b.x*9.;vec3 ax=normalize(vec3(sin(b.x*37.),cos(b.x*53.),sin(b.x*71.+1.)));vec3 q=p*vec3(1.,.55+.45*fract(b.x*7.3),.5+.5*fract(b.x*3.7));
 q=q*cos(an)+cross(ax,q)*sin(an)+ax*dot(ax,q)*(1.-cos(an));float s=b.y*smoothstep(0.,.03,e)*(1.-smoothstep(c.w*.72,c.w,e));q*=s;
 vec2 z=(at+q.xy)/V*2.-1.;gl_Position=vec4(z.x,-z.y,1.-(b.z+2.+q.z/200.)/32.,1.);w=q/max(s,.01);C=d.rgb;}`;
const FS3=`#version 300 es
precision highp float;in vec3 w;flat in vec3 C;out vec4 o;void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w)));if(n.z<0.)n=-n;float l=dot(n,normalize(vec3(-.4,.6,.8)));o=vec4(C*mix(vec3(.60,.56,.63),vec3(1.03),smoothstep(-.1,.85,l)),1.);}`;
const VS4=`#version 300 es
precision highp float;layout(location=0)in vec2 p;layout(location=1)in vec4 c;uniform vec2 V;out vec4 C;void main(){vec2 w=p/V*2.-1.;gl_Position=vec4(w.x,-w.y,1.-(14.+2.)/32.,1.);C=c;}`;
const FS4=`#version 300 es
precision highp float;in vec4 C;out vec4 o;void main(){o=vec4(C.rgb*C.a,C.a);}`;
function prog(v,f,U){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={p};for(const k of U)u[k]=gl.getUniformLocation(p,k);return u}
function block(){const pts=[],N=7;for(const[sx,sy,a0]of[[1,1,0],[-1,1,90],[-1,-1,180],[1,-1,270]])for(let i=0;i<=N;i++){const a=(a0+90*i/N)*Math.PI/180;pts.push([sx*(.5-R),sy*(HH-R),Math.cos(a),Math.sin(a)])}
 const M=pts.length,v=[],ix=[],rings=[];
 const ring=(ins,z,nr,nz)=>{const s=v.length/6;for(const[cx,cy,c,d]of pts)v.push(cx+c*(R-ins),cy+d*(R-ins),z,c*nr,d*nr,nz);rings.push(s)};
 const S=5;ring(BV,0,0,1);for(let i=0;i<=S;i++){const a=i/S*Math.PI/2;ring(BV*(1-Math.sin(a)),-BV*(1-Math.cos(a)),Math.sin(a),Math.cos(a))}
 ring(0,-T*.55,1,0);ring(0,-T*.65,1,0);for(let i=0;i<=S;i++){const a=i/S*Math.PI/2;ring(BV*(1-Math.cos(a)),-T+BV*(1-Math.sin(a)),Math.cos(a),-Math.sin(a))}ring(BV,-T,0,-1);
 for(let r=0;r<rings.length-1;r++)for(let i=0;i<M;i++){const a=rings[r]+i,b=rings[r]+(i+1)%M,c=rings[r+1]+i,d=rings[r+1]+(i+1)%M;ix.push(a,c,b,b,c,d)}
 const cap=(s,z,nz)=>{const o=v.length/6;v.push(0,0,z,0,0,nz);for(let i=0;i<M;i++)ix.push(o,s+i,s+(i+1)%M)};cap(rings[0],0,1);cap(rings[rings.length-1],-T,-1);
 return[new Float32Array(v),new Uint16Array(ix)]}
function shard(){const g=(1+Math.sqrt(5))/2,V=[[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map((q,i)=>{const k=(.62+.5*Math.abs(Math.sin(i*12.9)))/1.9;return q.map(x=>x*k)});
 const F=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];return[new Float32Array(V.flat()),new Uint16Array(F)]}
const vb=(d,use=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,use);return b};
const at=(i,n,s,o,div)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,s*4,o*4);gl.vertexAttribDivisor(i,div)};
const MT=260,MS=700,MC=900,MR=3000;let aT=new Float32Array(MT*12),aS=new Float32Array(MS*12),aC=new Float32Array(MC*16),aR=new Float32Array(MR*6),cN=0,cDirty=false;
function setup(){gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return false;
 P.t=prog(VS,FS,['V','A','K','G','Z','BK']);P.s=prog(VS2,FS2,['V']);P.c=prog(VS3,FS3,['V','t','g']);P.r=prog(VS4,FS4,['V']);
 const idx=d=>{const b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,d,gl.STATIC_DRAW)};
 {const[v,i]=block();buf.tv=gl.createVertexArray();gl.bindVertexArray(buf.tv);vb(v);at(0,3,6,0,0);at(1,3,6,3,0);idx(i);buf.tn=i.length;buf.ti=vb(aT.byteLength,gl.DYNAMIC_DRAW);at(2,4,12,0,1);at(3,4,12,4,1);at(4,4,12,8,1)}
 {buf.sv=gl.createVertexArray();gl.bindVertexArray(buf.sv);vb(new Float32Array([-1,-1,1,-1,-1,1,1,1]));at(0,2,2,0,0);buf.si=vb(aS.byteLength,gl.DYNAMIC_DRAW);at(1,4,12,0,1);at(2,4,12,4,1);at(3,4,12,8,1)}
 {const[v,i]=shard();buf.cv=gl.createVertexArray();gl.bindVertexArray(buf.cv);vb(v);at(0,3,3,0,0);idx(i);buf.cn=i.length;buf.ci=vb(aC.byteLength,gl.DYNAMIC_DRAW);at(1,4,16,0,1);at(2,4,16,4,1);at(3,4,16,8,1);at(4,4,16,12,1);cDirty=true}
 {buf.rv=gl.createVertexArray();gl.bindVertexArray(buf.rv);buf.ri=vb(aR.byteLength,gl.DYNAMIC_DRAW);at(0,2,6,0,0);at(1,4,6,2,0)}
 gl.bindVertexArray(null);if(img)upload();return true}
function upload(){if(tex)gl.deleteTexture(tex);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);ready=true;doubt();onReady&&onReady()}
// The pictures live in fourteen sheets. Each board gets one small texture with only the pictures it needs
const SH=[],US=[],sheet=k=>{const i=US.indexOf(k);if(i>=0)US.splice(i,1);US.push(k);while(US.length>7)SH[US.shift()]=null;return SH[k]||(SH[k]=new Promise((ok,no)=>{const i=new Image();i.onload=()=>i.decode().catch(()=>{}).then(()=>ok(i));i.onerror=()=>{SH[k]=null;no(Error('sheet '+k))};i.src=`img/tiles-${k}.webp`}))};
// Some phones hand over a drawing surface at the start on which nothing ever shows, without any error. So after the start, a new size, new pictures or a break,
// one pixel in the middle of a tile is looked at. If it is empty, the surface is made anew, at most eight times in a row
let sure=false,tried=0,healed=0;const doubt=()=>{sure=false;tried=0};
function look(tiles){const t=tiles.find(t=>(t.a===undefined||t.a>.98)&&t.s>8&&Math.abs(Math.sin(t.f||0))<.1&&t.cx>4&&t.cy>4&&t.cx<vw-4&&t.cy<vh-4);if(!t)return true;const b=new Uint8Array(4);gl.readPixels(Math.round(t.cx*dpr),cv.height-1-Math.round(t.cy*dpr),1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);if(b[3]>200||gl.isContextLost()){sure=true;return true}
 if(++tried>8){sure=true;return true}healed++;const w=cv.width;cv.width=w-1;cv.width=w;return false}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)doubt()});
let sheenAt=-9,skin='plum',skinOn=false;
// more holds the special faces of a level, [name, how to paint it]; skin is the look of the back, painted by skins.js
async function use(list,more=[]){const X=skin?[['skin:'+skin,()=>Skins.face(skin)],...more]:more,L=['back',...new Set(list)].map(d=>ART.indexOf(d)).filter(i=>i>=0);if(ready&&L.every(i=>slot.has(i))&&X.every(([k])=>slot.has(k))&&skinOn===(skin||false))return;const key=want=L.join()+'|'+X.map(x=>x[0]).join();ready=false;
 for(let tries=0;tries<4;tries++)try{
  const c=document.createElement('canvas'),g=c.getContext('2d');c.width=COLS*CW;c.height=COLS*CH;g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);const m=new Map();// one sheet after the other, so that no more than seven are ever kept
  for(const s of new Set(L.map(i=>i/100|0))){const im=await sheet(s);if(want!==key)return;L.forEach((i,n)=>{if((i/100|0)!==s)return;const j=i%100;m.set(i,n);const k=big(ART[i]),q=CW/k;g.drawImage(im,j%10*256+(256-q)/2,(j/10|0)*256,q,256,n%COLS*CW,(n/COLS|0)*CH+(CH-256*k)/2,CW,256*k)})}let n=L.length;for(const[k,f]of X){const c2=await f();if(want!==key)return;const q=k.startsWith('skin:')?0:n++;m.set(k,q);g.drawImage(c2,256*.035,320*.0405,256*.93,320*.919,q%COLS*CW,(q/COLS|0)*CH,CW,CH)}skinOn=skin||false;slot=m;img=c;if(gl&&!lost)upload();return}catch(e){await new Promise(r=>setTimeout(r,400))}}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
return{T,SX,SY,HH,hex,sheen(v){sheenAt=v},back(id){skin=id||'plum'},get ok(){return ready&&!lost},get healed(){return healed},
 use,
 // gets the pictures of the next level ready while the player looks at something else
 prep(list){for(const k of new Set(list.map(d=>ART.indexOf(d)).filter(i=>i>=0).map(i=>i/100|0)))sheet(k).catch(()=>{})},
 init(c,done){cv=c;onReady=done;c.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;ready=false});c.addEventListener('webglcontextrestored',()=>{lost=false;tex=null;setup()});return setup()},
 resize(w,h){vw=w;vh=h;dpr=Math.min(3,window.devicePixelRatio||1);const W=Math.round(w*dpr),H=Math.round(h*dpr);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;doubt()}},
 // one broken piece: where, how fast, how big, colour, when, how long
 chip(x,y,vx,vy,size,col,t0,life,ord=20){const o=(cN%MC)*16;cN++;aC.set([x,y,vx,vy,Math.random(),size,ord+Math.random()*2,t0,0,0,0,life,col[0],col[1],col[2],(Math.random()-.5)*22],o);cDirty=true},
 clearChips(){aC.fill(0);cDirty=true},
 draw(...a){paint(...a);if(!sure&&ready&&!lost)for(let i=0;i<3&&!look(a[0]);i++)paint(...a)},paint};
function paint(tiles,sprites,ribbons,time,back,chipsOn,grav){if(!ready||lost)return;gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  let n=0,s=0;for(const t of tiles){if(n>=MT)break;aT.set([t.cx,t.cy,t.s,t.o,t.r||0,t.f||0,(slot.get(t.c)||0)+(t.bk?64*(slot.get(t.bk)||0):0),t.dim||0,t.hi||0,t.a===undefined?1:t.a,t.q||0,t.tint||0],n*12);n++}
  gl.depthMask(true);gl.useProgram(P.t.p);gl.uniform2f(P.t.V,vw,vh);gl.uniform3f(P.t.K,...back);gl.uniform2f(P.t.G,COLS,COLS);gl.uniform1f(P.t.Z,sheenAt);gl.uniform1f(P.t.BK,skinOn?1:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(P.t.A,0);
  gl.bindVertexArray(buf.tv);gl.bindBuffer(gl.ARRAY_BUFFER,buf.ti);gl.bufferSubData(gl.ARRAY_BUFFER,0,aT.subarray(0,n*12));if(n)gl.drawElementsInstanced(gl.TRIANGLES,buf.tn,gl.UNSIGNED_SHORT,0,n);
  if(chipsOn){gl.useProgram(P.c.p);gl.uniform2f(P.c.V,vw,vh);gl.uniform1f(P.c.t,time);gl.uniform1f(P.c.g,grav);gl.bindVertexArray(buf.cv);if(cDirty){gl.bindBuffer(gl.ARRAY_BUFFER,buf.ci);gl.bufferSubData(gl.ARRAY_BUFFER,0,aC);cDirty=false}gl.drawElementsInstanced(gl.TRIANGLES,buf.cn,gl.UNSIGNED_SHORT,0,Math.min(cN,MC))}
  gl.depthMask(false);
  const put=(x,y,w,h,ord,type,k,rot,r,g,b,a)=>{if(s<MS){aS.set([x,y,w,h,ord,type,k,rot,r,g,b,a],s*12);s++}};
  for(const t of tiles){const S=t.s,a=t.a===undefined?1:t.a,up=t.lift||0,bl=S*(.13+.16*up);put(t.cx+S*(SX+.035+.10*up),t.cy+S*(SY+.055+.22*up),S*.5+bl*1.5,S*HH+bl*1.5,t.o-T+.012,0,bl,t.r||0,.30,.06,.13,a*(.62-.24*up));if(t.halo){const h=t.halo;put(t.cx+S*SX,t.cy+S*SY,S*.5+S*.27,S*HH+S*.27,t.o-T+.016,0,S*.15,t.r||0,h[0],h[1],h[2],a*.85*(1-.6*(t.dim||0)))}}
  const ns=s;for(const q of sprites)put(q.x,q.y,q.w,q.h===undefined?q.w:q.h,q.o===undefined?26:q.o,q.k,q.add?0:1,q.r||0,q.c[0],q.c[1],q.c[2],q.a);
  gl.useProgram(P.s.p);gl.uniform2f(P.s.V,vw,vh);gl.bindVertexArray(buf.sv);gl.bindBuffer(gl.ARRAY_BUFFER,buf.si);gl.bufferSubData(gl.ARRAY_BUFFER,0,aS.subarray(0,s*12));if(ns)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,ns);
  if(ribbons.length){gl.useProgram(P.r.p);gl.uniform2f(P.r.V,vw,vh);gl.bindVertexArray(buf.rv);for(const r of ribbons){const c=Math.min(r.length/6,MR);aR.set(r.subarray?r:new Float32Array(r));gl.bindBuffer(gl.ARRAY_BUFFER,buf.ri);gl.bufferSubData(gl.ARRAY_BUFFER,0,aR.subarray(0,c*6));gl.drawArrays(gl.TRIANGLE_STRIP,0,c)}}
  if(s>ns){gl.useProgram(P.s.p);gl.bindVertexArray(buf.sv);gl.bindBuffer(gl.ARRAY_BUFFER,buf.si);at(1,4,12,ns*12,1);at(2,4,12,ns*12+4,1);at(3,4,12,ns*12+8,1);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,s-ns);at(1,4,12,0,1);at(2,4,12,4,1);at(3,4,12,8,1)}
  gl.bindVertexArray(null);gl.depthMask(true)}
})();
