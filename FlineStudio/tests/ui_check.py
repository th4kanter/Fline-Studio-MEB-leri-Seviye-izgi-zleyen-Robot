"""Optional self-test in a clean, disposable Chromium renderer. No account or network services."""
from pathlib import Path
import sys,os,shutil,subprocess,threading,secrets,tempfile,json
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from start import Lab,Handler,ThreadingHTTPServer,ROOT
class Check(Handler):
    def do_GET(self):
        if self.path=='/':
            html=(ROOT/'web/index.html').read_text(encoding='utf8')
            self.send(html.replace('</body>','<script type="module" src="selftest.js"></script></body>').encode(),'text/html')
        elif self.path=='/selftest.js':
            self.send((ROOT/'tests/selftest.js').read_bytes(),'text/javascript')
        else:super().do_GET()
    def do_POST(self):
        if self.path!='/test-result':return super().do_POST()
        result=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        self.server.results.append(result)
        self.send(b'{}')
        self.server.done.set()

if __name__=='__main__':
    dom='--dom' in sys.argv
    if dom:sys.argv.remove('--dom')
    exe=(shutil.which('node') if dom else None) or os.environ.get('FLINE_CHROMIUM') or shutil.which('chromium') or shutil.which('google-chrome')
    assert exe,'Set FLINE_CHROMIUM to the path of the Chromium executable'
    srv=ThreadingHTTPServer(('127.0.0.1',0),Check)
    srv.host='127.0.0.1:'+str(srv.server_port)
    srv.key=secrets.token_urlsafe(24)
    srv.lock=threading.Lock();srv.lab=Lab();srv.done=threading.Event();srv.results=[]
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    url='http://'+srv.host+'/#'+srv.key
    try:
        with tempfile.TemporaryDirectory() as td:
            args=[exe,'--headless','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--no-default-browser-check','--user-data-dir='+td,'--window-size=1480,990']
            if os.environ.get('FLINE_TEST_RENDER_OPTIONS'):args+=os.environ['FLINE_TEST_RENDER_OPTIONS'].split()
            if len(sys.argv)>1:args+=['--screenshot='+str(Path(sys.argv[1]).resolve()),'--virtual-time-budget=3000']
            if dom:args=[exe,str(ROOT/'tests/dom_test.cjs')]
            p=subprocess.Popen(args+[url],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
            try:
                if len(sys.argv)>1:
                    _,err=p.communicate(timeout=30)
                    assert p.returncode==0,err[-1500:]
                else:
                    for _ in range(600):
                        if srv.done.wait(.1) or p.poll() is not None:break
                    if not srv.results:
                        p.terminate();print(p.communicate(timeout=5)[1][-1000:])
                        raise RuntimeError('UI test did not finish')
                    print(srv.results)
                    assert srv.results[0]['ok'],srv.results[0]
            finally:
                if p.poll() is None:p.terminate();p.wait(timeout=5)
    finally:srv.shutdown();srv.server_close();srv.lab.close()
