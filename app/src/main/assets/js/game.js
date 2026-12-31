// One level being played: taps, the tray, matching, help buttons and all the movement.
const Game=(()=>{
const R=Rules,TAU=Math.PI*2,now=()=>performance.now()/1000,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k;
const E={out:k=>1-(1-k)**3,io:k=>k<.5?4*k*k*k:1-(-2*k+2)**3/2,in:k=>k*k*k,back:k=>1+2.4*(k-1)**3+1.4*(k-1)**2,sine:k=>.5-.5*Math.cos(k*Math.PI)};
let G=null,vw=1,vh=1,M={},A=[],spr=[],rib=[],raf=0,busy=0,calm=false,backCol=[1,.62,.77],ui={},hero=null,cast=[],chipEnd=0,mode='off',drawn=0,T0=now(),hints=[],shade=true,finish=true;const held=new Map();let ghosts=[];

const PILE=['cupcake','strawberry','teddy','mint','pancakes','sunflower-head','lollipop','gift'];
const clock=()=>now()-T0;
// how many tiles the tray takes now, how many places it has, what a tile matches with, and whether it can be tapped
const slots=()=>R.room(G.mode,G.sp),full=()=>R.MODE[G.mode].tray,key=i=>R.kin(G.sp,G.tiles[i].d),open1=i=>R.free(G.tiles,G.on,i,G.mode)&&!R.shut(G.sp,i),need=()=>R.MODE[G.mode].need;
// ---- frame loop: runs only while something is moving
function kick(){if(!raf)raf=requestAnimationFrame(frame)}
function anim(t,dur,delay,f,end){const a={t,ep:t?t.ep:0,s:clock()+delay,d:Math.max(.001,dur),f,end};A.push(a);kick();return a}
const wait=(s,f,t)=>anim(t||null,.001,s,()=>{},f);
// If anything ever goes wrong while drawing, the game tries again; if it keeps failing, it saves and goes back to the home page
let slips=[];function frame(){try{paint()}catch(e){const n=now();slips=slips.filter(t=>n-t<3).concat(n);window.dispatchEvent(new CustomEvent('slip',{detail:{e,bad:slips.length>3}}));if(slips.length>3)slips=[];else kick()}}
function paint(){raf=0;const c=clock();if(mode==='home'&&!A.length&&!spr.length&&c-drawn<.0145){raf=requestAnimationFrame(frame);return}drawn=c;rib=[];
 for(let i=0;i<A.length;i++){const a=A[i];if(a.t&&a.t.ep!==a.ep){a.dead=true;continue}if(c<a.s)continue;const k=clamp((c-a.s)/a.d);a.f(k);if(k>=1){a.dead=true;a.end&&a.end()}}
 A=A.filter(a=>!a.dead);spr=spr.filter(p=>c<p.t0+p.life);
 let list=[],hintOn=false;
 // the pile floats as one, so tiles that sit side by side never slide into each other
 if(mode==='home'){hero.forEach(t=>{const e=t.from?1-E.io(clamp((c-t.t0)/t.dur)):0,calmly=t.from&&t.from.soft,u=t.own||0,b=calm?0:t.own!==undefined?Math.sin(c*.95+u)*.045:Math.sin(c*1.1)*.014+(t.l?Math.sin(c*1.1+.9)*.010:0);t.r=t.hr*(calmly?1:1-e)+(t.own!==undefined&&!calm?Math.sin(c*.7+u*1.3)*.025*(1-e):0);t.cx=t.hx;t.cy=t.hy+b*t.hs*(1-e);t.s=t.hs;if(t.soft)t.a=clamp((c-t.t0)/.28);if(e){t.cx+=(t.from.x-t.hx)*e;t.cy+=(t.from.y-t.hy)*e-(calmly?0:Math.sin(e*Math.PI)*vh*.05);t.s+=(t.from.s-t.hs)*e}else t.from=null;list.push(t)})}
 else if(mode==='intro'){for(const t of cast)if(t.vis)list.push(t)}
 else if(G){for(const t of G.tiles)if(t.vis)list.push(t);for(const t of G.props)if(t.vis!==false)list.push(t);if(ghosts.length){ghosts=ghosts.filter(t=>t.a>0);list.push(...ghosts)}const h=hints.length?.5+.5*Math.sin(c*4.2):0;for(const i of hints){G.tiles[i].hi=.35+.65*h;hintOn=true}}
 const S=[];for(const p of spr){if(c<p.t0)continue;const e=c-p.t0,k=e/p.life,x=p.x+p.vx*(1-Math.exp(-2.5*e))/2.5,y=p.y+p.vy*(1-Math.exp(-2.5*e))/2.5+(p.g||0)*e*e/2;S.push({x,y,w:p.w*(p.grow?mix(p.grow,1,E.out(k)):Math.min(1,e/.08)*(p.k===3?1-.6*k:1)),k:p.k,c:p.c,a:p.a*(k<.12&&!p.grow?k/.12:(1-k)**(p.pw||1.3)),r:(p.r||0)+(p.vr||0)*e,o:p.o,add:p.add})}
 Board.draw(list,S,rib,c,backCol,c<chipEnd,vh*2.35);
 if(A.length||spr.length||c<chipEnd||hintOn||(mode==='home'&&!calm))kick()}
// ---- where things go
function measure(){const top=ui.top||0;M={hud:9+top,sw:Math.min(vw*.108,vh*.054,52)};M.ty=M.hud+42+10;M.th=M.sw*1.265+10;const n=G?full():4;M.tw=n*M.sw+10;M.tx=(vw-M.tw)/2;
 if(!G)return;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const t of[...G.tiles,...G.props]){const x=(t.x+1)/2-t.l*Board.SX,y=(t.y+1)*Board.HH-t.l*Board.SY;x0=Math.min(x0,x-.5);x1=Math.max(x1,x+.5+Board.SX);y0=Math.min(y0,y-Board.HH);y1=Math.max(y1,y+Board.HH+Board.SY)}
 const air=Math.max(20,Math.min(40,vh*.105-46)),a=M.ty+M.th+7+air+(G.sp&&G.sp.k==='goal'?35:0),b=vh-75-(ui.bottom||0)-air-3;M.S=Math.min(vw*.172,(vw-12)/(x1-x0),(b-a)/(y1-y0));M.ox=vw/2-(x0+x1)/2*M.S;M.oy=(a+b)/2-(y0+y1)/2*M.S}
const place=t=>({cx:M.ox+((t.x+1)/2-t.l*Board.SX)*M.S,cy:M.oy+((t.y+1)*Board.HH-t.l*Board.SY)*M.S,s:M.S,o:t.l*Board.T});
const spot=i=>({cx:M.tx+5+M.sw*(Math.min(i,full()-1)+.5)-Board.SX*M.sw*.45,cy:M.ty+M.th/2-Board.SY*M.sw*.45,s:M.sw*.955,o:8+i*.01});
function dims(first){let deep=0;G.tiles.forEach((t,i)=>{if(G.on[i])deep=Math.max(deep,t.l)});for(let i=0;i<G.tiles.length;i++){const t=G.tiles[i];if(!G.on[i])continue;const over=t.up.some(u=>G.on[u]),cov=!over&&!(G.sp&&G.sp.k==='lane'&&R.shut(G.sp,i))?0:R.kd(G.mode)==='threes'?1:shade?Math.min(.62,.26+.09*(deep-t.l)):0;if(t.dimT!==cov){t.dimT=cov;if(first)t.dim=cov;else{const a=t.dim||0;anim(t,.25,0,k=>t.dim=mix(a,cov,k))}}
  if(t.back&&!t.shown&&R.free(G.tiles,G.on,i,G.mode)){t.shown=true;turn(t,i,first?.9:.12,!first)}}}
// A tile shows its picture. Three ways: A turns over once, slowly; B is picked up, turned over and put down; C does not turn, the old face melts away
function turn(t,i,at,loud,tint=0){const p=place(t);
 anim(t,.80,at,k=>{t.f=Math.PI*(1-E.sine(k));t.lift=.35*Math.sin(k*Math.PI);t.o=p.o+.5*Math.sin(k*Math.PI)},()=>{Object.assign(t,p,{f:0,lift:0,bk:0})});
 if(loud)setTimeout(()=>Sound.play('flip'),at*1000+300)}
// ---- special levels: which picture a tile shows, which tiles wait out of sight, and how the lane, the boxes and the settling move
const PK=h=>{const[a,b,c]=Board.hex(h).map(v=>Math.round(v*255));return a*65536+b*256+c};
function dress(t,i){const S=G.sp;t.tint=0;t.halo=null;t.c=ART.indexOf(t.d);if(t.d.startsWith('goal:')){const s=Skins.by(G.look.goal);t.c=t.d+'|'+G.look.goal+G.look.tone;t.tint=-PK(s.b);t.halo=Board.hex(s.h)}
 else if(S&&S.k==='myst'&&S.left[i]>0){t.c='myst:'+S.left[i];t.tint=PK(Skins.by('mystery').b)}}
const hid=i=>{const S=G.sp,t=G.tiles[i];if(S&&S.k==='lane'&&S.inn[i])return S.q.indexOf(i)>=R.SHOW;return t.prev!==undefined&&G.on[t.prev]};
function boxes(){for(const b of G.props){const n=b.ids.filter(i=>G.on[i]).length-1;b.n=Math.max(0,n);b.c=`${G.box}:${Math.min(9,b.n)}:${b.dir}`;if(n<=0&&b.vis!==false&&!b.going){b.going=true;anim(b,.3,.25,k=>{b.a=1-k;b.s=M.S*(1-.25*k)},()=>{b.vis=false;b.going=false})}else if(n>0&&(b.vis===false||b.going)){b.ep=(b.ep||0)+1;b.going=false;b.vis=true;b.a=1;b.s=M.S}}}
function arrange(why,skip){const S=G.sp;if(G.props.length){boxes();G.tiles.forEach((t,i)=>{if(t.prev===undefined||!G.on[i]||i===skip)return;const h=hid(i);if(h){t.vis=false;return}if(!t.vis){const p=place(t),b=G.props[t.box],q=place(b);t.vis=true;t.ep++;t.a=1;t.r=0;t.lift=0;t.cx=q.cx;t.cy=q.cy;t.s=p.s*.96;t.o=p.o-.3;anim(t,.30,.10,k=>{const e=E.out(k);t.cx=mix(q.cx,p.cx,e);t.cy=mix(q.cy,p.cy,e);t.s=mix(p.s*.96,p.s,e)},()=>Object.assign(t,p))}})}
 if(S&&S.k==='lane')S.q.forEach((i,k)=>{if(i===skip)return;const t=G.tiles[i],h=k>=R.SHOW;t.x=S.xs[Math.min(k,R.SHOW-1)];const p=place(t),was={x:t.cx,y:t.cy},vis=t.vis;if(h){if(vis&&why){t.ep++;const go=was.x+M.S*.9;anim(t,.26,.12,q=>{t.cx=mix(was.x,go,E.in(q));t.a=1-q;t.r=.10*q},()=>{t.vis=false;Object.assign(t,p,{a:1,r:0})})}else{t.vis=false;Object.assign(t,p)}return}
  if(!why){t.vis=true;Object.assign(t,p,{a:1});return}if(vis&&Math.abs(was.x-p.cx)<1)return;t.ep++;if(vis&&k===S.q.length-1&&k<R.SHOW&&was.x>p.cx+M.S*.5&&why===2){const go=was.x+M.S*.9;anim(t,.22,.12,q=>{t.cx=mix(was.x,go,E.in(q));t.a=1-q},()=>{t.cx=p.cx-M.S*.7;anim(t,.26,0,q=>{t.cx=mix(p.cx-M.S*.7,p.cx,E.out(q));t.a=q},()=>Object.assign(t,p,{a:1}))});return}
  const from=vis?was.x:p.cx-M.S*.7;t.vis=true;t.cy=p.cy;t.s=p.s;t.o=p.o;t.r=0;if(!vis)t.a=0;anim(t,.32,.14,q=>{t.cx=mix(from,p.cx,E.io(q));t.a=vis?1:q},()=>Object.assign(t,p,{a:1}))});
 if(S&&S.k==='grav'&&why){G.tiles.forEach((t,i)=>{if(!G.on[i]||i===skip)return;const p=place(t);if(Math.abs(p.cy-t.cy)<1&&Math.abs(p.cx-t.cx)<1)return;const y=t.cy,n=Math.abs(p.cy-y)/M.S;t.ep++;t.a=1;t.r=0;t.lift=0;anim(t,.20+.10*n,why===3?0:.42+(10-t.y)*.012,k=>{t.cy=y+(p.cy-y)*(k<.78?(k/.78)**2:1-Math.sin((k-.78)/.22*Math.PI)*.05);t.cx=p.cx},()=>Object.assign(t,p))})}
 if(S&&S.k==='myst')G.tiles.forEach((t,i)=>{if(!G.on[i]||S.left[i]===undefined)return;const n=S.left[i],now=typeof t.c==='string'?+t.c.slice(5):0;if(n===now)return;if(n>0){dress(t,i);if(why===2){const s=place(t).s;anim(t,.3,.1,k=>{t.s=s*(1+.07*Math.sin(k*Math.PI))},()=>{t.s=s})}return}const old=t.c,tint=t.tint;t.ep++;dress(t,i);t.bk=old;t.f=Math.PI;turn(t,i,.18,true,tint)});
 dims()}
// goal tiles catch the light every few seconds
let shT=0;function shimmer(){clearTimeout(shT);if(!G||calm||!G.tiles.some((t,i)=>G.on[i]&&t.halo))return;shT=setTimeout(()=>{if(!G)return;anim(null,.95,0,k=>Board.sheen(-1.35+2.7*k),()=>Board.sheen(-9));shimmer()},12100)}
// the special faces a level needs: goal tiles, mystery tiles, and boxes with their numbers
function faces(g,look){const M=[],k=g.sp&&g.sp.k;if(k==='goal')for(const d in g.sp.need)M.push([d+'|'+look.goal+look.tone,()=>Skins.face(look.goal,d.slice(5),{tone:look.tone}),d]);if(k==='myst')for(const n of[1,2,3])M.push(['myst:'+n,()=>Skins.face('mystery',null,{k:n})]);
 if(g.props&&g.props.length){const m=Math.max(...g.props.map(b=>b.ids.length));for(const d of[1,-1]){const c=g.box;for(let n=0;n<m;n++)M.push([`${c}:${n}:${d}`,()=>Skins.face(c,null,{k:n,dir:d})])}}return M}
// ---- start and save
function start(m,L,o={}){stop();const kind=o.save?o.save.set||'regular':o.set||'regular',g=o.special?o.special.make():R.make(m,L,o.ease||0,o.salt||0,kind);G={mode:m,L,set:kind,tiles:g.tiles,on:g.tiles.map(()=>true),tray:[],vt:[],hist:[],n:0,ease:o.ease||0,salt:o.salt||0,season:g.season,special:o.special||null,sp:R.copy(g.sp),props:g.props||[],look:o.special&&o.special.goal||R.goalLook(m,L,kind),box:o.special&&o.special.box||R.boxLook(m,L,kind),total:g.tiles.length/R.MODE[m].need,over:false,designs:g.designs};
 if(o.save){const s=o.save;if(s.d.length!==G.tiles.length||s.on.length!==s.d.length||s.d.some(d=>!ART.includes(d.replace('goal:','')))||!s.sp!==!G.sp||s.sp&&s.sp.k!==G.sp.k||Math.max(-1,...s.tray)>=s.d.length)throw Error('old save');s.d.forEach((d,i)=>{G.tiles[i].d=d});G.on=s.on.map(Boolean);G.tray=s.tray.slice();G.vt=G.tray.map(i=>({i}));G.hist=s.hist||[];G.n=s.n||0;G.over=!!s.over;if(s.sp){const fam=G.sp.fam;G.sp=R.copy(s.sp);if(fam)G.sp.fam=fam;if(G.sp.k==='grav'){G.tiles.forEach((t,i)=>t.y=G.sp.ys[i]);R.below(R.link(G.tiles))}}s.shown&&s.shown.forEach(i=>G.tiles[i].shown=true)}
 Board.use([...g.designs,...G.tiles.map(t=>t.d)].filter(d=>ART.includes(d)),faces(G,G.look));mode='play';measure();ui.tray(M,full());G.tiles.forEach((t,i)=>{t.ep=1;dress(t,i);t.f=t.back&&!t.shown?Math.PI:0;t.vis=G.on[i]&&!hid(i);Object.assign(t,place(t),{r:0,a:1,hi:0,dim:0,lift:0})});G.vt.forEach((v,k)=>{const t=G.tiles[v.i];Object.assign(t,spot(k),{vis:true,f:0})});
 for(const b of G.props){Object.assign(b,place(b),{ep:1,r:0,a:1,f:0,dim:0,tint:PK(Skins.by(G.box).b),vis:true})}if(G.sp||G.props.length)arrange(0);dims(true);ui.hud(G);shimmer();ui.extra&&ui.extra(G,0);
 // the board settles in one layer at a time
 const top=Math.max(...G.tiles.map(t=>t.l));G.land=calm?.1:.60+top*.10;if(!calm)for(const t of G.tiles){if(!t.vis||G.vt.some(v=>G.tiles[v.i]===t))continue;const p=place(t),d=t.l*.10+(t.y/12)*.12+Math.abs(t.x-4)*.012;t.a=0;const sx=(t.x-4)*M.S*.18;anim(t,.40,d,k=>{const e=E.out(k);t.a=clamp(k*3);t.cy=p.cy-(1-e)*M.S*(1.1+t.l*.25);t.cx=p.cx+(1-e)*sx;t.s=p.s*mix(1.12,1,e);t.lift=(1-e)*.8},()=>{Object.assign(t,p,{lift:0,a:1})})}
 Sound.play('deal');busy=clock()+(calm?0:.25+top*.10);kick();if(G.over)wait(.6,()=>ui.lose(G))}
function stop(){clearTimeout(shT);ghosts=[];ui.extra&&ui.extra(null);held.clear();A=[];spr=[];hints=[];chipEnd=0;Board.clearChips();G=null;mode='off'}
const pack=()=>G&&{L:G.L,set:G.set,ease:G.ease,salt:G.salt,d:G.tiles.map(t=>t.d),on:G.on.map(Number),tray:G.tray,hist:G.hist.slice(-40),n:G.n,over:G.over?1:0,sp:G.sp,shown:G.tiles.map((t,i)=>t.shown?i:-1).filter(i=>i>=0)};
// ---- tapping
function find(x,y){let b=-1,bo=-1;G.tiles.forEach((t,i)=>{if(!G.on[i]||!t.vis)return;const S=t.s;if(x>t.cx-S*.5&&x<t.cx+S*(.5+Board.SX)&&y>t.cy-S*Board.HH&&y<t.cy+S*(Board.HH+Board.SY)&&t.l>bo){bo=t.l;b=i}});return b}
const ready4=()=>G&&!G.over&&!G.done&&clock()>=busy;
// A tile that is not free stays in its own place: it dips a little and darkens for a moment, and never slides into its neighbours
function nudge(b){const t=G.tiles[b],p=place(t),s={x:t.cx,y:t.cy,s:t.s,q:t.q||0,l:t.lift||0},up=s.l>.02||Math.abs(s.s-p.s)>p.s*.01;t.ep++;t.a=1;t.r=0;if(!up)Object.assign(t,p,{lift:0});
 anim(t,.30,0,k=>{const e=E.out(clamp(k*1.6)),d=Math.sin(k*Math.PI);t.cx=mix(s.x,p.cx,e);t.cy=mix(s.y,p.cy,e);t.lift=s.l*(1-e);t.s=mix(s.s,p.s,e)*(1-.045*d);t.q=Math.max(s.q*(1-e),.55*d)},()=>Object.assign(t,p,{q:0,lift:0}));Sound.play('dull');ui.buzz('no')}
function tap(x,y){if(!ready4())return;const b=find(x,y);if(b<0)return;open1(b)?take(b):nudge(b)}
// A quick touch takes the tile. Holding it lets the player slide it a little and look underneath
const HOLD=.24;
function press(id,x,y,at){if(held.has(id))release(id,true);if(!ready4())return;const b=find(x,y);if(b<0)return;for(const h of held.values())if(h.b===b)return;const t=G.tiles[b],can=open1(b),open=!t.up.some(u=>G.on[u])&&!R.shut(G.sp,b);const h={b,x,y,nx:x,ny:y,t:clock(),at,g:G,open,far:0,slide:false,up:15+held.size*.6};held.set(id,h);if(!open)return;
 const p=place(t);t.ep++;Object.assign(t,p,{a:1,r:0});if(!t.back||t.shown)t.f=0;
 // under the finger it only darkens a little; after a moment it lifts, and from then on it follows the finger
 anim(t,.08,0,k=>{t.q=.28*k},()=>anim(t,.13,HOLD-.08,k=>{if(held.get(id)!==h)return;h.slide=true;t.o=h.up;t.s=p.s*(1+.05*k);t.lift=.5*k;t.q=.28+.17*k}))}
// The tile stays right under the finger, and only softens at the edge of how far it may go. That edge is where it always was (29 Dec 2026, 5:13 pm)
const REACH=1.25,SLIP=9,reach=d=>{const L=M.S*REACH,a=L*.8,b=L-a;return d<=a?d:a+b*(1-Math.exp(-(d-a)/b))};
function follow(h){const t=G.tiles[h.b],p=place(t),dx=h.nx-h.x,dy=h.ny-h.y,d=Math.hypot(dx,dy),k=d?reach(d)/d:0,e=h.k;t.o=h.up;t.cx=p.cx+dx*k*e;t.cy=p.cy+dy*k*e;t.s=p.s*mix(h.s0,1.05,e);t.lift=mix(h.l0,.9,e);t.q=mix(h.q0,.8,e)}
// It starts at once when the finger moves, without waiting for the hold, and catches up within a few pictures
function drag(id,x,y){const h=held.get(id);if(!h||h.g!==G||!G.on[h.b])return;h.nx=x;h.ny=y;const d=Math.hypot(x-h.x,y-h.y);h.far=Math.max(h.far,d);if(!h.open)return;if(!h.moved){if(d<(h.slide?5:SLIP))return;const t=G.tiles[h.b],p=place(t);h.moved=true;h.k=0;h.s0=t.s/p.s;h.l0=t.lift||0;h.q0=t.q||0;t.ep++;anim(t,.06,0,k=>{if(held.get(id)!==h)return;h.k=k;follow(h)})}follow(h);kick()}
function release(id,cancel,at){const h=held.get(id);held.delete(id);if(!h||h.g!==G||!G.on[h.b])return;const t=G.tiles[h.b],took=at&&h.at?(at-h.at)/1000:clock()-h.t,quick=!cancel&&(h.moved?h.far<M.S*.75&&took<HOLD+.06:took<.42);
 if(quick&&ready4()){t.q=0;if(open1(h.b))return take(h.b);return nudge(h.b)}
 if(!h.open)return;const p=place(t),s={x:t.cx,y:t.cy,s:t.s,q:t.q||0,l:t.lift||0};t.ep++;anim(t,.22,0,k=>{const e=E.out(k);t.cx=mix(s.x,p.cx,e);t.cy=mix(s.y,p.cy,e);t.s=mix(s.s,p.s,e);t.q=s.q*(1-e);t.lift=s.l*(1-e)},()=>Object.assign(t,p,{q:0,lift:0}))}
function take(i,auto){const t=G.tiles[i];for(const h of hints)G.tiles[h].hi=0;hints=[];
 const before=G.tray.slice(),was=G.sp?R.copy(G.sp):0,me=key(i);G.on[i]=false;t.shown=true;let at=G.tray.length;for(let k=0;k<G.tray.length;k++)if(key(G.tray[k])===me)at=k+1;G.tray.splice(at,0,i);
 let va=G.vt.length;for(let k=0;k<G.vt.length;k++)if(!G.vt[k].set&&key(G.vt[k].i)===me)va=k+1;const v={i};G.vt.splice(va,0,v);
 const same=G.tray.filter(j=>key(j)===me);let set=null;if(same.length===need()){set={ids:same,left:0};G.tray=G.tray.filter(j=>!same.includes(j));G.n++;set.no=G.n;for(const w of G.vt)if(same.includes(w.i))w.set=set}
 if(G.sp)R.after(G.tiles,G.on,G.tiles.map(t=>t.d),G.mode,G.sp,t.d,!!set,G.tray.length+(set?need():0),i);G.hist.push(was?[i,before,set?1:0,was]:[i,before,set?1:0]);t.ep++;t.lift=0;t.f=0;t.hi=0;t.a=1;t.q=0;fly(t,v,set,auto);slide(i);if(was||G.props.length)arrange(set?2:1,i);dims();ui.hud(G);if(was&&ui.extra)ui.extra(G,set?2:1,was);
 if(!set&&G.tray.length>=slots()){G.over=true}ui.save();
 if(!G.on.some(Boolean)&&!G.tray.length||G.sp&&G.sp.won){G.done=true;G.over=false}else if(!auto&&!G.over)sure()}
// tiles already in the tray make room, or close up
function slide(skip){G.vt.forEach((v,k)=>{if(v.i===skip||v.fly||v.crash)return;const t=G.tiles[v.i],q=spot(k);t.o=q.o;if(Math.abs(t.cx-q.cx)<.5)return;const x=t.cx;t.ep++;t.cy=q.cy;t.s=q.s;t.a=1;anim(t,.16,0,e=>t.cx=mix(x,q.cx,E.out(e)))})}
function fly(t,v,set,auto){const p={x:t.cx,y:t.cy,s:t.s};v.fly=true;t.o=17+G.hist.length%50*.02;t.dim=0;t.dimT=undefined;const k0=G.vt.indexOf(v);ui.lit(Math.min(k0,slots()-1));Sound.play('place'+Math.min(6,Math.max(0,k0)));ui.buzz('take');
 const bend=(p.x<vw/2?-1:1)*Math.min(70,Math.abs(p.y-M.ty)*.16+14),D=calm?.12:.34,pt=k=>{const j=Math.max(0,G.vt.indexOf(v)),q=spot(j),cx=mix(p.x,q.cx,.5)+bend,cy=mix(p.y,q.cy,.42),u=1-k;return[u*u*p.x+2*u*k*cx+k*k*q.cx,u*u*p.y+2*u*k*cy+k*k*q.cy,q]};
 anim(t,D,0,k=>{const e=E.sine(clamp(k*1.02)),[x,y,q]=pt(e);t.cx=x;t.cy=y;t.s=mix(p.s*(1+.10*Math.sin(Math.min(1,k*2.4)*Math.PI*.5)),q.s,E.in(k));t.lift=1-k*.8;
   if(!calm&&k>.06){const a=[],n=14,from=Math.max(0,e-.42);for(let i=0;i<=n;i++){const h=mix(from,e,i/n),[x0,y0]=pt(h),[x1,y1]=pt(Math.min(1,h+.01));let dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1;const w=t.s*mix(.16,.40,i/n),al=.55*(i/n)**1.6*(1-k*.35);const ox=t.s*.03,oy=t.s*.05;a.push(x0+ox-dy/l*w,y0+oy+dx/l*w,1,.95,.80,al,x0+ox+dy/l*w,y0+oy-dx/l*w,1,.95,.80,al)}rib.push(a)}},
  ()=>{v.fly=false;t.lift=0;const q=spot(Math.max(0,G.vt.indexOf(v)));Object.assign(t,q);const s=t.s;anim(t,.14,0,k=>{t.s=s*(1-.07*Math.sin(k*Math.PI))},()=>{t.s=s});
   if(set)ready(set,auto);else if(G.over&&!G.vt.some(w=>w.fly))wait(.35,()=>{if(G&&G.over){Sound.play('lose');ui.lose(G)}})})}
function ready(set,auto){if(G.vt.some(v=>v.set===set&&v.fly))return;const V=G.vt.filter(v=>v.set===set);if(!V.length)return;V.forEach(v=>v.crash=true);const Ts=V.map(v=>G.tiles[v.i]),mid=Ts.reduce((a,t)=>a+t.cx,0)/Ts.length,y=Ts[0].cy;
 const X=Ts.map(t=>t.cx);Ts.forEach((t,j)=>{t.ep++;t.o=12+j*.02;const x=X[j],dir=Math.sign(j-(Ts.length-1)/2),far=x+dir*M.sw*.36,near=mid+dir*M.sw*(Ts.length===3?.30:.20);if(calm){anim(t,.18,0,k=>t.a=1-k,j?null:()=>smash(set,mid,y,Ts));return}
  // pull apart, then slam together
  anim(t,.13,.05,k=>{t.cx=mix(x,far,E.out(k));t.r=dir*.05*k},()=>anim(t,.085,0,k=>{t.cx=mix(far,near,E.in(k));t.r=dir*mix(.05,-.10,k)},j?null:()=>smash(set,mid,y,Ts)))})}
function smash(set,x,y,Ts){for(const t of Ts){t.vis=false;t.ep++;t.r=0}G.vt=G.vt.filter(v=>v.set!==set);slide(-1);const big=set.no%10===0&&!set.auto;burst(x,y,M.sw,Ts[0].d,big);Sound.play('crack',.95+Math.random()*.1);Sound.play('match'+(set.no-1)%5);ui.buzz('match');
 if(big){ui.praise(set.no,y);Sound.play('praise');}
 ui.hud(G);if(G.done&&(!G.vt.length||G.sp&&G.sp.won)&&!G.won){G.won=true;if(G.sp&&G.sp.won)[...G.tiles,...G.props].forEach((t,i)=>{if(t.vis){const s=t.s;anim(t,.5,.1+Math.random()*.25,k=>{t.a=1-k;t.s=s*(1-.3*k)},()=>{t.vis=false})}});wait(.75,()=>ui.win(G))}}
function burst(x,y,w,d,big){const c=clock();if(calm){glow(x,y,w);return}const own=Board.hex(ARTC[d]||'#ffb0c8'),white=[1,.995,.985],n=big?74:46;
 for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()-.5)*(big?3.6:2.9),v=(vh*.10+Math.random()**.8*vh*(big?.95:.72)),q=i%7===3?own:i%6===1?backCol:white,s=w*(big&&i%4===0?.30+.20*Math.random():.13+.14*Math.random()**1.5);
  Board.chip(x+(Math.random()-.5)*w*1.3,y+(Math.random()-.5)*w*1.2,Math.cos(a)*v*.62,Math.sin(a)*v*.72,s,q,c+Math.random()*.03,1.15+Math.random()*.55)}
 chipEnd=Math.max(chipEnd,c+1.8);glow(x,y,w,big)}
function glow(x,y,w,big){const c=clock();spr.push({x,y,vx:0,vy:0,w:w*(big?2.6:1.9),grow:.35,k:2,c:[1,.97,.84],a:.8,t0:c,life:.42,o:22,add:1},{x,y,vx:0,vy:0,w:w*(big?3:2),grow:.5,k:1,c:[1,.90,.62],a:.62,t0:c,life:.36,o:22,add:1});
 const n=calm?4:big?20:11;for(let i=0;i<n;i++){const a=Math.random()*TAU,v=w*(1.6+Math.random()*3.4);spr.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-w,g:w*1.4,w:w*(.05+.09*Math.random()),k:i%3?1:3,c:i%2?[1,.93,.62]:[1,1,.95],a:.95,t0:c+Math.random()*.08,life:.55+Math.random()*.5,o:23,add:1,vr:2})}kick()}
// ---- when the rest can no longer go wrong, it finishes by itself
function sure(){if(!finish)return;const left=G.on.map((v,i)=>v?i:-1).filter(i=>i>=0),nd=need();if(!left.length||left.length+G.tray.length>nd*4)return;if(left.some(i=>!open1(i)))return;
 const c={};for(const i of G.tray)c[key(i)]=(c[key(i)]||0)+1;const order=[...left].sort((a,b)=>(c[key(b)]||0)-(c[key(a)]||0)||(key(a)<key(b)?-1:1));let h=G.tray.length;const cc={...c};for(const i of order){const d=key(i);h++;cc[d]=(cc[d]||0)+1;if(cc[d]===nd){h-=nd;cc[d]=0}else if(h>=slots())return}
 busy=1e9;const g=G;order.forEach((i,k)=>wait(.62+k*.15,()=>{if(G===g&&G.on[i]){const t=G.tiles[i];if(!calm)spr.push({x:t.cx+t.s*.03,y:t.cy,vx:0,vy:0,w:t.s*1.15,grow:.5,k:1,c:[1,.86,.45],a:.75,t0:clock(),life:.4,o:18,add:1});take(i,true)}}))}
// ---- help buttons
const can={undo:()=>G&&!G.done&&clock()>=busy&&G.hist.length>0,hint:()=>G&&!G.done&&!G.over&&clock()>=busy&&G.on.some(Boolean),shuffle:()=>G&&!G.done&&!G.over&&clock()>=busy&&G.on.some(Boolean)};
function undo(){const h=G.hist.pop();if(!h)return false;const[i,before,hit,was]=h;G.over=false;const now0=G.sp;if(was){G.sp=R.copy(was);if(G.sp.k==='grav'&&G.sp.ys){G.tiles.forEach((t,i)=>t.y=G.sp.ys[i]);R.below(R.link(G.tiles))}}if(hit)G.n=Math.max(0,G.n-1);
 G.tray=before.slice();G.on[i]=true;for(const x of hints)G.tiles[x].hi=0;hints=[];const back=before.filter(j=>!G.vt.some(v=>v.i===j&&!v.set)||!G.tiles[j].vis);
 G.vt=G.vt.filter(v=>v.set&&!v.set.ids.includes(i));G.tray.forEach((j,k)=>{G.vt.splice(k,0,{i:j})});
 G.tray.forEach((j,k)=>{const t=G.tiles[j],q=spot(k),x=t.cx;t.ep++;t.r=0;const pop=!t.vis||back.includes(j);t.vis=true;t.dim=0;t.f=0;t.lift=0;t.o=q.o;t.cy=q.cy;t.a=1;if(pop){t.cx=q.cx;anim(t,.26,.05,k=>{t.s=q.s*E.back(k);t.a=clamp(k*3)});t.s=.01}else{t.s=q.s;anim(t,.18,0,k=>t.cx=mix(x,q.cx,E.out(k)))}});
 const t=G.tiles[i],q=spot(Math.min(before.length,slots()-1)),p=place(t);if(!t.vis){t.cx=q.cx;t.cy=q.cy;t.s=q.s}t.ep++;t.vis=true;t.a=1;t.r=0;t.o=17;const s={x:t.cx,y:t.cy,s:t.s};Sound.play('back');
 anim(t,calm?.1:.34,0,k=>{const e=E.io(k);t.cx=mix(s.x,p.cx,e)+Math.sin(k*Math.PI)*18;t.cy=mix(s.y,p.cy,e);t.s=mix(s.s,p.s,e);t.lift=Math.sin(k*Math.PI)},()=>{Object.assign(t,p,{lift:0})});if(was||G.props.length)arrange(3,i);dims();ui.hud(G);if(was&&ui.extra)ui.extra(G,3,now0);ui.save();return true}
function hint(){const T=G.tiles,D=T.map(t=>t.d),p=R.way(T,G.on,D,G.mode,G.tray.map(i=>D[i]),80,(Math.random()*1e6)|0,G.sp);if(!p)return false;const c={};for(const i of G.tray)c[key(i)]=(c[key(i)]||0)+1;const a=[];for(const i of p){a.push(i);c[key(i)]=(c[key(i)]||0)+1;if(c[key(i)]===need()){hints=a.filter(j=>key(j)===key(i)&&open1(j));break}}
 // show only tiles that can be tapped now, starting with the first good move
 if(!hints.includes(p[0]))hints=[p[0]];Sound.play('hint');kick();return true}
function shuffle(){const T=G.tiles,L=T.map((_,i)=>i).filter(i=>G.on[i]),bag=L.map(i=>T[i].d),tr=G.tray.map(i=>T[i].d);let D=null;for(let k=0;k<80&&!D;k++){const d=R.deal(T,G.on,G.mode,bag,tr,R.rng((Math.random()*1e9)|0));if(d&&R.way(T,G.on,d,G.mode,tr,14,k+1,G.sp))D=d}if(!D)return false;
 for(const x of hints)T[x].hi=0;hints=[];for(const i of L)T[i].d=D[i];busy=clock()+.95;Sound.play('shuf');const mx=vw/2,my=M.oy+(Math.max(...T.map(t=>t.y))/2+1)*Board.HH*M.S;
 for(const i of L){const t=T[i],p=place(t),a=Math.atan2(p.cy-my,p.cx-mx),r=Math.hypot(p.cx-mx,p.cy-my);t.ep++;t.o=p.o;t.dimT=undefined;const dd=t.dim||0;
  if(calm){dress(t,i);continue}let sw=false;anim(t,.86,0,k=>{const e=Math.sin(k*Math.PI)**.8,rr=r*(1-.80*e),an=a+E.io(k)*TAU*(1);t.cx=mx+Math.cos(an)*rr;t.cy=my+Math.sin(an)*rr*.95;t.s=p.s*(1-.22*e);t.r=0;t.dim=dd*(1-e);if(k>.5&&!sw){sw=true;dress(t,i);t.f=t.back&&!t.shown?Math.PI:0}},()=>Object.assign(t,p,{r:0}))}
 wait(calm?0:.88,()=>{dims();sure()});ui.save();return true}
// Where the tiles rest on the home menu, floating round the title: across, down, tilt, size
const WREATH=()=>{const w=Math.min(vw*.162,vh*.096),y=vh*.115,h=vh*.468,P=[['cupcake',.110,.23,-.22,1],['teddy',.885,.19,.20,1],['mint',.100,.55,.16,.86],['strawberry',.888,.52,-.18,.92],['sunflower-head',.118,.86,-.10,1],['gift',.880,.85,.14,1],['lollipop',.365,1.03,-.13,.92],['pancakes',.635,1.03,.13,.92]];return P.map(([d,x,q,r,k],i)=>({d,x:vw*x,y:y+h*q,w:w*k,r,l:i%2,own:i*1.7}))};
return{start,stop,tap,press,drag,release,shade(v){shade=v;if(G)dims()},last(v){finish=v},undo,hint,shuffle,can,pack,burst,place,
 get g(){return G},get m(){return M},clock,kick,spr,get atHome(){return mode==='home'},
 init(u){ui=u},calm(v){calm=v;kick()},tint(c){backCol=Board.hex(c);kick()},
 size(w,h){vw=w;vh=h;Board.resize(w,h);if(G){measure();ui.tray(M,full());A=A.filter(a=>!a.t);G.tiles.forEach((t,i)=>{if(G.on[i])Object.assign(t,place(t),{a:1,lift:0,r:0,f:t.back&&!t.shown?Math.PI:0})});for(const b of G.props)Object.assign(b,place(b));if(G.sp||G.props.length)arrange(0);ui.extra&&ui.extra(G,0);G.vt.forEach((v,k)=>{if(v.set){return}v.fly=false;Object.assign(G.tiles[v.i],spot(k),{lift:0,a:1})});
   const S=[...new Set(G.vt.filter(v=>v.set).map(v=>v.set))];for(const s of S){for(const v of G.vt)if(v.set===s)v.fly=false;smash(s,M.tx+M.tw/2,M.ty+M.th/2,s.ids.map(i=>G.tiles[i]))}}if(mode==='home')home();kick()},
 // the pile of tiles on the home menu
 home(list){home(list)},intro,arrive(){const c=cast;mode='off';home(null,c.filter(t=>t.vis))},praiseTest(n){ui.praise(n,M.ty||120)}};
function home(list,from){const soft=mode!=='home'&&!from&&!calm;if(list||mode!=='home'){stop()}mode='home';const P=WREATH();Board.use([...P.map(p=>p.d),'macaron']);const left=from?[...from]:[];
 hero=P.map((p,i)=>{const k=left.findIndex(t=>t.d===p.d),f=k>=0?left.splice(k,1)[0]:null,t={d:p.d,c:ART.indexOf(p.d),hx:p.x,hy:p.y,hs:p.w,hr:p.r,own:p.own,o:p.l*1.1*Board.T+i*.004+(f?.02*i:0),l:p.l,r:p.r,f:0,dim:0,a:1,ep:1,from:f?{x:f.cx,y:f.cy,s:f.s,soft:f.soft}:null,t0:clock(),dur:.74,soft};t.cx=t.hx;t.cy=t.hy;t.s=p.w;return t});kick()}
// The opening: one small stack opens outward, each tile turns over on its way, and lands straight in its place on the home menu, so nothing has to jump at the end
function intro(words,o={tiles:0,words:1.75}){stop();mode='intro';Board.use([...PILE,'macaron']);const P=WREATH(),X=vw/2,Y=vh*.36,z0=o.tiles,q0=o.fast||1;cast=P.map((p,i)=>({d:p.d,c:ART.indexOf(p.d),cx:p.x,cy:p.y,s:p.w,r:p.r,o:p.l*1.1*Board.T+i*.024,f:0,dim:0,a:1,ep:1,vis:true,soft:1,p,i}));
 if(calm){words();kick();return}
 wait(o.words,words);
 // the short opening: the tiles are already home and only fade in
 if(z0<0){cast.forEach((t,i)=>{t.a=0;anim(t,.34,i*.02,q=>{t.a=E.sine(q);t.s=t.p.w*mix(.86,1,E.out(q))})});kick();return}
 cast.forEach((t,i)=>{const p=t.p,z=i*.055*p.w,sx=X-z*.5,sy=Y-z,s0=vw*.19;t.cx=sx;t.cy=sy;t.s=s0;t.r=0;t.f=Math.PI;t.a=0;t.o=2+i*Board.T;
   anim(t,.7*q0,z0+.05,q=>{t.a=E.sine(q);t.cy=sy+(1-E.out(q))*vh*.03},()=>{const a0=Math.atan2(p.y-Y,p.x-X),R=Math.hypot(p.x-X,p.y-Y),d=(7-i)*.13*q0;
    anim(t,1.9*q0,.25*q0+d,q=>{const e=E.io(q),an=a0-(1-e)*1.5,rr=R*e;t.cx=mix(sx,X,Math.min(1,e*3))+Math.cos(an)*rr;t.cy=mix(sy,Y,Math.min(1,e*3))+Math.sin(an)*rr;t.s=mix(s0,p.w,e);t.r=p.r*e;t.f=Math.PI*(1-E.io(clamp((q-.12)/.62)))},()=>{Object.assign(t,{cx:p.x,cy:p.y,r:p.r,o:p.l*1.1*Board.T+i*.024})})})});
 kick()}
})();
