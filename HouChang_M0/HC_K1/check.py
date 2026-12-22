"""只校验资料本身，不加载游戏。"""
from lookup import base, read, json
def require(ok, label):
    if not ok: raise ValueError(label)
for f in base.glob('*/*.json'):
    json.loads(f.read_text(encoding='utf8'))
counts={}
for f in base.glob('*/*.jsonl'):
    ids=[r['id'] for r in read(f.parent.name,f.stem)]
    require(len(ids)==len(set(ids)),str(f))
    counts[f.stem]=len(ids)
nodes={s['id']:s for s in read('core','skills')}
done=set()
def visit(k,trail):
    require(k in nodes and k not in trail, '前置缺失或成环 '+k)
    if k in done:return
    n=nodes[k]
    if k in ('H084','H085','H086') and n['cost'] is None:
        require(bool(n.get('pending')),'未定费用须标明 '+k)
    else:
        require(type(n['cost']) is int and n['cost'] in (1,2), '费用 '+k)
    for dep in n['pre']:
        visit(dep,trail+[k])
    done.add(k)
for key in nodes:visit(key,[])
nos=[n['no'] for n in nodes.values() if n.get('no') is not None]
require(len(nos)==len(set(nos)) and set(range(1,37))<=set(nos),'公共编号')
for e in read('core','equipment'):
    require('mind' not in e['mods'],e['id'])
for a in read('core','actors'):
    s=a['R1']
    require(s['hp'] in (80,100,120) and s['白板防御']==0,a['id'])
    require('精神力' not in s and '灵视' in s and max(s[x] for x in ('灵性','灵力','灵感'))<=15,a['id'])
    start=set(a['start'])
    require(len(start)==len(a['start']),a['id'])
    for k in start:
        n=nodes[k]
        require(n['visible'] and n['learnable'] and set(n['pre'])<=start and int(a['id'][1:]) not in n.get('ban',[]),a['id']+k)
    require(s['灵感']-sum(nodes[k]['cost'] for k in start)==a['free']>=0,a['id'])
for p in read('core','patterns'):
    for k in p.get('cycle',[])+[v['skill'] for v in p.get('steps',[]) if 'skill' in v]:
        require(k in nodes,p['id'])
for r in read('core','recipes'):
    require(r['need'] in nodes,r['id'])
g=json.loads((base/'core/growth.json').read_text(encoding='utf8'))
require(g['learn']['costs']==[1,2] and g['learn']['cost2CalendarGate'] is False and g['learn']['inRunUnlockDuringSleepOnly'] and g['learn']['startingSkillsCount'],'学习条件')
require(g['draw']['skill'] in nodes and g['rite']['threshold']==3,'祭坛')
require('godId' in g['rite']['favourCounter'] and g['draw']['recipientCount']==1 and g['tattoo']['permission']=='全队可受刺青','授权范围')
require(g['draw']['requiredSkills']==g['tattoo']['requiredSkills']==['H055','H078'],'双技能条件')
require(g['draw']['item']=='粉笔' and g['tattoo']['item']=='刀器' and not g['tattoo']['reversible'],'绘刻与刺青')
tree={'H045':[],'H048':['H045'],'H044':['H048'],'H050':[],'H054':['H050','H044'],'H084':['H054'],'H055':[],'H043':[],'H085':['H084','H055','H043']}
require(all(set(nodes[k]['pre'])==set(v) for k,v in tree.items()),'器官摘取九节点')
require(len({r['name'] for r in read('core','souls')})==counts['souls']==28,'灵魂谱系')
require(counts['altars']==5 and all(r['空白祭坛'] and r['脸上刺青'] for r in read('core','altars')),'祭坛与刺青')
r5={r['id']:r for r in read('core','rules')}
altar=r5['R37']
require(altar['头颅换碎片']==[3,1] and altar['碎片换灵魂石']==[4,1] and altar['每石所需完整头颅']==12,'第 6 份兑换比例')
require(r5['R46']['四选一']==['灵感','灵视','灵性','灵力'] and g['permanentGrowth']['choices']==r5['R46']['四选一'],'四灵选项')
require(r5['R25']['倒计时秒数']==90 and not r5['R25']['战斗计时'] and '战后割头' in r5['R25']['计时动作'],'站台扣时')
s6={r['id']:r for r in read('notes','四灵数值')}
pts=[x for x in s6.values() if 'V' in x]
require(len(pts)==7,'灵视样点数量')
for pt in pts:
    v=pt['V']
    miss=4+0.5*(8-v)**2 if v<=8 else min(22,4+0.75*(v-8))
    require(pt['Miss']==miss and pt['物暴']==min(75,2.5*v) and pt['魔暴']==pt['物暴']/2,pt['id']+' 拟稿曲线')
zones=[x for x in read('notes','区域怪物标尺') if '区域' in x]
require(len(zones)==4 and all(x['灵视']==s6['Tune-03']['最低灵视'][x['区域']] for x in zones),'区域门槛引用')
hunter={r['id']:r for r in read('notes','地铁猎场')}
wh=[x for x in hunter.values() if '波次' in x]
assertion=hunter['Audit-01']
wt=[sum(y['数量'] for y in x['怪物']) for x in wh]
strong=sum(y['数量'] for x in wh for y in x['怪物'] if y.get('头颅')=='强者')
ordinary=sum(wt)-strong
loss=sum(y['数量'] for x in wh for y in x['怪物'] if y.get('自爆后可割头') is False)
require(wt==assertion['各波只数'] and sum(wt)==assertion['总只数'] and ordinary==assertion['常规头颅上限'] and strong==assertion['另计强者头颅'] and ordinary-loss==assertion['两只自爆后常规上限'],'站台数量与核算记录须同步')
target=hunter['Hunt-01']['常规头颅目标']
require([v-ordinary for v in target]==assertion['目标缺口'],'站台收益核对')
if ordinary<target[0]: print(f'待调整 · 波次拟稿最多 {ordinary} 颗常规头颅，定稿目标 {target[0]}～{target[1]} 颗，强者头颅另计。')
require(list(r5['R16']['每回合行动数'].values())==[1,2,3,4],'敏捷多动')
math5={r['id']:r for r in read('core','combat_math')}
require(len(math5)==5 and math5['Math-03']['暴击倍率']==math5['Math-05']['暴击倍率']==2,'结算顺序')
require([max(0,x['每次物攻']-x['物防'])*x['次数'] for x in math5['Math-04']['原文算例']]==[21,41],'逐次固定减防')
require(sum(counts[x] for x in ('Skills','Enemies','Items','Armors','Weapons','States'))==2460,'参考库')
print('通过 ·',counts['actors'],'名角色 ·',len(done),'条技能 · 前置、开局、引用、成长规则与参考索引')


# 第 7 份增量 · 只检查数据与链接。场景模拟留给独立原型。
show7={r['id']:r for r in read('notes','演出与简历')}
space7={r['id']:r for r in read('notes','场景与异常')}
require(len(show7)==27 and len(space7)==20,'第 7 份两张表的条目数')
all7={**r5,**show7,**space7,**{r['id']:r for r in read('notes','opening')}}
for i in range(51,58):
    n=r5['R'+str(i)]
    require((base/n['source']).is_file() and all(k in all7 for k in n['关联']),n['id']+' 增量交叉引用')
require(r5['R54']['常规占格']==[[1,1],[2,2]] and not r5['R54']['固定地图尺寸'],'常规占格')
require(r5['R55']['黑屏']=={'普通门':False,'转场门':True,'条件重入':True,'切换变体地图':True},'转场判定')
for i in (1,2):
    d=space7['Door-%02d'%i]
    require(d['执行转场']==d['黑屏']==(i==2),'两种门')
for i in range(1,6):
    c=space7['Case-%02d'%i]
    require(c['执行转场']==c['转场黑屏']==(i<=3),'异常调用 '+c['id'])
require(r5['R52']['拿牌耗体力'] and all(r5['R52'][k] is None for k in ('每次体力消耗','换牌资源','可选张数')),'梦中试值未升格')
require(show7['Stage-03']['试放']==[3,7,9] and show7['Dream-05']['标注']=='原型试值','试验图与试值')
require([show7['Form-%02d'%i]['name'] for i in range(1,10)]==['政治面貌','求职意向','所学专业','教育背景','实习经历','专业特长','奖励荣誉','自我评价','备注'],'简历九栏')
require([show7['Photo-%02d'%i]['name'] for i in range(1,6)]==['灵视状态','死亡','绿神感染','红神感染','灵感过曝'],'证件照五态')
p=space7['Build-03']
cols,rows=p['地面']
w,h=p['每格']
s=p['倍率']
require([cols*w*s,(rows*h+sum(p['上下留边']))*s]==p['导出']==[1664,936],'07 站台投影')
require((base/'tools/候场-背景像素化工具.html').is_file(),'轻量贴图工具')
page7=(base/'第07份更新.html').read_text(encoding='utf-8')
require(all('id="'+key+'"' in page7 for key in list(show7)+list(space7)),'增量阅读页定位')
print('通过 · 第 7 份增量 · 7 条规则索引 ·',len(show7)+len(space7),'条演出、简历与场景记录')

from pathlib import Path
import hashlib
chapters=list(read('notes','全游戏规范'))
require([x['id'] for x in chapters]==[f'Spec{i:02d}' for i in range(1,17)],'全游戏规范章节顺序')
page8=(base/'本次更新.html').read_text(encoding='utf8')
for x in chapters:
    p=base/x['file']
    require(p.is_file() and p.parent==base/'spec' and 'id="'+x['id']+'"' in page8,x['id']+' 阅读页或来源缺失')
    require(hashlib.sha256(p.read_bytes()).hexdigest()==x['sha256'],x['id']+' 正文已改变，请同步索引和阅读页')
    require('## '+x['section']+'　' in p.read_text(encoding='utf8'),x['id']+' 速查位置改变')
require(chapters[8]['status']=='部分已定' and chapters[-1]['status']=='讨论稿','禁止把待定稿自动升格')
require(len(list((base/'appendix').glob('*.md')))==1,'独立讨论稿遗漏')
print('通过 · 第 8 份增量 · 16 章，14 章确认规则、09 部分已定、16 讨论稿，另存 1 份结算附录')
