"""Executable acceptance checks. Run from the project root with Python 3.10+."""
import json,sys,math,subprocess,shutil,platform,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from backend import Build,ROOT,SAMPLE,COLUMNS,compiler,unzip,project_zip
from start import Lab

def geometry(track):
    # Same tessellation module as the UI for acceptance checks.
    if shutil.which('node'):
        expr="""import {geometry} from './web/geometry.js';import fs from 'node:fs';
        console.log(JSON.stringify(geometry(JSON.parse(fs.readFileSync(0,'utf8')))))"""
        return json.loads(subprocess.check_output(['node','--input-type=module','-e',expr],input=json.dumps(track).encode(),cwd=ROOT))
    # Fixed checked fixtures allow running acceptance tests without Node.
    ref=json.loads((ROOT/'tests'/'fixture.json').read_text())
    assert track==ref['track'],'Güncellenmiş pist için Node.js kullanın.'
    return ref['flat']

def straight(y=500):
    return dict(start=[250,y,0],finish=[250,500,0,180],segments=[[0,0,500,8000,500,12]],inverse=True,surface=1,contrast=1)

def pwm(l,r):
    return f'''void setup(){{
 pinMode(12, OUTPUT);pinMode(13,OUTPUT);
 digitalWrite(12,LOW);digitalWrite(13,LOW);
 analogWrite(3,{l});analogWrite(11,{r});
}}
void loop(){{delay(1000);}}'''

checks={}
def check(i,title,ok,result):
    checks[i]=(title,bool(ok),result)
    print(i,'OK' if ok else 'FAIL',title,result,flush=True)

def run():
    robot=Build()
    def code(s):robot.compile({'Test.ino':s})
    def drive(n,tr=None,cfg=None,tune=None):
        d={'track':tr or straight(),'settings':cfg or {}}
        if tune:d['tune']=tune
        start=robot.start(d)
        raw=start['frames'];output=''
        while n:
            count=min(n,200);n-=count
            result=robot.step(dict(d,steps=count));raw+=result['frames'];output+=result['serial']
        return [dict(zip(COLUMNS,f)) for f in raw],output
    try:
        code(pwm(120,120))
        a=drive(100)[0][-1]
        check(1,'Eşit PWM ile düz sürüş',a['x']>500 and abs(a['y']-500)<.1 and not a['hasPID'],f"120/120, 1 s, ilerleme {a['x']-250:.1f} mm, yanal fark {a['y']-500:.3f} mm. PID yok.")
        a=drive(60,cfg={'grip':.15})[0];b=drive(60,cfg={'grip':1.1})[0]
        slip=lambda f:sum(abs(v['slipL']) for v in f[1:])*.01
        check(7,'Tutuş ve kayma',slip(a)>slip(b)*1.2,f"μ 0,15 / 1,10 için 0,6 s boyunca toplam mutlak kayma {slip(a)*1000:.2f} / {slip(b)*1000:.2f} mm.")
        a,b=[drive(20,cfg={'rpmL':rpm,'rpmR':rpm})[0][-1] for rpm in (900,1800)]
        check(8,'Motor hızı ve ivmelenme',b['speed']>a['speed'] and abs(a['accel']-b['accel'])>.05,f"900 / 1800 rpm, t = 0,20 s. Hız {a['speed']:.3f} / {b['speed']:.3f} m/s, ivme {a['accel']:.3f} / {b['accel']:.3f} m/s².")
        # Stationary samples at the same longitudinal location.
        a=drive(0,straight(470))[0][0];b=drive(0)[0][0];far=drive(0,straight(560))[0][0]
        check(3,'Konuma bağlı QTR',a['rc3']>b['rc3'] and a['rc7']<b['rc7'],f"Y 470 → 500 mm. S4 {a['rc3']:.0f} → {b['rc3']:.0f} µs, S8 {a['rc7']:.0f} → {b['rc7']:.0f} µs.")
        gap=straight();gap['segments'].append([1,650,400,650,600,70])
        gaprows=drive(100,gap)[0]
        check(4,'Çizgi kaybı ve kesinti',far['lost'] and all(far['q'+str(i)]==1000 for i in range(8)) and not b['lost'] and any(f['lost'] for f in gaprows) and not gaprows[-1]['lost'],f"Eksenden 60 mm ötede 8 kanal koyu. Kesintiyi geçerken {gaprows[-1]['losses']:.0f} kayıp, ardından yeniden algılama.")
        code(pwm(145,65))
        a=drive(40)[0][-1]
        code(pwm(65,145));b=drive(40)[0][-1]
        check(2,'Diferansiyel yön',a['yaw']>.1 and b['yaw']<-.1 and abs(a['yaw']+b['yaw'])<.001,f"0,4 s içinde 145/65 → {math.degrees(a['yaw']):+.1f}°, 65/145 → {math.degrees(b['yaw']):+.1f}°. Ekranda saat yönü pozitif.")
        code(SAMPLE)
        t=json.loads((ROOT/'tracks/1.json').read_text(encoding='utf8'))
        tr=geometry(t)
        a=drive(1700,tr)[0];b=drive(700,tr,tune=[0,0,0,89])[0]
        before=drive(350,tr)[0][-1]
        after=dict(zip(COLUMNS,robot.step({'steps':10,'tune':[0,0,0,89]})['frames'][-1]))
        changed=before['kp']>0 and after['kp']==0 and after['t']>before['t'] and after['pwmL']==after['pwmR']
        check(5,'Sketch içinde PID etkisi',changed and a[-1]['laps']>=1 and not a[-1]['losses'] and b[-1]['lost'] and b[-1]['losses']>0,f"Örnek kazançlarla tur {a[-1]['lastLap']:.4f} s, {a[-1]['losses']:.0f} kayıp. Kp, Ki, Kd sıfırken ilk kayıp {next((r['t'] for r in b if r['lost']),0):.2f} s. Canlı Kp değişimi {before['kp']:.3f} → {after['kp']:.3f}.")
        straightrows=drive(600)[0]
        peak=lambda rows:max(abs(f['omega']) for f in rows)
        check(6,'Virajın kapalı çevrime etkisi',peak(a)>1 and peak(straightrows)<.01 and max(abs(x['pwmL']-x['pwmR']) for x in a)>5,f"Aynı kodla düzde / S pistinde en yüksek mutlak açısal hız {peak(straightrows):.3f} / {peak(a):.3f} rad/s. En büyük aks sapması {max(f['distance'] for f in a):.1f} mm.")
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'deneme.pist.json'
            t['parts'].append(dict(kind='gate',p=[1850,1810],width=80))
            path.write_text(json.dumps(t),encoding='utf8')
            copy=json.loads(path.read_text(encoding='utf8'))
            if shutil.which('node'):
                same=geometry(copy)==geometry(t)
            else:same=copy==t
            check(10,'Pist kaydetme ve açma',copy==t and same,f"{len(copy['parts'])} parça, kapı, başlangıç, bitiş, renkler ve ölçek JSON gidiş dönüşünde korundu.")
        # A real RC measurement using only the pin-level Arduino API.
        code('''void setup(){
  Serial.begin(115200);
  pinMode(6,OUTPUT);digitalWrite(6,HIGH);delayMicroseconds(10);
  pinMode(6,INPUT); unsigned long s=micros();
  while(digitalRead(6) && micros()-s<3000){}
  Serial.println(micros()-s);
  Serial.println(analogRead(A1));
  Serial.println(millis());
}
void loop(){delay(1);}''')
        a=drive(3)[1].split();b=drive(3,straight(560))[1].split()
        check(12,'GPIO RC ve zaman API’leri',110<=int(a[0])<=132 and 2580<=int(b[0])<=2610 and a[1]=='0',f"D6 şarj ve girişe geçiş ile {a[0]} / {b[0]} µs ölçüldü. ADC A1 = {a[1]}.")
        code('''#include <QTRSensors.h>
const byte pins[8]={2,4,5,6,7,8,9,10};
QTRSensorsRC old(pins,8);QTRSensors modern;
void setup(){
  Serial.begin(115200);
  uint16_t data[8]; unsigned int previous[8];
  modern.setTypeRC(); modern.setSensorPins(pins,8);
  modern.read(data); old.read(previous);
  Serial.println(data[0]);Serial.println(previous[3]);
  old.calibrate();modern.calibrate();old.readLine(previous,1,1);modern.readLineWhite(data);
}
void loop(){delay(50);}''')
        a=drive(10)[1].split()
        check(13,'QTR RC 3 ve 4 alt kümesi',a==['2500','120'],f"İki sınıf derlendi, read, calibrate ve çizgi çağrıları çalıştı. Koyu {a[0]} µs (zaman aşımı), açık {a[1]} µs.")
        code(pwm(255,255));a=drive(50,cfg={'limit':.3})[0]
        check(14,'Akım ve gerilim',max(r['overload'] for r in a) and max(r['overCurrent'] for r in a) and min(r['bus'] for r in a)<11.95 and a[-1]['soc']<a[0]['soc'],f"Tam PWM ve 0,30 A deney eşiği. Tepe talep {a[-1]['peak']:.3f} A. En düşük çıkış {min(r['bus'] for r in a):.3f} V. İki uyarı tetiklendi.")
        code('void setup(){}\nvoid loop(){delay(500);}')
        a=drive(100)[0][-1]
        check(15,'Komutsuz bekleme',a['speed']==0 and a['x']==250 and a['y']==500,'Boş sketch bir saniyede 0 mm yol aldı.')
        t=straight();t['segments'].append([3,500,500,500,500,25])
        code(SAMPLE);a=drive(30,t)[0][-1];b=robot.step({'open':True,'steps':30})['frames'][-1]
        check(16,'Kapı anahtarı ve canlı komut',a['obstacle'] and a['speed']==0 and b[COLUMNS.index('speed')]>.05,'A0 LOW iken örnek bekledi. Kapı açılınca ilerledi.')
        lab=Lab()
        try:
            bundle={'Ana/Ana.ino':'#include "Motor.h"\nvoid setup(){ Serial.begin(9600); sur(); selam(); }\nvoid loop(){ delay(10); }','Ana/ek.ino':'void selam(){ Serial.println("zip-ok"); }','Ana/Motor.h':'void sur();','Ana/Motor.cpp':'#include <Arduino.h>\nvoid sur(){analogWrite(3,100);analogWrite(11,100);}'}
            files=unzip(project_zip(bundle))
            token=lab.run(dict(action='compile',files=files,main='Ana/Ana.ino'))['id']
            session=lab.run(dict(action='start',track=straight(),id=token))['session']
            req=dict(session=session,id=token,steps=50)
            out=lab.run(dict(action='step',**req));last=out['frames'][-1]
            lab.run(dict(action='stop',**req))
            try:lab.run(dict(action='step',**req));reject=False
            except ValueError:reject=True
            check(9,'Durdurma',reject and lab.build.proc is None and last[1]>250,f"t = {last[0]:.2f} s, X = {last[1]:.2f} mm. Süreç kapandı, yeni adım reddedildi.")
            try:lab.run(dict(action='compile',files={'Bozuk.ino':'void setup(){ analogWrit(3,12); }\nvoid loop(){}'},main='Bozuk.ino'));err=''
            except ValueError as exc:err=str(exc)
            check(11,'ZIP, çoklu dosya ve hata',files==bundle and 'zip-ok' in out['serial'] and last[1]>250 and 'Bozuk.ino:1' in err and 'analogWrit' in err and lab.compiled is None,'2 ino, h, cpp ZIP açıldı. Seri port zip-ok döndü. analogWrit hatası Bozuk.ino satır 1 olarak raporlandı, çalıştırma izni iptal edildi.')
        finally:lab.close()
    finally:robot.close()

if __name__=='__main__':
    run()
    passed=sum(v[1] for v in checks.values())
    env=platform.system()+' '+platform.machine()+', Python '+platform.python_version()+', '+subprocess.check_output([compiler(),'--version']).decode().splitlines()[0]
    report=['# Fline Studio • doğrulama raporu','',env,'',f'İstenen 11 senaryo ve {len(checks)-11} ek kontrol. Toplam {passed}/{len(checks)} geçti. Sonuçlar sanal ölçümlerdir. Fiziksel robot ve Windows kurulumu bu testin kapsamı dışındadır.','','| No | Deney | Durum | Ölçüm |','|---|---|---|---|']
    for k,(name,ok,result) in sorted(checks.items()):report.append(f"| {k} | {name} | {'Geçti' if ok else 'Kaldı'} | {result} |")
    report+=['','Aynı uygulama derleyicisi, C++ koşucusu ve 0,5 ms fizik adımı kullanıldı. Örnekleme 100 Hz. Aksi belirtilmedikçe ayarlar paket varsayılanlarıdır. Test 10 dosya içeriğini ve Node.js varsa geometri dönüşümünü, test 11 ZIP ve derleme katmanını denetler. Test 9 durdurma işlemini sunucu düzeyinde yürütür. Kullanıcının kendi sketch dosyası bu pakette bulunmuyor.','','Tekrar çalıştırmak için proje kökünde `python tests/test_run.py` komutunu kullanın.']
    (ROOT/'docs/TESTLER.md').write_text('\n'.join(report)+'\n',encoding='utf8')
    assert len(checks)==16 and passed==16
