// Looks for the back of the tiles and for special tiles, all painted here with code. A face is painted 256 x 320; tile() shows it on a whole block
const Skins=(()=>{
const W=256,H=320,TAU=Math.PI*2,X=W/2,Y=H/2;
const cv=(w=W,h=H)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),css=(c,a=1)=>`rgba(${c.map(v=>Math.round(v)).join()},${a})`,sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const rnd=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
function noise(seed){const r=rnd(seed*7919+13),P=new Float32Array(4096);for(let i=0;i<4096;i++)P[i]=r();const at=(x,y)=>P[((x&63)+(y&63)*64)];return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b}}
const fbm=(n,x,y)=>n(x,y)*.5+n(x*2.1+9,y*2.1+3)*.27+n(x*4.3+1,y*4.3+7)*.15+n(x*8.7,y*8.7)*.08;
// ---- grounds
function grad(g,a,b,m){const q=g.createLinearGradient(0,0,W*.35,H);q.addColorStop(0,a);if(m)q.addColorStop(.5,m);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,W,H)}
function stone(g,{lo,hi,vein,seed=1,scale=2.2,veins=1,width=.09,soft=.5}){const w=W/2,h=H/2,c=cv(w,h),q=c.getContext('2d'),I=q.createImageData(w,h),n=noise(seed),L=rgb(lo),U=rgb(hi),V=rgb(vein);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w*scale,v=y/w*scale,a=fbm(n,u+3,v+1),b=fbm(n,u*1.3+11+a*2.4,v*1.3+5+a*1.8);let k=mix(L,U,sm(.25,.72,b*.75+(1-y/h)*.28));const s=Math.abs(Math.sin((u*.9+v*1.25+b*3.1+a*1.4)*2.6)),t=(1-sm(0,width*(.4+1.4*a),s))*veins,t2=(1-sm(0,.5,s))*soft*.35*veins;k=mix(k,V,Math.min(1,t*(.35+.65*b)+t2*b));const i=(y*w+x)*4;I.data[i]=k[0];I.data[i+1]=k[1];I.data[i+2]=k[2];I.data[i+3]=255}q.putImageData(I,0,0);g.imageSmoothingQuality='high';g.drawImage(c,0,0,W,H)}
function glow(g,x,y,r,c,a=.6){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,css(rgb(c),a));q.addColorStop(1,css(rgb(c),0));g.fillStyle=q;g.fillRect(0,0,W,H)}
function glit(g,n,cols,s=1,seed=5){const r=rnd(seed);for(let i=0;i<n;i++){g.fillStyle=css(rgb(cols[r()*cols.length|0]),.25+.75*r());const z=(.6+r()*1.5)*s;g.beginPath();g.arc(r()*W,r()*H,z,0,TAU);g.fill()}}
// ---- borders
const rr=(g,i,r)=>{g.beginPath();g.roundRect(i,i,W-2*i,H-2*i,r)};
function line(g,i,w,c,r=22){g.lineWidth=w;g.strokeStyle=c;rr(g,i,r);g.stroke()}
function corners(g,f){for(const[a,b]of[[1,1],[-1,1],[1,-1],[-1,-1]]){g.save();g.translate(a>0?0:W,b>0?0:H);g.scale(a,b);f(g);g.restore()}}
const curl=(g,x,y,r,a0,dir,t=1.55)=>{g.beginPath();for(let i=0;i<=40;i++){const k=i/40,a=a0+dir*k*t*TAU,q=r*(1-k*.82);g[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q)}g.stroke()};
function scrolls(g,c,w=5){g.strokeStyle=g.fillStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';corners(g,g=>{g.beginPath();g.moveTo(X+1,19);g.lineTo(74,19);g.stroke();g.beginPath();g.moveTo(19,Y+1);g.lineTo(19,74);g.stroke();curl(g,62,33,14,-Math.PI/2,-1,1.3);curl(g,33,62,14,Math.PI,1,1.3);g.save();g.translate(28,28);g.rotate(-Math.PI/4);g.beginPath();g.moveTo(0,-15);g.quadraticCurveTo(10,0,0,17);g.quadraticCurveTo(-10,0,0,-15);g.fill();g.restore()})}
// ---- small shapes, centred on 0,0
const S={
 petal5(g,r){g.beginPath();for(let i=0;i<5;i++){const a=i*TAU/5-Math.PI/2;g.moveTo(0,0);g.bezierCurveTo(Math.cos(a-.75)*r*.8,Math.sin(a-.75)*r*.8,Math.cos(a-.34)*r*1.12,Math.sin(a-.34)*r*1.12,Math.cos(a)*r*.93,Math.sin(a)*r*.93);g.bezierCurveTo(Math.cos(a+.34)*r*1.12,Math.sin(a+.34)*r*1.12,Math.cos(a+.75)*r*.8,Math.sin(a+.75)*r*.8,0,0)}},
 leaf(g,r){g.beginPath();g.moveTo(0,-r);g.bezierCurveTo(r*.72,-r*.45,r*.55,r*.5,0,r);g.bezierCurveTo(-r*.55,r*.5,-r*.72,-r*.45,0,-r)},
 maple(g,r){const P=[[0,-1],[.17,-.62],[.40,-.74],[.36,-.36],[.62,-.52],[.70,-.36],[.98,-.34],[.84,-.10],[.94,.02],[.46,.36],[.50,.52],[.08,.46],[.05,.62],[.04,1]];g.beginPath();P.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x*r,y*r));[...P].reverse().forEach(([x,y])=>g.lineTo(-x*r,y*r));g.closePath()},
 star(g,r,n=5,q=.46){g.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,k=i%2?r*q:r;g[i?'lineTo':'moveTo'](Math.cos(a)*k,Math.sin(a)*k)}g.closePath()},
 spark(g,r){g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(r*.12,-r*.12,r,0);g.quadraticCurveTo(r*.12,r*.12,0,r);g.quadraticCurveTo(-r*.12,r*.12,-r,0);g.quadraticCurveTo(-r*.12,-r*.12,0,-r)},
 lotus(g,r){g.beginPath();for(const[a,k]of[[-1.05,.78],[1.05,.78],[-.55,.92],[.55,.92],[0,1]]){g.save();g.translate(0,r*.55);g.rotate(a);g.moveTo(0,0);g.bezierCurveTo(r*.42*k,-r*.5*k,r*.3*k,-r*1.1*k,0,-r*1.5*k);g.bezierCurveTo(-r*.3*k,-r*1.1*k,-r*.42*k,-r*.5*k,0,0);g.restore()}},
 heart(g,r){g.beginPath();g.moveTo(0,r*.9);g.bezierCurveTo(-r*1.5,-r*.1,-r*.8,-r*1.15,0,-r*.42);g.bezierCurveTo(r*.8,-r*1.15,r*1.5,-r*.1,0,r*.9)}};
const at=(g,x,y,a,f)=>{g.save();g.translate(x,y);g.rotate(a);f(g);g.restore()};
function snow(g,r,w){g.lineWidth=w;g.lineCap='round';g.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6-Math.PI/2,c=Math.cos(a),s=Math.sin(a);g.moveTo(0,0);g.lineTo(c*r,s*r);for(const k of[.45,.72])for(const d of[-1,1]){const b=a+d*.85,l=r*(k<.6?.30:.21);g.moveTo(c*r*k,s*r*k);g.lineTo(c*r*k+Math.cos(b)*l,s*r*k+Math.sin(b)*l)}}g.stroke()}
const ring=(g,r)=>{g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()};
// ---- the backs
const damask=(g,c)=>{g.fillStyle=g.strokeStyle=c;g.lineCap='round';g.lineWidth=4.4;const one=g=>{for(const s of[1,-1]){g.save();g.scale(1,s);g.beginPath();g.moveTo(0,-62);g.quadraticCurveTo(17,-40,0,-15);g.quadraticCurveTo(-17,-40,0,-62);g.fill();for(const m of[1,-1]){g.save();g.scale(m,1);curl(g,25,-30,14,Math.PI*.85,1,1.15);curl(g,17,-9,8,Math.PI,1,1);g.beginPath();g.moveTo(7,-14);g.quadraticCurveTo(18,-20,14,-37);g.stroke();g.restore()}g.restore()}g.beginPath();g.ellipse(0,0,7,10,0,0,TAU);g.fill()};for(const[x,y]of[[X,Y],[0,0],[W,0],[0,H],[W,H]])at(g,x,y,0,g=>{g.scale(1.62,1.62);one(g)})};
const marble=(lo,hi,vein,seed)=>g=>stone(g,{lo,hi,vein,seed,scale:2,veins:.8,width:.12,soft:1.1}),scroll=(a,b,c)=>g=>{grad(g,a,b);scrolls(g,c)};
const B=[
 {id:'rose',n:'Rose Stone',b:'#eba3b0',set:'Stone',p:g=>stone(g,{lo:'#e592a3',hi:'#f7c3ca',vein:'#fff0f0',seed:4,veins:.45,width:.05,soft:.8})},
 {id:'stage0',n:'Stage Star',b:'#23202e',set:'Michael Jackson',p:g=>{grad(g,'#34303f','#16131f');glit(g,520,['#ffffff','#c9c4dd','#8d87a8','#5d5775'],1,17);const q=g.createLinearGradient(0,0,W,H);q.addColorStop(0,'#fff6d0');q.addColorStop(.5,'#d9a63e');q.addColorStop(1,'#fff0bd');line(g,19,6,q,20);at(g,X,Y,0,g=>{S.star(g,56);g.lineJoin='round';g.fillStyle='#1b1825';g.fill();g.lineWidth=6;g.strokeStyle=q;g.stroke()})}},
 // drawn by the AI from the plain tiles above (27 Dec 2026); each one is a picture in img/backs
 {id:'lilac',n:'Lilac Marble',b:'#7061e5',set:'Flowers',img:1},
 {id:'lilac2',n:'Lilac Marble 2',b:'#7062e6',set:'Flowers',img:1},
 {id:'jade',n:'Jade Willow',b:'#86c9a8',set:'Nature',img:1},
 {id:'jade2',n:'Jade Willow 2',b:'#87c9a8',set:'Nature',img:1},
 {id:'pearl',n:'Pearl and Gold',b:'#f1bfbe',set:'Sweets',img:1},
 {id:'pearl2',n:'Pearl and Gold 2',b:'#f1bdbe',set:'Sweets',img:1},
 {id:'midnight',n:'Midnight Gold',b:'#353b70',set:'Night',img:1},
 {id:'midnight2',n:'Midnight Gold 2',b:'#363b71',set:'Night',img:1},
 {id:'scroll',n:'Blue Scroll',b:'#495ed2',set:'Everyday',img:1},
 {id:'scroll2',n:'Blue Scroll 2',b:'#495dd3',set:'Everyday',img:1},
 {id:'damask',n:'Violet Damask',b:'#7852c2',set:'Everyday',img:1},
 {id:'damask2',n:'Violet Damask 2',b:'#7751c2',set:'Everyday',img:1},
 {id:'emerald',n:'Emerald Frame',b:'#217362',set:'Everyday',img:1},
 {id:'emerald2',n:'Emerald Frame 2',b:'#237564',set:'Everyday',img:1},
 {id:'lace',n:'Berry Lace',b:'#ad365e',set:'Sweets',img:1},
 {id:'lace2',n:'Berry Lace 2',b:'#ae385f',set:'Sweets',img:1},
 {id:'candy',n:'Pink Bow',b:'#faa5c4',set:'Sweets',img:1},
 {id:'candy2',n:'Pink Bow 2',b:'#faa5c3',set:'Sweets',img:1},
 {id:'gingham',n:'Mint Quilt',b:'#a0d9ca',set:'Everyday',img:1},
 {id:'night',n:'Starry Night',b:'#473b8b',set:'Night',img:1},
 {id:'fall',n:'Fall Leaves',b:'#ae4e2e',set:'Fall',img:1},
 {id:'fall2',n:'Fall Leaves 2',b:'#ac4d2e',set:'Fall',img:1},
 {id:'winter',n:'Snowflake',b:'#5184c4',set:'Winter',img:1},
 {id:'winter2',n:'Snowflake 2',b:'#5083c3',set:'Winter',img:1},
 {id:'spring',n:'Spring Buds',b:'#97c580',set:'Spring',img:1},
 {id:'spring2',n:'Spring Buds 2',b:'#95c380',set:'Spring',img:1},
 {id:'summer',n:'Ocean Waves',b:'#50a7b3',set:'Summer',img:1},
 {id:'summer2',n:'Ocean Waves 2',b:'#50a8b4',set:'Summer',img:1},
 {id:'stage',n:'Stage Sparkle',b:'#23212c',set:'Michael Jackson',img:1},
 {id:'stage-silver',n:'Stage Sparkle, Silver',b:'#23212c',set:'Michael Jackson',img:1},
 {id:'stage2-silver',n:'Stage Sparkle 2, Silver',b:'#24212d',set:'Michael Jackson',img:1},
 {id:'stage2',n:'Stage Sparkle 2',b:'#24212d',set:'Michael Jackson',img:1},
 {id:'harvest',n:'Golden Wheat',b:'#a06d38',set:'Thanksgiving',img:1},
 {id:'harvest2',n:'Golden Wheat 2',b:'#a06e39',set:'Thanksgiving',img:1},
 {id:'spooky',n:'Moonlit Bats',b:'#432863',set:'Halloween',img:1},
 {id:'spooky2',n:'Moonlit Bats 2',b:'#442863',set:'Halloween',img:1},
 {id:'xmas',n:'Holly Wreath',b:'#206748',set:'Christmas',img:1},
 {id:'xmas2',n:'Holly Wreath 2',b:'#1f6747',set:'Christmas',img:1},
 {id:'easter',n:'Easter Egg',b:'#b9a4e6',set:'Easter',img:1},
 {id:'easter-pink',n:'Easter Egg, Pink',b:'#eca7bb',set:'Easter',img:1},
 {id:'easter-mint',n:'Easter Egg, Mint',b:'#a9d8c1',set:'Easter',img:1},
 {id:'easter-sky',n:'Easter Egg, Blue',b:'#9dc3e6',set:'Easter',img:1}];
const COL=[['green','#3f9d6d','#8fdcae','#d9ffe6','#4fae7e','#2f8059','#aeeec8'],['yellow','#e0a02c','#ffdf83','#fff8d8','#edbb4b','#d1922a','#fff0b8'],['blue','#3b74d6','#86b9f7','#dcefff','#5a86e8','#3b60c8','#b9d0ff'],['purple','#7a45c4','#b98cf0','#ead8ff','#8f5fd6','#6c3fb2','#d6b9ff'],['orange','#e2742c','#ffb56e','#ffe8cc','#f0904a','#cf6a28','#ffd6ae'],['red','#c23446','#f0808a','#ffdcdc','#d6505c','#a82c3e','#ffc0c4']];
const COLORS=[...COL.map(([c,a,b,v],i)=>({id:'marble-'+c,n:'Marble, '+c,b:a,p:marble(a,b,v,40+i)})),...COL.map(([c,,,,a,b,l])=>({id:'scroll-'+c,n:'Scroll, '+c,b,p:scroll(a,b,l)}))];
// ---- mixes: a sign from one of the backs on the ground of another. Plain grounds are only for these
const soft=(id,a,b,l)=>({id,b,p:g=>{grad(g,a,b);line(g,18,4,l,22)}});
const GR=[soft('soft-pink','#ffc3d6','#f394b4','#ffe6ef'),soft('soft-mint','#bdebd6','#7fcbab','#e9fff5'),soft('soft-sky','#bfe0fb','#86b6ea','#eaf6ff'),soft('soft-lilac','#d6c4fb','#a688e6','#f3ecff'),soft('soft-coral','#ffbf94','#f0775c','#ffe9d6'),soft('soft-brown','#a8683c','#74401f','#e0b184'),soft('soft-cream','#fff1dc','#eccfa6','#fffaf0'),soft('soft-green','#2f8a60','#155a3c','#8fd6b0'),{id:'front',b:'#8b3f86',up:1,p:g=>grad(g,'#ffffff','#fbf4f2')}];
const goldLine=(g,a='#fff6d0',b='#d9a63e',c='#fff0bd',i=19,w=6)=>{const q=g.createLinearGradient(0,0,W,H);q.addColorStop(0,a);q.addColorStop(.5,b);q.addColorStop(1,c);line(g,i,w,q,20)},silverLine=g=>goldLine(g,'#ffffff','#9b98ae','#f4f2fa');
const night=g=>{grad(g,'#2b2f7c','#69479f');for(const[x,y,r]of[[70,96,1.6],[188,120,1.3],[120,70,1.2],[92,214,1.4],[170,232,1.7],[142,148,1.1],[60,160,1.1],[200,180,1.2]]){g.fillStyle='#fff6d8b0';g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}};
GR.push({id:'night-plain',b:'#473b8b',p:night},{id:'soft-winter',b:'#5a8fd0',p:g=>grad(g,'#7fb2e6','#3f6fb8')},{id:'stage-edge',b:'#23202e',p:g=>{grad(g,'#34303f','#16131f');glit(g,520,['#ffffff','#c9c4dd','#8d87a8','#5d5775'],1,17);goldLine(g)}});
COLORS.push({id:'scroll-night',n:'Starry Night Scroll',b:'#473b8b',p:g=>{night(g);scrolls(g,'#ecdcae')}},{id:'scroll-deep',n:'Deep Green Scroll',b:'#1f6b49',p:scroll('#2f8a60','#155a3c','#9fe0c0')});
// Every sign is kept once, in plain light and shade (img/backs/sign), and takes its colours here: shade, middle, light. '=' is the colour of the ground itself
const CO={gold:['#8a5a14','#e2ad4a','#fff0b8'],yellow:['#c47d16','#ffcf4a','#fff6c4'],cream:['#c9a688','#f7e2cb','#fffaf0'],pearl:['#a08fae','#efe4ee','#ffffff'],white:['#8fb0da','#e6f1ff','#ffffff'],rose:['#9c2f55','#e2688e','#ffc9d8'],pink:['#c4527e','#ff9cc0','#ffe3ee'],lilac:['#7449bc','#c0a2f3','#f3eaff'],violet:['#5a50d2','#aaa6ff','#ebe8ff'],ice:['#6a90df','#c3d8ff','#ffffff'],blue:['#3a78cf','#a3ccfb','#f0f8ff'],mint:['#2f9b74','#a2e8cb','#f2fff9'],green:['#1f7450','#5fc293','#dcfbe8'],leaf:['#0f4a30','#3f9d68','#c9f2d2'],sage:['#2f6b50','#7fbf9a','#e2f7e6'],olive:['#2f6b3f','#8cc07a','#effad8'],coral:['#d9694e','#ffb898','#fff0e4'],red:['#8a1420','#e0333f','#ffb0a8'],maple:['#8f1f1c','#e8604a','#ffc9a8'],bronze:['#7a4316','#d99a4e','#ffe9bd'],mid:['#c98420','#ffd45e','#fff4c0'],silver:['#6d6a80','#cfcddc','#ffffff'],paw:['#d97f8e','#f6a9b4','#fff0f2']};
const same=b=>{const c=rgb(b),l=(c[0]*.3+c[1]*.59+c[2]*.11)/255,W3=[255,255,255],hx=v=>'#'+v.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('');const sat=(v,k)=>{const m=v[0]*.3+v[1]*.59+v[2]*.11;return v.map(x=>m+(x-m)*k)};return l>.62?[hx(sat(c.map(v=>v*.60),1.9)),hx(sat(c.map(v=>v*.95),1.45)),hx(mix(c,W3,.70))]:[hx(sat(c.map(v=>v*.50),1.35)),hx(sat(mix(c,W3,.25),1.45)),hx(mix(c,W3,.76))]};
// the colour each ground is known by, where its own middle colour is not the right one
const OWN={'stage-silver':'#5a5668','edge-silver0':'#5a5668',lace2:'#c4486f',pearl2:'#eaa3ab',lilac2:'#8576f0',midnight:'#4a55a0',midnight2:'#4a55a0',scroll2:'#5a70e4','scroll-blue':'#5a86e8',stage2:'#5a5668','stage-edge':'#5a5668','night-plain':'#6560c0','soft-green':'#2f8a60','soft-brown':'#a8683c','soft-cream':'#eccfa6','soft-coral':'#f58a6c','soft-sky':'#92c0ee','soft-mint':'#8dd4b6','soft-pink':'#f5a2bd','soft-lilac':'#b298ea'};
// id, name, sign, its colour, ground, size, and its second colour: '=' is made of the ground, '-' means there is only one
const FW='plum',WV='wave',MIX=[
 ['plum-lace','Plum Flower on Berry Lace',FW,'pink','lace2',.70],['plum-purple','Plum Flower on Purple Marble',FW,'pink','marble-purple'],['plum-pearl','Plum Flower on Pearl',FW,'pink','pearl2',.78],['plum-pink','Lilac Flower on Pink',FW,'lilac','soft-pink'],['plum-mint','Plum Flower on Mint',FW,'pink','soft-mint',1,'-'],['plum-green','Mint Flower on Mint',FW,'mint','soft-mint',1,'-'],['plum-sky','Blue Flower on Sky Blue',FW,'blue','soft-sky',1,'pink'],['plum-coral','Peach Flower on Coral',FW,'coral','soft-coral',1,'pink'],
 ['bow-lace','Cream Bow on Berry Lace','bow','cream','lace2'],['bow-pearl','Rose Bow on Pearl','bow2','rose','pearl2'],['bow-mint','Pink Bow on Mint','bow','pink','soft-mint'],['bow-sky','Blue Bow on Blue Scroll','bow2','ice','scroll-blue',1,'gold'],['bow-red','Gold Bow on Red Marble','bow','gold','marble-red'],
 ['damask-midnight','Gold Damask on Midnight','damask','gold','midnight2',.8],['damask-pearl','Rose Damask on Pearl','damask','rose','pearl2',.8],['damask-purple','Pink Damask on Purple Marble','damask','pink','marble-purple',.95],
 ['gem-red','Gold Diamond on Red Scroll','gem','gold','scroll-red'],['gem-blue','Gold Diamond on Blue Scroll','gem','gold','scroll2'],['gem-stage','Gold Diamond on Stage Black','gem','gold','stage2',1.1],['gem-edge','Gold Diamond, Stage Star Border','gem','gold','stage-edge',1.1],
 ['ring-blue','Star Ring on Blue Marble','ring','gold','marble-blue',.94],['ring-purple','Star Ring on Purple Marble','ring','gold','marble-purple',.94],['ring-stage','Star Ring on Stage Black','ring','gold','stage2',.86],
 ['leaf-red','Gold Leaves on Red Marble','leaf','gold','marble-red'],['leaf-ruby','Gold Laurel on Red Marble','leaf2','gold','marble-red'],['leaf-orange','Cream Leaves on Orange Marble','leaf2','cream','marble-orange'],['leaf-brown','Gold Leaves on Brown','leaf2','gold','soft-brown',.92],['leaf-green','Gold Leaves on Green Marble','leaf','gold','marble-green'],
 ['flake-midnight','Snowflake on Midnight','flake','white','midnight2',.92],['flake-dark','Snowflake 2 on Midnight','flake2','white','midnight',.86],['flake-lilac','Snowflake on Lilac Marble','flake2','white','lilac2',.90],['flake-sky','Snowflake on Sky Blue','flake2','white','soft-sky'],
 ['buds-pink','White Buds on Pink','buds','pearl','soft-pink',.92],['buds-sky','White Buds on Sky Blue','buds','white','soft-sky',.92],['buds-lilac','Green Buds on Lilac','buds','green','soft-lilac',.92],
 ['wave-blue','Waves on Blue Marble',WV,'blue','marble-blue',1,'gold'],['wave-coral','Waves on Coral',WV,'coral','soft-coral',1,'yellow'],['wave-lilac','Waves on Lilac Marble',WV,'violet','lilac2',1,'pink'],['wave-green','Waves on Green Marble',WV,'mint','marble-green',1,'gold'],
 ['wheat-red','Wheat on Red Marble','wheat','gold','marble-red',.96],['wheat-green','Wheat on Deep Green','wheat2','gold','soft-green'],
 ['holly-red','Holly Wreath on Red Marble',['wreath','wreath-bow'],['leaf','red'],'marble-red'],['holly-cream','Pine Wreath on Cream',['wreath2','wreath2-bow'],['leaf','red'],'soft-cream'],
 ['willow-emerald','Gold Branch on Deep Green','sprig','gold','soft-green'],['willow-pearl','Green Branch on Pearl','sprig','green','pearl2',.88],['willow-yellow','Green Branch on Yellow Scroll','sprig','green','scroll-yellow'],
 ['notes-purple','Music Notes on Purple Scroll','notes','gold','scroll-purple'],['notes-midnight','Music Notes on Midnight','notes','gold','midnight2',.92],['notes-stage','Music Notes on Stage Black','notes','gold','stage2',.92],
 ['doily-pink','Doily on Pink','doily','pearl','soft-pink'],['doily-brown','Doily on Brown','doily','cream','soft-brown'],['doily-blue','Doily on Blue Scroll','doily','white','scroll-blue'],
 ['hibiscus-mint','Pink Hibiscus on Mint','hibiscus','pink','soft-mint'],['hibiscus-sky','Pink Hibiscus on Sky Blue','hibiscus','pink','soft-sky'],['hibiscus-lilac','Peach Hibiscus on Lilac','hibiscus','coral','soft-lilac'],
 ['monstera-green','Gold Monstera on Deep Green','monstera','gold','soft-green'],['monstera-cream','Green Monstera on Cream','monstera','green','soft-cream'],['monstera-orange','Gold Monstera on Orange Marble','monstera','gold','marble-orange'],['euca-pearl','Eucalyptus on Pearl','euca','sage','pearl2',.90],['fern-green','Gold Ferns on Green Marble','fern','gold','marble-green'],['ivy-cream','Ivy on Cream','ivy','sage','soft-cream'],['palmleaf-mint','Palm Leaf on Mint','palmleaf','green','soft-mint'],['palmleaf-green','Gold Palm Leaf on Green Scroll','palmleaf','gold','scroll-green'],
 ['olive-cream','Olive Branch on Cream','olive','olive','soft-cream'],['cat-purple','Purple Cat on Purple Marble','cat','=','marble-purple',1,'-'],['cat-brown','Brown Cat on Brown','cat','=','soft-brown',1,'-'],['paw-brown','Brown Paw on Brown','paw','=','soft-brown',1,'-'],['paw-pink','Pink Paw on Pearl','paw','paw','pearl2',.92,'-'],
 ['butterfly-purple','Gold Butterfly on Purple Scroll','butterfly','gold','scroll-purple'],['butterfly-mint','Lilac Butterfly on Mint','butterfly','lilac','soft-mint'],['butterfly-pearl','Lilac Butterfly on Pearl','butterfly','lilac','pearl2',.92],['clover-cream','Clover on Cream','clover','green','soft-cream'],['feather-green','Feather on Green Scroll','feather','cream','scroll-green'],['feather-lilac','Feather on Lilac','feather','cream','soft-lilac'],
 ['moon-night','Gold Moon on Night Blue','moon','gold','night-plain'],['moon-purple','Gold Moon on Purple Marble','moon','gold','marble-purple'],['swallow-sky','Swallow on Sky Blue','swallow','white','soft-sky'],['swallow-pink','Swallow on Pink','swallow','pearl','soft-pink'],['sun-sky','Sun on Blue Marble','sun','yellow','marble-blue'],['sun-coral','Sun on Coral','sun','yellow','soft-coral'],
 ['shell-blue','Blue Shell on Blue Marble','shell','=','marble-blue',1,'gold'],['shell-coral','Coral Shell on Coral','shell','=','soft-coral',1,'yellow'],['nautilus-blue','Nautilus Shell on Blue Scroll','nautilus','pearl','scroll-blue'],['dollar-blue','Light Blue Sand Dollar on Blue Scroll','dollar','blue','scroll2'],['coral-sky','Coral on Sky Blue','coral','coral','soft-sky'],['anchor-midnight','Gold Anchor on Midnight','anchor','gold','midnight',.92],['compass-blue','Gold Compass on Blue Scroll','compass','gold','scroll-blue'],['starfish-blue','Starfish on Blue Marble','starfish','yellow','marble-blue'],['sail-sky','Sailboat on Sky Blue','sail','white','soft-sky'],['palm-coral','Red Palm Tree on Red Scroll','palm','=','scroll-red',1,'-'],['palm-green','Gold Palm Tree on Deep Green','palm','gold','soft-green'],
 ['maple-brown','Gold Maple Leaf on Brown','maple','gold','soft-brown'],['maple-cream','Red Maple Leaf on Cream','maple','maple','soft-cream'],['oak-cream','Oak and Acorns on Cream','oak','bronze','soft-cream'],['ginkgo-red','Ginkgo Leaf on Red Marble','ginkgo','yellow','marble-red'],['ginkgo-green','Ginkgo Leaf on Deep Green','ginkgo','yellow','soft-green'],['bells-red','Gold Bells on Red Marble','bells','gold','marble-red'],['bells-green','Gold Bells on Deep Green','bells','gold','soft-green'],
 // the first back, with levels 51 to 99 in the colour of their season, and more flowers and waves (27 Dec 2026, 4:21 pm)
 ['plum','Plum Flower',FW,'pink','plum-plain',1,'-'],['plum-fall','Plum Flower, Fall',FW,'coral','plum-fall0',1,'-'],['plum-winter','Plum Flower, Winter',FW,'blue','plum-winter0',1,'-'],['plum-spring','Plum Flower, Spring',FW,'pink','plum-spring0',1,'-'],['plum-summer','Plum Flower, Summer',FW,'coral','plum-summer0',1,'-'],['plum-scroll','Lavender Flower on Purple Scroll',FW,'lilac','scroll-purple',.86,'-'],
 ['gem-silver','Silver Diamond on Stage Black','gem','silver','stage2-silver',1.1,'-'],['ring-silver','Silver Star Ring on Stage Black','ring','silver','stage2-silver',.86,'-'],['notes-silver','Silver Music Notes on Stage Black','notes','silver','stage2-silver',.92,'-'],['edge-silver','Silver Diamond, Silver Star Border','gem','silver','edge-silver0',1.1,'-'],
 ['tryflower-purple','Bloom on Purple Marble','bloom','pink','marble-purple',.92],['tryflower-mint','Bloom on Mint','bloom','pink','soft-mint',.92,'mint'],['tryflower-coral','Bloom on Coral','bloom','coral','soft-coral',.92],['trywave-blue','Waves on Blue Marble','waves','blue','marble-blue',1,'gold'],['trywave-coral','Waves on Coral','waves','coral','soft-coral'],['trycalm-blue','Waves on Blue Marble','wave2','blue','marble-blue',1,'gold'],['trycalm-coral','Waves on Coral','wave2','coral','soft-coral']];
const plumG=(id,a,b,l,c)=>({id,b:c,p:g=>{grad(g,a,b);line(g,20,5,l,22)}});GR.push(plumG('plum-fall0','#a3512f','#7a3020','#f0c39a','#8f3f2c'),plumG('plum-winter0','#4c71c4','#2f4b95','#bcd4ff','#3a5aa8'),plumG('plum-spring0','#bc5a90','#923868','#ffd0e6','#a8487e'),plumG('plum-summer0','#d86a78','#b04358','#ffd3cc','#c4566a'),
 {id:'edge-silver0',b:'#23202e',p:g=>{grad(g,'#34303f','#16131f');glit(g,520,['#ffffff','#c9c4dd','#8d87a8','#5d5775'],1,17);silverLine(g)}},{id:'plum-plain',b:'#8b3f86',p:g=>{grad(g,'#96488f','#7f367c');line(g,20,5,'#e9b8dd',22)}},...['pink','mint','sky','lilac','coral','brown','cream','green'].map(k=>{const s=GR.find(x=>x.id==='soft-'+k);return{id:'bare-'+k,n:'Plain '+k[0].toUpperCase()+k.slice(1)+', No Border',b:s.b,p:g=>{const c={pink:['#ffc3d6','#f394b4'],mint:['#bdebd6','#7fcbab'],sky:['#bfe0fb','#86b6ea'],lilac:['#d6c4fb','#a688e6'],coral:['#ffbf94','#f0775c'],brown:['#a8683c','#74401f'],cream:['#fff1dc','#eccfa6'],green:['#2f8a60','#155a3c']}[k];grad(g,...c)}}}));for(const k of['pink','mint','sky','lilac','coral','brown','cream','green'])GR.find(x=>x.id==='soft-'+k).n='Plain '+k[0].toUpperCase()+k.slice(1);
const FIT={'bow-lace':0.99,'bow-lace~':0.99,'bow-sky':0.94,'bow-sky~':0.94,'willow-yellow':0.86,'willow-yellow~':0.86,'palmleaf-green':0.9,'palmleaf-green~':0.9,'feather-green':0.92,'feather-green~':0.92,'dollar-blue':0.9,'dollar-blue~':0.9,'palm-coral':0.88,'palm-coral~':0.88};
const MX=[['stage-night','Stage Sparkle on Starry Night','stage-sparkle','night-plain'],['bats-midnight','Moonlit Bats on Midnight','bats','midnight',.84],['bats2-midnight','Moonlit Bats 2 on Midnight','bats2','midnight2',.88]].map(([id,n,on,ground,z=1])=>({id,n,on,ground,z,o:1,get b(){return by(ground).b}}));
for(const[id,n,sg,col,ground,z=1,alt='=']of[['snow-blue','Falling Snow','snow','white','soft-winter',1,'-'],['snow-gold','Falling Snow, Gold Line','snow','white','soft-winter',1,'-'],...MIX])for(const[k,c]of[['',col],['~',alt]]){if(k&&c==='-')continue;const S=[].concat(sg),mid=S[0]==='bloom'||S[0]==='plum';
 MX.push({id:id+k,n:!k?n:(b=>c==='='?b+', Same Color':c[0].toUpperCase()+c.slice(1)+' '+b)(n.replace(/^(Light Blue|Gold|Cream|Rose|Pink|Blue|Green|White|Lilac|Peach|Red|Plum|Mint|Coral(?= Shell)) /,'')),on:S.map((q,i)=>[q,c==='='?'=':[].concat(c)[i]||c]).concat(mid?[[S[0]+'-mid','mid']]:[]),ground,z:FIT[id]||z,o:1,rim:id==='snow-gold'?1:0,get b(){return by(ground).b}})}
// ---- goal tiles: coloured all over, a bright rim, and in the game a halo and a sheen that passes over them
const rim=(g,a,b,i=9,w=9)=>{const q=g.createLinearGradient(0,0,W,H);q.addColorStop(0,a);q.addColorStop(.45,b);q.addColorStop(.6,a);q.addColorStop(1,b);line(g,i,w,q,24)};
const shine=(g,a=.55)=>{g.save();g.globalAlpha=a;const q=g.createLinearGradient(0,0,0,H*.5);q.addColorStop(0,'#ffffffcc');q.addColorStop(1,'#ffffff00');g.fillStyle=q;g.beginPath();g.moveTo(18,18);g.lineTo(W-18,18);g.quadraticCurveTo(W*.62,H*.22,18,H*.40);g.closePath();g.fill();g.restore()};
// fam is the colour family
const GO=[
 {id:'gold-vine',n:'Gold, Vines',b:'#dc9a2e',h:'#ffd65a',t:['#7a4310','#e39a26','#fff3b4'],fam:'gold',img:1},
 {id:'gold-rope',n:'Gold, Rope',b:'#dc9a2e',h:'#ffd65a',t:['#7a4310','#e39a26','#fff3b4'],fam:'gold',img:1},
 {id:'gold-deco',n:'Gold, Sunrays',b:'#dc9a2e',h:'#ffd65a',t:['#7a4310','#e39a26','#fff3b4'],fam:'gold',img:1},
 {id:'gold-laurel',n:'Gold, Laurel',b:'#dc9a2e',h:'#ffd65a',t:['#7a4310','#e39a26','#fff3b4'],fam:'gold',img:1},
 {id:'gold-key',n:'Gold, Corners',b:'#dc9a2e',h:'#ffd65a',t:['#7a4310','#e39a26','#fff3b4'],fam:'gold',img:1},
 {id:'gold-royal',n:'Gold, Royal',b:'#dc9a2e',h:'#ffd65a',t:['#7a4310','#e39a26','#fff3b4'],fam:'gold',img:1},
 {id:'gold-diamond',n:'Gold, Diamonds',b:'#dc9a2e',h:'#ffd65a',t:['#7a4310','#e39a26','#fff3b4'],fam:'gold',img:1},
 {id:'gold-jewel',n:'Gold, Christmas Jewels',b:'#dc9a2e',h:'#ffd65a',t:['#7a4310','#e39a26','#fff3b4'],fam:'gold',img:1},
 {id:'quartz-lace',n:'Rose, Lace',b:'#ec7fa6',h:'#ffa3c6',t:['#7d1d49','#e56a98','#fff0f5'],fam:'quartz',img:1},
 {id:'quartz-bows',n:'Rose, Bows',b:'#ec7fa6',h:'#ffa3c6',t:['#7d1d49','#e56a98','#fff0f5'],fam:'quartz',img:1},
 {id:'quartz-doily',n:'Rose, Doily',b:'#ec7fa6',h:'#ffa3c6',t:['#7d1d49','#e56a98','#fff0f5'],fam:'quartz',img:1},
 {id:'quartz-rose',n:'Rose, Roses',b:'#ec7fa6',h:'#ffa3c6',t:['#7d1d49','#e56a98','#fff0f5'],fam:'quartz',img:1},
 {id:'jade-vine',n:'Jade, Vines',b:'#3fae84',h:'#7df0bd',t:['#0f4d38','#38a87c','#e8fff2'],fam:'jade',img:1},
 {id:'jade-bamboo',n:'Jade, Bamboo',b:'#3fae84',h:'#7df0bd',t:['#0f4d38','#38a87c','#e8fff2'],fam:'jade',img:1},
 {id:'jade-scroll',n:'Jade, Carved',b:'#3fae84',h:'#7df0bd',t:['#0f4d38','#38a87c','#e8fff2'],fam:'jade',img:1},
 {id:'jade-garden',n:'Jade, Garden',b:'#3fae84',h:'#7df0bd',t:['#0f4d38','#38a87c','#e8fff2'],fam:'jade',img:1},
 {id:'frost-fern',n:'Frost, Ferns',b:'#4f8fe6',h:'#7cc8ff',t:['#173a7a','#4a94e8','#eafaff'],fam:'frost',img:1},
 {id:'frost-pine',n:'Frost, Branches',b:'#4f8fe6',h:'#7cc8ff',t:['#173a7a','#4a94e8','#eafaff'],fam:'frost',img:1},
 {id:'frost-ice',n:'Frost, Ice',b:'#4f8fe6',h:'#7cc8ff',t:['#173a7a','#4a94e8','#eafaff'],fam:'frost',img:1},
 {id:'frost-snow',n:'Frost, Snowflakes',b:'#4f8fe6',h:'#7cc8ff',t:['#173a7a','#4a94e8','#eafaff'],fam:'frost',img:1},
 {id:'amethyst-gems',n:'Amethyst, Gems',b:'#8a56dc',h:'#c49bff',t:['#3a1478','#8d55de','#f5eaff'],fam:'amethyst',img:1},
 {id:'amethyst-crystal',n:'Amethyst, Crystal',b:'#8a56dc',h:'#c49bff',t:['#3a1478','#8d55de','#f5eaff'],fam:'amethyst',img:1},
 {id:'amethyst-cluster',n:'Amethyst, Clusters',b:'#8a56dc',h:'#c49bff',t:['#3a1478','#8d55de','#f5eaff'],fam:'amethyst',img:1},
 {id:'amethyst-jewels',n:'Amethyst, Jewels',b:'#8a56dc',h:'#c49bff',t:['#3a1478','#8d55de','#f5eaff'],fam:'amethyst',img:1},
 {id:'moon-pearl',n:'Pearl, Pearls',b:'#8f7fd6',h:'#cfc0ff',t:['#3b3280','#8a86e0','#f4f6ff'],fam:'moon',img:1},
 {id:'moon-beads',n:'Pearl, Beads',b:'#8f7fd6',h:'#cfc0ff',t:['#3b3280','#8a86e0','#f4f6ff'],fam:'moon',img:1},
 {id:'moon-shell',n:'Pearl, Shells',b:'#8f7fd6',h:'#cfc0ff',t:['#3b3280','#8a86e0','#f4f6ff'],fam:'moon',img:1},
 {id:'moon-lace',n:'Pearl, Lace',b:'#8f7fd6',h:'#cfc0ff',t:['#3b3280','#8a86e0','#f4f6ff'],fam:'moon',img:1},
 {id:'sunset-petal',n:'Peach, Petals',b:'#f08a5a',h:'#ffc08a',t:['#7c2a16','#ee7c48','#fff1dc'],fam:'sunset',img:1},
 {id:'sunset-magnolia',n:'Peach, Magnolias',b:'#f08a5a',h:'#ffc08a',t:['#7c2a16','#ee7c48','#fff1dc'],fam:'sunset',img:1},
 {id:'sunset-blossom',n:'Peach, Blossoms',b:'#f08a5a',h:'#ffc08a',t:['#7c2a16','#ee7c48','#fff1dc'],fam:'sunset',img:1}];
// ---- mystery tiles and tile boxes
const CR=92,mid=(g,s,size,c)=>{g.font=`400 ${size}px Baloo, sans-serif`;g.textAlign='center';g.textBaseline='alphabetic';const m=g.measureText(s),x=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;g.fillStyle=c;g.fillText(s,x,y)};
const mark=(g,c,o)=>{g.save();g.lineCap='round';g.lineJoin='round';const p=()=>{g.beginPath();g.moveTo(-31,-29);g.bezierCurveTo(-30,-68,34,-70,34,-29);g.bezierCurveTo(34,-1,0,-4,0,27)};g.translate(0,-2);for(const[w,k]of[[34,o],[23,c]]){g.strokeStyle=g.fillStyle=k;g.lineWidth=w;p();g.stroke();g.beginPath();g.arc(0,57,w/2+1.5,0,TAU);g.fill()}g.strokeStyle='#fffbe0';g.lineWidth=5;g.beginPath();g.moveTo(-33,-33);g.bezierCurveTo(-28,-57,-4,-60,6,-59);g.stroke();g.restore()};
const MY=[{id:'mystery',n:'Mystery, Violet',b:'#b77be8',p:(g,k)=>{grad(g,'#e9b4ff','#c07cf0');glow(g,X,60,150,'#fff0ff',.6);at(g,X,k===undefined?Y:Y-20,0,g=>{g.beginPath();g.arc(0,0,CR,0,TAU);const q=g.createRadialGradient(-26,-34,8,0,0,CR);q.addColorStop(0,'#a558f2');q.addColorStop(1,'#5a1bb0');g.fillStyle=q;g.fill();g.strokeStyle='#ffdf94';g.lineWidth=7;g.stroke();g.strokeStyle='#3f0f80';g.lineWidth=2;ring(g,CR-6);mark(g,'#ffd457','#3f0f80')});if(k!==undefined)for(let i=0;i<3;i++){g.beginPath();g.arc(X+(i-1)*40,H-34,12.5,0,TAU);g.fillStyle=i<3-k?'#ffd766':'#8c4cc455';g.fill();g.strokeStyle='#7a3ab8';g.lineWidth=3;g.stroke()}}}];
const boxface=(g,num,dir,c)=>{grad(g,c[0],c[1]);line(g,13,7,c[2],20);at(g,X,Y,0,g=>{g.beginPath();g.arc(0,0,79,0,TAU);const q=g.createRadialGradient(-26,-34,8,0,0,79);q.addColorStop(0,c[1]);q.addColorStop(1,c[3]);g.fillStyle=q;g.fill();g.strokeStyle=c[2];g.lineWidth=5;g.stroke();mid(g,String(num),130,'#fff')});at(g,dir>0?W-21:21,Y,0,g=>{g.scale(dir,1);g.beginPath();g.moveTo(-13,-24);g.lineTo(13,0);g.lineTo(-13,24);g.closePath();g.fillStyle='#ffe45c';g.strokeStyle='#8a5f00';g.lineWidth=5;g.lineJoin='round';g.stroke();g.fill()})};
// blue comes first, the others later. Face from light to deep, the edge, the circle
const BX=[['box','Tile Box, Blue','#3f7fe0',['#7cc0ff','#4a92f5','#b9e2ff','#2766c8']],['box2','Tile Box, Cookie Tin','#c06a3a',['#ffc58e','#e98f52','#ffe6c4','#b35a28']],['box3','Tile Box, Green','#2f9a63',['#86e0a8','#3fb277','#c9f7db','#1f7d50']],['box4','Tile Box, Purple','#7f4fd0',['#c5a0fb','#8f5fe6','#e8d8ff','#6234b4']],['box5','Tile Box, Orange','#dd5f1c',['#ffab4d','#f47822','#ffe0b0','#c04c0a']],['box6','Tile Box, Red','#c22f45',['#ff919a','#e04558','#ffd0d2','#a51e36']]].map(([id,n,b,c])=>({id,n,b,p:(g,k=4,d=1)=>boxface(g,k,d,c)}));
const ALL=[...B,...COLORS,...MX,...GR,...GO,...MY,...BX],by=id=>ALL.find(s=>s.id===(id==='gold'?'gold-vine':id));
const PIX={},pix=id=>PIX[id]||(PIX[id]=(async()=>{for(let k=0;;k++){const i=new Image();i.src=`img/backs/${id}.webp`+(k?'?again='+k:'');try{await i.decode();return i}catch(e){if(k>5){PIX[id]=null;throw e}await new Promise(r=>setTimeout(r,250*(k+1)))}}})());
// ---- a picture without its white background; tone gives it the colours of the goal tile
const IM={};function pic(d){const i=ART.indexOf(d);return IM[d]||(IM[d]=new Promise((ok,no)=>{const m=new Image();m.onload=()=>{const c=cv(256,256),g=c.getContext('2d',{willReadFrequently:true}),j=i%100;g.drawImage(m,j%10*256,(j/10|0)*256,256,256,0,0,256,256);const D=g.getImageData(0,0,256,256),p=D.data,o=new Uint8Array(65536),st=[];const mn=k=>Math.min(p[k*4],p[k*4+1],p[k*4+2]);const push=k=>{if(!o[k]&&mn(k)>236){o[k]=1;st.push(k)}};for(let k=0;k<256;k++){push(k);push(65280+k);push(k*256);push(k*256+255)}while(st.length){const k=st.pop(),x=k&255;if(x)push(k-1);if(x<255)push(k+1);if(k>255)push(k-256);if(k<65280)push(k+256)}
  for(let k=0;k<65536;k++){if(o[k]){p[k*4+3]=0;continue}const x=k&255;let e=0;for(const q of[k-1,k+1,k-256,k+256,k-257,k+257,k-255,k+255])if(q>=0&&q<65536&&o[q])e=1;if(e){const a=Math.min(1,(255-mn(k))/110);p[k*4+3]=255*a;for(let z=0;z<3;z++)p[k*4+z]=Math.max(0,255-(255-p[k*4+z])/Math.max(.25,a))}}g.putImageData(D,0,0);ok(c)};m.onerror=no;m.src=`img/tiles-${i/100|0}.webp`}))}
function tone(c,t){const o=cv(256,256),g=o.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0);const D=g.getImageData(0,0,256,256),p=D.data,[a,b,e]=t.map(rgb);for(let k=0;k<p.length;k+=4){const l=(p[k]*.3+p[k+1]*.55+p[k+2]*.15)/255,q=l<.52?mix(a,b,sm(0,.52,l)):mix(b,e,sm(.52,.98,l));p[k]=q[0];p[k+1]=q[1];p[k+2]=q[2]}g.putImageData(D,0,0);return o}
// a sign in its colours, with the soft shadow it throws
async function relief(n,t){const i=await pix('sign/'+n),o=cv(),g=o.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,W,H);const D=g.getImageData(0,0,W,H),p=D.data,[a,b,e]=t.map(rgb);for(let k=0;k<p.length;k+=4)if(p[k+3]){const l=p[k]/255,q=l<.5?mix(a,b,l*2):mix(b,e,l*2-1);p[k]=q[0];p[k+1]=q[1];p[k+2]=q[2]}g.putImageData(D,0,0);const f=cv(),h=f.getContext('2d');h.shadowColor='#2a101e52';h.shadowBlur=7;h.shadowOffsetX=1.5;h.shadowOffsetY=3;h.drawImage(o,0,0);return f}
// a face, ready to use: id, the picture on it, and for mystery tiles and boxes their number
async function face(id,d,o={}){const s=by(id),c=cv(),g=c.getContext('2d');if(s.on){g.drawImage(await face(s.ground),0,0);g.save();g.translate(X,Y);g.scale(s.z,s.z);g.translate(-X,-Y);g.globalAlpha=s.o;if(Array.isArray(s.on))for(const[n,c]of s.on)g.drawImage(await relief(n,c==='='?same(OWN[s.ground]||by(s.ground).b):CO[c]),0,0);else g.drawImage(await pix('on/'+s.on),0,0,W,H);g.restore();if(s.rim)goldLine(g)}else if(s.img)g.drawImage(await pix(s.id),0,0,W,H);else s.p(g,o.k,o.dir);if(d){let i=await pic(d);if(o.tone)i=tone(i,s.t);const z=o.size||164;g.save();g.shadowColor='#5a28304d';g.shadowBlur=9;g.shadowOffsetY=5;g.drawImage(i,X-z/2,Y-z/2,z,z);g.restore()}return c}
// a quiet version of a picture for the Levels page, in its own main colour: a plain shape
const QT={};function quiet(d){return QT[d]||(QT[d]=pic(d).then(i=>{let m=rgb(ARTC[d]||'#c58ab0');const M=Math.max(...m),n=Math.min(...m),l=(m[0]*.3+m[1]*.59+m[2]*.11)/255;if(M-n>24)m=m.map(v=>Math.max(0,Math.min(255,l*255+(v-l*255)*1.25)));if(l>.62)m=m.map(v=>v*.62/l);const c=cv(96,96),g=c.getContext('2d');g.drawImage(i,0,0,96,96);g.globalCompositeOperation='source-in';g.fillStyle=css(m);g.fillRect(0,0,96,96);return c}))}
// ---- the whole block, for the galleries. A back shows its white front below it, a goal tile is one colour all through
async function tile(id,w,d,o={}){const s=by(id),k=Math.min(3,window.devicePixelRatio||1)*w,goal=GO.includes(s)||o.solid,c=cv(Math.ceil(k*1.26),Math.ceil(k*1.60)),g=c.getContext('2d'),x=k*.06,y=k*.06,h=k*1.265,r=k*.135,D=k*.12,C=rgb(s.b);c.style.width=w*1.26+'px';c.style.height=w*1.60+'px';
 g.save();g.shadowColor=goal&&s.h?css(rgb(s.h),.95):'#5e102680';g.shadowBlur=k*(goal&&s.h?.13:.10);g.shadowOffsetX=goal&&s.h?0:k*.03;g.shadowOffsetY=goal&&s.h?0:k*.07;g.fillStyle=css(mix(C,[40,10,30],.35));g.beginPath();g.roundRect(x+D*.55,y+D*.8,k,h,r);g.fill();if(goal&&s.h)g.fill();g.restore();
 const N=14;for(let i=N;i>0;i--){const q=i/N,front=s.up?q<.58:!goal&&q>.42;g.fillStyle=front?css(mix([232,222,230],[200,188,200],q)):css(mix(C,[40,10,30],.16+.22*q));g.beginPath();g.roundRect(x+D*.55*q,y+D*.8*q,k,h,r);g.fill()}
 const f=await face(id,d,o);g.save();g.beginPath();g.roundRect(x,y,k,h,r);g.clip();g.drawImage(f,0,0,W,H,x,y,k,h);const e=g.createLinearGradient(x,y,x+k,y+h);e.addColorStop(0,'#ffffff9c');e.addColorStop(.3,'#ffffff00');e.addColorStop(.75,'#00000000');e.addColorStop(1,'#3a0c2a55');g.strokeStyle=e;g.lineWidth=k*.05;g.beginPath();g.roundRect(x,y,k,h,r);g.stroke();g.restore();return c}
return{quiet,MIX,relief,scrolls,cv,B,COLORS,MX,GO,MY,BX,by,face,tile,pic,rgb,W,H}})();
