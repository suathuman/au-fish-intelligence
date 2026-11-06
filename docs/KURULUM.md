# Bisszyt – Senin yapacakların (sıra önemli)

Kod tarafı hazır. Aşağıdaki adımlar hesap açmak ve anahtar girmek, yani yalnızca sen yapabilirsin.
Her adım bitince bana yaz; bir sonraki kod parçasını (Apple girişi, ödeme) ben bağlarım.

## 1. Topluluk ve hesaplar (Google ile giriş) – yaklaşık 20 dakika

Uygulama bunlar olmadan da çalışır: Topluluk sekmesi senin profilini gösterir, paylaşım kapalıdır.

### 1a. Cloudflare – ✅ 06.11.2026'da yapıldı
- D1 `bisszyt` → binding **`DB`**
- D1 `bisszyt-media` → binding **`MEDIA_DB`**: fotoğraflar burada; R2 gerekmiyor
- KV `bisszyt-cache` → binding **`KV`**
- Değişken `ADMIN_EMAILS` = `humansuat@gmail.com`
- Değişken `GOOGLE_CLIENT_ID` eklendi (1b).

Sınırlar ve büyüme:
- `bisszyt-media` ücretsiz planda en fazla 500 MB; fotoğraf başına en fazla 2 MB (Cloudflare D1 limitleri, 06.11.2026'da okundu).
- Dolmaya yakınsa R2 aç ve bucket'ı **`MEDIA`** olarak bağla; kod R2 bağlıysa onu kullanır. R2 ödeme bilgisi istiyor.

### 1b. Google Cloud – ✅ 06.11.2026'da yapıldı, senden 1 tık kaldı
- Hesap humansuat@gmail.com, proje "My First Project" (`elevated-web-502020-h7`).
- Google Auth Platform: uygulama adı Bisszyt, Extern, destek ve iletişim e-postası humansuat@gmail.com, ana sayfa ve gizlilik sayfası girildi. Google API Services User Data Policy senin onayınla kabul edildi.
- Web client "Bisszyt Web", JavaScript origin `https://au-fish-intelligence.pages.dev`.
- **Senin tıklaman gereken:** console.cloud.google.com → (humansuat hesabı, My First Project) → Google Auth Platform → **Zielgruppe → "App veröffentlichen" → Bestätigen**. Bu yapılmadan yalnızca "Testnutzer" listesindekiler Google ile girebilir. Sadece ad ve e-posta istendiği için Google incelemesi gerekmez.
- Kendi domainine geçince (örneğin bisszyt.ch) aynı client'a yeni origin ekle.
- Yanlışlıkla suatilepubgkeyfi@gmail.com hesabında boş bir "Bisszyt" projesi de oluştu; istersen silebilirsin.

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

## 4. Bildirimler (isimle) – ✅ hazır, senden adım yok

Mesajlar adla gelir, örneğin "Suat, morgen am besten gegen 07:00 Uhr: Egli — Gut (72)." ya da "Halbinsel Au: Sturmwarnung". İçerik:
- Fırtına veya tehlikeli rüzgâr uyarısı: önümüzdeki 12 saat için, en fazla 6 saatte bir.
- Saat 19:00'da ertesi günün en iyi zamanı.

Mesaj kullanıcının seçili yerine ve diline göre hazırlanır, hesap gerekmez. iPhone'da bildirimler, uygulama ana ekrana eklenmişse çalışır (iOS 16.4 ve sonrası).
- D1 `DB` bağlı. Anahtar (VAPID) ilk çağrıda otomatik üretilir.
- GitHub Actions "push" görevi her saat çalışır. GitHub'ın imzalı OIDC belgesiyle kimliğini kanıtlar; gizli anahtar gerekmez.
- Test: telefonda Ayarlar → Mitteilungen → Einschalten → Test. Sonra GitHub → Actions → push → Run workflow → "Send tomorrow summary now".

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
