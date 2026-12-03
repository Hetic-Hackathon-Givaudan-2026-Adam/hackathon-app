/* Local sensory questionnaire. Only confirmed briefs go to the catalogue API. */
window.AtelierSensoryJourney = (() => {
  const M=window.AtelierSensoryModel;
  const sessions=new WeakMap();
  const titles={3:['Racontez-moi','Décrivez-moi votre idée, même si elle est encore floue.'],4:['La saison','Si votre création était une saison, laquelle serait-elle ?'],5:['L’écoute','Écoutons quelques inspirations. Quels sons se rapprochent de l’univers que vous imaginez ?'],6:['Son caractère','Quel caractère imaginez-vous pour votre création ?'],7:['Le podium','Quelles expériences gourmandes vous inspirent le plus ?'],8:['Votre moment cocooning','Dans quels moments imaginez-vous votre création ?'],9:['Pour préparer la suite','Précisons votre projet, puis relisons votre brief.'],10:['La révélation','Votre recommandation, composée pour vous.'],11:['La suite','Préparons la suite de votre projet.'],12:['Merci','Merci !']};
  function node(tag,text,cls) { const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el; }
  function catalogue(tag,text,cls) { const el=node(tag,text,cls);el.setAttribute('translate','no');return el; }
  function button(text,fn,cls='sensory-button') { const el=node('button',text,cls);el.type='button';el.addEventListener('click',fn);return el; }
  // options.page: first screen shown (4 when « Racontez-moi » comes from js/welcome.js),
  // with the story, file name and inspiration image told there
  function start(root,screen,context,onBack,onFinish,options={}) {
    let cache=sessions.get(root);if(!cache){cache=new Map();sessions.set(root,cache);}
    const key=JSON.stringify(context);let session=cache.get(key);if(!session){session={state:M.create(context),image:null};cache.set(key,session);}
    const state=session.state;const first=options.page||3;
    if(options.story!==undefined&&(options.story!==state.story||(options.fileName||'')!==state.fileName)){state.story=options.story;state.fileName=options.fileName||'';M.touch(state);}
    if(options.image!==undefined)session.image=options.image;
    let page=first,controller=null,inspirationURL=session.image,reviewing=false;
    const oldEyebrow=screen.querySelector('.welcome-eyebrow')||root.querySelector('.welcome-eyebrow');
    const title=screen.querySelector('#domains-title')||screen.querySelector('[id$="domains-title"]')||root.querySelector('.welcome-domains-title');
    // The title class is shared with the existing domain/product selector.
    const heading=title||screen.querySelector('h2');
    const savedTitle=heading.innerHTML,savedEyebrow=oldEyebrow?.textContent;
    const panel=node('section',undefined,'sensory-journey');screen.append(panel);root.classList.add('is-sensory');
    const notebook=node('details',undefined,'sensory-notebook');const notebookTitle=node('summary','Mon carnet · réponses conservées');const notebookText=node('pre');notebook.open=window.matchMedia('(min-width: 1000px)').matches;notebook.append(notebookTitle,notebookText);
    const content=node('div',undefined,'sensory-content'),live=node('p','', 'sensory-status');live.setAttribute('role','status');
    const nav=node('nav',undefined,'sensory-nav');nav.setAttribute('aria-label','Navigation du questionnaire');
    // « ← Retour » sits at the top of every screen, where « ← Changer de produit » was
    const back=button('← Retour',()=>{if(page===9&&reviewing){reviewing=false;render(true);}else if(page===first){clearInterval(waitTimer);panel.remove();root.classList.remove('is-sensory');heading.innerHTML=savedTitle;if(oldEyebrow)oldEyebrow.textContent=savedEyebrow;root.querySelector('.welcome-progress')?.setAttribute('aria-valuenow','45');onBack();}else go(page-1);},'products-back sensory-back');
    panel.append(back,content,live,nav); // the « Mon carnet » summary is no longer shown
    const changed=()=>{M.touch(state);notebookText.textContent=M.summary(state);};
    const say=text=>{live.textContent=text;};
    function go(next) { stopSound();clearInterval(waitTimer);controller?.abort();controller=null;page=next;render(true); }
    function input(label,value,onInput,{multiline=false,placeholder='',type='text'}={}) { const wrap=node('label',label,'sensory-field');const field=document.createElement(multiline?'textarea':'input');field.value=value;field.placeholder=placeholder;if(!multiline)field.type=type;if(multiline)field.rows=4;field.maxLength=12000;field.addEventListener('input',()=>{onInput(field.value);changed();});wrap.append(field);return wrap; }
    function help(title,text) { const d=node('details',undefined,'sensory-help');d.append(node('summary',title),node('p',text));return d; }
    function cards(items,selected,choose,{carousel=false}={}) { const grid=node('div',undefined,carousel?'sensory-cards sensory-carousel':'sensory-cards');items.forEach(item=>{const b=button('',()=>choose(item.id),'sensory-card');b.setAttribute('aria-pressed',String(selected.includes(item.id)));if(item.image){const img=node('img');img.src=item.image;img.alt='';img.loading='lazy';b.append(img);}b.append(node('strong',item.name),node('span',item.description));grid.append(b);});return grid; }
    function chips(label,values,current,fn,multiple=false) {const field=node('fieldset',undefined,'sensory-options');field.append(node('legend',label));values.forEach(value=>{const b=button(value,()=>fn(value),'sensory-chip');b.setAttribute('aria-pressed',String(multiple?current.includes(value):current===value));field.append(b);});return field;}
    // render(true): a new screen (reveal, back to the top, focus on the title);
    // render(): the same screen after a choice — no reveal, the scroll and the focus stay
    function render(fresh=false) {
      const top=root.scrollTop,across=content.querySelector('.sensory-carousel')?.scrollLeft||0,buttons=[...content.querySelectorAll('button,input')],focused=buttons.indexOf(document.activeElement);
      content.classList.toggle('is-steady',!fresh);
      content.replaceChildren();nav.replaceChildren();say('');
      if(oldEyebrow)oldEyebrow.textContent=`Écran ${page} · ${titles[page][0]}`;
      heading.textContent=page===4 && options.guided ? M.guidedIntroduction(options.firstName) : titles[page][1];
      const percent=Math.min(100,Math.round(45+(page-3)*55/8));back.hidden=page===12;root.classList.toggle('is-thanks',page===12);
      const progress=root.querySelector('.welcome-progress');progress?.setAttribute('aria-valuenow',String(percent));root.style.setProperty('--sensory-progress',`${percent}%`);
      notebookText.textContent=M.summary(state);
      if(page===3) storyScreen();if(page===4) seasonScreen();if(page===5)soundScreen();if(page===6)characterScreen();if(page===7)podiumScreen();if(page===8)momentScreen();if(page===9)businessScreen();if(page===10)revealScreen();if(page===11)nextScreen();if(page===12)thanksScreen();
      if(page<9)nav.append(button('Continuer →',()=>go(page+1),'sensory-button sensory-primary')); // one action only: Continuer
      nav.hidden=!nav.children.length;
      if(!fresh){root.scrollTop=top;const carousel=content.querySelector('.sensory-carousel');if(carousel)carousel.scrollLeft=across;if(focused>=0)content.querySelectorAll('button,input')[focused]?.focus({preventScroll:true});return;}
      root.scrollTop=0;heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});
    }
    function storyScreen() {
      content.append(input('Votre histoire',state.story,v=>state.story=v,{multiline:true,placeholder:'Votre idée, les senteurs qui vous plaisent, votre marque, ce qui compte pour vous…'}));
      content.append(help('Je ne sais pas trop par où commencer','Vous pouvez parler d’un souvenir, d’un lieu, d’une odeur ou simplement de ce que vous voulez faire ressentir. Vous pourrez compléter votre idée plus tard.'));
      const upload=node('label','Importer un brief · TXT, PDF ou DOCX (10 Mo maximum)','sensory-field');const file=node('input');file.type='file';file.accept='.txt,.pdf,.docx';upload.append(file);
      file.addEventListener('change',async()=>{const f=file.files[0];if(!f)return;if(f.size>10*1024*1024){say('Le fichier dépasse 10 Mo.');return;}say('Lecture du document sur le serveur Atelier…');const rev=state.revision;
        try {
          let data;
          if (window.AtelierAPI) {
            data = await window.AtelierAPI.sensoryBrief(f);
          } else {
            const response = await fetch('/sensory/brief', {
              method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-Filename': encodeURIComponent(f.name) }, body: f,
            });
            data = await response.json();
            if (!response.ok) throw Error(data.detail || 'Lecture impossible.');
          }
          if (page !== 3 || rev !== state.revision) return;
          const box=node('div',undefined,'sensory-review');let text=data.text;box.append(input('Texte extrait · relisez avant de l’utiliser',text,v=>text=v,{multiline:true}),button('Utiliser ce texte',()=>{state.story=text;state.fileName=f.name;changed();render();}));content.append(box);say('Document lu. Son texte ne sera ajouté qu’après votre validation.');
        }catch(e){say(`${e.message} Vous pouvez aussi coller le texte dans « Votre histoire ».`);}});content.append(upload);
      const board=node('label','Ajouter une image d’inspiration (facultatif)','sensory-field'),photo=node('input');photo.type='file';photo.accept='image/*';const preview=node('img',undefined,'sensory-board');preview.alt='Votre image d’inspiration';preview.hidden=!inspirationURL;if(inspirationURL)preview.src=inspirationURL;
      photo.addEventListener('change',()=>{const f=photo.files[0];if(!f)return;if(f.size>10*1024*1024){say('Choisissez une image de moins de 10 Mo.');return;}if(inspirationURL)URL.revokeObjectURL(inspirationURL);inspirationURL=URL.createObjectURL(f);session.image=inspirationURL;preview.src=inspirationURL;preview.hidden=false;});board.append(photo);content.append(board,preview,node('p','L’image reste dans ce navigateur et n’est pas analysée automatiquement. Décrivez ce qu’elle évoque dans votre histoire.','sensory-note'));
    }
    // seasons: several can be chosen, like the moments; Continuer moves on (with none, nothing is assumed)
    function seasonScreen(){content.append(node('p','Choisissez une ou plusieurs saisons, ou aucune pour le moment. Ces photos ne déterminent pas automatiquement une senteur.'));
      content.append(cards(M.seasons,state.seasons,id=>{M.toggle(state,'seasons',id,M.seasons.length);render();}));}
    // screen 5: one card per sound; the play button shows on hover (always on touch),
    // a click on the card selects it (two at most), its border then lights up
    function soundScreen(){content.append(node('p','Choisissez jusqu’à deux sons. Le bouton lecture de chaque carte vous permet de l’écouter.'));const grid=node('div',undefined,'sensory-sounds');
      M.sounds.forEach((s,i)=>{const chosen=state.sounds.includes(s.id),item=node('article',undefined,'sensory-sound'+(chosen?' is-chosen':''));
        const pick=button('',()=>{if(!M.toggle(state,'sounds',s.id,2))say('Vous pouvez choisir deux sons au maximum.');else{changed();render();}},'sensory-sound-pick');pick.setAttribute('aria-pressed',String(chosen));
        pick.append(node('small','N° '+String(i+1).padStart(2,'0'),'sensory-sound-eyebrow'),node('strong',s.name),node('span',s.evocation||s.description,'sensory-sound-text'));
        const listen=button('',()=>play(s.id,say,item),'sensory-play');listen.setAttribute('aria-label','Écouter : '+s.name);
        listen.innerHTML='<svg class="sensory-play-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg><span class="sensory-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
        item.append(pick,listen);grid.append(item);});
      content.append(grid,node('p','Enregistrements sonores · aucune lecture automatique.','sensory-note'));}
    function characterScreen(){content.append(node('p','Déplacez seulement les curseurs qui vous parlent. Un curseur non utilisé reste « À définir ».'));M.axes.forEach(a=>{const group=node('div',undefined,'sensory-axis'),label=node('label',`${a.left} — ${a.right}`),range=node('input');range.type='range';range.min='0';range.max='100';range.value=state.character[a.id]??50;range.setAttribute('aria-label',`${a.left} — ${a.right}`);range.setAttribute('aria-valuetext',state.character[a.id]===null?'À définir':`${range.value} sur 100`);const out=node('output',state.character[a.id]===null?'À définir':`${state.character[a.id]} / 100`);range.addEventListener('input',()=>{state.character[a.id]=Number(range.value);range.setAttribute('aria-valuetext',`${range.value} sur 100`);changed();out.textContent=`${range.value} / 100`;});label.append(range);group.append(label,out,help('Que signifie ce repère ?',a.help));content.append(group);});}
    function podiumScreen(){content.append(node('p','Sélectionnez jusqu’à trois inspirations, dans votre ordre de préférence. Vous pouvez les déplacer ou utiliser les flèches.'));const podium=cards(M.foods,state.podium,id=>{if(!M.toggle(state,'podium',id,3))say('Trois inspirations au maximum.');else render();});podium.classList.add('sensory-podium');content.append(podium);const list=node('ol',undefined,'sensory-ranking');let dragged=null;state.podium.forEach((id,i)=>{const li=node('li',`${i+1}. ${M.find(M.foods,id).name}`);li.draggable=true;li.addEventListener('dragstart',()=>dragged=id);li.addEventListener('dragover',e=>e.preventDefault());li.addEventListener('drop',e=>{e.preventDefault();if(!dragged||dragged===id)return;const from=state.podium.indexOf(dragged),to=state.podium.indexOf(id);state.podium.splice(from,1);state.podium.splice(to,0,dragged);changed();render();});const up=button('↑',()=>{M.move(state,id,-1);render();}),down=button('↓',()=>{M.move(state,id,1);render();});up.disabled=i===0;down.disabled=i===state.podium.length-1;up.setAttribute('aria-label','Monter '+M.find(M.foods,id).name);down.setAttribute('aria-label','Descendre '+M.find(M.foods,id).name);li.append(up,down);list.append(li);});content.append(list);}
    function momentScreen(){content.append(node('p','Choisissez jusqu’à deux moments. Faites défiler les scènes.'));content.append(cards(M.moments,state.moments,id=>{if(!M.toggle(state,'moments',id,2))say('Deux moments au maximum.');else render();},{carousel:true}));}
    function businessScreen(){
      if(reviewing){briefScreen();return;}
      content.append(node('h3','Vos contraintes et exigences'),node('p','Indiquez vos souhaits : leur faisabilité sera vérifiée par un parfumeur.'));
      content.append(chips('Quels critères comptent pour votre projet ?',['Naturel','Vegan','Biodégradable','Aucune exigence','À définir'],state.requirements.split(' · ').filter(Boolean),value=>{
        let next=state.requirements.split(' · ').filter(Boolean);
        if(value==='Aucune exigence'||value==='À définir')next=[value];
        else{next=next.filter(x=>x!=='Aucune exigence'&&x!=='À définir');next=next.includes(value)?next.filter(x=>x!==value):next.concat(value);}
        state.requirements=next.join(' · ');changed();render();
      },true));
      content.append(chips('À qui destinez-vous ce produit ? (deux choix maximum)',['18–30 ans','30–50 ans','50 ans et plus','Tout le monde','À définir'],state.business.target,value=>{const list=state.business.target;if(value==='À définir'){state.business.target=['À définir'];}else {const i=list.indexOf(value);if(i>=0)list.splice(i,1);else{if(list.filter(v=>v!=='À définir').length>=2){say('Deux publics au maximum.');return;}state.business.target=list.filter(v=>v!=='À définir').concat(value);}}changed();render();},true));
      [['positioning','Quel positionnement ?',['Accessible','Milieu de gamme','Haut de gamme','À définir']],['market','Quel marché ?',['France','Europe','Autre marché','À définir']],['production','Quantité annuelle de produits finis ?',['Moins de 1 000 unités','1 000 à 5 000 unités','Plus de 5 000 unités','À définir']]].forEach(([key,label,values])=>content.append(chips(label,values,state.business[key],v=>{state.business[key]=v;changed();render();})));
      content.append(input('Pays ou marché précis (facultatif)',state.business.market,v=>state.business.market=v),input('Lancement envisagé',state.business.launch,v=>state.business.launch=v,{placeholder:'Ex. : septembre 2027, ou à définir'}),input('Senteurs à éviter',state.exclusions,v=>state.exclusions=v,{placeholder:'Ex. : pas de vanille, aucune, ou à définir'}),input('Exigences et contraintes à faire vérifier',state.requirements,v=>state.requirements=v,{multiline:true,placeholder:'Budget, origine des ingrédients, support, contraintes de votre marque…'}));
      content.append(node('p','Aucun goût n’est déduit de l’âge du public. Les quantités concernent le produit fini, pas la quantité de fragrance.','sensory-note'),button('Voir mon brief →',()=>{reviewing=true;render(true);},'sensory-button sensory-primary'));
    }
    // screen 9, second part: the whole journey assembled in one sentence (what the
    // recommendation engine reads); once the client validates it, the brief appears
    function briefScreen(){
      if(oldEyebrow)oldEyebrow.textContent='Écran 9 · Votre projet';
      heading.textContent='Avons-nous bien compris votre projet ?';
      // not rewritten by the client: follows the latest answers
      if(!state.sentenceEdited&&state.sentence!==M.sentence(state))state.sentence=M.sentence(state);
      const locked=M.approved(state);
      content.append(node('p',locked?'Merci ! Voici le récapitulatif de votre parcours.':'Voici votre projet tel que nous l’avons compris, en quelques mots. S’il manque une nuance, ajustez le texte librement, puis validez.'));
      const card=node('figure',undefined,'brief-sentence'+(locked?' is-locked':''));
      const field=node('textarea','', 'brief-quote');field.value=state.sentence;field.rows=3;field.maxLength=2000;field.readOnly=locked;field.setAttribute('aria-label','Votre projet en quelques mots');
      const grow=()=>{field.style.height='auto';field.style.height=field.scrollHeight+'px';};
      const validate=button('Oui, c’est bien ça',()=>{if(field.value.trim().length<3){say('Écrivez au moins quelques mots.');field.focus();return;}state.sentence=field.value.trim();try{M.confirm(state);}catch(error){say(error.message);return;}render();say('C’est noté. Votre brief est prêt.');content.querySelector('.brief-recap')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});},'sensory-button sensory-primary');
      field.addEventListener('input',()=>{state.sentence=field.value;state.sentenceEdited=true;M.touch(state);grow();validate.disabled=field.value.trim().length<3;});
      const foot=node('figcaption',undefined,'brief-sentence-foot');foot.append(node('small','Votre projet, en quelques mots','brief-eyebrow'));
      card.append(field,foot);content.append(card);requestAnimationFrame(grow);
      const actions=node('div',undefined,'brief-actions');
      if(locked)actions.append(button('Modifier le texte',()=>{M.touch(state);render();const f=content.querySelector('.brief-quote');f?.focus({preventScroll:true});f?.setSelectionRange(f.value.length,f.value.length);},'sensory-text-button'));
      else{actions.append(validate);if(state.sentenceEdited)actions.append(button('Revenir au texte d’origine',()=>{state.sentenceEdited=false;state.sentence=M.sentence(state);M.touch(state);render();},'sensory-text-button'));}
      content.append(actions);
      if(!locked)return;
      content.append(recap());
      const cta=node('div',undefined,'brief-cta');
      cta.append(button('Voir ma recommandation →',()=>{failed=null;go(10);},'sensory-button sensory-primary brief-go'),button('Modifier mes réponses',()=>{reviewing=false;render(true);},'sensory-text-button'));
      content.append(cta);
    }
    // the brief: every answer of the journey, in order; unknown answers stay « À définir »
    function recap(){
      const box=node('section',undefined,'brief-recap'),head=node('header',undefined,'brief-recap-head');
      head.append(node('small','Récapitulatif de votre parcours','brief-eyebrow'),node('h3','Votre brief'));
      const list=node('dl',undefined,'brief-list');
      const names=(items,ids)=>ids.map(id=>M.find(items,id)?.name).filter(Boolean).join(', ');
      const row=(label,value,wide=false)=>{const item=node('div',undefined,'brief-item'+(wide?' is-wide':'')),text=typeof value==='string'?value.trim():value;item.append(node('dt',label));const dd=node('dd');if(text instanceof Node)dd.append(text);else{dd.textContent=text||'À définir';if(['Votre histoire','À éviter','Exigences à vérifier'].includes(label))dd.setAttribute('translate','no');if(!text)dd.className='is-unknown';}item.append(dd);list.append(item);};
      const ctx=state.context;
      row('Projet',[ctx.category,ctx.domain].filter(Boolean).join(' · '));
      row('Votre histoire',state.story,true);
      row('Saisons',names(M.seasons,state.seasons));
      row('Évocations sonores',names(M.sounds,state.sounds));
      const known=M.axes.filter(a=>state.character[a.id]!==null);
      if(known.length){const scales=node('div',undefined,'brief-scales');known.forEach(a=>{const s=node('div',undefined,'brief-scale');const track=node('span',undefined,'brief-track');track.style.setProperty('--at',`${state.character[a.id]}%`);track.setAttribute('aria-label',`${a.left} — ${a.right} : ${state.character[a.id]} sur 100`);track.setAttribute('role','img');s.append(node('span',a.left),track,node('span',a.right));scales.append(s);});row('Caractère',scales,true);}
      else row('Caractère','');
      row('Podium gourmand',state.podium.map((id,i)=>`${i+1}. ${M.find(M.foods,id)?.name}`).join('   '));
      row('Moments',names(M.moments,state.moments));
      row('Public visé',state.business.target.join(', '));
      row('Positionnement',state.business.positioning);
      row('Marché',state.business.market);
      row('Quantité annuelle',state.business.production);
      row('Lancement envisagé',state.business.launch);
      row('À éviter',state.exclusions);
      row('Exigences à vérifier',state.requirements,true);
      box.append(head,list,node('p','Les images et les sons sont des inspirations. Compatibilité, formulation et disponibilité restent à vérifier avec un parfumeur.','sensory-note'));
      return box;
    }
    // screen 10: the recommendation engine (POST /recommend through server.py) reads the validated sentence
    let failed=null,waitTimer=null;
    async function retrieve(){
      if(controller)return;
      const active=new AbortController();controller=active;failed=null;const revision=state.revision;
      // a little longer than server.py (300 s), so its own message arrives first
      const timer=setTimeout(()=>active.abort(),330000);
      try{
        if (window.AtelierConfig?.publicDeployment && window.AtelierConfig.sensoryChatUrl) {
          const turn = await window.AtelierAPI.sensoryChat(M.payload(state), active.signal);
          if (controller !== active || revision !== state.revision) return;
          const items = (Array.isArray(turn.blends) ? turn.blends : []).slice(0, 3).map(ref => ({
            ...ref,
            top: [].concat(ref.top || []), heart: [].concat(ref.heart || []), base: [].concat(ref.base || []),
          }));
          state.references = M.references(state, items);
          state.recommendation = { answer: turn.message || '', removed: items.length - state.references.length };
          return;
        }
        const data=await window.AtelierRecommendationAPI.recommendRaw(state,new URL('/sensory',location.origin).href,active.signal);
        if(controller!==active||revision!==state.revision)return;
        const items=(Array.isArray(data.recommendations)?data.recommendations:[]).map((r,i)=>({id:String(r.name||i),name:String(r.name||`Piste ${i+1}`),description:r.description||'',family:r.family||'',character:r.character||[],seasons:r.seasons||[],times:r.times_of_day||[],top:r.top_notes||[],heart:r.heart_notes||[],base:r.base_notes||[]}));
        const kept=M.references(state,items);
        state.references=kept;state.recommendation={answer:String(data.answer||''),criteria:data.criteria||{},removed:items.length-kept.length};
      }catch(e){if(controller===active)failed=e.name==='AbortError'?'Le moteur n’a pas répondu dans le délai prévu. Votre brief est conservé : vous pouvez réessayer.':e.message;}
      finally{clearTimeout(timer);if(controller===active){controller=null;if(page===10)render(true);}}
    }
    const plain=text=>String(text||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
    // the engine's answer: an introduction, then « 1. **Name** : why »; each « why » goes on its card
    function readAnswer(text){
      const clean=t=>t.replace(/\*\*/g,'').replace(/\s+/g,' ').trim();
      const parts=('\n'+text).split(/\n\s*\d+[.)]\s+/);const intro=clean(parts.shift()||'').replace(/\s*:$/,'.');const why={};
      parts.forEach(part=>{const m=part.match(/^\*\*(.+?)\*\*\s*[:–-]?\s*([\s\S]*)$/);if(m)why[plain(m[1])]=clean(m[2]);});
      return {intro:Object.keys(why).length?intro:clean(text),why};
    }
    // the client's first name (Supabase profile); none in the preview, nor the « Client » placeholder
    const clientName=()=>{const n=window.AtelierSession?.get?.()?.firstName;return n&&n!=='Client'?n:'';};
    function revealScreen(){
      clearInterval(waitTimer);
      if(!M.approved(state)){content.append(node('p','Validez d’abord votre projet à l’étape précédente.'),button('Revenir à mon brief',()=>{reviewing=true;go(9);},'sensory-button sensory-primary'));return;}
      if(state.recommendation){results();return;}
      if(failed&&!controller){content.append(node('p',failed,'reveal-error'));const a=node('div',undefined,'brief-actions');a.append(button('Réessayer',()=>{retrieve();render(true);},'sensory-button sensory-primary'),button('Modifier mon projet',()=>{reviewing=true;go(9);},'sensory-text-button'));content.append(a);return;}
      if(!controller)retrieve();
      heading.textContent=clientName()?`${clientName()}, votre sélection se prépare.`:'Votre sélection se prépare.';
      const wait=node('div',undefined,'reveal-wait');wait.setAttribute('role','status');
      const orb=node('div',undefined,'reveal-orb');orb.setAttribute('aria-hidden','true');orb.append(node('i'),node('i'),node('i'),node('b'));
      const lines=['Nous relisons votre projet…','Nous retrouvons vos saisons, vos moments et votre caractère…','Nous parcourons le catalogue de parfums…','Nous comparons les notes de tête, de cœur et de fond…','Nous composons votre recommandation…'];
      const line=node('p',lines[0],'reveal-wait-line'),clock=node('span','0 s','reveal-clock');
      wait.append(orb,line,node('p','Cela peut prendre quelques minutes. Vous pouvez rester sur cette page.','reveal-wait-note'),clock);
      const quote=node('blockquote',M.query(state),'reveal-quote');quote.setAttribute('translate','no');
      content.append(wait,quote);
      const started=Date.now();let n=0;
      waitTimer=setInterval(()=>{if(!wait.isConnected){clearInterval(waitTimer);return;}const s=Math.round((Date.now()-started)/1000);clock.textContent=s<60?`${s} s`:`${Math.floor(s/60)} min ${String(s%60).padStart(2,'0')} s`;if(s>0&&s%7===0&&n<lines.length-1){line.classList.remove('is-in');void line.offsetWidth;line.textContent=lines[++n];line.classList.add('is-in');}},1000);
    }
    function results(){
      const {answer,removed}=state.recommendation,told=readAnswer(answer);
      heading.textContent=clientName()?`${clientName()}, voici les parfums qui vous ressemblent.`:'Voici les parfums qui vous ressemblent.';
      if(!state.references.length){content.append(node('p',removed?'Les parfums proposés contenaient une senteur que vous souhaitez éviter : ils ont été écartés. Modifiez votre projet pour relancer la recherche.':'Aucun parfum n’a été proposé pour ce projet. Précisez-le, puis relancez la recherche.','reveal-error'));}
      const grid=node('div',undefined,'reveal-cards');
      state.references.forEach((ref,i)=>{
        const card=node('article',undefined,'reveal-card'+(i===0?' is-first':''));card.style.setProperty('--i',i);
        const id=ref.id,kept=state.selected.includes(id);if(kept)card.classList.add('is-kept');
        const text=node('div',undefined,'reveal-card-text');
        text.append(node('small',`N° ${String(i+1).padStart(2,'0')}${ref.family?' · '+ref.family:''}`,'reveal-card-eyebrow'),catalogue('h3',ref.name));
        const why=told.why[plain(ref.name)];if(why){text.append(node('small','Pourquoi cette piste','reveal-label'),catalogue('p',why,'reveal-why'));}
        else if(ref.description){const d=catalogue('p',ref.description,'reveal-why');d.lang='en';text.append(d);} // only when the engine gave no reason
        const pyramid=node('dl',undefined,'reveal-pyramid');[['Tête',ref.top],['Cœur',ref.heart],['Fond',ref.base]].forEach(([label,notes])=>{if(!notes?.length)return;const tier=node('div',undefined,'reveal-tier');const dd=catalogue('dd',notes.join(' · '));dd.lang='en';tier.append(node('dt',label),dd);pyramid.append(tier);});
        const keep=button(ordering===id?'Commande en cours…':'Commander un échantillon',()=>orderSample(ref),'reveal-keep');keep.disabled=Boolean(ordering);
        const side=node('div',undefined,'reveal-card-side');side.append(pyramid,keep);
        card.append(text,side);grid.append(card);
      });
      content.append(grid);
      if(removed&&state.references.length)content.append(node('p',`${removed} parfum${removed>1?'s ont été écartés car ils contenaient':' a été écarté car il contenait'} une senteur que vous souhaitez éviter.`,'sensory-note'));
      content.append(node('p','Références d’inspiration issues du catalogue de notre moteur. Ce ne sont pas des créations Givaudan disponibles à la commande : un parfumeur confirmera les possibilités réelles.','sensory-note'));
      const actions=node('div',undefined,'brief-cta');
      actions.append(button('Modifier mon projet',()=>{reviewing=true;go(9);},'sensory-text-button'),button('Continuer sans commander →',()=>go(11),'sensory-text-button'));
      content.append(actions);
    }
    // « Commander un échantillon »: the project and the sample order are saved like the chat's
    // own sample request (js/creer-projet.js · persist): Supabase project, then « Mes commandes »
    let ordering=null,order=null;
    async function orderSample(ref){
      if(ordering)return;
      ordering=ref.id;render();say('Enregistrement de votre commande…');
      try{
        const Store=window.AtelierStore,O=window.AtelierOrders,Data=window.AtelierData;
        if(!Store||!O||!Data)throw Error('La commande n’est possible que depuis votre espace client, une fois connecté.');
        if(Data.ready&&!(await Data.ready))throw Error('Vos données n’ont pas pu être chargées. Rechargez la page, puis réessayez.');
        const ctx=state.context,cap=t=>String(t||'').charAt(0).toUpperCase()+String(t||'').slice(1);
        const number=O.nextNumber(),address=O.defaultAddress(),format='Échantillon 50 ml',expectedAt=O.addDays(O.TODAY,7);
        const blend={id:'rag-'+plain(ref.name).replace(/[^a-z0-9]+/g,'-'),name:ref.name,family:ref.family,description:ref.description,top:ref.top.join(', '),heart:ref.heart.join(', '),base:ref.base.join(', ')};
        const journey=JSON.parse(JSON.stringify(state));delete journey.references;
        const saved=await Store.saveProject({
          id:crypto.randomUUID(),conversation:[],lastTurn:null,
          progressFields:{format,orderNumber:number,deliveryAddress:address,sensoryBrief:M.summary(state),sensoryJourney:journey},
          step:'done',blends:[blend],favorite:null,expertNote:null,
          name:`${ctx.category||'Projet'} — ${ref.name}`,product:ctx.category||ctx.product||null,status:'requested',
          blend:{id:blend.id,name:ref.name,notes:[ref.top[0],ref.heart[0],ref.base[0]].filter(Boolean).map(cap).join(' · ')},
          brief:{domain:ctx.domain||null,productCategory:ctx.category||null,product:ctx.category||null,target:state.business.target.join(', ')||null,
            market:state.business.market||null,launch:state.business.launch||null,constraints:state.requirements||null,positioning:state.business.positioning||null},
          format,orderNumber:number,address:`${address.company}, ${address.line}, ${address.city}`,contact:null,
          source:{type:'sensory',sentence:M.query(state)}});
        await O.add({number,type:'echantillon',reference:ref.name,category:ctx.category||'',quantity:'50 ml',orderedAt:O.TODAY,expectedAt,status:'preparation',
          history:[{date:O.TODAY,label:'Commande confirmée'},{date:O.TODAY,label:'En préparation — formulation de l’échantillon'}],
          address,projectId:saved.id,projectName:saved.name});
        order={number,reference:ref.name,project:saved.name,expectedAt:O.frDate?O.frDate(expectedAt):expectedAt,address};
        ordering=null;go(12);
      }catch(e){ordering=null;if(page===10){render();say(e.message||'La commande n’a pas pu être enregistrée. Réessayez.');}}
    }
    // screen 12: Nota in the middle thanks the client; the project is in « Mes projets », the order in « Mes commandes »
    function thanksScreen(){
      if(!order){go(10);return;}
      const name=clientName();
      heading.textContent=name?`Merci ${name} !`:'Merci !';
      const stage=node('div',undefined,'thanks');
      const mascot=root.querySelector('.nota')?.cloneNode(true);
      if(mascot){mascot.classList.add('thanks-nota');mascot.removeAttribute('id');mascot.querySelector('.nota-bubble')?.remove();const bubble=node('p','Merci !','thanks-bubble');mascot.append(bubble);stage.append(mascot);}
      stage.append(node('p',`Votre échantillon de ${order.reference} est commandé.`,'thanks-title'),
        node('p',`Commande ${order.number} · livraison prévue le ${order.expectedAt} chez ${order.address.company}, ${order.address.line}, ${order.address.city}.`,'thanks-line'),
        node('p',`Votre projet « ${order.project} » est enregistré : retrouvez-le dans Mes projets, et le suivi de votre commande dans Mes commandes.`,'thanks-line'));
      const links=node('div',undefined,'thanks-links');
      const link=(text,href,cls)=>{const a=node('a',text,cls);a.href=href;return a;};
      links.append(link('Voir ma commande','commandes','sensory-button sensory-primary'),link('Voir mes projets','mes-projets','sensory-button'),link('Créer un nouveau projet','creer-projet','sensory-text-button'));
      stage.append(links);content.append(stage);
    }
    function nextScreen(){content.append(node('h3','Votre projet reste une simulation'),node('p',state.selected.length?`${state.selected.length} référence(s) d’inspiration retenue(s). Un parfumeur devra vérifier les possibilités réelles.`:'Vous pouvez préparer une prise de contact même sans référence retenue.'));
      content.append(button('Simuler une demande d’échantillon',()=>{state.sampleSimulated=true;say('Simulation terminée : aucune demande transmise, aucun échantillon commandé.');}),button('Préparer un échange avec un expert',()=>say('Échange préparé en simulation. Aucun rendez-vous ni message n’a été envoyé.')));
      content.append(button('Télécharger mon brief',()=>{const blob=new Blob([M.summary(state)+'\n\nRéférences retenues : '+state.selected.join(', ')+'\nSIMULATION — aucune demande envoyée.'],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download='mon-brief-echanti.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}));
      if(state.selected.length){content.append(node('h3','Après un essai · retour facultatif'),node('p','Ne notez une référence que si vous l’avez réellement évaluée. Ces notes restent dans ce navigateur.'));state.references.filter((r,i)=>state.selected.includes(String(r.id||i))).forEach((r,i)=>{const id=String(r.id||i),group=node('fieldset',undefined,'sensory-options');group.append(node('legend',r.name));for(let n=1;n<=5;n++){const b=button(`${n}/5`,()=>{state.ratings[id]=n;render();},'sensory-chip');b.setAttribute('aria-pressed',String(state.ratings[id]===n));group.append(b);}content.append(group);});const f=M.feedback(state);content.append(node('p',`${f.count} évaluation(s) · Au moins une note ≥ 4/5 : ${f.atLeastOneGood?'oui':'pas encore'}`));}
      content.append(button('Poursuivre la discussion avec Nota',()=>{if(inspirationURL)URL.revokeObjectURL(inspirationURL);onFinish({message:'Votre brief a été préparé. Que souhaitez-vous approfondir ?',step:'ambiance',sideQuestion:true,localOnly:true,userLabel:M.summary(state),projectUpdates:{domain:context.domain,productCategory:context.category,product:context.product,projectStage:context.projectStage,projectStageKey:context.projectStageKey,sensoryBrief:M.summary(state),sensoryJourney:JSON.parse(JSON.stringify(state))}});},'sensory-button sensory-primary'));
    }
    const languageChanged=()=>{if(panel.isConnected)render();else window.removeEventListener('atelier:languagechange',languageChanged);};
    window.addEventListener('atelier:languagechange',languageChanged);
    render(true);
  }
  // screen 5: the real recordings (assets/sensory/sounds); one sound at a time,
  // and the synthesised illustration below only if a recording cannot be played
  let playing=null;
  let playingCard=null;
  function stopSound(){if(playing){playing.pause();playing=null;}playingCard?.classList.remove('is-playing');playingCard=null;}
  function play(id,say,card){
    const name=M.find(M.sounds,id).name;
    const again=playingCard===card&&playing&&!playing.paused;
    if(playing){playing.pause();playing.currentTime=0;}
    playingCard?.classList.remove('is-playing');playingCard=null;
    if(again){playing=null;say('Écoute arrêtée.');return;} // a second click stops it
    const sound=new Audio(`assets/sensory/sounds/${id}.mp3`);playing=sound;
    const done=()=>{if(playing===sound){card?.classList.remove('is-playing');playingCard=null;}};
    sound.addEventListener('ended',done);
    sound.play().then(()=>{if(playing!==sound)return;card?.classList.add('is-playing');playingCard=card;say('Écoute : '+name+'.');}).catch(()=>{if(playing===sound)synth(id,say);});
  }
  function synth(id,say){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error();const ctx=new Audio(),duration=1.8;
    const noise=(time,length,gain)=>{const buffer=ctx.createBuffer(1,ctx.sampleRate*length,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);const source=ctx.createBufferSource(),volume=ctx.createGain();source.buffer=buffer;volume.gain.value=gain;source.connect(volume).connect(ctx.destination);source.start(ctx.currentTime+time);};
    const tone=(time,freq,length,gain)=>{const osc=ctx.createOscillator(),vol=ctx.createGain();osc.type=id==='purr'?'sawtooth':'sine';osc.frequency.value=freq;vol.gain.setValueAtTime(gain,ctx.currentTime+time);vol.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+time+length);osc.connect(vol).connect(ctx.destination);osc.start(ctx.currentTime+time);osc.stop(ctx.currentTime+time+length);};
    if(id==='apple')for(let i=0;i<5;i++)noise(i*.12,.16,.12);if(id==='ice')for(let i=0;i<5;i++)tone(i*.2,1600+i*170,.3,.06);if(id==='match'){noise(0,.35,.15);noise(.4,1,.04);}if(id==='heels')for(let i=0;i<4;i++){noise(i*.35,.05,.15);tone(i*.35,130,.1,.05);}if(id==='bell'){tone(0,1200,1.3,.08);tone(.02,1800,1.1,.04);}if(id==='purr')for(let i=0;i<12;i++)tone(i*.12,38,.14,.025);ctx.resume();setTimeout(()=>ctx.close(),duration*1000);say('Illustration sonore : '+M.find(M.sounds,id).name+'.');}catch{say('L’écoute n’est pas disponible. Vous pouvez choisir à partir de la description.');}}
  return {start};
})();
