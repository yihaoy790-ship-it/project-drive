from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys,json
d=Path(__file__).resolve().parent
url=(d.parent/'game/index.html').as_uri() if len(sys.argv)<2 else Path(sys.argv[1]).resolve().as_uri()
with sync_playwright() as pl:
 b=pl.chromium.launch(executable_path=os.getenv('HC_CHROMIUM') or None)
 errs=[]
 def page(w=1290,h=780,m=False):
  p=b.new_page(viewport=dict(width=w,height=h),is_mobile=m,has_touch=m,device_scale_factor=1 if m else 0.72,offline=True,locale='zh-CN')
  p.set_default_timeout(8500)
  p.on('pageerror',lambda err:errs.append(str(err)[:180]))
  p.on('requestfailed',lambda r:errs.append(r.url[:95]) if r.url.startswith('http') else None)
  p.goto(url)
  return p
 p=page()
 click=p.click;press=p.keyboard.press
 def snap(name):
  p.wait_for_timeout(170)
  if os.getenv('HC_SNAPSHOTS'): p.screenshot(path=Path(os.environ['HC_SNAPSHOTS'])/(name+'.png'),full_page=True)
 def step(k):
  press(k);p.wait_for_timeout(760)
 def check(q):
  p.wait_for_function(q,timeout=8000)
 def go(name):
  click('[data-do='+name+']')
 snap('home');click('#start');check('!inplay.hidden');snap('walk')
 print('loaded',errs)
 press('f');press('f');check("msg.textContent.includes('三下')")
 step('s');press('c+d');p.wait_for_timeout(240);press('e');check("msg.textContent.includes('开了')")
 for _ in range(6):step('d')
 press('e');p.wait_for_timeout(540);check("place.textContent==='地铁站台'")
 step('d');press('e');click('#accept');snap('duel')
 print('duel',p.locator('#summary').inner_text(),errs)
 go('seal');click('#accept');p.wait_for_timeout(670);go('cast');p.wait_for_timeout(660);go('cast');p.wait_for_timeout(670)
 check('!pad.hidden');press('e');click('#accept');check("place.textContent==='长桌'");snap('dream')
 go('save');check("msg.textContent.includes('保留')");go('wake');check("clock.textContent.includes('午间')")
 press('e');click('#accept');go('save');click('#accept');go('wake');check("clock.textContent.includes('晚间')")
 press('e');click('#accept');go('wake');check("clock.textContent.includes('第二天')")
 p.evaluate('document.getElementById("debug").open=true');check("log.textContent.includes('26')")
 go('leave');click('#accept');click('#resume');check("clock.textContent.includes('午间')&&place.textContent==='长桌'")
 print('load/restart ok',errs)
 p.reload();click('#start')
 p.keyboard.down('w');p.keyboard.down('a');p.keyboard.up('w');p.keyboard.up('a');p.wait_for_timeout(1010)
 p.evaluate('document.getElementById("debug").open=true');check("log.textContent.includes('(4, 2)')")
 print('diagonal ok',errs)
 p.close();p=page(390,850,True);p.tap('#start');snap('mobile')
 p.tap('[data-cmd=probe]');assert '水泥' in p.locator('#msg').inner_text()
 p.tap('[data-dir="3"]');p.wait_for_timeout(700);p.tap('[data-cmd=use]');p.tap('#accept')
 assert '神仆' in p.locator('#subject').inner_text()
 p.tap('[data-do=wake]')
 for w in [320,360,390,430,520,625,768,899,950,1024,1280,1440]:
  p.set_viewport_size({'width':w,'height':800})
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),w
 print('12 widths and mobile actions',errs)
 assert not errs
 b.close()
