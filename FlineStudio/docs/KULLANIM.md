# Fline Studio kullanım kılavuzu

## İlk beş dakika

1. Başlatıcıyı açın. Kurulum için üst klasördeki README.md dosyasını kullanın.
2. **Başlat** düğmesine basın. S Virajı pistinde Takip.ino çizgiyi bulduğunda ilerler. QTR çubukları çizgi gücünü, motor çubukları PWM büyüklüğünü gösterir. Sayısal PWM işareti yönü belirtir.
3. **PID ayarları** bölümünde Kp, Ki ve Kd alanlarını sıfırlayın. Düz kesimde hareket sürebilir. İlk virajda yön düzeltmesi üretilmediğinde robot çizgiyi kaybedebilir. Kayıp durumunda motorları kesen kodu Kod editörü bölümünde inceleyin.
4. **Örnek değerler** düğmesine, ardından üstteki **Yeniden başlat** simgesine basın. Taban hızını kademeli artırın. Grafiklerden Hata ile Kayma'yı karşılaştırın.
5. **Durdur** ile son örneği koruyun. Grafiklerde Tüm koşu'yu işaretleyip fareyi grafiğin üzerinde gezdirin. Turuncu işaret örneğin koordinatına gider. **CSV** ile verileri dışa aktarın. Yeniden başlatma, sıfırlama, pist veya robot değişikliği önceki kayıtları siler.

## Çalıştırma ve kamera

- **Derle** etkin programı sonlandırır ve C++ kaynaklarını kontrol eder. Hatalı kodda önceki yürütülebilir dosya kullanılmaz. **Başlat** değişiklik varsa yeniden derler. **Duraklat** saat adımlarını askıya alır. O sırada istenmiş bir paket tamamlanabilir. **Devam et** aynı C++ çağrı yığınından sürer. **Durdur** süreci kapatır ve en son alınan kareyi dondurur. Görünen hız son örneğin hızıdır. **Sıfırla** zamanı ve hareketi sıfırlar. **Yeniden başlat** yeni bir işlemle setup çağırır.
- 0,1× ile 25× arasında hedef hız veya Maks. seçilebilir. Alt çubuk gerçekleşen katsayıyı gösterir. Maks. seçeneği ekran yenilemesi ve yerel işlem kapasitesiyle sınırlıdır. Arka plana alınan sekmede tarayıcı çalışma sıklığını düşürebilir.
- Fare tekerleği imleç çevresinde yakınlaştırır. Boş alanı sürükleyin. Sağ alttaki hedef robotu izler. Köşe simgesi tüm pisti sığdırır. Üst araçlar ızgara, cetvel, koridor, hareket izi, eğik izdüşüm ve kapı anahtarıdır. Eğik görünüm 2B dikey sıkıştırmadır. Fizik daima yatay düzlemdedir.
- Çalışma alanı ayırıcılarını sürükleyin, çift tıklayarak varsayılana dönün. Sağ üstte düzen düğmesi sol, sağ ve alt panelleri gizler. Küçük ekranlarda sol etiketler simgelere dönüşür. Masaüstünde 1280 × 800 veya üstü önerilir.
- Ctrl+Enter derler. Ctrl+S proje indirir. Metin alanı dışındayken boşluk başlatır veya duraklatır. Düğme odaklıysa boşluk düğmeyi etkinleştirir.

## Kaynaklar ve bağımlılıklar

Kod editörüne yapıştırabilir veya dosya, klasör ve ZIP açabilirsiniz. Açma açık kod projesini değiştirir. **Kaynak ekle** mevcut projeye ek dosya veya ZIP kitaplığı katar. Ana dosya seçicisinden doğru .ino dosyasını belirleyin. Dosya ekleyebilir ve ana dosya haricindekileri kaldırabilirsiniz. Üst disket proje JSON'u, editördeki ZIP yalnızca kaynakları, küçük disket etkin dosyayı indirir. Projeyi geri yüklemek için Projeler → Projeyi aç. Otomatik kaydetme yoktur.

- Kaynak sınırı 128 dosya ve 3 MB. ZIP içinden .ino, .h, .hpp, .cpp alınır. Ana .ino ilk sıraya, diğerleri alfabetik sıraya konur. .cpp dosyaları ayrı çeviri birimleridir. Arduino API kullanan .cpp içine `#include <Arduino.h>` yazın. Sade işlevler için prototip oluşturulur. Özel türlerde, ön işlemci koşullarında veya karmaşık imzalarda prototipleri bir başlık dosyasına taşıyın.
- Algılanan tüm .cpp dosyaları derlenir. Kitaplığın sadece gerekli kaynaklarını ekleyin. Örnek sketch, çok sayıda örnek klasörü ve farklı kart sürümlerini çıkarın. Paket yöneticisi otomatik indirme, sürüm çözme veya Arduino Library Manager içermez. Eklenecek bağımlılıkları kaynak olarak yönetin.
- Arduino.h ve QTRSensors.h sanal çekirdeğe ayrılmıştır. Çakışan paket kopyalarını kaldırın. Projeye eklediğiniz kaynakların kullandığı çağrılar bu çekirdekte tanımlı olmalıdır.
- Desteklenmeyen API'ler normalde derleyici hatası, eksik başlık veya bağlama hatası olarak görünür. Desteklenmeyen ölçüm kipleri ve aralık dışı PWM çalışma hatası üretir. Makrolarla koşullu atlanan kodu, masaüstü sistem kitaplıklarını ve her anlam farkını derleyicinin teşhis etmesi mümkün değildir. Hiçbir durumda yedek bir çizgi izleyici başlatılmaz.

| Arayüz | Kapsam |
|---|---|
| pinMode, digitalWrite, digitalRead | D0…D19, INPUT, OUTPUT, INPUT_PULLUP. D14…D19 A0…A5 eşlemelidir. Manuel RC şarj ve deşarj yapılabilir. |
| analogRead | A0…A5 veya 0…5, 10 bit. Sensörler panelindeki test girişleri. Kapı girişinde dijital seviye 0 veya 1023'e çevrilir. |
| analogWrite | Uno D3, D5, D6, D9, D10, D11 için 0…255. Diğerlerinde 128 eşiği. Motor girişinde ortalama görev çevrimi. |
| millis, micros, delay, delayMicroseconds, yield | Sanal saat. micros 4 µs çözünürlüklü. Gecikme boyunca sensör ve motor hesapları devam eder. |
| Serial.begin, print, println | Sayılar, metin, taban ve hassasiyet. 8N1 için karakter başına 10 bit süre. TX tamponu ve alım yok. Son 150 bin karakter arayüzde tutulur. |
| QTRSensorsRC | 3.x biçimli yapıcı, init, read, calibrate, resetCalibration, readCalibrated, readLine, calibratedMinimumOn ve calibratedMaximumOn. Yalnız QTR_EMITTERS_ON. |
| QTRSensors | 4.x biçimli setTypeRC, setSensorPins, setTimeout, setEmitterPin, read, calibrate, readCalibrated, readLineBlack, readLineWhite, calibrationOn ve açma/kapama. On ve Manual okuması. |
| Eksikler | AVR kayıtçıları ve bit düzeyinde zamanlayıcılar, kesmeler, tam Arduino String sınıfı, UART RX, I²C, SPI, EEPROM, Servo ve kart kitaplıklarının bütünü sağlanmaz. QTR analog kart, çift yayıcı ve ortam ışığı çıkarma kipleri yoktur. |

Bu uyumluluk katmanı Pololu kütüphanesinin yeniden uygulanmış bir alt kümesidir. Kalibre edilmiş okuma için önce calibrate çağrılmalıdır. Sensörlerin hem koyu hem açık yüzeyi gördüğünden emin olun. Aynı konumda sürekli kalibrasyon sıfır aralığa yol açabilir. Bu durumda ilgili kanalın normalize değeri 0 olur. readLine, sensör sayısı sekizse 0–7000 arası konum verir. Ağırlık eşiği 50, varlık eşiği 200'dür. Kayıpta en son tarafa göre 0 veya 7000 döner. LEDON kablosu gerçekten bağlıysa Robot ayarları → Pin eşlemesi bölümünden pini tanımlayın.

## PID ve kayıtlar

Kullanıcı kodunda yerel değişkenlere otomatik erişim yoktur. Kendi denetleyicinizin girişine ve çıkışına aşağıdaki iki bölümü koyabilirsiniz. Değişken adlarını kendi kodunuza uyarlayın. Canlı ayarı istemediğiniz katsayılar için simTune satırını kaldırın.

```cpp
#ifdef FLINE_SIM
kp = simTune("Kp", kp);
ki = simTune("Ki", ki);
kd = simTune("Kd", kd);
taban = simTune("Base", taban);
#endif

// Burada kendi hesaplarınızı ve motor çıkışlarınızı üretin.

#ifdef FLINE_SIM
simPID(kp, ki, kd, hata, oncekiHata, integral, taban);
#endif
// Ardından oncekiHata değerini güncelleyin.
```

simTune çağrıldığında paneldeki sayı kullanılır. Kodu içe aktarmak panel sayılarını değiştirmez. Özellikle örnek kazançların sizin algoritmanızdaki zaman ve hata ölçeğiyle uyuştuğunu kontrol edin. PID hesaplama şekli, örnekleme aralığı ve yön sketch tarafından belirlenir. simPID verisi yoksa ilgili sayılar boş kalır. Sağdaki çizgi hatası, fizik modelinin QTR dizisinden hesapladığı ayrı bir gözlemdir.

- CSV virgül ayrımlı, UTF-8 ve ondalık noktadır. Excel içe aktarımında gerektiğinde ayırıcıyı virgül seçin.
- t, lapTime ve lastLap saniye. x, y ve distance mm. yaw radyan, omega rad/s. u, v, speed, maxSpeed ile slipL ve slipR m/s. accel ve lateral m/s². turnRadius_m hızın mutlak açısal hıza oranıdır. Düz gidişte alan boş kalır.
- bus ve cell volt. outA, cellA, peak ve ampL/R amper. watts W, soc yüzde. pwmL/R işaretli, rpmL/R çıkış mili devri. voltL/R ortalama motor gerilimi. loadL/R ve forceL/R N. angleL/R radyan.
- rc0…rc7 ham µs, q0…q7 kalibre edilmiş koyuluk. optical orta nokta 3500'e göre çizgi hatası. lost, obstacle, collision, overCurrent, overload, unload ve hasPID mantıksal bayraklardır. losses kayıp başlangıçlarını sayar.
- Kayıtlar çalışma süresince bellekte tutulur. Uzun denemeleri ayrı koşulara bölün. Kırmızı çizgiler çizgi kaybına geçilen anı gösterir. İz son 24 saniyeyi kapsar. Grafikte Tüm koşu seçeneği tüm kayıtları kullanır.

## Pist tasarımı

1. Pist editörüne girince koşu duraklar. **Yeni** boş pist açar. Birimi mm veya cm seçin. Dosyadaki ve motordaki birim mm'dir. Yakalama 0 olduğunda serbest çizilir. Alt tuşu geçici olarak yakalamayı kapatır.
2. Düz için sürükleyin. Bézier iki uçla oluşur. Seç / taşı ile iki sarı kontrol noktasını sürükleyerek S veya dar kıvrım tasarlayın. Virajda yarıçap, başlangıç yönü ve dönüş açısını girip başlangıca tıklayın. Sağ dönüş pozitif, sol negatif. 0° sağa, 90° aşağı bakar.
3. Uçları aynı koordinata getirerek birleştirin. Çakışan çizgiler aynı anda algılanır. Kavşaklarda robotun seçtiği yönü yalnız kod belirler. Kesinti aracı şeridi bir kapsül boyunca örter. Çizginin iki tarafına taşacak şekilde sürükleyin. Ölç aracı iki nokta arası doğrusal uzaklığı verir.
4. Seç / taşı ile parçayı kaydırın, kontrol noktalarını değiştirin veya sayıları yazın. Delete siler. Geri/ileri 100 düzenlemeye kadar tutulur. Tüm çizgilere genişlik uygulama, yeni çizgi genişliğini mevcut çizgilere kopyalar.
5. Başlangıç ve bitişi yön vererek sürükleyin. Bitiş, ok yönünde geçilecek enine kapıdır. Tur sayacı bir robot boyundan fazla yol sonrası önden geçişleri sayar. Sektör veya yanlış kestirme denetimi yoktur. Kısa düz yarışta bitişi son noktaya yerleştirin.
6. Kapı ve engel daireseldir. Sahnedeki iğne simgesi tüm kapıları açıp kapatır. Hareket halindeyken de kullanılır. Çarpışma teması hareketi keser. Geri giderek veya kapıyı açarak kurtulabilirsiniz.
7. Pist koridoru görsel genişliktir. Zemin ve şerit renkleri görünümü, çizgi seçimi ve IR kontrastı ölçümü belirler. Renkli malzemelerin kızılötesi yansıtması ekrandaki RGB değerlerinden çıkarılamaz. Çizilen alan sınırı bir duvar değildir. Geometrik uzunluk çizilen yolların toplamıdır.
8. Kaydet ve Aç düğmeleri bağımsız .pist.json dosyaları içindir. Bir proje dosyası da tüm pisti içerir.

## Gerçek robot geldiğinde kalibrasyon

1. Motor üzerindeki etiketi, sürücü revizyonunu ve pin sırasını kaydedin. A/B yönlerini ayrı ayrı doğrulayın. Kablo dizilişi değişiyorsa hem kodu hem sanal kabloları kontrol edin.
2. Batarya dahil tartın. Tekerleklerin merkez aralığını, etkin çevresini, aks-burun ve burun-sensör mesafelerini ölçün. Ön destek yükünü toplam yüke bölüp destek uzaklığıyla çarparak boyuna ağırlık merkezi tahminini güncelleyin.
3. Gerçek yükseklikte her sensörü açık ve koyu zemin üzerinde ayrı ölçün. Genel beyaz/siyah RC ile kanal min/maksını güncelleyin. Son 5 saniye düğmesi iki yüzeyi gören sanal kanallar için yakın geçmişten uçları öğrenir. Bu yalnız simScale ve panel için kullanılır. Sketch içindeki QTR kalibrasyonu bağımsızdır.
4. Sensörler panelinde Kapalı elektriksel LOW, Takılı 1 uzun HIGH benzetimidir. Kablonun düşükte kalması beyaz gibi okunabilir. Kir süreyi uzatır. Ofset µs ekler. Gürültü ve tepki gecikmesi kanal bazında genel değerlere eklenir. Kanal kontrastı zemin kontrastıyla çarpılır.
5. Eşit PWM ile düz gidiş videosundan hız ve sapmayı, farklı PWM ile dönüş yarıçapını çıkarın. Önce iki yüksüz hızı ve yönü, sonra tepkiyi, sonra yüzey tutuşunu ayarlayın. Üretici eğrisi yoksa kilit torkunu kesin kabul etmeyin.
6. Ayar için kullanmadığınız başka bir pistte tur süresi, hız, sapma ve kayıp sayısını karşılaştırın. Ölçüm öncesinde bu uygulamayı göreli karşılaştırmalar için kullanın. Gerçek yarışma derecesi veya güvenli elektriksel sınırlar için doğrulama sayılmaz.
