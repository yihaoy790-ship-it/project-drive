"""校验解压后的发行副本。新增文件不检查，修改原始文件会报告差异。"""
from pathlib import Path
import hashlib,sys
root=Path(__file__).resolve().parents[1]
def digest(p):
    sha=hashlib.sha256()
    with p.open('rb') as f:
        for buf in iter(lambda:f.read(1024*512),b''):sha.update(buf)
    return sha.hexdigest()
if __name__=='__main__':
    if hasattr(sys.stdout,'reconfigure'):sys.stdout.reconfigure(encoding='utf-8')
    lines=(root/'SHA256SUMS.txt').read_text(encoding='utf8').splitlines()
    bad=[]
    if not lines:sys.exit('清单为空')
    for line in lines:
        val,name=line.split('  ',1)
        p=(root/name).resolve()
        if not p.is_relative_to(root) or not p.is_file() or digest(p)!=val:
            bad.append(name)
    if bad:
        for name in bad:print('缺失或变动 ·',name)
        sys.exit(1)
    print('核对通过 ·',len(lines),'份发行文件与清单一致。')
