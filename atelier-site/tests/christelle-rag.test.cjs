const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function setup(){
  const calls=[];
  const window={AtelierConfig:{christelleRagEnabled:true,personalRagEnabled:false}};
  const context={window,AtelierAPI:{chat:async(state,input)=>{calls.push(input);return {message:'À qui est destiné ce parfum ?',step:'ambiance',projectUpdates:{product:'Parfum'}};}}};
  vm.createContext(context);
  for(const name of ['scenario.js','assistant.js']) vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../js',name),'utf8'),context);
  return {run:window.AtelierAssistant.getAssistantTurn,calls};
}
test('Christelle mode calls her native API and keeps conversation local',async()=>{
  const {run,calls}=setup();
  const turn=await run({step:'product'},{type:'text',text:'Un parfum marin'});
  assert.equal(calls.length,1);
  assert.equal(turn.localOnly,true);
  assert.equal(turn.sideQuestion,true);
  assert.equal(turn.projectUpdates.product,'Parfum');
});
test('sample and expert requests cannot produce real orders or false transmissions',async()=>{
  const {run,calls}=setup();
  for(const action of ['sample','expert','request_sample','request_expert']){
    const turn=await run({},{type:'action',action});
    assert.equal(turn.simulated,true);
    assert.equal(turn.localOnly,true);
    assert.match(turn.message,/aucune demande/);
  }
  assert.equal(calls.length,0);
});
