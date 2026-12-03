/* Local, reversible FR/EN interface translation; no remote translation requests. */
(() => {
  'use strict';
  const dictionary=window.AtelierEnglish||{};
  const storageKey='atelier.language';
  const upper=new Map(Object.entries(dictionary).map(([fr,en])=>[fr.toLocaleUpperCase('fr'),en.toLocaleUpperCase('en')]));
  const reverse=new Map(Object.entries(dictionary).map(([fr,en])=>[en,fr]));
  const reverseUpper=new Map([...upper].map(([fr,en])=>[en,fr]));
  let language='fr';
  try { if(localStorage.getItem(storageKey)==='en')language='en'; } catch (_) { /* private browsing */ }
  function t(value,lang=language) {
    if(typeof value!=='string'||lang!=='en')return value;
    if(Object.hasOwn(dictionary,value))return dictionary[value];
    if(upper.has(value))return upper.get(value);
    let m;
    if((m=value.match(/^(.+), votre sélection se prépare\.$/)))return `${m[1]}, your selection is being prepared.`;
    if((m=value.match(/^(.+), voici les parfums qui vous ressemblent\.$/)))return `${m[1]}, here are the fragrances selected for your project.`;
    if((m=value.match(/^Merci (.+) !$/)))return `Thank you ${m[1]}!`;
    if(value.includes(' · ')&&value.split(' · ').every(part=>dictionary[part]||upper.has(part)))return value.split(' · ').map(part=>t(part,lang)).join(' · ');
    if((m=value.match(/^Écran (\d+) · (.+)$/)))return `Screen ${m[1]} · ${t(m[2],lang)}`;
    if((m=value.match(/^Merci(, .+?)?, je garde votre idée en tête\. Explorons maintenant l’univers que vous imaginez\.$/)))return `Thank you${m[1]||''}, I’ll keep your idea in mind. Let’s explore the world you imagine.`;
    if((m=value.match(/^Pas de souci(, .+?)?, vous n’avez pas besoin d’avoir une idée précise\. Commençons par une inspiration : si votre création évoquait une saison, laquelle choisiriez-vous \?$/)))return `No worries${m[1]||''}, you don’t need a fully formed idea. Let’s start with some inspiration: if your creation evoked a season, which would you choose?`;
    if((m=value.match(/^(Écouter : |Monter |Descendre )(.+)$/)))return ({'Écouter : ':'Listen: ','Monter ':'Move up: ','Descendre ':'Move down: '}[m[1]])+t(m[2],lang);
    if((m=value.match(/^(\d+) sur 100$/)))return `${m[1]} out of 100`;
    if((m=value.match(/^(\d+) \/ 2 000 caractères · Cette phrase sera envoyée telle quelle à l’API après confirmation\.$/)))return `${m[1]} / 2,000 characters · This exact sentence will be sent to the API after confirmation.`;
    if((m=value.match(/^L’API de recommandations a répondu (\d+)\.$/)))return `The recommendation API returned ${m[1]}.`;
    if((m=value.match(/^(\d+)\. (.+)$/))&&dictionary[m[2]])return `${m[1]}. ${t(m[2],lang)}`;
    return value;
  }
  function brief(value) {
    if(language!=='en')return value;
    const choices=['Domaine','Produit','Saisons','Évocations sonores','Podium d’inspiration','Moments','Public visé','Positionnement','Marché','Quantité annuelle de produits finis'];
    return value.split('\n').map(line=>{
      const index=line.indexOf(' : ');if(index<0)return t(line);
      const label=line.slice(0,index),content=line.slice(index+3);
      const heading=label.includes(' → ')?label.split(' → ').map(x=>t(x)).join(' → '):t(label);
      const text=choices.includes(label)?content.split(/(, | ; )/).map(x=>t(x)).join(''):content==='À définir'?t(content):content;
      return heading+' : '+text;
    }).join('\n');
  }
  const api={t,brief,get language(){return language;},setLanguage};
  window.AtelierI18n=api;
  if(typeof document==='undefined')return;
  const originals=new WeakMap();
  // Never translate customer text, saved briefs, catalogue entries or reference names.
  const excluded='script,style,textarea,pre,[translate="no"],[contenteditable],[data-first-name],.msg--user,.msg--atelier .msg-body,.project-name,.history-name,.pchoice-name,.account-name,.account-company,.contact-name,#sales-who,.story-entries,.tell-mirror,.tell-flyer,.blend-title,.sidebar-conversation-title,.sensory-order-recap dd,.brief-fields dd';
  const attributes=['placeholder','aria-label','title','aria-valuetext'];
  let observer,control;
  function protectedElement(el){return !el||Boolean(el.closest(excluded));}
  function updateText(node) {
    if(protectedElement(node.parentElement))return;
    const raw=node.nodeValue,trimmed=raw.trim();
    if(!trimmed)return;
    let saved=originals.get(node);
    // App code may replace a text node's contents: treat that as a new source.
    if(!saved||raw!==saved.rendered){
      const source=reverse.get(trimmed)||reverseUpper.get(trimmed)||trimmed;
      saved={source:raw.replace(trimmed,()=>source)};
    }
    const source=saved.source,part=source.trim();
    const translated=t(part);
    const rendered=source.replace(part,()=>translated);
    saved.rendered=rendered;originals.set(node,saved);
    if(raw!==rendered)node.nodeValue=rendered;
  }
  function updateElement(el) {
    if(protectedElement(el.matches('input,textarea')?el.parentElement:el))return;
    for(const attr of attributes){
      if(!el.hasAttribute(attr))continue;
      let all=originals.get(el);if(!all){all={};originals.set(el,all);}
      const current=el.getAttribute(attr);let saved=all[attr];
      if(!saved||current!==saved.rendered)saved={source:current};
      saved.rendered=t(saved.source);all[attr]=saved;
      if(current!==saved.rendered)el.setAttribute(attr,saved.rendered);
    }
  }
  function translate(root) {
    if(root.nodeType===3){updateText(root);return;}
    if(root.nodeType!==1)return;
    updateElement(root);
    if(protectedElement(root))return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
    let node;while((node=walker.nextNode())){
      if(node.nodeType===3)updateText(node);else updateElement(node);
    }
  }
  function paintControl(){
    if(!control)return;
    control.setAttribute('aria-label',language==='fr'?'Langue du site':'Website language');
    for(const button of control.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.lang===language));
  }
  function setLanguage(next) {
    if(!['fr','en'].includes(next))return;
    language=next;
    try { localStorage.setItem(storageKey,next); } catch (_) { /* storage unavailable */ }
    document.documentElement.lang=next;
    observer?.disconnect();translate(document.body);paintControl();
    window.dispatchEvent(new CustomEvent('atelier:languagechange',{detail:{language:next}}));
    translate(document.body);observe();
  }
  function observe(){observer?.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});}
  function start(){
    const header=document.querySelector('.site-header');
    control=document.createElement('div');control.className='language-switch';control.setAttribute('role','group');control.setAttribute('translate','no');
    for(const code of ['fr','en']){const button=document.createElement('button');button.type='button';button.lang=code;button.textContent=code.toUpperCase();button.setAttribute('aria-label',code==='fr'?'Français':'English');button.addEventListener('click',()=>setLanguage(code));control.append(button);}
    if(header)header.insertBefore(control,header.querySelector('.site-nav'));else{control.classList.add('language-switch--floating');document.body.append(control);}
    document.documentElement.lang=language;translate(document.body);paintControl();
    observer=new MutationObserver(records=>{
      observer.disconnect();
      for(const record of records){
        if(record.type==='childList')for(const node of record.addedNodes)translate(node);
        else if(record.type==='characterData')updateText(record.target);
        else updateElement(record.target);
      }
      observe();
    });observe();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
