---
title: Vianetsintä: yhteyden ja toiston ongelmat | Kepuli-TV
description: Yhteys epäonnistuu, kanava ei toistu tai kuva pätkii? Mitä Kepuli-TV:n viestit tarkoittavat, mistä ne yleensä johtuvat ja mitä kannattaa kokeilla ensin.
alt: Kepuli-TV toistaa suoraa kanavaa kanavalistan vieressä
---

# Vianetsintä

Mitä Kepuli-TV:n viestit tarkoittavat, mistä ne yleensä johtuvat ja mitä
kannattaa kokeilla, todennäköisin ensin. Useimmat ongelmat johtuvat
osoitteesta, selaimen luvasta tai palveluntarjoajan palvelimesta.

## Yhteys epäonnistuu: mitä tarkistan ensin?

1. **Liitä, älä kirjoita.** Kopioi koko osoite palveluntarjoajasi viestistä
   `http`-alusta loppuun asti. Kepuli-TV päättelee siitä, millaisesta
   yhteydestä on kyse.
2. **Salli pääsy.** Selain kysyy, saako Kepuli-TV ottaa yhteyden
   palveluntarjoajasi palvelimeen. Ilman **Salli**-valintaa mitään ei voi ladata.
3. **Poista VPN käytöstä** tai ota se käyttöön ja yritä uudelleen. Osa
   palveluntarjoajista torjuu VPN-yhteydet, osa toimii vain tietyistä maista.
4. **Kokeile samoja tietoja toisessa soittimessa tai laitteessa.** Jos ne
   eivät toimi sielläkään, vika on tilissä tai palvelimessa, ja
   palveluntarjoajasi voi auttaa.

## "Palvelin ei vastannut"

Palvelimeen ei saatu lainkaan yhteyttä. Tavallisimmat syyt:

- osoitteessa tai portissa on kirjoitusvirhe, tai osoitteessa on `https`,
  vaikka palveluntarjoaja käyttää `http`:tä, tai päinvastoin
- selaimelle ei ole annettu lupaa ottaa yhteyttä palvelimeen: viesti kertoo
  sen silloin, ja **Salli pääsy** on ensimmäinen painike
- VPN, palomuuri, DNS-suodatin tai internetoperaattori estää palvelimen
- palveluntarjoajan palvelin on alhaalla: yritä uudelleen muutaman minuutin
  kuluttua

## "Palvelin ei hyväksynyt tätä käyttäjätunnusta ja salasanaa"

Kopioi käyttäjätunnus ja salasana uudelleen palveluntarjoajasi viestistä:
isoilla ja pienillä kirjaimilla on väliä, ja lopussa oleva välilyönti tulee
helposti mukaan. Jos ne ovat oikein, kysy palveluntarjoajalta, onko tili
voimassa. Päättyneestä tilauksesta soitin kertoo päivämäärän kanssa.

## "Palvelin esti pääsyn"

Palvelin vastasi mutta ei päästänyt mitään läpi. Syynä on yleensä maakohtainen
esto, VPN tai liian monta yritystä lyhyessä ajassa. Kokeile ilman VPN:ää tai
toisen maan kautta, odota muutama minuutti ja kysy palveluntarjoajalta, mitä
osoitetta sijainnistasi kannattaa käyttää.

Jotkin palvelimet päästävät läpi vain tuntemansa soittimet. Jos
palveluntarjoajasi neuvoo käyttämään tiettyä **User-Agentia**, kirjoita se
yhteyden asetuksiin kohtaan **Lisäasetukset** (versiosta 1.22.0 alkaen).

## "Tämä osoite ei vastaa Xtream Codes -palvelimena"

Osoite johtaa jonnekin, mutta ei Xtream Codes -palvelimeen. Tarkista palvelin
ja portti. Jos sait palveluntarjoajalta soittolistan osoitteen, valitse
**Soittolistan osoite (M3U)** ja liitä osoite siihen kokonaan. Versiosta 1.21.0
alkaen uusi tili, jonka palvelimella on pelkkä soittolista, yhdistetään
siihen itsestään. Katso [Xtream Codes](/xtream-codes-player/) ja
[M3U-soittolistat](/m3u-playlist-player/).

## "Osoitteesta ei tullut M3U-soittolistaa"

Palvelin lähetti soittolistan sijasta verkkosivun tai virheilmoituksen: usein
kirjautumissivun, ilmoituksen päättyneestä tilistä tai vastauksen katkenneeseen
osoitteeseen. Avaa osoite selaimen välilehdessä. Soittolista tallentuu
tiedostoksi tai näkyy tekstinä, jonka alussa on `#EXTM3U`. Jos näet verkkosivun,
tarvitset palveluntarjoajalta toisen osoitteen.

## Stalker-portaaliin ei saa yhteyttä

Tarkista, että portaalin osoite on se, jonka palveluntarjoaja antoi (lopussa on
usein `/c/`), ja että MAC-osoite on se, joka on rekisteröity tilauksellesi.
Yksi MAC-osoite toimii yleensä yhdessä laitteessa kerrallaan. Katso
[Stalker-portaalit](/stalker-portal-player/).

## Millainen yhteys minulla on?

- Yksi pitkä osoite, jossa on `username=` ja `password=`: liitä se sellaisenaan.
- Palvelin, käyttäjätunnus ja salasana erikseen: **Palvelin ja tunnukset
  (Xtream Codes)**.
- Osoite, jonka lopussa on `.m3u` tai `.m3u8`, tai tiedosto: **Soittolistan
  osoite (M3U)**.
- Portaalin osoite ja MAC-osoite: **Stalker-portaali (MAC-osoite)**.

Jos sinulla ei ole mitään näistä, tarvitset ensin tilauksen tai soittolistan:
Kepuli-TV on pelkkä soitin, eikä sen mukana tule kanavia. Palvelua, jota voi
katsoa vain sen omalla sovelluksella tai verkkosivulla, ei voi lisätä.

## Listat latautuvat, mutta kanava ei toistu

- **Kokeile toista kanavaa.** Jos vain yksi ei toimi, se on todennäköisesti
  poikki palveluntarjoajalla.
- **"Lupa tarvitaan"** tarkoittaa, että lähetys tulee toiselta palvelimelta:
  valitse **Salli pääsy**, tai **Salli kaikki osoitteet**, kun kanava ohjaa
  palvelimelle, jota selain ei kerro.
- **Vaihda toistotapa** kuvan alta: **Automaattinen**-valinnan tilalle **TS** tai
  **HLS**.
- **Sulje muut laitteet.** Monessa tilauksessa on vain yksi yhteys kerrallaan.
- **"Ei lähetystä juuri nyt"** tarkoittaa, että palveluntarjoaja lähetti kanavan
  sijasta ilmoituksen tai videopätkän, esimerkiksi koska kanava ei näy maassasi.

## Kuva pätkii tai pysähtyy

Valitse toistotavan vierestä pienempi kuva, jos kanavalla on useita
tarkkuuksia. Kokeile verkkojohtoa tai paikkaa lähempänä reititintä ja samaa
kanavaa rauhallisempaan aikaan: palveluntarjoajan palvelin on usein
ruuhkaisin illalla. Tarkista selaimen asetuksista, että grafiikkakiihdytys on
päällä. Asetusten kohta **Näytä lähetyksen tekniset tiedot kuvan päällä** tuo
näkyviin tarkkuuden ja bittinopeuden.

## Elokuvasta puuttuu ääni tai se ei toistu

Selaimet eivät toista kaikkia muotoja. Kepuli-TV purkaa MKV-tiedostot ja AC-3-,
E-AC-3- ja DTS-äänen itse, mutta muutama tiedosto jää sen ulottumattomiin: ne voi
antaa VLC:lle kuvan alla olevasta ☰-valikosta. Katso
[MKV selaimessa](/mkv-player-browser/).

## Listat ovat vanhoja tai jotain puuttuu

Avaa **Asetukset › Tili ja tiedot** ja sieltä **Tallennettujen tietojen hallinta**,
ja valitse **Päivitä listat**. Piilottamasi luokka pysyy piilossa, kunnes näytät sen
taas.

## Mikään näistä ei auttanut

Kirjoita osoitteeseen [contact@kepuli.tv](mailto:contact@kepuli.tv) tai avaa
[GitHub-issue](https://github.com/BigTimeSam/kepuli-tv/issues). Kerro selaimesi tai laitteesi, Kepuli-TV:n versio,
yhteyden tyyppi ja viesti, jonka näit. Jätä pois käyttäjätunnuksesi, salasanasi
ja osoitteet, joissa ne ovat.
