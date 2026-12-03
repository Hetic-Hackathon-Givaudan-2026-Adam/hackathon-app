const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const criteria=()=>({characters:[],seasons:[],times_of_day:[],required_notes:[],excluded_notes:[]});
const fixture=()=>({criteria:criteria(),invalid_criteria:criteria(),answer:'Une inspiration.',recommendations:[{name:'Référence de test',description:'Inspiration boisée.',family:'Boisé',character:['woody'],seasons:[],times_of_day:[],top_notes:['bergamot'],heart_notes:['cedar'],base_notes:['vetiver']}]});
function setup(fetch){
 const c={window:{},URL,fetch,AbortController};vm.createContext(c);
 for(const name of ['sensory-model.js','recommendation-api.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',name),'utf8'),c);
 const M=c.window.AtelierSensoryModel,s=M.create({domain:'Parfumerie fine',category:'Eaux de parfum'});
 s.story='Un parfum boisé sans vanille';s.sentence=M.sentence(s);M.confirm(s);
 return {M,s,API:c.window.AtelierRecommendationAPI,window:c.window,context:c};
}
test('new sensory proxy receives exactly the confirmed sentence and no session identity',async()=>{
 let request;const {API,s}=setup(async(url,options)=>{request={url,options};return {ok:true,json:async()=>fixture()};});
 await API.recommendRaw(s,'https://atelier.example/sensory');
 assert.equal(request.url,'https://atelier.example/sensory/recommend');
 const body=JSON.parse(request.options.body);assert.equal(body.query,s.sentence);
 assert.deepEqual(Object.keys(body).sort(),['query','semantic_weight','top_k']);
});
test('unconfirmed and overlong briefs never trigger a request',async()=>{
 let calls=0;const {API,M,s}=setup(async()=>{calls++;});M.touch(s);
 await assert.rejects(API.recommendRaw(s,'https://atelier.example/sensory'),/Confirmez/);
 s.sentence='a'.repeat(2001);assert.throws(()=>M.confirm(s),/2 000/);assert.equal(calls,0);
});
test('cache retains valid results for thirty minutes, then expires them',async()=>{
 let calls=0,now=100;const {API,s,context}=setup(async()=>{calls++;return {ok:true,json:async()=>fixture()};});context.Date={now:()=>now};
 const first=await API.recommendRaw(s,'https://atelier.example/sensory');first.recommendations[0].name='Changed';
 const next=await API.recommendRaw(s,'https://atelier.example/sensory');assert.equal(next.recommendations[0].name,'Référence de test');assert.equal(calls,1);
 now+=30*60*1000;await API.recommendRaw(s,'https://atelier.example/sensory');assert.equal(calls,2);
});
test('changing account, sentence or endpoint cannot reuse another result',async()=>{
 let calls=0;const {API,s,M,window}=setup(async()=>{calls++;return {ok:true,json:async()=>fixture()};});
 await API.recommendRaw(s,'https://atelier.example/sensory');window.AtelierSession={get:()=>({id:'another-user'})};
 await API.recommendRaw(s,'https://atelier.example/sensory');s.sentence='Un parfum marin sans vanille';M.confirm(s);
 await API.recommendRaw(s,'https://atelier.example/sensory');await API.recommendRaw(s,'https://other.example/sensory');assert.equal(calls,4);
});
test('simultaneous identical calls share one request',async()=>{
 let calls=0,release;const {API,s}=setup(async()=>{calls++;await new Promise(r=>release=r);return {ok:true,json:async()=>fixture()};});
 const a=API.recommendRaw(s,'https://atelier.example/sensory'),b=API.recommendRaw(s,'https://atelier.example/sensory');release();
 await Promise.all([a,b]);assert.equal(calls,1);
});
test('cancelling one caller preserves the shared search for another',async()=>{
 let release;const {API,s}=setup(async()=>{await new Promise(r=>release=r);return {ok:true,json:async()=>fixture()};});
 const controller=new AbortController(),a=API.recommendRaw(s,'https://atelier.example/sensory',controller.signal),b=API.recommendRaw(s,'https://atelier.example/sensory');
 controller.abort();await assert.rejects(a,{name:'AbortError'});release();assert.equal((await b).recommendations.length,1);
});
test('HTTP errors and malformed successful responses are not cached',async()=>{
 for(const response of [{ok:false,status:503},{ok:true,json:async()=>({recommendations:[]})}]){
  let calls=0;const {API,s}=setup(async()=>{calls++;return response;});
  for(let i=0;i<2;i++)await assert.rejects(API.recommendRaw(s,'https://atelier.example/sensory'));
  assert.equal(calls,2);
 }
});
test('manual cache reset and pre-cancelled search work without a network request',async()=>{
 let calls=0;const {API,s}=setup(async()=>{calls++;return {ok:true,json:async()=>fixture()};});
 const controller=new AbortController();controller.abort();await assert.rejects(API.recommendRaw(s,'https://atelier.example/sensory',controller.signal),{name:'AbortError'});
 assert.equal(calls,0);await API.recommendRaw(s,'https://atelier.example/sensory');API.clearCache();await API.recommendRaw(s,'https://atelier.example/sensory');assert.equal(calls,2);
});

test('public recommendations send the bearer only through the site gateway', async () => {
  const calls = [];
  const { API, s, window, context } = setup(async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => fixture() };
  });
  window.location = { origin: 'https://atelier.example' };
  window.AtelierConfig = { publicDeployment: true };
  const auth = { getSession: async () => ({ data: { session: null } }) };
  context.supabaseClient = { auth };

  await assert.rejects(API.recommendRaw(s, 'https://outside.example'), /passerelle/);
  await assert.rejects(API.recommendRaw(s, 'https://atelier.example/sensory'), /Reconnectez-vous/);
  assert.equal(calls.length, 0);

  auth.getSession = async () => ({ data: { session: { access_token: 'fixture-token' } } });
  await API.recommendRaw(s, 'https://atelier.example/sensory');
  assert.equal(calls[0].url, 'https://atelier.example/sensory/recommend');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer fixture-token');
  assert.equal(calls[0].options.redirect, 'error');
});
