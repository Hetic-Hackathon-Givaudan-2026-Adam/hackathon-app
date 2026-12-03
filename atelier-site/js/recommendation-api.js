/* Adapter for the provided Givaudan AI API: POST /recommend. */
window.AtelierRecommendationAPI = (() => {
  const criteriaKeys=['characters','seasons','times_of_day','required_notes','excluded_notes'];
  const labels={characters:'caractères',seasons:'saisons',times_of_day:'moments de la journée',required_notes:'notes souhaitées',excluded_notes:'notes à éviter'};
  const strings=value=>Array.isArray(value)&&value.every(item=>typeof item==='string');

  function query(state) {
    if(!window.AtelierSensoryModel.approved(state))throw new Error('Confirmez votre brief avant la recherche.');
    const text=typeof window.AtelierSensoryModel.query==='function'?window.AtelierSensoryModel.query(state):state.requestSentence;
    if(text.length<3||text.length>2000)throw new Error('Cette API accepte 2 000 caractères maximum. Raccourcissez votre histoire ou votre direction dans le brief.');
    return text;
  }

  function endpoint(base) {
    let url;
    try { url=new URL(base); } catch { throw new Error('Renseignez une adresse HTTP complète pour l’API de recommandations.'); }
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw new Error('Utilisez l’adresse HTTP de l’API, sans identifiant ni jeton dans le lien.');
    return url.href.replace(/\/+$/,'')+(url.pathname.replace(/\/+$/,'').endsWith('/recommend')?'':'/recommend');
  }

  function toTurn(data) {
    if(!data||typeof data!=='object'||!Array.isArray(data.recommendations)||typeof data.answer!=='string'||
      !['criteria','invalid_criteria'].every(field=>data[field]&&criteriaKeys.every(key=>strings(data[field][key]))))throw new Error('La réponse reçue ne correspond pas au fichier OpenAPI fourni.');
    const blends=data.recommendations.map((item,index)=>{
      if(!item||!['name','description','family'].every(key=>typeof item[key]==='string')||!item.name.trim()||
        !['character','seasons','times_of_day','top_notes','heart_notes','base_notes'].every(key=>strings(item[key])))throw new Error('Une référence reçue est incomplète. Le brief est conservé.');
      return {id:`api-inspiration-${index+1}`,name:item.name,description:item.description,family:item.family,
        top:item.top_notes,heart:item.heart_notes,base:item.base_notes};
    });
    const invalid=criteriaKeys.filter(key=>data.invalid_criteria[key].length).map(key=>`${labels[key]} (${data.invalid_criteria[key].join(', ')})`);
    return {blends,message:blends.length?'Références reçues de l’API.':'L’API n’a retourné aucune référence pour ce brief.',
      recommendationWarning:invalid.length?'Critères non reconnus par l’API : '+invalid.join(' ; ')+'. Leur respect reste à vérifier.':''};
  }

  async function request(state,base,signal) {
    const url=endpoint(base);
    const headers={'Content-Type':'application/json'};
    if(/(^|\.)ngrok(-free)?\.(app|dev|io)$/.test(new URL(url).hostname))headers['ngrok-skip-browser-warning']='true';
    const production=window.AtelierConfig?.publicDeployment;
    if(production){
      const expected=new URL('/sensory/recommend',window.location.origin).href;
      if(url!==expected)throw new Error('Utilisez la passerelle sensorielle Atelier.');
      const {data,error}=await supabaseClient.auth.getSession();
      if(error||!data?.session?.access_token)throw new Error('Reconnectez-vous pour continuer.');
      headers.Authorization=`Bearer ${data.session.access_token}`;
    }
    const body=JSON.stringify({query:query(state),top_k:3,semantic_weight:0.4});
    let response;
    try { response=await fetch(url,{method:'POST',headers,body,signal,redirect:production?'error':'follow'}); }
    catch(error) { if(error.name==='AbortError')throw error;throw new Error('Connexion à l’API impossible. Vérifiez son adresse, son démarrage et l’autorisation du site (CORS).'); }
    if(!response.ok)throw new Error(response.status===422?'Le format du brief a été refusé par l’API (422).':`L’API de recommandations a répondu ${response.status}.`);
    let data;
    try { data=await response.json(); } catch { throw new Error('L’adresse ne renvoie pas une réponse JSON. Vérifiez l’adresse de l’API.'); }
    toTurn(data); // Validate before keeping a successful response in cache.
    return data;
  }
  // Private to this tab: never write client briefs to localStorage or a shared cache.
  const TTL=30*60*1000, MAX_ENTRIES=20;
  const cache=new Map(), pending=new Map();
  let owner;
  const copy=value=>JSON.parse(JSON.stringify(value));
  const aborted=()=>Object.assign(new Error('Recherche annulée.'),{name:'AbortError'});
  function clearCache() {
    cache.clear();
    for(const entry of pending.values())entry.controller.abort();
    pending.clear();
  }
  function recommendRaw(state,base,signal) {
    try {
      const account=window.AtelierSession?.get()?.id||null;
      if(account!==owner){clearCache();owner=account;}
      if(signal?.aborted)return Promise.reject(aborted());
      const key=JSON.stringify([endpoint(base),query(state),3,0.4]);
      const now=Date.now();
      for(const [k,item] of cache)if(item.expires<=now)cache.delete(k);
      if(cache.has(key))return Promise.resolve(copy(cache.get(key).value));
      let entry=pending.get(key);
      if(!entry){
        entry={controller:new AbortController(),users:0};
        pending.set(key,entry);
        entry.promise=request(state,base,entry.controller.signal).then(value=>{
          if(owner===account&&!entry.controller.signal.aborted){
            cache.set(key,{value:copy(value),expires:Date.now()+TTL});
            while(cache.size>MAX_ENTRIES)cache.delete(cache.keys().next().value);
          }
          return value;
        }).finally(()=>{if(pending.get(key)===entry)pending.delete(key);});
      }
      entry.users++;
      return new Promise((resolve,reject)=>{
        let done=false;
        const finish=(callback,value)=>{
          if(done)return;done=true;
          signal?.removeEventListener('abort',cancel);
          entry.users--;
          callback(value);
        };
        const cancel=()=>{
          finish(reject,aborted());
          if(entry.users===0){
            entry.controller.abort();
            if(pending.get(key)===entry)pending.delete(key);
          }
        };
        signal?.addEventListener('abort',cancel,{once:true});
        entry.promise.then(value=>finish(resolve,copy(value)),error=>finish(reject,error));
      });
    } catch(error){return Promise.reject(error);}
  }
  // A logout clears results immediately, even before another search starts.
  window.addEventListener?.('pagehide',clearCache);
  if(typeof supabaseClient!=='undefined')supabaseClient?.auth?.onAuthStateChange?.(()=>clearCache());
  const recommend=async(state,base,signal)=>toTurn(await recommendRaw(state,base,signal));
  return {query,endpoint,toTurn,recommend,recommendRaw,clearCache};
})();
