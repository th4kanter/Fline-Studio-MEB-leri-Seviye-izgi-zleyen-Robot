# Fline Studio • doğrulama raporu

Linux x86_64, Python 3.12.16, x86_64-linux-gnu-g++-14 (Debian 14.2.0-19) 14.2.0

İstenen 11 senaryo ve 5 ek kontrol. Toplam 16/16 geçti. Sonuçlar sanal ölçümlerdir. Fiziksel robot ve Windows kurulumu bu testin kapsamı dışındadır.

| No | Deney | Durum | Ölçüm |
|---|---|---|---|
| 1 | Eşit PWM ile düz sürüş | Geçti | 120/120, 1 s, ilerleme 721.1 mm, yanal fark 0.000 mm. PID yok. |
| 2 | Diferansiyel yön | Geçti | 0,4 s içinde 145/65 → +47.3°, 65/145 → -47.3°. Ekranda saat yönü pozitif. |
| 3 | Konuma bağlı QTR | Geçti | Y 470 → 500 mm. S4 2600 → 120 µs, S8 120 → 2600 µs. |
| 4 | Çizgi kaybı ve kesinti | Geçti | Eksenden 60 mm ötede 8 kanal koyu. Kesintiyi geçerken 1 kayıp, ardından yeniden algılama. |
| 5 | Sketch içinde PID etkisi | Geçti | Örnek kazançlarla tur 15.6165 s, 0 kayıp. Kp, Ki, Kd sıfırken ilk kayıp 3.27 s. Canlı Kp değişimi 0.024 → 0.000. |
| 6 | Virajın kapalı çevrime etkisi | Geçti | Aynı kodla düzde / S pistinde en yüksek mutlak açısal hız 0.000 / 1.775 rad/s. En büyük aks sapması 27.1 mm. |
| 7 | Tutuş ve kayma | Geçti | μ 0,15 / 1,10 için 0,6 s boyunca toplam mutlak kayma 284.85 / 2.69 mm. |
| 8 | Motor hızı ve ivmelenme | Geçti | 900 / 1800 rpm, t = 0,20 s. Hız 0.462 / 0.694 m/s, ivme 0.586 / 1.967 m/s². |
| 9 | Durdurma | Geçti | t = 0.50 s, X = 481.37 mm. Süreç kapandı, yeni adım reddedildi. |
| 10 | Pist kaydetme ve açma | Geçti | 8 parça, kapı, başlangıç, bitiş, renkler ve ölçek JSON gidiş dönüşünde korundu. |
| 11 | ZIP, çoklu dosya ve hata | Geçti | 2 ino, h, cpp ZIP açıldı. Seri port zip-ok döndü. analogWrit hatası Bozuk.ino satır 1 olarak raporlandı, çalıştırma izni iptal edildi. |
| 12 | GPIO RC ve zaman API’leri | Geçti | D6 şarj ve girişe geçiş ile 120 / 2600 µs ölçüldü. ADC A1 = 0. |
| 13 | QTR RC 3 ve 4 alt kümesi | Geçti | İki sınıf derlendi, read, calibrate ve çizgi çağrıları çalıştı. Koyu 2500 µs (zaman aşımı), açık 120 µs. |
| 14 | Akım ve gerilim | Geçti | Tam PWM ve 0,30 A deney eşiği. Tepe talep 2.108 A. En düşük çıkış 11.690 V. İki uyarı tetiklendi. |
| 15 | Komutsuz bekleme | Geçti | Boş sketch bir saniyede 0 mm yol aldı. |
| 16 | Kapı anahtarı ve canlı komut | Geçti | A0 LOW iken örnek bekledi. Kapı açılınca ilerledi. |

Aynı uygulama derleyicisi, C++ koşucusu ve 0,5 ms fizik adımı kullanıldı. Örnekleme 100 Hz. Aksi belirtilmedikçe ayarlar paket varsayılanlarıdır. Test 10 dosya içeriğini ve Node.js varsa geometri dönüşümünü, test 11 ZIP ve derleme katmanını denetler. Test 9 durdurma işlemini sunucu düzeyinde yürütür. Kullanıcının kendi sketch dosyası bu pakette bulunmuyor.

Tekrar çalıştırmak için proje kökünde `python tests/test_run.py` komutunu kullanın.
