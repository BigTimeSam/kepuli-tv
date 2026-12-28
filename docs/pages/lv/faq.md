---
title: Jautājumi un atbildes | Kepuli-TV – IPTV atskaņotājs
description: Vai Kepuli-TV ir bez maksas? Vai tajā ir kanāli? Vai tas darbojas Android ierīcēs un iPhone tālrunī? Īsas atbildes par IPTV atskaņotāju Chrome, Firefox, Edge un Android.
alt: Kepuli-TV atskaņo tiešraides kanālu blakus kanālu sarakstam
---

# Jautājumi un atbildes

Īsas atbildes par Kepuli-TV, bezmaksas IPTV atskaņotāju pārlūkiem Chrome,
Firefox un Edge un Android ierīcēm, ar saiti uz lapu, kurā aprakstīti soļi.

## Vai Kepuli-TV ir bez maksas?

Jā. Tas ir bezmaksas un atvērtā pirmkoda, ar MIT licenci. Nav konta pie mums,
nav maksas versijas, un atskaņotājs mums neko nesūta.

## Vai Kepuli-TV ir kanāli?

Nē. Tas ir tikai atskaņotājs. Tajā nav ne kanālu, ne atskaņošanas sarakstu,
ne multivides, un tas neko neatskaņo, kamēr neesi pievienojis sava
sniedzēja kontu vai atskaņošanas sarakstu. Mēs nepārdodam, nepiedāvājam un
neiesakām IPTV abonementus.

## Kuros pārlūkos tas darbojas?

Datorā tas darbojas pārlūkā Google Chrome 116 vai jaunākā, Mozilla Firefox 130
vai jaunākā un Microsoft Edge, kā arī Firefox for Android 142 vai jaunākā un
iPhone tālrunī pārlūkā Orion. Skati [Chrome](/iptv-player-chrome/),
[Firefox](/iptv-player-firefox/), [Android](/iptv-player-android/) un
[iPhone](/iptv-player-iphone/).

## Vai Kepuli-TV ir saistīts ar kādu IPTV sniedzēju?

Nē, un arī ne ar kādu citu uzņēmumu: tas ir neatkarīgs projekts. Lieto to
tikai saturam, ko drīksti skatīties.

## Vai tas darbojas Android ierīcēs?

Jā. Android tālruņiem un planšetdatoriem Kepuli-TV ir atsevišķa lietotne, kas
tiek testēta pakalpojumā Google Play: testam var pievienoties trīs soļos, un
tie ir [Android lietotnes lapā](/iptv-app-android/). Tas darbojas arī pārlūkā
[Firefox for Android](/iptv-player-android/). Chrome for Android
paplašinājumus neinstalē.

## Vai tas darbojas Android TV un Google TV?

Jā, tā ir tā pati [Android lietotne](/iptv-app-android/), ko vada ar
tālvadības pulti. Testam pievienojies tālrunī vai datorā, bet lietotni instalē
no paša televizora Play veikala.

## Vai tas darbojas iPhone tālrunī?

Jā, pārlūkā Orion, kas operētājsistēmā iOS instalē Firefox papildinājumus.
Safari to nedara. Soļi ir [iPhone lapā](/iptv-player-iphone/). Drīzumā būs arī
atsevišķa lietotne iPhone un iPad ierīcēm.

## Kā pievienot M3U atskaņošanas sarakstu?

Ielīmē tā adresi pirmajā laukā vai izvēlies failu un nospied **Savienot**.
Skati [M3U atskaņošanas saraksti](/m3u-playlist-player/).

## Kā savienoties ar Xtream Codes?

Ielīmē sniedzēja atsūtīto adresi vai ievadi serveri, lietotājvārdu un
paroli. Skati [Xtream Codes](/xtream-codes-player/).

## Vai tas atbalsta Stalker portālus un MAC adreses?

Jā: vajadzīga portāla adrese un tavam abonementam reģistrētā MAC adrese.
Skati [Stalker portāli](/stalker-portal-player/).

## "Pakalpojuma sniedzēja serveris ir nepareizi iestatīts": ko tas nozīmē? {#https}

Tu ievadīji adresi, kas sākas ar `http://`, bet savienojums tika pārslēgts uz
`https://`, un tur serveris neatbild. Tavs lietotājvārds un parole nav cēlonis,
un kļūda nav Kepuli-TV.

**Piemērs.** Pakalpojuma sniedzējs tev iedod adresi
`http://tv.panel.example.com`. Serveris tur atbild, bet domēna iestatījumos
(DNS) ir HTTPS ieraksts, kas pārlūkiem liek izmantot HTTPS. Pārlūks paklausa un
atver `https://tv.panel.example.com`. Serverim nav šim nosaukumam derīga
sertifikāta, tāpēc savienojums pārtrūkst, pirms kaut kas ir ielādēts.

**Kāpēc citā atskaņotājā tas darbojas?** Daudzi atskaņotāji ierakstu nelasa un
izmanto adresi tādu, kādu tu to ievadīji. Pārlūks ierakstu ievēro, un
paplašinājums to nevar novērst. Kļūda var arī parādīties un pazust, jo pārlūks
ierakstu ne vienmēr saņem laikā.

**Ko tu vari darīt?**

- Palūdz pakalpojuma sniedzējam citu adresi. Daudziem to ir vairākas.
- Pasaki pakalpojuma sniedzējam: "Domēnam DNS ir HTTPS ieraksts, bet HTTPS
  serverī nedarbojas." Viņš var pievienot sertifikātu vai noņemt ierakstu.
- Nemaini iestatījumos protokolu uz HTTPS: tieši tas nedarbojas.

## Vai ir programmas ceļvedis (EPG)?

Jā, ar catch-up, raidījumu meklēšanu un atgādinājumiem. Skati
[programmas ceļvedi](/iptv-epg-guide/).

## Vai varu skatīties filmas un seriālus?

Jā. Filmām un seriāliem ir savas cilnes ar vākiem, sižetiem un atsākšanas
vietām, un MKV faili tiek atskaņoti cilnē. Skati
[MKV pārlūkā](/mkv-player-browser/).

## Vai vajadzīgs atsevišķs multivides atskaņotājs?

Nē. Viss tiek atskaņots pašā Kepuli-TV. Retajam failam, ko tas nespēj
atskaņot, atskaņotāja izvēlne nodod straumi VLC.

## Vai varu ierakstīt?

Jā: kanālu, ko skaties, vai ceļvedī ieplānotu raidījumu. Ierakstīšana ir
izslēgta, līdz to ieslēdz iestatījumos, un ieraksti ir tikai tavām
vajadzībām.

## Kur glabājas mans lietotājvārds un parole?

Paša atskaņotāja krātuvē tavā ierīcē. Citus tavus datorus tie sasniedz tikai
tad, ja ieslēdz sinhronizāciju un iekļauj paroles. Skati [privātuma
politiku](/privacy/).

## Kādās valodās tas runā?

Trīsdesmit, valodu maina iestatījumos.

## Kaut kas nedarbojas. Kur jautāt?

Lapā [Problēmu novēršana](/troubleshooting/) ir izskaidroti paziņojumi un
biežākie cēloņi. Ja tas nepalīdz, raksti uz
[contact@kepuli.tv](mailto:contact@kepuli.tv). Par kļūdu izveido [GitHub
pieteikumu](https://github.com/BigTimeSam/kepuli-tv/issues), norādot savu
pārlūku vai ierīci un soļus, bet savus pieteikšanās datus neraksti.
