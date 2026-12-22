/* 候场 C01 面板适配器。无 DOM 依赖。百分数输出使用百分点。 */
(function(root){
"use strict";
const keys=['hp','stam','sight','mana','inspiration','power','atk','mag','pdef','mdef','agi'];
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function valid(v,key){
 if(!Number.isFinite(v))throw new TypeError('数值无效 '+key);
 return v;
}
function fromActor(actor,trial={mag:6,agi:11}){
 if(actor.id!=='C01'||actor.name!=='灵异警察')throw new Error('仅供角色表 C01 使用');
 const a=actor.R1;
 return {hp:a.hp,stam:a.体力,sight:a.灵视,mana:a.灵性,inspiration:a.灵感,
 power:a.灵力,atk:a.体质,mag:trial.mag,pdef:0,mdef:0,agi:trial.agi};
}
function curve(v){
 const crit=Math.min(75,2.5*v);
 const miss=v<=8?4+0.5*(8-v)**2:Math.min(22,4+0.75*(v-8));
 return {miss,hit:100-miss,crit,magicCrit:crit/2};
}
function render(seed,state={}){
 let {actor,skills,gear,trial,steps}=seed;
 const initial=fromActor(actor,trial), base={...initial}, equip={}, delta={}, total={};
 const patch=state.base||{}, stones=state.stones||{};
 for(const k in patch){
  if(k==="mind")continue; // 忽略旧导出中的废弃字段
  if(!keys.includes(k))throw new Error('不支持的基础值 '+k);
  base[k]=valid(patch[k],k);
  if(base[k]<0||!Number.isInteger(base[k]))throw new RangeError(k);
 }
 if(![80,100,120].includes(base.hp)||base.mdef!==0||base.pdef!==0)throw new Error('HP 档位或白板双防不符');
 if(['mana','power','inspiration'].some(k=>base[k]>15))throw new Error('初始值上限为 15，成长请用四灵加点。');
 const learnt=[...new Set([...actor.start,...(state.training?seed.training:[])])];
 const pool=new Map(skills.map(x=>[x.id,x]));
 let used=0;
 for(const id of learnt){
  const s=pool.get(id);
  if(!s||s.pre.some(p=>!learnt.includes(p))||!Number.isInteger(s.cost))throw new Error('前置或灵感费用缺失 '+id);
  used+=s.cost;
 }
 const worn=[...new Set(state.gear||[])], occupied=new Set();
 for(const id of worn){
  const item=gear.find(x=>x.id===id);
  if(!item||occupied.has(item.slot))throw new Error('装备无效或槽位冲突 '+id);
  if(item.slot==='two'&&!learnt.includes('H048'))throw new Error('需要上肢健硕');
  occupied.add(item.slot);
  for(const [k,v] of Object.entries(item.mods))equip[k]=(equip[k]||0)+valid(v,k);
 }
 // 外部只接收已确定以点数表示的主动加成，或被动、增益。旧百分比装备不可直接传入。
 const buff={...state.flatBonuses};
 delete buff.mind;
 for(const [k,v] of Object.entries(buff)){
  valid(v,k);
  if(![...keys,'guard','eva','pursuitPP'].includes(k)||k==='hp')throw new Error('未映射的加成 '+k);
 }
 const growth={};
 for(const [k,v] of Object.entries(stones)){
  if(!has(steps,k)||!Number.isInteger(v)||v<0)throw new Error('无效成长 '+k);
  growth[k]=steps[k]*v;
 }
 for(const k of keys){
  const common=(k==='pdef'||k==='mdef')?(buff.guard||0):0;
  total[k]=Math.max(0,base[k]+(growth[k]||0)+(equip[k]||0)+(buff[k]||0)+common);
  delta[k]=total[k]-base[k];
 }
 if(total.inspiration<used)throw new Error('灵感额度不足');
 const bars={};
 for(const k of ['hp','stam','sight','mana']){
  if(k==='sight'){
   bars.sight={kind:'attribute',value:total.sight};
   continue;
  }
  const cur=state.current?.[k]??total[k];
  bars[k]={now:clamp(valid(cur,k),0,total[k]),max:total[k]};
 }
 const walk=learnt.includes('H060')?2.5:learnt.includes('H045')?2:1.5;
 const actions=1+[15,20,25].filter(t=>total.agi>=t).length;
 const view=seed.gates.filter(g=>total.sight>=g.v).map(g=>g.label);
 const derived={...curve(total.sight),pursuit:clamp(total.power+(equip.pursuitPP||0)+(buff.pursuitPP||0),0,100),
  actions,walk,run:walk*2,view,evasionBonusPP:buff.eva||0,free:total.inspiration-used,used};
 return {schema:'HouChang.C01.panel.2',version:'试配',character:actor.id,name:actor.name,
  mode:state.training?'场景试配':'原始开局',base,growth,gear:worn,equipmentBonus:equip,flatBonuses:{...buff},
  delta,total,bars,learnt,derived,confidence:seed.notes};
}
const api={keys,fromActor,curve,render};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.HCPanel=api;
})(globalThis);
