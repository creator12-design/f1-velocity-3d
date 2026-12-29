"""Exercise the actual ZIP over loopback without changing the user's browser saves."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from tempfile import TemporaryDirectory
from threading import Thread
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import json

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

with TemporaryDirectory() as folder, sync_playwright() as pw:
    root=Path(folder)/'f1-velocity-3d'
    with ZipFile('dist/velocity-pages.zip') as z:
        assert z.testzip() is None
        assert all(Path(f).suffix not in ('.py','.sqlite','.log','.map') for f in z.namelist())
        z.extractall(root)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=folder))
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
    p=browser.new_page(viewport={'width':1024,'height':768},has_touch=True,is_mobile=True)
    p.set_default_timeout(60000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.add_init_script("""Object.defineProperty(navigator,'share',{value:async d=>window.sharedURL=d.url})
      if(!sessionStorage.seed){
        localStorage.setItem('velocity:preferences','{invalid')
        localStorage.setItem('f1-velocity-3d:save',JSON.stringify({cup:{stage:99},settings:{track:'invalid',team:'bad'},boards:{'Alpine Ring':[{mode:'<i>invalid</i>',best:1},{mode:'Time Trial',best:70}]}}))
        sessionStorage.seed=1
      }""")
    p.goto(f'http://127.0.0.1:{server.server_port}/f1-velocity-3d/')
    p.wait_for_selector('.pick')
    assert json.loads(p.locator('script[type="application/ld+json"]').inner_text())['softwareVersion']=='2.0.0'
    assert p.evaluate("localStorage.getItem('velocity:preferences:damaged')")=='{invalid'
    p.click('#records')
    assert p.locator('table tr').count()==1 and 'Time Trial' in p.inner_text('table')
    p.click('#close')
    p.click('#help')
    assert 'reverse' in p.inner_text('#content')
    p.click('#close')
    p.click('#guide summary')
    assert p.is_visible('#guide a')
    p.click('#guide summary')
    p.click('#share')
    assert p.evaluate('window.sharedURL')=='https://creator12-design.github.io/f1-velocity-3d/'
    if p.is_visible('#full'):
        p.click('#full')
        assert p.evaluate('!!document.fullscreenElement')
        p.click('#full')
    def pick(value):p.click(f'.pick[data-value="{value}"]')
    for mode in ('Time Trial','Championship'):
        pick(mode)
        p.click('#choose')
        for value in (['Summit GP'] if mode=='Time Trial' else ['3','1']):pick(value)
        pick('Clear')
        pick('Day')
        p.click('#start')
        p.wait_for_selector('#hud')
        p.keyboard.press('Escape')
        p.click('#restart')
        p.keyboard.press('Escape')
        p.click('#recover')
        p.keyboard.press('Escape')
        p.click('#exit')
        p.wait_for_selector('.pick')
        assert p.locator('body>canvas').count()==1
    assert not errors,errors
    print('ZIP, tablet, settings repair, records, guide, share stub, time trial, championship, restart, recover and exit passed')
    browser.close()
    server.shutdown()
