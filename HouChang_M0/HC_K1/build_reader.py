"""离线重建规范目录和阅读页，Python 3.10及以上。"""
from pathlib import Path
import json, hashlib, re, html
base=Path(__file__).resolve().parent
metadata=[
 ('01.1','已确认','主角死亡不换人。仅成功睡眠推进时段。第四天早间只结算。存档执行 04，结局执行 15。'),
 ('02.9','已确认','全城随时段同步。两处安全屋按确定的组别安置，记录队伍归属。局部限时按各事件独立处理。'),
 ('03.10','已确认','模板单一继承，个体按编号续存。04 生成 13 名二重身，复制合格技能，私物各自持有。'),
 ('04.9','已确认','神仆处主动保存并覆盖唯一节点，大厅载入。普通死亡保留节点，烧档只删对应局。'),
 ('05.10','已确认','八向移动和倒退，常规 1×1、2×2，斜行不穿角。主动开关普通门，转场成功才计数。'),
 ('06.10','已确认','无靠近提示。探查、交互、选面分开。触及和资格要复核，短反馈不暂停追逐。'),
 ('07.10','已确认','独立检查目击与可达声源。正向声路，关门另加 3。追兵查最后线索，接战交给 08。'),
 ('08.10','已确认','强制事件优先。睡眠中断只选最近一只，战后不补睡。回图先处理同刻事实，再给一个结果。'),
 ('09.10','部分已定','强制调用按每人每份原件每场一次，封存并降低本场握牌上限。09.10 待确认，重合条文依 10、11。'),
 ('10.10','已确认','按段结算实际损失，红字逐次跳，零伤跳 0。对战方 HP 默认隐藏。部位、异常和追击独立处理。'),
 ('11.8','已确认','全队共用长桌，10 张候选，个人领受，扣个人余额及梦中公共体力。首夜所学进入 04 复制。'),
 ('12.8','已确认','公物私物分开。同质按量，特殊按件。有效装备的物攻魔攻可叠加，人物属性仅计一次。'),
 ('13.8','已确认','配方本局共享，个人技能独立。制作与交易提交前复核，缺料整笔取消，同一实物只花一次。'),
 ('14.8','已确认','本体死亡、活体变异、段末转化分别登记。精英是新个体，遗物不复制，死亡照片以已知者为准。'),
 ('15.8','已确认','交易承诺、词式简历。S、A、B、C、DI、DII、E、N 只取一个。13 名参赛者各有后日谈。'),
 ('16.7','讨论稿','粗像素场景、黑边人物、声音字幕、键位与输出。已定的前章规则继续生效，新增建议待确认。')]
def info():
 out=[]
 for i,(section,status,summary) in enumerate(metadata,1):
  f,=(base/'spec').glob('规范%02d-*.md'%i)
  doc=f.read_text(encoding='utf8')
  title=doc.splitlines()[0].split('　',1)[1].strip()
  version=re.search(r'(?:V|版本 )([0-9.]+)',doc.splitlines()[2])[1]
  out.append(dict(id=f'Spec{i:02d}',name=title,别名=['规范%02d'%i],file=f.relative_to(base).as_posix(),status=status,version=version,section=section,summary=summary,sha256=hashlib.sha256(f.read_bytes()).hexdigest()))
 return out
esc=html.escape
def inline(text):
 s=esc(text.strip())
 s=re.sub(r'[*][*]([^*]+?)[*][*]',r'<strong>\1</strong>',s)
 s=re.sub(r'`([^`]+)`',r'<code>\1</code>',s)
 return s
def render(path):
 lines=(base/path).read_text(encoding='utf-8').splitlines()
 out=[];mode=None
 for line in lines+['']:
  if line.startswith('```'):
   if mode=='code':mode=None;out.append('</pre>')
   else:out.append('<pre>');mode='code'
   continue
  if mode=='code':out.append(esc(line)+'\n');continue
  if line.startswith('|') and line.rstrip().endswith('|'):
   if re.fullmatch(r'[|: \-]+',line):continue
   k='th' if mode!='table' else 'td'
   if mode!='table':mode='table';out.append('<div class="tb"><table>')
   out.append('<tr>'+''.join('<'+k+'>'+inline(t)+'</'+k+'>' for t in line.strip()[1:-1].split('|'))+'</tr>')
   continue
  if mode=='table':out.append('</table></div>');mode=None
  if line.startswith('# '):continue
  if not line.strip() or line.strip()=='---':continue
  if line.startswith('## '):
   title=line[3:];part=title.split('　')[0]
   out.append('<h2 data-section="'+esc(part)+'">'+inline(title)+'</h2>')
  elif line.startswith('### '):out.append('<h3>'+inline(line[4:])+'</h3>')
  elif line.startswith('>'):out.append('<blockquote>'+inline(line[1:])+'</blockquote>')
  else:out.append('<p>'+inline(line)+'</p>')
 return ''.join(out)
def main():
 rows=info()
 (base/'notes/全游戏规范.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in rows),encoding='utf8')
 tips='notes/设定增量08-全游戏规范.md'
 add=[dict(id='Guide',file=tips,status='阅读说明',section='',name='新旧规则怎么衔接',summary='先查修订表，再看分章确认项。用左侧目录或搜索框读全文。'),*rows,dict(id='Appendix',file='appendix/结算演出与历次记录-独立讨论稿.md',name='结算演出与历次记录',status='独立提案',section='',summary='原同号提案留档。结局判定请读规范 15。')]
 out=[];nav=[]
 for i,x in enumerate(add):
  no='卷首' if not i else '附录' if i==17 else f'{i:02d}'
  state=x['status'];title=esc(x['name']);id=x['id'];section=x['section']
  chip='' if state=='已确认' else '<small>'+state+'</small>'
  nav.append(f'<a href="#{id}"><b>{no}</b><span>{title}{chip}</span></a>')
  jump=f'<button data-jump="{section}">速查 {section} ↓</button>' if section else ''
  prefix=no if not section else '规范 '+no+'　／　V'+x['version']
  source=f'<a href="{esc(x["file"])}">原文 ↗</a>'
  desc=inline(x['summary'])
  out.append(f'<article id="{id}" hidden><div class="tag">{prefix}　·　{state}</div><h1>{title}</h1><div class="lead">{desc}</div><div class="links">{jump}{source}</div>'+render(x['file'])+'</article>')
 template=(base/'reader.tpl').read_text(encoding='utf8')
 (base/'本次更新.html').write_text(template.replace('@@MENU@@',''.join(nav)).replace('@@BODY@@',''.join(out)),encoding='utf8')
 intro='''# 《候场》资料索引 K1

2026 年 12 月 21 日 · 增量 08 · 全游戏统一规范

从[本次更新.html](本次更新.html)离线查阅全文。阅读顺序和冲突取舍见[本份说明](notes/设定增量08-全游戏规范.md)。第 1～7 份、借鉴资料边界、13 人与 91 技能、装备与地图工具见[前七份说明](前七份说明.md)。[上次更新](第07份更新.html)保留原图索引。正文以各章明确确认项为准，举例、试值不自动升格。

| 章 | 标题 | 状态 | 速查 | 重点 |
|---|---|---|---|---|
'''
 for i,x in enumerate(rows,1):
  intro+=f'| {i:02d} | [{x["name"]}]({x["file"]}) | {x["status"]} | {x["section"]} | {x["summary"]} |\n'
 intro+='''
旧同号[结算演出与历次记录](appendix/结算演出与历次记录-独立讨论稿.md)只作独立讨论。第 15 章正文沿用 V0.5，按现题名归档。试验代码及媒体只在 M0 开发包分发。K1 可独立使用。

## 本目录内常用命令

```text
python lookup.py --spec
python lookup.py --spec 规范05
python lookup.py --spec 烧档 --limit 5
python lookup.py H018
python lookup.py C02
python check.py
```

编辑后，按已经确认的决定同步 build_reader.py 中的 metadata、冲突表和检查规则，再执行 python build_reader.py 与 python check.py。勿把草案直接改成已定。所需环境为 Python 3.10 或更高版本，不需要外部库。
'''
 (base/'README.md').write_text(intro,encoding='utf8')
if __name__=='__main__':main()
