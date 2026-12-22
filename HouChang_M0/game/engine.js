// 候场 M0。单层、单一玩家、离散落脚。浏览器与 Node 执行同一实现。
(function (root) {
  'use strict';

  const isRecord = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const idOK = x => typeof x === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(x)
    && !(x in Object.prototype) && x !== 'prototype';
  const pair = x => Array.isArray(x) && x.length === 2 && Number.isInteger(x[0]) && Number.isInteger(x[1]);
  const direction = (x,y) => pair([x,y]) && Math.max(Math.abs(x),Math.abs(y)) === 1;
  const types = new Set(['echo','door','bed','portal','monster']);
  const at = (m,x,y) => m.rows[y]?.[x];
  const span = o => o.kind === 'monster' ? o.size : 1;
  function objectAt(m,x,y) {
    return m.objects.find(o => x >= o.x && y >= o.y && x < o.x+span(o) && y < o.y+span(o));
  }

  function inspect(doc) {
    if (!isRecord(doc) || !Array.isArray(doc.maps) || !doc.maps.length)
      return ['需要至少一张整图。'];
    const errors = [], maps = new Map(), allIDs = new Set(), links = [];
    if (doc.version !== 1) errors.push('仅支持地图格式 version 1。');
    for (const [i,m] of doc.maps.entries()) {
      if (!isRecord(m)) { errors.push('第 '+(i+1)+' 张地图格式错误。'); continue; }
      const label = idOK(m.id) ? m.id : '第 '+(i+1)+' 张地图';
      const report = msg => errors.push(label+' · '+msg);
      if (!idOK(m.id)) report('地图编号无效。');
      else if (maps.has(m.id)) report('整图编号重复。');
      else maps.set(m.id, m);
      if (typeof m.name !== 'string' || !m.name.trim() || Array.from(m.name).length > 40 ||
          /[<>\u0000-\u001f\u007f]/.test(m.name))
        report('名称需为 1 至 40 字纯文本，不能含尖括号或控制字符。');
      if (!Array.isArray(m.rows) || m.rows.length < 5 || m.rows.length > 36 ||
          typeof m.rows[0] !== 'string' || m.rows[0].length < 5 || m.rows[0].length > 48 ||
          Array.from(m.rows).some(r => typeof r !== 'string' || r.length !== m.rows[0].length || /[^.#~]/.test(r))) {
        report('应为 5×5 至 48×36 的等宽地图，只用 . # ~ 。');
        continue;
      }
      const occupied = new Map();
      if (!pair(m.spawn) || at(m,...m.spawn) !== '.') report('出生点须为图内完整的空地坐标。');
      else occupied.set(m.spawn.join(','), '出生点');
      if (!Array.isArray(m.objects)) { report('缺少对象列表 objects。'); continue; }
      for (const [j,o] of m.objects.entries()) {
        const key = isRecord(o) && idOK(o.id) ? o.id : '对象 '+(j+1);
        const fault = text => report(key+' · '+text);
        if (!isRecord(o)) {fault('需填写对象。');continue;}
        if (!idOK(o.id)) fault('编号须以字母起始，仅用字母、数字、下划线及横线，最长 40 位且不能是保留名。');
        else if (allIDs.has(o.id)) fault('对象编号在整包重复。');
        else allIDs.add(o.id);
        if (!types.has(o.kind)) {fault('不支持的对象类型。'); continue;}
        if (o.kind === 'door' && typeof o.open !== 'boolean') fault('普通门须指定布尔值 open。');
        if (o.kind === 'portal') links.push({o,fault});
        if (![1,2].includes(span(o))) {fault('怪物占格 size 只能为 1 或 2。');continue;}
        if (!pair([o.x,o.y])) {fault('对象位置须为整数。');continue;}
        for (let a=0;a<span(o);a++) for (let b=0;b<span(o);b++) {
          const x=o.x+a, y=o.y+b, cell=x+','+y;
          const tile = o.kind==='echo' ? '#' : '.';
          if (at(m,x,y) !== tile) fault('('+cell+') 必须是'+(tile==='#'?'实墙。':'整块地面。'));
          if (occupied.has(cell)) fault('('+cell+') 与'+occupied.get(cell)+'重叠。');
          else occupied.set(cell,key);
        }
      }
    }
    if (!maps.has(doc.start)) errors.push('起始整图 start 不存在。');
    for (const {o,fault} of links) {
      const target=maps.get(o.to);
      if (!target) {fault('目标地图不存在。');continue;}
      if (!Array.isArray(o.landings) || !o.landings.length) {fault('请指定至少一处落点。'); continue;}
      for (const [i,landing] of o.landings.entries()) {
        if (!pair(landing) || !Array.isArray(target.rows) || at(target,...landing) !== '.')
          fault('第 '+(i+1)+' 个落点必须是目标图内的完整地面。');
      }
    }
    return errors;
  }

  function validate(doc) {
    try {
      const errors = inspect(doc);
      if (!errors.length) JSON.stringify(doc);
      return errors;
    } catch (_) { return ['地图内容须可保存为普通 JSON。']; }
  }

  // 声响只走正向格。轻量桶队列按累计成本递增，允许绕开一扇关闭的门。
  function sound(m,source,target) {
    if (!pair(source) || !pair(target) || at(m,...source)!=='.' || at(m,...target)!=='.') return Infinity;
    const width=m.rows[0].length, n=width*m.rows.length;
    const id=(x,y)=>y*width+x;
    const fee=new Uint8Array(n).fill(1);
    for (const o of m.objects) {
      if (o.kind==='door' && !o.open) fee[id(o.x,o.y)]=4;
      if (o.kind==='portal') fee[id(o.x,o.y)]=0;
    }
    const first=id(...source), last=id(...target);
    if (!fee[first] || !fee[last]) return Infinity;
    const dist=new Float64Array(n).fill(Infinity), queue=[[first]];
    dist[first]=0;
    for (let d=0;d<queue.length;d++) {
      for (const p of queue[d] || []) {
        if (p===last) return d;
        if (dist[p]!==d) continue;
        const x=p%width, y=Math.floor(p/width);
        for (const [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
          if (at(m,a,b)!=='.') continue;
          const next=id(a,b), cost=d+fee[next];
          if (!fee[next] || dist[next]<=cost) continue;
          dist[next]=cost;
          if (!queue[cost]) queue[cost]=[];
          queue[cost].push(next);
        }
      }
    }
    return Infinity;
  }

  // 角色与技能都来自 K1 构建的只读快照，不另维护一张初始技能表。
  const catalog = typeof module === 'object' && module.exports ? require('../assets/catalog.js') : root.HCCatalog;
  const cast = catalog.actors.map(({id,name,start})=>[id,name,start]);
  const person = ([key,name,skills],serial) => ({
    id:key+'-'+serial,name,alive:true,changed:false,skills:skills.slice(),items:[],gear:[]
  });

  function create(doc) {
    const errors=validate(doc);
    if (errors.length) throw new Error(errors.join('\n'));
    const world=JSON.parse(JSON.stringify(doc));
    const [x,y]=world.maps.find(m=>m.id===world.start).spawn;
    return {
      doc:world, id:world.start, x,y, dx:1, dy:0, turns:0, period:1, mode:'map',
      enemy:null, stamina:6, maxStamina:6, exhausted:false, visits:{},
      player:'C02-001', actors:cast.map(actor=>person(actor,'001')), ending:null,
      hasS:false, dreamBed:null
    };
  }
  function map(s) { return s.doc.maps.find(m=>m.id===s.id); }
  const result=(event,text='',ms=0,noise=0)=>({ok:true,event,text,ms,noise});
  const stop=text=>({ok:false,event:'blocked',text,ms:0,noise:0});
  function free(m,x,y) {
    if (at(m,x,y)!=='.') return false;
    const o=objectAt(m,x,y);
    return !o || (o.kind==='door' && o.open);
  }
  function sides(s,m,dx,dy) {
    return !dx || !dy || (free(m,s.x+dx,s.y) && free(m,s.x,s.y+dy));
  }
  function encounter(s,o,bed=false) {
    s.mode='battle';
    s.enemy=o.id;
    return result('battle',bed?'还没睡着，它就来了。':'它已经近在眼前。');
  }
  function adjacent(s,m) {
    let first=null;
    for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) {
      if (!i && !j) continue;
      const o=objectAt(m,s.x+i,s.y+j);
      if (o && o.kind==='monster' && (!first || o.id<first.id) && sides(s,m,i,j)) first=o;
    }
    return first;
  }
  function arrive(s,out) {
    const next=adjacent(s,map(s));
    if (!next) return out;
    const battle=encounter(s,next);
    // 先留下已经发生的落脚或转场，再让界面进入接战。
    out.text=battle.text;
    out.encounter=true;
    return out;
  }

  function move(s,m,cmd) {
    if (s.exhausted) return stop('先原地休息，等体力恢复。');
    const back=cmd.type==='back', run=!back && cmd.run===true;
    const dx=back?-s.dx:cmd.dx, dy=back?-s.dy:cmd.dy;
    const x=s.x+dx, y=s.y+dy;
    if (!back) {s.dx=dx; s.dy=dy;}
    if (!sides(s,m,dx,dy) || !free(m,x,y)) return stop('这一步走不过去。');
    const distance=Math.hypot(dx,dy);
    s.x=x;s.y=y;
    if (run) {
      s.stamina=Math.max(0,s.stamina-distance);
      s.exhausted=s.stamina<=0;
    }
    return arrive(s,result('move',s.exhausted?'体力耗尽，原地休息。':'',
      800*distance/(run?3:1.5),run?6:2));
  }

  function probe(s,m,x,y,o) {
    const wall=at(m,x,y)==='#';
    const key=o ? o.id : s.id+':'+x+','+y;
    const count=s.visits[key]=(s.visits[key]||0)+1;
    if (o && o.kind==='echo' && count===2) return result('knock','墙里响了三下。');
    if (wall) return result('probe','冰凉的水泥。');
    if (!o) return result('probe','地砖之间积着细灰。');
    const words={door:o.open?'门开着。':'门关着。',bed:'被褥摸起来很凉。',
      portal:'门缝里透来一阵风。',monster:'它近在咫尺。'};
    return result('probe',words[o.kind]);
  }

  // 规范 08.3 ⑤。单层、每格尺度相同，比较格心距离平方即可，不查可达性。
  function nearestToBed(m,bed) {
    let first=null,best=Infinity;
    for (const o of m.objects) {
      if (o.kind!=='monster') continue;
      const dx=Math.max(0, o.x-bed.x, bed.x-(o.x+span(o)-1));
      const dy=Math.max(0, o.y-bed.y, bed.y-(o.y+span(o)-1));
      const d=dx*dx+dy*dy;
      if (d<best || (d===best && o.id<first.id)) {first=o;best=d;}
    }
    return first;
  }

  function interact(s,m,o) {
    if (o?.kind==='door') {
      o.open=!o.open;
      return arrive(s,result('door',o.open?'门开了。':'门合上了。',0,6));
    }
    if (o?.kind==='portal') {
      const dest=s.doc.maps.find(t=>t.id===o.to);
      const point=o.landings.find(([x,y])=>free(dest,x,y));
      if (!point) return stop('门那头没有落脚处。');
      s.id=dest.id; [s.x,s.y]=point; s.turns++;
      return arrive(s,result('transfer',dest.name));
    }
    if (o?.kind==='bed') {
      const monster=nearestToBed(m,o);
      if (monster) return {...encounter(s,monster,true),bed:true};
      s.mode='dream';s.dreamBed=o.id;
      return {...result('dream','黑水漫过脚背。神仆在长桌对面等你。'),bed:true};
    }
    if (o?.kind==='monster') return encounter(s,o);
    return stop('手边没有可以操作的东西。');
  }

  function wake(s) {
    s.dreamBed=null;
    const originals=cast.map(([code])=>s.actors.find(a=>a.id===code+'-001'));
    const player=originals.find(a=>a.id===s.player);
    if (!player.alive) {
      s.mode='end';s.ending='N';
      return result('end','这次没有醒来。');
    }
    s.period++;
    if (s.period===4) {
      for (const [i,source] of originals.entries()) {
        const other=person(cast[i],'002');
        if (source.alive && !source.changed) other.skills=source.skills.slice();
        s.actors.push(other);
      }
    }
    if (s.period===10) {
      s.mode='end';
      s.ending=s.hasS?'S':originals.every(a=>a.alive && !a.changed)?'A':'DII';
      return result('end','第四天早间。');
    }
    s.mode='map';
    return result('wake','在床边醒来。');
  }

  function act(s,cmd) {
    if (!isRecord(cmd) || typeof cmd.type!=='string') return stop('无效的操作。');
    const type=cmd.type, m=map(s);
    if (s.mode==='dream' && type==='wake') return wake(s);
    if (s.mode==='battle' && type==='lose') {
      s.actors.find(a=>a.id===s.player).alive=false;
      s.mode='end';s.ending='N';s.enemy=null;
      return result('end','你死了。');
    }
    if (s.mode==='battle' && type==='win') {
      const i=m.objects.findIndex(o=>o.id===s.enemy && o.kind==='monster');
      if (i<0) return stop('接战对象已不存在。');
      m.objects.splice(i,1);
      s.mode='map';s.enemy=null;
      return arrive(s,result('win','战斗结束。'));
    }
    if (s.mode!=='map') return stop('此时无法在地图上行动。');
    if (type==='recover') {
      if (!Number.isFinite(cmd.ms) || cmd.ms<=0) return stop('恢复时间无效。');
      const was=s.exhausted;
      s.stamina=Math.min(s.maxStamina,s.stamina+cmd.ms/500);
      if (s.stamina>=s.maxStamina-1e-9) {s.stamina=s.maxStamina; s.exhausted=false;}
      return result('recover',was&&!s.exhausted?'体力已恢复。':'');
    }
    if ((type==='turn' || type==='step') && !direction(cmd.dx,cmd.dy)) return stop('只接受八向单位方向。');
    if (!['turn','step','back','probe','use'].includes(type)) return stop('此操作在探索中无效。');
    if (type==='step' && cmd.run!==undefined && typeof cmd.run!=='boolean') return stop('奔跑须为布尔值。');
    const nearby=adjacent(s,m);
    if (nearby) return encounter(s,nearby);
    if (type==='turn') {
      s.dx=cmd.dx;s.dy=cmd.dy;
      return result('turn');
    }
    if (type==='step' || type==='back') return move(s,m,cmd);
    const x=s.x+s.dx,y=s.y+s.dy;
    if (!at(m,x,y) || at(m,x,y)==='~' || !sides(s,m,s.dx,s.dy))
      return stop('手伸过去，什么也没碰到。');
    const o=objectAt(m,x,y);
    return type==='probe'?probe(s,m,x,y,o):interact(s,m,o);
  }

  const api=Object.freeze({validate,create,map,act,sound});
  if (typeof module==='object' && module.exports) module.exports=api;
  else root.HC=api;
})(globalThis);
