# AU Fish – Senin yapacakların (sıra önemli)

Kod tarafı hazır. Aşağıdaki adımlar hesap açmak ve anahtar girmek, yani yalnızca sen yapabilirsin.
Her adım bitince bana yaz; bir sonraki kod parçasını (Apple girişi, ödeme) ben bağlarım.

## 1. Topluluk ve hesaplar (Google ile giriş) – yaklaşık 20 dakika

Uygulama bunlar olmadan da çalışır: Topluluk sekmesi senin profilini gösterir, paylaşım kapalıdır.

### 1a. Cloudflare (dash.cloudflare.com)
1. **Storage & Databases → D1 → Create** – ad: `aufish`.
2. **R2 → Create bucket** – ad: `aufish-media`. R2 ilk kullanımda ödeme bilgisi isteyebilir; ücretsiz kotası var.
3. **Workers & Pages → au-fish-intelligence → Settings → Bindings**
   - D1 database → değişken adı **`DB`** → `aufish`
   - R2 bucket → değişken adı **`MEDIA`** → `aufish-media`
4. **Settings → Variables and Secrets**
   - `GOOGLE_CLIENT_ID` = 1b'de alacağın Client ID
   - `ADMIN_EMAILS` = `humansuat@gmail.com` (mavi tik ve silme yetkisi bu e-postaya verilir)
5. **Deployments → son deploy → Retry deployment.** Tablolar ilk istekte kendiliğinden oluşur, ayrıca bir şey çalıştırman gerekmez.

### 1b. Google Cloud (console.cloud.google.com)
1. Yeni proje: `AU Fish`.
2. **APIs & Services → OAuth consent screen**
   - External
   - Uygulama adı AU Fish, destek e-postası
   - Privacy policy: `https://au-fish-intelligence.pages.dev/privacy.html`
3. **Credentials → Create credentials → OAuth client ID → Web application**
   - Authorized JavaScript origins: `https://au-fish-intelligence.pages.dev`
4. Çıkan **Client ID**'yi 1a-4'e yapıştır.

**Test:** Uygulamada Kayıt → Topluluk → **Avını paylaş** → Google ile giriş → fotoğraf → Paylaş.

## 2. Mağazalar

### 2a. Apple
- **Apple Developer Program** üyeliği: developer.apple.com/programs. Yıllık ücreti güncel olarak oradan kontrol et.
- Üyelikten sonra **App Store Small Business Program**'a başvur. Komisyon %15 olur; şart: yılda 1 milyon dolardan az Apple geliri.
- Bana Team ID'yi gönder. Şunları ben bağlarım:
  - Apple ile giriş (Apple kuralı 4.8: Google girişi varsa eşdeğer bir giriş daha gerekir)
  - Uygulamanın iOS paketi
  - Uygulama içi abonelik

### 2b. Google Play
- **Google Play Console** hesabı: play.google.com/console. Tek seferlik kayıt ücretini oradan kontrol et.
- Abonelikte servis ücreti ilk günden %15.

## 3. Ödeme

**Fiyatlar** (senin kararın):
- Yıllık **CHF 90**, yani ayda CHF 7.50
- Aylık **CHF 14.95**
- Herkese **7 gün ücretsiz**

**Stripe:** Tavsiye linkinden ve web sitesinden gelenler için. Mağaza komisyonu olmaz, yalnızca Stripe işlem ücreti kesilir.

**Mağaza:** App Store ve Google Play'de aynı abonelik uygulama içi satın almayla satılmak zorunda. Bu yüzden iki yol birlikte olacak.

**Uygulamada:** Ödeme ekranı (Ayarlar → AU Fish Pro) hazır ama kapalı. `src/lib/plans.ts` dosyasındaki `PAYWALL` ancak ödeme canlıya geçince `true` yapılır. Kimse ödeyemeden kilitlenmesin diye böyle bıraktım.

**İndirim gösterimi:** Yalnızca gerçek fiyatlarla yapılır.
- Yıllık plan, gerçekten satılan aylık planla karşılaştırılır: 12 × 14.95 = CHF 179.40 → **−%49**.
- Uydurma bir "eski fiyat" ya da her kullanıcıda yeniden başlayan sayaç kullanılmaz. SECO'nun bilgi notuna göre (PBV Madde 16) karşılaştırma fiyatı yalnızca gerçekten uygulanmış bir fiyat olabilir.
- Gerçek bir kampanya istersen bitiş tarihi herkes için aynı olmalı. Örnek: "31.01.2027'ye kadar kurucu fiyatı".

## 4. Bildirimler (isimle)

Şu an bildirim gönderilmiyor. iPhone'da web bildirimi, uygulama ana ekrana eklenmişse çalışır. Mağaza sürümüyle birlikte bildirimleri ben bağlarım:
- "Suat, yarın 07–09 Egli için en iyi pencere"
- Her bildirim için açma/kapama ayarı
