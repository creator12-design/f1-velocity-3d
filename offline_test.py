"""Run against dist/optimized. Check a cold throttled install and a genuinely offline race."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from browser_checks import wait_until
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
    context=browser.new_context(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
    p=context.new_page()
    p.set_default_timeout(40000)
    errors=[]
    p.on('pageerror',lambda e:(print(e,flush=True),errors.append(str(e))))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    client=context.new_cdp_session(p)
    client.send('Network.enable')
    client.send('Network.emulateNetworkConditions',dict(offline=False,latency=120,downloadThroughput=200000,uploadThroughput=90000))
    p.goto(f'http://127.0.0.1:{server.server_port}/optimized/')
    p.wait_for_selector('.pick')
    print('Throttled menu visible ms',p.evaluate('performance.now()'),flush=True)
    p.wait_for_selector('#offline:has-text("Offline ready")')
    print('Cache entries',p.evaluate('caches.keys().then(async names=>(await (await caches.open(names[0])).keys()).length)'),flush=True)
    p.tap('#settings')
    for tier,scale in [("3","1.25"),("2","1"),("1",".8"),("0",".7"),("-1",".55")]:
        p.select_option('#quality',tier)
        assert p.input_value('#scale')==scale
    p.check('#dashboard')
    p.check('#autoGas')
    if p.is_enabled('#tilt'):p.check('#tilt')
    p.tap('#close')
    client.send('Network.emulateNetworkConditions',dict(offline=True,latency=0,downloadThroughput=0,uploadThroughput=0))
    context.set_offline(True)
    p.reload()
    p.wait_for_selector('.pick')
    assert p.is_checked('#autoGas') and p.input_value('#quality')=='-1'
    def pick(v):p.tap(f'.pick[data-value="{v}"]')
    pick('Quick Race')
    p.tap('#choose')
    for v in ['Harbour Sprint','1','1','Storm','Night']:pick(v)
    p.tap('#start')
    wait_until(p,"parseInt(document.querySelector('#dash b')?.textContent)>10")
    p.wait_for_selector('#metrics:has-text("10 AI")')
    print('Offline',p.inner_text('#metrics'),flush=True)
    assert 'Ultra Low' in p.inner_text('#metrics')
    p.set_viewport_size(dict(width=844,height=390))
    p.wait_for_timeout(500)
    p.screenshot(path='dist/offline.png')
    p.tap('[data-action="Escape"]')
    p.tap('#exit')
    assert not errors,errors
    print('Offline race and settings passed')
    browser.close()
server.shutdown()
