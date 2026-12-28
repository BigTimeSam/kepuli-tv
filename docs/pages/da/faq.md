---
title: Spørgsmål og svar | Kepuli-TV – IPTV-afspiller
description: Er Kepuli-TV gratis? Følger der kanaler med? Virker den på Android og iPhone? Korte svar om IPTV-afspilleren til Chrome, Firefox, Edge og Android.
alt: Kepuli-TV afspiller en live-kanal ved siden af kanallisten
---

# Spørgsmål og svar

Korte svar om Kepuli-TV, den gratis IPTV-afspiller til Chrome, Firefox, Edge
og Android, med et link til den side, der har trinene.

## Er Kepuli-TV gratis?

Ja. Den er gratis og open source under MIT-licensen. Der er ingen konto hos
os og ingen betalingsversion, og afspilleren sender os ingenting.

## Følger der kanaler med Kepuli-TV?

Nej. Den er kun en afspiller. Der følger ingen kanaler, afspilningslister
eller medier med, og den afspiller intet, før du tilføjer en konto eller en
afspilningsliste fra din egen udbyder. Vi sælger, leverer eller anbefaler
ikke IPTV-abonnementer.

## Hvilke browsere kører den i?

Google Chrome 116 eller nyere, Mozilla Firefox 130 eller nyere og Microsoft
Edge på en computer, Firefox til Android 142 eller nyere og Orion på iPhone. Se
[Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) og [iPhone](/iptv-player-iphone/).

## Er Kepuli-TV tilknyttet en IPTV-udbyder?

Nej, og heller ikke nogen anden virksomhed: det er et uafhængigt projekt. Brug
den kun til indhold, du har ret til at se.

## Virker den på Android?

Ja. Kepuli-TV findes som en selvstændig app til Android-telefoner og -tablets
og testes på Google Play: du kommer med i testen i tre trin, som står på
[siden om Android-appen](/iptv-app-android/). Den kører også i
[Firefox til Android](/iptv-player-android/). Chrome til Android installerer
ikke udvidelser.

## Virker den på Android TV og Google TV?

Ja, som den samme [Android-app](/iptv-app-android/), styret med
fjernbetjeningen. Du tilmelder dig testen på en telefon eller computer og
installerer appen fra tv'ets egen Play Butik.

## Virker den på iPhone?

Ja, i browseren Orion, som installerer Firefox-tilføjelser på iOS. Det gør
Safari ikke. Trinene står på [iPhone-siden](/iptv-player-iphone/). En
selvstændig app til iPhone og iPad er på vej.

## Hvordan tilføjer jeg en M3U-afspilningsliste?

Indsæt dens adresse i det første felt, eller vælg filen, og tryk på
**Opret forbindelse**. Se [M3U-afspilningslister](/m3u-playlist-player/).

## Hvordan opretter jeg forbindelse med Xtream Codes?

Indsæt den adresse, din udbyder har sendt, eller indtast server, brugernavn
og adgangskode. Se [Xtream Codes](/xtream-codes-player/).

## Understøtter den Stalker-portaler og MAC-adresser?

Ja: portalens adresse og den MAC-adresse, der er registreret på dit eget
abonnement. Se [Stalker-portaler](/stalker-portal-player/).

## "Udbyderens server er sat forkert op": hvad betyder det? {#https}

Du angav en adresse, der begynder med `http://`, men forbindelsen blev skiftet
til `https://`, og der svarer serveren ikke. Dit brugernavn og din adgangskode
er ikke årsagen, og fejlen ligger ikke i Kepuli-TV.

**Et eksempel.** Din udbyder giver dig adressen `http://tv.panel.example.com`.
Serveren svarer der, men domænets indstillinger (DNS) har en HTTPS-post, som
beder browsere om at bruge HTTPS i stedet. Browseren adlyder og åbner
`https://tv.panel.example.com`. Serveren har ikke noget gyldigt certifikat til
det navn, så forbindelsen afbrydes, før noget er indlæst.

**Hvorfor virker det i en anden afspiller?** Mange afspillere læser ikke
posten, men bruger adressen, som du angav den. En browser følger posten, og en
udvidelse kan ikke forhindre det. Fejlen kan også komme og gå, fordi browseren
ikke altid får posten i tide.

**Hvad kan du gøre?**

- Bed udbyderen om en anden adresse. Mange har flere.
- Sig til udbyderen: "Domænet har en HTTPS-post i DNS, men HTTPS virker ikke på
  serveren." De kan tilføje et certifikat eller fjerne posten.
- Skift ikke protokollen til HTTPS i indstillingerne: det er netop den, der
  ikke virker.

## Er der en programguide (EPG)?

Ja, med genafspilning, programsøgning og påmindelser. Se
[programguiden](/iptv-epg-guide/).

## Kan jeg se film og serier?

Ja. Film og serier har deres egne faner med covers, handling og
genoptagelsespunkter, og MKV-filer afspilles i fanen. Se
[MKV i browseren](/mkv-player-browser/).

## Skal jeg bruge en særskilt medieafspiller?

Nej. Alt afspilles i selve Kepuli-TV. For den sjældne fil, den ikke kan
afspille, giver afspillerens menu streamen videre til VLC.

## Kan jeg optage?

Ja: den kanal, du ser, eller et program planlagt fra guiden. Optagelse er
slået fra, indtil du slår den til i indstillingerne, og optagelser er til
eget brug.

## Hvor opbevares mit brugernavn og min adgangskode?

I afspillerens eget lager på din enhed. De når kun dine andre computere, hvis
du slår synkronisering til og medtager adgangskoder. Se
[privatlivspolitikken](/privacy/).

## Hvilke sprog taler den?

Tredive, og du skifter i indstillingerne.

## Noget virker ikke. Hvor spørger jeg?

[Fejlfinding](/troubleshooting/) gennemgår meddelelserne og de sædvanlige
årsager. Skriv til [contact@kepuli.tv](mailto:contact@kepuli.tv), hvis det ikke hjælper. Ved en fejl opretter du en [GitHub-sag](https://github.com/BigTimeSam/kepuli-tv/issues)
med din browser eller enhed og trinene, og udelader dine loginoplysninger.
