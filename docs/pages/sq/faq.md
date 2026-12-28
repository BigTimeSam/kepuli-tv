---
title: Pyetje dhe përgjigje | Kepuli-TV – Luajtës IPTV
description: A është Kepuli-TV falas? A vjen me kanale? A punon në Android dhe në iPhone? Përgjigje të shkurtra për luajtësin IPTV për Chrome, Firefox, Edge dhe Android.
alt: Kepuli-TV duke luajtur një kanal drejtpërdrejt pranë listës së kanaleve
---

# Pyetje dhe përgjigje

Përgjigje të shkurtra për Kepuli-TV, luajtësin IPTV falas për Chrome, Firefox,
Edge dhe Android, me një lidhje te faqja ku gjenden hapat.

## A është Kepuli-TV falas?

Po. Është falas dhe me kod të hapur, nën licencën MIT. Nuk ka llogari te ne,
nuk ka version me pagesë, dhe luajtësi nuk na dërgon asgjë.

## A vjen Kepuli-TV me kanale?

Jo. Është vetëm një luajtës. Nuk vjen me kanale, lista apo materiale dhe
nuk luan asgjë derisa të shtosh një llogari ose një listë nga ofruesi yt.
Ne nuk shesim, nuk ofrojmë dhe nuk rekomandojmë abonime IPTV.

## Në cilët shfletues punon?

Në Google Chrome 116 ose më të ri, Mozilla Firefox 130 ose më të ri dhe
Microsoft Edge në kompjuter, në Firefox për Android 142 ose më të ri, dhe në
Orion në iPhone. Shih [Chrome](/iptv-player-chrome/),
[Firefox](/iptv-player-firefox/), [Android](/iptv-player-android/) dhe
[iPhone](/iptv-player-iphone/).

## A ka Kepuli-TV lidhje me ndonjë ofrues IPTV?

Jo, dhe as me ndonjë kompani tjetër: është një projekt i pavarur. Përdore
vetëm për përmbajtje që ke të drejtë ta shikosh.

## A punon në Android?

Po. Kepuli-TV është aplikacion më vete për telefona dhe tabletë Android, në
testim në Google Play: për t'u bashkuar me testimin duhen tre hapa, që gjenden
te [faqja e aplikacionit për Android](/iptv-app-android/). Punon edhe në
[Firefox për Android](/iptv-player-android/). Chrome për Android nuk instalon
shtesa.

## A punon në Android TV dhe Google TV?

Po, si i njëjti [aplikacion për Android](/iptv-app-android/), i përdorur me
telekomandë. Me testimin bashkohesh në një telefon ose kompjuter, dhe
aplikacionin e instalon nga Play Store i vetë televizorit.

## A punon në iPhone?

Po, në shfletuesin Orion, i cili instalon shtesat e Firefox-it në iOS. Safari
nuk e bën këtë. Hapat janë te [faqja për iPhone](/iptv-player-iphone/). Së
shpejti vjen edhe një aplikacion më vete për iPhone dhe iPad.

## Si ta shtoj një listë M3U?

Ngjit adresën e saj në fushën e parë, ose zgjidh skedarin, dhe shtyp
**Lidhu**. Shih [Listat M3U](/m3u-playlist-player/).

## Si të lidhem me Xtream Codes?

Ngjit adresën që të ka dërguar ofruesi, ose shkruaj serverin, emrin e
përdoruesit dhe fjalëkalimin. Shih [Xtream Codes](/xtream-codes-player/).

## A i mbështet portalet Stalker dhe adresat MAC?

Po: adresën e portalit dhe adresën MAC të regjistruar për abonimin tënd.
Shih [Portalet Stalker](/stalker-portal-player/).

## "Serveri i ofruesit është konfiguruar gabim": çfarë do të thotë? {#https}

Ke dhënë një adresë që fillon me `http://`, por lidhja u kalua në `https://`,
dhe atje serveri nuk përgjigjet. Emri i përdoruesit dhe fjalëkalimi nuk janë
shkaku dhe gabimi nuk është te Kepuli-TV.

**Një shembull.** Ofruesi të jep adresën `http://tv.panel.example.com`. Serveri
përgjigjet atje, por te cilësimet e domenit (DNS) ka një regjistrim HTTPS, që u
thotë shfletuesve të përdorin HTTPS. Shfletuesi bindet dhe hap
`https://tv.panel.example.com`. Serveri nuk ka certifikatë të vlefshme për atë
emër, ndaj lidhja ndërpritet para se të ngarkohet gjë.

**Pse punon në një lexues tjetër?** Shumë lexues nuk e lexojnë regjistrimin dhe
e përdorin adresën ashtu siç e ke dhënë. Shfletuesi e ndjek regjistrimin dhe
një shtesë nuk mund ta pengojë. Gabimi mund edhe të shfaqet e të zhduket, sepse
shfletuesi nuk e merr gjithmonë regjistrimin në kohë.

**Çfarë mund të bësh?**

- Kërkoji ofruesit një adresë tjetër. Shumë prej tyre kanë disa.
- Thuaji ofruesit: "Domeni ka një regjistrim HTTPS në DNS, por HTTPS nuk punon
  në server." Ai mund të shtojë një certifikatë ose ta heqë regjistrimin.
- Mos e ndrysho protokollin në HTTPS te cilësimet: pikërisht ai nuk punon.

## A ka udhëzues programesh (EPG)?

Po, me catch-up, kërkim programesh dhe kujtesa. Shih
[udhëzuesin e programeve](/iptv-epg-guide/).

## A mund të shoh filma dhe seriale?

Po. Filmat dhe serialet kanë skedat e tyre, me kopertina, përmbledhje dhe
pika vazhdimi, dhe skedarët MKV luhen në skedën e shfletuesit. Shih
[MKV në shfletues](/mkv-player-browser/).

## A më duhet një luajtës tjetër?

Jo. Gjithçka luhet në vetë Kepuli-TV. Për atë skedar të rrallë që nuk e luan
dot, menyja e luajtësit ia kalon transmetimin VLC-së.

## A mund të incizoj?

Po: kanalin që po shikon, ose një program të planifikuar nga udhëzuesi.
Incizimi është i fikur derisa ta ndezësh te cilësimet, dhe incizimet janë
për përdorimin tënd.

## Ku mbahen emri i përdoruesit dhe fjalëkalimi im?

Në hapësirën e ruajtjes së vetë luajtësit, në pajisjen tënde. Në kompjuterët e
tu të tjerë mbërrijnë vetëm nëse ndez sinkronizimin dhe përfshin fjalëkalimet.
Shih [politikën e privatësisë](/privacy/).

## Cilat gjuhë flet?

Tridhjetë, që ndërrohen te cilësimet.

## Diçka nuk punon. Ku të pyes?

[Zgjidhja e problemeve](/troubleshooting/) shpjegon mesazhet dhe shkaqet
e zakonshme. Nëse nuk ndihmon, shkruaj te [contact@kepuli.tv](mailto:contact@kepuli.tv). Për një gabim, hap një [çështje në GitHub](https://github.com/BigTimeSam/kepuli-tv/issues)
me shfletuesin ose pajisjen tënde dhe hapat, pa kredencialet e tua.
