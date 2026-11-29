from pathlib import Path
from tempfile import TemporaryDirectory
import functools, http.server, threading, subprocess, tarfile, io
from playwright.sync_api import sync_playwright, expect

root = Path.cwd()
with TemporaryDirectory() as temp:
    baseline = Path(temp) / 'baseline'; baseline.mkdir()
    raw = subprocess.check_output(['git','archive','origin/main'])
    with tarfile.open(fileobj=io.BytesIO(raw)) as archive:
        archive.extractall(baseline, filter='data')
    def serve(directory):
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(directory))
        server = http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
        threading.Thread(target=server.serve_forever,daemon=True).start()
        return server
    new, old = serve(root), serve(baseline)
    current = f'http://127.0.0.1:{new.server_port}'
    previous = f'http://127.0.0.1:{old.server_port}'
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            ctx = browser.new_context(viewport={'width':1280,'height':900}, service_workers='block')
            blocked = []
            def route(r):
                if r.request.url.startswith((current+'/',previous+'/')):
                    r.continue_()
                else:
                    blocked.append(r.request.url.split('?')[0])
                    r.abort()
            ctx.route('**/*',route)
            page=ctx.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(current+'/afaq-system-v6/index.html')
            expect(page.locator('h1')).to_have_text('آفاق بلا حدود')
            page.locator('nav [data-go=dashboard]').click()
            expect(page.locator('#app .tile')).to_have_count(8)
            page.locator('nav [data-go=grades]').click()
            page.locator('[data-point="4:plus"]').click()
            page.locator('[data-point="4:plus"]').click()
            expect(page.locator('#current')).to_have_text('طالب تجريبي 4')
            expect(page.locator('tr[data-name="طالب تجريبي 4"] td').nth(2)).to_have_text('2')
            expect(page.locator('tr[data-name="طالب تجريبي 1"] td').nth(2)).to_have_text('0')
            page.locator('[data-action=undo]').click()
            expect(page.locator('tr[data-name="طالب تجريبي 4"] td').nth(2)).to_have_text('1')
            page.locator('nav [data-go=awards]').click()
            page.locator('[data-candidate]').first.check()
            page.locator('[data-action=approve]').click()
            expect(page.locator('.certificate')).to_have_count(1)
            page.locator('nav [data-go=news]').click()
            page.locator('[name=title]').fill('حدث تجريبي')
            page.locator('[name=body]').fill('خبر اصطناعي للاختبار')
            page.locator('#newsForm button').click()
            page.locator('[data-news]').first.click()
            expect(page.locator('.pill').first).to_have_text('معتمد')
            page.locator('nav [data-go=classroom]').click()
            page.locator('#lesson').fill('الأعداد الصحيحة')
            page.locator('[data-go=screen]').click()
            expect(page.locator('#app h2')).to_have_text('الأعداد الصحيحة')
            expect(page.locator('#app')).not_to_contain_text('طالب تجريبي')
            assert not errors, errors
            print('PASS V6 browser prototype: eight centers, A±, selection, undo, award preview, news, separate screen')
            # Compare legacy public entry, without hitting production or using real credentials.
            def legacy(url):
                c=browser.new_context(service_workers='block')
                c.route('**/*',route)
                t=c.new_page(); errs=[]; failures=[]
                t.on('pageerror',lambda e:errs.append(str(e)))
                t.on('response',lambda r:failures.append(r.url) if r.status>=400 and r.url.startswith(url+'/') else None)
                t.goto(url+'/afaq-platform-v5/index.html',wait_until='domcontentloaded')
                t.wait_for_timeout(1500)
                info=(t.title(), t.locator('body').inner_text(), set(errs), failures)
                c.close()
                return info
            before,after=legacy(previous),legacy(current)
            assert before[0]==after[0] and after[1].strip(), 'Legacy page missing or title changed'
            assert not(after[2]-before[2]), 'New legacy runtime errors: '+str(after[2]-before[2])
            missing_before={u.removeprefix(previous) for u in before[3]}
            missing_after={u.removeprefix(current) for u in after[3]}
            assert not(missing_after-missing_before), 'New missing local resources: '+str(missing_after-missing_before)
            if missing_before: print('KNOWN BASELINE MISSING RESOURCES:', sorted(missing_before))
            print('PASS legacy public entry smoke comparison; production network blocked; not authenticated legacy workflow coverage')
            print('External request attempts blocked:', len(blocked))
            browser.close()
    finally:
        new.shutdown(); old.shutdown(); new.server_close(); old.server_close()
