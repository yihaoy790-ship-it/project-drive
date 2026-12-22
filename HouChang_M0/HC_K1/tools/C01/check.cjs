'use strict';
const assert=require('node:assert/strict');
const {keys,render,fromActor,curve}=require('./panel.js'),seed=require('./seed.json');
const get=s=>render(seed,s),first=get();
assert.equal(keys.length,11);
assert.deepEqual(first.total,{hp:120,stam:9,sight:6,mana:6,inspiration:6,power:7,atk:7,mag:6,agi:11,pdef:0,mdef:0});
assert.deepEqual(first.total,first.base);
assert.deepEqual(first.derived,{miss:6,hit:94,crit:15,magicCrit:7.5,pursuit:7,actions:1,walk:2,run:4,view:['郊区与旧城区'],evasionBonusPP:0,free:3,used:3});
for(const [v,miss,crit] of [[3,16.5,7.5],[5,8.5,12.5],[8,4,20],[14,8.5,35],[20,13,50],[22,14.5,55],[28,19,70],[30,20.5,75],[100,22,75]]){
 assert.deepEqual(curve(v),{miss,hit:100-miss,crit,magicCrit:crit/2});
}
for(const [v,n] of [[4,0],[5,1],[13,1],[14,2],[21,2],[22,3]])assert.equal(get({base:{sight:v}}).derived.view.length,n);
for(const [agi,n] of [[14,1],[15,2],[19,2],[20,3],[24,3],[25,4],[30,4]])assert.equal(get({base:{agi}}).derived.actions,n);
assert.throws(()=>get({base:{hp:90}}));assert.throws(()=>get({base:{pdef:1}}));
assert.throws(()=>get({training:true,base:{inspiration:5}}));
assert.throws(()=>get({gear:['Gear-01']}));assert.throws(()=>get({training:true,gear:['Gear-01','Gear-04']}));
assert.throws(()=>get({flatBonuses:{hp:20}}));assert.throws(()=>get({stones:{agi:1}}));
assert.throws(()=>fromActor({...seed.actor,name:'军方总指挥官'}));
const ready=get({training:true,gear:['Gear-02','Gear-03','Gear-04']});
assert.deepEqual([ready.derived.actions,ready.derived.used,ready.derived.free,ready.total.agi,ready.total.sight,ready.total.mag,ready.derived.pursuit],[2,6,0,15,16,31,47]);
assert.equal(ready.derived.walk,2);assert.equal(ready.derived.run,4);
const slow=get({training:true,gear:['Gear-01','Gear-02','Gear-03'],flatBonuses:{guard:2,pdef:1}});
assert.deepEqual([slow.total.agi,slow.total.atk,slow.total.pdef,slow.total.mdef,slow.derived.actions],[13,34,19,12,1]);
const st=get({stones:{sight:2,power:4,mana:1,inspiration:1},current:{mana:2,hp:200,stam:0,sight:0}});
assert.equal(st.derived.pursuit,100);assert.equal(st.derived.free,4);assert.equal(st.total.sight,14);
assert.deepEqual(st.bars,{hp:{now:120,max:120},mana:{now:2,max:26},stam:{now:0,max:9},sight:{kind:'attribute',value:14}});
assert.deepEqual(Object.keys(first.bars),['hp','stam','sight','mana']);
assert.equal(first.bars.sight.value,6);
assert.equal(ready.bars.sight.value,16);
assert.equal(get({base:{sight:32}}).bars.sight.value,32);
assert.equal(get({base:{sight:32}}).derived.crit,75);
assert.equal(get({flatBonuses:{sight:-6}}).derived.view.length,0);
assert.deepEqual(get({base:{mind:15},current:{mind:1,sight:0},flatBonuses:{mind:3}}),first);
assert.equal(get({current:{hp:1,mana:0,stam:0}}).derived.miss,6);
assert(!Object.hasOwn(first.bars.sight,'max'));
assert(!JSON.stringify(first).includes('"mind"'));
assert.deepEqual(get(),first);
console.log('OK C01 | 11 fields | gear / capacity / bars / sight / action thresholds / growth / reset');
for (const k of ['mana','power','inspiration'])assert.throws(()=>get({base:{[k]:16}}));
const fs=require('node:fs'),path=require('node:path');
if(fs.existsSync(path.join(__dirname,'../../core/actors.jsonl'))){
 const records=n=>fs.readFileSync(path.join(__dirname,'../../core/'+n+'.jsonl'),'utf8').trim().split(/\r?\n/).map(t=>JSON.parse(t));
 const actor=records('actors').find(r=>r.id==='C01');
 assert.deepEqual(actor.R1,seed.actor.R1);assert.deepEqual(actor.start,seed.actor.start);
 const all=records('skills');
 for(const skill of seed.skills){
  const official=all.find(r=>r.id===skill.id);
  for (const key of ['name','cost','pre'])assert.deepEqual(official[key],skill[key]);
  assert(!official.ban?.includes(1));
 }
 const preview=fs.readFileSync(path.join(__dirname,'../C01属性面板.html'),'utf8');
 assert(preview.includes(fs.readFileSync(path.join(__dirname,'panel.js'),'utf8')));
 assert.deepEqual(JSON.parse(preview.split('const seed=')[1].split(';\n')[0]),seed);
 console.log('OK K1 actor/skill snapshot, adapter and embedded preview match');
}
