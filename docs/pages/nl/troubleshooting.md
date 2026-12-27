---
title: Problemen oplossen: verbinden en afspelen | Kepuli-TV
description: Mislukt de verbinding, speelt een zender niet af of hapert het beeld? Wat elke melding in Kepuli-TV betekent, de waarschijnlijke oorzaken en wat je eerst probeert.
alt: Kepuli-TV speelt een live zender af naast de zenderlijst
---

# Problemen oplossen

Wat de meldingen in Kepuli-TV betekenen, wat ze meestal veroorzaakt en wat je
kunt proberen, het waarschijnlijkste eerst. De meeste problemen komen door het
adres, de toestemming van de browser of de server van de aanbieder.

## De verbinding mislukt: wat controleer ik eerst?

1. **Plak, typ niet.** Kopieer het hele adres uit het bericht van je
   aanbieder, van `http` tot het eind. Kepuli-TV leidt eruit af om wat voor
   verbinding het gaat.
2. **Geef toegang.** De browser vraagt of Kepuli-TV de server van je
   aanbieder mag bereiken. Zonder **Toestaan** kan er niets worden geladen.
3. **Zet de VPN uit**, of juist aan, en probeer het opnieuw. Sommige
   aanbieders weigeren verbindingen via een VPN, andere werken alleen vanuit
   bepaalde landen.
4. **Probeer dezelfde gegevens in een andere speler of op een ander
   apparaat.** Werken ze daar ook niet, dan ligt het aan het account of de
   server, en kan je aanbieder helpen.

## ‘De server antwoordde niet’

De server kon helemaal niet worden bereikt. De gebruikelijke oorzaken:

- een typfout in het adres of de poort, of `https` waar de aanbieder `http`
  gebruikt, of andersom
- de browser mag de server niet bereiken: de melding zegt dat dan, en
  **Toegang toestaan** is de eerste knop
- een VPN, een firewall, een DNS-filter of je internetprovider blokkeert de
  server
- de server van de aanbieder ligt plat: probeer het over een paar minuten
  opnieuw

## ‘De server accepteerde deze gebruikersnaam en dit wachtwoord niet’

Kopieer de gebruikersnaam en het wachtwoord opnieuw uit het bericht van je
aanbieder: hoofdletters en kleine letters tellen, en een spatie aan het eind
kopieer je zo mee. Kloppen ze, vraag je aanbieder dan of het account actief
is. Een verlopen abonnement wordt met de datum gemeld.

## ‘De server weigerde de toegang’

De server antwoordde, maar liet niets door. Meestal is het een blokkade per
land, een VPN of te veel pogingen in korte tijd. Probeer het zonder VPN of via
een ander land, wacht een paar minuten en vraag je aanbieder welk adres je op
jouw locatie moet gebruiken.

Sommige servers laten ook alleen spelers toe die ze kennen. Noemt je aanbieder
een bepaalde **User-Agent**, vul die dan in bij de verbindingsinstellingen,
onder **Geavanceerde instellingen** (vanaf versie 1.22.0).

## ‘Dit adres reageert niet als een Xtream Codes-server’

Het adres leidt ergens heen, maar niet naar een Xtream Codes-server.
Controleer de server en de poort. Heeft je aanbieder je een adres van een
afspeellijst gegeven, kies dan **Adres van de afspeellijst (M3U)** en plak het
daar in zijn geheel. Vanaf versie 1.21.0 wordt een nieuw account waarvan de
server alleen een afspeellijst heeft, vanzelf daarmee verbonden. Zie
[Xtream Codes](/xtream-codes-player/) en
[M3U-afspeellijsten](/m3u-playlist-player/).

## ‘Het adres gaf geen M3U-afspeellijst’

De server stuurde een webpagina of een foutmelding in plaats van de
afspeellijst: vaak een inlogpagina, een melding dat het account is verlopen of
een afgebroken adres. Open het adres in een tabblad van de browser. Een
afspeellijst wordt als bestand opgeslagen of getoond als tekst die begint met
`#EXTM3U`; zie je een pagina, dan heb je een ander adres van je aanbieder
nodig.

## De Stalker-portal verbindt niet

Controleer of het adres van de portal het adres is dat je aanbieder gaf, vaak
eindigend op `/c/`, en of het MAC-adres het adres is dat bij je abonnement is
geregistreerd. Eén MAC-adres werkt meestal op één apparaat tegelijk. Zie
[Stalker-portals](/stalker-portal-player/).

## Wat voor verbinding heb ik?

- Eén lang adres met `username=` en `password=` erin: plak het zoals het is.
- Apart een server, een gebruikersnaam en een wachtwoord: **Server en
  inloggegevens (Xtream Codes)**.
- Een adres dat eindigt op `.m3u` of `.m3u8`, of een bestand: **Adres van de
  afspeellijst (M3U)**.
- Een portaladres en een MAC-adres: **Stalker-portal (MAC-adres)**.

Heb je niets van dit alles, dan heb je eerst een abonnement of een
afspeellijst nodig: Kepuli-TV is alleen een speler en bevat geen zenders. Een
aanbieder die alleen een eigen app of website aanbiedt, kan niet worden
toegevoegd.

## De lijsten laden, maar een zender speelt niet af

- **Probeer een andere zender.** Mislukt er maar één, dan ligt die
  waarschijnlijk bij de aanbieder plat.
- **‘Toestemming nodig’** betekent dat de stream van een andere server komt:
  kies **Toegang toestaan**, of **Alle adressen toestaan** wanneer de zender
  je doorstuurt naar een server die de browser niet noemt.
- **Verander de afspeelmodus** onder het beeld van **Automatisch** naar **TS**
  of **HLS**.
- **Sluit de andere apparaten.** Veel abonnementen staan één verbinding
  tegelijk toe.
- **‘Nu geen uitzending’** betekent dat de aanbieder een melding of een
  fragment stuurde in plaats van de zender, bijvoorbeeld omdat die niet in
  jouw land wordt uitgezonden.

## Het beeld hapert of stopt

Kies een kleiner beeld naast de afspeelmodus, als de zender meerdere formaten
heeft. Probeer een kabel of een plek dichter bij de router, en de zender op
een rustiger moment: de server van een aanbieder is ’s avonds vaak het
drukst. Controleer in de instellingen van de browser of grafische versnelling
aanstaat. **Streamstatistieken over het beeld tonen** in de instellingen laat
de resolutie en de bitrate zien.

## Een film heeft geen geluid of speelt niet af

Browsers spelen niet elk formaat af. Kepuli-TV pakt MKV-bestanden zelf uit en
decodeert AC-3-, E-AC-3- en DTS-geluid, maar een paar bestanden gaan het te
boven: het ☰-menu onder het beeld geeft die door aan VLC. Zie
[MKV in de browser](/mkv-player-browser/).

## De lijsten zijn oud, of er ontbreekt iets

Open in **Instellingen › Account & data** **Opgeslagen data beheren** en kies
**Lijsten vernieuwen**. Een categorie die je hebt verborgen, blijft verborgen
tot je die weer toont.

## Niets hiervan hielp

Schrijf naar [contact@kepuli.tv](mailto:contact@kepuli.tv) of open een
[GitHub-issue](https://github.com/BigTimeSam/kepuli-tv/issues). Vermeld je
browser of apparaat, de versie van Kepuli-TV, het soort verbinding en de
melding die je zag. Laat je gebruikersnaam, je wachtwoord en elk adres waarin
die staan weg.
