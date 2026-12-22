'use strict';
const assert=require('node:assert/strict');
const HC=require('../game/engine.js'), sample=require('../game/sample.js');
const clone=x=>JSON.parse(JSON.stringify(x)), start=()=>HC.create(sample);
const act=(s,type,args)=>HC.act(s,{type,...args});
const step=(s,dx,dy,run=false)=>act(s,'step',{dx,dy,run});
const turn=(s,dx,dy)=>act(s,'turn',{dx,dy});
const position=s=>[s.id,s.x,s.y];
const obj=(s,id)=>HC.map(s).objects.find(o=>o.id===id);
const where=(s,id)=>s.actors.find(a=>a.id===id);
let count=0;
function test(name,run) {run(); console.log('✓', name); count++;}
function toGate(s) {
  step(s,0,1); turn(s,1,0);
  assert.equal(act(s,'use').event,'door');
  for (let i=0;i<6;i++) assert.ok(step(s,1,0).ok);
  assert.deepEqual(position(s),['office',11,4]);
}
function attack(s) {
  toGate(s);
  assert.equal(act(s,'use').event,'transfer');
  assert.deepEqual(position(s),['platform',2,4]);
  step(s,1,0);
  assert.equal(act(s,'use').bed,true);
  assert.equal(s.mode,'battle');
}
function night(s) {
  assert.equal(act(s,'use').event,'dream');
  assert.equal(act(s,'wake').ok,true);
}
test('输入校验、占格与跨图引用',()=>{
  assert.deepEqual(HC.validate(sample),[]);
  const cyclic=clone(sample);cyclic.extra=cyclic;
  const bad=[null,[],undefined,{maps:[null]},cyclic];
  for(const corrupt of [
    m=>m.id='constructor',m=>m.name='<img>',m=>m.objects[0].id='ironDoor',
    m=>m.objects[1].open=1,m=>m.objects[0].y=4,m=>m.objects[3].to='missing',
    m=>m.objects[3].landings=[[2,4],[4,0]],m=>m.objects[3].landings=[[2.5,4]],
    m=>m.objects.push({id:'giant',kind:'monster',x:4,y:2,size:2}),
    m=>m.objects.push({id:'giant',kind:'monster',x:4,y:5,size:3}),
    m=>m.rows[1]+='.',m=>m.spawn=[1,7],m=>m.spawn=[3,3],m=>m.spawn=[3.5,2]
  ]) {const d=clone(sample);corrupt(d.maps[0]);bad.push(d);}
  for(const invalid of bad) {
    assert.ok(HC.validate(invalid).length>0);
    assert.throws(()=>HC.create(invalid));
  }
});
test('探查与交互分离，复查次数只计有效操作',()=>{
  const s=start();
  assert.ok(!act(s,'use').ok); assert.deepEqual(s.visits,{});
  assert.equal(act(s,'probe').event,'probe');
  const t=clone(s);assert.equal(act(t,'probe').event,'knock');
  assert.equal(t.visits.cement,2);assert.equal(s.visits.cement,1);
  assert.equal(act(t,'probe').event,'probe');
  turn(s,1,1);assert.ok(!act(s,'use').ok);assert.ok(!act(s,'probe').ok);
  assert.equal(s.visits.cement,1);assert.equal(obj(s,'officeDoor').open,false);
  turn(s,-1,1);assert.ok(step(s,-1,1).ok);
  turn(s,1,-1);assert.ok(!act(s,'use').ok);
});
test('封角不斜走，八向不耗时转身，倒退不回头',()=>{
  const s=start();
  assert.ok(!step(s,1,1,true).ok);assert.equal(s.stamina,6);
  assert.ok(!step(s,2,0).ok);assert.ok(!step(s,0,0).ok);
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy){
    assert.equal(turn(s,dx,dy).ms,0);assert.deepEqual(position(s),['office',5,3]);
  }
  turn(s,1,-1);
  const r=act(s,'back',{run:true});
  assert.ok(Math.abs(r.ms-800*Math.SQRT2/1.5)<1e-9);
  assert.equal(s.stamina,6);assert.deepEqual(position(s),['office',4,4]);
  assert.deepEqual([s.dx,s.dy],[1,-1]);
  turn(s,1,0);step(s,1,0);act(s,'use');
  assert.equal(obj(s,'officeDoor').open,true);
  assert.equal(start().doc.maps[0].objects[1].open,false);
  step(s,0,-1);assert.ok(!step(s,1,1,true).ok);
});
test('最后一格可跑完，静止恢复、受阻无消耗',()=>{
  const s=start();s.stamina=.1;
  assert.equal(step(s,1,0,true).noise,0);assert.equal(s.stamina,.1);
  const r=step(s,-1,1,true);
  assert.ok(r.ok && r.noise===6 && s.exhausted);
  assert.equal(s.stamina,0);
  assert.ok(!step(s,0,-1).ok);assert.ok(!act(s,'back').ok);
  assert.ok(!act(s,'recover',{ms:Infinity}).ok);
  for(let i=0;i<29;i++) act(s,'recover',{ms:100});
  assert.ok(s.exhausted);
  act(s,'recover',{ms:100});
  assert.ok(!s.exhausted && s.stamina===6);
});
test('声路正向、门附加成本、实墙与更短绕行',()=>{
  const s=start(), m=HC.map(s);
  assert.equal(HC.sound(m,[4,4],[8,4]),7);
  assert.equal(HC.sound(m,[5,4],[8,4]),6);
  obj(s,'officeDoor').open=true;
  assert.equal(HC.sound(m,[4,4],[8,4]),4);
  m.rows[4]='#.....#.......#';assert.equal(HC.sound(m,[4,4],[8,4]),Infinity);
  m.rows[4]='#.............#';m.rows[5]=m.rows[4];obj(s,'officeDoor').open=false;
  assert.equal(HC.sound(m,[4,4],[8,4]),6);
});
test('转场失败无损，按顺序使用备用落点，普通门保留状态',()=>{
  const s=start();toGate(s);
  const port=obj(s,'toPlatform');port.landings=[[4,4],[10,2]];
  const snapshot=clone(s);assert.ok(!act(s,'use').ok);assert.deepEqual(s,snapshot);
  port.landings.push([2,4],[2,5]);
  assert.ok(act(s,'use').ok);assert.equal(s.turns,1);
  assert.deepEqual(position(s),['platform',2,4]);
  turn(s,-1,0);act(s,'use');assert.equal(s.turns,2);
  assert.equal(obj(s,'officeDoor').open,true);
  const p=obj(s,'toPlatform');p.to='office';p.landings=[[1,1]];
  turn(s,1,0);act(s,'use');assert.equal(s.turns,3);
  assert.deepEqual(position(s),['office',1,1]);
});
test('同图隔门的怪物打断睡眠，战果不自动入梦',()=>{
  const s=start();attack(s);
  assert.equal(s.enemy,'lurker');assert.equal(s.period,1);
  for(const type of ['probe','use','wake','back','turn','recover'])assert.ok(!act(s,type).ok);
  const death=clone(s);act(death,'lose');assert.equal(death.ending,'N');
  assert.equal(where(death,'C02-001').alive,false);assert.ok(!act(death,'win').ok);
  act(s,'win');assert.equal(s.mode,'map');assert.equal(s.period,1);assert.ok(!act(s,'win').ok);
  assert.equal(act(s,'use').event,'dream');
  const snapshot=clone(s);
  assert.equal(snapshot.dreamBed,'bench');assert.equal(snapshot.period,1);
  assert.ok(!act(s,'use').ok);act(s,'wake');assert.equal(s.period,2);
  assert.ok(!act(s,'wake').ok); assert.equal(s.period,2);assert.equal(snapshot.period,1);
});
test('多怪从床算占地最近格，同距先小编号，重新用床才重选；运行地图可校验',()=>{
  const s=start();toGate(s);act(s,'use');step(s,1,0);
  HC.map(s).rows[6]="#......#..##..#";
  HC.map(s).objects.push(
    {id:'b',kind:'monster',x:4,y:6,size:1},
    {id:'a',kind:'monster',x:6,y:4,size:1},
    {id:'z',kind:'monster',x:5,y:2,size:2}
  );
  for(const id of ['z','a','b','lurker']) {
    assert.deepEqual(HC.validate(s.doc),[]);
    assert.equal(act(s,'use').event,'battle');assert.equal(s.enemy,id);
    act(s,'win');assert.equal(s.mode,'map');assert.equal(s.period,1);
  }
  assert.equal(act(s,'use').event,'dream');assert.deepEqual(HC.validate(clone(s).doc),[]);
});
test('近身触发采用 2×2 全占格，接触时不会与玩家互穿',()=>{
  const s=start();toGate(s);act(s,'use');
  s.x=13;s.y=3;
  const r=step(s,-1,0);assert.ok(r.encounter);
  assert.equal(s.enemy,'lurker');assert.equal(s.x,12);assert.equal(s.mode,'battle');
});
test('04 生成 13 个个体，死者不复制，技能独立，装备与道具不继承',()=>{
  const s=start();step(s,-1,0);night(s);night(s);
  const p=where(s,'C02-001'),a=where(s,'C01-001'),v=where(s,'C03-001');
  p.items.push('I');p.gear.push('A');a.alive=false;v.changed=true;
  a.skills.push('dead');v.skills.push('changed');
  act(s,'use');p.skills.push('new');act(s,'wake');
  assert.equal(s.period,4);assert.equal(s.actors.length,26);
  const d=where(s,'C02-002');assert.deepEqual(d.skills,p.skills);
  assert.deepEqual(d.gear,[]);assert.deepEqual(d.items,[]);
  assert.ok(!where(s,'C01-002').skills.includes('dead'));
  assert.ok(!where(s,'C03-002').skills.includes('changed'));
  d.skills.push('later');assert.ok(!p.skills.includes('later'));
  while(s.period<10)night(s);
  assert.equal(s.actors.length,26);assert.equal(s.mode,'end');assert.equal(s.ending,'DII');
});
test('第四天只作结算，S 优先于 A，不能继续推进',()=>{
  const s=start();step(s,-1,0);
  for(let i=1;i<9;i++)night(s);
  assert.equal(s.period,9);assert.equal(s.ending,null);
  const t=clone(s);t.hasS=true;night(t);night(s);
  assert.equal(t.ending,'S');assert.equal(s.ending,'A');assert.ok(!act(s,'wake').ok);
});
console.log('通过 '+count+' 组引擎测试。');
