---
title: Sorun giderme: bağlantı ve oynatma sorunları | Kepuli-TV
description: Bağlantı kurulamıyor, bir kanal oynamıyor ya da görüntü takılıyor mu? Kepuli-TV mesajlarının anlamı, olası nedenler ve önce ne denemen gerektiği.
alt: Kepuli-TV, kanal listesinin yanında canlı bir kanal oynatıyor
---

# Sorun giderme

Kepuli-TV’deki mesajların ne anlama geldiği, genellikle neyden kaynaklandığı ve
ne denemen gerektiği; en olası olan önce. Sorunların çoğu adresten, tarayıcının
izninden ya da sağlayıcının sunucusundan kaynaklanır.

## Bağlantı başarısız: önce neye bakayım?

1. **Yazma, yapıştır.** Adresin tamamını sağlayıcının mesajından, `http`’den
   sonuna kadar kopyala. Kepuli-TV bağlantının hangi türden olduğunu buradan
   anlar.
2. **Erişime izin ver.** Tarayıcı, Kepuli-TV’nin sağlayıcının sunucusuna
   ulaşıp ulaşamayacağını sorar. **İzin ver** demeden hiçbir şey yüklenemez.
3. **VPN’i kapat** ya da aç ve yeniden dene. Bazı sağlayıcılar VPN üzerinden
   bağlantıları reddeder, bazıları yalnızca belirli ülkelerden çalışır.
4. **Aynı bilgileri başka bir oynatıcıda ya da cihazda dene.** Orada da
   çalışmıyorsa sorun hesapta ya da sunucudadır ve sağlayıcın yardımcı olabilir.

## “Sunucu yanıt vermedi”

Sunucuya hiç ulaşılamadı. Sık rastlanan nedenler:

- adres ya da bağlantı noktası yanlış yazılmış, ya da sağlayıcı `http`
  kullanırken `https` yazılmış (veya tersi)
- tarayıcının sunucuya ulaşmasına izin verilmemiş: mesaj bu durumda bunu
  söyler ve ilk düğme **Erişime izin ver** olur
- VPN, güvenlik duvarı, DNS filtresi ya da internet sağlayıcın sunucuyu
  engelliyor
- sağlayıcının sunucusu kapalı: birkaç dakika sonra yeniden dene

## “Sunucu bu kullanıcı adını ve parolayı kabul etmedi”

Kullanıcı adını ve parolayı sağlayıcının mesajından yeniden kopyala: büyük ve
küçük harf fark eder, sondaki bir boşluk da kolayca birlikte kopyalanır. Bunlar
doğruysa sağlayıcına hesabın etkin olup olmadığını sor. Süresi dolmuş bir
abonelik tarihiyle birlikte bildirilir.

## “Sunucu erişimi reddetti”

Sunucu yanıt verdi ama hiçbir şeye geçit vermedi. Genellikle ülkeye göre
engelleme, VPN ya da kısa sürede çok fazla deneme söz konusudur. VPN’siz ya da
başka bir ülke üzerinden dene, birkaç dakika bekle ve sağlayıcına bulunduğun
yerden hangi adresi kullanman gerektiğini sor.

Bazı sunucular yalnızca tanıdıkları oynatıcılara izin verir. Sağlayıcın belirli
bir **User-Agent** kullanmanı söylüyorsa onu bağlantı ayarlarında **Gelişmiş
ayarlar** altına yaz (1.22.0 sürümünden itibaren).

## “Bu adres bir Xtream Codes sunucusu gibi yanıt vermiyor”

Adres bir yere çıkıyor ama bir Xtream Codes sunucusuna değil. Sunucuyu ve
bağlantı noktasını kontrol et. Sağlayıcın sana bir oynatma listesi adresi
verdiyse **Oynatma listesi adresi (M3U)** seçeneğini seç ve adresin tamamını
oraya yapıştır. 1.21.0 sürümünden itibaren, sunucusunda yalnızca oynatma
listesi bulunan yeni bir hesap kendiliğinden onun üzerinden bağlanır. Bkz.
[Xtream Codes](/xtream-codes-player/) ve
[M3U oynatma listeleri](/m3u-playlist-player/).

## “Adres bir M3U oynatma listesi döndürmedi”

Sunucu oynatma listesi yerine bir web sayfası ya da hata mesajı gönderdi: çoğu
zaman bir giriş sayfası, süresi dolmuş hesap bildirimi ya da yarım kalmış bir
adres. Adresi bir tarayıcı sekmesinde aç. Oynatma listesi dosya olarak
kaydedilir ya da `#EXTM3U` ile başlayan bir metin olarak görünür; bir sayfa
görüyorsan sağlayıcından başka bir adres almalısın.

## Stalker portalı bağlanmıyor

Portal adresinin, sağlayıcının verdiği adres olduğunu (çoğu zaman `/c/` ile
biter) ve MAC adresinin aboneliğine kayıtlı adres olduğunu kontrol et. Bir MAC
adresi genellikle aynı anda tek bir cihazda çalışır. Bkz.
[Stalker portalları](/stalker-portal-player/).

## Bende hangi tür bağlantı var?

- İçinde `username=` ve `password=` geçen tek bir uzun adres: olduğu gibi
  yapıştır.
- Sunucu, kullanıcı adı ve parola ayrı ayrı: **Sunucu ve giriş bilgileri
  (Xtream Codes)**.
- `.m3u` ya da `.m3u8` ile biten bir adres veya bir dosya: **Oynatma listesi
  adresi (M3U)**.
- Portal adresi ve MAC adresi: **Stalker portalı (MAC adresi)**.

Bunların hiçbiri sende yoksa önce bir aboneliğe ya da oynatma listesine
ihtiyacın var: Kepuli-TV yalnızca bir oynatıcıdır ve yanında kanal gelmez.
Yalnızca kendi uygulaması ya da web sitesi olan bir hizmet eklenemez.

## Listeler yükleniyor ama bir kanal oynamıyor

- **Başka bir kanal dene.** Yalnızca biri çalışmıyorsa büyük olasılıkla
  sağlayıcıda kapalıdır.
- **“İzin gerekli”**, yayının başka bir sunucudan geldiği anlamına gelir:
  **Erişime izin ver**’i seç; kanal seni tarayıcının adını vermediği bir
  sunucuya yönlendiriyorsa **Tüm adreslere izin ver**’i seç.
- Görüntünün altındaki **oynatma modunu** **Otomatik** yerine **TS** ya da
  **HLS** yap.
- **Diğer cihazları kapat.** Birçok abonelik aynı anda tek bağlantıya izin
  verir.
- **“Şu anda yayın yok”**, sağlayıcının kanal yerine bir duyuru ya da kısa
  video gönderdiği anlamına gelir; örneğin kanal ülkende gösterilmiyor olabilir.

## Görüntü takılıyor ya da duruyor

Kanalın birden çok boyutu varsa oynatma modunun yanından daha küçük bir görüntü
seç. Ağ kablosu kullanmayı ya da yönlendiriciye daha yakın bir yeri ve kanalı
daha sakin bir saatte dene: sağlayıcının sunucusu çoğu zaman akşamları en yoğun
olur. Tarayıcının ayarlarında donanım hızlandırmanın açık olduğuna bak.
Ayarlardaki **Yayın istatistiklerini görüntü üzerinde göster** seçeneği
çözünürlüğü ve bit hızını gösterir.

## Bir filmin sesi yok ya da film oynamıyor

Tarayıcılar her biçimi oynatmaz. Kepuli-TV MKV dosyalarını kendisi açar, AC-3,
E-AC-3 ve DTS sesini de kendisi çözer, ama birkaç dosya bunun ötesindedir:
görüntünün altındaki ☰ menüsü onları VLC’ye devreder. Bkz.
[Tarayıcıda MKV](/mkv-player-browser/).

## Listeler eski ya da bir şeyler eksik

**Ayarlar › Hesap ve veriler** altında **Saklanan verileri yönet**’i aç ve
**Listeleri yenile**’yi seç. Gizlediğin bir kategori, yeniden gösterene kadar
gizli kalır.

## Bunların hiçbiri işe yaramadı

[contact@kepuli.tv](mailto:contact@kepuli.tv) adresine yaz ya da bir
[GitHub kaydı](https://github.com/BigTimeSam/kepuli-tv/issues) aç. Tarayıcını
ya da cihazını, Kepuli-TV’nin sürümünü, bağlantı türünü ve gördüğün mesajı yaz.
Kullanıcı adını, parolanı ve bunları içeren adresleri yazma.
