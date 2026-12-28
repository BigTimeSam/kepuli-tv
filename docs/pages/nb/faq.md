---
title: Spørsmål og svar | Kepuli-TV – IPTV-spiller
description: Er Kepuli-TV gratis? Følger det med kanaler? Virker den på Android og iPhone? Korte svar om IPTV-spilleren for Chrome, Firefox, Edge og Android.
alt: Kepuli-TV spiller av en direktekanal ved siden av kanallisten
---

# Spørsmål og svar

Korte svar om Kepuli-TV, den gratis IPTV-spilleren for Chrome, Firefox, Edge
og Android, med lenke til siden som har trinnene.

## Er Kepuli-TV gratis?

Ja. Den er gratis og har åpen kildekode under MIT-lisensen. Det er ingen
konto hos oss, ingen betalt versjon, og spilleren sender oss ingenting.

## Følger det med kanaler i Kepuli-TV?

Nei. Den er bare en spiller. Den kommer uten kanaler, spillelister og
medier og spiller ingenting før du legger til en konto eller en spilleliste
fra din egen leverandør. Vi selger, tilbyr eller anbefaler ikke
IPTV-abonnementer.

## Hvilke nettlesere kjører den i?

Google Chrome 116 eller nyere, Mozilla Firefox 130 eller nyere og Microsoft
Edge på en datamaskin, Firefox for Android 142 eller nyere, og Orion på
iPhone. Se
[Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) og [iPhone](/iptv-player-iphone/).

## Er Kepuli-TV tilknyttet noen IPTV-leverandør?

Nei, og heller ikke noe annet selskap: det er et uavhengig prosjekt. Bruk den
bare til innhold du har rett til å se.

## Virker den på Android?

Ja. Kepuli-TV finnes som egen app for Android-telefoner og nettbrett og testes
på Google Play: du blir med i testen i tre trinn, som står på
[siden om Android-appen](/iptv-app-android/). Den kjører også i
[Firefox for Android](/iptv-player-android/). Chrome for Android installerer
ikke utvidelser.

## Virker den på Android TV og Google TV?

Ja, som den samme [Android-appen](/iptv-app-android/), styrt med
fjernkontrollen. Du blir med i testen på en telefon eller datamaskin og
installerer appen fra TV-ens egen Play Butikk.

## Virker den på iPhone?

Ja, i nettleseren Orion, som installerer Firefox-utvidelser på iOS. Det
gjør ikke Safari. Trinnene står på [iPhone-siden](/iptv-player-iphone/). En
egen app for iPhone og iPad er på vei.

## Hvordan legger jeg til en M3U-spilleliste?

Lim inn adressen i det første feltet, eller velg filen, og trykk på
**Koble til**. Se [M3U-spillelister](/m3u-playlist-player/).

## Hvordan kobler jeg til med Xtream Codes?

Lim inn adressen leverandøren sendte, eller skriv inn serveren,
brukernavnet og passordet. Se [Xtream Codes](/xtream-codes-player/).

## Støtter den Stalker-portaler og MAC-adresser?

Ja: portalens adresse og MAC-adressen som er registrert på ditt eget
abonnement. Se [Stalker-portaler](/stalker-portal-player/).

## "Leverandørens server er feil satt opp": hva betyr det? {#https}

Du oppga en adresse som begynner med `http://`, men tilkoblingen ble byttet til
`https://`, og der svarer ikke serveren. Brukernavnet og passordet ditt er ikke
årsaken, og feilen ligger ikke i Kepuli-TV.

**Et eksempel.** Leverandøren gir deg adressen `http://tv.panel.example.com`.
Serveren svarer der, men domenets innstillinger (DNS) har en HTTPS-oppføring
som ber nettlesere bruke HTTPS i stedet. Nettleseren adlyder og åpner
`https://tv.panel.example.com`. Serveren har ikke noe gyldig sertifikat for det
navnet, så tilkoblingen brytes før noe er lastet inn.

**Hvorfor virker det i en annen spiller?** Mange spillere leser ikke
oppføringen, men bruker adressen slik du oppga den. En nettleser følger
oppføringen, og en utvidelse kan ikke hindre det. Feilen kan også komme og gå,
fordi nettleseren ikke alltid får oppføringen i tide.

**Hva kan du gjøre?**

- Be leverandøren om en annen adresse. Mange har flere.
- Si til leverandøren: "Domenet har en HTTPS-oppføring i DNS, men HTTPS virker
  ikke på serveren." De kan legge til et sertifikat eller fjerne oppføringen.
- Ikke bytt protokollen til HTTPS i innstillingene: det er nettopp den som ikke
  virker.

## Finnes det en programguide (EPG)?

Ja, med mulighet til å se i etterkant, programsøk og påminnelser. Se
[programguiden](/iptv-epg-guide/).

## Kan jeg se filmer og serier?

Ja. Filmer og serier har egne faner, med omslag, handling og posisjoner å
fortsette fra, og MKV-filer spilles av i fanen. Se
[MKV i nettleseren](/mkv-player-browser/).

## Trenger jeg en egen mediespiller?

Nei. Alt spilles av i selve Kepuli-TV. For den sjeldne filen den ikke kan
spille av, overlater spillerens meny strømmen til VLC.

## Kan jeg ta opp?

Ja: kanalen du ser på, eller et program planlagt fra guiden. Opptak er
slått av til du slår det på i innstillingene, og opptakene er til eget
bruk.

## Hvor oppbevares brukernavnet og passordet mitt?

I spillerens egen lagring på enheten din. De når de andre datamaskinene
dine bare hvis du slår på synkronisering og tar med passord. Se
[personvernerklæringen](/privacy/).

## Hvilke språk snakker den?

Tretti, og du bytter i innstillingene.

## Noe virker ikke. Hvor spør jeg?

[Feilsøking](/troubleshooting/) går gjennom meldingene og de vanlige
årsakene. Skriv til [contact@kepuli.tv](mailto:contact@kepuli.tv) hvis det ikke hjelper. Gjelder det en feil, oppretter du en [sak på GitHub](https://github.com/BigTimeSam/kepuli-tv/issues)
med nettleseren eller enheten din og trinnene, uten innloggingsopplysningene
dine.
