"""Single source of defaults, input limits, descriptions and provenance."""
FIELDS = {}
def group(name, rows):
    for key,label,unit,value,low,high,category,helptext in rows:
        FIELDS[key]=dict(group=name,label=label,unit=unit,value=value,low=low,high=high,category=category,help=helptext)

group("Gövde ve denge",[
("mass","Toplam kütle","g",300,80,3000,3,"Parça bütçesi. Pil ve vidalar dahil tartın."),
("length","Tam boy","mm",220,70,600,2,"Robotus 20908 • ön ve arka uç arası."),
("width","Dış genişlik","mm",175,60,500,2,"Tekerlekler dahil. Ataleti ve teması etkiler."),
("height","Toplam yükseklik","mm",50,10,300,2,"Kablolar hariç. Dikey açıklık kontrolü."),
("chassis","Şasi boyu","mm",215,60,600,2,"Montaj plakası. Robotus 20908."),
("plate","Şasi eni","mm",120,40,500,2,"Montaj plakası. Robotus 20908."),
("front","Aks → burun","mm",170,20,550,4,"İki tekerin ortak ekseninden ölçün."),
("cg","Aks → kütle merkezi","mm",45,0,300,3,"Öne doğru pozitif. Ön destekten geride kalmalı."),
("cgY","Merkez sağa ofset","mm",0,-80,80,4,"Sağ taraf pozitif. Teker yüklerini değiştirir."),
("cgH","Merkez yüksekliği","mm",25,1,250,4,"Yanal ve boyuna yük aktarımı."),
("support","Aks → ön destek","mm",146,10,500,4,"Serbest tekerlerin eşdeğer temas uzaklığı."),
("inertia","Atalet çarpanı","×",1,0.2,4,4,"Düzgün dikdörtgenin dikey eksen ataletine göre.")])
group("Tekerlek ve zemin",[
("spacing","Teker merkezleri","mm",153,40,450,3,"Dış en eksi bir teker genişliği."),
("diam","Teker çapı","mm",33,10,130,2,"SLT20 referansı. Yük altındaki çapı ölçün."),
("tireW","Teker genişliği","mm",22,5,80,2,"SLT20 toplam en, silikon izi 20 mm."),
("wheelMass","Döner kütle","g",20,3,200,2,"SLT20 alüminyum, tek teker. Eşdeğer disk."),
("grip","Lastik sürtünmesi","μ",0.94,0.01,3,4,"Shore 20 değerinden belirlenemez. Çekme deneyiyle ayarlayın."),
("floor","Zemin çarpanı","×",1,0.02,2,4,"Pist yüzey çarpanıyla birlikte çarpılır."),
("roll","Yuvarlanma direnci","Crr",0.022,0,0.3,4,"Serbest durma testinden belirleyin."),
("slipScale","Kayma geçişi","m/s",0.08,0.03,0.6,4,"Lastik kuvvetinin doğrusal bölgesini belirler."),
("caster","Ön yanal direnç","N·s/m",0.13,0,3,4,"Serbest tekerin yön değişimine direnci.")])
for side,lab in [('L','Sol'),('R','Sağ')]:
    group(lab+" motor",[(key+side,*rest) for key,*rest in [
("rpm","Boşta çıkış hızı","rpm",1500,100,8000,1,"JS15296 örneği. MEB motor etiketi henüz bilinmiyor."),
("rated","Anma gerilimi","V",12,3,24,2,"Profast motor referans beslemesi."),
("torque","Kilit torku","mN·m",49,1,600,3,"12 V için elektriksel tahmin. Teknik nota bakın."),
("ratio","Takılı redüksiyon",":1",16,1,100,4,"Şanzıman değişimini deneyin. Etiketle doğrulayın."),
("refGear","Katalog redüksiyonu",":1",16,1,100,1,"JS15296. Girilen rpm ve torkun ölçüldüğü oran."),
("idle","Boşta akım","A",0.15,0,2,1,"JS15296 örneği."),
("stall","Kilit akımı","A",1.2,0.05,10,1,"JS15296 örneği. Kilit akımını katalogdan alın."),
("lag","Tepki sabiti","ms",12,0.2,300,4,"Etkin tork gecikmesi. Basamak cevabını eşleştirin.")]])
group("QTR optiği",[
("sensorH","Yerden yükseklik","mm",3,0.5,18,1,"Pololu optimum 3 mm. 9,5 mm üstü güvenilmez."),
("pitch","Sensör aralığı","mm",9.525,2,30,1,"Pololu 0,375 inç. Merkezden merkeze."),
("nose","Burundan geriye","mm",10,0,150,4,"QTR dizisi ile en ön uç arası."),
("spot","Optik iz yarıçapı","mm",2.5,0.25,15,4,"3 mm yükseklikte yaklaşık örnekleme yarıçapı."),
("white","Beyaz RC","µs",120,10,15000,2,"Pololu QTR-1RC örneği. Kendi yüzeyinize uyarlayın."),
("black","Siyah RC","µs",2600,50,50000,2,"Pololu uygulama notu. Okuma zaman aşımı ayrı."),
("qLag","Optik tepki","ms",0.45,0,100,4,"RC ölçüm süresine ek optik filtre."),
("noise","Gürültü genliği","µs",0,0,2000,4,"Sıfırda kapalı. Tekrarlanabilir aynı başlangıç dizisi."),
("threshold","Algılama eşiği","/1000",200,1,999,4,"Paneldeki çizgi tespiti. Kodun kendi eşiği ayrıdır."),
("range","Ön algı menzili","mm",120,10,1200,4,"Dijital yakınlık anahtarı varsayımı.")])
group("Elektronik ve güç",[
("bus","Robovolt çıkışı","V",12,3,15,2,"1S yükseltici gerilimi. Shield üst sınırı 15 V."),
("continuous","Modül sürekli","A",1.5,0.1,10,2,"Robovolt toplam sürekli çıkışı."),
("peak","Modül tepe","A",2,0.2,15,2,"Toplam tepe üstünde gerilim kısılır."),
("limit","Kanal sürekli","A",2,0.1,10,2,"Ardumoto beyanı. Aşılırsa uyarı, otomatik kesme yok."),
("drop","1 A köprü düşümü","V",1.8,0,5,1,"ST L298 tipik. Doğrusal yaklaşım."),
("capacity","Pil kapasitesi","mAh",2200,100,10000,2,"Benzer Fline paketi. Pil etiketini okuyun."),
("charge","Başlangıç şarjı","%",95,0,100,4,"Doğrusal açık devre gerilimi için ilk koşul."),
("full","Tam dolu hücre","V",4.2,3.2,4.5,2,"Tek hücre üst referansı."),
("cellR","Hücre direnci","mΩ",55,0,300,4,"Bağlantı ve pil toplamı."),
("boostR","Çıkış direnci","Ω",0.16,0,2,4,"Yük altında çıkış düşümü."),
("eff","Yükseltici verimi","%",86,45,100,4,"Çıkış gücünden hücre akımına dönüşüm."),
("aux","Kart tüketimi","W",0.85,0,5,4,"Sensör, Uno ve mantık toplam güç tahmini.")])
group("Pin eşlemesi",[
("pwmL","Sol PWM","D",3,0,19,2,"A kanalı varsayımı. PWM 3, 5, 6, 9, 10, 11."),
("dirL","Sol yön","D",12,0,19,2,"A yön girişi."),
("pwmR","Sağ PWM","D",11,0,19,2,"B kanalı varsayımı."),
("dirR","Sağ yön","D",13,0,19,2,"B yön girişi."),
("invL","Sol ileri seviyesi","0/1",0,0,1,4,"0 LOW, 1 HIGH."),
("invR","Sağ ileri seviyesi","0/1",0,0,1,4,"Fiziksel kablolamaya göre tersleyin."),
("gatePin","Ön anahtar","D",14,0,19,4,"14 = A0. Analog pinler D14…D19."),
("active","Engel aktif seviyesi","0/1",0,0,1,4,"0 LOW, 1 HIGH."),
("ledPin","QTR LEDON","D",-1,-1,19,4,"−1 bağlantısız ve sürekli açık."),
*[(f"pin{i}",f"QTR {i+1}","D",pin,0,19,2,"JSumo bağlantı örneği. Soldan sağa.") for i,pin in enumerate([2,4,5,6,7,8,9,10])]])
DEFAULTS={k:v['value'] for k,v in FIELDS.items()}
