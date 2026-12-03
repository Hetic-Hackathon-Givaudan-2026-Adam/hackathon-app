/* Adapter for the provided Givaudan AI API: POST /recommend. */
window.AtelierRecommendationAPI = (() => {
  const criteriaKeys=['characters','seasons','times_of_day','required_notes','excluded_notes'];
  const labels={characters:'caractères',seasons:'saisons',times_of_day:'moments de la journée',required_notes:'notes souhaitées',excluded_notes:'notes à éviter'};
  const strings=value=>Array.isArray(value)&&value.every(item=>typeof item==='string');

  function query(state) {
    if(!window.AtelierSensoryModel.approved(state))throw new Error('Confirmez votre brief avant la recherche.');
    const text=state.requestSentence;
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

  async function recommend(state,base,signal) {
    const url=endpoint(base);
    const headers={'Content-Type':'application/json'};
    if(/(^|\.)ngrok(-free)?\.(app|dev|io)$/.test(new URL(url).hostname))headers['ngrok-skip-browser-warning']='true';
    const body=JSON.stringify({query:query(state),top_k:3,semantic_weight:0.4});
    let response;
    try { response=await fetch(url,{method:'POST',headers,body,signal}); }
    catch(error) { if(error.name==='AbortError')throw error;throw new Error('Connexion à l’API impossible. Vérifiez son adresse, son démarrage et l’autorisation du site (CORS).'); }
    if(!response.ok)throw new Error(response.status===422?'Le format du brief a été refusé par l’API (422).':`L’API de recommandations a répondu ${response.status}.`);
    let data;
    try { data=await response.json(); } catch { throw new Error('L’adresse ne renvoie pas une réponse JSON. Vérifiez l’adresse de l’API.'); }
    return toTurn(data);
  }
  return {query,endpoint,toTurn,recommend};
})();
