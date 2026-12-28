# Arayüz kontrolü

Çalıştırma komutu `python3 tests/ui_check.py --dom`. Linux x86_64, Node.js 24 ve Python 3.12. Arayüzün kendi JavaScript modülleri, gerçek yerel HTTP sunucusu ve GNU C++ koşucusu ile çalıştırıldı. Node tabanlı test çiftleri belge öğelerini, indirme hedefini ve dosya seçiciyi temsil eder.

| Kontrol | Sonuç |
|---|---|
| 8 kanallı QTR önizlemesinde merkez okuması | Geçti |
| Projeler, robot, sensörler, elektronik, telemetri, kılavuz, PID, pist, kod, simülasyon görünümlerine geçiş | 10/10 geçti |
| Yeni pist, geri al, ileri al | 3/3 geçti |
| Gerçek pist indirme verisini yeniden içe aktarma | Geçti |
| Duraklatma, devam ve durdurmada zamanın sabit kalması | 3/3 geçti |
| CSV başlığı ve veri sütun sayısı | Geçti |
| Düzenleyicide hatalı kod ve derleyici tanısı | Geçti |

Toplam 20/20 bileşen kontrolü. Test ayrıca çalıştırma sırasında hızın artmasını ve sıfırlama sonrası 0 olmasını bekler. Pist katmanı ayrı olarak Canvas üzerinde çizildi ve incelendi. Gerçek masaüstü tarayıcısında tüm arayüz, CSS yerleşimi, yerel dosya diyalogları ve Windows kurulum yardımcısı doğrulanmadı. Bunlar bileşen testinin kapsamı dışındadır.
