---
title: Kérdések és válaszok | Kepuli-TV – IPTV-lejátszó
description: Ingyenes a Kepuli-TV? Járnak hozzá csatornák? Működik Androidon és iPhone-on? Rövid válaszok az IPTV-lejátszóról, amely Chrome-hoz, Firefoxhoz, Edge-hez és Androidra készült.
alt: A Kepuli-TV élő csatornát játszik le a csatornalista mellett
---

# Kérdések és válaszok

Rövid válaszok a Kepuli-TV-ről, a Chrome-hoz, Firefoxhoz, Edge-hez és
Androidra készült ingyenes IPTV-lejátszóról, hivatkozással arra az oldalra,
ahol a lépések vannak.

## Ingyenes a Kepuli-TV?

Igen. Ingyenes és nyílt forráskódú, MIT-licenc alatt. Nálunk nem kell fiókot
nyitni, nincs fizetős változat, és a lejátszó semmit sem küld nekünk.

## Járnak csatornák a Kepuli-TV-hez?

Nem. Ez csupán lejátszó. Nem járnak hozzá csatornák, lejátszási listák vagy
médiatartalmak, és semmit sem játszik le, amíg hozzá nem adsz egy fiókot
vagy lejátszási listát a saját szolgáltatódtól. Nem árulunk, nem nyújtunk és
nem ajánlunk IPTV-előfizetéseket.

## Milyen böngészőkben fut?

Számítógépen Google Chrome 116 vagy újabb, Mozilla Firefox 130 vagy újabb és
Microsoft Edge, emellett Firefox for Android 142 vagy újabb, iPhone-on pedig
az Orion. Lásd:
[Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) és [iPhone](/iptv-player-iphone/).

## Kapcsolatban áll a Kepuli-TV valamelyik IPTV-szolgáltatóval?

Nem, és más céggel sem: független projekt. Csak olyan tartalomhoz használd,
amelyet jogod van nézni.

## Működik Androidon?

Igen. A Kepuli-TV önálló alkalmazás androidos telefonra és táblagépre, és
tesztelés alatt áll a Google Playen: a teszthez három lépésben csatlakozhatsz,
ezek az [androidos alkalmazás oldalán](/iptv-app-android/) vannak. Fut az
[androidos Firefoxban](/iptv-player-android/) is. Az androidos Chrome nem
telepít bővítményeket.

## Működik Android TV-n és Google TV-n?

Igen, ugyanaz az [androidos alkalmazás](/iptv-app-android/) fut rajtuk,
távirányítóval kezelve. A teszthez telefonon vagy számítógépen csatlakozol, az
alkalmazást pedig a tévé saját Play Áruházából telepíted.

## Működik iPhone-on?

Igen, az Orion böngészőben, amely iOS-en telepíti a Firefox-kiegészítőket.
A Safari nem. A lépések az [iPhone-oldalon](/iptv-player-iphone/) vannak.
Hamarosan önálló alkalmazás is érkezik iPhone-ra és iPadre.

## Hogyan adok hozzá M3U lejátszási listát?

Illeszd be a címét az első mezőbe, vagy válaszd ki a fájlt, és nyomd meg a
**Csatlakozás** gombot. Lásd: [M3U lejátszási listák](/m3u-playlist-player/).

## Hogyan csatlakozom Xtream Codesszal?

Illeszd be a szolgáltatódtól kapott címet, vagy add meg a szervert, a
felhasználónevet és a jelszót. Lásd: [Xtream Codes](/xtream-codes-player/).

## Támogatja a Stalker portálokat és a MAC-címeket?

Igen: a portál címe és a saját előfizetésedhez regisztrált MAC-cím kell.
Lásd: [Stalker portálok](/stalker-portal-player/).

## "A szolgáltató szervere hibásan van beállítva": mit jelent ez? {#https}

`http://` kezdetű címet adtál meg, de a kapcsolat átváltott erre: `https://`,
és ott a szerver nem válaszol. Nem a felhasználóneved vagy a jelszavad az ok,
és a hiba nem a Kepuli-TV-ben van.

**Egy példa.** A szolgáltatód ezt a címet adja: `http://tv.panel.example.com`.
A szerver ott válaszol, de a tartomány beállításaiban (DNS) van egy
HTTPS-rekord, amely HTTPS használatára utasítja a böngészőket. A böngésző
engedelmeskedik, és ezt nyitja meg: `https://tv.panel.example.com`. A
szervernek nincs érvényes tanúsítványa ehhez a névhez, ezért a kapcsolat
megszakad, mielőtt bármi betöltődne.

**Miért működik egy másik lejátszóban?** Sok lejátszó nem olvassa a rekordot,
és úgy használja a címet, ahogy megadtad. A böngésző követi a rekordot, és ezt
egy bővítmény nem tudja megakadályozni. A hiba jöhet és mehet is, mert a
böngésző nem mindig kapja meg időben a rekordot.

**Mit tehetsz?**

- Kérj másik címet a szolgáltatótól. Sokuknak több is van.
- Írd meg a szolgáltatónak: "A tartománynak van HTTPS-rekordja a DNS-ben, de a
  HTTPS nem működik a szerveren." Hozzáadhat egy tanúsítványt, vagy törölheti a
  rekordot.
- Ne állítsd a protokollt HTTPS-re a beállításokban: éppen az nem működik.

## Van műsorfüzet (EPG)?

Igen, visszanézéssel, műsorkereséssel és emlékeztetőkkel. Lásd:
[a műsorfüzet](/iptv-epg-guide/).

## Nézhetek filmeket és sorozatokat?

Igen. A filmeknek és a sorozatoknak saját fülük van, borítókkal,
cselekményleírással és folytatási pontokkal, az MKV-fájlok pedig a lapon
játszhatók le. Lásd: [MKV a böngészőben](/mkv-player-browser/).

## Kell hozzá külön médialejátszó?

Nem. Minden magában a Kepuli-TV-ben játszódik le. Annál a ritka fájlnál,
amelyet nem tud lejátszani, a lejátszó menüje átadja az adatfolyamot a
VLC-nek.

## Tudok felvenni?

Igen: az éppen nézett csatornát vagy a műsorfüzetből ütemezett műsort. A
felvétel kikapcsolva marad, amíg a beállításokban be nem kapcsolod, és a
felvételek saját használatra szólnak.

## Hol tárolódik a felhasználónevem és a jelszavam?

A lejátszó saját tárolójában, az eszközödön. A többi számítógépedre csak
akkor jutnak el, ha bekapcsolod a szinkronizálást a jelszavakkal együtt.
Lásd az [adatvédelmi irányelveket](/privacy/).

## Milyen nyelveken tud?

Harmincon, a beállításokban váltható.

## Valami nem működik. Hol kérdezhetek?

A [Hibaelhárítás](/troubleshooting/) sorra veszi az üzeneteket és a szokásos
okokat. Ha nem segít, írj a [contact@kepuli.tv](mailto:contact@kepuli.tv) címre. Hiba esetén nyiss egy [GitHub-hibajegyet](https://github.com/BigTimeSam/kepuli-tv/issues),
írd meg a böngésződet vagy az eszközödet és a lépéseket, a belépési adataidat
pedig hagyd ki.
