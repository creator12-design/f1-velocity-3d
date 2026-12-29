from playwright.sync_api import sync_playwright
from browser_checks import wait_until
import os
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':960,'height':600})
    errors=[]
    page.on('pageerror',lambda e:(print(e,flush=True),errors.append(str(e))))
    page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
    page.add_init_script("""window.checks={frames:0,fanClock:new Set(),sound:false}
    const gl=WebGL2RenderingContext.prototype,draw=gl.drawElementsInstanced
    gl.drawElementsInstanced=function(...a){
      if(a[4]>=200 && a[1]>100){
        checks.frames++
        const program=this.getParameter(this.CURRENT_PROGRAM)
        const loc=this.getUniformLocation(program,'clock')
        if(loc)checks.fanClock.add(this.getUniform(program,loc))
      }
      return draw.apply(this,a)
    }
    const source=AudioBufferSourceNode.prototype,start=source.start
    source.start=function(...a){if(this.loop&&this.buffer.duration>10)checks.sound=true;return start.apply(this,a)}
    const p=AudioContext.prototype,pan=p.createPanner
    p.createPanner=function(){checks.pan=pan.call(this);return checks.pan}
    """)
    page.on('console',lambda e:print(e.text[:300],flush=True) if e.type=='error' else None)
    page.route('**/api/settings',lambda r:r.fulfill(json={}))
    page.goto('http://127.0.0.1:5000')
    page.wait_for_selector('.pick',timeout=25000)
    page.screenshot(path='menu.png')
    def pick(value):
        page.click(f'.pick[data-value="{value}"]')
    pick('Practice')
    page.click('#choose')
    pick('Alpine Ring')
    assert page.inner_text('#title')=='Track conditions'
    page.click('#back')
    page.click('#back')
    page.click('#leave')
    pick('Quick Race')
    names=set()
    for _ in range(11):
        names.add(page.inner_text('#specs h2'))
        page.click('#next')
    assert len(names)==11
    page.mouse.move(630,300)
    page.mouse.down()
    page.mouse.move(740,300,steps=5)
    page.mouse.up()
    page.wait_for_timeout(700)
    page.screenshot(path='garage.png')
    page.click('#choose')
    if os.getenv('TEST_ULTRA'):
        page.click('#settings')
        page.select_option('#quality','3')
        page.click('#close')
    pick('Harbour Sprint')
    pick('1')
    pick('3')
    pick('Storm' if os.getenv('TEST_ULTRA') else 'Clear')
    pick('Twilight')
    assert 'Harbour Sprint' in page.inner_text('#choices')
    page.click('#start')
    page.keyboard.down('w')
    wait_until(page,"parseInt(document.querySelector('#dash b')?.innerText)>10",timeout=60000)
    page.keyboard.up('w')
    page.screenshot(path='game.png')
    assert page.evaluate("document.querySelector('#tower').getBoundingClientRect().top >= document.querySelector('#timing').getBoundingClientRect().bottom")
    assert '/ 11' in page.inner_text('#timing')
    wait_until(page,'checks.sound && checks.pan && checks.pan.positionX.value!==0 && checks.fanClock.size>2')
    for camera in ['Cockpit','Nose','Rear','Orbit','Broadcast','Side','Stadium','Director','Halo','Chase']:
        page.keyboard.press('c')
        page.wait_for_selector('#timing:has-text("'+camera+'")')
    page.keyboard.press('p')
    page.wait_for_selector('#dash:has-text("PIT LIMITER")')
    page.keyboard.press('Escape')
    page.click('#exit')
    assert page.locator('#menu').is_visible()
    assert not errors,errors
    print('Garage, field, crowd shader, positional audio, cameras, driving and pause passed')
    browser.close()
