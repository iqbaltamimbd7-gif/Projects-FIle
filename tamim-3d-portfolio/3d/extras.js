'use strict';
/* Ambient sound + skill banners shared with the 3D map (adapted from nature.js). */
const TAU=Math.PI*2;
const mkCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const Sound=(()=>{
  let ctx=null,master=null,on=localStorage.getItem('courtyardSound')!=='off',rainBus=null,windBus=null,windF=null,stormLvl=0;
  const btn=id('sound');
  function ui(){if(!btn)return;btn.setAttribute('aria-pressed',String(!!(on&&ctx&&ctx.state==='running')));btn.title=on?'Mute sound':'Play sound';
    btn.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/>'+(on?'<path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>':'<path d="m16 9 5 6"/><path d="m21 9-5 6"/>')+'</svg>';}
  function noiseBuf(kind){const len=ctx.sampleRate*6,b=ctx.createBuffer(2,len,ctx.sampleRate);
    for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let l=0,b0=0,b1=0,b2=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;
      if(kind==='brown'){l=(l+.02*w)/1.02;d[i]=l*3.5;}else if(kind==='pink'){b0=.997*b0+w*.029;b1=.985*b1+w*.032;b2=.95*b2+w*.048;d[i]=(b0+b1+b2+w*.02)*.9;}else d[i]=w;}}
    return b;}
  function loop(buf,type,freq,q,dest){const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=Math.random();const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=ctx.createGain();g.gain.value=0;s.connect(f).connect(g).connect(dest||master);s.start(0,Math.random()*5);return {f,g};}
  function every(min,max,fn){const run=()=>{try{fn();}catch(e){}setTimeout(run,(min+Math.random()*(max-min))*1000);};setTimeout(run,min*1000*Math.random());}
  function tone(t0,f0,f1,dur,vol,dest,type='sine'){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(f1,t0+dur);
    g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+Math.min(.02,dur*.2));g.gain.exponentialRampToValueAtTime(.0005,t0+dur);o.connect(g).connect(dest);o.start(t0);o.stop(t0+dur+.05);}
  function panned(vol){const g=ctx.createGain();g.gain.value=vol;if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=Math.random()*1.6-.8;g.connect(p).connect(master);}else g.connect(master);return g;}
  function bird(){if(stormLvl>.6&&Math.random()<.7)return;const now=ctx.currentTime,k=Math.random(),out=panned(.2);
    if(k<.35){let t0=now;for(let i=0,n=4+Math.random()*5|0;i<n;i++){const f=2600+Math.random()*1500;tone(t0,f,f*(1.15+Math.random()*.4),.06+Math.random()*.05,.6,out);t0+=.08+Math.random()*.07;}}
    else if(k<.55){tone(now,2400,1400,1.1,.45,out);tone(now+1.25,2200,1350,.9,.32,out);}          // kite whistle
    else if(k<.75){for(let i=0;i<3;i++)tone(now+i*.55,820+i*60,1260+i*60,.36,.45,out);}            // koel
    else{let t0=now;for(let i=0;i<6;i++){const f=3200+Math.sin(i)*500;tone(t0,f,f*.8,.05,.5,out,'triangle');t0+=.06;}}} // sparrow trill
  function kolkol(){const now=ctx.currentTime,out=panned(.5),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;lp.connect(out);
    let t0=now;for(let i=0,n=4+Math.random()*4|0;i<n;i++){const f=260+Math.random()*320;tone(t0,f,f*(1.9+Math.random()*.8),.05+Math.random()*.05,.55,lp);t0+=.07+Math.random()*.11;}}
  function thunder(){const now=ctx.currentTime,s=ctx.createBufferSource();s.buffer=noiseBuf('brown');const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=180;const g=ctx.createGain();
    g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.55,now+.25);g.gain.exponentialRampToValueAtTime(.001,now+4.5);s.connect(f).connect(g).connect(master);s.start(now);s.stop(now+5);}
  function startEngine(){
    ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
    const brown=noiseBuf('brown'),white=noiseBuf('white'),pink=noiseBuf('pink');
    const wash=loop(brown,'lowpass',480,.4),stream=loop(pink,'bandpass',1500,.7),lap=loop(white,'bandpass',900,.9);
    stream.g.gain.value=.05;
    every(2,4.5,()=>{const n=ctx.currentTime;wash.g.gain.setTargetAtTime((.3+Math.random()*.3)*(1+stormLvl*.9),n,1.1);wash.f.frequency.setTargetAtTime(360+Math.random()*280+stormLvl*200,n,1.5);stream.f.frequency.setTargetAtTime(1200+Math.random()*900,n,2);});
    every(1.4,3.8,()=>{const n=ctx.currentTime,v=(.08+Math.random()*.1)*(1+stormLvl);lap.f.frequency.setValueAtTime(600+Math.random()*900,n);lap.g.gain.setTargetAtTime(v,n,.06);lap.g.gain.setTargetAtTime(0,n+.18+Math.random()*.2,.28);});
    every(4.6,5.4,()=>{if(on)kolkol();});
    every(2,5.5,()=>{if(on)bird();});
    rainBus=ctx.createGain();rainBus.gain.value=0;rainBus.connect(master);
    const r1=loop(pink,'highpass',900,.5,rainBus),r2=loop(white,'bandpass',4200,.6,rainBus);r1.g.gain.value=.9;r2.g.gain.value=.12;
    every(.05,.18,()=>{if(rainBus.gain.value<.02)return;const n=ctx.currentTime;tone(n,1800+Math.random()*2500,900+Math.random()*600,.03,.12*rainBus.gain.value,rainBus,'triangle');});
    windBus=ctx.createGain();windBus.gain.value=0;windBus.connect(master);
    const w=loop(pink,'bandpass',400,1.2,windBus);w.g.gain.value=1;windF=w.f;
    every(1.5,3.5,()=>{const n=ctx.currentTime;windF.frequency.setTargetAtTime(250+Math.random()*700,n,1.2);});
    every(18,40,()=>{if(on&&stormLvl>.5&&Math.random()<.6)thunder();});
  }
  function level(){if(!ctx)return;const z=clamp(window.__zoom||1,.3,4);master.gain.setTargetAtTime(on?.19+.11*clamp((z-.5)/2,0,1):0,ctx.currentTime,.4);}
  function weather(w){if(!ctx)return;stormLvl=w.storm;rainBus.gain.setTargetAtTime(w.rain*.55,ctx.currentTime,.5);windBus.gain.setTargetAtTime(w.storm*.5,ctx.currentTime,.6);}
  async function wake(){if(!on)return;try{if(!ctx)startEngine();if(ctx.state!=='running')await ctx.resume();level();}catch(e){console.warn(e);}ui();}
  function toggle(){on=!on;localStorage.setItem('courtyardSound',on?'on':'off');if(on)wake();else level();ui();}
  if(btn)btn.onclick=e=>{e.stopPropagation();if(on&&(!ctx||ctx.state!=='running'))wake();else toggle();};
  for(const ev of ['pointerdown','keydown','touchend'])window.addEventListener(ev,wake,{passive:true});
  ui();return {level,weather,wake};
})();


/* ---------- skill banners on posts ---------- */
const SKILLS=[
  {key:'web',title:'Web Design',th:.5,cover:'assets/work/sayma-builders-showcase.webp',island:1,tag:'Websites · client portals · landing pages',
   text:'Modern, responsive websites built to look great on every screen — from company sites and restaurant pages to full client portals with dashboards.',points:['Business & portfolio websites','Responsive layouts for phone, tablet and desktop','Client portals and admin dashboards','Fast, clean and easy to update']},
  {key:'graphics',title:'Graphic Design',th:2.64,cover:'assets/work/graphic-design-cover.webp',island:2,tag:'Brand artwork · posters · social media',
   text:'Bold, clean artwork for brands: logos, posters, flyers, social-media posts and print-ready designs with strong colour and typography.',points:['Logo and brand identity','Posters, flyers and print material','Social media post designs','YouTube thumbnails']},
  {key:'seo',title:'SEO',th:1.82,cover:'assets/work/seo-gig-cover.webp',island:3,tag:'Keyword research · on-page SEO',
   text:'Search engine optimization that helps businesses get found on Google: keyword research, page-by-page on-page SEO and technical clean-up.',points:['Keyword research and mapping','On-page SEO: titles, headings, meta','Technical SEO checks','Clear reports with next steps']},
  {key:'video',title:'Video Editing',th:-1.5,cover:null,island:5,tag:'CapCut · Reels · YouTube videos',
   text:'Engaging video edits for YouTube, Facebook and Instagram Reels — clean cuts, captions, music, transitions and click-worthy thumbnails.',points:['YouTube videos and vlogs','Reels and short-form content','Captions, music and colour','Matching thumbnails']}
];
const ME=new Image();let meOK=false;ME.onload=()=>{meOK=true;SKILLS.forEach(k=>k.tex=null);};ME.src='assets/me.webp';
SKILLS.forEach(k=>{if(k.cover){k.img=new Image();k.img.onload=()=>{k.tex=null;};k.img.src=k.cover;}});
function avatar(g,x,y,r){g.save();g.beginPath();g.arc(x,y,r+6,0,TAU);g.fillStyle='#fff8ea';g.fill();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();
  if(meOK){const s=Math.max(2*r/ME.width,2*r/ME.height);g.drawImage(ME,x-ME.width*s/2,y-ME.height*s/2,ME.width*s,ME.height*s);}
  else{const gr=g.createLinearGradient(x-r,y-r,x+r,y+r);gr.addColorStop(0,'#ad542e');gr.addColorStop(1,'#e9b48a');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);
    g.fillStyle='#fff8ea';g.font=`${r*.9}px Georgia,serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('TI',x,y+2);}
  g.restore();}
function videoArt(g){const gr=g.createLinearGradient(0,0,960,540);gr.addColorStop(0,'#14072a');gr.addColorStop(1,'#43106b');g.fillStyle=gr;g.fillRect(0,0,960,540);
  for(const y of [0,384]){g.fillStyle='#0b0414';g.fillRect(0,y+8,960,36);g.fillStyle='#2c1748';for(let x=10;x<960;x+=34)g.fillRect(x,y+16,18,20);}
  const tr=[['#b16cff',90,330],['#ff6fae',200,260],['#6fd6ff',60,420]];tr.forEach(([c,x,w],i)=>{g.fillStyle=c;g.globalAlpha=.85;g.fillRect(470+x*.6,250+i*36,w*.9,24);g.globalAlpha=1;});
  g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(690,236);g.lineTo(690,370);g.stroke();
  g.fillStyle='rgba(255,255,255,.14)';g.beginPath();g.arc(760,150,74,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(735,112);g.lineTo(735,188);g.lineTo(802,150);g.closePath();g.fill();
  g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle='#fff';g.font='900 92px Arial,sans-serif';g.fillText('Video',48,180);g.fillStyle='#c79bff';g.fillText('Editing',48,272);
  g.fillStyle='#e8dcff';g.font='600 30px Arial,sans-serif';g.fillText('CapCut · Reels · YouTube',50,330);}
function boardTexture(k){
  const c=mkCanvas(960,540),g=c.getContext('2d');
  if(k.img&&k.img.complete&&k.img.naturalWidth){const im=k.img,s=Math.max(960/im.width,540/im.height);g.drawImage(im,(960-im.width*s)/2,(540-im.height*s)/2,im.width*s,im.height*s);}
  else if(k.key==='video')videoArt(g);else{g.fillStyle='#173f37';g.fillRect(0,0,960,540);g.fillStyle='#fff';g.font='900 90px Arial';g.fillText(k.title,50,200);}
  const gr=g.createLinearGradient(0,400,0,540);gr.addColorStop(0,'rgba(10,14,20,0)');gr.addColorStop(.35,'rgba(10,14,20,.82)');gr.addColorStop(1,'rgba(10,14,20,.95)');g.fillStyle=gr;g.fillRect(0,400,960,140);
  avatar(g,96,462,62);g.textAlign='left';g.textBaseline='alphabetic';
  g.fillStyle='#fff8ea';g.font='800 40px Arial,sans-serif';g.fillText('TAMIM IQBAL',182,462);
  g.fillStyle='#f0b98c';g.font='600 25px Arial,sans-serif';g.fillText(k.tag,183,500);
  g.fillStyle='#ad542e';g.beginPath();g.roundRect?g.roundRect(760,438,170,52,26):g.rect(760,438,170,52);g.fill();g.fillStyle='#fff8ea';g.font='800 24px Arial,sans-serif';g.textAlign='center';g.fillText('HIRE ME',845,472);
  return c;}
function openSkill(k){
  if(typeof openPanel!=='function')return;
  const box=openPanel('Hire me · '+k.title),hero=new Image();
  if(k.cover){hero.src=k.cover;}else{hero.src=(k.tex??=boardTexture(k)).toDataURL('image/jpeg',.85);}hero.alt=k.title;hero.className='skill-hero';
  const head=node('div',null,'skill-head'),av=new Image();av.className='skill-avatar';av.alt='Tamim Iqbal';av.src='assets/me.webp';
  av.onerror=()=>{const m=node('span','TI','skill-avatar mono');av.replaceWith(m);};
  const who=node('div');who.append(node('h2',k.title),node('p','Tamim Iqbal · IT Specialist & creative freelancer','skill-sub'));head.append(av,who);
  const ul=node('ul',null,'skill-points');k.points.forEach(t=>ul.append(node('li',t)));
  const acts=node('div',null,'skill-actions'),see=node('button','See my work','pill');
  see.onclick=()=>{dialog.close();const st=(window.__stops||[]).find(s=>!s.land&&s.island.id===k.island);if(st){window.visit(st);if(typeof showIslandPanel==='function')showIslandPanel(st.island,'');}};
  const wa=node('a','Message on WhatsApp','pill ghost');wa.href='https://wa.me/8801709601875?text='+encodeURIComponent('Hi Tamim, I saw your portfolio and I am interested in '+k.title+'.');wa.target='_blank';wa.rel='noopener noreferrer';
  const cv=node('button','View CV','pill ghost');cv.onclick=()=>{dialog.close();if(typeof openCV==='function')openCV();};
  acts.append(see,wa,cv);box.append(hero,head,node('p',k.text),ul,acts);
}
