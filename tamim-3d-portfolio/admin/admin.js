'use strict';
const el=id=>document.getElementById(id);
const names={islands:'Island',roads:'Road / bridge',projects:'Project'};
const designs={web:'Web courtyard',graphics:'Malaysian shophouses',print:'Print workshop',photo:'Photography pavilion',packaging:'Packaging studio'};
const places={'':'Whole island',sayma:'Sayma Builders',bella:'Bella Cucina',seo:'Search Studio',market:'Market Square',transit:'Transit Park',oldtown:'Old Town'};
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data,token='',kind='islands',selected=null,saving=false;
function msg(s){el('status').textContent=s;}
async function api(action,body){
  const res=await fetch('api.php?action='+action,{cache:'no-store',method:body?'POST':'GET',body,headers:body?{'X-Court-Token':token}:{}});
  const obj=await res.json().catch(()=>({error:'The server could not process this request. Check PHP and the upload limits.'}));
  if(!res.ok||obj.error)throw Error(obj.error||'Request failed.');return obj;
}
async function init(){
  el('retry').hidden=true;
  try{const s=await api('session');token=s.token;el('login').hidden=s.authenticated;el('desk').hidden=!s.authenticated;el('logout').hidden=!!s.directory_login;
    if(s.authenticated)await refresh();else msg('');
  }catch(e){msg(e.message);el('retry').hidden=false;}
}
async function refresh(){data=await api('data');render();msg('');}
el('retry').onclick=init;
el('loginForm').onsubmit=async e=>{e.preventDefault();try{await api('login',new FormData(e.target));e.target.reset();await init();}catch(err){msg(err.message);}};
el('logout').onclick=async()=>{try{await api('logout',new FormData());data=null;el('rows').replaceChildren();el('editor').replaceChildren();await init();}catch(e){msg(e.message);}};
el('tabs').onclick=e=>{const k=e.target.dataset.kind;if(k&&!saving){kind=k;selected=null;render();msg('');}};
el('new').onclick=()=>{if(!data||saving)return;selected=null;render();el('editor').querySelector('input,select')?.focus();msg('');};
const options=(rows,v)=>rows.map(([id,label])=>'<option value="'+escapeHtml(id)+'" '+(String(id)===String(v)?'selected':'')+'>'+escapeHtml(label)+'</option>').join('');
const field=(title,name,value,extra='')=>'<label>'+escapeHtml(title)+'<input name="'+name+'" value="'+escapeHtml(value)+'" '+extra+'></label>';
const select=(title,name,opts)=>'<label>'+escapeHtml(title)+'<select name="'+name+'" required>'+opts+'</select></label>';
const islandName=id=>data.islands.find(i=>Number(i.id)===Number(id))?.name||'';
function newPosition(){
  if(!data.islands.length)return [0,0];
  for(let ring=1;ring<40;ring++)for(let i=0;i<8*ring;i++){
    const angle=i*2*Math.PI/(8*ring);const x=Math.round(Math.cos(angle)*ring*42),y=Math.round(Math.sin(angle)*ring*33);
    if(data.islands.every(p=>Math.hypot((p.x-x)/1.5,p.y-y)>28))return [x,y];
  }return [0,0];
}
function render(){
  if(!data)return;
  for(const b of el('tabs').children)b.setAttribute('aria-pressed',b.dataset.kind===kind);
  const list=data[kind];el('listTitle').textContent={islands:'Islands',roads:'Connections',projects:'Projects'}[kind]+' · '+list.length;
  el('rows').replaceChildren(...list.map(r=>{const b=document.createElement('button');b.textContent=r.name||r.title;b.setAttribute('aria-pressed',Number(r.id)===selected);const note=document.createElement('small');note.textContent=kind==='roads'?islandName(r.start_id)+' → '+islandName(r.end_id):kind==='projects'?islandName(r.island_id):designs[r.kind];b.append(note);b.onclick=()=>{if(!saving){selected=Number(r.id);render();msg('');}};return b;}));
  const row=list.find(r=>Number(r.id)===selected)||{},islandOpts=data.islands.map(i=>[i.id,i.name]);let fields='';
  if(kind==='islands'){
    const [x,y]=newPosition();fields=field('Island name','name',row.name,'maxlength="90" required')+select('Island design','kind',options(Object.entries(designs),row.kind||'graphics'))+
      '<div class="pair">'+field('Map X · right','x',row.x??x,'type="number" min="-2000" max="2000" step=".01" required')+field('Map Y · down','y',row.y??y,'type="number" min="-2000" max="2000" step=".01" required')+'</div>'+
      field('Island size','scale',row.scale??1.4,'type="number" min=".65" max="3" step=".01" required')+'<p class="help">New islands start in open water. Adjust their position or size to change the map.</p>';
  }else if(kind==='roads'){
    if(islandOpts.length<2){el('editor').textContent='Add at least two islands to connect them.';return;}
    fields=field('Name painted on the road','name',row.name,'maxlength="90" required')+select('From island','start_id',options(islandOpts,row.start_id??islandOpts[0][0]))+select('To island','end_id',options(islandOpts,row.end_id??islandOpts[1][0]));
  }else{
    if(!islandOpts.length){el('editor').textContent='Add an island before adding a project.';return;}
    fields=field('Project name','title',row.title,'maxlength="120" required')+select('Island','island_id',options(islandOpts,row.island_id))+'<label id="placeLabel">Building<select name="landmark">'+options(Object.entries(places),row.landmark)+'</select></label><label>Description<textarea name="description" rows="4" maxlength="12000">'+escapeHtml(row.description)+'</textarea></label>'+field('Project link (optional)','link',row.link,'type="url" maxlength="2048" placeholder="https://"')+'<label>Upload artwork<input name="images[]" type="file" accept="image/jpeg,image/png,image/webp" multiple><small>JPEG, PNG or WebP. Up to 8 images per save, 5 MB each.</small></label>'+
      (row.media||[]).map(m=>'<label class="media-item"><input type="checkbox" name="remove_media[]" value="'+Number(m.id)+'"><img alt="" src="../'+escapeHtml(m.src)+'">Remove this image</label>').join('');
  }
  el('editor').innerHTML='<h2>'+(row.id?'Edit ':'Add ')+names[kind].toLowerCase()+'</h2><form id="record">'+fields+field('Budget · '+data.settings.budget_currency+' (admin only)','budget',row.budget,'type="number" min="0" max="999999999999.99" step=".01" placeholder="Optional"')+'<div class="actions"><button>Save '+names[kind].toLowerCase()+'</button>'+(row.id?'<button type="button" class="danger" id="remove">Delete</button>':'')+'</div></form>';
  const f=el('record');
  if(kind==='projects'){const place=()=>{const show=data.islands.find(i=>String(i.id)===f.elements.island_id.value)?.kind==='web';el('placeLabel').hidden=!show;if(!show)f.elements.landmark.value='';};f.elements.island_id.onchange=place;place();}
  f.onsubmit=e=>{e.preventDefault();mutate('save',f);};
  if(row.id)el('remove').onclick=()=>{if(confirm('Delete “'+(row.name||row.title)+'”?'))mutate('delete',f);};
}
async function mutate(action,f){
  if(saving)return;saving=true;const values=action==='save'?new FormData(f):new FormData();values.set('entity',kind);if(selected!==null)values.set('id',selected);
  f.querySelectorAll('button').forEach(b=>b.disabled=true);msg('Saving…');
  try{const result=await api(action,values);selected=action==='save'?Number(result.saved):null;await refresh();msg(action==='save'?'Saved. Refresh the public map to see the update.':'Deleted.');}
  catch(err){msg(err.message);}finally{saving=false;f.querySelectorAll('button').forEach(b=>b.disabled=false);}
}
init();
