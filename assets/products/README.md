# Şeffaf ürün PNG'leri

32 mutfak ürünü `catalog-<grup>-<ürün>.png` adıyla saklanır. İlk dört grup sandalye, son dört grup masadır. Dosyalar katalog yazıları, kampanya etiketleri ve beyaz sayfa arka planı olmadan kullanılır.

Arka plan temizliği yerleşik ImageGen aracıyla yapıldı. Düzenleme istemleri ve kaynak eşlemeleri: [işlem kaydı](../../tools/product-cutout-prompts.json).

`sheets/` klasöründe sekiz tam şeffaf PNG atlası bulunur. `node tools/prepare-products.cjs`, bu atlasları alfa kanalını koruyarak 32 tekil ürüne ayırır ve `catalog.js` dosyasını günceller. Bu komut yeniden arka plan temizliği yapmaz.

Özgün katalog dosyaları üstteki `assets/` klasöründe korunur. Ferhat ve yanlış reyon görselleri zaten şeffaf PNG'dir ve değiştirilmemiştir. Ürün isimleri ve puanları `catalog.js` içinde korunur; oyunda görsellerin altında isim şeridi çizilmez.
