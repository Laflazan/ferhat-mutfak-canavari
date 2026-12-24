# Ferhat: Mutfak Canavarı — 2027

Ferhat Abi'ye özel mobil odaklı, özgün mobilya kesme arcade oyunu.

## Hemen oyna
ZIP'i VS Code'daki boş proje klasörüne çıkar. `index.html` dosyasını tarayıcıda aç.
Bilgisayarda fareyi basılı tutarak sürükle; telefonda parmağını sürükle.

Her sayfa açılışında önce 1 saniyelik **MADE BY MsF** logosu, ardından ana menü görünür. Vardiyadan menüye dönünce logo tekrarlanmaz. Başlat düğmesi Ferhat ve tüm ürün görselleri hazır olunca açılır; bağlantı hatasında yeniden deneme sunulur.

## Yerel sunucu (önerilen)
Node.js kuruluysa proje klasöründeki terminalde:
```bash
npm start
```
Oyun ve yerel sunucu npm paketi gerektirmez; oynamak için `npm install` çalıştırman gerekmez.
Tarayıcıdan http://localhost:8000 adresini aç. Sunucuyu durdurmak için terminalde `Ctrl+C` kullan.

Alternatif olarak Python ile:
```bash
python -m http.server 8000
```
Tarayıcıdan http://localhost:8000 adresini aç. Python kurulu değilse VS Code Live Server uzantısı da kullanılabilir. PWA/offline özelliği HTTPS veya localhost gerektirir; telefona ana ekrandan eklemek için oyunun HTTPS üzerinden barındırılması gerekir.

## Oyun
- Başlangıç: ₺1.000.
- Mutfak sandalyesi: +₺250–1.000; mutfak masası: +₺500–1.500.
- Ofis sandalyesi: −₺750, yatak: −₺1.000, baza: −₺1.250.
- Yeni yanlış ürünler: kanepe −₺1.000, berjer −₺750, gardırop −₺1.250, şifonyer −₺1.000. Toplam 7 yanlış ürün çeşidi vardır.
- Kaçan mutfak ürünü: −₺250. Kaçan yanlış ürün: ceza yok.
- Her doğru ürün **1 combo** sayılır. Üst üste **5, 10, 15… doğru kesişte** ana ekrandaki Ferhat görseli ve “Aferin! Böyle devam, bol satışlar!” konuşma balonu çıkar; ses açıksa tebrik sesi de çalar. İlk tebrik tam 5 doğru üründedir. Ürün beklerken seri kaybolmaz; yanlış ürün kesmek veya mutfak ürünü kaçırmak seriyi sıfırlar.
- Ek satış bonusu: 1,15 saniyeyi aşmadan art arda her 3 doğru kesiş +₺500 kazandırır. Bu hızlı bonusun süresi dolsa da Ferhat için sayılan doğru ürün serisi korunur.
- Tempo vardiyanın en yüksek cirosuna göre **yavaş yavaş** artar. İlk iki vardiyanın temposu korunur; **3. vardiyadan itibaren** ürünler daha sık gelir, daha hızlı uçar ve yanlış ürün olasılığı artar. Çift ürün dalgaları da bu aşamadan sonra kademeli açılır; üçlü dalgalar ileri zorlukta gelir. En yüksek zorluk hedefi ₺61.000'dir. Büyük bir skor artışında bile zorluk ilerlemesi saniyede en fazla %1,25 artar; başlangıçtan en sert tempoya geçiş en az 80 saniyeye yayılır. Geliş aralığı yaklaşık 1,05 saniyeden 0,30 saniyeye, uçuş hızı en fazla 1,65 katına, yanlış ürün olasılığı %20'den %43'e çıkar. Ekrandaki ürün sayısı 10 ile sınırlıdır. Ceza alındığında hız düşmez; yeni vardiya başlangıç hızına döner.
- Ciro sıfır olduğunda oyun biter. İstersen duraklatıp vardiyayı tamamla.
- BYRMPŞA CİRO, önceki tamamlanan vardiyanın ulaştığı **en yüksek** cirodur. Çünkü sıfırda biten vardiyanın bitiş cirosunu kaydetmek her seferinde 0 hedefi oluştururdu.
- REKOR, tüm vardiyaların en yüksek cirosudur. Skorlar aynı tarayıcının LocalStorage'ında saklanır. Sunucu/hesap veya internet şart değil.
- Gösterilen ciro değerleri kurgusal oyun puanlarıdır; gerçek fiyatlar değildir.
- Türkçe "Bol satışlar!" repliği cihazın yerleşik seslendirme motoruna bağlıdır. Sesi menüden kapatabilirsin.
- Combo tebrik sesi `assets/audio/ferhat-cheer.wav` dosyasıdır ve çevrimdışı da saklanır. Ses kapalıyken Ferhat ve konuşma balonu görünmeye devam eder. Mola tebrik süresini ve sesi durdurur. Gerçek Ferhat'ın sesi taklit edilmez.

## Dosyalar
- `index.html`: ekranlar
- `style.css`: mobil görünüm ve animasyonlar
- `catalog.js`: 32 ürün varyantı ve yanlış ürünler, oyun içi fiyatlar
- `game.js`: Canvas, fizik, parmak/fare, kesme, skor, combo, kayıt
- `assets/`: kullanıcının paylaştığı katalog kaynakları ve özgün karakter/eşya çizimleri
- `assets/products/`: 32 şeffaf, yazısız PNG ürün görseli; `sheets/` içinde ImageGen atlasları
- `assets/obstacles/`: dört yeni yanlış ürünün şeffaf PNG'leri ve ImageGen istemi
- `assets/audio/`: oyun içinde çalınan kısa tebrik WAV kaydı
- `manifest.webmanifest`, `sw.js`: PWA özellikleri
- `tools/serve.cjs`: Node.js ile bağımlılıksız yerel sunucu
- `tests/`: oyun mantığı ve gerçek tarayıcı kontrolleri

Yeni ürün eklemek veya fiyat değiştirmek için catalog.js'yi düzenle.

## Şeffaf ürün görselleri
Katalogların beyaz arka planları, ürün adı yazıları ve kampanya etiketleri yerleşik ImageGen aracıyla kaldırıldı. Oyun ve ana ekrandaki küçük ürünler `assets/products/` içindeki tekil PNG'leri kullanır. Ürünlerin altında beyaz kart veya isim şeridi çizilmez. Özgün katalog kaynakları, Ferhat, yılbaşı teması, ürün isimleri ve puanları korunur.

İstemler ve kaynak eşlemeleri `tools/product-cutout-prompts.json` içinde kayıtlıdır. `node tools/prepare-products.cjs`, hazırlanmış atlaslardan ürün PNG'lerini alfa kanalını koruyarak yeniden dışa aktarır. Yeni yanlış ürünlerin istemi `assets/obstacles/README.md` içindedir; `node tools/prepare-obstacles.cjs` atlası tekil PNG'lere ayırır. Oyun ve çevrimdışı önbellek sürümü **1.2.0**'dır.

## Kendi bilgisayarında Codex ile devam et
VS Code'a OpenAI tarafından yayımlanan `Codex – OpenAI's coding agent` uzantısını yükle ve ChatGPT hesabınla giriş yap. Proje klasörünü açık tutup Codex'e örneğin şunu yaz:

> Bu klasördeki Ferhat: Mutfak Canavarı oyununu geliştiriyoruz. README.md ve catalog.js dosyasını oku. Mevcut ürünleri, Ferhat çizimini ve BYRMPŞA CİRO mekanizmasını koru. Önce oyunu yerel olarak çalıştır ve mobil boyutta test et, sonra eksikleri düzelt.

## Geliştirme ve test
Test araçlarını kurup kontrolleri çalıştırmak için:
```bash
npm ci
npm test
```
Windows'ta kurulu Chrome veya Edge otomatik seçilir. Başka bir tarayıcı çalıştırıcısı için `CHROME_PATH` ortam değişkenini ayarlayabilirsin. Kurulu tarayıcı yoksa `npx playwright install chromium` kullan. Testler kendi geçici sunucusunu açar; açık oyunun skorlarına dokunmaz.

- `tests/logic.cjs`: 32 mutfak ve 7 yanlış ürün, balistik hareket ve dönme, kesme/parçalanma, hızlı bırakma, sağ fare tuşu, iptal edilen dokunuş ve ikinci parmak; 5/10/15 combo eşikleri, seri sıfırlama, ciroya bağlı zorluk, bütün ürün cezaları, mola, Game Over ve kayıtlar.
- `tests/assets.cjs`: 36 PNG'nin gerçek alfa şeffaflığı ve görünür ürün alanı; tebrik WAV dosyası; `test-results/transparent-products.png` ve `new-obstacles.png` önizlemeleri.
- `tests/smoke.cjs`: gerçek Chrome/Chromium içinde fare ve dokunma olayları; yardım, ses tercihi, skor, combo, Ferhat'ın 5/10/15 tebriki, sesin çalması/susturulması, dokunmayı engellemeyen katman, mola/devam, vardiya bitirme, yeniden oynama, BYRMPŞA/rekor; dikey/yatay ekran ve çevrimdışı oynama.
- `tests/five-cut.cjs`: test saatini dondurmadan beş gerçek fare kesişi; ilk dört üründe tebrik gelmemesi, beşinci üründe Ferhat'ın görünmesi ve dikey/yatay ekran görüntüleri.
- `tests/mobile.cjs`: Android/Chromium ve kuruluysa iPhone/WebKit profilleri; 1 saniyelik açılış, ses oynatma, arka plana geçişte mola, yön değiştirme, piksel yoğunluğu, çentik/alt çubuk güvenli alanları, çevrimdışı açılış, yavaş/başarısız görsel yüklemesi ve yeniden deneme. WebKit'i zorunlu çalıştırmak için `MOBILE_ENGINES=webkit` ortam değişkenini ayarla.
- Ekranlar: 320×568, 360×640, 390×844, 430×932, 568×320, 667×375, 844×390 ve 1280×800. Oyun sırasında yön değiştirme ve yüksek piksel yoğunluğu da kontrol edilir.
- Ekran görüntüleri ve tarayıcı raporu `test-results/` içine yazılır.

Ferhat karakteri, katalog görselleri, yılbaşı teması ve oyun kuralları korunmuştur. Kısa/yatay ekran yerleşimi, hızlı kesişin son noktası, sağ tuş kontrolü, kesişten hemen sonra dokunmatik mola, bozuk kayıt verileri ve PWA önbellek güncellemesi düzeltilmiştir. Gerçek fiziksel Android/iPhone testi ayrıca yapılmalıdır; otomatik dokunmatik kontroller tarayıcı emülasyonudur.

WebKit testi için Windows PowerShell'de bir kez:
```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path (Get-Location) 'test-results\browser-cache'
npx playwright install webkit
```

## Web/PWA yayın paketi
```bash
npm run build
npm run test:release
```
`dist/` yalnızca oyunun ihtiyaç duyduğu 47 çalışma dosyasını ve dosya listesini içerir (yaklaşık 10 MB). Debug erişimi `?test=1` dahil yayın sürümünden çıkarılır. Özgün katalog kaynakları, atlaslar, özel ses çalışma dosyaları, testler ve npm bağımlılıkları pakete alınmaz. `release/ferhat-mutfak-canavari-v1.2.0.zip` aynı klasörün dağıtım arşividir.

Statik HTTPS barındırmaya **dist klasörünün içindekileri** yükle; `index.html` giriş dosyasıdır. Kök dizin ve `/gift/` gibi alt klasörler desteklenir. Yayın dosyalarını birlikte güncelle; `index.html` ve `sw.js` için önbelleği yeniden doğrulayan bir ayar kullan. Bir sonraki sürümde `sw.js` içindeki CACHE sürümünü artır. Eski tarayıcı kaydı aynı alan adında korunur; başka alan adına taşınmaz.

`tests/release.cjs` doğrudan yayın dosyalarında debug erişiminin kapalı olmasını, manifest/ikonları, alt klasörden başlatmayı, ürün çizimini, mola/devamı, gerçek kaçırmalarla Game Over'ı, kayıtları ve çevrimdışı yeniden açılışı doğrular. Sonuçlar `test-results/release-audit.json` ve `mobile-report.json` dosyalarına yazılır. Mola ve Game Over sırasında Canvas döngüsü durur; yön değişiminde fizik ve dokunuş takibi yeni boyutlara uyarlanır.

Bu paket statik web/PWA yayını içindir. Gerçek HTTPS adresinde servis çalışanı/ana ekrana kurulum ve fiziksel Android/iPhone kontrolü bu yerel testlerin kapsamı dışındadır; son cihaz kontrolü yayının gerçek adresinde yapılmalıdır.

Ses dosyasının çözülmesi ve oynatma süresinin ilerlemesi Chromium'da doğrulanır. Bu bilgisayardaki Windows WebKit derlemesinde AudioContext bulunmadığı ve oyun dışındaki yalın WAV denemesi de gerçek sesi oynatmadığı için WebKit ses sonucu **doğrulanamadı** olarak raporlanır; iPhone tebrik sesi ayrıca kontrol edilmelidir. Playwright da medya desteğinin işletim sistemine göre değişebildiğini belirtir: [tarayıcı ve medya desteği](https://playwright.dev/docs/browsers#webkit).

`mutfak-canavari-v1.zip` yerel ilk sürüm arşividir ve Git deposuna dahil edilmez. Güncel prototip bu klasördeki dosyalardır; dağıtım paketi `npm run build` ile yeniden hazırlanabilir.
