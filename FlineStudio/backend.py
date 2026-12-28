"""Local build adapter and deterministic, pull-driven simulation process."""
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
import subprocess, shutil, os, json, threading, re, math, queue, base64, zipfile, io
from settings import DEFAULTS, FIELDS

ROOT=Path(__file__).resolve().parent
ENGINE=ROOT/'engine'
SAMPLE=(ROOT/'examples/Takip/Takip.ino').read_text(encoding='utf8')
COLUMNS=('t x y yaw u v speed accel lateral omega maxSpeed distance optical lost losses laps lapTime lastLap '
         'bus cell soc outA cellA watts peak overload overCurrent unload obstacle collision hasPID '
         'pwmL rpmL ampL voltL slipL forceL loadL angleL pwmR rpmR ampR voltR slipR forceR loadR angleR '
         + ' '.join(f'rc{i} q{i}' for i in range(8))+' kp ki kd error previous integral base').split()
PWM=(3,5,6,9,10,11)
def require(test,msg):
    if not test: raise ValueError(msg)

def finite(x):
    n=float(x)
    require(math.isfinite(n) and abs(n)<1e8,'Sayısal değer aralık dışında.')
    return n

def controls(data):
    tune=data.get('tune',[.024,.000003,.12,89])
    sensors=data.get('sensors',[[0,0,0,120,2600] for _ in range(8)])
    adc=data.get('adc',[0]*6)
    require(len(sensors)==8 and len(tune)==4 and len(adc)==6,'Eksik kanal.')
    out=[int(bool(data.get('open'))),*map(finite,tune)]
    for s in sensors:
        require(len(s) in (5,8) and s[0] in (0,1,2) and 0<=s[1]<=100 and 0<=s[3]<s[4]<=65535,'Sensör sınırları hatalı. Min < maks olmalı.')
        extra=s[5:] if len(s)==8 else [0,0,1]
        require(0<=extra[0]<=5000 and 0<=extra[1]<=100 and 0<=extra[2]<=1,'Sensör gürültü, gecikme veya kontrast aralığı hatalı.')
        out += [int(s[0]),*map(finite,s[1:5]),*map(finite,extra)]
    require(all(0<=x<=1023 for x in adc),'ADC 0–1023 olmalı.')
    return ' '.join(map(str,out+list(map(int,adc))))

def init_data(d):
    cfg={**DEFAULTS,**d.get('settings',{})}
    vals=[]
    for k,v in FIELDS.items():
        n=finite(cfg[k])
        require(v['low']<=n<=v['high'],v['label']+' aralık dışı.')
        if v['group']=='Pin eşlemesi':require(n.is_integer(),v['label']+' tam sayı olmalı.')
        cfg[k]=n;vals.append(n)
    for side in 'LR':
        require(cfg['idle'+side]<cfg['stall'+side],'Kilit akımı boşta akımdan büyük olmalı.')
        require(cfg['pwm'+side] in PWM,'Yalnız Uno PWM pinlerini kullanın.')
    pins=[cfg[k] for k,v in FIELDS.items() if v['group']=='Pin eşlemesi' and v['unit']=='D']
    require(len(set(pins))==len(pins),'Pin çakışması. Her hatta farklı pin atayın.')
    require(cfg['cg']<cfg['support']<=cfg['front']<=cfg['length'] and cfg['nose']<cfg['front'] and abs(cfg['cgY'])*2<cfg['spacing'],'Gövde geometrisini denetleyin. Merkez < destek ≤ burun ≤ boy.')
    require(cfg['black']>cfg['white'] and cfg['peak']>=cfg['continuous'],'RC kontrastı veya tepe akımı hatalı.')
    tr=d['track'];segments=tr['segments']
    require(len(segments)<=12000 and len(tr['start'])==3 and len(tr['finish'])==4,'Pist boyutu veya biçimi geçersiz.')
    require(0.01<=tr['surface']<=3 and 0<=tr['contrast']<=1,'Yüzey veya kontrast geçersiz.')
    vals.extend([*map(finite,tr['start']),int(tr['inverse']),finite(tr['surface']),finite(tr['contrast']),*map(finite,tr['finish']),len(segments)])
    for s in segments:
        require(len(s)==6 and s[0] in (0,1,2,3) and s[5]>0,'Pist parçası hatalı.')
        vals.extend([int(s[0]),*map(finite,s[1:])])
    return ' '.join(map(str,vals))+' '+controls(d)

def source_name(name):
    path=PurePosixPath(name.replace('\\','/'))
    require(not path.is_absolute() and '..' not in path.parts and len(str(path))<200 and
            all(re.fullmatch(r'[\w +.()-]+',part) and not part.startswith(('-', '.')) and not part.endswith((' ','.')) for part in path.parts)
            and path.suffix in ('.ino','.cpp','.h','.hpp'),f'Geçersiz dosya adı: {name}')
    return str(path)

def project_zip(files):
    buf=io.BytesIO()
    with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
        for name,content in files.items():z.writestr(source_name(name),content.encode('utf8'))
    return base64.b64encode(buf.getvalue()).decode()

def unzip(data):
    files={}
    with zipfile.ZipFile(io.BytesIO(base64.b64decode(data,validate=True))) as z:
        total=0
        for item in z.infolist():
            if item.is_dir() or item.filename.startswith('__MACOSX/') or not item.filename.endswith(('.ino','.h','.hpp','.cpp')):continue
            total+=item.file_size
            require(total<3000000 and len(files)<128,'Arşiv sınırı 3 MB / 128 kaynak.')
            name=source_name(item.filename)
            require(name not in files,'Aynı isimli iki dosya var.')
            files[name]=z.read(item).decode('utf-8-sig')
    require(files,'Arşivde desteklenen kaynak dosyası yok.')
    return files

def compiler():
    for g in [os.environ.get('FLINE_CXX'),shutil.which('g++'),r'C:\msys64\ucrt64\bin\g++.exe',r'C:\msys64\mingw64\bin\g++.exe']:
        if g and Path(g).is_file():return str(Path(g).resolve())
    return None

def sketch(files,main):
    names=[main]+sorted(n for n in files if n.endswith('.ino') and n!=main)
    code='\n'.join(f'#line 1 "{k}"\n{files[k]}\n' for k in names)
    # Conservative prototype pass for simple sketches. Complex signatures need declarations.
    expr=r'(?m)^[ \t]*((?:(?:static|inline|unsigned|signed|long)\s+)*(?:void|char|bool|byte|short|int|float|double|long|String|u?int(?:8|16|32)_t)\s+\w+\s*\([^(){};=]*\))\s*\{'
    matches=list(re.finditer(expr,code))
    if matches:
        i=matches[0].start()
        protos='\n'.join(x.group(1)+';' for x in matches)
        prefix=code[:i];loc=prefix.rsplit('#line 1 "',1)[-1];file=loc.split('"')[0]
        code=prefix+protos+f'\n#line {loc.count(chr(10))} "{file}"\n'+code[i:]
    return '#include <Arduino.h>\n'+code

class Build:
    def __init__(self):
        self.tmp=TemporaryDirectory(prefix='fline-')
        self.root=Path(self.tmp.name)
        self.exe=self.root/'robot.exe'
        self.env=os.environ.copy()
        self.proc=None;self.log='';self.job=0
    def close(self):
        self.kill()
        self.tmp.cleanup()
    def kill(self):
        if self.proc is not None:
            p,self.proc=self.proc,None
            if p.poll() is None:p.kill()
            p.wait(timeout=3)
            p.stdin.close();p.stdout.close()
    def compile(self,files,main=None):
        self.kill()
        cc=compiler()
        require(cc,'GNU C++ bulunamadı. Önce README içindeki kurulum adımlarını uygulayın.')
        self.env['PATH']=str(Path(cc).parent)+os.pathsep+os.environ.get('PATH','')
        self.env['LC_ALL']='C'
        require(0<len(files)<=128 and sum(len(x) for x in files.values())<=3000000,'Kaynak sınırı 3 MB / 128 dosya.')
        files={source_name(k):v for k,v in files.items()}
        main=main or next((k for k in files if k.endswith('.ino')),None)
        require(main in files and main.endswith('.ino'),'Ana .ino dosyasını seçin.')
        self.job+=1
        work=self.root/'src'
        if work.exists():shutil.rmtree(work)
        work.mkdir()
        dirs=set()
        for name,code in files.items():
            p=work/name;p.parent.mkdir(parents=True,exist_ok=True)
            require(p.name not in ('Arduino.h','QTRSensors.h','Runtime.cpp','Model.h','Sensors.h','Params.h','_fline_main.cpp'),'Ayrılmış sanal donanım dosyası: '+p.name)
            p.write_text(code,encoding='utf8')
            dirs.add(p.parent)
        (work/'_fline_main.cpp').write_text(sketch(files,main),encoding='utf8')
        opts=[cc,'-std=gnu++17','-O2','-Wall','-Wextra','-DFLINE_SIM=1','-DARDUINO=10819','-I'+str(ENGINE),'-fdiagnostics-color=never','-fmax-errors=12']
        obj=self.root/'runtime.o'
        def run(args):
            cp=subprocess.run(args,cwd=work,env=self.env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=60)
            log=cp.stdout.decode('utf8','replace').replace(str(work)+os.sep,'')[:18000]
            if cp.returncode:raise ValueError(log or 'Derleme başarısız.')
            return log
        if not obj.exists():run(opts+['-c',str(ENGINE/'Runtime.cpp'),'-o',str(obj)])
        self.exe.unlink(missing_ok=True)
        self.log=run(opts+['-I'+str(d) for d in sorted(dirs)]+['_fline_main.cpp']+[str(work/k) for k in files if k.endswith('.cpp')]+[str(obj),'-o',str(self.exe)])
        return self.log
    def start(self,d):
        self.kill()
        msg=init_data(d)
        require(self.exe.exists(),'Derleme yapılmadı.')
        p=self.proc=subprocess.Popen([str(self.exe)],cwd=self.root,env=self.env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
        q=self.q=queue.Queue(maxsize=512)
        def reader():
            try:
                while line:=p.stdout.readline(65536):
                    q.put(line.decode('utf8','replace').strip(),timeout=3)
            except (ValueError,queue.Full,OSError):pass
            finally:
                try:q.put_nowait(None)
                except queue.Full:pass
        threading.Thread(target=reader,daemon=True).start()
        return self.exchange(msg)
    def step(self,d):
        n=int(d.get('steps',1));require(1<=n<=200,'Adım aralık dışında.')
        return self.exchange(str(n)+' '+controls(d))
    def exchange(self,msg):
        require(self.proc is not None,'Oturum kapandı. Yeniden başlatın.')
        try:
            self.proc.stdin.write((msg+'\n').encode());self.proc.stdin.flush()
            frames=[];serial=[]
            while True:
                line=self.q.get(timeout=4)
                require(line is not None,'Kod beklenmedik şekilde sonlandı.')
                if line=='END':break
                if line.startswith('S '):serial.append(bytes.fromhex(line[2:]).decode('utf8','replace'))
                elif line.startswith('T '):
                    vals=list(map(float,line[2:].split()))
                    require(len(vals)==len(COLUMNS) and all(map(math.isfinite,vals)),'Geçersiz ölçüm.')
                    frames.append(vals)
                else:raise ValueError(line.removeprefix('ERR '))
            return dict(frames=frames,serial=''.join(serial))
        except queue.Empty:
            self.kill();raise ValueError('Kod 4 saniye içinde sanal saate dönmedi. Sonsuz döngüleri kontrol edin.')
        except Exception:
            self.kill();raise
