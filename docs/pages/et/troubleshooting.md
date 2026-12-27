---
title: Veaotsing: ühenduse ja taasesituse probleemid | Kepuli-TV
description: Ühendamine ebaõnnestub, kanal ei mängi või pilt hangub? Mida iga Kepuli-TV teade tähendab, mis on tõenäolised põhjused ja mida esmalt proovida.
alt: Kepuli-TV esitab otsekanalit kanaliloendi kõrval
---

# Veaotsing

Mida Kepuli-TV teated tähendavad, mis neid tavaliselt põhjustab ja mida
proovida, kõige tõenäolisem eespool. Enamik probleeme tuleneb aadressist,
brauseri loast või pakkuja serverist.

## Ühendamine ebaõnnestub: mida kõigepealt kontrollida?

1. **Kleebi, ära trüki.** Kopeeri pakkuja sõnumist kogu aadress, `http`-st
   lõpuni. Selle põhjal saab Kepuli-TV aru, mis tüüpi ühendusega on tegu.
2. **Luba juurdepääs.** Brauser küsib, kas Kepuli-TV tohib sinu pakkuja
   serveriga ühendust võtta. Ilma valikuta **Luba** ei saa midagi laadida.
3. **Lülita VPN välja** või sisse ja proovi uuesti. Mõni pakkuja keeldub VPN-i
   kaudu tulevatest ühendustest, mõni toimib ainult teatud riikidest.
4. **Proovi samu andmeid teises mängijas või teises seadmes.** Kui need ei toimi
   ka seal, on viga kontos või serveris ja aidata saab sinu pakkuja.

## „Server ei vastanud“

Serveriga ei saadud üldse ühendust. Tavalised põhjused:

- valesti trükitud aadress või port või `https` seal, kus pakkuja kasutab
  `http`-d, või vastupidi
- brauseril pole lubatud serveriga ühendust võtta: teade ütleb siis seda ja
  **Luba juurdepääs** on esimene nupp
- VPN, tulemüür, DNS-filter või sinu internetiteenuse pakkuja blokeerib serveri
- pakkuja server on maas: proovi mõne minuti pärast uuesti

## „Server ei võtnud seda kasutajanime ja parooli vastu“

Kopeeri kasutajanimi ja parool pakkuja sõnumist uuesti: suur- ja väiketähed on
olulised ning lõpus olev tühik satub kergesti kaasa. Kui need on õiged, küsi
pakkujalt, kas konto on aktiivne. Aegunud tellimuse puhul öeldakse selle
kuupäev.

## „Server keelas juurdepääsu“

Server vastas, kuid ei lasknud midagi läbi. Tavaliselt on tegu riigipõhise
blokeeringu, VPN-i või liiga paljude katsetega lühikese aja jooksul. Proovi
ilma VPN-ita või mõne teise riigi kaudu, oota mõni minut ja küsi pakkujalt,
millist aadressi sinu asukohas kasutada.

Mõni server laseb läbi ainult neid mängijaid, mida ta tunneb. Kui teenusepakkuja
ütleb, et kasutada tuleb kindlat **User-Agenti**, kirjuta see ühenduse seadetes
jaotisse **Täpsemad seaded** (alates versioonist 1.22.0).

## „See aadress ei vasta nagu Xtream Codes server“

Aadress viib kuhugi, kuid mitte Xtream Codes serverisse. Kontrolli serverit ja
porti. Kui pakkuja andis sulle esitusloendi aadressi, vali **Esitusloendi
aadress (M3U)** ja kleebi see tervikuna sinna. Alates versioonist 1.21.0
ühendatakse uus konto, mille serveris on ainult esitusloend, automaatselt selle
kaudu. Vaata [Xtream Codes](/xtream-codes-player/) ja
[M3U-esitusloendid](/m3u-playlist-player/).

## „Aadressilt ei tulnud M3U esitusloendit“

Server saatis esitusloendi asemel veebilehe või veateate: sageli
sisselogimislehe, teate aegunud konto kohta või vastuse poolikule aadressile.
Ava aadress brauseri kaardil. Esitusloend salvestatakse failina või näidatakse
tekstina, mis algab märgendiga `#EXTM3U`; kui näed veebilehte, vajad pakkujalt
teist aadressi.

## Stalkeri portaal ei ühendu

Kontrolli, et portaali aadress on pakkuja antud aadress, mis lõpeb sageli
`/c/`-ga, ja et MAC-aadress on see, mis on sinu tellimusele registreeritud. Üks
MAC-aadress töötab tavaliselt korraga ühes seadmes. Vaata
[Stalkeri portaalid](/stalker-portal-player/).

## Mis tüüpi ühendus mul on?

- Üks pikk aadress, milles on `username=` ja `password=`: kleebi see muutmata
  kujul.
- Server, kasutajanimi ja parool eraldi: **Server ja kasutajaandmed (Xtream
  Codes)**.
- Aadress, mis lõpeb `.m3u` või `.m3u8`-ga, või fail: **Esitusloendi aadress
  (M3U)**.
- Portaali aadress ja MAC-aadress: **Stalker-portaal (MAC-aadress)**.

Kui sul pole ühtegi neist, on kõigepealt vaja tellimust või esitusloendit:
Kepuli-TV on ainult mängija ja kanaleid sellega kaasas ei ole. Pakkujat, kellel
on üksnes oma rakendus või veebisait, ei saa lisada.

## Loendid laaditakse, kuid kanal ei mängi

- **Proovi teist kanalit.** Kui ebaõnnestub ainult üks, on see tõenäoliselt
  pakkuja juures maas.
- **„Vaja on luba“** tähendab, et voog tuleb teisest serverist: vali **Luba
  juurdepääs** või **Luba kõik aadressid**, kui kanal suunab sind serverisse,
  mida brauser ei nimeta.
- **Muuda taasesituse režiimi** pildi all valikult **Automaatne** valikule
  **TS** või **HLS**.
- **Sulge teised seadmed.** Paljud tellimused lubavad korraga üht ühendust.
- **„Praegu saadet ei ole“** tähendab, et pakkuja saatis kanali asemel teate või
  klipi, näiteks seetõttu, et kanalit sinu riigis ei näidata.

## Pilt hangub või jääb seisma

Kui kanalil on mitu suurust, vali taasesituse režiimi kõrvalt väiksem pilt.
Proovi kaabliühendust või ruuterile lähemat kohta ning kanalit vaiksemal ajal:
pakkuja server on sageli kõige koormatum õhtuti. Kontrolli brauseri seadetes,
et graafikakiirendus on sisse lülitatud. Seadete valik **Näita pildil voo
statistikat** näitab eraldusvõimet ja bitikiirust.

## Filmil pole heli või see ei mängi

Brauserid ei esita kõiki vorminguid. Kepuli-TV pakib MKV-failid lahti ning
dekodeerib ise AC-3, E-AC-3 ja DTS heli, kuid mõni fail käib talle üle jõu:
pildi all olev menüü ☰ annab need edasi VLC-le. Vaata
[MKV brauseris](/mkv-player-browser/).

## Loendid on vananenud või midagi on puudu

Ava jaotises **Seaded › Konto ja andmed** valik **Salvestatud andmete haldus**
ja vali **Värskenda loendid**. Sinu peidetud kategooria jääb peidetuks, kuni
selle taas nähtavale tood.

## Miski siin ei aidanud

Kirjuta aadressil [contact@kepuli.tv](mailto:contact@kepuli.tv) või ava
[GitHubis teade](https://github.com/BigTimeSam/kepuli-tv/issues). Ütle meile oma
brauser või seade, Kepuli-TV versioon, ühenduse tüüp ja teade, mida nägid. Jäta
välja kasutajanimi, parool ja kõik aadressid, milles need sisalduvad.
