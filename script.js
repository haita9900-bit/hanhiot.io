(()=>{
let on=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const head=document.querySelector('header'),box=head.querySelector('.wrap'),photo=head.querySelector('.photo');
const scenes=[...document.querySelectorAll('main section')];
const c=v=>Math.min(1,Math.max(0,v));
function draw(){
  const h=innerHeight,p=c((scrollY-head.offsetTop)/head.offsetHeight);
  box.style.transform=on?`perspective(900px) translateZ(${-800*p}px) rotateX(${60*p}deg) rotateZ(${-10*p}deg)`:'';
  box.style.opacity=on?1-p*.9:1;
  scenes.forEach((s,i)=>{
    const top=s.offsetTop-scrollY;
    const a=c((top-h*.25)/(h*.7)),b=c((h*.5-top-s.offsetHeight)/(h*.5)),d=i%2?-1:1;
    s.style.transformOrigin=a>b?'50% 0':'50% 100%';
    s.style.transform=on?`perspective(900px) translate3d(${45*d*a}%,0,${-600*(a+b)}px) rotateX(${60*b}deg) rotateY(${-75*d*a}deg) rotateZ(${8*d*a}deg)`:'';
    s.style.opacity=on?1-.9*Math.max(a,b):1;
  });
}
let wait;
const ask=()=>{wait||(wait=requestAnimationFrame(()=>{wait=0;draw()}))};
addEventListener('scroll',ask,{passive:true});
addEventListener('resize',ask);
head.addEventListener('pointermove',e=>{
  const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;
  photo.style.transform=`perspective(700px) rotateY(${x*30}deg) rotateX(${-y*20}deg)`;
});
const cv=document.createElement('canvas');cv.id='warp';
const gate=document.createElement('div');gate.id='gate';gate.innerHTML='<i></i>'.repeat(6);
[...gate.children].forEach((x,i)=>x.style.transitionDelay=i*.04+'s');
const btn=document.createElement('button');btn.id='fx';
document.body.append(cv,gate,btn);
const g=cv.getContext('2d');
const rnd=()=>Math.random()*2-1;
const stars=Array.from({length:130},()=>({x:rnd(),y:rnd(),z:Math.random()+.05}));
let last=scrollY,speed=0,run=0;
function warp(){
  const w=innerWidth,h=innerHeight;
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  g.clearRect(0,0,w,h);g.strokeStyle='#f06a9b';
  speed+=(Math.min(Math.abs(scrollY-last)/1500,.04)-speed)*.15;last=scrollY;
  stars.forEach(s=>{
    const z=s.z;s.z-=.002+speed;
    if(s.z<=.05){s.x=rnd();s.y=rnd();s.z=1;return}
    g.lineWidth=Math.max(.5,(1-s.z)*3);g.beginPath();
    g.moveTo(w/2+s.x*w/4/z,h/2+s.y*h/4/z);
    g.lineTo(w/2+s.x*w/4/s.z+1,h/2+s.y*h/4/s.z);g.stroke();
  });
  run=requestAnimationFrame(warp);
}
document.querySelectorAll('a[href^="#"]').forEach(l=>l.addEventListener('click',e=>{
  if(!on)return;
  e.preventDefault();
  const t=document.getElementById(l.getAttribute('href').slice(1));
  gate.className='shut';
  setTimeout(()=>{
    scrollTo({top:t?t.offsetTop-52:0,behavior:'instant'});
    draw();gate.className='open';
  },680);
}));
function set(v){
  on=v;document.documentElement.classList.toggle('fx',v);
  btn.textContent=v?'Tắt hiệu ứng':'Bật hiệu ứng 5D';
  cv.hidden=!v;cancelAnimationFrame(run);if(v)warp();draw();
}
btn.onclick=()=>set(!on);
set(on);
})();

// ===== Game Bắt Sao 5D =====
(()=>{
const style=document.createElement('style');
style.textContent=`
#game{position:relative;margin-top:50px;height:80vh;min-height:440px;background:radial-gradient(circle at 50% 45%,#16584a,#06140f 75%);color:#eef7f3;display:flex;align-items:center;justify-content:center;text-align:center;touch-action:manipulation;user-select:none}
#game canvas{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair}
#game .hud{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;padding:16px 20px;padding-top:calc(16px + env(safe-area-inset-top,0px));font-weight:800;pointer-events:none}
#game .card{position:relative;padding:28px;max-width:420px}
#game h2{font-size:2.4rem;margin-bottom:12px}
#game [hidden]{display:none}
#game button{font:500 15px "Be Vietnam Pro",system-ui,sans-serif;padding:11px 22px;border-radius:99px;border:1px solid #f4a9c4;background:#f4a9c4;color:#3a0c20;cursor:pointer}
#game button{margin:18px 6px 0}
#game button.alt{background:transparent;color:#f4a9c4}`;
document.head.append(style);

const box=document.createElement('div');
box.id='game';box.setAttribute('role','region');box.setAttribute('aria-label','Game Bắt Sao 5D');
box.innerHTML='<canvas></canvas><div class="hud" hidden><span></span><span></span></div><div class="card"><h2></h2><p></p><button class="go"></button><button class="alt">Xem giới thiệu</button></div>';
document.querySelector('header').before(box);

const $=s=>box.querySelector(s);
const cv=$('canvas'),g=cv.getContext('2d'),hud=$('.hud'),card=$('.card'),go=$('.go');
const [left,right]=hud.children;
let W,H,items=[],bits=[],score=0,combo=0,end=0,prev=0,wait=0,run=0,playing=false;

function size(){
  const d=devicePixelRatio||1;W=cv.clientWidth;H=cv.clientHeight;
  cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);
}
// ảnh trong game: thêm file sao1.jpg, sao2.jpg ... sao10.jpg (thiếu số nào cũng được)
const pics=[];
for(let i=1;i<=10;i++){const im=new Image();im.onload=()=>pics.push(im);im.src='sao'+i+'.jpg'}
function shape(o){
  if(o.type!=='rock'&&!o.pic&&pics.length)o.pic=pics[Math.floor(Math.random()*pics.length)];
  const pic=o.pic;
  if(pic){
    const w=o.r*2.8,h=w*pic.naturalHeight/pic.naturalWidth,color=o.type==='gold'?'#ffd66b':'#f4a9c4';
    g.save();g.translate(o.px,o.py);g.rotate(Math.sin(o.spin)*.15);
    g.beginPath();g.roundRect?g.roundRect(-w/2,-h/2,w,h,h*.2):g.rect(-w/2,-h/2,w,h);
    g.shadowColor=color;g.shadowBlur=18;g.fillStyle=color;g.fill();g.shadowBlur=0;
    g.save();g.clip();g.drawImage(pic,-w/2,-h/2,w,h);g.restore();
    g.strokeStyle=color;g.lineWidth=o.type==='gold'?4:2;g.stroke();
    g.restore();return;
  }
  const rock=o.type==='rock',n=rock?7:10;
  g.beginPath();
  for(let i=0;i<n;i++){
    const a=o.spin+i*Math.PI*2/n,r=o.r*(rock?(i%2?.8:1):(i%2?.45:1));
    g.lineTo(o.px+Math.cos(a)*r,o.py+Math.sin(a)*r);
  }
  g.closePath();
  g.fillStyle=rock?'#868b94':o.type==='gold'?'#ffd66b':'#f4a9c4';
  g.shadowColor=rock?'#e0554f':g.fillStyle;g.shadowBlur=18;g.fill();g.shadowBlur=0;
}
function burst(x,y,color,text){
  for(let i=0;i<18;i++){
    const a=Math.random()*7,v=60+Math.random()*220;
    bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,color});
  }
  if(text)bits.push({x,y,vx:0,vy:-60,life:1,color,text});
}
function loop(now){
  const dt=Math.max(0,Math.min((now-prev)/1000,.05));prev=now;
  g.clearRect(0,0,W,H);
  if(playing){
    const t=Math.max(0,(end-now)/1000),hard=1-t/20;
    if((wait-=dt)<=0){
      const r=Math.random();
      items.push({x:Math.random()*1.4-.7,y:Math.random()*1.2-.6,t:0,spin:r*6,type:r<.18?'rock':r<.3?'gold':'star'});
      wait=.55-.28*hard;
    }
    items=items.filter(o=>{
      o.t+=dt/(2.8-1.3*hard);o.spin+=dt*2;
      const k=.2+.8*o.t;
      o.px=W/2+o.x*W*.6*k;o.py=H/2+o.y*H*.6*k;o.r=6+38*o.t*o.t;
      return o.t<1;
    });
    for(let i=items.length-1;i>=0;i--)shape(items[i]);
    left.textContent='Điểm: '+score+(combo>4?' (combo '+combo+')':'');
    right.textContent=Math.ceil(t)+' giây';
    if(t<=0)finish();
  }
  bits=bits.filter(b=>{
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    if(b.life<=0)return false;
    g.globalAlpha=b.life;g.fillStyle=b.color;
    if(b.text){g.font='800 24px system-ui';g.fillText(b.text,b.x,b.y)}
    else g.fillRect(b.x,b.y,4,4);
    g.globalAlpha=1;return true;
  });
  if(playing||bits.length)run=requestAnimationFrame(loop);
}
function show(title,text,label){
  $('h2').textContent=title;$('p').textContent=text;go.textContent=label;
  card.hidden=false;hud.hidden=true;
}
function finish(){
  playing=false;items=[];
  let best=0;
  try{best=+localStorage.getItem('starBest')||0}catch(e){}
  const record=score>best;
  if(record){best=score;try{localStorage.setItem('starBest',score)}catch(e){}}
  const rank=score>=40?'Bạn là thần bắt sao!':score>=20?'Phản xạ rất đỉnh!':'Thử lại để phá kỷ lục nhé!';
  show(score+' điểm',rank+' Kỷ lục của bạn: '+best,'Chơi lại');
  if(record)['#ffd66b','#f4a9c4','#8ff0d0','#fff'].forEach((c,i)=>burst(W*(.2+.2*i),H*(i%2?.2:.3),c));
}
function start(){
  cancelAnimationFrame(run);size();
  items=[];bits=[];score=combo=wait=0;playing=true;
  card.hidden=true;hud.hidden=false;
  prev=performance.now();end=prev+20000;
  run=requestAnimationFrame(loop);
}
function intro(){
  show('Bắt Sao 5D','Chạm vào ảnh trong 20 giây. Ảnh viền vàng được 3 điểm, né thiên thạch xám kẻo bị trừ điểm.','Chơi ngay');
  size();
}
function skip(){document.querySelector('header').scrollIntoView({behavior:'smooth'})}
cv.addEventListener('pointerdown',e=>{
  if(!playing)return;
  const b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
  const o=items.find(o=>Math.hypot(o.px-x,o.py-y)<(o.type==='rock'?o.r+20:o.r*1.4+10));
  if(!o){combo=0;return}
  items.splice(items.indexOf(o),1);
  if(o.type==='rock'){score=Math.max(0,score-3);combo=0;burst(x,y,'#e0554f','-3');return}
  const pts=(o.type==='gold'?3:1)+(++combo>=5?1:0);
  score+=pts;burst(x,y,o.type==='gold'?'#ffd66b':'#f4a9c4','+'+pts);
});
go.onclick=start;
$('.alt').onclick=skip;
addEventListener('resize',size);
intro();
})();