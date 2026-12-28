---
title: Küsimused ja vastused | Kepuli-TV – IPTV-mängija
description: Kas Kepuli-TV on tasuta? Kas sellega tulevad kaasa kanalid? Kas see töötab Androidis ja iPhone'is? Lühikesed vastused Chrome'i, Firefoxi, Edge'i ja Androidi IPTV-mängija kohta.
alt: Kepuli-TV esitab otsekanalit kanaliloendi kõrval
---

# Küsimused ja vastused

Lühikesed vastused Kepuli-TV, Chrome'i, Firefoxi, Edge'i ja Androidi tasuta
IPTV-mängija kohta, koos lingiga lehele, kus sammud kirjas on.

## Kas Kepuli-TV on tasuta?

Jah. See on tasuta ja avatud lähtekoodiga, MIT-litsentsi all. Meie juures
kontot ei ole, tasulist versiooni ei ole ja mängija ei saada meile midagi.

## Kas Kepuli-TV-ga tulevad kaasa kanalid?

Ei. See on ainult mängija. Sellega ei tule kaasa kanaleid, esitusloendeid
ega meediat ning see ei esita midagi enne, kui lisad oma pakkuja konto või
esitusloendi. Me ei müü, paku ega soovita IPTV-tellimusi.

## Millistes brauserites see töötab?

Arvutis Google Chrome 116 või uuem, Mozilla Firefox 130 või uuem ja
Microsoft Edge, Androidis Firefox Androidile 142 või uuem ning iPhone'is
Orion. Vaata
[Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) ja [iPhone](/iptv-player-iphone/).

## Kas Kepuli-TV on seotud mõne IPTV-teenusepakkujaga?

Ei, ega ka ühegi muu ettevõttega: see on sõltumatu projekt. Kasuta seda
ainult sisu jaoks, mida sul on õigus vaadata.

## Kas see töötab Androidis?

Jah. Kepuli-TV on omaette rakendus Androidi telefonidele ja
tahvelarvutitele, praegu Google Plays testimisel: testiga liitumiseks on kolm
sammu, mis on kirjas [Androidi rakenduse lehel](/iptv-app-android/). See
töötab ka [Androidi Firefoxis](/iptv-player-android/). Androidi Chrome
laiendusi ei paigalda.

## Kas see töötab Android TV-s ja Google TV-s?

Jah, sama [Androidi rakendusena](/iptv-app-android/), mida juhitakse
kaugjuhtimispuldiga. Testiga liitud telefonis või arvutis ning rakenduse
paigaldad teleri enda Play poest.

## Kas see töötab iPhone'is?

Jah, Orioni brauseris, kuhu saab iOS-is paigaldada Firefoxi lisasid.
Safarisse ei saa. Sammud on [iPhone'i lehel](/iptv-player-iphone/).
Tulekul on ka omaette rakendus iPhone'ile ja iPadile.

## Kuidas lisada M3U-esitusloend?

Kleebi selle aadress esimesele väljale või vali fail ja vajuta
**Ühenda**. Vaata [M3U-esitusloendid](/m3u-playlist-player/).

## Kuidas ühendada Xtream Codesiga?

Kleebi pakkuja saadetud aadress või sisesta server, kasutajanimi ja
parool. Vaata [Xtream Codes](/xtream-codes-player/).

## Kas see toetab Stalkeri portaale ja MAC-aadresse?

Jah: portaali aadress ja sinu enda tellimusele registreeritud MAC-aadress.
Vaata [Stalkeri portaalid](/stalker-portal-player/).

## "Teenusepakkuja server on valesti seadistatud": mida see tähendab? {#https}

Sisestasid aadressi, mille alguses on `http://`, kuid ühendus lülitati kujule
`https://` ja seal server ei vasta. Põhjus ei ole sinu kasutajanimes ega
paroolis ja viga ei ole Kepuli-TV-s.

**Näide.** Teenusepakkuja annab sulle aadressi `http://tv.panel.example.com`.
Server vastab seal, kuid domeeni seadetes (DNS) on HTTPS-kirje, mis käsib
brauseritel kasutada HTTPS-i. Brauser kuuletub ja avab aadressi
`https://tv.panel.example.com`. Serveril ei ole selle nime jaoks kehtivat
sertifikaati, seega ühendus katkeb enne, kui midagi laaditud saab.

**Miks see teises mängijas töötab?** Paljud mängijad seda kirjet ei loe ja
kasutavad aadressi nii, nagu sa selle sisestasid. Brauser järgib kirjet ja
laiendus ei saa seda takistada. Viga võib ka tulla ja minna, sest brauser ei
saa kirjet alati õigel ajal kätte.

**Mida saad teha?**

- Küsi teenusepakkujalt teist aadressi. Paljudel on neid mitu.
- Ütle teenusepakkujale: "Domeenil on DNS-is HTTPS-kirje, kuid HTTPS serveris
  ei tööta." Ta saab lisada sertifikaadi või kirje eemaldada.
- Ära muuda seadetes protokolli HTTPS-iks: just see ei tööta.

## Kas saatekava (EPG) on olemas?

Jah, koos järelvaatamise, saadete otsingu ja meeldetuletustega. Vaata
[saatekava](/iptv-epg-guide/).

## Kas saan vaadata filme ja sarju?

Jah. Filmidel ja sarjadel on oma vahekaardid kaante, sisukirjelduste ja
jätkamiskohtadega ning MKV-failid mängivad brauseri kaardil. Vaata
[MKV brauseris](/mkv-player-browser/).

## Kas mul on vaja eraldi meediamängijat?

Ei. Kõik mängib Kepuli-TV-s endas. Harva ette tuleva faili, mida see
esitada ei oska, annab mängija menüü üle VLC-le.

## Kas saan salvestada?

Jah: kanalit, mida vaatad, või saatekavast plaanitud saadet. Salvestamine
on välja lülitatud, kuni selle seadetes sisse lülitad, ja salvestised on
enda tarbeks.

## Kus hoitakse minu kasutajanime ja parooli?

Sinu seadmes mängija enda salvestusruumis. Sinu teistesse arvutitesse
jõuavad need ainult siis, kui lülitad sisse sünkroonimise ja kaasad
paroolid. Vaata [privaatsuspoliitikat](/privacy/).

## Mis keeli see räägib?

Kolmekümmet, keelt saab vahetada seadetes.

## Miski ei tööta. Kust abi küsida?

[Veaotsing](/troubleshooting/) käib läbi teated ja tavalised põhjused. Kui
sellest abi pole, kirjuta aadressil
[contact@kepuli.tv](mailto:contact@kepuli.tv). Vea korral ava
[GitHubis teade](https://github.com/BigTimeSam/kepuli-tv/issues), kirjuta oma
brauser või seade ja sammud ning jäta kasutajaandmed välja.
