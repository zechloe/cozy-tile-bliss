// The power-up gift: a ribbon of golden light with petals drifting along it, and rings of light that bloom around each power-up.
const Gift=(()=>{
const T=Math.PI*2,LOOP=1.8;
function star(g,x,y,r,a){if(a<=0||r<=0)return;g.globalAlpha=Math.min(1,a);const h=g.createRadialGradient(x,y,0,x,y,r*.8);h.addColorStop(0,'#fff3c0');h.addColorStop(.25,'#ffcf5a88');h.addColorStop(1,'#ffb03000');g.fillStyle=h;g.beginPath();g.arc(x,y,r*.8,0,T);g.fill();g.fillStyle='#fff6d2';g.beginPath();for(let i=0;i<8;i++){const q=i/8*T-Math.PI/2,R=i%2?r*.10:r*(i%4?.72:1);g.lineTo(x+Math.cos(q)*R,y+Math.sin(q)*R)}g.closePath();g.fill()}
// a curved stroke of light, thick in the middle and thin at both ends
function arc(g,x,y,R,a,len,w,al,col){const n=26;g.fillStyle=col;g.globalAlpha=Math.max(0,Math.min(1,al));g.beginPath();for(let i=0;i<=n;i++){const k=i/n,q=a+len*k,r=R+w*.5*Math.sin(k*Math.PI);g.lineTo(x+Math.cos(q)*r,y+Math.sin(q)*r)}for(let i=n;i>=0;i--){const k=i/n,q=a+len*k,r=R-w*.5*Math.sin(k*Math.PI);g.lineTo(x+Math.cos(q)*r,y+Math.sin(q)*r)}g.closePath();g.fill()}
function petal(g,x,y,s,r,a,c){g.save();g.translate(x,y);g.rotate(r);g.scale(1,.55+.4*Math.sin(r*1.7));g.globalAlpha=a;g.fillStyle=c;g.beginPath();g.moveTo(0,s);g.bezierCurveTo(-s*1.1,s*.2,-s*.8,-s*.9,-s*.12,-s*.72);g.quadraticCurveTo(0,-s*.55,s*.12,-s*.72);g.bezierCurveTo(s*.8,-s*.9,s*1.1,s*.2,0,s);g.fill();g.restore()}
// draws until the canvas leaves the page. pts: the middle of each power-up, R: its radius
function light(c,pts,R,still){const K=Math.min(2,devicePixelRatio||1),W=c.clientWidth,H=c.clientHeight,g=c.getContext('2d');c.width=W*K;c.height=H*K;const t0=performance.now(),y0=pts[0][1];
 const lane=g.createLinearGradient(0,0,W,0);[[0,'#ff9a4a00'],[.10,'#ffa548'],[.5,'#ffc65e'],[.90,'#ffa548'],[1,'#ff9a4a00']].forEach(([a,b])=>lane.addColorStop(a,b));
 const mist=g.createRadialGradient(0,0,0,0,0,1);mist.addColorStop(0,'#ffbe5c');mist.addColorStop(.5,'#ff9e4a55');mist.addColorStop(1,'#ff9a4a00');
 const P=[...Array(9)].map((_,i)=>({x:i/9+.03,v:.055+(i*37%10)/260,o:(i*53%10-5)*4,s:4.5+(i*29%10)*.35,r:i*2.1,c:['#ffb3c8','#ff9dbd','#ffd0dc'][i%3]}));
 const frame=now=>{if(!c.isConnected)return;const t=still?.62:(now-t0)/1000,on=still?1:Math.min(1,t/.7);g.setTransform(K,0,0,K,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);g.globalCompositeOperation='lighter';
  // the stream: soft mist, then many thin sheets of light that slide over each other
  g.save();g.translate(W/2,y0);g.scale(W*.56,R*.95);g.globalAlpha=.26*on;g.fillStyle=mist;g.fillRect(-1,-1,2,2);g.restore();
  g.fillStyle=lane;const wv=(x,i,b)=>y0+Math.sin(x*.0135+t*(.55+i*.13)+i*1.9+b*.5)*R*(.20+.05*i)+Math.sin(x*.031-t*.9+i*2.7+b)*R*.10+(b-.5)*R*(.16+.10*(i%3))*(1+.7*Math.sin(x*.019+t*.7+i*2.2));
  for(let i=0;i<8;i++){g.globalAlpha=(.10+.035*(i%3))*on;g.beginPath();for(let x=-6;x<=W+6;x+=7)g.lineTo(x,wv(x,i,0));for(let x=W+6;x>=-6;x-=7)g.lineTo(x,wv(x,i,1));g.closePath();g.fill()}
  for(let i=0;i<26;i++){const x=((i*.381+t*(.05+i%5*.012))%1)*W,y=y0+Math.sin(i*4.1+t*.8)*R*.78,q=.5+.5*Math.sin(t*3+i*2.3);g.globalAlpha=.75*q*on;g.fillStyle='#ffe29a';g.beginPath();g.arc(x,y,.7+q*.8,0,T);g.fill()}
  g.globalCompositeOperation='source-over';for(const p of P){const x=((p.x+t*p.v)%1.1-.05)*W,k=Math.min(1,x/40,(W-x)/40);petal(g,x,y0+p.o+Math.sin(t*1.1+p.r)*R*.30,p.s,p.r+t*.9,Math.max(0,k)*.9*on,p.c)}
  g.globalCompositeOperation='lighter';
  pts.forEach(([x,y],n)=>{const u=((t+n*.12)/LOOP)%1,up=Math.min(1,u/.24),b=up*up*(3-2*up)*Math.pow(1-Math.max(0,(u-.24)/.76),1.5),sp=t*1.15+n*.7;
   const h=g.createRadialGradient(x,y,R*.85,x,y,R*1.75);h.addColorStop(0,'#ffc65ecc');h.addColorStop(.35,'#ff9f3a55');h.addColorStop(1,'#ff9f3a00');g.globalAlpha=(.55+.45*b)*on;g.fillStyle=h;g.beginPath();g.arc(x,y,R*1.75,0,T);g.fill();
   const o=u*.34;for(let j=0;j<2;j++){const a=sp+j*Math.PI;arc(g,x,y,R*(1.14+o*.55),a-.15,2.8,R*.34,b*.22,'#ff9f2e');arc(g,x,y,R*(1.13+o*.55),a,2.5,R*.20,b*.42,'#ff9f2e');arc(g,x,y,R*(1.11+o*.5),a+.25,2.0,R*.10,b,'#fff0ac');arc(g,x+Math.cos(a)*R*.05,y,R*(1.18+o),a+.9,2.1,R*.045,b*.9,'#ffd873');arc(g,x,y-Math.sin(a)*R*.05,R*(1.24+o*1.2),a-.5,1.7,R*.03,b*.7,'#ffcf66')}
   for(let j=0;j<5;j++){const v=((t*.42+j*.2+n*.09)%1),a=j*2.4+n+v*1.5,r=R*(1.22+v*.55);star(g,x+Math.cos(a)*r,y+Math.sin(a)*r,R*(.10+.24*Math.pow(Math.sin(v*Math.PI),4)*(j%2?.7:1)),Math.sin(v*Math.PI)*on)}});
  if(!still)requestAnimationFrame(frame)};
 requestAnimationFrame(frame)}
return{light}})();
