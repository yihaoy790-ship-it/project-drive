// 存档和历次结果分开。传入 Storage 接口，使 Node 测试不依赖 DOM。
((root,engine)=>{
 'use strict';
 const slot='hou.chang.m0.slot1', book='hou.chang.m0.records';
 const invalid=()=>{throw Error('节点损坏或版本不兼容，未载入。')};
 const list=(arr,check)=>Array.isArray(arr)&&arr.every(check);
 const id=a=>typeof a==='string'&&/^C(0[1-9]|1[0-3])-00[12]$/.test(a);
 function ensure(s){
  if(!s||s.mode!=='dream'||!Number.isInteger(s.period)||s.period<1||s.period>9||s.player!=='C02-001'||typeof s.runId!=='string'||!s.runId||engine.validate(s.doc).length)invalid();
  if((s.hp!==undefined&&(!Number.isInteger(s.hp)||s.hp<1||s.hp>80))||
     (s.mp!==undefined&&(!Number.isInteger(s.mp)||s.mp<0||s.mp>6))||s.locked||s.answered)invalid();
  const map=engine.map(s);
  if(!map||!map.objects.some(o=>o.id===s.dreamBed&&o.kind==='bed'&&o.x===s.x+s.dx&&o.y===s.y+s.dy)||map.objects.some(o=>o.kind==='monster'))invalid();
  if(![s.x,s.y,s.dx,s.dy,s.turns].every(Number.isInteger)||s.turns<0||Math.max(Math.abs(s.dx),Math.abs(s.dy))!==1||map.rows[s.y]?.[s.x]!=='.'||!Number.isFinite(s.stamina)||s.maxStamina!==6||s.stamina<0||s.stamina>s.maxStamina)invalid();
  if(!s.visits||typeof s.visits!=='object'||!Object.values(s.visits).every(v=>Number.isInteger(v)&&v>=0)||!list(s.actors,a=>a&&id(a.id)&&typeof a.alive==='boolean'&&typeof a.changed==='boolean'&&list(a.skills,k=>typeof k==='string'&&/^H\d{3}$/.test(k))))invalid();
  const count=s.period>=4?26:13;
  if(s.actors.length!==count||new Set(s.actors.map(a=>a.id)).size!==count||(count===13&&s.actors.some(a=>!a.id.endsWith('001')))||!s.actors.some(a=>a.id===s.player&&a.alive))invalid();
  return s;
 }
 function get(storage){
  const raw=storage.getItem(slot);
  if(!raw)return null;
  let pack;
  try {pack=JSON.parse(raw)}catch{invalid()}
  if(pack?.format!==1)invalid();
  return ensure(pack.state);
 }
 function save(storage,s){
  if(s?.mode!=='dream'||s.locked||s.answered)throw Error('仅神仆发问、尚未作答时允许存档。');
  const data=JSON.stringify({format:1,state:ensure(s)});
  storage.setItem(slot,data); // 单键写成功才替换，不先删旧档
 }
 function burn(storage,runId){
  if(!runId||get(storage)?.runId!==runId)return false;
  storage.removeItem(slot);return true
 }
 function history(storage){
  const entries=JSON.parse(storage.getItem(book)||'[]');
  if(!list(entries,t=>t&&typeof t.runId==='string'&&['S','A','B','C','DI','DII','E','N'].includes(t.ending)))throw Error('历次记录格式不符。');
  return entries;
 }
 function record(storage,s){
  if(s?.mode!=='end'||!s.runId||!['S','A','B','C','DI','DII','E','N'].includes(s.ending))return false;
  const entries=history(storage);
  if(entries.some(t=>t.runId===s.runId&&t.ending===s.ending))return false;
  entries.push({runId:s.runId,ending:s.ending,period:s.period});
  storage.setItem(book,JSON.stringify(entries));return true;
 }
 const api={save,get,burn,history,record};
 if(typeof module==='object')module.exports=api;else root.HCStore=api;
})(globalThis,typeof module==='object'?require('./engine.js'):HC);
