---
title: Vragen en antwoorden | Kepuli-TV – IPTV-speler
description: Is Kepuli-TV gratis? Zitten er zenders bij? Werkt het op Android en de iPhone? Korte antwoorden over de IPTV-speler voor Chrome, Firefox, Edge en Android.
alt: Kepuli-TV speelt een live zender af naast de zenderlijst
---

# Vragen en antwoorden

Korte antwoorden over Kepuli-TV, de gratis IPTV-speler voor Chrome, Firefox,
Edge en Android, met een link naar de pagina waar de stappen staan.

## Is Kepuli-TV gratis?

Ja. Het is gratis en open source onder de MIT-licentie. Er is geen account
bij ons, geen betaalde versie, en de speler stuurt ons niets.

## Zitten er zenders bij Kepuli-TV?

Nee. Het is alleen een speler. Er zitten geen zenders, afspeellijsten of
media bij en het speelt niets af totdat je een account of een afspeellijst
van je eigen aanbieder toevoegt. Wij verkopen, leveren of bevelen geen
IPTV-abonnementen aan.

## In welke browsers werkt het?

Google Chrome 116 of nieuwer, Mozilla Firefox 130 of nieuwer en Microsoft Edge
op een computer, Firefox voor Android 142 of nieuwer, en Orion op de iPhone.
Zie
[Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) en [iPhone](/iptv-player-iphone/).

## Is Kepuli-TV verbonden aan een IPTV-aanbieder?

Nee, en ook niet aan een ander bedrijf: het is een onafhankelijk project.
Gebruik het alleen voor content waarvoor je kijkrecht hebt.

## Werkt het op Android?

Ja. Kepuli-TV is er als eigen app voor Android-telefoons en -tablets, in test
op Google Play: meedoen aan de test kost drie stappen, die op de
[pagina van de Android-app](/iptv-app-android/) staan. Het werkt ook in
[Firefox voor Android](/iptv-player-android/). Chrome voor Android installeert
geen extensies.

## Werkt het op Android TV en Google TV?

Ja, als dezelfde [Android-app](/iptv-app-android/), bediend met de
afstandsbediening. Je meldt je op een telefoon of computer aan voor de test en
installeert de app uit de Play Store van de tv zelf.

## Werkt het op de iPhone?

Ja, in de browser Orion, die op iOS Firefox-add-ons installeert. Safari
doet dat niet. De stappen staan op de [iPhone-pagina](/iptv-player-iphone/).
Een eigen app voor de iPhone en de iPad is op komst.

## Hoe voeg ik een M3U-afspeellijst toe?

Plak het adres in het eerste veld, of kies het bestand, en druk op
**Verbinden**. Zie [M3U-afspeellijsten](/m3u-playlist-player/).

## Hoe maak ik verbinding met Xtream Codes?

Plak het adres dat je aanbieder heeft gestuurd, of vul de server, de
gebruikersnaam en het wachtwoord in. Zie [Xtream Codes](/xtream-codes-player/).

## Ondersteunt het Stalker-portals en MAC-adressen?

Ja: het adres van de portal en het MAC-adres dat bij je eigen abonnement
is geregistreerd. Zie [Stalker-portals](/stalker-portal-player/).

## "De server van de aanbieder is verkeerd ingesteld": wat betekent dat? {#https}

Je hebt een adres opgegeven dat met `http://` begint, maar de verbinding is
omgezet naar `https://`, en daar antwoordt de server niet. Je gebruikersnaam en
wachtwoord zijn niet de oorzaak, en de fout zit niet in Kepuli-TV.

**Een voorbeeld.** Je aanbieder geeft je het adres
`http://tv.panel.example.com`. De server antwoordt daar, maar in de
instellingen van het domein (DNS) staat een HTTPS-record dat browsers opdraagt
HTTPS te gebruiken. De browser gehoorzaamt en opent
`https://tv.panel.example.com`. De server heeft geen geldig certificaat voor
die naam, dus de verbinding wordt verbroken voordat er iets geladen is.

**Waarom werkt het in een andere speler?** Veel spelers lezen het record niet
en gebruiken het adres zoals jij het hebt opgegeven. Een browser volgt het
record, en een extensie kan dat niet voorkomen. De fout kan ook komen en gaan,
omdat de browser het record niet altijd op tijd krijgt.

**Wat kun je doen?**

- Vraag de aanbieder om een ander adres. Veel aanbieders hebben er meer.
- Zeg tegen de aanbieder: "Het domein heeft een HTTPS-record in DNS, maar HTTPS
  werkt niet op de server." Ze kunnen een certificaat toevoegen of het record
  verwijderen.
- Zet het protocol in de instellingen niet op HTTPS: juist dat werkt niet.

## Is er een programmagids (EPG)?

Ja, met terugkijken, zoeken in programma’s en herinneringen. Zie
[de programmagids](/iptv-epg-guide/).

## Kan ik films en series kijken?

Ja. Films en series hebben elk een eigen tabblad, met covers, verhaal en
hervatposities, en MKV-bestanden spelen af in het tabblad. Zie
[MKV in de browser](/mkv-player-browser/).

## Heb ik een aparte mediaspeler nodig?

Nee. Alles speelt af in Kepuli-TV zelf. Voor dat ene bestand dat het niet kan
afspelen, geeft het menu van de speler de stream door aan VLC.

## Kan ik opnemen?

Ja: de zender die je kijkt, of een programma dat je in de gids inplant.
Opnemen staat uit totdat je het in de instellingen aanzet, en opnames zijn
voor eigen gebruik.

## Waar worden mijn gebruikersnaam en wachtwoord bewaard?

In de eigen opslag van de speler op je apparaat. Ze komen alleen op je
andere computers als je synchronisatie aanzet en wachtwoorden meeneemt. Zie
het [privacybeleid](/privacy/).

## Welke talen spreekt het?

Dertig, te wisselen in de instellingen.

## Er werkt iets niet. Waar kan ik terecht?

[Problemen oplossen](/troubleshooting/) behandelt de meldingen en de
gebruikelijke oorzaken. Schrijf naar [contact@kepuli.tv](mailto:contact@kepuli.tv) als dat niet helpt. Open voor een fout een [GitHub-issue](https://github.com/BigTimeSam/kepuli-tv/issues)
met je browser of apparaat en de stappen, en laat je inloggegevens weg.
