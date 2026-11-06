# Bisszyt – Senin yapacakların (sıra önemli)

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
1. Yeni proje: `Bisszyt`.
2. **APIs & Services → OAuth consent screen**
   - External
   - Uygulama adı Bisszyt, destek e-postası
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

## 3. Ödeme (Stripe) – kod hazır, anahtarları sen gireceksin

Sunucu tarafında şunlar hazır ve yerelde test edildi: 7 günlük deneme, abonelik durumu, %15 tavsiye cüzdanı, iade olunca kazancın geri alınması ve cüzdanla sipariş.

1. **Stripe → Products:** "Bisszyt Pro" ürünü, iki fiyat:
   - **CHF 90 yıllık** (recurring yearly)
   - **CHF 14.95 aylık** (recurring monthly)
   - Fiyat ID'lerini kopyala (`price_…`).
2. **Stripe → Settings → Payment methods:** Kart, Apple Pay, Google Pay ve TWINT'i aç.
3. **Stripe → Developers → Webhooks → Add endpoint**
   - URL: `https://au-fish-intelligence.pages.dev/api/billing/webhook`
   - Olaylar: `checkout.session.completed`, `checkout.session.expired`, `invoice.paid`, `charge.refunded`, `charge.dispute.created`, `customer.subscription.updated`, `customer.subscription.deleted`
   - Signing secret'ı (`whsec_…`) kopyala.
4. **Stripe → Settings → Billing → Customer portal:** Aç. İptal butonu orada.
5. **Cloudflare → Pages → Variables and Secrets:**
   - `STRIPE_SECRET_KEY` (önce test anahtarı `sk_test_…`)
   - `STRIPE_WEBHOOK_SECRET`
   - `STRIPE_PRICE_YEARLY`
   - `STRIPE_PRICE_MONTHLY`
6. **Önce test modunda dene:** Ayarlar → Bisszyt Pro → "7 gün ücretsiz başla". Stripe'ın test kartıyla dene. Sonra canlı anahtarlara geç.
7. **Herkesi deneme ekranından geçirmek için:** `PAYWALL` = `on`. Bunu ancak ödeme canlıda çalışınca aç. Kapatmak için değeri sil.

**Deneme hatırlatması:** Uygulama "5. gün hatırlatırız" diyor. Stripe'ın deneme bitiş e-postası ayarını kontrol et (nicht verifiziert: ayarın tam adını ve gün sayısını görmedim). Bildirimle hatırlatmayı mağaza sürümüyle ben bağlayacağım.

**Davet linki:** `https://au-fish-intelligence.pages.dev/r/KOD`. Uygulamanın adı ve alan adı belli olunca linkler kendiliğinden o adresi kullanır. Bunun için Cloudflare'de `APP_URL` = yeni adres değişkenini ekle.

**Siparişler:**
- Cüzdanı yeten kişi sipariş verebilir (en az CHF 30).
- Siparişleri şimdilik `/api/admin/orders` adresinden yalnızca sen görürsün (giriş yapmış olarak). Yönetim ekranı sonra gelecek.
- Cüzdan yetmezse kalan tutar kartla ödenir (Stripe açıkken). Ödeme yapılmazsa sipariş iptal edilir ve cüzdandan ayrılan kısım geri yüklenir.
- Ayarlar'daki sipariş listesinde her siparişi "sipariş verildi", "gönderildi" ya da "iptal" olarak işaretleyebilirsin. İptalde cüzdan kısmı otomatik iade edilir.

**Hukuk:** Tavsiye sistemini (UWG Art. 3 Abs. 1 lit. r, Schneeball-/Pyramidensystem — nicht verifiziert, Fedlex'te güncel metni kontrol et) ve kullanım şartlarını (iade, garanti, cüzdan kuralları) yayından önce bir avukata kontrol ettir.

## 4. Bildirimler (isimle) – kod hazır, yaklaşık 5 dakika

Mesajlar adla gelir, örneğin "Suat, morgen am besten gegen 07:00 Uhr: Egli — Gut (72)." ya da "Halbinsel Au: Sturmwarnung". İçerik:
- Fırtına veya tehlikeli rüzgâr uyarısı: önümüzdeki 12 saat için, en fazla 6 saatte bir.
- Saat 19:00'da ertesi günün en iyi zamanı.

Mesaj kullanıcının seçili yerine ve diline göre hazırlanır, hesap gerekmez. iPhone'da bildirimler, uygulama ana ekrana eklenmişse çalışır (iOS 16.4 ve sonrası).

1. Cloudflare → Pages projesi → Settings → Variables: `PUSH_CRON_SECRET` = uzun rastgele bir metin. D1 bağlantısı (`DB`) 1a'da zaten yapılıyor. Anahtar (VAPID) ilk çağrıda otomatik üretilir ve D1'de saklanır.
2. GitHub → repo → Settings → Secrets and variables → Actions:
   - Secret `PUSH_CRON_SECRET`: Cloudflare'dekiyle aynı değer.
   - İstersen variable `APP_URL`: kendi domainin, örneğin https://bisszyt.ch.
3. Test: GitHub → Actions → "push" → Run workflow → "Send tomorrow summary now" kutusunu işaretle. Önce telefonda bildirimleri aç: Ayarlar → Mitteilungen.

## 5. E-posta ile giriş (sihirli bağlantı) – yaklaşık 10 dakika

Google'a ek olarak e-posta ile giriş: kullanıcı adresini yazar, 15 dakika geçerli tek kullanımlık bir bağlantı gelir. Sınırlar: aynı e-posta için 15 dakikada en fazla 3, aynı IP için saatte en fazla 10 istek.
1. resend.com'da hesap aç (ücretsiz plan ayda 3000 e-posta; güncel limiti sitede kontrol et).
2. Domainini (örneğin bisszyt.ch) ekle ve gösterilen DNS kayıtlarını gir.
3. Bir API key oluştur.
4. Cloudflare → Variables:
   - `RESEND_API_KEY` = key
   - `MAIL_FROM` = `Bisszyt <login@bisszyt.ch>`
   - `APP_URL` = uygulamanın adresi (bağlantı buna gider)
5. Aynı doğrulanmış e-postayla daha sonra Google ile giren kişi aynı hesaba bağlanır; iki ayrı hesap açılmaz.
