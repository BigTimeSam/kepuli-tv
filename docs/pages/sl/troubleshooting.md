---
title: Odpravljanje težav: povezava in predvajanje | Kepuli-TV
description: Povezava ne uspe, kanal se ne predvaja ali pa se slika zatika? Kaj pomenijo sporočila v Kepuli-TV, verjetni vzroki in kaj poskusiti najprej.
alt: Kepuli-TV predvaja kanal v živo ob seznamu kanalov
---

# Odpravljanje težav

Kaj pomenijo sporočila v Kepuli-TV, kaj jih običajno povzroči in kaj
poskusiti, od najverjetnejšega naprej. Večina težav izvira iz naslova,
dovoljenja brskalnika ali ponudnikovega strežnika.

## Povezava ne uspe: kaj preverim najprej?

1. **Prilepi, ne tipkaj.** Kopiraj cel naslov iz ponudnikovega sporočila, od
   `http` do konca. Kepuli-TV iz njega razbere, za kakšno vrsto povezave gre.
2. **Dovoli dostop.** Brskalnik vpraša, ali sme Kepuli-TV dostopati do
   strežnika tvojega ponudnika. Brez izbire **Dovoli** se ne da nič naložiti.
3. **Izklopi VPN** ali ga vklopi in poskusi znova. Nekateri ponudniki
   zavračajo povezave prek VPN, pri drugih delujejo le iz določenih držav.
4. **Poskusi iste podatke v drugem predvajalniku ali na drugi napravi.** Če
   tudi tam ne delujejo, je napaka v računu ali strežniku in pomaga lahko
   tvoj ponudnik.

## »Strežnik se ni odzval«

Strežnika sploh ni bilo mogoče doseči. Običajni vzroki:

- napačno vtipkan naslov ali vrata, ali `https`, kjer ponudnik uporablja
  `http`, oziroma obratno
- brskalniku dostop do strežnika ni bil dovoljen: sporočilo to pove in
  **Dovoli dostop** je prvi gumb
- strežnik blokirajo VPN, požarni zid, filter DNS ali tvoj internetni
  ponudnik
- ponudnikov strežnik ne deluje: poskusi znova čez nekaj minut

## »Strežnik ni sprejel tega uporabniškega imena in gesla«

Uporabniško ime in geslo znova kopiraj iz ponudnikovega sporočila: velike in
male črke so pomembne, presledek na koncu pa se zlahka skopira zraven. Če sta
pravilna, vprašaj ponudnika, ali je račun aktiven. Pri potekli naročnini je
naveden datum poteka.

## »Strežnik je zavrnil dostop«

Strežnik je odgovoril, a ni ničesar spustil skozi. Običajno gre za blokado po
državi, VPN ali preveč poskusov v kratkem času. Poskusi brez VPN ali prek
druge države, počakaj nekaj minut in vprašaj ponudnika, kateri naslov
uporabiti tam, kjer si.

Nekateri strežniki spustijo skozi le predvajalnike, ki jih poznajo. Če ti
ponudnik naroči uporabo določenega **User-Agent**, ga vpiši v nastavitvah
povezave pod **Napredne nastavitve** (od različice 1.22.0).

## »Ta naslov ne odgovarja kot strežnik Xtream Codes«

Naslov nekam vodi, a ne do strežnika Xtream Codes. Preveri strežnik in vrata.
Če ti je ponudnik dal naslov seznama predvajanja, izberi
**Naslov seznama predvajanja (M3U)** in ga tja prilepi v celoti. Od različice
1.21.0 naprej se nov račun, katerega strežnik ima samo seznam predvajanja,
poveže prek njega kar sam. Glej [Xtream Codes](/xtream-codes-player/) in
[Seznami predvajanja M3U](/m3u-playlist-player/).

## »Naslov ni vrnil seznama predvajanja M3U«

Strežnik je namesto seznama predvajanja poslal spletno stran ali sporočilo o
napaki: pogosto stran za prijavo, obvestilo o poteklem računu ali pa je bil
naslov odrezan. Odpri naslov v zavihku brskalnika. Seznam predvajanja se
shrani kot datoteka ali prikaže kot besedilo, ki se začne z `#EXTM3U`; spletna
stran pomeni, da od ponudnika potrebuješ drug naslov.

## Portal Stalker se ne poveže

Preveri, da je naslov portala tisti, ki ti ga je dal ponudnik, pogosto se
konča z `/c/`, in da je naslov MAC tisti, ki je registriran za tvojo
naročnino. En naslov MAC običajno deluje le na eni napravi naenkrat. Glej
[Portali Stalker](/stalker-portal-player/).

## Katero vrsto povezave imam?

- En dolg naslov, v katerem sta `username=` in `password=`: prilepi ga tak,
  kot je.
- Ločeno strežnik, uporabniško ime in geslo:
  **Strežnik in prijavni podatki (Xtream Codes)**.
- Naslov, ki se konča z `.m3u` ali `.m3u8`, ali datoteka:
  **Naslov seznama predvajanja (M3U)**.
- Naslov portala in naslov MAC: **Portal Stalker (naslov MAC)**.

Če nimaš nič od tega, najprej potrebuješ naročnino ali seznam predvajanja:
Kepuli-TV je samo predvajalnik in ne prinaša nobenih kanalov. Ponudnika, ki
ponuja le svojo aplikacijo ali spletno stran, ni mogoče dodati.

## Seznami se naložijo, a kanal se ne predvaja

- **Poskusi drug kanal.** Če ne deluje samo eden, je verjetno nedosegljiv pri
  ponudniku.
- **»Potrebno je dovoljenje«** pomeni, da pretok prihaja z drugega strežnika:
  izberi **Dovoli dostop** ali **Dovoli vse naslove**, kadar te kanal pošlje
  na strežnik, ki ga brskalnik ne imenuje.
- **Spremeni način predvajanja** pod sliko iz **Samodejno** v **TS** ali
  **HLS**.
- **Zapri druge naprave.** Številne naročnine dovoljujejo eno povezavo
  naenkrat.
- **»Trenutno ni oddajanja«** pomeni, da je ponudnik namesto kanala poslal
  obvestilo ali posnetek, na primer zato, ker se v tvoji državi ne predvaja.

## Slika se zatika ali ustavlja

Če ima kanal več velikosti slike, ob načinu predvajanja izberi manjšo. Poskusi
kabel ali mesto bližje usmerjevalniku in kanal ob mirnejšem času: ponudnikov
strežnik je pogosto najbolj obremenjen zvečer. V nastavitvah brskalnika
preveri, ali je vklopljeno grafično pospeševanje. Možnost
**Prikaži statistiko pretoka na sliki** v nastavitvah pokaže ločljivost in
bitno hitrost.

## Film nima zvoka ali se ne predvaja

Brskalniki ne predvajajo vseh formatov. Kepuli-TV razpakira datoteke MKV in
sam dekodira zvok AC-3, E-AC-3 in DTS, a nekaterim datotekam ni kos: meni ☰
pod sliko jih preda VLC-ju. Glej [MKV v brskalniku](/mkv-player-browser/).

## Seznami so zastareli ali nekaj manjka

V **Nastavitve › Račun in podatki** odpri
**Upravljanje shranjenih podatkov** in izberi **Osveži sezname**. Kategorija,
ki si jo skril, ostane skrita, dokler je znova ne prikažeš.

## Nič od tega ni pomagalo

Piši na [contact@kepuli.tv](mailto:contact@kepuli.tv) ali odpri
[prijavo na GitHubu](https://github.com/BigTimeSam/kepuli-tv/issues). Navedi svoj brskalnik ali
napravo, različico Kepuli-TV, vrsto povezave in sporočilo, ki si ga videl.
Uporabniško ime, geslo in vsak naslov, ki ju vsebuje, izpusti.
