Ferhat Abi vardiyaya ₺1.000 ile başlıyor. Havaya fırlayan mutfak mobilyalarını tek hareketle keserek satış yapıyorsun. Ama dikkat, mutfak sandalyesinin hemen arkasından bir ofis sandalyesi gelebilir. Her 20 saniyede tempo artıyor. Bakalım kasa sıfırlanmadan kaç lirayı göreceksin?
🎮 Nasıl oynanır?
Telefonda parmağını, bilgisayarda farenin sol tuşunu basılı tutarak imleci ürünün üzerinden geçir. Mutfak masalarını ve sandalyelerini hedefle. Diğer ürünleri bırak düşsünler.
Ürün	Kesersen	Kaçırırsan
Mutfak sandalyesi	+₺250 ile +₺1.000	−₺250
Mutfak masası	+₺500 ile +₺1.500	−₺250
Ofis sandalyesi	−₺750	₺0
Yatak	−₺1.000	₺0
Baza	−₺1.250	₺0
Üçlü satış bonusu kazanmak için doğru kesişler arasında 1,15 saniyeden az süre bırak. Seri boyunca her üçüncü satışta +₺500 kazanırsın. Bir mutfak ürününü kaçırırsan seri bozulur.
İlk hamlede bir baza kesmek vardiyayı bitirir. Bazen en iyi hamle parmağını ekrandan kaldırmaktır.

🏆 BYRMPŞA cirosu nasıl hesaplanır?
Ciro sıfıra düştüğünde vardiya sona erer. İstersen duraklatma menüsünden vardiyayı erken tamamlayabilirsin.
- Ciro o anda kasadaki puanını gösterir.
- BYRMPŞA CİRO bir önceki tamamlanmış vardiyada ulaştığın en yüksek tutardır.
- Rekor bugüne kadarki tüm vardiyalarının en yüksek tutarıdır.
Örneğin ₺8.500’e kadar çıkıp vardiyayı ₺0 ile kapatırsan sonraki hedefin ₺8.500 olur. Daha önce ₺12.000 gördüysen rekorun hâlâ ₺12.000’dir.

Skorlar tarayıcının localStorage alanında saklanır. Başka cihazlara aktarılmaz. Tüm tutarlar oyun puanıdır.
🚀 Bilgisayarda çalıştırma
Oyunu çalıştırmak için npm paketi gerekmez. Hızlıca denemek için index.html dosyasını tarayıcıda açabilirsin. Yerel sunucuyla çalıştırmak için Git ve Python 3 kurulu bir terminalde şu komutları kullan.
git clone https://github.com/Laflazan/ferhat-mutfak-canavari.git
cd ferhat-mutfak-canavari
python -m http.server 8000
Oyunu localhost üzerinde aç. Windows’ta Python komutu tanınmazsa py -m http.server 8000 komutunu dene. VS Code kullanıyorsan index.html dosyasını Live Server ile de açabilirsin.
📱 Netlify ve QR kod
Netlify’da GitHub deposunu içe aktar ve üretim dalı olarak `main` seç. Proje kökündeki `netlify.toml`, derleme komutunu `npm run build`, yayın dizinini `dist`, Node sürümünü `24.x` ve npm sürümünü `11.21.3` olarak ayarlar. Base directory proje kökü olmalı (boş bırakılabilir).

`npm error Invalid Version:` hatasının nedeni, düzeltilen kilit dosyası ve önbelleği temizleyerek yeniden dağıtım adımları [Netlify kurulum raporunda](./docs/NETLIFY.md) açıklanır.

Yayın tamamlandığında sitenin ana HTTPS adresini telefonda açıp bir vardiya oyna. QR kodu bu kalıcı adresle oluştur. Adres aynı kaldıkça oyunu güncellediğinde basılı QR kodu da çalışmaya devam eder.

Çevrimdışı kullanım için oyunu önce HTTPS veya localhost üzerinden aç ve oyun dosyalarının önbelleğe alınmasını bekle. Destekleyen mobil tarayıcılarda oyunu ana ekrana ekleyebilirsin.
🛠️ Kodda nereden başlamalı?
Değiştirmek istediğin bölüm	İlgili dosyalar
Ürünler ve satış değerleri	[catalog.js](./catalog.js)
Fırlatma fiziği, kesiş algılama, bonuslar ve skor kaydı	[game.js](./game.js)
Menü, oyun ekranı ve mobil yerleşim	[index.html](./index.html) ve [style.css](./style.css)
Ferhat ve ürün görselleri	[assets/](./assets/)
Ana ekran simgesi ve çevrimdışı önbellek	[manifest.webmanifest](./manifest.webmanifest) ve [sw.js](./sw.js)
Oyun mantığı ve tarayıcı testleri	[tests/logic.cjs](./tests/logic.cjs) ve [tests/smoke.cjs](./tests/smoke.cjs)
