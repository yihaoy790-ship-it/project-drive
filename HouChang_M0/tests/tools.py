"""可选离线联调。用空白浏览器环境检查改图、导出、直接试玩、导入、试牌与检索。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json, tempfile
root=Path(__file__).resolve().parents[1]
errors=[]
def monitor(t):
    t.on('pageerror',lambda e:errors.append(str(e)[:220]))
    t.on('requestfailed',lambda r:errors.append(r.url[:140]) if r.url.startswith(('http:', 'https:')) else None)
with sync_playwright() as driver, tempfile.TemporaryDirectory() as td:
    b=driver.chromium.launch(executable_path=os.getenv('HC_CHROMIUM') or None)
    c=b.new_context(offline=True,locale='zh-CN',accept_downloads=True,viewport={'width':1300,'height':810})
    c.set_default_timeout(7000)
    c.on('page',monitor)
    p=c.new_page()
    def load(f):
        p.goto((root/f).as_uri())
    load('tools/editor.html')
    name=p.locator('#inspect input').first
    name.fill('联调值班室')
    name.press('Tab')
    with p.expect_download() as download:
        p.click('#save')
    temp=Path(td)/'map.json'
    download.value.save_as(temp)
    data=json.loads(temp.read_text(encoding='utf8'))
    assert data['maps'][0]['name']=='联调值班室'
    with c.expect_page() as tab:
        p.click('#play')
    game=tab.value
    game.wait_for_selector('#inplay')
    assert game.inner_text('#place')=='联调值班室' and game.inner_text('#custom')=='外部地图'
    game.keyboard.press('f')
    assert '水泥' in game.inner_text('#msg')
    game.close()
    load('game/index.html')
    p.set_input_files('#importFile',temp)
    p.wait_for_selector('#inplay')
    assert p.inner_text('#place')=='联调值班室'
    print('通过 · 编辑地图、导出 JSON、直接试玩、导入')
    load('tools/skills.html')
    p.click('#example')
    p.click('[data-cmd=seal][data-key=H076]')
    p.click('#ok')
    assert '6 / 4' in p.inner_text('#trial')
    with p.expect_download() as skills:
        p.click('#exporter')
    f=Path(td)/'skills.json'
    skills.value.save_as(f)
    assert len(json.loads(f.read_text(encoding='utf-8-sig'))['skills'])==91
    p.set_input_files('#file',f)
    p.click('#ok')
    print('通过 · 试配、封存、超额、导出与读回技能草稿')
    load('HC_K1/本次更新.html')
    assert p.locator('article').count()==18
    p.fill('#query','备用落点')
    p.click('a[href="#Spec05"]')
    p.wait_for_selector('#Spec05 mark')
    assert p.inner_text('#Spec05 mark')=='备用落点'
    p.fill('#query','')
    for i in range(1,17):
        id=f'Spec{i:02d}'
        p.click(f'a[href="#{id}"]')
        p.wait_for_selector(f'#{id}:visible')
        sec=p.get_attribute(f'#{id} [data-jump]','data-jump')
        assert p.locator(f'#{id} [data-section="{sec}"]').count()==1,(id,sec)
    print('通过 · 16 章速查、附录与全文检索')
    assert not errors,errors
    b.close()
