---
title: Hibaelhárítás: kapcsolódási és lejátszási gondok | Kepuli-TV
description: Nem sikerül csatlakozni, nem indul egy csatorna, vagy akadozik a kép? Mit jelentenek a Kepuli-TV üzenetei, mi okozhatja őket, és mivel érdemes kezdeni.
alt: A Kepuli-TV élő csatornát játszik le a csatornalista mellett
---

# Hibaelhárítás

Mit jelentenek a Kepuli-TV üzenetei, mi szokta okozni őket, és mit érdemes
kipróbálni, a legvalószínűbbel kezdve. A legtöbb gond a címből, a böngésző
engedélyéből vagy a szolgáltató szerveréből ered.

## Nem sikerül csatlakozni: mit ellenőrizzek először?

1. **Illeszd be, ne gépeld.** Másold ki a teljes címet a szolgáltató
   üzenetéből, a `http`-tól a végéig. A Kepuli-TV ebből ismeri fel, milyen
   típusú kapcsolatról van szó.
2. **Engedélyezd a hozzáférést.** A böngésző megkérdezi, elérheti-e a
   Kepuli-TV a szolgáltatód szerverét. **Engedélyezés** nélkül semmi sem tölthető be.
3. **Kapcsold ki a VPN-t**, vagy kapcsold be, és próbáld újra. Egyes
   szolgáltatók elutasítják a VPN-es kapcsolatokat, mások csak bizonyos
   országokból működnek.
4. **Próbáld ki ugyanezeket az adatokat egy másik lejátszóban vagy eszközön.**
   Ha ott sem működnek, a hiba a fiókban vagy a szerveren van, és a
   szolgáltató tud segíteni.

## „A szerver nem válaszolt”

A szervert egyáltalán nem sikerült elérni. A szokásos okok:

- elgépelt cím vagy port, vagy `https` ott, ahol a szolgáltató `http`-t
  használ, vagy fordítva
- a böngésző nem kapott engedélyt a szerver elérésére: ezt az üzenet ilyenkor
  meg is írja, és a **Hozzáférés engedélyezése** az első gomb
- VPN, tűzfal, DNS-szűrő vagy az internetszolgáltatód blokkolja a szervert
- a szolgáltató szervere leállt: próbáld újra néhány perc múlva

## „A szerver nem fogadta el ezt a felhasználónevet és jelszót”

Másold ki újra a felhasználónevet és a jelszót a szolgáltató üzenetéből: a kis-
és nagybetűk számítanak, és a végén lévő szóköz könnyen átmásolódik. Ha
helyesek, kérdezd meg a szolgáltatót, aktív-e a fiók. A lejárt előfizetést a
lejátszó a dátumával együtt jelzi.

## „A szerver megtagadta a hozzáférést”

A szerver válaszolt, de semmit nem engedett át. Általában országos tiltás, VPN
vagy rövid időn belüli túl sok próbálkozás az oka. Próbáld VPN nélkül vagy egy
másik országon keresztül, várj néhány percet, és kérdezd meg a szolgáltatót,
melyik címet használd ott, ahol vagy.

Egyes szerverek csak az általuk ismert lejátszókat engedik be. Ha a szolgáltatód
meghatározott **User-Agent** használatát kéri, írd be a kapcsolat
beállításaiban, a **Speciális beállítások** alatt (az 1.22.0-s verziótól).

## „Ez a cím nem úgy válaszol, mint egy Xtream Codes szerver”

A cím elvisz valahová, de nem egy Xtream Codes szerverre. Ellenőrizd a szervert
és a portot. Ha a szolgáltatótól lejátszási lista címét kaptad, válaszd a
**Lejátszási lista címe (M3U)** lehetőséget, és illeszd be oda az egészet. Az
1.21.0-es verziótól az a fiók, amelynek szerverén csak lejátszási lista van,
magától azon keresztül csatlakozik. Lásd: [Xtream Codes](/xtream-codes-player/)
és [M3U lejátszási listák](/m3u-playlist-player/).

## „A cím nem adott vissza M3U lejátszási listát”

A szerver a lejátszási lista helyett weboldalt vagy hibaüzenetet küldött:
gyakran bejelentkezési oldalt, lejárt fiókról szóló értesítést, vagy a cím
csonka. Nyisd meg a címet egy böngészőlapon. A lejátszási lista fájlként
mentődik, vagy `#EXTM3U` kezdetű szövegként jelenik meg; ha oldalt látsz, másik
címet kell kérned a szolgáltatótól.

## A Stalker-portál nem csatlakozik

Ellenőrizd, hogy a portál címe az-e, amelyet a szolgáltató adott (gyakran
`/c/`-re végződik), és hogy a MAC-cím az-e, amelyet az előfizetésedhez
regisztráltak. Egy MAC-cím általában egyszerre egy eszközön működik. Lásd:
[Stalker portálok](/stalker-portal-player/).

## Milyen típusú kapcsolatom van?

- Egyetlen hosszú cím, benne `username=` és `password=`: illeszd be úgy, ahogy
  van.
- Külön szerver, felhasználónév és jelszó: **Szerver és belépési adatok
  (Xtream Codes)**.
- `.m3u` vagy `.m3u8` végű cím, vagy fájl: **Lejátszási lista címe (M3U)**.
- Portálcím és MAC-cím: **Stalker-portál (MAC-cím)**.

Ha egyik sincs meg, előbb előfizetésre vagy lejátszási listára van szükséged: a
Kepuli-TV csak lejátszó, csatornák nem járnak hozzá. Olyan szolgáltató, amely
csak saját alkalmazást vagy weboldalt kínál, nem adható hozzá.

## A listák betöltődnek, de egy csatorna nem indul

- **Próbálj ki egy másik csatornát.** Ha csak egy nem megy, valószínűleg a
  szolgáltatónál áll.
- **„Engedély szükséges”** azt jelenti, hogy az adás másik szerverről jön:
  válaszd a **Hozzáférés engedélyezése** lehetőséget, vagy a **Minden cím
  engedélyezése** gombot, ha a csatorna olyan szerverre küld tovább, amelyet a
  böngésző nem nevez meg.
- **Válts lejátszási módot** a kép alatt: **Automatikus** helyett **TS** vagy
  **HLS**.
- **Zárd be a többi eszközön.** Sok előfizetés egyszerre csak egy kapcsolatot
  enged.
- **„Jelenleg nincs adás”** azt jelenti, hogy a szolgáltató a csatorna helyett
  egy közleményt vagy rövid videót küldött, például mert a te országodban nem
  látható.

## A kép akadozik vagy megáll

Válassz kisebb képet a lejátszási mód mellett, ha a csatornának több mérete
van. Próbáld kábellel vagy a routerhez közelebb, a csatornát pedig csendesebb
időben: a szolgáltató szervere gyakran este a legterheltebb. Nézd meg a
böngésző beállításaiban, hogy be van-e kapcsolva a grafikus gyorsítás. A
beállításokban az **Adásstatisztika mutatása a képen** megmutatja a felbontást
és a bitrátát.

## A filmnek nincs hangja, vagy nem indul

A böngészők nem játszanak le minden formátumot. A Kepuli-TV maga csomagolja ki
az MKV-fájlokat, és dekódolja az AC-3, E-AC-3 és DTS hangot, de néhány fájl
meghaladja a képességeit: a kép alatti ☰ menü ezeket átadja a VLC-nek. Lásd:
[MKV a böngészőben](/mkv-player-browser/).

## A listák elavultak, vagy hiányzik valami

A **Beállítások › Fiók és adatok** részben nyisd meg a **Mentett adatok
kezelése** pontot, és válaszd a **Listák frissítése** lehetőséget. Az elrejtett
kategória rejtve marad, amíg újra meg nem jeleníted.

## Semmi nem segített

Írj a [contact@kepuli.tv](mailto:contact@kepuli.tv) címre, vagy nyiss egy
[GitHub-hibajegyet](https://github.com/BigTimeSam/kepuli-tv/issues). Írd meg a
böngészőt vagy eszközt, a Kepuli-TV verzióját, a kapcsolat típusát és a látott
üzenetet. A felhasználónevedet, a jelszavadat és az ezeket tartalmazó címeket
hagyd ki.
