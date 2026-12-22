<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>候场 · 统一规范｜增量 08</title>
<style>
*{box-sizing:border-box}body{--dark:#12292b;--tan:#dfca9e;--rust:#913423;--line:#cbc5b7;--paper:#f3f0e6;--ser:"Noto Serif CJK SC",SimSun,serif;--san:"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;margin:0;font:16px/1.9 var(--san);background:var(--paper);color:#202a29}
a{color:inherit;text-underline-offset:.25em}button,input{font:inherit;color:inherit;padding:6px 10px;border:1px solid var(--line);background:transparent}button{cursor:pointer}
header{background:var(--dark);color:#f4f1de;display:flex;align-items:center;gap:24px;padding:14px max(4vw,calc((100% - 1340px)/2));font-size:14px;border-bottom:3px solid #bfa97d}
header strong{font:600 25px var(--ser);letter-spacing:.17em}header a{margin-left:auto;color:var(--tan);text-decoration:none}
main{width:min(92vw,1340px);margin:auto;display:grid;grid-template-columns:280px minmax(0,1fr);gap:clamp(35px,6vw,92px)}aside{border-right:1px solid var(--line);position:sticky;top:0;max-height:100vh;overflow:auto;padding:30px 18px 40px 0}
input{width:100%;font-size:16px;background:#fcfaf5}#count{font-size:13px;color:#5c655e;margin:9px 0}
nav a{display:flex;gap:10px;align-items:baseline;font-size:14px;line-height:1.65;text-decoration:none;padding:10px 7px;border-top:1px solid #d8d3c6}
nav b{font:14px Georgia,var(--ser);min-width:29px;color:#8a5742}nav a[aria-current=true]{background:#e6dfce;color:#732815;font-weight:600}nav a:hover,button:hover{background:#e5decd}
nav small{display:block;color:#94402d;font-size:12px}section{padding:40px 0 90px;min-width:0;max-width:910px;overflow-wrap:anywhere}h1,h2,h3{font-family:var(--ser);line-height:1.48;color:var(--dark)}h1{margin:10px 0;font-size:clamp(26px,3vw,41px)}h2{margin-top:2.1em;font-size:24px;border-bottom:1px solid var(--line);padding-bottom:.5em;scroll-margin-top:16px}h3{margin-top:1.6em;font-size:20px}
.tag,.links{font-size:14px;color:var(--rust)}.links{display:flex;align-items:center;gap:22px;margin:15px 0 28px}.lead{font:18px/1.85 var(--ser);color:#4e5c54}.tb{overflow:auto}
table{border-collapse:collapse;width:100%;font-size:15px;line-height:1.75}th,td{text-align:left;padding:11px 12px;border:1px solid var(--line);min-width:7em;vertical-align:top}th{background:#dfdfd1}tr:nth-child(even) td{background:#ffffff42}
blockquote{border-left:3px solid var(--rust);color:#6b382e;margin:0 0 .4em;padding-left:18px;font:17px/1.8 var(--ser)}pre{white-space:pre-wrap}p{margin:1em 0}code{font-family:monospace;color:#793726}mark{background:#ffd983}#mobile{display:none}[hidden]{display:none!important}
@media(max-width:800px){header{font-size:12px;gap:12px;padding:14px 4vw}header strong{font-size:21px}main{display:block}#mobile{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);padding:12px 0}aside{position:relative;display:none;border:0;max-height:65vh;padding:16px 5px 0 0}aside.open{display:block}section{padding:28px 0 55px}h2{font-size:21px}td,th{font-size:14px;padding:8px}td:first-child,th:first-child{min-width:3em}.lead{font-size:17px}}
</style>
<header><strong>候场</strong><span>K1　／　规范索引 08</span><a href="第07份更新.html">上期图录 ↗</a></header>
<main><button id="mobile">章节目录与搜索　＋</button><aside><input type="search" id="query" placeholder="全文检索，如「备用落点」" aria-label="检索规范"><div id="count"></div><nav>@@MENU@@</nav></aside><section>@@BODY@@</section></main>
<script>
const el=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],side=el('aside'),inbox=el('#query'),pages=all('article'),buttons=all('nav a'),idx=pages.map(a=>a.textContent.toLowerCase());
function openSide(v){side.classList.toggle('open',v);el('#mobile').textContent=v?'收起目录　−':'章节目录与搜索　＋'}
function search(){
 const term=inbox.value.toLowerCase().trim();let count=0;
 buttons.forEach((a,i)=>{const hit=!term||idx[i].includes(term)||a.textContent.includes(term)||('规范'+a.firstElementChild.textContent)===term;a.hidden=!hit;if(hit)count++});
 el('#count').textContent=term?'命中 '+count+' 篇，点章节定位':'16 章　／　1 份附录';
}
function choose(){
 const key=location.hash.slice(1);
 if(key&&/^(?:works|(?:Case|Grid|Build|Door|Sense|Form|Menu|Card|Photo|Stage|Dream)-\d+)$/.test(key)){location.replace('第07份更新.html#'+key);return}
 const target=pages.find(a=>a.id===key)||pages[0];
 for(const a of pages)a.hidden=a!==target;
 buttons.forEach(a=>a.setAttribute('aria-current',String(a.hash==='#'+target.id)));
 openSide(false);all('mark').forEach(e=>e.replaceWith(e.textContent));target.normalize();window.scrollTo(0,0);
 const term=inbox.value.toLowerCase().trim();if(!term)return;
 const it=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);let t;
 while(t=it.nextNode()){
  const pos=t.data.toLowerCase().indexOf(term);if(pos<0)continue;
  const part=t.splitText(pos);part.splitText(term.length);const m=document.createElement('mark');m.textContent=part.textContent;part.replaceWith(m);m.scrollIntoView({block:'center'});break;
 }
}
el('#mobile').onclick=()=>openSide(!side.classList.contains('open'));
inbox.oninput=search;inbox.onkeydown=e=>{if(e.key==='Enter')buttons.find(a=>!a.hidden)?.click()};
for(const a of buttons)a.onclick=e=>{if(a.hash===location.hash){e.preventDefault();choose()}};
for(const b of all('[data-jump]'))b.onclick=()=>b.closest('article').querySelector('[data-section="'+b.dataset.jump+'"]')?.scrollIntoView();
window.addEventListener('hashchange',choose);search();choose()
</script></html>
