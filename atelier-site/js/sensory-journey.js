/* Local sensory questionnaire. Only confirmed briefs go to the catalogue API. */
window.AtelierSensoryJourney = (() => {
  const M=window.AtelierSensoryModel;
  const sessions=new WeakMap();
  const titles={3:['Racontez-moi','Décrivez-moi votre idée, même si elle est encore floue.'],4:['La saison','Si votre création était une saison, laquelle serait-elle ?'],5:['L’écoute','Écoutons quelques inspirations. Quels sons se rapprochent de l’univers que vous imaginez ?'],6:['Son caractère','Quel caractère imaginez-vous pour votre création ?'],7:['Le podium','Quelles expériences gourmandes vous inspirent le plus ?'],8:['Votre moment cocooning','Dans quels moments imaginez-vous votre création ?'],9:['Vos contraintes et votre projet','Précisons vos exigences et les informations utiles à votre projet.'],10:['Votre récapitulatif','Votre projet en une phrase : est-ce bien votre idée ?'],11:['La révélation','Voici les références d’inspiration à explorer.'],12:['Votre échantillon','Préparons votre demande d’échantillon.']};
  function node(tag,text,cls) { const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el; }
  function catalogue(tag,text) { const el=node(tag,text);el.setAttribute('translate','no');return el; }
  function button(text,fn,cls='sensory-button') { const el=node('button',text,cls);el.type='button';el.addEventListener('click',fn);return el; }
  // options.page: first screen shown (4 when « Racontez-moi » comes from js/welcome.js),
  // with the story, file name and inspiration image told there
  function start(root,screen,context,onBack,onFinish,options={}) {
    let cache=sessions.get(root);if(!cache){cache=new Map();sessions.set(root,cache);}
    const key=JSON.stringify(context);let session=cache.get(key);if(!session){session={state:M.create(context),image:null};cache.set(key,session);}
    const state=session.state;const first=options.page||3;
    if(options.story!==undefined&&(options.story!==state.story||(options.fileName||'')!==state.fileName)){state.story=options.story;state.fileName=options.fileName||'';M.touch(state);}
    if(options.image!==undefined)session.image=options.image;
    let page=first,controller=null,inspirationURL=session.image;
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
    const back=button('← Retour',()=>{if(page===first){panel.remove();root.classList.remove('is-sensory');heading.innerHTML=savedTitle;if(oldEyebrow)oldEyebrow.textContent=savedEyebrow;root.querySelector('.welcome-progress')?.setAttribute('aria-valuenow','45');onBack();}else go(page-1);},'products-back sensory-back');
    panel.append(back,content,live,nav); // the « Mon carnet » summary is no longer shown
    const changed=()=>{M.touch(state);notebookText.textContent=window.AtelierI18n?.brief(M.summary(state))||M.summary(state);};
    const say=text=>{live.textContent=text;};
    function go(next) { stopSound();controller?.abort();controller=null;page=next;render(true); }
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
      const percent=Math.round(45+(page-3)*55/9);
      const progress=root.querySelector('.welcome-progress');progress?.setAttribute('aria-valuenow',String(percent));root.style.setProperty('--sensory-progress',`${percent}%`);
      notebookText.textContent=window.AtelierI18n?.brief(M.summary(state))||M.summary(state);
      if(page===3) storyScreen();if(page===4) seasonScreen();if(page===5)soundScreen();if(page===6)characterScreen();if(page===7)podiumScreen();if(page===8)momentScreen();if(page===9)businessScreen();if(page===10)reviewScreen();if(page===11)revealScreen();if(page===12)nextScreen();
      if(page<9)nav.append(button('Continuer →',()=>go(page+1),'sensory-button sensory-primary')); // one action only: Continuer
      nav.hidden=!nav.children.length;
      if(!fresh){root.scrollTop=top;const carousel=content.querySelector('.sensory-carousel');if(carousel)carousel.scrollLeft=across;if(focused>=0)content.querySelectorAll('button,input')[focused]?.focus({preventScroll:true});return;}
      root.scrollTop=0;heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});
    }
    function storyScreen() {
      content.append(input('Votre histoire',state.story,v=>state.story=v,{multiline:true,placeholder:'Votre idée, les senteurs qui vous plaisent, votre marque, ce qui compte pour vous…'}));
      content.append(help('Je ne sais pas trop par où commencer','Vous pouvez parler d’un souvenir, d’un lieu, d’une odeur ou simplement de ce que vous voulez faire ressentir. Vous pourrez compléter votre idée plus tard.'));
      const upload=node('label','Importer un brief · TXT, PDF ou DOCX (10 Mo maximum)','sensory-field');const file=node('input');file.type='file';file.accept='.txt,.pdf,.docx';upload.append(file);
      file.addEventListener('change',async()=>{const f=file.files[0];if(!f)return;if(f.size>10*1024*1024){say('Le fichier dépasse 10 Mo.');return;}say('Lecture du document sur ce serveur local…');const rev=state.revision;
        try{const response=await fetch('/sensory/brief',{method:'POST',headers:{'Content-Type':'application/octet-stream','X-Filename':encodeURIComponent(f.name)},body:f});const data=await response.json();if(!response.ok)throw Error(data.detail||'Lecture impossible.');if(page!==3||rev!==state.revision)return;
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
    function podiumScreen(){content.append(node('p','Sélectionnez jusqu’à trois inspirations, dans votre ordre de préférence. Vous pouvez les déplacer ou utiliser les flèches.'));content.append(cards(M.foods,state.podium,id=>{if(!M.toggle(state,'podium',id,3))say('Trois inspirations au maximum.');else render();}));const list=node('ol',undefined,'sensory-ranking');let dragged=null;state.podium.forEach((id,i)=>{const li=node('li',`${i+1}. ${M.find(M.foods,id).name}`);li.draggable=true;li.addEventListener('dragstart',()=>dragged=id);li.addEventListener('dragover',e=>e.preventDefault());li.addEventListener('drop',e=>{e.preventDefault();if(!dragged||dragged===id)return;const from=state.podium.indexOf(dragged),to=state.podium.indexOf(id);state.podium.splice(from,1);state.podium.splice(to,0,dragged);changed();render();});const up=button('↑',()=>{M.move(state,id,-1);render();}),down=button('↓',()=>{M.move(state,id,1);render();});up.disabled=i===0;down.disabled=i===state.podium.length-1;up.setAttribute('aria-label','Monter '+M.find(M.foods,id).name);down.setAttribute('aria-label','Descendre '+M.find(M.foods,id).name);li.append(up,down);list.append(li);});content.append(list);}
    function momentScreen(){content.append(node('p','Choisissez jusqu’à deux moments. Faites défiler les scènes.'));content.append(cards(M.moments,state.moments,id=>{if(!M.toggle(state,'moments',id,2))say('Deux moments au maximum.');else render();},{carousel:true}));}
    function businessScreen(){
        content.append(node('h3','Vos contraintes et exigences'),node('p','Indiquez vos souhaits : leur faisabilité sera vérifiée par un parfumeur.'));
        const requirementOptions=['Naturel','Vegan','Biodégradable','Aucune exigence','À définir'];
        const picked=state.requirements.split(' · ').filter(Boolean);
        content.append(chips('Quels critères comptent pour votre projet ?',requirementOptions,picked,value=>{
          let next=state.requirements.split(' · ').filter(Boolean);
          if(value==='Aucune exigence' || value==='À définir')next=[value];
          else{next=next.filter(x=>x!=='Aucune exigence'&&x!=='À définir');next=next.includes(value)?next.filter(x=>x!==value):next.concat(value);}
          state.requirements=next.join(' · ');changed();render();
        },true));
        content.append(chips('À qui destinez-vous ce produit ? (deux choix maximum)',['18–30 ans','30–50 ans','50 ans et plus','Tout le monde','À définir'],state.business.target,value=>{const list=state.business.target;if(value==='À définir'){state.business.target=['À définir'];}else {const i=list.indexOf(value);if(i>=0)list.splice(i,1);else{if(list.filter(v=>v!=='À définir').length>=2){say('Deux publics au maximum.');return;}state.business.target=list.filter(v=>v!=='À définir').concat(value);}}changed();render();},true));
        [['positioning','Quel positionnement ?',['Accessible','Milieu de gamme','Haut de gamme','À définir']],['market','Quel marché ?',['France','Europe','Autre marché','À définir']],['production','Quantité annuelle de produits finis ?',['Moins de 1 000 unités','1 000 à 5 000 unités','Plus de 5 000 unités','À définir']]].forEach(([key,label,values])=>content.append(chips(label,values,state.business[key],v=>{state.business[key]=v;changed();render();})));
        content.append(input('Pays ou marché précis (facultatif)',state.business.market,v=>state.business.market=v),input('Lancement envisagé',state.business.launch,v=>state.business.launch=v,{placeholder:'Ex. : septembre 2027, ou à définir'}),input('Senteurs à éviter',state.exclusions,v=>state.exclusions=v,{placeholder:'Ex. : pas de vanille, aucune, ou à définir'}),input('Exigences et contraintes à faire vérifier',state.requirements,v=>state.requirements=v,{multiline:true,placeholder:'Budget, origine des ingrédients, support, contraintes de votre marque…'}));
        content.append(node('p','Aucun goût n’est déduit de l’âge du public. Les quantités concernent le produit fini, pas la quantité de fragrance.','sensory-note'),button('Relire mon brief →',()=>go(10),'sensory-button sensory-primary'));
    }
    function reviewScreen(){
        content.append(node('h3',state.provisional?'Votre projet provisoire en une phrase':'Votre projet en une phrase'),node('p','Est-ce bien votre idée ? Vous pouvez modifier cette phrase avant de la confirmer. Les inspirations ne sont pas des ingrédients imposés.'));
        M.prepareSentence(state);
        const phrase=input('Votre phrase récapitulative',state.requestSentence,v=>{state.requestSentence=v;},{multiline:true});
        const field=phrase.querySelector('textarea');field.rows=5;
        const status=node('p','','sensory-note');status.setAttribute('role','status');
        content.append(phrase,status);
        const full=help('Voir le brief complet','');const recap=node('pre',window.AtelierI18n?.brief(M.summary(state))||M.summary(state),'sensory-recap');full.append(recap);content.append(full);
        const confirm=button('Confirmer mon brief',()=>{try{M.confirm(state);go(11);retrieve();}catch(error){say(error.message);}},'sensory-button sensory-primary');
        const update=()=>{const length=state.requestSentence.length;confirm.disabled=length>2000 || state.requestSentence.trim().length<3;status.textContent=length>2000?'Phrase trop longue : 2 000 caractères maximum.':`${length} / 2 000 caractères · Cette phrase sera envoyée telle quelle à l’API après confirmation.`;recap.textContent=window.AtelierI18n?.brief(M.summary(state))||M.summary(state);};
        field.addEventListener('input',update);update();
        content.append(button('Modifier mes réponses',()=>go(9)),confirm);
    }
    async function retrieve(){if(controller)return;if(!M.approved(state)){say('Confirmez votre brief avant la recherche.');return;}const active=new AbortController();controller=active;const revision=state.revision;const timer=setTimeout(()=>active.abort(),180000);const search=content.querySelector('[data-search]');if(search){search.disabled=true;search.textContent='Recherche en cours…';}say('Recherche dans le catalogue avec le modèle…');
      try {
        let turn;
        const recommendationUrl=window.AtelierConfig?.recommendationUrl;
        if(recommendationUrl) {
          turn=await window.AtelierRecommendationAPI.recommend(state,recommendationUrl,active.signal);
        } else {
          const body=M.payload(state),base=window.AtelierConfig?.chatUrl||window.AtelierRuntime?.chatUrl;
          if(!base)throw Error('Adresse du RAG non configurée.');
          const response=await fetch(base.replace(/\/$/,'')+'/atelier/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:active.signal});
          if(!response.ok)throw Error(`Le RAG a répondu ${response.status}.`);
          turn=await response.json();
        }
        if(page!==11||revision!==state.revision)return;
        const returned=Array.isArray(turn.blends)?turn.blends:[];
        state.references=M.references(state,returned).slice(0,3);
        state.recommendationWarning=turn.recommendationWarning||'';
        render();
        if(!state.references.length)say(returned.length?'Les références reçues contredisent des exclusions visibles dans leurs fiches : elles ont été écartées. Vous pouvez modifier le brief ou préparer un échange avec un expert.':turn.message||'Aucune référence reçue. Précisez votre direction ou préparez le brief pour un expert.');
        else say(`${state.references.length} référence(s) reçue(s). ${returned.length>state.references.length?'Des fiches mentionnant une note exclue ont été écartées.':''}`);
      }
      catch(e){if(page===11&&controller===active)say(e.name==='AbortError'?'La recherche n’a pas abouti dans le délai prévu. Votre brief est conservé.':e.message);}finally{clearTimeout(timer);if(controller===active)controller=null;if(search?.isConnected){search.disabled=false;search.textContent='Rechercher les références';}}
    }
    function revealScreen(){content.append(node('p','Références d’inspiration du catalogue expérimental. Ce ne sont pas des assemblages Givaudan disponibles à la commande. Compatibilité, certifications et disponibilité restent à vérifier.'));
      if(state.recommendationWarning)content.append(node('p',state.recommendationWarning,'sensory-note'));
      if(!M.approved(state)){content.append(button('Revenir au brief',()=>go(10)));return;}
      if(!state.references.length){const search=button('Rechercher les références',retrieve,'sensory-button sensory-primary');search.dataset.search='';content.append(search);}
      state.references.forEach((ref,i)=>{const card=node('article',undefined,'sensory-reference');card.append(node('small',`${window.AtelierI18n?.t('Piste')||'Piste'} ${i+1} · ${ref.family||'À explorer'}`),catalogue('h3',ref.name||ref.id),node('p','Pourquoi cette piste ? '+(ref.partialMatch?'Correspondance partielle selon le moteur. ':'Le moteur la rapproche de votre direction. ')+'Comparez ses notes à votre brief ; leur adéquation reste à confirmer.'),node('small','Fiche du catalogue · langue d’origine'),catalogue('p',ref.description||'Description non fournie.'));['top','heart','base'].forEach((key,j)=>{if(ref[key]?.length)card.append(catalogue('p',`${window.AtelierI18n?.t(['Tête','Cœur','Fond'][j])||['Tête','Cœur','Fond'][j]} : ${Array.isArray(ref[key])?ref[key].join(', '):ref[key]}`));});const id=String(ref.id||i);card.append(button(state.selected.includes(id)?(window.AtelierI18n?.t('✓ Référence retenue')||'✓ Référence retenue'):(window.AtelierI18n?.t('Retenir cette inspiration')||'Retenir cette inspiration'),()=>{state.selected=state.selected.includes(id)?state.selected.filter(v=>v!==id):state.selected.concat(id);state.sampleStage=null;state.sampleReceipt=null;state.sampleSimulated=false;render();}));content.append(card);});
      content.append(button('Modifier le brief',()=>go(10)),button(state.selected.length?'Préparer la suite →':'Continuer avec mon brief seulement →',()=>go(12),'sensory-button sensory-primary'));
    }
    function sampleScreen(){
      const draft=state.sampleDraft ||= {recipient:'',email:'',company:'',address:'',quantity:'',note:''};
      const chosen=state.references.filter((ref,i)=>state.selected.includes(String(ref.id||i)));
      content.append(node('h3','Votre demande d’échantillon'),node('p','Simulation : ces coordonnées restent dans cette page, aucune demande ne sera transmise. Formats, disponibilité et conditions restent à valider.','sensory-note'));
      const recap=()=>{const dl=node('dl',undefined,'sensory-order-recap');[['Références d’inspiration',chosen.map(r=>r.name).join(', ')],['Destinataire',draft.recipient],['Email',draft.email],['Entreprise',draft.company||'À préciser'],['Adresse souhaitée',draft.address],['Quantité souhaitée',draft.quantity||'À définir avec un expert'],['Précisions',draft.note||'Aucune']].forEach(([k,v])=>dl.append(node('dt',k),node('dd',v)));return dl;};
      if(state.sampleStage==='done'){
        content.append(node('h3','Demande d’échantillon simulée'),node('p',`Référence de simulation : ${state.sampleReceipt.number}`),recap(),node('p','Aucune commande réelle passée. Aucun paiement, aucune expédition et aucun délai confirmés.'));
        content.append(button('Modifier ma demande',()=>{state.sampleStage='form';render();}),button('Télécharger ma demande simulée',()=>{const text='DEMANDE SIMULÉE — aucun envoi\n'+state.sampleReceipt.number+'\n'+M.summary(state)+'\n\n'+Array.from(recap().children).map(el=>el.textContent).join('\n');const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=node('a');a.href=url;a.download='demande-echantillon-simulee.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}));return;
      }
      if(state.sampleStage==='review'){
        content.append(recap(),button('Modifier ma demande',()=>{state.sampleStage='form';render();}),button('Confirmer la demande — simulation',()=>{try{M.confirmSample(state,draft);state.sampleStage='done';render();}catch(e){say(e.message);}},'sensory-button sensory-primary'));return;
      }
      content.append(node('p','Inspirations retenues : '+chosen.map(r=>r.name).join(', ')));
      const form=node('form',undefined,'sensory-sample-form');form.noValidate=true;
      [['recipient','Destinataire *','text'],['email','Email de contact *','email'],['company','Entreprise','text'],['address','Adresse de réception souhaitée *','text'],['quantity','Quantité ou format souhaité (facultatif)','text'],['note','Précisions (facultatif)','text']].forEach(([key,label,type])=>{
        const wrap=node('label',label,'sensory-field');const field=document.createElement(key==='address'||key==='note'?'textarea':'input');if(field.tagName==='INPUT')field.type=type;else field.rows=3;field.value=draft[key];field.maxLength=key==='address'||key==='note'?500:160;field.required=['recipient','email','address'].includes(key);field.addEventListener('input',()=>{draft[key]=field.value;});wrap.append(field);form.append(wrap);
      });
      const submit=button('Vérifier ma demande',()=>{},'sensory-button sensory-primary');submit.type='submit';form.append(submit);form.addEventListener('submit',e=>{e.preventDefault();const error=M.sampleError(state,draft);if(error){say(error);return;}state.sampleStage='review';render();});content.append(form);
    }
    function nextScreen(){
      if(state.sampleStage){sampleScreen();return;}
      content.append(node('h3','Préparer votre échantillon'),node('p',state.selected.length?`${state.selected.length} référence(s) d’inspiration retenue(s). Un parfumeur devra vérifier les possibilités réelles.`:'Retenez une référence d’inspiration pour préparer une demande d’échantillon, ou échangez avec un expert.'));
      const sample=button('Préparer ma demande d’échantillon',()=>{state.sampleStage='form';render();},'sensory-button sensory-primary');sample.disabled=!state.selected.length;
      content.append(sample,button('Préparer un échange avec un expert',()=>say('Échange préparé en simulation. Aucun rendez-vous ni message n’a été envoyé.')));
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
