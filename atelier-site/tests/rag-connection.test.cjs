const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function setup(response) {
  const sent=[];
  const window={AtelierScenario:{steps:{product:{chips:['Parfum','Soin du corps']}}},AtelierAPI:{personalRag:async(body)=>{sent.push(body);return response;}}};
  vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../js/rag-connection.js'),'utf8'),{window});
  return {turn:window.AtelierRagConnection.turn,sent};
}
const response={session_id:'session-test',message:'Pour quelle application ?',preferences:{product_type:'cream',notes:['fraise'],excluded_notes:['vanille']},brief_revision:3,choices:['Visage']};
test('conversation sends only message and RAG session, preserving exclusions separately',async()=>{
  const {turn,sent}=setup(response);
  const result=await turn({ragSession:'session-test',id:'account-private',history:['private']},{type:'text',text:'Pour les mains'});
  assert.deepEqual(JSON.parse(JSON.stringify(sent)),[{message:'Pour les mains',session_id:'session-test'}]);
  assert.equal(result.projectUpdates.product,'Crème');
  assert.deepEqual(Array.from(result.projectUpdates.notes),['fraise']);
  assert.deepEqual(Array.from(result.projectUpdates.constraints),['Senteur à éviter : vanille']);
  assert.equal(result.localOnly,true);
  assert.equal(result.confirmBrief,false);
});
test('brief confirmation forwards its revision and sample remains simulated',async()=>{
  const {turn,sent}=setup({...response,review_required:true});
  const result=await turn({ragSession:'session-test'},{type:'action',action:'confirm_brief',briefVersion:3});
  assert.equal(sent[0].confirm_revision,3);
  assert.equal(result.step,'brief-review');
  assert.equal(result.confirmBrief,true);
  await turn({ragSession:'session-test'},{type:'action',action:'simulate_rag_sample',revision:3});
  assert.equal(sent[1].sample_revision,3);
  await turn({}, {type:'action',action:'sample'});
  assert.equal(sent.length,2);
});
test('entry stays local and malformed service responses do not silently simulate',async()=>{
  const {turn,sent}=setup({});
  await turn({firstName:'Test'},null);
  assert.equal(sent.length,0);
  await assert.rejects(turn({},{type:'text',text:'Bonjour'}),/incomplète/);
});
