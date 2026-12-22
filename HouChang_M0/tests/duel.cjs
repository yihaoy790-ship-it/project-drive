'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const E=require('../game/engine.js'), D=require('../game/duel.js'), sample=require('../game/sample.js');
let count=0;
function test(name,run){run();console.log('✓',name);count++;}
const cast='引符化火';
function fresh(two=false) {
  const s=E.create(sample);
  s.id='platform';s.x=3;s.y=4;
  if(two) E.map(s).objects.push({id:'next',kind:'monster',size:1,x:12,y:6});
  assert.equal(E.act(s,{type:'use'}).event,'battle');
  return s;
}
test('阶段隔离与起手幂等，公开视图不含对手数值',()=>{
  const m=E.create(sample), first=JSON.stringify(m);
  assert.equal(D.start(m),null);
  assert.equal(D.act(m,'attack').ok,false);
  assert.equal(JSON.stringify(m),first);
  const s=fresh();
  const v=D.start(s);
  assert.deepEqual(v,{hp:80,mp:6,used:2,limit:5,hand:[cast,cast],sealed:false,round:1});
  v.hand.pop();
  assert.deepEqual(D.start(s).hand,[cast,cast]);
  assert.ok(!D.act(s,'win').ok);
  assert.equal(D.view(s).round,1);
  assert.deepEqual(Object.keys(s).filter(k=>!(k in m)).sort(),['hp','mp']);
});
test('调用封存、旧牌可用、实际扣血截断，末击无反击',()=>{
  const s=fresh();
  D.start(s);
  const sealed=D.act(s,'seal');
  assert.deepEqual(sealed.hits,[18]);assert.equal(sealed.hurt,8);
  const snap=D.view(s);
  assert.deepEqual(snap,{hp:72,mp:4,used:2,limit:4,hand:[cast,cast],sealed:true,round:2});
  assert.ok(!D.act(s,'seal').ok);assert.deepEqual(D.start(s),snap);
  assert.deepEqual(D.act(s,'cast').hits,[18]);assert.deepEqual(D.view(s).hand,[cast]);
  const last=D.act(s,'cast');
  assert.deepEqual(last.hits,[13]);assert.equal(last.hurt,0);
  assert.deepEqual([s.mode,s.hp,s.mp,s.enemy,s.period],['map',64,0,null,1]);
  assert.equal(D.view(s),null);assert.ok(!D.act(s,'cast').ok);
  assert.equal(E.act(s,{type:'use'}).event,'dream');
});
test('同动多次弃牌不付费、不补牌、不反击，普攻后一动只补一张',()=>{
  const s=fresh();D.start(s);
  for(let i=0;i<2;i++) {
    const r=D.act(s,'discard');
    assert.ok(r.ok);assert.deepEqual(r.hits,[]);assert.equal(r.hurt,0);
  }
  const snap=D.view(s);
  assert.equal(snap.round,1);assert.deepEqual(snap.hand,[]);
  assert.equal(snap.mp,6);assert.equal(snap.hp,80);
  assert.ok(!D.act(s,'discard').ok);assert.ok(!D.act(s,'cast').ok);
  assert.deepEqual(D.view(s),snap);
  D.act(s,'attack');assert.deepEqual(D.view(s).hand,[cast]);
  D.act(s,'cast');assert.deepEqual(D.view(s).hand,[]);
  assert.ok(D.act(s,'seal').ok);assert.equal(D.view(s).limit,4);
});
test('不足 2 灵性时不打出、不封存、不跳过行动',()=>{
  const s=fresh();s.mp=1;
  const v=D.start(s);assert.ok(!D.act(s,'cast').ok);
  assert.ok(!D.act(s,'seal').ok);assert.deepEqual(D.view(s),v);
  const t=fresh();t.actors.find(a=>a.id===t.player).skills=['H055'];
  assert.deepEqual(D.start(t).hand,[]);assert.ok(!D.act(t,'seal').ok);
  assert.equal(t.mp,6);
});
test('剩余资源跨战，封存按战斗解除，空灵性可普攻胜利',()=>{
  const s=fresh(true);D.start(s);
  for(const cmd of ['seal','cast','cast'])D.act(s,cmd);
  assert.equal(s.mode,'map');E.act(s,{type:'use'});
  const v=D.start(s);assert.deepEqual(v,{hp:64,mp:0,used:2,limit:5,hand:[cast,cast],sealed:false,round:1});
  assert.ok(!D.act(s,'cast').ok);
  for(let i=0;i<7;i++) assert.ok(D.act(s,'attack').ok);
  assert.deepEqual([s.mode,s.hp,s.mp],['map',16,0]);
});
test('致命反击仅扣实际剩余生命，N 后不能续打',()=>{
  const s=fresh();s.hp=3;D.start(s);
  const out=D.act(s,'attack');
  assert.equal(out.hurt,3);assert.equal(s.hp,0);assert.equal(s.mode,'end');
  assert.equal(s.ending,'N');assert.equal(D.start(s),null);assert.ok(!D.act(s,'seal').ok);
});
test('普通脚本入口与 CommonJS 行为一致',()=>{
  const context=vm.createContext({});
  context.window=context;
  for (const file of ['assets/catalog.js','game/engine.js','game/sample.js','tools/skill_model.js','game/duel.js']) {
    vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',file),'utf8'),context,{filename:file});
  }
  const s=fresh();assert.equal(context.HCDuel.start(s).round,1);
  assert.equal(context.HCDuel.act(s,'seal').hurt,8);
  assert.equal(context.HCDuel.view(s).limit,4);
});
console.log('通过 '+count+' 组试靶测试。');
