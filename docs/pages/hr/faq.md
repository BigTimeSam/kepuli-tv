---
title: Pitanja i odgovori | Kepuli-TV – IPTV reproduktor
description: Je li Kepuli-TV besplatan? Dolazi li s kanalima? Radi li na Androidu i iPhoneu? Kratki odgovori o IPTV reproduktoru (IPTV playeru) za Chrome, Firefox, Edge i Android.
alt: Kepuli-TV reproducira kanal uživo pokraj popisa kanala
---

# Pitanja i odgovori

Kratki odgovori o Kepuli-TV-u, besplatnom IPTV reproduktoru za Chrome,
Firefox, Edge i Android, s poveznicom na stranicu s koracima.

## Je li Kepuli-TV besplatan?

Da. Besplatan je i otvorenog koda, pod licencom MIT. Nema računa kod nas ni
plaćene verzije, a reproduktor nam ništa ne šalje.

## Dolazi li Kepuli-TV s kanalima?

Ne. To je samo reproduktor. Ne dolazi s kanalima, popisima za reprodukciju ni
medijskim sadržajem i ne reproducira ništa dok ne dodaš račun ili popis za
reprodukciju vlastitog pružatelja. Ne prodajemo, ne nudimo i ne preporučujemo
IPTV pretplate.

## U kojim preglednicima radi?

Na računalu u Google Chromeu 116 ili novijem, Mozilla Firefoxu 130 ili
novijem i Microsoft Edgeu, zatim u Firefoxu za Android 142 ili novijem te u
Orionu na iPhoneu. Vidi
[Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) i [iPhone](/iptv-player-iphone/).

## Je li Kepuli-TV povezan s nekim pružateljem IPTV-a?

Nije, a ni s bilo kojom drugom tvrtkom: to je neovisan projekt. Koristi ga
samo za sadržaj koji imaš pravo gledati.

## Radi li na Androidu?

Da. Kepuli-TV je zasebna aplikacija za Android telefone i tablete, na
testiranju na Google Playu: testiranju se pridružuješ u tri koraka, koji su na
[stranici aplikacije za Android](/iptv-app-android/). Radi i u
[Firefoxu za Android](/iptv-player-android/). Chrome za Android ne instalira
proširenja.

## Radi li na Android TV-u i Google TV-u?

Da, kao ista [aplikacija za Android](/iptv-app-android/), kojom upravljaš
daljinskim upravljačem. Testiranju se pridružuješ na telefonu ili računalu, a
aplikaciju instaliraš iz Trgovine Play na samom televizoru.

## Radi li na iPhoneu?

Da, u pregledniku Orion, koji na iOS-u instalira dodatke za Firefox. Safari
to ne može. Koraci su na [stranici za iPhone](/iptv-player-iphone/). Uskoro
stiže i zasebna aplikacija za iPhone i iPad.

## Kako dodati M3U popis za reprodukciju?

Zalijepi njegovu adresu u prvo polje ili odaberi datoteku pa pritisni
**Poveži**. Vidi [M3U popisi za reprodukciju](/m3u-playlist-player/).

## Kako se povezati s Xtream Codesom?

Zalijepi adresu koju ti je poslao pružatelj ili upiši poslužitelj, korisničko
ime i lozinku. Vidi [Xtream Codes](/xtream-codes-player/).

## Podržava li Stalker portale i MAC adrese?

Da: adresu portala i MAC adresu registriranu na tvoju vlastitu pretplatu.
Vidi [Stalker portali](/stalker-portal-player/).

## "Poslužitelj pružatelja usluge pogrešno je postavljen": što to znači? {#https}

Unesena adresa počinje s `http://`, ali veza je prebačena na `https://`, a
ondje poslužitelj ne odgovara. Korisničko ime i lozinka nisu uzrok i greška
nije u Kepuli-TV-u.

**Primjer.** Pružatelj ti daje adresu `http://tv.panel.example.com`.
Poslužitelj ondje odgovara, ali u postavkama domene (DNS) nalazi se HTTPS
zapis, koji preglednicima kaže da koriste HTTPS. Preglednik posluša i otvara
`https://tv.panel.example.com`. Poslužitelj za to ime nema valjan certifikat,
pa se veza prekida prije nego što se išta učita.

**Zašto radi u drugom playeru?** Mnogi playeri ne čitaju zapis i koriste adresu
onako kako je unesena. Preglednik slijedi zapis i proširenje to ne može
spriječiti. Greška se može i pojavljivati i nestajati, jer preglednik ne dobije
uvijek zapis na vrijeme.

**Što možeš učiniti?**

- Zatraži od pružatelja drugu adresu. Mnogi ih imaju više.
- Reci pružatelju: "Domena u DNS-u ima HTTPS zapis, ali HTTPS na poslužitelju
  ne radi." Može dodati certifikat ili ukloniti zapis.
- Ne mijenjaj protokol u postavkama na HTTPS: upravo on ne radi.

## Ima li TV vodič (EPG)?

Da, s catch-upom, pretragom emisija i podsjetnicima. Vidi
[TV vodič](/iptv-epg-guide/).

## Mogu li gledati filmove i serije?

Da. Filmovi i serije imaju vlastite kartice, s naslovnicama, radnjom i
mjestima nastavka, a MKV datoteke reproduciraju se u kartici preglednika.
Vidi [MKV u pregledniku](/mkv-player-browser/).

## Treba li mi zaseban medijski reproduktor?

Ne. Sve se reproducira u samom Kepuli-TV-u. Za rijetku datoteku koju ne može
reproducirati izbornik reproduktora predaje tok VLC-u.

## Mogu li snimati?

Da: kanal koji gledaš ili emisiju zakazanu iz vodiča. Snimanje je isključeno
dok ga ne uključiš u postavkama, a snimke su za vlastitu upotrebu.

## Gdje se čuvaju moje korisničko ime i lozinka?

U vlastitoj pohrani reproduktora na tvom uređaju. Do tvojih drugih računala
stižu samo ako uključiš sinkronizaciju i uključiš lozinke. Vidi
[pravila o privatnosti](/privacy/).

## Koje jezike govori?

Trideset, a mijenjaju se u postavkama.

## Nešto ne radi. Gdje pitati?

[Rješavanje problema](/troubleshooting/) prolazi kroz poruke i uobičajene
uzroke. Ako ne pomogne, piši na [contact@kepuli.tv](mailto:contact@kepuli.tv). Za grešku otvori [prijavu na GitHubu](https://github.com/BigTimeSam/kepuli-tv/issues)
i navedi preglednik ili uređaj i korake, a podatke za prijavu izostavi.
