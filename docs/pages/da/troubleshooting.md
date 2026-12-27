---
title: Fejlfinding: problemer med forbindelse og afspilning | Kepuli-TV
description: Forbindelsen mislykkes, en kanal spiller ikke, eller billedet hakker? Hvad meddelelserne i Kepuli-TV betyder, de sandsynlige årsager og hvad du prøver først.
alt: Kepuli-TV afspiller en live-kanal ved siden af kanallisten
---

# Fejlfinding

Hvad meddelelserne i Kepuli-TV betyder, hvad der som regel forårsager dem, og
hvad du kan prøve, det mest sandsynlige først. De fleste problemer skyldes
adressen, browserens tilladelse eller udbyderens server.

## Forbindelsen mislykkes: hvad tjekker jeg først?

1. **Sæt ind, skriv ikke af.** Kopiér hele adressen fra udbyderens besked, fra
   `http` til slutningen. Kepuli-TV regner ud fra den, hvilken slags
   forbindelse det er.
2. **Giv adgang.** Browseren spørger, om Kepuli-TV må kontakte din udbyders
   server. Uden **Tillad** kan intet indlæses.
3. **Slå din VPN fra**, eller til, og prøv igen. Nogle udbydere afviser
   forbindelser gennem en VPN, andre virker kun fra bestemte lande.
4. **Prøv de samme oplysninger i en anden afspiller eller på en anden enhed.**
   Virker de heller ikke der, ligger fejlen i kontoen eller på serveren, og din
   udbyder kan hjælpe.

## "Serveren svarede ikke"

Serveren kunne slet ikke nås. De sædvanlige årsager:

- en tastefejl i adressen eller porten, eller `https`, hvor udbyderen bruger
  `http`, eller omvendt
- browseren har ikke fået lov til at kontakte serveren: så står det i
  meddelelsen, og **Giv adgang** er den første knap
- en VPN, en firewall, et DNS-filter eller din internetudbyder blokerer serveren
- udbyderens server er nede: prøv igen om et par minutter

## "Serveren godtog ikke dette brugernavn og denne adgangskode"

Kopiér brugernavnet og adgangskoden igen fra udbyderens besked: store og små
bogstaver betyder noget, og et mellemrum til sidst kommer let med. Er de
rigtige, så spørg udbyderen, om kontoen er aktiv. Er et abonnement udløbet, får
du datoen at vide.

## "Serveren nægtede adgang"

Serveren svarede, men lukkede intet igennem. Det er som regel en blokering efter
land, en VPN eller for mange forsøg på kort tid. Prøv uden VPN'en eller gennem
et andet land, vent et par minutter, og spørg udbyderen, hvilken adresse du skal
bruge, hvor du er.

Nogle servere lukker også kun afspillere ind, som de kender. Beder din udbyder
dig bruge en bestemt **User-Agent**, så skriv den i forbindelsens indstillinger
under **Avancerede indstillinger** (fra version 1.22.0).

## "Denne adresse svarer ikke som en Xtream Codes-server"

Adressen fører et sted hen, men ikke til en Xtream Codes-server. Tjek serveren
og porten. Har din udbyder givet dig adressen på en afspilningsliste, så vælg
**Afspilningslistens adresse (M3U)**, og indsæt hele adressen der. Fra version
1.21.0 bliver en ny konto, hvis server kun har en afspilningsliste, af sig selv
forbundet gennem den. Se [Xtream Codes](/xtream-codes-player/) og
[M3U-afspilningslister](/m3u-playlist-player/).

## "Adressen gav ingen M3U-afspilningsliste"

Serveren sendte en webside eller en fejlmeddelelse i stedet for
afspilningslisten: ofte en loginside, en besked om en udløbet konto eller svaret
på en afskåret adresse. Åbn adressen i en browserfane. En afspilningsliste gemmes
som en fil eller vises som tekst, der begynder med `#EXTM3U`; en side betyder, at
du skal have en anden adresse af din udbyder.

## Stalker-portalen vil ikke forbinde

Tjek, at portalens adresse er den, din udbyder gav dig (den ender ofte på
`/c/`), og at MAC-adressen er den, der er registreret til dit abonnement. En
MAC-adresse virker som regel på én enhed ad gangen. Se
[Stalker-portaler](/stalker-portal-player/).

## Hvilken slags forbindelse har jeg?

- Én lang adresse med `username=` og `password=` i: indsæt den, som den er.
- En server, et brugernavn og en adgangskode hver for sig: **Server og
  loginoplysninger (Xtream Codes)**.
- En adresse, der ender på `.m3u` eller `.m3u8`, eller en fil:
  **Afspilningslistens adresse (M3U)**.
- En portaladresse og en MAC-adresse: **Stalker-portal (MAC-adresse)**.

Har du ingen af dem, skal du først have et abonnement eller en afspilningsliste:
Kepuli-TV er kun en afspiller, og der følger ingen kanaler med. En udbyder, der
kun tilbyder sin egen app eller sit eget websted, kan ikke tilføjes.

## Listerne indlæses, men en kanal spiller ikke

- **Prøv en anden kanal.** Er det kun én, der ikke virker, er den sandsynligvis
  nede hos udbyderen.
- **"Tilladelse påkrævet"** betyder, at streamen kommer fra en anden server:
  vælg **Giv adgang**, eller **Tillad alle adresser**, når kanalen sender dig
  videre til en server, browseren ikke nævner.
- **Skift afspilningstilstanden** under billedet fra **Automatisk** til **TS**
  eller **HLS**.
- **Luk de andre enheder.** Mange abonnementer tillader én forbindelse ad
  gangen.
- **"Ingen udsendelse lige nu"** betyder, at udbyderen har sendt en besked eller
  et klip i stedet for kanalen, for eksempel fordi den ikke vises i dit land.

## Billedet hakker eller går i stå

Vælg et mindre billede ved siden af afspilningstilstanden, hvis kanalen findes i
flere størrelser. Prøv et kabel eller et sted tættere på routeren, og prøv
kanalen på et roligere tidspunkt: udbyderens server har ofte mest travlt om
aftenen. Se i browserens indstillinger, at grafikacceleration er slået til.
**Vis streamstatistik over billedet** i indstillingerne viser opløsningen og
bitraten.

## En film har ingen lyd eller vil ikke afspille

Browsere kan ikke afspille alle formater. Kepuli-TV pakker selv MKV-filer ud og
afkoder AC-3-, E-AC-3- og DTS-lyd, men enkelte filer kan den ikke klare: menuen
☰ under billedet giver dem videre til VLC. Se
[MKV i browseren](/mkv-player-browser/).

## Listerne er gamle, eller der mangler noget

Under **Indstillinger › Konto og data** skal du åbne **Administrer gemte data**
og vælge **Opdater lister**. En kategori, du har skjult, forbliver skjult, indtil
du viser den igen.

## Intet her hjalp

Skriv til [contact@kepuli.tv](mailto:contact@kepuli.tv), eller opret en [GitHub-sag](https://github.com/BigTimeSam/kepuli-tv/issues). Oplys din browser eller enhed,
versionen af Kepuli-TV, typen af forbindelse og den meddelelse, du så. Udelad dit
brugernavn, din adgangskode og enhver adresse, hvor de indgår.
