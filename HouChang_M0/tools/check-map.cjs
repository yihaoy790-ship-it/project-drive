'use strict';
// 有向图只做静态预检。允许有意设置单行通道和堵住的备用落点。
const fs=require('node:fs'),path=require('node:path'),HC=require('../game/engine.js');
const at=(o,x,y)=>x>=o.x&&y>=o.y&&x<o.x+(o.kind==='monster'?o.size:1)&&y<o.y+(o.kind==='monster'?o.size:1);
function review(doc){
 const errors=HC.validate(doc),warnings=[];
 if(errors.length)return {errors,warnings};
 const maps=new Map(doc.maps.map(m=>[m.id,m])),paths=new Map(doc.maps.map(m=>[m.id,[]]));
 const canLand=(m,[x,y])=>!m.objects.some(o=>at(o,x,y)&&(o.kind!=='door'||!o.open));
 for(const m of doc.maps){
  for(const o of m.objects.filter(o=>o.kind==='portal')){
   if(!o.landings.some(p=>canLand(maps.get(o.to),p)))warnings.push(o.id+' 的全部落点在开局被占。');
   else if(!canLand(maps.get(o.to),o.landings[0]))warnings.push(o.id+' 的首选落点在开局被占，需使用备用点。');
   paths.get(m.id).push(o.to);
  }
  const [x,y]=m.spawn;
  if(m.objects.some(o=>o.kind==='monster'&&[-1,0,1].some(i=>[-1,0,1].some(j=>at(o,x+i,y+j)))))
   warnings.push(m.id+' 出生点紧邻怪物，请核对开场接战。');
 }
 function reachable(start){
  const visited=new Set([start]);
  for(const id of visited)for(const next of paths.get(id))visited.add(next);
  return visited;
 }
 const seen=reachable(doc.start);
 for(const id of maps.keys()){
  if(!seen.has(id))warnings.push(id+' 从起始图无转场路径。');
  else if(!reachable(id).has(doc.start))warnings.push(id+' 无回到起始图的转场路径。');
 }
 return {errors,warnings};
}
if(require.main===module){
 const files=process.argv.slice(2);
 if(!files.length)files.push(path.resolve(__dirname,'..','maps','metro.json'));
 for(const f of files)try{
  const doc=JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
  const {errors,warnings}=review(doc);
  console.log(path.basename(f)+' · '+(errors.length?'格式错误':doc.maps.length+' 张整图，'+doc.maps.reduce((n,m)=>m.objects.length+n,0)+' 个对象'));
  for(const w of warnings)console.warn('复核 · '+w);
  for(const e of errors)console.error('错误 · '+e);
  if(errors.length)process.exitCode=1;
 }catch(e){console.error(f,e.message);process.exitCode=1}
}
module.exports=review;
