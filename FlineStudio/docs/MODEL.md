# Modelin kapsamı ve sayısal yöntem

## Kontrol zinciri

Yerel süreç sanal kartı ve fizik motorunu içerir. Sunucu seçili ana .ino ve diğer çeviri birimlerini derler. Kullanıcı çalıştırdığında örnek bir başlangıç durumu okunur. setup bir kez, loop tekrar tekrar çağrılır. Önizleme ise ayrı, hareketsiz ve kullanıcı kodu yüklemeyen yerleşik işlemdir. Kontrolcü yalnızca Arduino kodundadır. C++ mekanik modeli çizginin yönünden bağımsızdır. Kapı teması hariç pist şekli yalnızca optik okumayı ve analiz verilerini etkiler.

Fizik 500 µs sabit adımla çalışır. Tarayıcı, 10 ms'lik sanal zaman dilimleri ister. Her dilimde bir satır kaydedilir. Satır alanları backend.py içindeki COLUMNS sırasını takip eder. C++ beklerken yerel değişkenler ve çağrı yığını korunur. Böylece uzun delay de duraklatılabilir. API, dışarıya doğru sabit zaman maliyeti ekler. Gömülü işlemcideki saf C++ hesap süresi modellenmez. Loop dönüşüne 10 µs eklenir. pinMode 3 µs, digitalWrite ve digitalRead 4 µs, analogWrite 5 µs, analogRead 104 µs, millis 2 µs, micros 4 µs kabul edilir. Bunlar sınıf 4 yaklaşık zamanlardır. Çok kısa darbeler fizik adımının arasında kaybolabilir. İşlemci frekansı, zamanlayıcı fazları, kesmeler, RAM taşmaları ve AVR tamsayı taşmaları taklit edilmez. int çoğu bilgisayarda 32 bittir. Hassas değişkenleri int16_t, uint16_t veya uint32_t ile tanımlayın.

## Tahrik ve elektrik

- Her motor için referans redüksiyonuna göre oran G = takılı / referans. Etkin serbest açısal hız 2π × rpm / (60 G), etkin kilit torku katalog torku × G.
- R = anma gerilimi / kilit akımı. Karşı EMK, serbest hız oranı ile anma geriliminden boşta direnç kaybı çıkarılarak hesaplanır. H köprüsü düşümü yaklaşık V₁ × (0,65 + 0,35 × |I|). 1 A noktasında katalog tipik değerine sabitlenir. Doğrusal dağılım katsayıları sınıf 4'tür. PWM, işaretli ortalama gerilimdir. Sıfır PWM'de motor serbest döner. Ters komut frenleme ve yön değişimi üretir.
- Hedef tork, etkin kilit torkunun (I − I₀ tanh(ω/5)) / (Ikilit − I₀) oranında ölçeklenmesidir. Etkin tork birinci dereceden gecikmeyle hedefe yaklaşır. Teker ataletinin ayrıca hesaplanması hızın sıçramasını önler. Hız üst sınırı referans boşta hızının besleme oranıyla ölçeklenmiş halidir.
- Pil şarjı hücre akımının zamana göre integraliyle azalır. Tek hücre açık devre gerilimi 3,0 V ile dolu değer arasında doğrusal varsayılır. Hücre iç direnci ve verim üzerinden çıkışta sağlanabilecek güç sınırı bulunur. İki motorun beslemeden çektiği pozitif PWM ağırlıklı akımlar ve yardımcı güç toplanır. 14 ikili arama adımıyla ortak besleme gerilimi bulunur. Yükselticide tepe akımı ve çıkış direnci gerilimi sınırlar. Sürekli sınır aşımı yalnız uyarı üretir. Kanal akımı uyarısı mutlak değere bakar. Rejenerasyon, termal koruma, düşük gerilim reseti, şarj ve gerçek dönüştürücü kontrol çevrimi yoktur.
- Varsayılan boşta tüketim, anahtar davranışı, motor sürtünmesi ve gerilim eğrileri kalibre edilmelidir. Akım ve sıcaklık güvenliği bu sonuçlardan çıkarılamaz.

## Mekanik

Koordinat başlangıcı pistin sol üstüdür. X sağa, Y aşağı, açı saat yönünde artar. Dünya konumu aksın ortasına aittir. Gövde boyuna ve sağa hız bileşenleri kütle merkezindedir. b yarı iz açıklığı, x ve y kütle merkezinin aksa göre ofseti, h merkez yüksekliği, a ön destek mesafesidir.

- Düzgün levha yaklaşımlı atalet Iz = m (L² + W²) / 12 × ayar çarpanı. Teker dönme ataleti J = 0,5 mteker r².
- Ön yük m(gx − ax h) / a. Kalan yük arka iki tekere dağılır. Sol aktarım m(ay h − gy) / (2b). Yükler fiziksel aralığa kırpılır. Destek yükü kaybolduğunda uyarı gelir. Tam üç boyutlu devrilme çözülmez.
- Aks uçlarındaki hızlar u + ω(b + y) ve u − ω(b − y). Kayma çevresel hız ile yerel zemin hızı farkıdır. Yanal kuvvet, yanal kaymaya karşı tanh ile düzenlenir. Kalan boyuna tutuş en çok √((μN)² − Fy²). μ = lastik × zemin × pist. Serbest teker hızının gerektirdiği karşı darbe üst sınırı aşılmadan kuvvet uygulanır. Ani tork komutları bu nedenle patinaj oluşturabilir.
- Toplam boyuna kuvvetten yuvarlanma direnci düşülür. Yanal kuvvete ön destek sürüklemesi eklenir. Düşey eksen momenti b(FL − FR) + yFx − xFy,arka + (a − x)Fy,ön − 0,0006ω. Gövde koordinatındaki türevler du/dt = ax + ωv, dv/dt = ay − ωu. Açısal ivme moment / Iz. Duruş yarı örtük adımla ilerler. Yük aktarımında ivmeler 0,12 ağırlıkla süzülür. Düzenleme ve sönüm katsayıları sınıf 4'tür.
- En, boy ve ağırlık merkezi atalet ve teması belirler. Şasi plaka boyutları görsel katmandadır. Toplam yükseklik katalog kutusu kontrolüne, kütle merkezi yüksekliği yük aktarımına girer. Teker eni görseldir ve ilk iz hesabına dayanak sağlar. Sabit bir sürtünme katsayısıyla ayrıca en çarpanı kullanılmaz.
- Engeller daire, gövde yönlenmiş dikdörtgendir. Temasta son geçerli poz korunur ve gövde hızı sıfırlanır. Esneme, sekme ve cisim itme modeli yoktur. Yakınlık anahtarı ön eksen çevresinde derinlikle genişleyen yaklaşık bir algılama alanı kullanır.

## Optik ve zamanlama

Her kanal aksın önünde, öteleme olarak burun uzaklığı eksi sensör geriliği ve (i − 3,5) × adımda yer alır. Çizgi en yakın sonlu parçaya mesafe ve yarı genişlik ile sınanır. Düz, dairesel ve kübik parçalar hem görünüm hem fizik için aynı poliline çevrilir. Bézier 60, yay yaklaşık 3° başına bir alt parçadır. Kesintiler negatif maskedir. Kesişimde çizgi bölgelerinin birleşimi değerlendirilir.

Optik leke, en yakın kenara uzaklığa göre kübik geçişle örneklenir. Yükseklik oranı z = sensör yüksekliği / 3 mm. Beyaz için z üzeri 1,70, siyah için z üzeri 1,23 ölçeği Pololu tek kanal deneyindeki süre oranlarının yaklaşık uyumudur (sınıf 3). İki yüzey arasındaki geçiş, kirlenme, ofset ve birinci dereceden tepkiyi takiben isteğe bağlı deterministik gürültü eklenir. Varsayılan gürültü sıfırdır. Rastgele motor komutu yoktur. 9,5 mm üzeri bir ekstrapolasyondur.

GPIO yönteminde HIGH şarjından sonra INPUT geçişi düşme zamanını kurar. Sanal Pololu uyumluluk katmanı 10 µs paralel şarj eder, her hattın ayrı düşme zamanını kurar, 4 µs ızgaraya yuvarlar ve okuma zaman aşımını bekler. Değerler boşalma başında örneklenir. Boşalma sırasında yüzey değişimi, çıkış kapasitansı dağılımı ve gerçek kütüphane tarama sırası ayrıca modellenmez. Panel sürekli potansiyel RC ölçümünü, sketch ise örneklenmiş ve zaman aşımıyla kırpılmış süreyi görür.
