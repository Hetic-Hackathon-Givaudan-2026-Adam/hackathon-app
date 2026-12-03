/* Data and state rules for the local sensory discovery. No remote writes. */
window.AtelierSensoryModel = (() => {
  const image = key => `assets/sensory/${key}.png`;
  // screens 4 (seasons) and 8: real photographs under the CC0 licence (sources in assets/sensory/photos/provenance.json)
  const photo = file => `assets/sensory/photos/${file}`;
  const seasons = [
    {id:'spring',name:'Le printemps',description:'Des arbres en fleurs, une lumière douce et l’air qui se réchauffe.',image:photo('spring.jpg'),direction:'Floral, frais'},
    {id:'summer',name:'L’été',description:'Le soleil sur la peau, la mer et les longues soirées.',image:photo('summer.jpg'),direction:'Solaire, marin ou agrumes'},
    {id:'autumn',name:'L’automne',description:'Les feuilles dorées, les sous-bois et les premières flambées.',image:photo('autumn.jpg'),direction:'Boisé, épicé'},
    {id:'winter',name:'L’hiver',description:'La neige, le froid dehors et le confort au chaud.',image:photo('winter.jpg'),direction:'Chaleureux, ambré ou gourmand'},
  ];
  const sounds = [
    {id:'apple',name:'Une pomme qu’on croque',description:'Le croquant d’une pomme fraîche.',evocation:'Une fraîcheur croquante et acidulée, comme une bouchée de verger au petit matin.',direction:'Fruité, juteux'},
    {id:'ice',name:'Des glaçons dans un verre',description:'Le tintement des glaçons, un soir d’été.',evocation:'Un éclat frais et pétillant, la légèreté d’une boisson glacée en plein été.',direction:'Frais, pétillant'},
    {id:'match',name:'Une allumette qu’on craque',description:'Un craquement, puis la flamme.',evocation:'Une étincelle chaude, légèrement fumée : l’instant précis où la flamme naît.',direction:'Boisé ou fumé, à confirmer'},
    {id:'heels',name:'Des talons sur un parquet',description:'Des pas assurés dans une pièce en bois.',evocation:'Une présence assurée et élégante, une signature qui ne passe pas inaperçue.',direction:'Une impression affirmée à préciser'},
    {id:'bell',name:'La clochette d’une pâtisserie',description:'Une porte s’ouvre sur un lieu gourmand.',evocation:'Une douceur gourmande, l’odeur d’une pâtisserie dès qu’on pousse la porte.',direction:'Gourmand, chaleureux'},
    {id:'purr',name:'Un chat qui ronronne',description:'Un moment doux, tout contre un plaid.',evocation:'Un cocon doux et réconfortant, la chaleur d’un plaid un soir d’hiver.',direction:'Doux, réconfortant'},
  ];
  const foods = [
    {id:'fruit',name:'Un plateau de fruits',description:'Ananas, fruit de la passion, citron vert.',image:image('fruit'),direction:'Fruité'},
    {id:'dessert',name:'Un dessert gourmand',description:'Une évocation de caramel et de chocolat.',image:image('dessert'),direction:'Gourmand'},
    {id:'drink',name:'Une boisson rafraîchissante',description:'Eau fraîche, concombre et menthe.',image:image('drink'),direction:'Frais, végétal'},
    {id:'spices',name:'Une cuisine épicée',description:'Cannelle, gingembre et poivre rose.',image:image('spices'),direction:'Épicé'},
    {id:'sea',name:'Un plateau de la mer',description:'Une scène marine, fraîche et iodée.',image:image('sea'),direction:'Marin'},
    {id:'chocolate',name:'Un chocolat chaud',description:'Un instant chaud et enveloppant.',image:image('chocolate'),direction:'Gourmand, réconfortant'},
  ];
  const moments = [
    {id:'bath',name:'Un bain qui fume',description:'Une parenthèse pour ralentir.',image:photo('bath.jpg')},
    {id:'book',name:'Un livre sous un plaid',description:'Le calme d’un moment pour soi.',image:photo('book.jpg')},
    {id:'series',name:'Une soirée série',description:'Un canapé et le plaisir de déconnecter.',image:photo('series.jpg')},
    {id:'dinner',name:'Un dîner à deux',description:'Une atmosphère intime à partager.',image:photo('dinner.jpg')},
    {id:'yoga',name:'Une séance de yoga',description:'Une respiration dans la journée.',image:photo('yoga.jpg')},
    {id:'friends',name:'Un apéritif entre amis',description:'Une soirée conviviale.',image:photo('friends.jpg')},
    {id:'work',name:'Une journée de télétravail',description:'Un cadre agréable pour se concentrer.',image:photo('work.jpg')},
  ];
  const axes = [
    {id:'presence',left:'Discret',right:'Présent',help:'La présence olfactive recherchée, sans engagement sur la tenue ou la diffusion réelle.'},
    {id:'character',left:'Doux',right:'Intense',help:'Le caractère ressenti : plus doux ou plus marqué. Il est distinct de la présence.'},
    {id:'light',left:'Lumineux',right:'Mystérieux',help:'Des évocations pour décrire une impression, sans imposer des ingrédients.'},
    {id:'surprise',left:'Classique',right:'Surprenant',help:'Un repère sur la familiarité de l’expérience que vous imaginez.'},
  ];
  function create(context) { return {context,story:'',fileName:'',seasons:[],sounds:[],audioSkipped:false,
    character:{presence:null,character:null,light:null,surprise:null},podium:[],moments:[],
    business:{target:[],positioning:'',market:'',production:'',launch:''},exclusions:'',requirements:'',direction:'',directionEdited:false,
    provisional:false,revision:0,confirmed:null,references:[],selected:[],ratings:{},sampleSimulated:false}; }
  const find = (list,id) => list.find(item=>item.id===id);
  function touch(state) { state.revision++;state.confirmed=null;state.references=[];state.selected=[];state.ratings={};state.sampleSimulated=false; }
  function toggle(state,field,id,limit) {
    const list=field==='seasons'?seasons:field==='sounds'?sounds:field==='moments'?moments:field==='podium'?foods:null;
    if(!list || !find(list,id)) return false;
    const index=state[field].indexOf(id);
    if(index>=0) state[field].splice(index,1);
    else { if(state[field].length>=limit) return false;state[field].push(id); }
    touch(state);return true;
  }
  function move(state,id,delta) {
    const index=state.podium.indexOf(id),next=index+delta;
    if(index<0 || next<0 || next>=state.podium.length) return false;
    [state.podium[index],state.podium[next]]=[state.podium[next],state.podium[index]];
    touch(state);return true;
  }
  function suggestions(state) {
    return [...new Set([...state.seasons.map(id=>find(seasons,id)?.direction),...state.sounds.map(id=>find(sounds,id)?.direction),
      ...state.podium.map(id=>find(foods,id)?.direction)].filter(Boolean))].join(' · ');
  }
  function signature(s) { return JSON.stringify([s.context,s.story,s.seasons,s.sounds,s.character,s.podium,s.moments,s.business,s.exclusions,s.requirements,s.direction,s.provisional]); }
  function confirm(s) { s.confirmed=signature(s); }
  const approved=s=>s.confirmed!==null && s.confirmed===signature(s);
  const unknown=value=>value || 'À définir';
  function summary(s) {
    const p=s.context;
    return [s.provisional?'BRIEF PROVISOIRE':'BRIEF DE PROJET',
      `Domaine : ${p.domain}`,`Produit : ${p.category}`,...(p.projectStage?[`Avancement : ${p.projectStage}`]:[]),
      `Votre histoire : ${unknown(s.story)}`,`Saisons : ${unknown(s.seasons.map(id=>find(seasons,id)?.name).join(', '))}`,
      `Évocations sonores : ${unknown(s.sounds.map(id=>find(sounds,id)?.name).join(', '))}`,
      ...axes.map(a=>`${a.left} → ${a.right} : ${s.character[a.id]===null?'À définir':s.character[a.id]+'/100'}`),
      `Podium d’inspiration : ${unknown(s.podium.map((id,i)=>`${i+1}. ${find(foods,id)?.name}`).join(' ; '))}`,
      `Moments : ${unknown(s.moments.map(id=>find(moments,id)?.name).join(', '))}`,
      `Public visé : ${unknown(s.business.target.join(', '))}`,`Positionnement : ${unknown(s.business.positioning)}`,
      `Marché : ${unknown(s.business.market)}`,`Quantité annuelle de produits finis : ${unknown(s.business.production)}`,
      `Lancement : ${unknown(s.business.launch)}`,`Senteurs à éviter : ${unknown(s.exclusions)}`,
      `Exigences à vérifier : ${unknown(s.requirements)}`,`Direction olfactive relue par le client : ${unknown(s.direction)}`,
      'Les images et les sons sont des inspirations. Compatibilité, formulation et disponibilité restent à vérifier avec un parfumeur.'].join('\n');
  }
  function payload(s) {
    if(!approved(s)) throw new Error('Confirmez votre brief avant de rechercher des références.');
    return {projectState:{step:'reveal',product:s.context.product || s.context.category,
      target:s.business.target.join(', '),aiAsked:['product','direction','target','intensity'],history:[]},
      userInput:{type:'text',text:summary(s)+'\nPRIORITÉ POUR LA RECHERCHE : '+unknown(s.direction || s.story)+'\nEXCLUSIONS À RESPECTER : '+unknown(s.exclusions)+'\nLes scènes et les sons sont des inspirations non validées comme ingrédients. Ne pas les convertir en exigences olfactives.'},context:{rejectedBlends:[]}};
  }
  const normal=text=>String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const noteAliases=[['vanille','vanilla'],['fraise','strawberry','strawberries'],['rose'],['lavande','lavender'],['menthe','mint'],['musc','musk'],['patchouli'],['coco','coconut'],['cannelle','cinnamon'],['cuir','leather']];
  function references(s,items) {
    const negatives=[...normal(s.direction+' . '+s.story).matchAll(/\b(?:sans|eviter|pas de|exclure)\s+([^.;]+)/g)].map(m=>m[1]);
    const excluded=normal(s.exclusions)+' '+negatives.join(' ');
    const groups=noteAliases.filter(aliases=>aliases.some(word=>new RegExp(`\\b${word}\\b`).test(excluded)));
    return items.filter(ref=>{
      const notes=normal([ref.top,ref.heart,ref.base].flat().join(' '));
      const description=normal(ref.description);
      if(/\b(sucree?s?|gourmandes?)\b/.test(excluded)&&/\b(sweet|sugary|gourmand|sucree?s?)\b/.test(description))return false;
      return !groups.some(aliases=>aliases.some(word=>new RegExp(`\\b${word}\\b`).test(notes)));
    });
  }
  function feedback(s) { const values=Object.values(s.ratings).filter(v=>Number.isInteger(v)&&v>=1&&v<=5);return {count:values.length,atLeastOneGood:values.some(v=>v>=4)}; }
  return {seasons,sounds,foods,moments,axes,create,find,touch,toggle,move,suggestions,summary,confirm,approved,payload,feedback,references};
})();
