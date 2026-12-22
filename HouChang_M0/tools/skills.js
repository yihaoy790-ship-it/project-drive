/* 本地工作副本。导出只写技能数组，试配状态始终隔离。 */
(()=>{
'use strict';
const $=id=>document.getElementById(id), M=HCSkills, actors=HCCatalog.actors;
const el=(tag,txt='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=txt;return n};
const btn=(label,cmd,key='',cls='',disabled=false)=>{
 const b=el('button',label,cls);b.dataset.cmd=cmd;b.dataset.key=key;b.disabled=!!disabled;return b;
};
const bar=(...nodes)=>{const box=el('div','','bar');box.append(...nodes);return box};
const info=msg=>{$('status').textContent=msg};
let rows=HCCatalog.skills.slice(),table=M.check(rows,actors),actor=actors.find(a=>a.id==='C02'),
 limit=actor.R1.灵感,owned=[...actor.start],picked='H076',tab='detail',battle=null,editing=null,permits=false,changed=0;
const item=h=>table.by.get(h);
const cost=h=>item(h).cost??'待填';
const label=h=>item(h).name;
const reason=a=>M.reason(table.by,actor,owned,limit,a,permits);
function ask(title,text,cb){
 $('asktitle').textContent=title;$('asktext').textContent=text;
 $('ok').onclick=()=>{$('ask').close();try{cb()}catch(e){info(e.message)}};
 $('ask').showModal();$('back').focus();
}
$('back').onclick=()=>$('ask').close();
function reset(){
 owned=[...actor.start];limit=actor.R1.灵感;permits=false;battle=null;
}
for(const a of actors)$('actor').add(new Option(a.name+' · '+a.id,a.id));
$('actor').onchange=()=>{actor=actors.find(a=>a.id===$('actor').value);reset();render('换人后重新读取个人起始技能。')};
$('limit').onchange=()=>{
 const n=Number($('limit').value);
 if(!Number.isInteger(n)||n<1||n>99){$('limit').value=limit;info('灵感试值为 1～99 的整数。');return}
 limit=n;battle=null;render('新试值仅用于本次试配，原件保留。');
};
$('clear').onclick=()=>{reset();render('已恢复个人起始技能。')};
function displayList(){
 const q=$('search').value.toLowerCase().trim(),mode=$('filter').value;
 const no=/^(?:公共|#)?0*([1-9][0-9]*)$/.exec(q);
 const list=rows.filter(a=>{
  if(mode==='active'&&!M.active(a)||mode==='open'&&reason(a)||mode==='owned'&&!owned.includes(a.id)||mode==='pending'&&a.cost!=null)return false;
  if(no)return Number(no[1])===a.no;
  return [a.id,a.name,a.branch,...(Array.isArray(a.别名)?a.别名.filter(x=>typeof x==='string'):[])].join(' ').toLowerCase().includes(q);
 });
 $('total').textContent=rows.length+' 项 · '+table.pending.length+' 项待填';
 $('found').textContent=list.length+' 项';
 const frag=document.createDocumentFragment();
 for(const a of list){
  const b=btn('','pick',a.id,'item');
  b.setAttribute('aria-current',a.id===picked?'true':'false');
  b.append(el('span',a.id),el('span',a.name),el('span',a.cost==null?'待填':a.cost+' 点'));frag.append(b);
 }
 if(!list.length)frag.append(el('p','没有符合条件的条目。'));
 $('list').replaceChildren(frag);
}
$('search').oninput=displayList;$('filter').onchange=displayList;
function links(text,arr,extra=false){
 const r=el('div','','row');r.append(el('span',text));
 for(const key of arr)r.append(btn(label(key)+(extra?' · '+cost(key):''),'pick',key,'chip'));
 if(!arr.length)r.append(el('span','无','note'));
 return r;
}
function showDetail(){
 const d=$('detail'),a=item(picked),why=reason(a),known=owned.includes(picked);
 const type=a.cost==null?'待填':M.active(a)?'可发拓本':!a.learnable||!a.visible?'非玩家条目':'不发拓本';
 const head=bar(el('div',[a.id,a.branch||'怪物',a.no!=null?'公共 '+a.no:null,type].filter(Boolean).join('　／　'),'tag'),btn('编辑条目','edit','','small push'));
 d.replaceChildren(head,el('h1',a.name),el('p',a.effect,'effect'));
 d.append(links('前置',a.pre,true),links('后继',table.next.get(picked)));
 if(a.pending&&typeof a.pending==='string')d.append(el('p','底稿备注　'+a.pending,'note'));
 if(!known&&(a.token||a.id==='H055')&&!a.via){
  const box=el('label','','check'),input=el('input');input.type='checkbox';input.checked=permits;
  input.onchange=()=>{permits=input.checked;render('仅为当前技能模拟一次信物或材料已备。')};
  box.append(input,'模拟已备齐'+(a.token||'灵性凝结物'));d.append(box)
 }
 const command=btn(known?'已掌握':a.cost==null?'占用待填':'试学　·　'+a.cost+' 点','learn',picked,'gold',why);
 d.append(bar(command,btn('查看手牌','tab','trial'),el('span',why==='已掌握'?'占用 '+a.cost+' 点':why||'可试学','note')));
 d.append(el('p','试学只检查本表可知条件，未配置路线不参与判断。试学会重置当前手牌。','note'));
}
function showTrial(){
 const t=$('trial');
 if(!battle)battle=M.start(table.by,actor,owned,limit);
 const s=battle,{used,max,over}=M.meter(table.by,s);
 t.replaceChildren(bar(el('h2','第 '+s.turn+' 动　·　'+(s.finished?'已提交':'选择中')),btn('重开试战','restart','','small push')));
 t.append(el('div','拓本占用　'+used+' / '+max+(over?'　超额 '+over:'')+'　　已封存 '+s.sealed.length+' 项','tag'));
 const hand=el('div','','cards');
 s.hand.forEach((h,i)=>{
  const c=el('div','','card');
  c.append(el('span',cost(h)+' 点　 '+h,'tag'),el('b',label(h)),bar(btn('出牌','play',i,'',s.finished),btn('弃牌','discard',i,'',s.finished)));
  hand.append(c)
 });
 if(s.hand.length)t.append(hand);else t.append(el('p',s.pool.length?'手里没有拓本。':'暂无战斗主动技。可回目录试学，或载入焚烧样例。'));
 t.append(bar(btn('下一动','next','','gold',!s.finished),btn('放弃一动','pass','','',s.finished),btn('换牌 · 1 动','swap','','',s.finished)));
 t.append(el('p','同技最多两张。弃牌免费，当动不补。下动常规补一张，避让刚打出的招式。换牌则下动重发整手。','note'));
 if(s.pool.length){
  t.append(el('h2','调用原件'));
  const pool=bar();
  for(const h of s.pool)pool.append(btn(label(h)+(s.sealed.includes(h)?' · 已封存':' · −'+cost(h)),'seal',h,'',s.finished||s.sealed.includes(h)));
  t.append(pool,el('p','每战每人每项一次。封存后降低握牌上限，不收回旧拓本。','note'));
 }
 t.append(el('p','规范 09 试配。假设施放条件满足，只验证手牌收支，未结算灵性、伤害、回合或小牌包。','note'));
}
function render(msg=''){
 info(msg);displayList();
 $('actor').value=actor.id;$('limit').value=limit;
 const n=M.cost(table.by,owned);
 $('load').textContent='原件占用　'+n+' / '+limit+'　·　'+(limit<n?'超额 '+(n-limit):'余额 '+(limit-n))+'　·　含起始与被动';
 $('chips').replaceChildren(...owned.map(h=>btn(label(h)+' · '+cost(h),'pick',h,'chip')));
 for(const b of document.querySelectorAll('.tabs [data-cmd]'))b.setAttribute('aria-pressed',String(tab===b.dataset.key));
 $('trial').hidden=tab!=='trial';$('detail').hidden=tab!=='detail';
 if(tab==='trial')showTrial();else showDetail();
}
function turn(cmd,key){
 const s=battle,n=Number(key);
 const name=['play','discard'].includes(cmd)?label(s.hand[n]):'';
 const got=M.act(table.by,s,cmd,cmd==='seal'?key:n);
 const message=cmd==='next'?(got.length?'本动发出 '+got.map(label).join('、')+'。':'本动没有合格的补牌。'):
  cmd==='seal'?'已封存「'+label(key)+'」。原有拓本仍在手中。':cmd==='pass'?'本动结束。':cmd==='swap'?'已清空拓本，下动重发整手。':
  (cmd==='play'?'打出':'弃掉')+'「'+name+'」。';
 render(message)
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-cmd]');if(!b||b.disabled)return;
 const cmd=b.dataset.cmd,k=b.dataset.key;
 try{
  if(cmd==='pick'){picked=k;tab='detail';permits=false;render()}
  else if(cmd==='edit')editor(item(picked));
  else if(cmd==='tab'){tab=k;render()}
  else if(cmd==='learn'){
   const msg=reason(item(k));if(msg)throw new Error(msg);
   owned.push(k);battle=null;permits=false;render('已试学「'+label(k)+'」。')
  }else if(cmd==='restart'){battle=null;render('新一场试战，重新发牌。')}
  else if(cmd==='seal')ask('调用「'+label(k)+'」','本动提交后原件封存至离战，握牌上限降至 '+Math.max(0,M.meter(table.by,battle).max-cost(k))+'。旧牌保留。',()=>turn(cmd,k));
  else if(cmd==='swap')ask('清空手牌','消耗这一动，下动重新发满。',()=>turn(cmd,k));
  else turn(cmd,k);
 }catch(e){info(e.message)}
});
$('example').onclick=()=>{
 try{
  const a=actors.find(x=>x.id==='C02'),plan=[...a.start];
  for(const h of ['H080','H075','H076']){
   if(!item(h)||!M.active(item(h))||reasonDemo(h))throw new Error('当前草稿与样例的技能费用、前置或类型不兼容。');
   plan.push(h)
  }
  function reasonDemo(h){return M.reason(table.by,a,plan,6,item(h))}
  const s=M.start(table.by,a,plan,6);
  const hand=['H018','H018','H080','H080','H075','H075'];
  if(M.cost(table.by,hand)!==6||cost('H076')!==2||hand.some(h=>!s.pool.includes(h)))throw new Error('样例起手与草稿不兼容。');
  s.hand=hand;actor=a;limit=6;owned=plan;battle=s;permits=false;tab='trial';picked='H076';
  render('许闻舟 · 灵感调至 6，固定起手。试调用「焚烧」，观察 6 / 4。');
 }catch(e){info(e.message)}
};
function editor(a){
 editing=a;$('edtitle').textContent=a?'编辑原件':'新增原件';
 let seed=0;while(item('H'+String(seed).padStart(3,'0')))seed++;
 $('form').reset();$('eid').readOnly=!!a;$('error').textContent='';
 $('eid').value=a?.id||'H'+String(seed).padStart(3,'0');
 $('ename').value=a?.name||'';$('ebranch').value=a?.branch||(a?'怪物':'自拟');$('eno').value=a?.no??'';
 $('ecost').value=a?.cost??'';$('epre').value=a?.pre.join(' ')||'';$('eeffect').value=a?.effect||'';
 $('etype').value=!a?'on':a.active==null?'':a.active?'on':'off';
 $('edit').showModal();$('ename').focus()
}
$('add').onclick=()=>editor(null);
$('cancel').onclick=()=>$('edit').close();
const numeric=k=>$(k).value===''?null:Number($(k).value);
function install(data,validated,id){
 rows=data;table=validated;picked=id;tab='detail';changed++;
 $('search').value='';$('filter').value='all';reset();render('草稿已更新 · '+rows.length+' 项，'+table.pending.length+' 项占用待填。请导出保存。');
}
$('form').onsubmit=e=>{
 e.preventDefault();
 try{
  const a={...(editing||{visible:true,learnable:true,usage:'试配草稿'}),id:$('eid').value.trim().toUpperCase(),name:$('ename').value.trim(),branch:$('ebranch').value.trim(),no:numeric('eno'),cost:numeric('ecost'),pre:$('epre').value.trim().toUpperCase().split(/[\s,，、]+/).filter(Boolean),effect:$('eeffect').value.trim()};
  if(!editing&&!a.id.startsWith('H'))throw new Error('新增技能使用 H 键。');
  if($('etype').value)a.active=$('etype').value==='on';else delete a.active;
  const data=editing?rows.map(x=>x===editing?a:x):[...rows,a],v=M.check(data,actors);
  $('edit').close();install(data,v,a.id)
 }catch(e){$('error').textContent=e.message}
};
$('exporter').onclick=()=>{
 const text=JSON.stringify({schema:'hc-skill-draft/1',skills:rows},null,2);
 const a=el('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download='候场-技能试配草稿.json';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);changed=0;info('已发起下载。请确认文件已保存。');
};
$('importer').onclick=()=>$('file').click();
$('file').onchange=async ev=>{
 const file=ev.target.files[0];ev.target.value='';if(!file)return;
 try{
  if(file.size>12*1024*1024)throw new Error('文件超过 12 MiB。');
  const input=JSON.parse((await file.text()).replace(/^\uFEFF/,'')),data=Array.isArray(input)?input:input?.skills;
  if(!Array.isArray(input)&&input?.schema!=='hc-skill-draft/1')throw new Error('草稿格式不符。');
  const v=M.check(data,actors);
  ask('替换本页草稿','导入 '+data.length+' 项，其中 '+v.pending.length+' 项待填。将重置手牌和试配，'+(changed?'本页未导出的编辑会丢失。':'源表不变。'),()=>install(data,v,data[0].id))
 }catch(e){info('未导入。'+e.message)}
};
render('选取技能试学，或直接载入焚烧样例。');
})();
