// What special levels show on top of the board: the sleeping kitten and the teacup in the tray. The rules for both are in rules.js
const Special=(()=>{
let K=null,C=null,W=0,at=-1,tm=0,T=null,Q=null;
const el=(c,h)=>{const e=document.createElement('div');e.className=c;e.innerHTML=h;document.querySelector('#play').append(e);return e};
// The kitten, modelled in 3D and turned into pictures beforehand. Two sheets, ten across: she sleeps with her face to the left
// (kitten) or to the right (kitten-right). CL says where each movement starts and how many pictures it has. b: one breath, t: a breath while the tail lifts and
// sinks, f: a breath while its tip flicks, e and g: an ear twitches. While she moves, she is drawn live instead (kitten.js)
const CW=160,CH=152,KW=1.26,CL={b:[0,24],t:[24,30],f:[54,24],e:[78,9],g:[87,9],wake:[96,36],settle:[132,4],stretch:[136,12],flop:[148,14]},FACE=[9,3];
const spot=t=>{const p=Game.place(t);return{x:p.cx-p.s*.015,y:p.cy+p.s*.02,w:p.s*KW}},corner=p=>[p.x-p.w/2,p.y-p.w*.635];
const SHEETS=['kitten','kitten-right'],PIC={},pic=n=>PIC[n]||(PIC[n]=(async()=>{for(let k=0;;k++){const i=new Image();i.src=`img/${n}.webp`+(k?'?again='+k:'');try{await i.decode();return PIC[n]=i}catch(e){if(k>5){delete PIC[n];return null}await new Promise(r=>setTimeout(r,250*(k+1)))}}})());
let raf=0,pos=[0,0],pen=null,shown='',side=0,ends=0,after=null;
const CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const move=(x,y)=>{pos=[x,y];K.style.transform=`translate(${x}px,${y}px)`},asleep=v=>K.classList.toggle('up',!v);
function draw(name,x,y){const i=PIC[name];if(!(i instanceof Image)||!pen)return;const key=name+x+'/'+y;if(key===shown)return;shown=key;pen.clearRect(0,0,CW,CH);pen.drawImage(i,x*CW,y*CH,CW,CH,0,0,CW,CH)}
// A live picture: which movement, how far along, and which way she faces, in twenty-fourths of a turn: 0 right, 6 toward us, 12 left, 18 away. When one movement
// ends and the next begins, her body itself moves from the one to the other
let now3=null,old3=null,was3='',oldT=0,drewT=0,napping=['b',0];const K3=Kitten3D,rad=h=>h*Math.PI/12,ez=k=>k*k*(3-2*k);
function live(k,x,h,turn=0){const t=performance.now();if(was3!==k){old3=now3;oldT=t;was3=k}const e=old3?Math.min(1,(t-oldT)/230):1,right=side===1;let p=K3.pose(k,x,right),a=rad(h);p.hy+=Math.max(-.30,Math.min(.30,turn*.016));if(e<1){const q=ez(e);p=K3.mix(old3.p,p,q);let d=a-old3.a;d=((d+Math.PI)%PI2+PI2)%PI2-Math.PI;a=old3.a+d*q}now3={p,a};if(t-drewT<11&&e>=1)return;drewT=t;shown='live';pen.clearRect(0,0,CW,CH);pen.drawImage(K3.draw(p,a),0,0)}
const PI2=Math.PI*2;
// one picture of a movement, k from 0 to 1
const clip=(c,k)=>{const n=Math.max(0,Math.min(CL[c][1]-1,Math.floor(k*CL[c][1])));if('btfeg'.includes(c)){napping=[c,k]}else if(K3.ready)return live(c==='settle'?'stand':c,c==='flop'||c==='stretch'?(c==='stretch'?ez(k):k):k,FACE[side]);const m=CL[c][0]+n;draw(side?'kitten-right':'kitten',m%10,m/10|0)},
 step=(ph,h,turn)=>{if(K3.ready)live('walk',ph,h,turn);else clip('settle',0)};
const put=p=>{K.style.width=p.w+'px';move(...corner(p))};
const stop=()=>{cancelAnimationFrame(raf);raf=0;if(K)K.getAnimations().forEach(a=>a.cancel())};
// asleep: she breathes, her head rising a little with her body. Now and then, never on a beat, her tail moves or an ear twitches
function nap(){if(!K)return;stop();was3='';asleep(true);if(CALM)return clip('b',0);const r=(a,b)=>a+Math.random()*(b-a),LEN={b:3.3,t:3.6,f:3.3,e:.55,g:.55};let now='b',t=performance.now(),tail=t+r(3e3,7e3),ear=t+r(5e3,12e3);
 const f=()=>{if(!K)return;const n=performance.now();let k=(n-t)/1000/LEN[now];if(k>=1){t=n;k=0;if(now==='e'||now==='g'){now='b'}else if(n>ear){now=Math.random()<.5?'e':'g';ear=n+r(6e3,17e3)}else if(n>tail){now=Math.random()<.6?'t':'f';tail=n+r(3.5e3,13e3)}else now='b'}clip(now,k);raf=requestAnimationFrame(f)};f()}
const target=(g,to)=>{const w=K.offsetWidth,W=document.querySelector('#play').clientWidth;return to<0?[pos[0]<W/2?-w*1.5:W+w*.5,pos[1]+20]:corner(spot(g.tiles[to]))};
// after an undo she only slips back to where she was
function slip(g,to){stop();const[x0,y0]=pos,[x1,y1]=target(g,to);nap();move(x1,y1);K.animate([{transform:`translate(${x0}px,${y0}px)`},{transform:`translate(${x1}px,${y1}px)`}],{duration:260,easing:'ease-in-out'});if(to<0)K.hidden=true}
// She opens her eyes, stands up and strolls over. Her way is one soft curve that starts the way she faces and ends the way she will lie, so she never turns or
// steps on the spot. At the end she lies down at once, or has a stretch first and sinks down from it
function walk(g,to,end){stop();const up=K3.ready&&was3&&now3;if(K3.ready&&!up){now3={p:K3.pose(napping[0],napping[1],side===1),a:rad(FACE[side])};was3=''}asleep(false);const goal=target(g,to),w=K.offsetWidth,[x0,y0]=pos,dx=goal[0]-x0,dy=goal[1]-y0,d=Math.hypot(dx,dy)||1,SQ=.72,dir=h=>[Math.cos(h*Math.PI/12),Math.sin(h*Math.PI/12)*SQ];
 if(!end){end=Math.random()<.42?'stretch':'lie';ends=end==='stretch'?Math.max(1,ends+1):Math.min(-1,ends-1);if(ends>1){end='lie';ends=-1}else if(ends<-2){end='stretch';ends=1}}
 const from=side,face=Math.abs(dx)<w*.12?from:dx>0?1:0,h0=up?((now3.a/Math.PI*12)%24+24)%24:FACE[from],a=dir(h0),b=dir(FACE[face]),la=Math.min(w*.85,d*.55),lb=Math.min(w*1.15,d*.70),P=[[x0,y0],[x0+a[0]*la,y0+a[1]*la],to<0?goal:[goal[0]-b[0]*lb,goal[1]-b[1]*lb],goal],B=k=>{const u=1-k;return[0,1].map(i=>u*u*u*P[0][i]+3*u*u*k*P[1][i]+3*u*k*k*P[2][i]+k*k*k*P[3][i])};
 // the curve measured out, so her speed stays even along it
 const N=80,X=[],Lg=[0];for(let i=0;i<=N;i++){X.push(B(i/N));if(i)Lg.push(Lg[i-1]+Math.hypot(X[i][0]-X[i-1][0],X[i][1]-X[i-1][1]))}const all=Lg[N],at_=s=>{let i=1;while(i<N&&Lg[i]<s)i++;const q=(s-Lg[i-1])/((Lg[i]-Lg[i-1])||1);return[0,1].map(j=>X[i-1][j]+(X[i][j]-X[i-1][j])*q)},way=s=>{const p=at_(Math.max(0,s-w*.10)),q=at_(Math.min(all,s+w*.10));return Math.atan2((q[1]-p[1])/SQ,q[0]-p[0])/Math.PI*12};
 const V=Math.max(w*1.25,Math.min(w*2.7,all/1.75)),PH=.58,turn=(a,b)=>((b-a+36)%24+24)%24-12;let head=h0,tv=0,ph=0,s=0,spd=0,t=0,last=performance.now(),k=0;const seq=[...(up?[]:['wake']),'go',...(end==='stretch'&&to>=0?['reach','flop']:['lie'])],next=()=>{k++;t=0};
 const f=()=>{if(!K)return;const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;const q=seq[k];
  if(q==='wake'){if(t<1.05)clip('wake',t/1.05);else next()}
  if(seq[k]==='go'){const left=all-s,want=V*Math.min(1,.42+left/(w*.8));spd+=(want-spd)*Math.min(1,dt*9);s=Math.min(all,s+spd*dt);move(...at_(s));if(left<.6){move(...goal);if(to<0){K.hidden=true;if(after)after();return}side=face;next()}else{const h=left<w*.12?FACE[face]:way(s),o=turn(head,h);tv+=(Math.max(-17,Math.min(17,o*6))-tv)*Math.min(1,dt*12);head+=Math.abs(o)<.02?o:tv*dt;ph=(ph+dt/PH)%1;step(ph,head,tv)}}
  else if(q==='reach'){const z=t<.42?t/.42:1;if(t>.95)next();else clip('stretch',z*.999)}
  else if(q==='flop'){if(t<.85)clip('flop',t/.85);else return done()}
  else if(q==='lie'){if(t<1.13)clip('wake',Math.min(.999,1.076-t/1.05));else return done()}
  raf=requestAnimationFrame(f)},done=()=>{nap();if(after)after()};f()}
// the last two spots of the tray: peach while they are ready, and a ring that fills while one rests
function rest(g){const s=[...document.querySelectorAll('#tray s')].slice(-2),L=g.sp.cool.filter(c=>c>0).sort((a,b)=>a-b);s.forEach((e,i)=>{const n=L.length>1?L[i]:L.length&&i===1?L[0]:0;e.className='rsv'+(n?' zz':'');if(!e.firstChild)e.innerHTML='<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="13"/><circle class="p" cx="20" cy="20" r="13" pathLength="3"/></svg><b></b>';e.querySelector('.p').style.strokeDasharray=`${n?Rules.REST-n:0} 3`;e.querySelector('b').textContent=n||''})}
// the groove the lane slides in, with a brighter pad where the next tile is ready
function lane(g){const S=g.sp,m=Game.m;if(!T){T=document.createElement('div');T.className='lane';T.innerHTML='<i></i>';document.querySelector('#play').prepend(T)}const a=Game.place({x:S.xs[S.xs.length-1],y:S.y,l:0}),b=Game.place({x:S.xs[0],y:S.y,l:0}),w=a.s,h=w*1.265;T.style.cssText=`left:${a.cx-w*.66}px;top:${a.cy-h*.58}px;width:${b.cx-a.cx+w*1.40}px;height:${h*1.26}px;--w:${w}px`;T.hidden=!S.q.length}
// what is still to be collected
function goal(g,why,was){const S=g.sp,m=Game.m,ks=Object.keys(S.need);if(!Q){Q=document.createElement('div');Q.className='goals';Q.innerHTML=ks.map(k=>`<span><canvas width="96" height="96"></canvas><b></b></span>`).join('');document.querySelector('#play').append(Q);ks.forEach((k,i)=>Skins.pic(k.slice(5)).then(c=>{if(Q)Q.children[i].firstChild.getContext('2d').drawImage(c,0,0,96,96)}))}
 Q.style.top=m.ty+m.th+10+'px';ks.forEach((k,i)=>{const e=Q.children[i],b=e.lastChild,left=S.need[k]-S.got[k],set=()=>{b.textContent=left>0?left:'✓';e.classList.toggle('ok',left<=0)};if(why===2&&was&&was.got[k]!==S.got[k]){setTimeout(()=>{if(!Q)return;set();e.animate([{transform:'scale(1)'},{transform:'scale(1.28)',offset:.35},{transform:'scale(.95)',offset:.7},{transform:'none'}],{duration:460,easing:'ease-out'})},620)}else set()})}
// she comes in only when every tile of the board has landed
function enter(g){const k=K,t0=performance.now();let t1=0;k.style.visibility='hidden';const f=()=>{if(K!==k)return;const n=performance.now();if(!t1&&Board.ok)t1=Math.max(n,t0+1);if(!t1||n-t0<(g.land||1)*1000+120)return setTimeout(f,40);k.style.visibility='';if(!CALM)k.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-out'})};f()}
function show(g,why,was){if(!g||!g.sp||why===0||why===3)clearTimeout(tm);if(!g||!g.sp){for(const e of[K,C,T,Q])e&&e.remove();K=C=T=Q=null;was3='';now3=old3=null;at=-1;after=null;for(const n of SHEETS)if(!g&&PIC[n]instanceof Image)delete PIC[n];document.querySelectorAll('#tray s').forEach(s=>{s.className='';s.innerHTML=''});return}
 if(g.sp.k==='rest')return rest(g);if(g.sp.k==='lane')return lane(g);if(g.sp.k==='goal')return goal(g,why,was);
 if(g.sp.k==='kit'){K3.init();const to=g.sp.at;if(!K){K=el('kit','<div><canvas width="160" height="152"></canvas><b>z</b><b>z</b><b>z</b></div>');pen=K.querySelector('canvas').getContext('2d');shown='';side=0;for(const n of SHEETS)Promise.resolve(pic(n)).then(()=>{if(n==='kitten'&&K&&!K.classList.contains('up')){shown='';nap()}});at=to;if(to<0)K.hidden=true;else{put(spot(g.tiles[to]));if(why===0)enter(g)}return}
  if(why===0){nap();K.hidden=to<0;if(to>=0)put(spot(g.tiles[to]));at=to;return}
  if(to===at)return;const from=at;at=to;tm=setTimeout(()=>{if(!K)return;if(from<0&&to>=0){K.hidden=false;const w=document.querySelector('#play').clientWidth;move(w,corner(spot(g.tiles[to]))[1])}why===3?slip(g,to):walk(g,to);if(why!==3)Sound.play('flip')},why===3?0:260)}
 if(g.sp.k==='tea'){const s=document.querySelector('#tray').lastElementChild;if(!C){C=document.createElement('div');C.className='cupp';C.innerHTML='<span><img alt="" src="img/teacup.webp"><u></u><u></u></span>';s.append(C);C.hidden=!!g.sp.done;return}
  if(!C.isConnected)s.append(C);if(why===0){C.hidden=!!g.sp.done;return}
  if(g.sp.done&&!was.done)tm=setTimeout(()=>{if(!C)return;s.classList.add('lit');setTimeout(()=>s.classList.remove('lit'),700);C.animate([{transform:'none',opacity:1},{transform:'translateY(4px) scale(1.12,.88)',offset:.25},{transform:'translateY(-34px) scale(1.05) rotate(8deg)',opacity:1,offset:.7},{transform:'translateY(-58px) scale(.6) rotate(16deg)',opacity:0}],{duration:720,easing:'ease-in-out'}).onfinish=()=>{if(C)C.hidden=true};Sound.play('hint')},620);
  else if(!g.sp.done)C.hidden=false}}
// for the testing page: walk to a tile now
const go=(g,to,end,then)=>{clearTimeout(tm);g.sp.at=at=to;after=()=>{after=null;then&&then()};K.hidden=false;walk(g,to,end)};
return{show,go}})();
