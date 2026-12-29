// Puffy bubble lettering in the style of the title: dark outline, thick side, soft fade of colour, light rim and a shine.
// The holes in letters such as a, d and e are opened up a little and stay as dark as the outline, so they read clearly.
const Bubble=(()=>{
const PAL={white:{o:'#8a3a5c',x:'#e6b9c8',f:['#ffffff','#ffffff','#fff1f4'],l:'#ffffff'},rose:{o:'#8f2349',x:'#cf5a55',f:['#ff8db4','#ff9a92','#ffd56e'],l:'#ffd9d4'},aqua:{o:'#125566',x:'#2a8f9c',f:['#8fdcf2','#7fdcc0','#2fa0b4'],l:'#cdf9ef'},plum:{o:'#831a4a',x:'#c04c68',f:['#cf6ab8','#f0809c','#ffb092'],l:'#ffd6e0'},gold:{o:'#87400a',x:'#d98420',f:['#fff0a0','#ffd24f','#ff9f3a'],l:'#fffbe0'}};
const fam=()=>getComputedStyle(document.documentElement).getPropertyValue('--ft').trim();
// fills any hole left inside the outline, such as the middle of a C, and leaves the outer edge alone
function plug(c,g,col){const W=c.width,H=c.height,im=g.getImageData(0,0,W,H),d=im.data,o=new Uint8Array(W*H),q=[];const go=i=>{if(!o[i]&&d[i*4+3]<128){o[i]=1;q.push(i)}};for(let x=0;x<W;x++){go(x);go((H-1)*W+x)}for(let y=0;y<H;y++){go(y*W);go(y*W+W-1)}
 while(q.length){const i=q.pop(),x=i%W;if(x)go(i-1);if(x<W-1)go(i+1);if(i>=W)go(i-W);if(i<W*(H-1))go(i+W)}
 const n=[1,3,5].map(k=>parseInt(col.slice(k,k+2),16));let any=0;for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++){const i=y*W+x;if(d[i*4+3]>254||o[i])continue;let near=0;for(let v=-3;v<4&&!near;v++)for(let u=-3;u<4;u++)if(o[i+v*W+u]){near=1;break}if(near)continue;d[i*4]=n[0];d[i*4+1]=n[1];d[i*4+2]=n[2];d[i*4+3]=255;any=1}if(any)g.putImageData(im,0,0)}
function make(text,size,pal){const p=PAL[pal]||PAL.rose,K=Math.min(3,Math.max(2,devicePixelRatio||1)),f=`${size}px ${fam()},sans-serif`,m=document.createElement('canvas').getContext('2d');m.font=f;
 const o=size*.17,ext=size*.085,rim=size*.022,tr=size*.06,ws=[...text].map(c=>m.measureText(c).width+(c===' '?0:tr)),W=ws.reduce((a,b)=>a+b,0),w=Math.ceil(W+o*2+8),h=Math.ceil(size*1.36+o),bl=size*.96+o*.5;
 const mk=()=>{const c=document.createElement('canvas');c.width=w*K;c.height=h*K;const g=c.getContext('2d');g.scale(K,K);g.font=f;g.lineJoin=g.lineCap='round';return[c,g]};
 const each=(g,dy,lw,stroke,fill)=>{let x=o+4;[...text].forEach((c,i)=>{if(fill){g.fillStyle=fill;g.fillText(c,x,bl+dy)}if(lw){g.lineWidth=lw;g.strokeStyle=stroke;g.strokeText(c,x,bl+dy)}x+=ws[i]})};
 const lay=(g,img,dx=0,dy=0)=>{g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(img,dx*K,dy*K);g.restore()};
 const ring=(g,img,r)=>{for(let i=0;i<28;i++){const a=i/28*Math.PI*2;lay(g,img,Math.cos(a)*r,Math.sin(a)*r)}};
 const grow=(src,r)=>{const[c,g]=mk();lay(g,src);ring(g,src,r*.5);ring(g,src,r);return c},not=src=>{const[c,g]=mk();g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-out';lay(g,src);return c};
 const slim=(src,r)=>{const[c,g]=mk();lay(g,src);g.globalCompositeOperation='destination-out';{const n=not(src);ring(g,n,r*.5);ring(g,n,r)}return c},tint=(src,paint)=>{const[c,g]=mk();lay(g,src);g.globalCompositeOperation='source-in';g.fillStyle=paint;g.fillRect(0,0,w,h);return[c,g]};
 const[ink,ig]=mk();each(ig,0,0,0,'#000');
 const[c,g]=mk(),dark=tint(grow(grow(ink,o*.25),o*.25),p.o)[0];for(let i=0;i<=5;i++)lay(g,dark,0,ext*i/5);plug(c,g,p.o);
 // the thick side shows only under the letters, never inside their holes and gaps
 const[wall,wg]=mk();for(let i=1;i<=6;i++)lay(wg,ink,0,ext*.92*i/6);wg.globalCompositeOperation='destination-out';lay(wg,slim(grow(grow(ink,size*.09),size*.09),size*.18));const w1=size*.016;lay(g,tint(grow(slim(wall,w1),w1),p.x)[0]);
 lay(g,tint(ink,p.l)[0]);
 const gr=m.createLinearGradient(0,bl-size*.70,0,bl+size*.04);p.f.forEach((q,i)=>gr.addColorStop(i/(p.f.length-1),q));const[c2,g2]=tint(slim(ink,rim),gr);
 g2.globalCompositeOperation='source-atop';const s=g2.createLinearGradient(0,bl-size*.72,0,bl-size*.30);s.addColorStop(0,'#ffffff8c');s.addColorStop(1,'#ffffff00');g2.fillStyle=s;g2.fillRect(0,0,w,h);const d=g2.createLinearGradient(0,bl-size*.16,0,bl+size*.05);d.addColorStop(0,p.x+'00');d.addColorStop(1,p.x+'59');g2.fillStyle=d;g2.fillRect(0,0,w,h);lay(g,c2);
 c.style.width=w+'px';c.style.height=h+'px';c.setAttribute('role','img');c.setAttribute('aria-label',text);return c}
return{make,PAL}})();
