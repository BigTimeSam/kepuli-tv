---
title: Řešení potíží s připojením a přehráváním | Kepuli-TV
description: Připojení se nezdaří, kanál se nepřehraje nebo se obraz seká? Co znamenají hlášky v Kepuli-TV, jejich pravděpodobné příčiny a co zkusit nejdřív.
alt: Kepuli-TV přehrává živý kanál vedle seznamu kanálů
---

# Řešení potíží

Co znamenají hlášky v Kepuli-TV, co je obvykle způsobuje a co zkusit, od
nejpravděpodobnějšího. Většina potíží pochází z adresy, z oprávnění
v prohlížeči nebo ze serveru poskytovatele.

## Připojení se nezdaří: co zkontrolovat nejdřív?

1. **Vkládej, nepřepisuj.** Zkopíruj celou adresu ze zprávy od poskytovatele,
   od `http` až do konce. Kepuli-TV z ní pozná, o jaký druh připojení jde.
2. **Povol přístup.** Prohlížeč se zeptá, jestli se Kepuli-TV smí spojit se
   serverem tvého poskytovatele. Bez **Povolit** se nic nenačte.
3. **Vypni VPN**, nebo ji zapni, a zkus to znovu. Někteří poskytovatelé
   připojení přes VPN odmítají, jiní fungují jen z některých zemí.
4. **Zkus stejné údaje v jiném přehrávači nebo na jiném zařízení.** Pokud
   nefungují ani tam, chyba je v účtu nebo na serveru a pomoct může tvůj
   poskytovatel.

## "Server neodpověděl"

K serveru se vůbec nepodařilo dostat. Obvyklé příčiny:

- překlep v adrese nebo portu, nebo `https` tam, kde poskytovatel používá
  `http`, či naopak
- prohlížeč nedostal povolení spojit se se serverem: hláška to pak říká
  a prvním tlačítkem je **Povolit přístup**
- server blokuje VPN, firewall, DNS filtr nebo tvůj poskytovatel internetu
- server poskytovatele má výpadek: zkus to znovu za pár minut

## "Server nepřijal toto uživatelské jméno a heslo"

Zkopíruj znovu uživatelské jméno a heslo ze zprávy od poskytovatele: na velkých
a malých písmenech záleží a mezera na konci se snadno zkopíruje s nimi. Pokud
jsou správně, zeptej se poskytovatele, jestli je účet aktivní. U předplatného,
které vypršelo, přehrávač uvede i datum.

## "Server odmítl přístup"

Server odpověděl, ale nic nepustil. Obvykle jde o blokování podle země, VPN nebo
příliš mnoho pokusů v krátké době. Zkus to bez VPN nebo přes jinou zemi, počkej
pár minut a zeptej se poskytovatele, jakou adresu použít tam, kde jsi.

Některé servery také pouštějí jen přehrávače, které znají. Pokud ti poskytovatel
řekne, že máš použít určitý **User-Agent**, zapiš ho v nastavení připojení pod
**Pokročilá nastavení** (od verze 1.22.0).

## "Tato adresa neodpovídá jako server Xtream Codes"

Adresa někam vede, ale ne na server Xtream Codes. Zkontroluj server a port.
Pokud ti poskytovatel dal adresu playlistu, zvol **Adresa playlistu (M3U)**
a vlož ji tam celou. Od verze 1.21.0 se nový účet, jehož server nabízí jen
playlist, připojí přes něj sám. Viz [Xtream Codes](/xtream-codes-player/)
a [playlisty M3U](/m3u-playlist-player/).

## "Adresa nevrátila playlist M3U"

Server místo playlistu poslal webovou stránku nebo chybovou hlášku: často
přihlašovací stránku, oznámení o vypršelém účtu nebo odpověď na useknutou
adresu. Otevři adresu na kartě prohlížeče. Playlist se uloží jako soubor nebo se
zobrazí jako text začínající `#EXTM3U`; stránka znamená, že od poskytovatele
potřebuješ jinou adresu.

## Portál Stalker se nepřipojí

Zkontroluj, že adresa portálu je ta, kterou ti dal poskytovatel (často končí na
`/c/`), a že adresa MAC je ta zaregistrovaná k tvému předplatnému. Jedna adresa
MAC obvykle funguje vždy jen na jednom zařízení. Viz
[portály Stalker](/stalker-portal-player/).

## Jaký druh připojení mám?

- Jedna dlouhá adresa, která obsahuje `username=` a `password=`: vlož ji tak,
  jak je.
- Server, uživatelské jméno a heslo zvlášť: **Server a přihlašovací údaje
  (Xtream Codes)**.
- Adresa končící na `.m3u` nebo `.m3u8`, nebo soubor: **Adresa playlistu
  (M3U)**.
- Adresa portálu a adresa MAC: **Portál Stalker (adresa MAC)**.

Pokud nemáš nic z toho, potřebuješ nejdřív předplatné nebo playlist: Kepuli-TV
je jen přehrávač a žádné kanály neobsahuje. Poskytovatele, který nabízí jen
vlastní aplikaci nebo web, přidat nelze.

## Seznamy se načtou, ale kanál se nepřehraje

- **Zkus jiný kanál.** Pokud nejde jen jeden, nejspíš má výpadek
  u poskytovatele.
- **"Je potřeba oprávnění"** znamená, že stream přichází z jiného serveru: zvol
  **Povolit přístup**, nebo **Povolit všechny adresy**, když tě kanál přesměruje
  na server, který prohlížeč neuvádí.
- **Změň režim přehrávání** pod obrazem z **Automaticky** na **TS** nebo
  **HLS**.
- **Zavři ostatní zařízení.** Mnoho předplatných dovoluje vždy jen jedno
  připojení.
- **"Právě se nevysílá"** znamená, že poskytovatel místo kanálu poslal oznámení
  nebo klip, například proto, že se kanál ve tvé zemi nevysílá.

## Obraz se seká nebo zastavuje

Zvol vedle režimu přehrávání menší obraz, pokud má kanál víc velikostí. Zkus
kabel nebo místo blíž k routeru a kanál v klidnější době: server poskytovatele
bývá nejvytíženější večer. V nastavení prohlížeče zkontroluj, že je zapnutá
hardwarová akcelerace. Volba **Zobrazovat statistiky streamu v obraze**
v nastavení ukáže rozlišení a datový tok.

## Film nemá zvuk nebo se nepřehraje

Prohlížeče neumějí přehrát každý formát. Kepuli-TV si soubory MKV rozbaluje
a zvuk AC-3, E-AC-3 a DTS dekóduje sám, ale na několik souborů nestačí: ty předá
nabídka ☰ pod obrazem do VLC. Viz [MKV v prohlížeči](/mkv-player-browser/).

## Seznamy jsou staré nebo v nich něco chybí

V **Nastavení › Účet a data** otevři **Správa uložených dat** a zvol **Obnovit
seznamy**. Kategorie, kterou jsi skryl, zůstane skrytá, dokud ji znovu
nezobrazíš.

## Nic z toho nepomohlo

Napiš na [contact@kepuli.tv](mailto:contact@kepuli.tv) nebo založ [hlášení na GitHubu](https://github.com/BigTimeSam/kepuli-tv/issues). Uveď svůj prohlížeč nebo
zařízení, verzi Kepuli-TV, druh připojení a hlášku, kterou vidíš. Vynech
uživatelské jméno, heslo i jakoukoli adresu, která je obsahuje.
