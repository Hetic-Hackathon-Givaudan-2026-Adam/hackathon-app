const atelierLocalRuntime = window.location?.protocol !== "https:";
window.AtelierConfig = {
  christelleRagEnabled: window.AtelierRuntime?.christelleRagEnabled === true,
  personalRagEnabled: window.AtelierRuntime?.personalRagEnabled === true,
  publicDeployment: window.AtelierRuntime?.publicDeployment === true,
  sensoryChatUrl: window.AtelierRuntime?.sensoryChatUrl,
  apiUrl: (window.AtelierRuntime?.apiUrl || (atelierLocalRuntime ? "http://127.0.0.1:8001" : "")).replace(/\/+$/, ""),
  // conversation « Créer un projet » : moteur givaudan-ai-challenge (brief LLM + recommandation hybride)
  chatUrl: (window.AtelierRuntime?.chatUrl || (atelierLocalRuntime ? "http://127.0.0.1:8000" : "")).replace(/\/+$/, ""),
  recommendationUrl: window.AtelierRuntime?.recommendationUrl ? new URL(window.AtelierRuntime.recommendationUrl,window.location.origin).href.replace(/\/+$/, "") : "",
  chatTimeoutMs: 90000,
  importTimeoutMs: 90000,
  healthTimeoutMs: 4500,
};
