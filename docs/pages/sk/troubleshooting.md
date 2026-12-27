---
title: Riešenie problémov: pripojenie a prehrávanie | Kepuli-TV
description: Pripojenie zlyháva, kanál sa neprehrá alebo sa obraz seká? Čo znamenajú hlásenia v Kepuli-TV, pravdepodobné príčiny a čo skúsiť ako prvé.
alt: Kepuli-TV prehráva živý kanál vedľa zoznamu kanálov
---

# Riešenie problémov

Čo znamenajú hlásenia v Kepuli-TV, čo ich zvyčajne spôsobuje a čo skúsiť,
od najpravdepodobnejšieho. Väčšina problémov vzniká pre adresu, povolenie
prehliadača alebo server poskytovateľa.

## Pripojenie zlyháva: čo skontrolovať ako prvé?

1. **Vlož, nepíš.** Skopíruj celú adresu zo správy od poskytovateľa,
   od `http` až po koniec. Kepuli-TV z nej zistí, o aký druh pripojenia ide.
2. **Povoľ prístup.** Prehliadač sa opýta, či sa Kepuli-TV smie pripojiť na
   server tvojho poskytovateľa. Bez voľby **Povoliť** sa nedá nič načítať.
3. **Vypni VPN**, alebo ju zapni, a skús to znova. Niektorí poskytovatelia
   odmietajú pripojenia cez VPN, u iných fungujú len z určitých krajín.
4. **Skús tie isté údaje v inom prehrávači alebo na inom zariadení.** Ak
   nefungujú ani tam, chyba je v účte alebo na serveri a pomôcť môže tvoj
   poskytovateľ.

## „Server neodpovedal“

K serveru sa vôbec nedalo dostať. Bežné príčiny:

- preklep v adrese alebo porte, prípadne `https` tam, kde poskytovateľ
  používa `http`, alebo naopak
- prehliadač nemá povolené pripojiť sa na server: hlásenie to potom povie a
  **Povoliť prístup** je prvé tlačidlo
- server blokuje VPN, firewall, DNS filter alebo tvoj poskytovateľ internetu
- server poskytovateľa má výpadok: skús to znova o pár minút

## „Server neprijal toto používateľské meno a heslo“

Skopíruj používateľské meno a heslo zo správy od poskytovateľa ešte raz:
záleží na veľkých a malých písmenách a ľahko sa skopíruje aj medzera na
konci. Ak sú správne, spýtaj sa poskytovateľa, či je účet aktívny. Pri
vypršanom predplatnom sa uvádza dátum, kedy skončilo.

## „Server odmietol prístup“

Server odpovedal, ale nič nepustil. Zvyčajne ide o blokovanie podľa krajiny,
VPN alebo priveľa pokusov za krátky čas. Skús to bez VPN alebo cez inú
krajinu, počkaj pár minút a spýtaj sa poskytovateľa, akú adresu použiť tam,
kde si.

Niektoré servery púšťajú len prehrávače, ktoré poznajú. Ak ti poskytovateľ
povie, že máš použiť určitý **User-Agent**, zapíš ho v nastaveniach pripojenia
pod **Rozšírené nastavenia** (od verzie 1.22.0).

## „Táto adresa neodpovedá ako server Xtream Codes“

Adresa niekam vedie, ale nie na server Xtream Codes. Skontroluj server a port.
Ak ti poskytovateľ dal adresu playlistu, vyber **Adresa playlistu (M3U)** a
vlož ju tam celú. Od verzie 1.21.0 sa nový účet, ktorého server má len
playlist, pripojí cez playlist sám. Pozri [Xtream Codes](/xtream-codes-player/)
a [Playlisty M3U](/m3u-playlist-player/).

## „Adresa nevrátila playlist M3U“

Server namiesto playlistu poslal webovú stránku alebo chybové hlásenie:
často prihlasovaciu stránku, oznam o vypršanom účte, alebo bola adresa
useknutá. Otvor adresu na karte prehliadača. Playlist sa uloží ako súbor
alebo sa zobrazí ako text, ktorý sa začína `#EXTM3U`; webová stránka znamená,
že od poskytovateľa potrebuješ inú adresu.

## Portál Stalker sa nepripojí

Skontroluj, že adresa portálu je tá, ktorú ti dal poskytovateľ, často sa
končí na `/c/`, a že adresa MAC je tá, ktorá je registrovaná k tvojmu
predplatnému. Jedna adresa MAC zvyčajne funguje naraz len na jednom
zariadení. Pozri [Portály Stalker](/stalker-portal-player/).

## Aký druh pripojenia mám?

- Jedna dlhá adresa, v ktorej je `username=` a `password=`: vlož ju tak, ako
  je.
- Zvlášť server, používateľské meno a heslo: **Server a prihlasovacie údaje
  (Xtream Codes)**.
- Adresa, ktorá sa končí na `.m3u` alebo `.m3u8`, alebo súbor:
  **Adresa playlistu (M3U)**.
- Adresa portálu a adresa MAC: **Portál Stalker (adresa MAC)**.

Ak nemáš nič z toho, najprv potrebuješ predplatné alebo playlist: Kepuli-TV je
iba prehrávač a nedodáva žiadne kanály. Poskytovateľa, ktorý ponúka len
vlastnú aplikáciu alebo web, pridať nemožno.

## Zoznamy sa načítajú, ale kanál sa neprehrá

- **Skús iný kanál.** Ak nejde iba jeden, pravdepodobne má výpadok u
  poskytovateľa.
- **„Je potrebné povolenie“** znamená, že stream prichádza z iného servera:
  vyber **Povoliť prístup**, alebo **Povoliť všetky adresy**, keď ťa kanál
  posiela na server, ktorého meno prehliadač neuvedie.
- **Zmeň režim prehrávania** pod obrazom z **Automaticky** na **TS** alebo
  **HLS**.
- **Zavri ostatné zariadenia.** Mnohé predplatné dovoľujú naraz len jedno
  pripojenie.
- **„Práve sa nevysiela“** znamená, že poskytovateľ namiesto kanála poslal
  oznam alebo klip, napríklad preto, že sa v tvojej krajine nevysiela.

## Obraz sa seká alebo zastavuje

Ak má kanál viac veľkostí obrazu, vyber vedľa režimu prehrávania menšiu. Skús
kábel alebo miesto bližšie k routeru a pusti kanál v pokojnejšom čase: server
poskytovateľa býva najvyťaženejší večer. V nastaveniach prehliadača skontroluj,
či je zapnutá grafická akcelerácia. Voľba
**Zobrazovať štatistiky streamu na obraze** v nastaveniach ukáže rozlíšenie
a dátový tok.

## Film nemá zvuk alebo sa neprehrá

Prehliadače neprehrajú každý formát. Kepuli-TV rozbaľuje súbory MKV a samo
dekóduje zvuk AC-3, E-AC-3 a DTS, no na niekoľko súborov nestačí: ponuka ☰ pod
obrazom ich odovzdá do VLC. Pozri
[MKV v prehliadači](/mkv-player-browser/).

## Zoznamy sú staré alebo niečo chýba

V časti **Nastavenia › Účet a dáta** otvor **Správa uložených dát** a vyber
**Obnoviť zoznamy**. Skrytá kategória ostane skrytá, kým ju znova nezobrazíš.

## Nič z tohto nepomohlo

Napíš na [contact@kepuli.tv](mailto:contact@kepuli.tv) alebo založ
[hlásenie na GitHube](https://github.com/BigTimeSam/kepuli-tv/issues). Uveď prehliadač alebo
zariadenie, verziu Kepuli-TV, druh pripojenia a hlásenie, ktoré sa zobrazilo.
Vynechaj používateľské meno, heslo a každú adresu, ktorá ich obsahuje.
