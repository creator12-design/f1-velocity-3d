"""Compare static builds in Chromium using CDP. Run python benchmark.py pages-test chrome."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from browser_checks import wait_until
import sys
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
build,channel=sys.argv[1:3]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=channel,headless=True,args=['--enable-unsafe-swiftshader'])
    for name,w,h,quality,weather in [('Alpine Ring',1280,720,1,'Clear'),('Harbour Sprint',844,390,0,'Storm')]:
        p=browser.new_page(viewport=dict(width=w,height=h),has_touch=not quality,is_mobile=not quality)
        p.set_default_timeout(90000)
        errors=[]
        p.on('pageerror',lambda e:(print(e,flush=True),errors.append(str(e))))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        cdp=p.context.new_cdp_session(p)
        cdp.send('Performance.enable')
        if 'slow' in sys.argv:
            cdp.send('Network.enable')
            cdp.send('Network.emulateNetworkConditions',dict(offline=False,latency=120,downloadThroughput=200000,uploadThroughput=90000))
        p.add_init_script("""window.calls=0;window.tri=0;
        const gl=WebGL2RenderingContext.prototype
        for(const fn of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){
          const orig=gl[fn];gl[fn]=function(...a){
            calls++;if(a[0]===4)tri+=(fn.includes('Arrays')?a[2]:a[1])*(fn.includes('Instanced')?a[a.length-1]:1)/3
            return orig.apply(this,a)
          }
        }
        const obs=new MutationObserver(()=>{if(document.querySelector('.pick')){window.readyAt=performance.now();obs.disconnect()}})
        obs.observe(document,{subtree:true,childList:true})""")
        p.goto(f'http://127.0.0.1:{server.server_port}/{build}/')
        p.wait_for_selector('.pick')
        load=p.evaluate('readyAt')
        p.click('#settings');p.select_option('#quality',str(quality));p.select_option('#scale','.8');p.uncheck('#adaptive');p.click('#close')
        def pick(v):p.click(f'.pick[data-value="{v}"]')
        pick('Quick Race');p.click('#choose')
        for v in [name,'1','1',weather,'Day' if quality else 'Night']:pick(v)
        p.click('#start');p.keyboard.down('w')
        wait_until(p,"parseInt(document.querySelector('#dash b')?.innerText)>5")
        stats=p.evaluate("""()=>new Promise(resolve=>requestAnimationFrame(start=>{
          calls=tri=0;let n=0
          function sample(t){n++;if(t-start>=6500)resolve([1000*n/(t-start),calls/n,tri/n]);else requestAnimationFrame(sample)}
          requestAnimationFrame(sample)
        }))""")
        mem=next(m['value'] for m in cdp.send('Performance.getMetrics')['metrics'] if m['name']=='JSHeapUsedSize')
        print(channel,build,name,'menu ms, fps, draws, triangles, heap MB',*[round(x,1) for x in [load,*stats,mem/1e6]],flush=True)
        assert not errors,errors
        p.close()
    browser.close()
server.shutdown()
