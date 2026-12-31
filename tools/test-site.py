"""Optional real-browser regression checks for the staged static site."""
import argparse, hashlib, shutil
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

@contextmanager
def serve(path):
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(path))) as http:
        server=Thread(target=http.serve_forever,daemon=True)
        server.start()
        try:
            yield 'http://127.0.0.1:'+str(http.server_port)
        finally:
            http.shutdown()
            server.join(timeout=5)

def check(root,shots):
    if shots: shots.mkdir(exist_ok=True,parents=True)
    with serve(root) as origin, sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,executable_path=shutil.which('chromium'))
        p=browser.new_page(reduced_motion='reduce')
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
        def fits():
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),(p.url,p.viewport_size)
        def snap(name):
            if shots: p.screenshot(path=shots/f'{name}-{w}.png')
        for w in [1440,1024,820,570,375,320]:
            p.set_viewport_size({'width':w,'height':940})
            p.goto(origin+'/')
            fits()
            assert 'Three jobs' in p.inner_text('h1')
            assert 'type Person' in p.inner_text('#program')
            assert p.locator('#program').evaluate('(it) => it.scrollWidth <= it.clientWidth')
            snap('landing')
            p.get_by_role('button',name='Request').click()
            assert '400 Bad Request' in p.inner_text('#request')
            fits()
            p.get_by_role('button',name='OpenAPI').click()
            assert 'additionalProperties' in p.inner_text('#contract')
            fits()
            p.get_by_role('button',name='Source').click()
            p.locator('header a[href="docs/benchmarks.html"]').click()
            assert p.locator('.answer').count()==4
            p.select_option('#pick-task','23')
            assert p.locator('.chosen').count()==4
            fits()
            p.get_by_role('button',name='HTTP').click()
            p.select_option('#pick-route','post')
            assert p.locator('.row').count()==7
            p.select_option('#pick-http','p95us')
            assert p.locator('.value').first.inner_text().endswith('ms')
            fits()
            p.get_by_role('button',name='Compilation').click()
            p.select_option('#pick-size','250')
            p.select_option('#pick-compile','peak_KiB')
            assert p.locator('.row').count()==8
            fits()
            p.get_by_role('button',name='Batch runtime').click()
            assert p.locator('.row').count()==4
            fits()
            p.get_by_role('button',name='Tokens').click()
            p.select_option('#pick-scope','includingShared')
            p.select_option('#pick-token','cl100k')
            assert p.locator('.value').first.inner_text()=='157 tokens'
            fits()
            p.locator('a[href="methods.html"]').click()
            fits()
            snap('methods')
            for doc in ['README','docs/language','docs/research','docs/agents','docs/release','docs/architecture']:
                p.goto(origin+'/'+doc+'.html')
                assert p.locator('article h1').count()>=1
                fits()
            print('Passed at',w,'pixels',flush=True)
        p.goto(origin+'/')
        for a in p.locator('a[download]').all():
            with p.expect_download(timeout=10000) as item: a.click()
            path=item.value.path()
            original=root/a.get_attribute('href')
            assert hashlib.sha256(path.read_bytes()).digest()==hashlib.sha256(original.read_bytes()).digest()
        assert not errors,errors
        print('Downloaded artifacts match the original bytes.')
        browser.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('site',type=Path)
    parser.add_argument('--shots',type=Path)
    args=parser.parse_args()
    check(args.site.resolve(),args.shots)
