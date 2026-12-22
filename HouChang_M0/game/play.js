'use strict';
(() => {
 const $=id=>document.getElementById(id), dialog=$('popup'), arrows=['↖','↑','↗','←','转向','→','↙','↓','↘'];
 const keys=new Set(), dirs={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
 const date=n=>'第'+['一','二','三','四'][Math.floor((n-1)/3)]+'天'+['早间','午间','晚间'][(n-1)%3];
 const playScene=createPainter($('grid'),()=>{if(s?.mode==='map')playScene(s,position,$('lines').checked)});
 let s=null,setDoc=HCSample,custom=false,position=null,command=null,hold=null,run=false,turn=false;
 let step=null,wait=0,busy=0,rest=0,last=0,intent=null,lastOp='—',sound=null,audio=false,away=false,timer=0,staged=false;
 function tone(hz=240,sec=.09,delay=0){
  if(!audio||!sound||sound.state!=='running')return;
  let t=sound.currentTime+delay,osc=sound.createOscillator(),g=sound.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(hz*.62,t+sec);
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.18,t+.006);g.gain.exponentialRampToValueAtTime(.00001,t+sec);
  osc.connect(g);g.connect(sound.destination);osc.start(t);osc.stop(t+sec+.02);
 }
 async function enable(){
  try{sound??=new (window.AudioContext||window.webkitAudioContext)();await sound.resume();audio=!audio;$('audio').textContent=audio?'静音':'启声';tone(540)}
  catch{$('audio').textContent='字幕';message('声音不可用。重要反馈保留文字。')}
 }
 function message(t){if(t)$('msg').textContent=t}
 function empty(){intent=null;keys.clear();command=null;hold=null;run=false;turn=false;switches()}
 function switches(){
  $('run').setAttribute('aria-pressed',String(run));$('turn').setAttribute('aria-pressed',String(turn))
 }
 function ask(title,paras,ok='',accept=()=>{},cancel='返回'){
  empty(); $('dtitle').textContent=title;
  $('copy').replaceChildren(...paras.map(t=>{const p=document.createElement('p');p.textContent=t;return p}));
  const b=document.createElement('button');b.textContent=cancel;b.onclick=()=>dialog.close();$('decide').replaceChildren(b);
  if(ok){const a=document.createElement('button');a.className='gold';a.textContent=ok;
   a.id='accept';a.onclick=()=>{if(dialog.open){dialog.close();accept()}};$('decide').append(a)}
  if(!dialog.open)dialog.showModal();
  b.focus({preventScroll:true});dialog.scrollTop=0;
 }
 function help(){
  ask('试走说明',[
   '金色三角表示面向。键盘用方向键或 WASD，按住 C 加方向原地转身，X 倒退。F 探查，E 交互。触屏可点方向盘中央切换转向。Esc 退回或暂停。',
   '样图 · 开局面对水泥墙，按两次 F。向左走一步再按 E，可以在床边入梦。神仆发问时才可保存。从大厅载入上次节点。',
   '站台 · 从开局位置向下走一步，朝右转，再按 E 开普通门。向右走至金色转场门前，按 E。进入站台后向右走一步，再试着睡眠。',
   '编辑器试走以导入地图为准。此版本为单层、单人试制。怪物静止，接战使用单敌试靶。长桌只演示神仆节点与空手醒来。技能试配另有工具。'
  ])
 }
 function paused(){ask('暂停',['本次试走已暂停。已完成的操作会保留。'],'返回大厅',()=>leave(),'继续')}
 function leave(){ask('回到大厅',['离开会放弃上次手动存档之后的行动。未存档的试走无法从大厅恢复。'],'离开',()=>lobby(),'留下')}
 function lobby(){
  s=null;clearTimeout(timer);empty();busy=wait=0;position=step=null;
  $('inplay').hidden=true;$('home').hidden=false;$('info').textContent='';$('resume').disabled=true;
  $('start').firstChild.nodeValue=custom?'进入导入地图':'进入值班室';
  $('resume').lastElementChild.textContent='—';
  try{
   const old=HCStore.get(localStorage),past=HCStore.history(localStorage);
   if(old){$('resume').disabled=false;$('resume').lastElementChild.textContent=date(old.period)}
   if(past.length)$('info').textContent='已见结局　'+[...new Set(past.map(x=>x.ending))].join('  ·  ');
  }catch(e){$('info').textContent='未取得可用存档。浏览器需允许本地存储，仍可新开试走。'}
 }
 function enter(doc,state=null){
  empty();step=position=null;wait=rest=busy=0;last=performance.now();lastOp='—';staged=false;
  s=state||HC.create(doc);s.runId??='run-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  if(!state)s.imported=!!custom;
  $('custom').textContent=s.imported?'外部地图':'地铁试段';
  $('home').hidden=true;$('inplay').hidden=false;$('debug').open=false;$('lines').checked=false;
  $('digits').replaceChildren();window.scrollTo(0,0);
  render(state?'节点已载入。神仆仍在等你的回答。':'灯管轻轻嗡鸣。');
 }
 function importMap(raw){
  let doc;try{doc=JSON.parse(raw)}catch{throw Error('文件不是有效的 JSON。')}
  const err=HC.validate(doc); if(err.length)throw Error(err.slice(0,3).join('　'));
  setDoc=doc;custom=true;enter(doc);
 }
 function check(){
  if(!s||!$('debug').open)return;
  $('log').textContent=[
   HC.map(s).id+'  /  ('+s.x+', '+s.y+')　面向 '+arrows[(s.dy+1)*3+s.dx+1],
   '时段 '+String(s.period).padStart(2,'0')+'　转场 '+s.turns+'　角色个体 '+s.actors.length,
   '整图怪物 '+HC.map(s).objects.filter(o=>o.kind==='monster').length+'　累计探查 '+Object.values(s.visits).reduce((a,b)=>a+b,0),
   '最近操作　'+lastOp].join('\n');
 }
 function stats(){
  $('bar').style.width=(100*s.stamina/s.maxStamina)+'%';
  $('stam').textContent=(Math.round(s.stamina*10)/10)+' / '+s.maxStamina;
 }
 function render(msg){
  const mode=s.mode,explore=mode==='map',battle=mode==='battle',end=mode==='end';
  $('pad').hidden=!explore;$('grid').hidden=!explore;$('scene').hidden=explore;$('foe').hidden=!battle;
  $('clock').textContent=date(s.period);$('place').textContent=explore?HC.map(s).name:({battle:'接战',dream:'长桌',end:'结局'})[mode];
  $('actions').replaceChildren();$('digits').replaceChildren();message(msg);check();
  if(battle)HCDuel.start(s);
  const button=(txt,go,highlight=false,disabled=false)=>{
   const b=document.createElement('button');b.textContent=txt;b.dataset.do=go;if(highlight)b.className='gold';b.disabled=!!disabled;$('actions').append(b)
  };
  const note=txt=>{const e=document.createElement('p');e.className='note';e.textContent=txt;$('actions').append(e)};
  $('subject').textContent=explore?'行动人':battle?'试配战斗':end?'本局结果':'神仆的问话';
  $('name').textContent=end?s.ending:mode==='dream'?'长桌之梦':'许闻舟';
  $('summary').textContent='';
  if(explore){
   stats();playScene(s,position,$('lines').checked);return;
  }
  empty();
  $('scene').style.setProperty('--still',battle?'url(../assets/station.png)':end?'url(../assets/office.png)':'url(../assets/moon.png)');
  if(battle){
   const v=HCDuel.view(s);$('sub').textContent='第 '+v.round+' 轮';$('title').textContent='';
   $('summary').textContent='生命 '+v.hp+'　灵性 '+v.mp+'　握牌 '+v.used+' / '+v.limit;
   button('普通攻击','attack',true);
   button('引符化火　× '+v.hand.length,'cast',false,!v.hand.length||v.mp<2);
   button(v.sealed?'原件已封存':'调用原件　·　引符化火','seal',false,v.sealed||v.mp<2);
   button('弃一张拓本','discard',false,!v.hand.length);
   note('单敌试靶。引符化火消耗 2 点灵性。普通攻击和施法各用一动。弃牌不耗行动。');
  }else if(mode==='dream'){
   $('title').textContent='';$('sub').textContent='';$('summary').textContent='「还记得刚才梦见了什么吗？」';
   button('存档','save',true);button('空手醒来','wake');note('本段只试神仆发问与醒来。尚未接入梦中领牌。');
  }else{
   $('sub').textContent='本次试走';$('title').textContent=({A:'全员生还',S:'个人结局',N:'死亡',DII:'狂欢节胜利者'})[s.ending];
   let rec='';try{HCStore.record(localStorage,s)}catch{rec='本机无法写入历次记录。'}
   $('summary').textContent='仅演示结局判定。未编入完整日程与角色后日谈。'+rec;button('回到大厅','end',true)
  }
 }
 function save(){
  if(s?.mode!=='dream')return;
  let exists;try{exists=HCStore.get(localStorage)}catch{return message('本机存储不可用或节点无效，未覆盖。')}
  const commit=()=>{
   try{HCStore.save(localStorage,s);message('已保留这次问话。可回到大厅载入。');tone(580)}
   catch{message('保存失败。原有节点未被替换。')}
  };
  if(exists)ask('覆盖唯一节点',['现有节点在'+date(exists.period)+'。确认后，只能回到眼前这次问话。'],'覆盖',commit);else commit();
 }
 function runCmd(cmd,approved=false){
  if(!s||dialog.open||busy>0)return;
  if(cmd.type==='use'&&!approved){
   const copy=JSON.parse(JSON.stringify(s));const test=HC.act(copy,cmd);
   if(test.bed||test.event==='dream')return ask('休息',['要在这里睡一觉吗？'],'入睡',()=>runCmd(cmd,true),'离开床边')
  }
  const before={x:s.x,y:s.y};const out=HC.act(s,cmd);
  lastOp=out.event+'　声响 '+out.noise+'　'+Math.round(out.ms)+' ms';
  if(out.event==='move'){
   step={...before,left:out.ms,duration:out.ms};position=before;rest=0;wait=0;check();stats();message(out.text);return;
  }
  if(out.event==='transfer'){
   empty();busy=410;
   if($('fade').animate)$('fade').animate([{opacity:1},{opacity:1,offset:.26},{opacity:0}],{duration:410})
  }
  if(out.event==='door'){tone(327,.14);tone(161,.21,.14)}
  if(out.event==='knock'){[0,.31,.77].forEach(i=>tone(290,.19,i))}
  if(!out.ok||out.event==='turn')wait=120;
  if(command&&s.mode==='map'){const next=command;command=null;runCmd(next);return}
  if(s.mode!=='map')empty();
  render(out.text);
 }
 function submit(cmd){
  if(!s||s.mode!=='map'||dialog.open||busy||away)return;
  if(step||intent&&['probe','use'].includes(cmd.type)){if(['probe','use'].includes(cmd.type))command=cmd;return}
  runCmd(cmd)
 }
 function action(k){
  if(dialog.open||away)return;
  if(k==='help')return help();
  if(!s)return;
  if(k==='sound')return enable();
  if(k==='leave')return leave();
  if(k==='download'){
   const url=URL.createObjectURL(new Blob([JSON.stringify({purpose:'debug',state:s},null,2)],{type:'application/json'}));
   const a=document.createElement('a');a.href=url;a.download='HC-M0-debug.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return
  }
  if(busy||step||staged)return;
  if(k==='turn'){turn=!turn;switches()}
  if(k==='run'){run=!run;switches()}
  if(s.mode==='end'&&k==='end')return lobby();
  if(s.mode==='dream'&&k==='save')save();
  if(s.mode==='dream'&&k==='wake')runCmd({type:k});
  if(s.mode==='battle'&&['attack','cast','discard','seal'].includes(k)){
    if(k==='seal')ask('调用原件',['消耗 2 点灵性。本场停止发放引符化火，握牌上限降低 1。已在手的拓本继续保留。'],'确认调用',()=>duel(k));
    else duel(k)
  }
 }
 function duel(k){
  const r=HCDuel.act(s,k);message(r.text);if(!r.ok)return;
  lastOp='战斗　'+k;check();
  if(k==='discard'){render(r.text);return}
  const digits=$('digits');digits.replaceChildren();
  r.hits.forEach(n=>{const b=document.createElement('b');b.textContent=n;digits.append(b)});
  if(r.hurt){const b=document.createElement('b');b.textContent='自身 −'+r.hurt;b.classList.add('self');digits.append(b)}
  tone(142,.2);staged=true;empty();$('actions').querySelectorAll('button').forEach(b=>b.disabled=true);
  busy=540;timer=setTimeout(()=>{staged=false;busy=0;if(s)render(r.text)},540)
 }
 function motion(){
  if(hold)return hold;
  if(keys.has('x'))return {type:'back'};
  let x=0,y=0;
  for(let [k,[a,b]] of Object.entries(dirs))if(keys.has(k)){x+=a;y+=b}
  if(!x&&!y)return null;
  return{type:keys.has('c')||turn?'turn':'step',dx:Math.sign(x),dy:Math.sign(y),run:keys.has('shift')||run}
 }
 function tick(time){
  requestAnimationFrame(tick);
  const dt=Math.max(0,Math.min(time-last,90));last=time;
  if(!s||dialog.open||document.hidden||away)return;
  busy=Math.max(0,busy-dt);wait=Math.max(0,wait-dt);
  if(busy||staged)return;
  if(step){
   step.left-=dt;
   const r=Math.min(1,1-step.left/step.duration);
   position={x:step.x+(s.x-step.x)*r,y:step.y+(s.y-step.y)*r};
   if(r>=1){step=position=null;tone(114,.12);
    if(s.mode!=='map'){empty();render('它已经近在眼前。');return}
    if(command){const c=command;command=null;runCmd(c);return}
   }
   playScene(s,position,$('lines').checked);if(step)return;
  }
  if(s.mode!=='map')return;
  if(intent){
   if(time<intent.at)return;
   const first=intent.move;intent=null;submit(first);return;
  }
  const move=motion();
  if(move&&!s.exhausted){if(!wait)runCmd(move);return}
  if(s.stamina<s.maxStamina){
   rest+=dt;
   if(rest>52){const r=HC.act(s,{type:'recover',ms:rest});rest=0;stats();message(r.text)}
  }
 }
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
  const k=e.key.toLowerCase();
  if(e.repeat&&k!=='tab'){e.preventDefault();return}
  if(dialog.open||!s||away)return;
  if(k==='escape'){e.preventDefault();if(!staged)paused();return}
  if(s.mode!=='map'||busy)return;
  if(k==='f'||k==='e'){e.preventDefault();submit({type:k==='f'?'probe':'use'});return}
  if(dirs[k]||['x','shift','c'].includes(k)){
   if(k!=='shift')e.preventDefault();keys.add(k);
   if(!step&&!s.exhausted){
    const move=motion();
    if(move)intent={move,at:intent?.at??performance.now()+48};
    else intent=null;
   }
  }
 });
 document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 const pad=$('arrows');
 arrows.forEach((t,i)=>{
  const b=document.createElement('button');b.textContent=t;
  if(i===4){b.dataset.do='turn';b.id='turn';b.setAttribute('aria-pressed','false')}
  else{b.dataset.dir=i;b.setAttribute('aria-label',['西北','北','东北','西','','东','西南','南','东南'][i])}
  pad.append(b)
 });
 const fromPad=b=>{
  if(!b.dataset.dir)return {type:'back'};
  const i=Number(b.dataset.dir);return{type:turn?'turn':'step',dx:i%3-1,dy:Math.floor(i/3)-1,run};
 };
 document.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-dir],[data-cmd="back"]');
  if(!b||e.button!==0||!e.isPrimary)return;
  b.setPointerCapture?.(e.pointerId);hold=fromPad(b);submit(hold)
 });
 for(const key of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(key,()=>hold=null);
 document.addEventListener('click',e=>{
  const b=e.target.closest('button,a[data-do]');if(!b||b.disabled)return;
  if(b.dataset.do){e.preventDefault();action(b.dataset.do)}
  else if(b.dataset.dir||b.dataset.cmd==='back'){if(e.detail===0)submit(fromPad(b))}
  else if(b.dataset.cmd)submit({type:b.dataset.cmd})
 });
 $('start').onclick=()=>enter(setDoc);
 $('resume').onclick=()=>{try{const old=HCStore.get(localStorage);if(old)enter(old.doc,old)}catch{lobby();$('info').textContent='无法载入节点。'}};
 $('pick').onclick=()=>$('importFile').click();
 $('importFile').onchange=async ev=>{
  const f=ev.target.files[0];ev.target.value='';if(!f)return;
  try{if(f.size>2e6)throw Error('地图 JSON 超过 2 MB。');importMap(await f.text())}catch(err){$('info').textContent=err.message}
 };
 $('debug').ontoggle=check;$('lines').onchange=()=>{if(s?.mode==='map')playScene(s,position,$('lines').checked)};
 function hide(){
  empty();if(!s)return;
  if(document.hidden){away=true;if(audio)sound?.suspend().catch(()=>{})}
  else if(away){away=false;if(!dialog.open)ask('继续试走',['切回窗口后，按键会从松开状态重新开始。']);if(audio)sound?.resume().catch(()=>{})}
 }
 document.addEventListener('visibilitychange',hide);window.addEventListener('blur',empty);
 lobby();
 if(location.hash.startsWith('#map=')){
  try{importMap(decodeURIComponent(location.hash.slice(5)))}catch(e){$('info').textContent=e.message}
 }
 requestAnimationFrame(tick)
})();
