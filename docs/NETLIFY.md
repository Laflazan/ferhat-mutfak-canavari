# Netlify üzerinden yayınlama
GitHub deposunu Netlify'a bağla ve üretim dalı olarak `main` seç. Base directory proje kökü olmalıdır (boş bırakılabilir). Kök dizindeki `netlify.toml` şu ayarları içerir:

| Ayar | Değer |
| --- | --- |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Node.js | `24.x` |
| npm | `11.21.3` |

`dist` Git'e eklenmez; Netlify her build sırasında çalışma dosyalarını kaynaklardan üretir. Build yalnızca Node.js'in yerleşik modüllerini ve bağımlılık dosyası kontrolünü kullanır. Test araçları ve özel çalışma dosyaları yayımlanan klasöre kopyalanmaz. Ayarların anlamı ve sürüm değişkenleri için [Netlify bağımlılık yönetimi](https://docs.netlify.com/build/configure-builds/manage-dependencies/) ve [dosyadan yapılandırma](https://docs.netlify.com/build/configure-builds/file-based-configuration/) belgelerine bakılabilir.

## Düzeltilen `npm error Invalid Version:` hatası
Eski `package-lock.json`, `@napi-rs/canvas` için 10 platform paketini `version`, `resolved` ve `integrity` alanları olmadan içeriyordu. `package.json` içindeki `1.2.0`, `1.2.1` ve `1.66.1` sürümleri geçerliydi. npm, eksik kilit kayıtlarını çözerken boş sürümü karşılaştırmaya çalışıp kurulum aşamasında duruyordu. Hata temiz Windows kurulumunda ve Node `24.24.0` / npm `11.21.3` kullanan Linux konteynerinde yeniden üretildi.

Kilit dosyası mevcut `node_modules` ve eski lockfile kullanılmadan, yalnızca sabit sürümlü `package.json` üzerinden resmi npm kayıt sunucusundan yeniden oluşturuldu. Windows, Linux ve diğer desteklenen Canvas platformlarının tamamında sürüm/indirme/bütünlük bilgileri artık bulunur. Paket sürümleri ve oyun dosyaları değiştirilmedi; Node/npm sürüm aralıkları açıkça belirtildi. Yeni bağımlılık kontrolü eksik kayıtların yeniden eklenmesini build/test sırasında reddeder.

İlk düzeltme dağıtımında Netlify'ın eski bağımlılık önbelleğini kullanmaması için son `main` commit'ini **Clear cache and deploy** seçeneğiyle yeniden dağıt. [Netlify önbellek yönergesi](https://docs.netlify.com/build/configure-builds/manage-dependencies/) bu seçeneği açıklar. Kurulum/build doğrulaması için:

```bash
npm install
npm ci
npm run build
npm test
npm run test:release
```

Yalnızca bu kurulum düzeltmesi için oyun önbellek sürümü artırılmadı; oynanan dosyalar aynı kaldı.

## Doğrulama sonuçları

| Ortam / işlem | Sonuç |
| --- | --- |
| Eski lockfile, Linux Node 24.24.0 / npm 11.21.3 | Aynı `Invalid Version:` hatası yeniden üretildi |
| Yeni lockfile, aynı Linux ortamında `npm install` ve `npm ci` | Başarılı |
| Linux `npm run build`, bağımlılık, varlık ve oyun mantığı testleri | Başarılı |
| Windows Node 24.13.0 / npm 11.6.2, `npm install`, `npm ci`, build | Başarılı |
| `npm test` | Başarılı: fare/dokunma, skor, combo, mola, Game Over, kayıt, mobil yerleşim ve offline |
| `npm run test:release` | Başarılı: debug kapalı, alt klasör, Game Over, kayıt, offline, eksik kaynak/JavaScript hatası yok |

Windows WebKit ortamında gerçek ses oynatma kontrolü önceden olduğu gibi atlanır; ses komutları ve susturma kontrol edilir. Chromium'da gerçek WAV oynatımı doğrulanır. Fiziksel telefon testi bu çalışmanın kapsamı dışındadır.

`game.js`, `catalog.js`, `index.html`, `style.css`, `sw.js`, manifest ve tüm görseller/sesler Git farkıyla kontrol edildi: değişiklik yok. Windows ve Linux yayın çıktılarındaki 47 çalışma dosyası da byte düzeyinde birebir aynıdır.
