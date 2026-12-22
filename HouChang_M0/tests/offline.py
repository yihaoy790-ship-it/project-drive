"""可选冒烟测试。断网打开全部入口，报告加载错误、失效链接与工作台溢出。"""
from pathlib import Path
from urllib.parse import urlsplit,unquote,urljoin
from playwright.sync_api import sync_playwright
import os
base=Path(__file__).resolve().parents[1]
issues=[]
with sync_playwright() as pl:
    b=pl.chromium.launch(executable_path=os.getenv('HC_CHROMIUM') or None)
    ctx=b.new_context(offline=True,locale='zh-CN',viewport={'width':1300,'height':810})
    p=ctx.new_page()
    p.set_default_timeout(11500)
    p.on('pageerror',lambda e:issues.append((f.name,str(e)[:150])))
    p.on('requestfailed',lambda r:issues.append((f.name,'资源未加载',r.url[:155])) if r.url.startswith(('file:', 'http:', 'https:')) else None)
    count=0
    for f in sorted(base.rglob('*.html')):
        count+=1
        p.goto(f.as_uri())
        p.wait_for_timeout(90)
        assert p.title(),f
        if f.parent==base:
            assert p.locator('.trials a').count()==16
            p.locator('details').nth(1).locator('summary').click()
            assert p.locator('.art').count()==30
            for w in [320,360,390,430,560,625,768,815,829,1024,1280,1440]:
                p.set_viewport_size({'width':w,'height':800})
                if not p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'):
                    issues.append((f.name,'页面横向溢出',w))
            p.set_viewport_size({'width':1300,'height':810})
        for target in p.locator('a[href],script[src],link[href],img[src]').evaluate_all("""els=>els.map(e=>e.getAttribute('src')||e.getAttribute('href')).filter(v=>v&&v.length<1024&&!v.startsWith('#'))"""):
            parts=urlsplit(target)
            if parts.scheme:continue
            file=(f.parent/unquote(parts.path)).resolve()
            if not file.is_relative_to(base) or not file.exists():issues.append((f.name,'链接',target[:90]))
    print('离线页面',count,'问题',len(issues))
    for x in issues[:15]:print(x)
    b.close()
assert not issues
