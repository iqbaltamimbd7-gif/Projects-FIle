'use strict';
/* Shared portfolio UI (island list, thumbnail grid, project photos, viewer, CV) used by the 3D map. */
const id=k=>document.getElementById(k), dialog=id('gallery'), layer=id('pins');
const buildings=[['sayma','Sayma Builders'],['bella','Bella Cucina'],['seo','Search Studio'],['market','Market Square'],['transit','Transit Park'],['oldtown','Old Town']];
const icons={web:'⌂',graphics:'✥',print:'▦',photo:'◎',packaging:'◇'};
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
function safeLink(raw){try{const u=new URL(raw);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch{return '';}}
var records=null,islands=[];
function openPanel(name){id('area').textContent=name;const contents=id('contents');contents.replaceChildren();if(!dialog.open)dialog.showModal();dialog.scrollTop=0;return contents;}
function gallery(islandId=null,land=''){
  if(!records)return;
  const island=islands.find(i=>i.id===Number(islandId)),place=buildings.find(p=>p[0]===land);
  const box=openPanel('Studio directory');box.append(node('h2',place?.[1]||island?.name||'All projects'));
  const filters=node('div',null,'filters');for(const i of [null,...islands]){const b=node('button',i?.name||'All islands');b.setAttribute('aria-pressed',String((i?.id||null)===(island?.id||null)));b.onclick=()=>gallery(i?.id);filters.append(b);}box.append(filters);
  const ps=records.projects.filter(p=>(!island||Number(p.island_id)===island.id)&&(!land||p.landmark===land));
  for(const p of ps){const card=node('button',null,'card');if(p.media?.length){const img=new Image();img.src=p.media[0].src;img.alt='';img.loading='lazy';card.append(img);}
    const label=node('span');label.append(node('strong',p.title),node('small',islands.find(i=>i.id===Number(p.island_id))?.name));card.append(label);card.onclick=()=>showProject(p,islandId,land);box.append(card);}
  if(!ps.length)box.append(node('p','Projects will appear here.'));
}
function mediaThumb(m){return m.src.startsWith('assets/work/')&&!m.src.includes('/thumb/')?m.src.replace('assets/work/','assets/work/thumb/'):m.src;}
function showProject(p,islandId,land,fromPanel){
  const box=openPanel(islands.find(i=>i.id===Number(p.island_id))?.name||'Project');
  const media=p.media||[];box.append(node('h2',p.title));if(p.description)box.append(node('p',p.description));
  if(media.length){const grid=node('div',null,'pgrid'+(media.length===1?' one':''));
    media.forEach((m,n)=>{const b=node('button',null,'pcell'),img=new Image();img.src=media.length===1?m.src:mediaThumb(m);img.alt=m.caption||p.title;img.loading=n>5?'lazy':'eager';
      img.onerror=()=>{if(img.src.indexOf(m.src)<0)img.src=m.src;};b.append(img);if(m.caption)b.append(node('span',m.caption));
      b.setAttribute('aria-label','View photo '+(n+1)+' of '+media.length);b.onclick=()=>openViewer(p,n);grid.append(b);});
    box.append(node('p',media.length+(media.length>1?' photos':' photo')+' · tap a photo to view it large','pcount'),grid);}
  else box.append(node('p','Photos coming soon.','pcount'));
  const url=safeLink(p.link),code=safeLink(p.code_link||'');if(url||code){const links=node('div',null,'plinks');if(url){const a=node('a','Live site ↗','pill');a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.append(a);}if(code){const a=node('a','View code ↗','pill ghost');a.href=code;a.target='_blank';a.rel='noopener noreferrer';links.append(a);}box.append(links);}
  const back=node('button',fromPanel?'← Back to the island':'Back to projects','back');back.onclick=()=>fromPanel?dialog.close():gallery(islandId,land);const footer=node('div');footer.append(back);box.append(footer);
}
let viewer=null;
function closeViewer(){if(viewer){viewer.el.remove();viewer=null;}}
function openViewer(p,start){
  closeViewer();const media=p.media||[];if(!media.length)return;
  const el=node('div',null,'lb'),img=new Image(),cap=node('div',null,'lb-cap'),count=node('span',null,'lb-n'),title=node('b',p.title),
    prev=node('button','‹','lb-prev'),nxt=node('button','›','lb-next'),x=node('button','×','lb-x'),strip=node('div',null,'lb-strip'),stage=node('div',null,'lb-stage');
  prev.setAttribute('aria-label','Previous photo');nxt.setAttribute('aria-label','Next photo');x.setAttribute('aria-label','Close photo');
  el.setAttribute('role','dialog');el.setAttribute('aria-label',p.title+' photos');
  const thumbs=media.map((m,n)=>{const t=node('button',null,'lb-t'),im=new Image();im.src=mediaThumb(m);im.alt='';im.onerror=()=>{im.src=m.src;};t.append(im);t.onclick=()=>show(n);strip.append(t);return t;});
  let i=start;function show(n){i=(n+media.length)%media.length;const m=media[i];el.classList.add('swap');
    const next=new Image();next.onload=next.onerror=()=>{img.src=m.src;img.alt=m.caption||p.title;el.classList.remove('swap');};next.src=m.src;
    count.textContent=(i+1)+' / '+media.length;cap.replaceChildren(title,count);if(m.caption)cap.append(node('span',m.caption));
    thumbs.forEach((t,k)=>t.classList.toggle('on',k===i));thumbs[i].scrollIntoView({block:'nearest',inline:'center'});}
  prev.onclick=()=>show(i-1);nxt.onclick=()=>show(i+1);x.onclick=closeViewer;
  stage.onclick=e=>{if(e.target===stage)closeViewer();};
  let sx=null;stage.onpointerdown=e=>{sx=e.clientX;};stage.onpointerup=e=>{if(sx!==null&&Math.abs(e.clientX-sx)>50)show(i+(e.clientX<sx?1:-1));sx=null;};
  stage.append(img);if(media.length>1)stage.append(prev,nxt);el.append(x,stage,cap);if(media.length>1)el.append(strip);
  dialog.append(el);viewer={el,show:d=>show(i+d)};show(start);x.focus();
}
dialog.addEventListener('cancel',e=>{if(viewer){e.preventDefault();closeViewer();}});
dialog.addEventListener('close',closeViewer);
document.addEventListener('keydown',e=>{if(!viewer)return;if(e.key==='ArrowRight'){e.preventDefault();viewer.show(1);}else if(e.key==='ArrowLeft'){e.preventDefault();viewer.show(-1);}});
id('work').onclick=()=>gallery();id('close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});

/* ---------- island project list (opens when an island is clicked) ---------- */
const panel=id('islandPanel'),preview=id('preview');
function thumbOf(p){const ms=p.media||[],m=ms.find(x=>x.src.startsWith('assets/work/'))||ms[0];if(!m)return '';return m.src.startsWith('assets/work/')?m.src.replace('assets/work/','assets/work/thumb/'):m.src;}
function hidePreview(){preview.hidden=true;}
const igrid=document.createElement('section');igrid.id='islandGrid';igrid.className='ig';igrid.hidden=true;igrid.setAttribute('aria-label','Project thumbnails');document.body.append(igrid);
function hideIslandPanel(){if(!panel)return;panel.classList.remove('open');panel.hidden=true;igrid.classList.remove('open');igrid.hidden=true;hidePreview();}
function showPreview(p,el){
  if(matchMedia('(hover: none)').matches)return;const src=thumbOf(p);if(!src){hidePreview();return;}
  const img=new Image();img.src=src;img.alt='';preview.replaceChildren(img,node('b',p.title),node('span',(p.description||'').slice(0,110)+((p.description||'').length>110?'…':'')));
  const r=el.getBoundingClientRect(),pr=panel.getBoundingClientRect();
  preview.style.top=clamp(r.top+r.height/2-120,12,innerHeight-270)+'px';preview.style.left=Math.max(12,pr.left-312)+'px';preview.hidden=false;
}
function showIslandPanel(island,land=''){
  if(!records||!island||!panel)return;
  const place=buildings.find(b=>b[0]===land),all=records.projects.filter(p=>Number(p.island_id)===island.id),
    here=land?all.filter(p=>p.landmark===land):[],ps=[...here,...all.filter(p=>!here.includes(p))];
  const head=node('div',null,'ip-head'),title=node('div'),close=node('button','×','ip-close');
  title.append(node('small',place?'At '+place[1]:'Portfolio island'),node('b',island.name));close.setAttribute('aria-label','Close project list');close.onclick=hideIslandPanel;
  head.append(node('i',icons[island.kind]||'✤'),title,close);
  const list=node('ol',null,'ip-list'),items=[],cards=[];
  function hot(n,on){items[n]?.classList.toggle('hot',on);cards[n]?.classList.toggle('hot',on);if(on&&cards[n])cards[n].scrollIntoView({block:'nearest',behavior:'smooth'});}
  const grid=node('div',null,'ig-grid'+(ps.length<3?' few':''));
  ps.forEach((p,n)=>{const c=node('button',null,'ig-card'+(here.includes(p)?' ip-here':'')),src=thumbOf(p),k=(p.media||[]).length,fig=node('span',null,'ig-img');
    c.style.setProperty('--d',(n*45)+'ms');
    if(src){const im=new Image();im.src=src;im.alt='';im.loading='lazy';fig.append(im);}else fig.append(node('b',icons[island.kind]||'✤'));
    if(k>1)fig.append(node('em',k+' photos'));
    const cap=node('span',null,'ig-cap');cap.append(node('i',String(n+1).padStart(2,'0')),node('strong',p.title));c.append(fig,cap);
    c.setAttribute('aria-label','Open '+p.title);c.onmouseenter=c.onfocus=()=>hot(n,true);c.onmouseleave=c.onblur=()=>hot(n,false);
    c.onclick=()=>showProject(p,island.id,land,true);grid.append(c);cards.push(c);});
  ps.forEach((p,n)=>{const li=node('li'),b=node('button',null,'ip-item'+(here.includes(p)?' ip-here':'')),src=thumbOf(p);
    b.append(node('span',String(n+1).padStart(2,'0'),'ip-n'));
    if(src){const im=new Image();im.src=src;im.alt='';im.loading='lazy';im.className='ip-thumb';b.append(im);}
    const t=node('span',null,'ip-t');t.append(node('span',p.title));const k=(p.media||[]).length;if(k)t.append(node('small',k+(k>1?' photos':' photo')));
    b.append(t,node('span','↗','ip-go'));
    b.onmouseenter=b.onfocus=()=>hot(n,true);b.onmouseleave=b.onblur=()=>hot(n,false);
    b.onclick=()=>showProject(p,island.id,land,true);li.append(b);list.append(li);items.push(b);});
  panel.replaceChildren(head,node('p',ps.length?ps.length+(ps.length>1?' projects':' project')+' · click a name to open its photos':'Projects coming soon.','ip-count'),list);
  panel.dataset.island=island.id;panel.hidden=false;requestAnimationFrame(()=>panel.classList.add('open'));
  if(ps.length){const h=node('div',null,'ig-head');h.append(node('small',place?'At '+place[1]:'Portfolio island'),node('b',island.name+' · '+ps.length+(ps.length>1?' projects':' project')));
    igrid.replaceChildren(h,grid);igrid.classList.remove('open');igrid.hidden=false;requestAnimationFrame(()=>requestAnimationFrame(()=>igrid.classList.add('open')));}
  else{igrid.classList.remove('open');igrid.hidden=true;}
}
/* ---------- CV / resume ---------- */
const cvDialog=id('cvDialog');
const CVDOCS={cv:{pdf:'assets/Tamim-Iqbal-CV.pdf',name:'Tamim-Iqbal-CV.pdf',pre:'cv'},cover:{pdf:'assets/Tamim-Iqbal-Cover-Letter.pdf',name:'Tamim-Iqbal-Cover-Letter.pdf',pre:'cl'}};
let cvPagesInfo=null;
async function showDoc(k){const d=CVDOCS[k],box=id('cvPages'),dl=id('cvDl');
  cvDialog.querySelectorAll('[data-doc]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.doc===k)));
  dl.href=d.pdf;dl.setAttribute('download',d.name);dl.textContent=k==='cv'?'Download CV ↓':'Download letter ↓';
  if(!cvPagesInfo){try{cvPagesInfo=await (await fetch('assets/cv/pages.json?v=4')).json();}catch(e){cvPagesInfo={};}}
  const n=cvPagesInfo[k]||0;box.replaceChildren();box.scrollTop=0;
  if(!n&&k==='cover'){box.append(node('p','Cover letter coming soon.','pcount'));dl.hidden=true;return;}dl.hidden=false;
  if(!n){const f=document.createElement('iframe');f.title='Tamim Iqbal '+k;f.src=k==='cv'?'cv.html':d.pdf;box.append(f);return;}
  for(let i=1;i<=n;i++){const im=new Image();im.src='assets/cv/'+d.pre+'-'+i+'.webp?v='+(cvPagesInfo.v||1);im.alt=(k==='cv'?'CV':'Cover letter')+' page '+i;im.loading=i>1?'lazy':'eager';box.append(im);}}
function openCV(k){if(!cvDialog)return;showDoc(typeof k==='string'?k:'cv');if(!cvDialog.open)cvDialog.showModal();}
if(cvDialog){id('cvBtn').onclick=()=>openCV('cv');id('cvClose').onclick=()=>cvDialog.close();
  cvDialog.querySelectorAll('[data-doc]').forEach(b=>b.onclick=()=>showDoc(b.dataset.doc));
  cvDialog.addEventListener('click',e=>{if(e.target===cvDialog)cvDialog.close();});}
