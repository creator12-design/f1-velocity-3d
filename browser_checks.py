from time import monotonic

def wait_until(page, condition, timeout=60000):
    # DevTools evaluates the assertion directly. No eval inside the page.
    deadline=monotonic()+timeout/1000
    while monotonic()<deadline:
        if page.evaluate("()=>("+condition+")"):
            return
        page.wait_for_timeout(50)
    raise AssertionError("Timed out waiting for "+condition)
