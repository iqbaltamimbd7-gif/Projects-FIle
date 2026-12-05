(()=>{
  'use strict';

  const languages={
    en:{name:'English',short:'EN',locale:'en-MY'},
    bn:{name:'বাংলা',short:'বাংলা',locale:'bn-BD'},
    ms:{name:'Bahasa Melayu',short:'BM',locale:'ms-MY'}
  };
  const key='sayma.language';
  const strings=window.SAYMA_STRINGS||{};
  const sourceTexts=new WeakMap();
  const sourceAttributes=new WeakMap();
  const attributes=['placeholder','aria-label','title','alt'];
  const ignore='[data-l10n-ignore],script,style,code,pre,canvas';
  const normalize=text=>text.trim().replace(/\s+/g,' ').toLowerCase();
  let language='en';
  try{
    const saved=localStorage.getItem(key);
    if(Object.hasOwn(languages,saved))language=saved;
  }catch(_){}

  const formats=[
    [/^Page (\d+) of (\d+)$/i,'page {page} of {total}',['page','total']],
    [/^Assigned site: ([\s\S]+)$/i,'assigned site: {site}',['site']],
    [/^Uploaded (.+)$/i,'uploaded {date}',['date']],
    [/^Submitted (.+)$/i,'submitted {date}',['date']],
    [/^(RHB|CIMB) Bank (request|account)$/i,match=>'{bank} bank '+match[2].toLowerCase(),['bank']]
  ];
  function lookup(key){
    return Object.hasOwn(strings,key)?strings[key][language==='bn'?0:1]:null;
  }

  function translate(value){
    const original=String(value??'');
    if(language==='en'||!original.trim())return original;
    const direct=lookup(normalize(original));
    if(direct)return original.replace(/\S[\s\S]*\S|\S/,()=>direct);
    const counted=original.trim().match(/^(\d+) (payslips? available|payment records?|records?|documents?|letters?|workforce profiles|pending registrations?)$/i);
    if(counted){
      const label=lookup(normalize(counted[2]));
      if(label)return counted[1]+' '+label;
    }
    for(const [pattern,key,fields] of formats){
      const match=original.trim().match(pattern);
      if(!match)continue;
      const text=lookup(typeof key==='function'?key(match):key);
      if(text)return text.replace(/\{(\w+)\}/g,(_,field)=>match[fields.indexOf(field)+1]);
    }
    return original;
  }
  function translateText(node){
    const parent=node.parentElement;
    if(!parent||parent.closest(ignore)||parent.tagName==='TEXTAREA')return;
    const prior=sourceTexts.get(node);
    const source=prior&&node.nodeValue===prior.output?prior.source:node.nodeValue;
    const output=translate(source);
    if(node.nodeValue===output)return;
    if(parent.tagName==='OPTION'&&!parent.hasAttribute('value'))parent.value=parent.textContent;
    sourceTexts.set(node,{source,output});
    node.nodeValue=output;
  }
  function translateAttributes(el){
    if(el.closest(ignore))return;
    let tracked=sourceAttributes.get(el);
    for(const attribute of attributes){
      const value=el.getAttribute(attribute);
      if(value===null)continue;
      const previous=tracked?.get(attribute);
      const source=previous&&value===previous.output?previous.source:value;
      const output=translate(source);
      if(value===output)continue;
      if(!tracked){tracked=new Map();sourceAttributes.set(el,tracked);}
      tracked.set(attribute,{source,output});
      el.setAttribute(attribute,output);
    }
  }
  function applyLocale(root){
    if(root.nodeType===Node.TEXT_NODE){translateText(root);return;}
    if(root.nodeType!==Node.ELEMENT_NODE||root.closest(ignore))return;
    translateAttributes(root);
    root.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(translateAttributes);
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    while(walker.nextNode())translateText(walker.currentNode);
  }
  function flagIcon(code){
    const flag=document.createElement('span');
    flag.className='sayma-language-flag';
    flag.setAttribute('aria-hidden','true');
    flag.innerHTML=flagArt[code];
    return flag;
  }
  const flagArt={
    bn:'<svg viewBox="0 0 20 12"><path fill="#006A4E" d="M0 0h20v12H0z"/><circle cx="9" cy="6" r="4" fill="#F42A41"/></svg>',
    en:'<svg viewBox="0 0 19 13"><path fill="#fff" d="M0 0h19v13H0z"/><path stroke="#B31942" d="M0 .5h19M0 2.5h19M0 4.5h19M0 6.5h19M0 8.5h19M0 10.5h19M0 12.5h19"/><path fill="#3C3B6E" d="M0 0h7.6v7H0z"/><path stroke="#fff" stroke-width=".42" stroke-dasharray=".42 .8" d="M.5 1h7m-7 1.3h7m-7 1.3h7m-7 1.3h7m-7 1.3h7"/></svg>',
    ms:'<svg viewBox="0 0 28 14"><path fill="#fff" d="M0 0h28v14H0z"/><path stroke="#C8102E" d="M0 .5h28M0 2.5h28M0 4.5h28M0 6.5h28M0 8.5h28M0 10.5h28M0 12.5h28"/><path fill="#010066" d="M0 0h14v8H0z"/><circle cx="5.4" cy="4" r="2.7" fill="#FFCC00"/><circle cx="6.3" cy="3.75" r="2.25" fill="#010066"/><path fill="#FFCC00" d="m10 1.6.35 1.4 1-.96-.44 1.33 1.38-.24-1.14.78 1.25.62-1.38-.09.6 1.27-1.1-.86-.22 1.38-.51-1.3-.93 1.01.4-1.36-1.38.23 1.18-.76-1.3-.55 1.38.02-.65-1.22 1.15.79z"/></svg>'
  };

  function addPicker(host){
    const details=document.createElement('details');
    details.className='sayma-language';
    const summary=document.createElement('summary');
    const list=document.createElement('div');
    list.className='sayma-language-options';
    const buttons={};
    for(const [code,item] of Object.entries(languages)){
      const button=document.createElement('button');
      button.type='button';
      button.lang=code;
      button.append(flagIcon(code),document.createTextNode(item.name));
      button.addEventListener('click',()=>{
        language=code;
        try{localStorage.setItem(key,language);}catch(_){}
        document.documentElement.lang=language;
        updatePicker();
        details.open=false;
        summary.focus();
        applyLocale(document.documentElement);
      });
      buttons[code]=button;
      list.append(button);
    }
    function updatePicker(){
      const current=languages[language];
      summary.replaceChildren(flagIcon(language),document.createTextNode(current.short));
      summary.setAttribute('aria-label',translate('Language')+' · '+current.name);
      for(const [code,button] of Object.entries(buttons)){
        button.setAttribute('aria-pressed',String(code===language));
      }
    }
    host.setAttribute('data-l10n-ignore','');
    details.append(summary,list);
    host.append(details);
    updatePicker();
  }

  window.SaymaLanguage={
    translate,
    sourceText(element){
      const node=element.firstChild;
      const prior=sourceTexts.get(node);
      return prior&&node.nodeValue===prior.output?prior.source:element.textContent;
    },
    get locale(){return languages[language].locale;}
  };
  document.documentElement.lang=language;
  document.querySelectorAll('[data-language-picker]').forEach(addPicker);
  if(language!=='en')applyLocale(document.documentElement);
  for(const name of ['alert','confirm']){
    const original=window[name];
    if(typeof original==='function')window[name]=message=>original.call(window,translate(message));
  }

  const pending=new Set();
  let scheduled=false;
  const observer=new MutationObserver(records=>{
    if(language==='en')return;
    for(const record of records){
      if(record.type==='childList')record.addedNodes.forEach(node=>pending.add(node));
      else pending.add(record.target);
    }
    if(scheduled||!pending.size)return;
    scheduled=true;
    requestAnimationFrame(()=>{
      scheduled=false;
      for(const node of pending){if(node.isConnected)applyLocale(node);}
      pending.clear();
    });
  });
  observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
})();
