"""Phone viewport and real multi-pointer input regression checks."""
from playwright.sync_api import sync_playwright
from browser_checks import wait_until

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
    p=browser.new_page(is_mobile=True,has_touch=True,viewport=dict(width=390,height=844))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/api/settings',lambda r:r.fulfill(json={}))
    p.goto('http://127.0.0.1:5000')
    def pick(value):
        p.tap(f'.pick[data-value="{value}"]')
    pick('Practice')
    p.tap('#next')
    p.tap('#choose')
    pick('Harbour Sprint')
    pick('Clear')
    pick('Twilight')
    p.tap('#start')
    p.wait_for_selector('#touch')
    cdp=p.context.new_cdp_session(p)
    def fingers(*codes):
        points=[]
        for i,key in enumerate(codes):
            box=p.locator(f'[data-hold="{key}"]').bounding_box()
            points.append(dict(x=box['x']+box['width']/2,y=box['y']+box['height']/2,id=i))
        cdp.send('Input.dispatchTouchEvent',dict(type='touchStart' if codes else 'touchEnd',touchPoints=points))
    fingers('KeyW','KeyD')
    wait_until(p,"document.querySelectorAll('.held').length===2")
    wait_until(p,"parseInt(document.querySelector('#dash b').textContent)>15",timeout=90000)
    fingers()
    wait_until(p,"!document.querySelector('.held')")
    for width,height in [(390,844),(844,390)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.wait_for_timeout(400)
        p.screenshot(path=f'phone-{width}.png')
        print(p.evaluate("""()=>[...document.querySelectorAll('#touch button,#timing,#dash,#map')].filter(b=>b.offsetWidth).map(b=>{let r=b.getBoundingClientRect();return [b.id||b.dataset.action||b.dataset.hold,r.left,r.top,r.right,r.bottom]})"""),flush=True)
        assert p.evaluate("""()=>{
         const items=[...document.querySelectorAll('#touch button,#timing,#dash,#map')].filter(b=>b.offsetWidth).map(b=>b.getBoundingClientRect())
         return items.every((a,i)=>a.left>=0&&a.top>=0&&a.right<=innerWidth&&a.bottom<=innerHeight&&items.slice(i+1).every(b=>a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top))
        }""")
        p.screenshot(path=f'phone-{width}.png')
    p.tap('[data-action="KeyC"]')
    p.wait_for_selector('#timing:has-text("Cockpit")')
    p.tap('[data-action="KeyP"]')
    p.wait_for_selector('#dash:has-text("PIT LIMITER")')
    p.tap('[data-action="Escape"]')
    p.tap('#close')
    p.wait_for_selector('#touch')
    p.tap('[data-action="Escape"]')
    p.tap('#exit')
    assert p.is_visible('#menu') and not errors,errors
    browser.close()
    print('Touch driving, orientation, HUD spacing, camera, pit, pause and exit passed')
