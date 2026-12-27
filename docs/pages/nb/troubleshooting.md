---
title: Feilsøking: problemer med tilkobling og avspilling | Kepuli-TV
description: Mislykkes tilkoblingen, spilles ikke en kanal av, eller hakker bildet? Hva hver melding i Kepuli-TV betyr, sannsynlige årsaker og hva du bør prøve først.
alt: Kepuli-TV spiller av en direktekanal ved siden av kanallisten
---

# Feilsøking

Hva meldingene i Kepuli-TV betyr, hva som vanligvis forårsaker dem, og hva du
kan prøve, det mest sannsynlige først. De fleste problemene skyldes adressen,
nettleserens tillatelse eller leverandørens server.

## Tilkoblingen mislykkes: hva sjekker jeg først?

1. **Lim inn, ikke skriv.** Kopier hele adressen fra leverandørens melding,
   fra `http` til slutten. Kepuli-TV finner ut av den hva slags tilkobling
   det er.
2. **Gi tilgang.** Nettleseren spør om Kepuli-TV får nå serveren til
   leverandøren din. Uten **Tillat** kan ingenting lastes.
3. **Slå av VPN**, eller slå det på, og prøv igjen. Noen leverandører avviser
   tilkoblinger gjennom VPN, andre virker bare fra bestemte land.
4. **Prøv de samme opplysningene i en annen spiller eller på en annen enhet.**
   Virker de ikke der heller, ligger feilen i kontoen eller serveren, og
   leverandøren din kan hjelpe.

## «Serveren svarte ikke»

Serveren kunne ikke nås i det hele tatt. Vanlige årsaker:

- en skrivefeil i adressen eller porten, eller `https` der leverandøren
  bruker `http`, eller omvendt
- nettleseren har ikke fått lov til å nå serveren: da sier meldingen det, og
  **Gi tilgang** er den første knappen
- et VPN, en brannmur, et DNS-filter eller internettleverandøren din
  blokkerer serveren
- leverandørens server er nede: prøv igjen om noen minutter

## «Serveren godtok ikke dette brukernavnet og passordet»

Kopier brukernavnet og passordet på nytt fra leverandørens melding: store og
små bokstaver teller, og et mellomrom på slutten blir lett med i kopien. Er de
riktige, spør leverandøren om kontoen er aktiv. Et abonnement som har gått ut,
meldes med datoen.

## «Serveren nektet tilgang»

Serveren svarte, men slapp ingenting gjennom. Vanligvis er det en sperre etter
land, et VPN eller for mange forsøk på kort tid. Prøv uten VPN eller gjennom
et annet land, vent noen minutter, og spør leverandøren hvilken adresse du
skal bruke der du er.

Noen servere slipper også bare inn spillere de kjenner. Ber leverandøren deg
bruke en bestemt **User-Agent**, skriver du den i tilkoblingens innstillinger
under **Avanserte innstillinger** (fra versjon 1.22.0).

## «Denne adressen svarer ikke som en Xtream Codes-server»

Adressen fører et sted, men ikke til en Xtream Codes-server. Sjekk serveren og
porten. Hvis leverandøren ga deg en spillelisteadresse, velg
**Spillelisteadresse (M3U)** og lim inn hele der. Fra versjon 1.21.0 blir en ny
konto der serveren bare har en spilleliste, koblet til gjennom den av seg selv.
Se [Xtream Codes](/xtream-codes-player/) og
[M3U-spillelister](/m3u-playlist-player/).

## «Adressen ga ingen M3U-spilleliste»

Serveren sendte en nettside eller en feilmelding i stedet for spillelisten:
ofte en innloggingsside, et varsel om utløpt konto eller en adresse som var
kuttet. Åpne adressen i en nettleserfane. En spilleliste lagres som en fil
eller vises som tekst som begynner med `#EXTM3U`; en nettside betyr at du
trenger en annen adresse fra leverandøren.

## Stalker-portalen kobler ikke til

Sjekk at portaladressen er den leverandøren ga deg, ofte med `/c/` til slutt,
og at MAC-adressen er den som er registrert på abonnementet ditt. Én
MAC-adresse virker vanligvis på én enhet om gangen. Se
[Stalker-portaler](/stalker-portal-player/).

## Hva slags tilkobling har jeg?

- Én lang adresse med `username=` og `password=`: lim den inn som den er.
- Server, brukernavn og passord hver for seg: **Server og innlogging (Xtream
  Codes)**.
- En adresse som slutter på `.m3u` eller `.m3u8`, eller en fil:
  **Spillelisteadresse (M3U)**.
- En portaladresse og en MAC-adresse: **Stalker-portal (MAC-adresse)**.

Har du ingen av disse, trenger du først et abonnement eller en spilleliste:
Kepuli-TV er bare en spiller og har ingen kanaler. En leverandør som bare
tilbyr en egen app eller et eget nettsted, kan ikke legges til.

## Listene lastes, men en kanal spilles ikke av

- **Prøv en annen kanal.** Er det bare én som feiler, er den trolig nede hos
  leverandøren.
- **«Tillatelse kreves»** betyr at strømmen kommer fra en annen server: velg
  **Gi tilgang**, eller **Tillat alle adresser** når kanalen sender deg videre
  til en server nettleseren ikke navngir.
- **Bytt avspillingsmodus** under bildet fra **Automatisk** til **TS** eller
  **HLS**.
- **Lukk de andre enhetene.** Mange abonnementer tillater én tilkobling om
  gangen.
- **«Ingen sending akkurat nå»** betyr at leverandøren sendte et varsel eller
  et klipp i stedet for kanalen, for eksempel fordi den ikke vises i landet
  ditt.

## Bildet hakker eller stopper

Velg et mindre bilde ved siden av avspillingsmodusen, hvis kanalen har flere
størrelser. Prøv kabel eller et sted nærmere ruteren, og kanalen på et
roligere tidspunkt: leverandørens server har ofte mest å gjøre om kvelden.
Sjekk i nettleserens innstillinger at maskinvareakselerasjon er slått på.
**Vis strømstatistikk over bildet** i innstillingene viser oppløsningen og
bithastigheten.

## En film har ingen lyd eller spilles ikke av

Nettlesere spiller ikke alle formater. Kepuli-TV pakker ut MKV-filer og
dekoder AC-3-, E-AC-3- og DTS-lyd selv, men noen få filer er for vanskelige:
☰-menyen under bildet sender dem til VLC. Se
[MKV i nettleseren](/mkv-player-browser/).

## Listene er gamle, eller noe mangler

Under **Innstillinger › Konto og data** åpner du **Administrer lagrede data**
og velger **Oppdater lister**. En kategori du har skjult, forblir skjult til
du viser den igjen.

## Ingenting her hjalp

Skriv til [contact@kepuli.tv](mailto:contact@kepuli.tv) eller opprett en
[sak på GitHub](https://github.com/BigTimeSam/kepuli-tv/issues). Fortell oss
nettleseren eller enheten din, versjonen av Kepuli-TV, typen tilkobling og
meldingen du så. Utelat brukernavnet, passordet og enhver adresse som
inneholder dem.
