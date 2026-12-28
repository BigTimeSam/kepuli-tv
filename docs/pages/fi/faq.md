---
title: Kysymyksiä ja vastauksia | Kepuli-TV – IPTV-soitin
description: Onko Kepuli-TV ilmainen? Tuleeko sen mukana kanavia? Toimiiko se Androidissa ja iPhonessa? Lyhyet vastaukset IPTV-soittimesta Chromeen, Firefoxiin, Edgeen ja Androidiin.
alt: Kepuli-TV toistaa suoraa kanavaa kanavalistan vieressä
---

# Kysymyksiä ja vastauksia

Lyhyitä vastauksia Kepuli-TV:stä, ilmaisesta IPTV-soittimesta Chromeen,
Firefoxiin, Edgeen ja Androidiin, sekä linkki sivulle, jolla vaiheet neuvotaan.

## Onko Kepuli-TV ilmainen?

On. Se on ilmainen ja avointa lähdekoodia MIT-lisenssillä. Meille ei luoda
tiliä, maksullista versiota ei ole, eikä soitin lähetä meille mitään.

## Tuleeko Kepuli-TV:n mukana kanavia?

Ei. Se on pelkkä soitin. Sen mukana ei tule kanavia, soittolistoja eikä
mediaa, eikä se toista mitään ennen kuin lisäät oman palveluntarjoajasi
tilin tai soittolistan. Emme myy, tarjoa emmekä suosittele IPTV-tilauksia.

## Missä selaimissa se toimii?

Tietokoneella Google Chromessa 116 tai uudemmassa, Mozilla Firefoxissa 130 tai
uudemmassa ja Microsoft Edgessä, Androidissa Firefox for Androidissa 142 tai uudemmassa ja
iPhonessa Orionissa. Katso
[Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) ja [iPhone](/iptv-player-iphone/).

## Onko Kepuli-TV:llä yhteyttä johonkin IPTV-palveluntarjoajaan?

Ei, eikä mihinkään muuhunkaan yritykseen: se on itsenäinen projekti. Käytä sitä vain sisältöön,
jonka katsomiseen sinulla on oikeus.

## Toimiiko se Androidissa?

Toimii. Kepuli-TV:llä on oma sovellus Android-puhelimille ja -tableteille, ja
se on testattavana Google Playssa: testiin liitytään kolmessa vaiheessa, jotka
ovat [Android-sovelluksen sivulla](/iptv-app-android/). Soitin toimii myös
[Androidin Firefoxissa](/iptv-player-android/). Androidin Chromeen ei voi
asentaa laajennuksia.

## Toimiiko se Android TV:ssä ja Google TV:ssä?

Toimii, samana [Android-sovelluksena](/iptv-app-android/), jota ohjataan
kaukosäätimellä. Liity testiin puhelimella tai tietokoneella ja asenna
sovellus television omasta Play Kaupasta.

## Toimiiko se iPhonessa?

Toimii, Orion-selaimessa, johon voi iOS:ssä asentaa Firefoxin lisäosia.
Safariin ei voi. Vaiheet ovat [iPhone-sivulla](/iptv-player-iphone/). Oma sovellus
iPhonelle ja iPadille on tulossa.

## Miten lisään M3U-soittolistan?

Liitä sen osoite ensimmäiseen kenttään tai valitse tiedosto ja paina
**Yhdistä**. Katso [M3U-soittolistat](/m3u-playlist-player/).

## Miten yhdistän Xtream Codesilla?

Liitä palveluntarjoajasi lähettämä osoite tai syötä palvelin, käyttäjätunnus
ja salasana. Katso [Xtream Codes](/xtream-codes-player/).

## Tukeeko se Stalker-portaaleja ja MAC-osoitteita?

Tukee: tarvitset portaalin osoitteen ja omaan tilaukseesi rekisteröidyn
MAC-osoitteen. Katso [Stalker-portaalit](/stalker-portal-player/).

## "Palveluntarjoajan palvelin on määritetty väärin": mitä se tarkoittaa? {#https}

Annoit osoitteen, jonka alussa on `http://`, mutta yhteys vaihdettiin muotoon
`https://`, eikä palvelin vastaa siinä. Syy ei ole käyttäjätunnuksessasi tai
salasanassasi, eikä vika ole Kepuli-TV:ssä.

**Esimerkki.** Palveluntarjoajasi antaa osoitteen
`http://tv.panel.example.com`. Palvelin vastaa siinä, mutta verkkotunnuksen
asetuksissa (DNS) on HTTPS-tietue, joka käskee selaimia käyttämään HTTPS:ää.
Selain tottelee ja avaa osoitteen `https://tv.panel.example.com`. Palvelimella
ei ole tälle nimelle voimassa olevaa varmennetta, joten yhteys katkeaa ennen
kuin mitään ehtii latautua.

**Miksi se toimii toisessa soittimessa?** Moni soitin ei lue tietuetta, vaan
käyttää osoitetta sellaisena kuin annoit sen. Selain noudattaa tietuetta, eikä
laajennus voi estää sitä. Vika voi myös tulla ja mennä, koska selain ei aina
saa tietuetta ajoissa.

**Mitä voit tehdä?**

- Pyydä palveluntarjoajalta toinen osoite. Monella niitä on useita.
- Kerro palveluntarjoajalle: "Verkkotunnuksella on DNS:ssä HTTPS-tietue, mutta
  HTTPS ei toimi palvelimella." He voivat lisätä varmenteen tai poistaa
  tietueen.
- Älä vaihda asetuksista protokollaksi HTTPS:ää: juuri se ei toimi.

## Onko siinä ohjelmaopas (EPG)?

On, ja lisäksi jälkikatselu, ohjelmahaku ja muistutukset. Katso
[ohjelmaopas](/iptv-epg-guide/).

## Voinko katsoa elokuvia ja sarjoja?

Voit. Elokuvilla ja sarjoilla on omat välilehtensä kansineen,
juonikuvauksineen ja jatkokohtineen, ja MKV-tiedostot toistuvat
välilehdessä. Katso [MKV selaimessa](/mkv-player-browser/).

## Tarvitsenko erillisen mediasoittimen?

Et. Kaikki toistuu Kepuli-TV:ssä itsessään. Jos se ei poikkeuksellisesti pysty toistamaan jotain tiedostoa, soittimen valikosta voi luovuttaa virran
VLC:lle.

## Voinko tallentaa?

Voit: katsomaasi kanavaa tai oppaasta ajastetun ohjelman. Tallennus on pois
päältä, kunnes otat sen käyttöön asetuksista, ja tallenteet ovat omaan
käyttöösi.

## Missä käyttäjätunnustani ja salasanaani säilytetään?

Soittimen omassa tallennustilassa laitteellasi. Ne päätyvät muille koneillesi
vain, jos otat synkronoinnin käyttöön ja valitset mukaan myös salasanat.
Katso [tietosuojakäytäntö](/privacy/).

## Mitä kieliä se puhuu?

Kolmeakymmentä. Kielen voi vaihtaa asetuksista.

## Jokin ei toimi. Mistä kysyn?

[Vianetsintä](/troubleshooting/) käy läpi viestit ja tavallisimmat syyt. Jos se ei
auta, kirjoita osoitteeseen [contact@kepuli.tv](mailto:contact@kepuli.tv). Jos kyse on virheestä, avaa [GitHub-issue](https://github.com/BigTimeSam/kepuli-tv/issues),
kerro selaimesi tai laitteesi ja vaiheet ja jätä tunnuksesi pois.
