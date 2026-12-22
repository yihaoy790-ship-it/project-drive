'use strict';
// 离线页面不能依赖 fetch(file://...)。从 K1 生成一个外部脚本，供游戏、制图和试配共用。
const fs=require('node:fs'),path=require('node:path');
const {check}=require('./skill_model.js');
const root=path.resolve(__dirname,'..');
function load(key){
  const f=path.join(root,'HC_K1','core',key+'.jsonl');
  return fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').split(/\r?\n/).map((row,i)=>{
    if(!row.trim())return undefined;
    try{return JSON.parse(row)}catch(e){throw Error(key+' 第 '+(i+1)+' 行有误。'+e.message)}
  }).filter(x=>x!==undefined);
}
function source(){
  const actors=load('actors'),skills=load('skills');
  if(actors.length!==13||actors.some((a,i)=>a.id!=='C'+String(i+1).padStart(2,'0')||!a.name||!Array.isArray(a.start)))throw Error('请核对 C01 到 C13 的顺序和起始技能。');
  const {pending,by}=check(skills,actors);
  if(!by.get('H018')||!by.get('H055')||!['H055','H018'].every(k=>actors[1].start.includes(k)))throw Error('试靶依赖的起始技能改变，请先调整试靶与测试。');
  console.log('角色 '+actors.length+' 名 · 技能 '+skills.length+' 条 · 费用待填 '+(pending.join('、')||'无'));
  return {actors,skills};
}
function render(doc){
  return 'const HCCatalog = '+JSON.stringify(doc,null,1)+';\n'+
    "if(typeof window!=='undefined')window.HCCatalog=HCCatalog;\n"+
    "if(typeof module!=='undefined'&&module.exports)module.exports=HCCatalog;\n";
}
function sync(write){
  const f=path.join(root,'assets','catalog.js'),s=render(source());
  if(fs.existsSync(f)&&fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n')===s){console.log('通过 · 运行目录与 K1 一致');return}
  if(!write)throw Error('目录未同步。确认 K1 变更后运行 node tools/sync-data.cjs --write');
  const tmp=f+'.'+process.pid+'.tmp';
  fs.writeFileSync(tmp,s,{flag:'wx'});
  try{fs.renameSync(tmp,f)}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
  console.log('已生成 assets/catalog.js');
}
if(require.main===module){
  try{
    if(process.argv.length>3||!['--write','--check',undefined].includes(process.argv[2]))throw Error('参数为 --check 或 --write');
    sync(process.argv[2]==='--write');
  }catch(e){console.error(e.message);process.exitCode=1}
}
module.exports={source,render,sync};
