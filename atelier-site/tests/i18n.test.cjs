const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..');
function setup(language='fr',blockedStorage=false){
 const c={window:{},localStorage:{getItem(){if(blockedStorage)throw Error('blocked');return language;}}};
 vm.createContext(c);
 for(const name of ['i18n-en.js','i18n.js','sensory-model.js'])vm.runInContext(fs.readFileSync(path.join(root,'js',name),'utf8'),c);
 return {i18n:c.window.AtelierI18n,M:c.window.AtelierSensoryModel};
}
test('defaults to French and restores only a supported saved language',()=>{
 assert.equal(setup().i18n.language,'fr');assert.equal(setup('en').i18n.language,'en');
 assert.equal(setup('de').i18n.language,'fr');assert.equal(setup('en',true).i18n.language,'fr');
});
test('translates interface labels and dynamic accessibility text without translating unknown content',()=>{
 const {i18n}=setup('en');
 assert.equal(i18n.t('Confirmer mon brief'),'Confirm my brief');
 assert.equal(i18n.t('Écran 9 · Vos contraintes et votre projet'),'Screen 9 · Your requirements and project');
 assert.equal(i18n.t('Écouter : Un chat qui ronronne'),'Listen: A purring cat');
 assert.equal(i18n.t('Parfumerie fine · Parfums de luxe'),'Fine fragrance · Luxury fragrances');
 assert.equal(i18n.t('Mon idée personnelle, sans vanille'),'Mon idée personnelle, sans vanille');
 assert.equal(i18n.t('Confirmer mon brief','fr'),'Confirmer mon brief');
});
test('personalisation preserves the actual name in both languages',()=>{
 const {i18n,M}=setup('en');
 assert.match(i18n.t(M.ideaAcknowledgement('Christelle')),/^Thank you, Christelle,/);
 assert.match(i18n.t(M.guidedIntroduction('Maba')),/^No worries, Maba,/);
});
test('English brief templates preserve customer wording and confirmed content',()=>{
 const {M}=setup('en');const s=M.create({category:'Parfums de luxe'});
 s.story='Je veux une fraise fraîche';s.exclusions='vanille';s.seasons=['summer'];
 M.confirm(s);assert.match(s.requestSentence,/^I would like to create a premium fragrance/);
 assert.match(s.requestSentence,/Je veux une fraise fraîche/);assert.match(s.requestSentence,/scents to avoid: vanille/);
 assert.match(s.requestSentence,/Summer/);assert.equal(M.approved(s),true);
 const saved=s.requestSentence;M.prepareSentence(s);assert.equal(s.requestSentence,saved);
});
test('English negative wording also filters catalogue references',()=>{
 const {M}=setup('en');const s=M.create({category:'Eaux de parfum'});s.story='a woody perfume without vanilla';M.confirm(s);
 assert.equal(M.references(s,[{id:'one',top:['vanilla'],heart:[],base:[],description:'Woody'}]).length,0);
});
test('full brief translates headings and controlled choices while preserving free text',()=>{
 const {M,i18n}=setup('en');const s=M.create({domain:'Parfumerie fine',category:'Parfums de luxe'});
 s.story='Une histoire personnelle en français';s.exclusions='pas de vanille';s.seasons=['summer'];
 const text=i18n.brief(M.summary(s));
 assert.match(text,/PROJECT BRIEF/);assert.match(text,/Area : Fine fragrance/);
 assert.match(text,/Seasons : Summer/);assert.match(text,/Your story : Une histoire personnelle en français/);
 assert.match(text,/Scents to avoid : pas de vanille/);
});
test('all client pages load the same language controls and dictionary once',()=>{
 for(const file of ['index.html','connexion.html','creer-projet.html','mes-projets.html','commandes.html','messages.html','profil.html']){
  const html=fs.readFileSync(path.join(root,file),'utf8');
  assert.equal((html.match(/src="js\/i18n.js"/g)||[]).length,1,file);
  assert.ok(html.indexOf('src="js/i18n-en.js"')<html.indexOf('src="js/i18n.js"'),file);
 }
});
