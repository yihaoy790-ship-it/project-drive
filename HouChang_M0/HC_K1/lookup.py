"""离线按需查询。仅打开同目录包内数据。Python 3.10+。"""
import argparse, json, sys
from pathlib import Path
base=Path(__file__).resolve().parent
def read(folder,table):
 with (base/folder/(table+'.jsonl')).open(encoding='utf-8') as f:
  for line in f:
   if line.strip(): yield json.loads(line)
def show(obj): print(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
def first_rest():
 actors=list(read('core','actors'))
 nodes={r['id']:r for r in read('core','skills')}
 choices={}
 for actor in actors:
  owned=set(actor['start'])
  free=actor['R1']['灵感']-sum(nodes[i]['cost'] for i in owned)
  picks=[n['name'] for i,n in nodes.items() if i not in owned and n['visible'] and n['learnable']
         and n['cost']==2 and free>=2 and set(n['pre'])<=owned and not n.get('token')
         and i!='H055' and int(actor['id'][1:]) not in n.get('ban',[])]
  if picks:choices[actor['name']]=picks
 show({'旧试配人数':len(actors),'有候选人数':len(choices),'首次睡眠各自可选项':choices,'口径':'已有前置，空余足够，无额外信物。逐项独立，不计回忆与成长，不代表玩家概率。'})
def plan(who,code):
 actor=next((r for r in read('core','actors') if who in (r['name'],r['id'])),None)
 nodes={n['id']:n for n in read('core','skills')}
 if not actor or code not in nodes:raise SystemExit('角色或技能不存在。示例：--plan 程砚 H063')
 ids=set(actor['start']);todo=[];seen=set();notes=[]
 def visit(k):
  if k in ids or k in todo:return
  if k in seen: raise SystemExit('前置环 '+k)
  seen.add(k);n=nodes[k]
  for req in n['pre']:visit(req)
  todo.append(k)
  if not n['visible'] or not n['learnable']:notes.append(k+' 非玩家可点亮')
  if int(actor['id'][1:]) in n.get('ban',[]):notes.append(k+' 试配禁学')
  if n.get('token'): notes.append(k+' 另核对信物 '+n['token'])
  if k=='H055':notes.append('另核对亲和所需的凝结物')
  if n.get('pending'):notes.append(n['pending'])
 visit(code)
 left=actor['R1']['灵感']-sum(nodes[k]['cost'] for k in ids)
 unknown=[k for k in todo if nodes[k]['cost'] is None]
 subtotal=sum(nodes[k]['cost'] for k in todo if nodes[k]['cost'] is not None)
 cost=None if unknown else subtotal
 if unknown: notes.append({'已知部分试算':subtotal,'费用待定':unknown,'提示':'需求与缺口未定，不能按零计费。'})
 if code=='H086': notes.append('净化由自然之神脸上刺青授予，需灵感。此处仅查占用，不走常规睡眠学习。')
 show({'试算':actor['name'],'初始持有':code in ids,'未学前置及目标':[(k,nodes[k]['name'],nodes[k]['cost']) for k in todo],'空余':left,'需求':cost,'缺口':None if unknown else max(0,cost-left),'额外检查':notes,'范围':'按旧开局试算占用，未计回忆、成长和实际库存。特殊授予另按对应条件。'})
def main():
 ap=argparse.ArgumentParser(description=__doc__)
 ap.add_argument('term',nargs='?',default='')
 ap.add_argument('--ref',action='store_true',help='只搜包内的参考摘要')
 ap.add_argument('--plan',nargs=2,metavar=('人物','技能键'))
 ap.add_argument('--first-rest',action='store_true',help='首日首次睡眠的2点技能试算')
 ap.add_argument('--full',action='store_true',help='显示完整命中行')
 ap.add_argument('--limit',type=int,default=5)
 ap.add_argument('--offset',type=int,default=0)
 ap.add_argument('--growth',action='store_true')
 ap.add_argument('--spec',action='store_true',help='只查最新十六章规范正文。例 --spec 规范09 或 --spec 二重身')
 a=ap.parse_args()
 if a.spec:
  catalog=list(read('notes','全游戏规范'))
  key=a.term.casefold()
  if not key:
   for row in catalog:print(row['id'],row['name'],row['status'],row['file'])
   return
  matching=[x for x in catalog if key in {x['id'].casefold(),x['name'].casefold(),x['id'][-2:],'规范'+x['id'][-2:]}]
  if matching:
   for row in matching:show(row)
   return
  hits=[]
  for x in catalog:
   for i,line in enumerate((base/x['file']).read_text(encoding='utf8').splitlines(),1):
    if key in line.casefold():hits.append((x['file'],i,x['status'],line))
  print('命中',len(hits),'行。章内的示例、建议和确认项分开使用。')
  for f,i,status,line in hits[a.offset:a.offset+a.limit]:
   print(f+' L'+str(i),status,line)
  return
 if a.first_rest:return first_rest()
 if a.plan:return plan(*a.plan)
 if a.growth:return show(json.loads((base/'core/growth.json').read_text(encoding='utf8')))
 if not a.term:return ap.print_help()
 if not 1<=a.limit<=100 or a.offset<0:ap.error('limit 1～100，offset ≥0')
 term=a.term.casefold();hits=[]
 folders=['ref'] if a.ref else ['core','notes']
 for folder in folders:
  for file in sorted((base/folder).glob('*.jsonl')):
   for row in read(folder,file.stem):
    key=str(row['id']).casefold();name=row.get('name','').casefold()
    if term in [key,name] or term in row.get('别名',[]) or (row.get('no') is not None and term in ['公共'+str(row['no']),'公共'+str(row['no']).zfill(2)]):rank=0
    elif term in name:rank=1
    elif term in json.dumps(row,ensure_ascii=False).casefold():rank=2
    else:continue
    hits.append((rank,file.stem,row))
 if not hits:return print('包内未收录或关键词未命中。未回查原始资料。')
 hits.sort(key=lambda x:x[0])
 if hits[0][0]==0:hits=[h for h in hits if h[0]==0]
 print('命中',len(hits),'条')
 for _,tab,r in hits[a.offset:a.offset+a.limit]:
  if not a.full and len(str(r))>430:
   r={k:r[k] for k in ('id','name','no','branch','cost','pre','description','usage','role','start','free','status','summary','file','section') if k in r}
   r['提示']='--full 查看本条'
  show({tab:r})
if __name__=='__main__':
 if hasattr(sys.stdout,'reconfigure'):sys.stdout.reconfigure(encoding='utf-8')
 main()
