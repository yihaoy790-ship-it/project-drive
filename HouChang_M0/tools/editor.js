'use strict';
(() => {
const $=id=>document.getElementById(id);
const icons={
 pan:'M3 12h18M12 3v18M7 8l-4 4 4 4M17 8l4 4-4 4M8 7l4-4 4 4M8 17l4 4 4-4',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 upload:'M12 16V3M6 9l6-6 6 6M3 14v6h18v-6',
 save:'M12 3v13M6 10l6 6 6-6M3 16v5h18v-5',
 play:'M6 4v16l14-8z',plus:'M5 12h14M12 5v14',undo:'M9 4L3 10l6 6M3 10h12q6 0 6 5t-6 5',redo:'M15 4l6 6-6 6m6-6H9q-6 0-6 5t6 5',
 help:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0 -18 0M9 9a3 3 0 1 1 4 3q-1 .3-1 2m0 3v.1',
 check:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M7 12l3.5 3.5 6.5-7',
 sound:'M2 10h4l5-5v14l-5-5H2zM15 8q4 4 0 8M18 5q7 7 0 14',
 select:'M4 3l15 9-6 1 4 7-3 1-4-7-4 5z',
 erase:'M3 14l11-11 7 7-10 11H8zM8 9l7 7m-6 5h12',
 floor:'M4 4h16v16H4zM12 11v2M11 12h2',
 wall:'M2 4h20v16H2zM2 9h20M2 15h20M12 4v5M7 9v6m10-6v6m-5 0v5',
 cut:'M4 4h5M14 4h6v16H4V4M4 20L20 4M11 20l9-9m-3 9 3-3',
 spawn:'M4 20L12 3l8 17-8-4zM12 3v12',
 bed:'M3 4v16m0-4h18v4m0-4V9h-10v7M3 11h5v4M3 18h18',
 door:'M3 21h18M6 21V3h12v18m-3-9v1M9 20V6h9',
 open:'M3 21h18M5 21V3h13v18m-13 0 7-4V7L5 3m5 9v.5',
 echo:'M2 4h3v16H2zM9 10q2 2 0 4m4-7q5 5 0 10m4-13q8 8 0 16',
 portal:'M3 20V4h11v3M3 20h11v-3M9 12h13M17 7l5 5-5 5',
 monster:'M2 12q10-13 20 0-10 13-20 0zM8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M5 4l2 3m5-5v3m7-1-2 3',
 big:'M2 8V2h6m8 0h6v6m0 8v6h-6m-8 0H2v-6M5 12q7-10 14 0-7 10-14 0zM12 10v4'
};
const hints={
 select:['选择','点选物件设置属性。点空地查看整图。'],
 erase:['移除','移除物件，保留地形。右键也可移除物件。'],
 floor:['地面','按住拖动铺设完整地面。'],
 wall:['实墙','按住拖动画墙。墙会阻挡移动与声音。'],
 cut:['残格','不足一格的残面不允许站立和交互。'],
 spawn:['出生点','在空地上点一下，移动本图出生点。'],
 door:['普通门','在空地放置普通门，再切换开关状态。'],
 portal:['转场门','放在空地上，在属性中填写目标和落点。'],
 bed:['床','点选空地放床，睡前检查整张图的怪物。'],
 echo:['异响墙','点在实墙上，第二次探查发出敲击。'],
 monster:['小怪物','占用 1 × 1 格完整地面。'],
 big:['大怪物','点左上角。四格都必须是空地。']
};
const tile={floor:'.',wall:'#',cut:'~'};
const deepCopy=obj=>JSON.parse(JSON.stringify(obj));
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const button=(t,fn,cls)=>{const b=el('button',t,cls);b.type='button';b.onclick=fn;return b};
const pair=(a,b)=>{const e=el('div',undefined,'pair');e.append(el('span',a),el('b',b));return e};
const field=(t,input)=>{const e=el('label',t,'field');e.append(input);return e};
const row=(...nodes)=>{const e=el('div',undefined,'row');e.append(...nodes);return e};
const inp=(v,max=40)=>{const e=el('input');e.value=v;e.maxLength=max;return e};
const svg=(el,k)=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(s.namespaceURI,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');p.setAttribute('d',icons[k]);s.append(p);el.prepend(s)};
document.querySelectorAll('[data-icon]').forEach(e=>svg(e,e.dataset.icon));
function say(t,bad=false){$('status').textContent=t;$('status').classList.toggle('bad',bad)}
if(!window.HC||!window.HCSample){
 say('核心或样例未载入，请先解压整个目录。',true);return;
}
let doc=deepCopy(HCSample),id=doc.start,tool='select',focusId=null,zoom=1,px=32,margin=25,hover=null,drag=null;
let sound=false,points=[],pick=0,past=[],future=[],saved=JSON.stringify(doc);
let pan=false;
const grid=$('grid'),g=grid.getContext('2d');
const findMap=key=>doc.maps.find(a=>a.id===key),map=()=>findMap(id);
const span=o=>o.kind==='monster'?o.size:1;
const objectAt=(m,x,y)=>m.objects.find(o=>x>=o.x&&y>=o.y&&x<o.x+span(o)&&y<o.y+span(o));
const same=(a,x,y)=>a&&a[0]===x&&a[1]===y;
function options(select,selected,startFlag=false){
 select.replaceChildren();
 doc.maps.forEach((m,i)=>select.add(new Option((startFlag&&m.id===doc.start?'◇ ':'')+m.name+' · '+m.id,m.id)));
 select.value=selected;
}
const nameFor=k=>hints[k][0];
for(const k in hints){
 const b=button(nameFor(k),()=>{pan=false;focusId=null;sound=false;tool=k;render();say(hints[k][1])});
 b.dataset.tool=k;b.title=hints[k][1];svg(b,k);$('tools').append(b)
}
function icon(k,x,y,c,size){
 g.save();g.translate(x,y);g.scale(size/24,size/24);g.strokeStyle=c;g.lineWidth=1.7;
 g.lineJoin='round';g.lineCap='round';g.stroke(new Path2D(icons[k]));g.restore()
}
function draw(){
 const m=map(),w=m.rows[0].length,h=m.rows.length,l=px;
 const W=w*l,H=h*l;
 g.clearRect(0,0,W+2*margin,H+2*margin);
 g.save();g.translate(margin,margin);
 g.textAlign='center';g.textBaseline='middle';g.font='12px monospace';
 g.fillStyle='#91a8a3';const skip=l<20?2:1;
 for(let x=0;x<w;x+=skip)g.fillText(x,l*(x+.5),-14);
 for(let y=0;y<h;y+=skip)g.fillText(y,-15,l*(y+.5));
 g.fillStyle='#142a2e';g.fillRect(0,0,W,H);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=m.rows[y][x],X=x*l,Y=y*l;
  g.fillStyle=k==='#'?'#425958':k==='~'?'#0f1b1e':(x+y)%2?'#152c30':'#15292e';
  g.fillRect(X+.5,Y+.5,l-1,l-1);
  if(k==='#'){
   if(m.rows[y-1]?.[x]!=='#'){g.fillStyle='#7c9087';g.fillRect(X,Y,l,2)}
   if(m.rows[y+1]?.[x]!=='#'){g.fillStyle='#253939';g.fillRect(X,Y+l*.78,l,l*.22)}
   g.strokeStyle='#60787067';g.beginPath();g.moveTo(X+l*.18,Y+l*.58);g.lineTo(X+l*.58,Y+l*.18);g.stroke()
  }else if(k==='~'){
   g.fillStyle='#374440';g.beginPath();g.moveTo(X,Y+l);g.lineTo(X+l,Y);g.lineTo(X+l,Y+l);g.fill();
   g.strokeStyle='#978762ad';g.beginPath();
   for(let i=0;i<l;i+=6){g.moveTo(X+i,Y+l);g.lineTo(X+l,Y+i)}g.stroke()
  }else{
   g.strokeStyle='#3452548a';g.strokeRect(X+.5,Y+.5,l-1,l-1)
  }
 }
 function glyph(k,x,y,n,col,bg,selected=false){
  const X=x*l,Y=y*l,L=n*l,b=l*.07;
  g.fillStyle=bg;g.fillRect(X+b,Y+b,L-2*b,L-2*b);g.strokeStyle=col;g.lineWidth=1;
  g.strokeRect(X+b,Y+b,L-2*b,L-2*b);
  icon(k,X+L*.17,Y+L*.17,col,L*.66);
  if(selected){g.strokeStyle='#ffefbf';g.lineWidth=2;g.strokeRect(X+1,Y+1,L-2,L-2);g.lineWidth=1}
 }
 const colors={bed:['#b6d5dc','#233e4b'],monster:['#f59e86','#552d2c'],echo:['#dbc4e0','#493950'],portal:['#e7cd94','#50442d'],door:['#e4b77c','#4a392a'],open:['#9ae6bc','#1a4237']};
 for(const o of m.objects){
  const k=o.kind==='door'&&o.open?'open':o.kind;
  glyph(k,o.x,o.y,span(o),...colors[k],o.id===focusId)
 }
 glyph('spawn',...m.spawn,1,'#abf4df','#245542');
 if(sound){
  points.forEach(([x,y],i)=>{
   const X=l*(x+.5),Y=l*(y+.5);
   g.beginPath();g.arc(X,Y,l*.43,0,2*Math.PI);
   g.fillStyle=i?'#f1d8a1':'#8ae4d4';g.fill();g.strokeStyle='#101e20';g.stroke();
   g.fillStyle='#101e20';g.font='bold '+Math.max(9,l*.48)+'px monospace';g.fillText(i?'B':'A',X,Y+1)
  });
 }
 if(hover){
  const [x,y]=hover,L=l*(tool==='big'&&!sound?2:1);
  g.strokeStyle='#f4dcaa';g.lineWidth=2;g.fillStyle='#ffdd9f1c';g.fillRect(x*l,y*l,L,L);
  g.strokeRect(x*l+1,y*l+1,L-2,L-2)
 }
 g.restore();$('xy').textContent=hover?'X '+hover[0]+'　Y '+hover[1]:'X —　Y —';
}
function fit(){
 const m=map(),v=$('view'),w=m.rows[0].length,h=m.rows.length;
 const scale=Math.min((v.clientWidth-2*margin-6)/w,(v.clientHeight-2*margin-6)/h);
 px=Math.max(6,Math.floor(scale*zoom));
 const d=Math.min(devicePixelRatio||1,2),width=px*w+margin*2,height=px*h+margin*2;
 grid.style.width=width+'px';grid.style.height=height+'px';grid.width=Math.ceil(width*d);grid.height=Math.ceil(height*d);g.setTransform(d,0,0,d,0,0);
 $('fit').textContent=zoom===1?'适应':Math.round(100*zoom)+'%';
 $('size').textContent=w+' × '+h;$('minus').disabled=zoom<=.75;$('plus').disabled=zoom>=3;
 draw()
}
new ResizeObserver(fit).observe($('view'));
for(const [key,d] of [['plus',.25],['minus',-.25],['fit',0]])$(key).onclick=()=>{zoom=d?Math.max(.75,Math.min(3,zoom+d)):1;fit()};
function snapshot(){return JSON.stringify([doc,id])}
function check(){
 const errs=HC.validate(doc);$('check').className=errs.length?'bad':'good';
 $('check').lastElementChild.textContent=errs.length?errs.length+' 处错误':'校验通过';
 $('undo').disabled=!past.length;$('redo').disabled=!future.length;
 return errs
}
function record(prev){
 if(prev===snapshot())return;
 past.push(prev);if(past.length>48)past.shift();future=[];check()
}
function change(fn,msg){
 const prev=snapshot();fn();record(prev);render();say(msg)
}
function undo(from,to){
 if(!from.length)return;
 to.push(snapshot());[doc,id]=JSON.parse(from.pop());switchMap(id);say(from===past?'已撤销。':'已重做。')
}
$('undo').onclick=()=>undo(past,future);$('redo').onclick=()=>undo(future,past);
function switchMap(key){
 id=key;hover=null;sound=false;tool='select';focusId=null;points=[];zoom=1;pan=false;render();
 $('view').scrollTo(0,0);say(map().name+' · 出生点 ('+map().spawn.join(', ')+')')
}
$('maps').onchange=e=>switchMap(e.target.value);
function uid(prefix){
 const ids=new Set(doc.maps.flatMap(m=>[m.id,...m.objects.map(o=>o.id)]));
 let i=1;while(ids.has(prefix+i))i++;return prefix+i
}
function modal(title,...nodes){
 $('dialogTitle').textContent=title;$('content').replaceChildren(...nodes);$('dialog').showModal()
}
$('close').onclick=()=>$('dialog').close();
$('check').onclick=()=>{
 const errors=check();
 if(errors.length)return showErrors(errors);
 modal('整包校验通过',el('p',doc.maps.length+' 张整图，共 '+doc.maps.reduce((n,m)=>n+m.objects.length,0)+' 个对象。'),el('p','已按运行核心检查地图格式、对象占格与转场配置。仍需试玩确认实际通路与落点顺序。'))
};
function showErrors(errors){
 const ul=el('ul');errors.slice(0,40).forEach(s=>ul.append(el('li',s)));
 if(errors.length>40)ul.append(el('li','另有 '+(errors.length-40)+' 处。请分批修正。'));
 modal('请检查地图',ul)
}
$('add').onclick=()=>{
 const name=inp('新整图'),key=inp(uid('map')),w=inp(15),h=inp(9),warning=el('p','','warn');
 w.type=h.type='number';w.min=h.min=5;w.max=48;h.max=36;
 const confirm=button('创建整图',()=>{
  const width=Number(w.value),height=Number(h.value);
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<5||width>48||height<5||height>36){warning.textContent='宽 5～48 格，高 5～36 格。';return}
  const rows=Array.from({length:height},(_,i)=>i===0||i===height-1?'#'.repeat(width):'#'+'.'.repeat(width-2)+'#');
  const m={id:key.value.trim(),name:name.value.trim(),rows,objects:[],spawn:[1,1]};
  const errors=HC.validate({version:1,start:m.id,maps:[m]});
  if(findMap(m.id)||errors.length){warning.textContent=findMap(m.id)?'编号已存在。':errors[0];return}
  const prev=snapshot();doc.maps.push(m);id=m.id;record(prev);$('dialog').close();switchMap(id)
 },'primary block');
 modal('新建整图',field('名称',name),field('地图编号 · 字母开头',key),row(field('宽 / 格',w),field('高 / 格',h)),warning,confirm);
};
function paint(x,y,k){
 const m=map(),obj=objectAt(m,x,y),p=m.rows[y]?.[x];
 if(!p)return;
 if(sound){
  if(p!=='.'||obj?.kind==='portal'){say('声路端点需放在同一整图的完整地面。',true);return}
  if(same(points[1-pick],x,y)){say('请选择两个不同的位置。',true);return}
  points[pick]=[x,y];pick=1-pick;inspect();draw();say('已更新声路。');return
 }
 if(k==='select'){
  focusId=obj?.id||null;inspect();draw();
  say(obj?obj.id+' · '+nameFor(obj.kind)+'，属性中可编辑。':'(' +x+', '+y+')　'+(same(m.spawn,x,y)?'出生点':p==='#'?'实墙':p==='~'?'残格':'地面'));return
 }
 if(k==='erase'){
  if(!obj)return;
  m.objects=m.objects.filter(o=>o!==obj);focusId=null;say('已移除 '+obj.id+'，保留地形。');return
 }
 if(k in tile){
  if(p===tile[k])return;
  if(obj||same(m.spawn,x,y)){say('先移除物件或移动出生点。',true);return}
  m.rows[y]=m.rows[y].slice(0,x)+tile[k]+m.rows[y].slice(x+1);
  focusId=null;say('已绘制'+nameFor(k)+'。');return
 }
 if(k==='spawn'){
  if(p!=='.'||obj){say('出生点需要完整空地。',true);return}
  m.spawn=[x,y];focusId=null;say('已移动出生点。');return
 }
 const n=k==='big'?2:1;
 for(let a=x;a<x+n;a++)for(let b=y;b<y+n;b++){
  if(m.rows[b]?.[a]!== (k==='echo'?'#':'.')||objectAt(m,a,b)||same(m.spawn,a,b)){
   say(k==='echo'?'请在未放置物件的实墙上设置异响墙。':'这里容不下该物件，请选完整空地。',true);return
  }
 }
 const kind=k==='big'?'monster':k;
 const o={id:uid(kind),kind,x,y};
 if(kind==='door')o.open=false;
 if(kind==='monster')o.size=n;
 if(kind==='portal'){
  const to=doc.maps.find(other=>other!==m)||m;o.to=to.id;o.landings=[to.spawn.slice()]
 }
 m.objects.push(o);focusId=o.id;say('已放置'+nameFor(k)+'。可在属性中调整。')
}
function point(e){
 const r=grid.getBoundingClientRect(),x=Math.floor((e.clientX-r.left-margin)/px),y=Math.floor((e.clientY-r.top-margin)/px);
 return map().rows[y]?.[x]?[x,y]:null
}
function finish(){
 if(!drag)return;
 const d=drag;drag=null;if(d.panning)return;
 if(d.prev!==snapshot()){record(d.prev);inspect()}
 draw()
}
grid.oncontextmenu=e=>e.preventDefault();
grid.onpointerdown=e=>{
 if(drag||e.button>2||e.button===1)return;
 if(pan){
  hover=null;
  drag={panning:true,pointer:e.pointerId,origin:[e.clientX,e.clientY],sx:$('view').scrollLeft,sy:$('view').scrollTop};
  grid.setPointerCapture(e.pointerId);draw();return
 }
 hover=point(e);if(!hover)return;
 const k=e.button===2?'erase':tool;
 drag={pointer:e.pointerId,prev:snapshot(),last:hover,k,continuous:!sound&&(k in tile||k==='erase')};
 grid.setPointerCapture(e.pointerId);
 paint(...hover,k);draw()
};
grid.onpointermove=e=>{
 if(drag&&drag.pointer!==e.pointerId)return;
 if(pan){
  if(drag?.panning)$('view').scrollTo(drag.sx+drag.origin[0]-e.clientX,drag.sy+drag.origin[1]-e.clientY);
  return
 }
 const next=point(e);hover=next;
 if(next&&drag?.continuous){
  const [a,b]=drag.last,[x,y]=next,n=Math.max(Math.abs(x-a),Math.abs(y-b));
  for(let i=1;i<=n;i++)paint(Math.round(a+(x-a)*i/n),Math.round(b+(y-b)*i/n),drag.k);
  drag.last=next
 }
 draw()
};
grid.onpointerleave=()=>{if(!drag){hover=null;draw()}};
grid.onpointerup=grid.onlostpointercapture=grid.onpointercancel=e=>{if(e.pointerId===drag?.pointer)finish()};
$('pan').onclick=()=>{pan=!pan;hover=null;render();say(pan?'拖动地图平移视野，选择画笔后恢复绘制。':'已退出平移。')};
function render(){
 $('pan').setAttribute('aria-pressed',pan);grid.style.cursor=pan?'grab':'crosshair';
 options($('maps'),id,true);check();
 for(const b of $('tools').children)b.setAttribute('aria-pressed',!pan&&!sound&&b.dataset.tool===tool);
 $('props').setAttribute('aria-pressed',!sound);$('sonar').setAttribute('aria-pressed',sound);
 $('tip').textContent=pan?'拖动画布平移。再次点四向箭头退出。':sound?'依次点两格设声源 A 和听者 B。选择任意绘图工具即可退出。':hints[tool][1];
 inspect();fit()
}
$('props').onclick=()=>{pan=false;sound=false;render()};
$('sonar').onclick=()=>{pan=false;sound=true;focusId=null;points=[];pick=0;render();say('点选声源 A，再点听者 B。')};
function inspect(){
 const panel=$('inspect'),m=map(),o=m.objects.find(o=>o.id===focusId);
 panel.replaceChildren();
 const add=(...n)=>panel.append(...n),note=t=>el('p',t,'note'),heading=(a,b)=>add(el('div',a,'eyebrow'),el('h3',b));
 if(sound){
  heading('A → B','声路测量');
  const choose=(t,j)=>button(t,()=>{pick=j;inspect()},pick===j?'sel':'');
  add(row(choose('A 发声',0),choose('B 听者',1)),note('在图上点选'+(pick?'听者':'声源')+'。仅按正向格传播，关闭的普通门额外花 3。'));
  for(let i=0;i<2;i++)add(pair(i?'听者 B':'声源 A',points[i]?'('+points[i].join(', ')+')':'未指定'));
  if(points[0]&&points[1]){
   const cost=HC.sound(m,points[0],points[1]),read=el('div',isFinite(cost)?'花费 '+cost:'无通路');read.id='readout';add(read);
   for(const [t,n] of [['步行',2],['奔跑',6],['重响',10]]){
    const r=pair(t+' · '+n,cost<=n?'能听见':'听不见');if(cost<=n)r.lastChild.className='good';add(r)
   }
  }
  const doors=m.objects.filter(t=>t.kind==='door');
  if(doors.length)add(note('开关以下门会修改地图，可撤销。'));
  doors.forEach(t=>add(button((t.open?'关门':'开门')+' · ('+t.x+', '+t.y+')',()=>change(()=>t.open=!t.open,'门状态已修改。'),'block')));
  return
 }
 const warn=el('div','','warn'),error=t=>{warn.textContent=t;say(t,true)};
 if(!o){
  const start=doc.start===id;
  heading(m.id+(start?'　◇ 起始整图':''),m.name);
  const name=inp(m.name);
  name.onchange=()=>{
   const val=name.value.trim();
   if(!val||/[<>\x00-\x1F\x7F]/.test(val)){name.value=m.name;error('名称须为纯文本。');return}
   change(()=>m.name=val,'名称已保存。')
  };
  const list=el('div',undefined,'list');
  list.append(pair('图幅',m.rows[0].length+' × '+m.rows.length),pair('出生点','('+m.spawn.join(', ')+')'),pair('对象',m.objects.length),pair('转场门',m.objects.filter(t=>t.kind==='portal').length),pair('怪物',m.objects.filter(t=>t.kind==='monster').length));
  add(field('整图名称',name),warn,list);
  if(!start)add(button('设为起始整图',()=>change(()=>doc.start=id,'已设为起始整图。'),'block'));
  add(note('点选对象可编辑其属性。试玩从标记 ◇ 的整图开始。'));
  if(!start)add(button('删除整图',()=>{
   const ref=doc.maps.find(a=>a!==m&&a.objects.some(t=>t.kind==='portal'&&t.to===id));
   if(ref){error(ref.name+' 有门通向本图，请先修改。');return}
   modal('删除整图',el('p','移除「'+m.name+'」及其对象？'),button('确认删除',()=>{
    const prev=snapshot();doc.maps=doc.maps.filter(t=>t!==m);record(prev);$('dialog').close();switchMap(doc.start)
   },'bad block'))
  },'bare block'));
  return
 }
 heading(o.id,nameFor(o.kind==='monster'&&o.size===2?'big':o.kind));
 add(pair('位置','('+o.x+', '+o.y+')'));
 if(o.kind==='door')add(pair('初始状态',o.open?'开启':'关闭'),button(o.open?'关门':'开门',()=>change(()=>o.open=!o.open,'门状态已修改。'),'block'));
 if(o.kind==='monster')add(pair('占格',o.size+' × '+o.size));
 if(o.kind==='portal'){
  const dest=el('select');options(dest,o.to);
  const area=el('textarea');area.rows=3;
  const show=ls=>area.value=ls.map(pt=>pt.join(', ')).join('\n');
  show(o.landings);
  dest.onchange=()=>{show([findMap(dest.value).spawn]);warn.textContent=''};
  const apply=button('应用转场配置',()=>{
   const to=findMap(dest.value);
   const lines=area.value.trim().split(/[;；\n]+/).map(l=>l.trim()).filter(Boolean);
   if(!lines.length){error('至少需要一处落点。');return}
   const landings=[];
   for(const [i,l] of lines.entries()){
    const a=l.split(/\s*[,，]\s*|\s+/);
    if(a.length!==2||a.some(s=>!/^\d+$/.test(s))||to.rows[Number(a[1])]?.[Number(a[0])]!=='.'){
     error('第 '+(i+1)+' 个落点无效，需在目标整图的完整地面。');return
    }
    const [x,y]=a.map(Number);
    if(landings.some(p=>same(p,x,y))){error('请移除重复落点。');return}
    landings.push([x,y])
   }
   change(()=>{o.to=to.id;o.landings=landings},'已保存转场配置。')
  },'block primary');
  add(field('通往整图',dest),field('落点 · 每行一对 x, y',area),note('第一行是主落点，后续按顺序尝试。修改后请点应用。'),warn,apply)
 }
 if(o.kind==='echo'||o.kind==='bed')add(note(hints[o.kind][1]));
 add(button('移除物件',()=>change(()=>{m.objects=m.objects.filter(t=>t!==o);focusId=null},'已移除物件。'),'block bad'))
}
function help(){
 modal('制图室操作',...[
 '先选画笔，再点地图。地面、实墙、残格和移除工具可按住拖动。放大后点下方四向箭头，拖动画布。再次点箭头或选择画笔退出平移。',
 '异响墙只能放在实墙上。点「选择」再点普通门可调整开关。转场门可配置多行落点，按「应用转场配置」保存。',
 '声路页点两格可读传播花费。选择绘图工具回到编辑。方向键移动光标，空格绘制，Delete 移除物件。',
 'Ctrl + Z 撤销，Ctrl + Y 重做，Ctrl + S 导出。关闭前记得导出，编辑器不会自动写盘。',
 '试玩会打开独立窗口。大地图或浏览器拦截时，请导出 JSON，再到游戏页手动导入。'
 ].map(s=>el('p',s)))
}
$('help').onclick=$('mobileHelp').onclick=help;
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  const next=JSON.parse((await f.text()).replace(/^\uFEFF/,''));
  const errors=HC.validate(next);
  if(errors.length){showErrors(errors);return}
  const prev=snapshot();doc=next;id=doc.start;record(prev);switchMap(id);saved=JSON.stringify(doc);say('已载入 '+f.name+'。可撤销到上一份地图。')
 }catch(_){showErrors(['不能读取这份 JSON，原地图未改动。'])}
};
$('save').onclick=()=>{
 const errors=check();if(errors.length)return showErrors(errors);
 const a=el('a'),url=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)+'\n'],{type:'application/json'}));
 a.download='HC-'+doc.start+'.json';a.href=url;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);saved=JSON.stringify(doc);say('已发起 JSON 下载，请确认文件已保存。')
};
$('play').onclick=()=>{
 const errors=check();if(errors.length)return showErrors(errors);
 const data=encodeURIComponent(JSON.stringify(doc));
 if(data.length>100000){showErrors(['地图过大，请导出 JSON 后在游戏页导入。']);return}
 const a=el('a');a.target='_blank';a.rel='noopener';a.href='../game/index.html#map='+data;a.click();say('试玩已请求新窗口。若未打开，请导出后在游戏页导入。')
};
window.addEventListener('beforeunload',e=>{if(JSON.stringify(doc)!==saved){e.preventDefault();e.returnValue=''}});
window.addEventListener('keydown',e=>{
 if($('dialog').open||e.isComposing||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)||drag)return;
 const k=e.key.toLowerCase();
 if(e.metaKey||e.ctrlKey){
  const a={s:'save',z:e.shiftKey?'redo':'undo',y:'redo'}[k];if(typeof a==='string'){e.preventDefault();$(a).click()}return
 }
 if(e.target!==grid||pan)return;
 const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]},d=arrows[e.key];
 if(!hover)hover=map().spawn.slice();
 if(Array.isArray(d)){
  e.preventDefault();const [x,y]=hover;if(map().rows[y+d[1]]?.[x+d[0]])hover=[x+d[0],y+d[1]];draw()
 }else if([' ','Delete'].includes(e.key)&&!e.repeat){
  e.preventDefault();const prev=snapshot();paint(...hover,e.key==='Delete'?'erase':tool);record(prev);inspect();draw()
 }
});
switchMap(id);
})();
