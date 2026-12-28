---
title: Otázky a odpovede | Kepuli-TV – IPTV prehrávač
description: Je Kepuli-TV zadarmo? Obsahuje kanály? Funguje na Androide a na iPhone? Krátke odpovede o IPTV prehrávači pre Chrome, Firefox, Edge a Android.
alt: Kepuli-TV prehráva živý kanál vedľa zoznamu kanálov
---

# Otázky a odpovede

Krátke odpovede o Kepuli-TV, bezplatnom IPTV prehrávači pre Chrome, Firefox,
Edge a Android, s odkazom na stránku, kde je postup.

## Je Kepuli-TV zadarmo?

Áno. Je zadarmo a s otvoreným kódom pod licenciou MIT. Nezakladáš si u nás
účet, platená verzia neexistuje a prehrávač nám nič neposiela.

## Obsahuje Kepuli-TV kanály?

Nie. Je to iba prehrávač. Neobsahuje žiadne kanály, playlisty ani médiá a
neprehrá nič, kým nepridáš účet alebo playlist od vlastného poskytovateľa.
Predplatné IPTV nepredávame, neposkytujeme ani neodporúčame.

## V ktorých prehliadačoch beží?

V Google Chrome 116 alebo novšom, Mozilla Firefox 130 alebo novšom a Microsoft
Edge na počítači, vo Firefoxe pre Android 142 alebo novšom a v Orione na
iPhone. Pozri [Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) a [iPhone](/iptv-player-iphone/).

## Je Kepuli-TV spojený s nejakým poskytovateľom IPTV?

Nie, ani so žiadnou inou spoločnosťou: je to nezávislý projekt. Používaj ho
len na obsah, ktorý smieš sledovať.

## Funguje na Androide?

Áno. Kepuli-TV je samostatná aplikácia pre telefóny a tablety s Androidom, v
testovaní na Google Play: k testovaniu sa pridáš v troch krokoch, ktoré
nájdeš na [stránke aplikácie pre Android](/iptv-app-android/). Beží aj vo
[Firefoxe pre Android](/iptv-player-android/). Chrome pre Android rozšírenia
neinštaluje.

## Funguje na Android TV a Google TV?

Áno, ako tá istá [aplikácia pre Android](/iptv-app-android/), ovládaná
diaľkovým ovládačom. K testovaniu sa pridáš na telefóne alebo počítači a
aplikáciu nainštaluješ z Obchodu Play priamo na televízore.

## Funguje na iPhone?

Áno, v prehliadači Orion, ktorý na iOS inštaluje doplnky pre Firefox. Safari
to nevie. Postup je na [stránke o iPhone](/iptv-player-iphone/). Samostatnú
aplikáciu pre iPhone a iPad pripravujeme.

## Ako pridám playlist M3U?

Vlož jeho adresu do prvého poľa alebo vyber súbor a stlač **Pripojiť**.
Pozri [Playlisty M3U](/m3u-playlist-player/).

## Ako sa pripojím cez Xtream Codes?

Vlož adresu, ktorú ti poslal poskytovateľ, alebo zadaj server,
používateľské meno a heslo. Pozri [Xtream Codes](/xtream-codes-player/).

## Podporuje portály Stalker a adresy MAC?

Áno: adresu portálu a adresu MAC registrovanú k tvojmu vlastnému
predplatnému. Pozri [Portály Stalker](/stalker-portal-player/).

## "Server poskytovateľa je nesprávne nastavený": čo to znamená? {#https}

Zadaná adresa sa začína na `http://`, ale pripojenie sa preplo na `https://` a
tam server neodpovedá. Používateľské meno a heslo nie sú príčinou a chyba nie
je v Kepuli-TV.

**Príklad.** Poskytovateľ ti dá adresu `http://tv.panel.example.com`. Server na
nej odpovedá, ale v nastaveniach domény (DNS) je záznam HTTPS, ktorý
prehliadačom hovorí, aby použili HTTPS. Prehliadač poslúchne a otvorí
`https://tv.panel.example.com`. Server nemá pre toto meno platný certifikát,
takže sa pripojenie preruší skôr, než sa čokoľvek načíta.

**Prečo to v inom prehrávači funguje?** Mnoho prehrávačov záznam nečíta a
použije adresu tak, ako je zadaná. Prehliadač sa záznamom riadi a rozšírenie
tomu nemôže zabrániť. Chyba sa môže aj objavovať a miznúť, pretože prehliadač
nedostane záznam vždy včas.

**Čo môžeš urobiť?**

- Požiadaj poskytovateľa o inú adresu. Mnohí ich majú niekoľko.
- Napíš poskytovateľovi: "Doména má v DNS záznam HTTPS, ale HTTPS na serveri
  nefunguje." Môže pridať certifikát alebo záznam odstrániť.
- Nemeň v nastaveniach protokol na HTTPS: práve ten nefunguje.

## Má programového sprievodcu (EPG)?

Áno, s catch-upom, hľadaním relácií a pripomienkami. Pozri
[programového sprievodcu](/iptv-epg-guide/).

## Môžem pozerať filmy a seriály?

Áno. Filmy a seriály majú vlastné karty s obalmi, dejom a miestom, kde si
skončil, a súbory MKV sa prehrajú priamo na karte. Pozri
[MKV v prehliadači](/mkv-player-browser/).

## Potrebujem samostatný prehrávač médií?

Nie. Všetko sa prehráva priamo v Kepuli-TV. Výnimočný súbor, ktorý neprehrá,
odovzdá ponuka prehrávača do VLC.

## Môžem nahrávať?

Áno: kanál, ktorý sleduješ, alebo reláciu naplánovanú zo sprievodcu.
Nahrávanie je vypnuté, kým ho nezapneš v nastaveniach, a záznamy sú pre
tvoju vlastnú potrebu.

## Kde sú uložené moje používateľské meno a heslo?

Vo vlastnom úložisku prehrávača na tvojom zariadení. Na tvoje ďalšie
počítače sa dostanú, len ak zapneš synchronizáciu a zahrnieš heslá. Pozri
[zásady ochrany súkromia](/privacy/).

## Akými jazykmi hovorí?

Tridsiatimi, prepínajú sa v nastaveniach.

## Niečo nefunguje. Kde sa mám spýtať?

[Riešenie problémov](/troubleshooting/) prechádza hlásenia a bežné
príčiny. Ak nepomôže, napíš na [contact@kepuli.tv](mailto:contact@kepuli.tv). Pri chybe založ [hlásenie na GitHube](https://github.com/BigTimeSam/kepuli-tv/issues),
uveď prehliadač alebo zariadenie a kroky a vynechaj prihlasovacie údaje.
