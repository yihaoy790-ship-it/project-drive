'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
for(const f of ['tools/sync-data.cjs','tools/check-map.cjs','tests/engine.cjs','tests/duel.cjs','tests/save.cjs','tests/skills.cjs','HC_K1/tools/C01/check.cjs']){
 const run=require('node:child_process').spawnSync(process.execPath,[path.join(root,f)],{cwd:root,stdio:'inherit'});
 if(run.error)throw run.error;
 if(run.status!==0)process.exit(1);
}
const data=require('../maps/metro.json'),review=require('../tools/check-map.cjs');
assert.deepEqual(data,require('../game/sample.js'));
assert.deepEqual(review(data),{errors:[],warnings:[]});
let cp=()=>JSON.parse(JSON.stringify(data)),doc=cp();
const portal=d=>d.maps[0].objects.find(o=>o.kind==='portal');
portal(doc).landings=[[4,4]];
assert.ok(review(doc).warnings.some(x=>x.includes('全部落点')));
doc=cp();portal(doc).landings=[[4,4],[2,5]];
assert.ok(review(doc).warnings.some(x=>x.includes('备用点')));
doc=cp();portal(doc).to='missing';assert.ok(review(doc).errors.length);
doc=cp();doc.maps[0].objects=doc.maps[0].objects.filter(o=>o.kind!=='portal');
assert.ok(review(doc).warnings.some(x=>x.includes('无转场路径')));
doc=cp();doc.maps[1].objects=doc.maps[1].objects.filter(o=>o.kind!=='portal');
assert.ok(review(doc).warnings.some(x=>x.includes('无回到起始图')));
const sample=fs.readFileSync(path.join(root,'FORMAT.md'),'utf8').split('```json')[1].split('```')[0];
assert.deepEqual(review(JSON.parse(sample)).errors,[]);
console.log('通过 · 样图、格式文档、落点与有向转场预检');
