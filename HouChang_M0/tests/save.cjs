const assert=require('node:assert/strict'), e=require('../game/engine.js'), demo=require('../game/sample.js'), store=require('../game/save.js');
const mem=new Map(), db={setItem:(k,v)=>mem.set(k,v),getItem:k=>mem.get(k)||null,removeItem:k=>mem.delete(k)};
function start(){
 const s=e.create(demo);s.runId='demo';
 e.act(s,{type:'step',dx:-1,dy:0});return s;
}
let s=start();assert.throws(()=>store.save(db,s));assert.equal(store.get(db),null);
e.act(s,{type:'use'});store.save(db,s);assert.deepEqual(store.get(db),s);
s.actors[0].skills.length=0;assert.notDeepEqual(store.get(db),s);
e.act(s,{type:'wake'});e.act(s,{type:'use'});assert.throws(()=>store.save({...db,setItem(){throw Error('Quota')}},s));assert.equal(store.get(db).period,1);
s.answered=true;assert.throws(()=>store.save(db,s));delete s.answered;
store.save(db,s);assert.equal(store.get(db).period,2);assert.equal(mem.size,1);
for(let i=2;i<9;i++){
 e.act(s,{type:'wake'});e.act(s,{type:'use'});store.save(db,s);assert.deepEqual(store.get(db),s);
}
e.act(s,{type:'wake'});assert.equal(s.ending,'A');assert(store.record(db,s));assert(!store.record(db,s));assert.equal(store.get(db).period,9);
assert.equal(store.burn(db,'not-demo'),false);assert(store.get(db));assert.equal(store.burn(db,'demo'),true);assert.equal(store.get(db),null);assert.equal(store.history(db).length,1);
assert.throws(()=>store.get({getItem:()=>'{x'}));console.log('通过 · 神仆单节点，拒绝非法保存，覆盖失败，读档复原，烧档按局号，记录独立');
