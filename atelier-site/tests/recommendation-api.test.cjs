const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function setup(fetch){const c={window:{},URL,fetch,AbortController};vm.createContext(c);for(const file of ['sensory-model.js','recommendation-api.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',file),'utf8'),c);return {M:c.window.AtelierSensoryModel,API:c.window.AtelierRecommendationAPI,window:c.window,context:c};}
const criteria=()=>({characters:[],seasons:[],times_of_day:[],required_notes:[],excluded_notes:[]});
const fixture=()=>({query:'Boisé sans vanille',criteria:criteria(),invalid_criteria:criteria(),answer:'Une inspiration.',execution_time:1,total_execution_time:2,recommendations:[{name:'Référence de test',description:'Une inspiration boisée.',family:'Boisé',character:['woody'],seasons:['autumn'],times_of_day:['day'],top_notes:['bergamot'],heart_notes:['cedar'],base_notes:['vetiver']}]});
function state(M){const s=M.create({domain:'Parfumerie fine',category:'Eaux de parfum'});s.direction='Boisé discret';s.exclusions='Vanille';s.story='Un parfum pour le quotidien';M.confirm(s);return s;}
test('season journey summarizes essential choices without inventing image ingredients or exposing commercial metadata',()=>{const {M,API}=setup();const s=M.create({category:'Eaux de parfum'});s.story='Je veux une senteur de fraise';s.seasons=['spring'];s.podium=['fruit'];s.character.presence=20;s.exclusions='Vanille';s.business.market='France';s.business.production='Plus de 5 000 unités';M.confirm(s);const q=API.query(s);assert.match(q,/fraise/);assert.match(q,/printemps/);assert.match(q,/discrète/);assert.match(q,/Vanille/);assert.match(q,/inspirations à interpréter/);assert.doesNotMatch(q,/France|5 000|ananas|passion/);s.requestSentence=' ';assert.throws(()=>M.confirm(s),/3 et 2 000/);});
test('builds the provided request and never sends an unconfirmed brief',()=>{const {M,API}=setup();const s=state(M);const q=API.query(s);assert.match(q,/Boisé discret/);assert.match(q,/senteurs à éviter : Vanille/);assert.equal(q,s.requestSentence);s.direction='Frais';assert.throws(()=>API.query(s),/Confirmez/);});
test('enforces the documented 2000 character limit without silently removing exclusions',()=>{const {M}=setup();const s=state(M);s.direction='a'.repeat(2100);assert.throws(()=>M.confirm(s),/2 000/);assert.match(s.requestSentence,/Vanille/);});
test('normalizes the API route and rejects credentials in URLs',()=>{const {API}=setup();assert.equal(API.endpoint('https://api.example.test/'),'https://api.example.test/recommend');assert.equal(API.endpoint('https://api.example.test/recommend'),'https://api.example.test/recommend');assert.throws(()=>API.endpoint('https://secret:token@api.example.test'));assert.throws(()=>API.endpoint('not a URL'));});
test('maps actual catalogue fields and exposes unsupported criteria',()=>{const {API}=setup();const data=fixture();data.invalid_criteria.excluded_notes=['inconnue'];const turn=API.toTurn(data);assert.equal(turn.blends[0].name,'Référence de test');assert.deepEqual(Array.from(turn.blends[0].base),['vetiver']);assert.match(turn.recommendationWarning,/notes à éviter \(inconnue\)/);assert.equal(turn.blends[0].certification,undefined);});
test('rejects malformed or incomplete service responses',()=>{const {API}=setup();assert.throws(()=>API.toTurn({recommendations:[]}));const data=fixture();data.recommendations[0].top_notes='not an array';assert.throws(()=>API.toTurn(data),/incomplète/);});
test('sends the exact edited and confirmed sentence without session identity',async()=>{let request;const {M,API}=setup(async(url,options)=>{request={url,options};return {ok:true,json:async()=>fixture()};});const s=state(M);s.requestSentence='Je souhaite un parfum marin discret, sans vanille.';assert.equal(M.approved(s),false);M.confirm(s);const result=await API.recommend(s,'https://api.example.test');assert.equal(result.blends.length,1);assert.equal(request.url,'https://api.example.test/recommend');assert.equal(request.options.method,'POST');const body=JSON.parse(request.options.body);assert.deepEqual(Object.keys(body).sort(),['query','semantic_weight','top_k']);assert.equal(body.top_k,3);assert.equal(body.query,s.requestSentence);});
test('HTTP and connection failures are clear and do not invent recommendations',async()=>{const first=setup(async()=>({ok:false,status:422}));await assert.rejects(first.API.recommend(state(first.M),'https://api.example.test'),/422/);const second=setup(async()=>{throw new TypeError('Failed to fetch');});await assert.rejects(second.API.recommend(state(second.M),'https://api.example.test'),/Connexion à l’API impossible/);});


test('caches successful results, isolates returned objects and clears on account change',async()=>{
 let calls=0;const {M,API,window}=setup(async()=>{calls++;return {ok:true,json:async()=>fixture()};});
 const s=state(M);const a=await API.recommend(s,'https://api.example.test');a.blends[0].name='Changed';
 const b=await API.recommend(s,'https://api.example.test');assert.equal(calls,1);assert.equal(b.blends[0].name,'Référence de test');
 window.AtelierSession={get:()=>({id:'another-account'})};await API.recommend(s,'https://api.example.test');assert.equal(calls,2);
 API.clearCache();await API.recommend(s,'https://api.example.test');assert.equal(calls,3);
});
test('shares concurrent identical requests and does not cache failures',async()=>{
 let calls=0,release;const {M,API}=setup(async()=>{calls++;await new Promise(r=>release=r);return {ok:true,json:async()=>fixture()};});
 const s=state(M),a=API.recommend(s,'https://api.example.test'),b=API.recommend(s,'https://api.example.test');
 release();await Promise.all([a,b]);assert.equal(calls,1);
 let failures=0;const failed=setup(async()=>{failures++;return {ok:false,status:503};});
 for(let i=0;i<2;i++)await assert.rejects(failed.API.recommend(state(failed.M),'https://api.example.test'),/503/);
 assert.equal(failures,2);
});
test('cancelling one caller preserves the shared request for the other',async()=>{
 let release;const {M,API}=setup(async()=>{await new Promise(r=>release=r);return {ok:true,json:async()=>fixture()};});
 const s=state(M),controller=new AbortController();
 const a=API.recommend(s,'https://api.example.test',controller.signal),b=API.recommend(s,'https://api.example.test');
 controller.abort();await assert.rejects(a,{name:'AbortError'});release();assert.equal((await b).blends.length,1);
});

test('expires results after thirty minutes and separates changed briefs',async()=>{
 let calls=0;const {M,API,context}=setup(async()=>{calls++;return {ok:true,json:async()=>fixture()};});
 let now=100;context.Date={now:()=>now};const s=state(M);
 await API.recommend(s,'https://api.example.test');now+=30*60*1000;
 await API.recommend(s,'https://api.example.test');assert.equal(calls,2);
 s.requestSentence='Un parfum floral sans vanille';M.confirm(s);
 await API.recommend(s,'https://api.example.test');assert.equal(calls,3);
});
