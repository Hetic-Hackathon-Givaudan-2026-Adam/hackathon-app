/* Local RAG adapter. No identity, order or sample request is transmitted. */
window.AtelierRagConnection = (() => {
  const productLabels = {perfume:'Parfum',cream:'Crème',lotion:'Lait corporel',body_oil:'Huile corporelle',shower_gel:'Gel douche',soap:'Savon',candle:'Bougie',diffuser:'Diffuseur',room_spray:'Spray d’intérieur',shampoo:'Shampoing',laundry_detergent:'Lessive'};
  const textInput = input => input.type === 'text' ? input.text : input.type === 'chips' ? input.values.join(', ') : '';
  async function turn(state, input, signal) {
    const base = {localOnly:true,personalRag:true,sideQuestion:true,step:'rag-conversation',projectUpdates:{},invalidateOffers:true};
    if (!input) return {...base,step:'product',entry:true,chips:window.AtelierScenario.steps.product.chips.slice(),message:`Bonjour${state.firstName ? ' '+state.firstName : ''}. Quelle idée souhaitez-vous explorer aujourd’hui ? Vous pouvez décrire votre produit ou me poser une question.`};
    if (input.action === 'start_chat') return {...base,message:'Que souhaitez-vous créer ? Décrivez votre idée avec vos propres mots.',chips:window.AtelierScenario.steps.product.chips.slice()};
    if (input.action === 'edit_brief') return {...base,message:'Que souhaitez-vous modifier ?'};
    if (input.action === 'choose_project' || input.action === 'start_from_project' || input.action === 'import_validated') {
      return {...base,message:'Pour cet essai local, décrivez ou collez votre brief dans la conversation. Aucun projet enregistré ne sera modifié.'};
    }
    let message = textInput(input);
    if (input.action === 'confirm_brief') message = 'Je confirme mon brief.';
    if (input.action === 'simulate_rag_sample') message = 'Simuler ma demande d’échantillon';
    if (input.type === 'action' && !['confirm_brief','simulate_rag_sample','resume'].includes(input.action)) return {...base,message:'Seul un aperçu simulé est disponible ici. Aucune commande ni demande réelle ne sera envoyée.'};
    if (input.action === 'resume') return {...base,message:'Décrivez votre projet pour démarrer un nouvel essai du RAG.'};
    if (!message?.trim()) return {...base,message:'Décrivez votre idée ou posez votre question.'};
    const payload = {message};
    if (state.ragSession) payload.session_id = state.ragSession;
    if (input.action === 'confirm_brief') payload.confirm_revision = input.briefVersion;
    if (input.action === 'simulate_rag_sample') payload.sample_revision = input.revision;
    const result = await window.AtelierAPI.personalRag(payload, signal);
    if (!result.session_id || !result.preferences || typeof result.message !== 'string') throw new Error('Réponse incomplète du RAG. Réessayez.');
    const p = result.preferences;
    const exclusions = (p.excluded_notes || []).map(x => `Senteur à éviter : ${x}`);
    const updates = {ragSession:result.session_id,ragPreferences:p,aiBriefVersion:result.brief_revision,
      product:productLabels[p.product_type] || p.product_type || null,target:[p.target,p.target_age].filter(Boolean).join(' · ') || null,
      ambiance:p.emotional_universe || [],notes:[...(p.notes || []),...(p.direction_detail ? [p.direction_detail] : [])],
      constraints:[...(p.requirements || []),...(p.application_requirements || []),...exclusions],
      intensity:p.intensity || null,market:p.market || null,volume:p.annual_volume || null,launch:p.launch || null};
    return {...base,message:result.message,step:result.review_required ? 'brief-review' : 'rag-conversation',
      confirmBrief:result.review_required === true,chips:result.choices?.length ? result.choices : null,
      projectUpdates:updates,ragRecommendations:result.recommendations || [],ragSampleDraft:result.sample_draft === true,
      ragRevision:result.brief_revision,generated:result.used_model === true};
  }
  return {turn};
})();
