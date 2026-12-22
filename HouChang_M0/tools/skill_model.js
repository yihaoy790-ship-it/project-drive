/* 试配用规则。无 DOM，无存档读写。 */
(function (root) {
  "use strict";
  const need=(ok,text)=>{if(!ok)throw new Error(text)};
  const has=(x,n)=>typeof x==='string' && !!x.trim() && x.length<=n;
  const key=id=>typeof id==='string' && /^(H[0-9]{3,6}|M[0-9]{2,6})$/.test(id);

  function check(rows,actors=[]) {
    need(Array.isArray(rows)&&rows.length&&rows.length<=5000,'需要 1～5000 项技能的完整数组');
    const by=new Map(), numbers=new Map(), pending=[], next=new Map(), count=new Map();
    for(const a of rows){
      need(a&&key(a.id),'技能键须形如 H018 或 M01');
      const h=a.id;
      need(!by.has(h),h+' 编号重复');
      need(has(a.name,55)&&(has(a.branch,55)||h.startsWith('M')&&a.branch==null)&&has(a.effect,6000),h+' 需要名称、分支、说明');
      need(Array.isArray(a.pre)&&a.pre.length<=100&&a.pre.every(key)&&a.pre.length===new Set(a.pre).size,h+' 前置格式有误或重复');
      need(typeof a.visible==='boolean'&&typeof a.learnable==='boolean',h+' 需明确是否可见、可学');
      if(a.active!=null)need(typeof a.active==='boolean',h+' 主动类型应为布尔值');
      need(!(a.active===true&&['H055','H006'].includes(h)),h+' 为已知前置或被动，不能作为主动招式');
      if(a.token!=null)need(has(a.token,100),h+' 信物名称有误');
      if(a.ban!=null)need(Array.isArray(a.ban)&&a.ban.every(i=>Number.isInteger(i)&&i>0&&i<=13),h+' 体质限制应为 1～13 的编号数组');
      if(a.no!=null){
        need(Number.isSafeInteger(a.no)&&a.no>=1&&a.no<=999999,h+' 公共编号无效');
        need(!numbers.has(a.no),h+' 与 '+numbers.get(a.no)+' 公共编号重复');
        numbers.set(a.no,h);
      }
      if(a.cost==null)pending.push(h);
      else need(Number.isInteger(a.cost)&&a.cost>=1&&a.cost<=4,h+' 灵感须为 1～4 或留空');
      by.set(h,a); next.set(h,[]);count.set(h,a.pre.length);
    }
    for(const a of rows)for(const p of a.pre){
      need(by.has(p),a.id+' 前置缺失 '+p);next.get(p).push(a.id);
    }
    const stack=rows.filter(a=>!a.pre.length).map(a=>a.id);
    for(const h of stack)for(const child of next.get(h)){
      count.set(child,count.get(child)-1);if(!count.get(child))stack.push(child);
    }
    if(stack.length!==rows.length){
      const seen=new Set(),path=[];
      let h=rows.find(a=>count.get(a.id)>0).id;
      while(!seen.has(h)){seen.add(h);path.push(h);h=by.get(h).pre.find(id=>count.get(id)>0)}
      throw new Error('前置成环 '+path.slice(path.indexOf(h)).concat(h).join(' → '));
    }
    for(const a of actors)for(const h of a.start)need(by.get(h)?.cost!=null,a.id+' 起始技能 '+h+' 缺失或无费用');
    return {by,next,pending};
  }
  function active(a){
    if(!a||!a.visible||!a.learnable||!a.id.startsWith('H')||a.cost==null||['H006','H055'].includes(a.id))return false;
    return a.active??(Array.isArray(a.R1)||['H042','H047','H079','H080','H081','H082','H083'].includes(a.id));
  }
  function cost(by,ids){return ids.reduce((sum,id)=>sum+by.get(id).cost,0)}
  function reason(by,actor,owned,limit,a,permit=false){
    if(owned.includes(a.id))return '已掌握';
    if(!a.visible||!a.learnable||!a.id.startsWith('H'))return '非常规可学项';
    if(a.cost==null)return '占用待填';
    if(a.via||a.id==='H086')return '限特殊授予';
    if(a.ban?.includes(Number(actor.id.slice(1))))return '体质限制';
    const miss=a.pre.filter(h=>!owned.includes(h));
    if(miss.length)return '缺少 '+miss.join('、');
    if(cost(by,owned)+a.cost>limit)return '个人灵感不足';
    if(!permit&&a.token)return '需信物「'+a.token+'」';
    if(!permit&&a.id==='H055')return '需灵性凝结物';
    return '';
  }
  function start(by,actor,owned,limit,rng=Math.random){
    need(Number.isInteger(limit)&&limit>0&&limit<=99,'试配灵感范围为 1～99');
    const pool=[...new Set(owned)].filter(h=>active(by.get(h)));
    const state={actor:actor.id,pool,base:limit,hand:[],sealed:[],turn:1,finished:false,skip:null,redraw:false};
    draw(by,state,true,rng);
    return state;
  }
  function meter(by,s){const max=Math.max(0,s.base-cost(by,s.sealed)), used=cost(by,s.hand);return {max,used,free:Math.max(0,max-used),over:Math.max(0,used-max)}}
  function draw(by,s,full,rng){
    const dealt=[];
    do{
      const free=meter(by,s).free;
      const candidates=s.pool.filter(h=>!s.sealed.includes(h)&&(full||s.skip!==h)&&by.get(h).cost<=free&&s.hand.filter(i=>i===h).length<2);
      if(!candidates.length)break;
      const h=candidates[Math.floor(rng()*candidates.length)];
      s.hand.push(h);dealt.push(h);
    }while(full);
    s.skip=null;s.redraw=false;
    return dealt;
  }
  function act(by,s,action,item,rng=Math.random){
    if(action==='next'){
      need(s.finished,'先完成这一动');s.turn++;s.finished=false;
      return draw(by,s,s.redraw,rng);
    }
    need(!s.finished,'请先进入下一动');
    if(action==='seal'){
      need(s.pool.includes(item)&&!s.sealed.includes(item),'未掌握、非主动或已封存');s.sealed.push(item);
    }else if(['play','discard'].includes(action)){
      need(Number.isInteger(item)&&item>=0&&item<s.hand.length,'手牌已变化');
      const [id]=s.hand.splice(item,1);
      if(action==='discard')return [];
      s.skip=id;
    }else if(action==='swap'){s.hand=[];s.redraw=true}
    else need(action==='pass','未知操作');
    s.finished=true;return [];
  }
  const api={check,reason,active,start,act,meter,cost};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.HCSkills=api;
})(globalThis);
