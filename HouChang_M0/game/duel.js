// 《候场》M0 试靶。依次加载 catalog.js、engine.js、skill_model.js 和本文件。
(function (root, build) {
  'use strict';
  if (typeof module==='object' && module.exports) {
    module.exports=build(require('./engine.js'),require('../assets/catalog.js'),require('../tools/skill_model.js'));
  } else {
    root.HCDuel=build(root.HC,root.HCCatalog,root.HCSkills);
  }
})(globalThis,function (engine,catalog,skills) {
  'use strict';
  // 试靶参数独立于角色表。仅用于确定性联调，不从 R1 的旧攻击白值取伤害。
  const demo = Object.freeze({
    heroPhysical:8, heroMagic:12, spellRatio:1.5, spellMP:2,
    targetHP:49, counterPhysical:8
  });
  const {by}=skills.check(catalog.skills,catalog.actors);
  const hero=catalog.actors.find(a=>a.id==='C02');
  const spell='H018', passive='H055';
  const names=by.get(spell).name;
  const states=new WeakMap();
  const no=text=>({ok:false,text,hits:[],hurt:0});
  function caster(s) {
    return s.actors.find(a=>a.id===s.player);
  }
  function knows(who) {
    return who.skills.includes(passive) && who.skills.includes(spell);
  }
  function view(s) {
    const duel=states.get(s);
    if (s?.mode!=='battle' || !duel || s.enemy!==duel.id) return null;
    const hand=duel.cards;
    const meter=skills.meter(by,hand);
    return {
      hp:s.hp, mp:s.mp, used:meter.used, limit:meter.max,
      hand:hand.hand.map(id=>by.get(id).name),
      sealed:hand.sealed.includes(spell), round:hand.turn
    };
  }
  function start(s) {
    if (s?.mode!=='battle' || !s.enemy || s.player!=='C02-001') return null;
    if (view(s)) return view(s);
    const who=caster(s);
    if (!who?.alive || !engine.map(s).objects.some(o=>o.id===s.enemy && o.kind==='monster')) return null;
    const hp=s.hp===undefined?hero.R1.hp:s.hp;
    const mp=s.mp===undefined?hero.R1['灵性']:s.mp;
    if (!Number.isInteger(hp) || hp<=0 || hp>hero.R1.hp ||
        !Number.isInteger(mp) || mp<0 || mp>hero.R1['灵性']) return null;
    s.hp=hp; s.mp=mp;
    // 本例只开放一项主动术法。H055 由共用技能模型识别为被动。
    const owned=knows(who)?[passive,spell]:[];
    const cards=skills.start(by,hero,owned,hero.R1['灵感'],()=>0);
    states.set(s,{id:s.enemy, cards, remaining:demo.targetHP});
    return view(s);
  }
  function close(s,type) {
    states.delete(s);
    engine.act(s,{type});
    // 击破回图后，若碰到另一名敌人，建立独立新战斗。
    if (s.mode==='battle') start(s);
  }
  function act(s,cmd) {
    if (!['attack','cast','seal','discard'].includes(cmd)) return no('没有这项行动。');
    if (!start(s)) return no('当前没有可执行的战斗行动。');
    const duel=states.get(s), cards=duel.cards;
    const pos=cards.hand.indexOf(spell);
    if (cmd==='discard' || cmd==='cast') {
      if (pos<0) return no('手中没有「'+names+'」拓本。');
    }
    if (cmd==='discard') {
      skills.act(by,cards,'discard',pos);
      return {ok:true,text:'已弃一张拓本。本动仍可行动。',hits:[],hurt:0};
    }
    const spellAction=cmd==='cast' || cmd==='seal';
    if (spellAction) {
      if (!knows(caster(s)) || !cards.pool.includes(spell)) return no('无法施放这项技能。');
      if (cmd==='seal' && cards.sealed.includes(spell)) return no('本战已调用过这份原件。');
      if (s.mp<demo.spellMP) return no('灵性不足，无法施放。');
    }
    // 所有检查在提交之前完成。旧拓本可在原件封存后继续使用。
    if (cmd==='seal') skills.act(by,cards,'seal',spell);
    else if (cmd==='cast') skills.act(by,cards,'play',pos);
    else skills.act(by,cards,'pass');
    if (spellAction) s.mp-=demo.spellMP;
    const damage=Math.floor(spellAction?demo.heroMagic*demo.spellRatio:demo.heroPhysical);
    const hit=Math.min(duel.remaining,damage);
    duel.remaining-=hit;
    const text=cmd==='seal'?'原件已封存。':cmd==='cast'?'引符化火。':'普通攻击。';
    if (duel.remaining===0) {
      close(s,'win');
      return {ok:true,text:text+'对方倒下了。',hits:[hit],hurt:0};
    }
    const hurt=Math.min(s.hp,demo.counterPhysical);
    s.hp-=hurt;
    if (s.hp===0) {
      close(s,'lose');
      return {ok:true,text:text+'你倒下了。',hits:[hit],hurt};
    }
    skills.act(by,cards,'next',null,()=>0);
    return {ok:true,text:text+'对方反击。',hits:[hit],hurt};
  }
  return Object.freeze({start,view,act});
});
