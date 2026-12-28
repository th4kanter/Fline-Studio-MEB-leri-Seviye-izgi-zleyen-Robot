# Fline Studio

**Yerel çizgi izleyen robot simülatörü** · Türkçe · Fline MEB 20908 referansı

Kendi C++ kodunuzu derleyin, iki motoru sanal pinlerden sürün ve aynı pistte farklı ayarları karşılaştırın. Web arayüzü yalnızca bu bilgisayarda çalışır. Ağ hizmeti, API anahtarı, çevrimiçi derleyici, bulut hesabı ve Arduino bağlantısı gerekmez.

## Windows ile ilk kullanım

1. ZIP dosyasının tamamını örneğin `C:\FlineStudio` altına çıkarın. ZIP'in içinden çalıştırmayın.
2. Python 3.10+ ve C++17 destekli GNU g++ hazırsa doğrudan **Baslat.cmd** dosyasını açın. Hazır değillerse internet varken **Kurulum.cmd** yardımcısını çalıştırın. Bu yardımcı Windows Paket Yöneticisi ile eksik ön koşulları yüklemeyi dener. Kurulum bitince pencereyi kapatıp Baslat.cmd dosyasını açın.
3. Açılan tarayıcıda **Başlat** düğmesine basın. İlk derleme birkaç saniye sürebilir. Başlangıç pistinde beyaz çizgi ve örnek Takip.ino yüklüdür. Sensörler ve motorlar sağda, seri port ve grafikler alttadır.
4. **Durdur** son ölçümü korur. Koşuyu **CSV** ile indirin. Sağ üstteki disketten proje dosyasını kaydedin. Konsol penceresini kapatınca sunucu da kapanır.

**Güvenlik** · Kaynak kodu GNU C++ ile bilgisayarınızda derlenir ve yerel kullanıcı yetkileriyle ayrı bir süreçte çalışır. Bu bir güvenlik sanal alanı değildir. Güvenmediğiniz .ino, ZIP, kitaplık ve proje dosyalarını derlemeyin. Yönetici olarak çalıştırmayın. Yüklenen projeler kullanıcı Başlat veya Derle düğmesine basana kadar derlenmez. İlk açılışta sadece paketin hareketsiz sensör önizlemesi derlenir.

## Elle kurulum

Ön koşullar Windows x64 için [Python](https://www.python.org/downloads/windows/), [MSYS2](https://www.msys2.org/) ve [UCRT64 GCC](https://packages.msys2.org/packages/mingw-w64-ucrt-x86_64-gcc). Tarayıcı olarak güncel Edge, Chrome veya Firefox kullanın. Python paketlerinin tamamı standart kütüphanedendir. GNU araç zinciri ve Python dağıtımları arşive gömülü değildir. Kurulu olduklarında uygulama çevrimdışı çalışır. Çevrimdışı bir bilgisayara geçmeden önce bu araçları da kurun.

Windows PowerShell üzerinden kurulum için aşağıdaki iki komutu çalıştırabilirsiniz.

```powershell
winget install --exact --id Python.Python.3.12 --source winget
winget install --exact --id MSYS2.MSYS2 --source winget
```

MSYS2 UCRT64 terminalini açın. Paket veritabanı eskiyse önce `pacman -Syu` ile güncelleyin. MSYS2 yeniden açmanızı isterse terminali tekrar açıp güncellemeyi tamamlayın. Ardından aşağıdaki komutu girin.

```sh
pacman -S --needed mingw-w64-ucrt-x86_64-gcc
```

Proje klasöründeki PowerShell penceresinden çalıştırmak için aşağıdaki komutları kullanın.

```powershell
py -3 --version
& 'C:\msys64\ucrt64\bin\g++.exe' --version
py -3 start.py
```

Özel bir derleyici konumunuz varsa `$env:FLINE_CXX='D:\araclar\bin\g++.exe'` ayarını çalıştırmadan önce verin. Program FLINE_CXX, PATH, C:\msys64\ucrt64\bin ve C:\msys64\mingw64\bin sırasını izler. avr-g++ yerine bilgisayarda çalışan programlar üreten yerel g++ gerekir.

Linux üzerinde Python 3.10+ ve g++ kuruluysa aşağıdaki komut yeterlidir.

```sh
python3 start.py
```

Tarayıcı kendiliğinden açılmazsa konsoldaki tam bağlantıyı kopyalayın. Adresteki # sonrasını da alın. Bu oturuma özgü bağlantıyı başkalarıyla paylaşmayın. `python3 start.py --no-browser --port 8765` biçimi de desteklenir. Sunucu yalnızca 127.0.0.1 dinler. Tek sekme ve tek aktif koşu kullanın. Durdurmak için Ctrl+C. index.html dosyasını çift tıklamak sunucuyu başlatmaz.

## Belgeler ve test

- [Kullanım ve uyumluluk](docs/KULLANIM.md) ile başlayın. Kendi kodunuzun pinlerini doğrulayın.
- [Kaynaklar, doğruluk ve parametreler](docs/TEKNIK.md) fiziksel robotta doğrulanacak değerleri açıklar.
- [Deney sonuçları](docs/TESTLER.md) 11 kabul senaryosunu ve 5 ek deneyi içerir. Fiziksel robottan alınan veriler değildir.
- [Arayüz testinin kapsamı](docs/ARAYUZ_TESTI.md) bileşen kontrollerini listeler.
- [Model açıklaması](docs/MODEL.md) sanal zaman, elektrik ve mekanik denklemlerini açıklar.

Windows üzerinde `py -3 tests/test_run.py`, Linux üzerinde `python3 tests/test_run.py` komutu çekirdek testlerini çalıştırır ve docs/TESTLER.md dosyasını yeniler. Kuruluysa Node.js üzerinden gerçek geometri modülü de sınanır. Node.js bulunmazsa paketteki sabit geometri örneği kullanılır. Testlerin tümü paketle gelen güvenilir kaynaklardan derlenir.

Ek bileşen sınaması için Node.js 22.18+ veya 24 ile `python tests/ui_check.py --dom` çalıştırın. Bu kip arayüz öğelerini taklit ederek gerçek HTTP ve C++ katmanına bağlanır. CSS veya tarayıcı uyumluluğunu doğrulamaz. Yerel Chromium üzerinde ek sınama için FLINE_CHROMIUM değişkenine tarayıcı yürütülebilir dosyasının tam yolunu verin ve `python tests/ui_check.py` çalıştırın. Bu testler uygulamanın çalışması için gerekli değildir.

## Paket yapısı

| Konum | İşlev |
|---|---|
| start.py, backend.py | Yerel sunucu, ZIP, derleme, oturum, sanal zaman protokolü |
| settings.py | Parametre sözlüğü ve kaynak sınıfları |
| engine/ | C++ mekanik, güç, sensör, Arduino API ve kontrol döngüsü |
| web/ | Tarayıcı arayüzü, kod editörü, pist geometrisi ve grafikler |
| tracks/ | Düzenlenebilir örnek pistler |
| examples/ | Takip kodu ve açık çevrim denemeleri |
| tests/ | Kabul testleri, arayüz sınaması ve sabit pist verisi |

## Sorun giderme

- Derleme çıktısı görünmezse alt paneli düzen simgesinden açın. GNU C++ bulunamadı mesajında g++ sürümünü ve FLINE_CXX ayarını kontrol edin.
- Türkçe veya çok uzun yollarda eski MinGW araçları hata verirse kısa, yazılabilir bir klasör kullanın. ZIP içindeki .ino, .h ve .cpp dosyalarını UTF-8 olarak kaydedin.
- Çizgi kaybında sensör yüksekliğini, pin sırasını, çizgi rengini ve kalibrasyonu inceleyin. Yalnız başlangıçta sabit durarak yapılan QTR kalibrasyonu iki yüzeyi de göremez.
- Kullanıcı programı sonsuz bir hesap döngüsüne girerse saat ilerleyemez ve koşucu yanıt vermediği için kapatılır. Sürekli döngülerde zaman okuması, delay veya yield kullanın.
