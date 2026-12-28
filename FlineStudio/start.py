"""Loopback UI. Only run sketches you trust. Native user C++ is not sandboxed."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
import argparse, json, secrets, webbrowser, threading, mimetypes
from backend import Build, ROOT, SAMPLE, FIELDS, COLUMNS, compiler, project_zip, unzip

class Lab:
    def __init__(self):
        self.build=Build()
        self.compiled=None
        self.probe=Build()
        self.session=0
    def run(self,d):
        action=d['action']
        if action=='info':
            tracks=[json.loads(f.read_text(encoding='utf8')) for f in sorted((ROOT/'tracks').glob('*.json'))]
            return dict(sample=SAMPLE,fields=FIELDS,columns=COLUMNS,tracks=tracks,compiler=compiler())
        if action=='zip':return dict(zip=project_zip(d['files']))
        if action=='unzip':return dict(files=unzip(d['zip']))
        if action=='preview':
            if not self.probe.exe.exists():self.probe.compile({'probe.ino':'void setup() {}\nvoid loop() {}'})
            try:return self.probe.start(d)
            finally:self.probe.kill()
        if action=='compile':
            self.compiled=None;self.session+=1
            log=self.build.compile(d['files'],d['main'])
            self.compiled=secrets.token_hex(12)
            return dict(log=log,id=self.compiled)
        if d.get('id')!=self.compiled or not self.compiled:raise ValueError('Derleme geçersiz. Tekrar derleyin.')
        if action=='start':
            self.session+=1
            return dict(**self.build.start(d),session=self.session)
        if d.get('session')!=self.session:raise ValueError('Bu çalıştırma artık etkin değil.')
        if action=='step':return self.build.step(d)
        if action=='stop':self.build.kill();return {}
        raise ValueError('Bilinmeyen işlem.')
    def close(self):
        self.build.close();self.probe.close()

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def send(self,data,mime='application/json',status=200):
        self.send_response(status)
        self.send_header('Content-Type',mime+'; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
        self.send_header('Content-Length',str(len(data)));self.end_headers()
        try:self.wfile.write(data)
        except (ConnectionError,OSError):pass
    def do_GET(self):
        path=urlsplit(self.path).path
        if self.headers.get('Host')!=self.server.host:return self.send_error(403)
        if path=='/':path='/index.html'
        f=ROOT/'web'/path[1:]
        if f.parent!=ROOT/'web' or not f.is_file():return self.send_error(404)
        self.send(f.read_bytes(),{'.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.html':'text/html'}.get(f.suffix,'text/plain'))
    def do_POST(self):
        if (self.path!='/api' or self.headers.get('Host')!=self.server.host or self.headers.get('Origin')!='http://'+self.server.host or
                not secrets.compare_digest(self.headers.get('X-Fline',''),self.server.key)):return self.send_error(403)
        try:
            n=int(self.headers['Content-Length'])
            if not 1<=n<=8_000_000:raise ValueError('İstek boyutu sınırı 8 MB.')
            d=json.loads(self.rfile.read(n))
            with self.server.lock:r=self.server.lab.run(d)
            self.send(json.dumps(r,ensure_ascii=False,allow_nan=False).encode())
        except Exception as ex:self.send(json.dumps(dict(error=str(ex) or type(ex).__name__)).encode(),status=400)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--no-browser',action='store_true')
    parser.add_argument('--port',type=int,default=8765)
    args=parser.parse_args()
    try:srv=ThreadingHTTPServer(('127.0.0.1',args.port),Handler)
    except OSError:srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    srv.host='127.0.0.1:'+str(srv.server_port)
    srv.key=secrets.token_urlsafe(24)
    srv.lock=threading.Lock();srv.lab=Lab()
    url='http://'+srv.host+'/#'+srv.key
    print('Fline Studio | '+url,flush=True)
    print('Yalnizca guvendiginiz C++ kodunu calistirin. Cikis: Ctrl+C',flush=True)
    if not args.no_browser:webbrowser.open(url)
    try:srv.serve_forever()
    except KeyboardInterrupt:pass
    finally:srv.server_close();srv.lab.close()
if __name__=='__main__':main()
