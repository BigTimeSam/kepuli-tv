---
title: Frågor och svar | Kepuli-TV – IPTV-spelare
description: Är Kepuli-TV gratis? Ingår det kanaler? Fungerar det på Android och iPhone? Korta svar om IPTV-spelaren för Chrome, Firefox, Edge och Android.
alt: Kepuli-TV spelar en direktsänd kanal bredvid kanallistan
---

# Frågor och svar

Korta svar om Kepuli-TV, den kostnadsfria IPTV-spelaren för Chrome, Firefox,
Edge och Android, med en länk till sidan där stegen finns.

## Är Kepuli-TV gratis?

Ja. Det är gratis och har öppen källkod under MIT-licensen. Det finns inget
konto hos oss och ingen betalversion, och spelaren skickar ingenting till
oss.

## Ingår det kanaler i Kepuli-TV?

Nej. Det är enbart en spelare. Den levereras utan kanaler, spellistor och
media och spelar ingenting förrän du lägger till ett konto eller en
spellista från din egen leverantör. Vi varken säljer, tillhandahåller eller
rekommenderar IPTV-abonnemang.

## Vilka webbläsare fungerar det i?

Google Chrome 116 eller senare, Mozilla Firefox 130 eller senare och
Microsoft Edge på en dator, Firefox för Android 142 eller senare, och Orion på
iPhone. Se
[Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) och [iPhone](/iptv-player-iphone/).

## Har Kepuli-TV någon koppling till en IPTV-leverantör?

Nej, och inte heller till något annat företag: det är ett oberoende projekt.
Använd det bara för innehåll du har rätt att se.

## Fungerar det på Android?

Ja. Kepuli-TV finns som en egen app för Android-telefoner och surfplattor och
testas på Google Play: du går med i testet i tre steg, som finns på
[Android-appens sida](/iptv-app-android/). Det fungerar också i
[Firefox för Android](/iptv-player-android/). Chrome för Android installerar
inga tillägg.

## Fungerar det på Android TV och Google TV?

Ja, som samma [Android-app](/iptv-app-android/), styrd med fjärrkontrollen.
Du går med i testet på en telefon eller dator och installerar appen från tv:ns
egen Play Butik.

## Fungerar det på iPhone?

Ja, i webbläsaren Orion, som installerar Firefox-tillägg på iOS. Safari gör
det inte. Stegen finns på [iPhone-sidan](/iptv-player-iphone/). En egen app
för iPhone och iPad är på väg.

## Hur lägger jag till en M3U-spellista?

Klistra in dess adress i det första fältet, eller välj filen, och tryck på
**Anslut**. Se [M3U-spellistor](/m3u-playlist-player/).

## Hur ansluter jag med Xtream Codes?

Klistra in adressen som din leverantör skickade, eller ange server,
användarnamn och lösenord. Se [Xtream Codes](/xtream-codes-player/).

## Stöds Stalker-portaler och MAC-adresser?

Ja: portalens adress och den MAC-adress som är registrerad på ditt eget
abonnemang. Se [Stalker-portaler](/stalker-portal-player/).

## "Leverantörens server är felinställd": vad betyder det? {#https}

Du angav en adress som börjar med `http://`, men anslutningen byttes till
`https://`, och där svarar servern inte. Ditt användarnamn och lösenord är inte
orsaken, och felet ligger inte i Kepuli-TV.

**Ett exempel.** Din leverantör ger dig adressen `http://tv.panel.example.com`.
Servern svarar där, men domänens inställningar (DNS) innehåller en HTTPS-post
som säger åt webbläsare att använda HTTPS i stället. Webbläsaren lyder och
öppnar `https://tv.panel.example.com`. Servern har inget giltigt certifikat för
det namnet, så anslutningen bryts innan något har laddats.

**Varför fungerar det i en annan spelare?** Många spelare läser inte posten
utan använder adressen som du angav den. En webbläsare följer posten, och ett
tillägg kan inte hindra det. Felet kan också komma och gå, eftersom webbläsaren
inte alltid får posten i tid.

**Vad kan du göra?**

- Be leverantören om en annan adress. Många har flera.
- Säg till leverantören: "Domänen har en HTTPS-post i DNS, men HTTPS fungerar
  inte på servern." De kan lägga till ett certifikat eller ta bort posten.
- Byt inte protokollet till HTTPS i inställningarna: det är just det som inte
  fungerar.

## Finns det en programguide (EPG)?

Ja, med uppspelning i efterhand, programsökning och påminnelser. Se
[programguiden](/iptv-epg-guide/).

## Kan jag se filmer och serier?

Ja. Filmer och serier har egna flikar, med omslag och handling, och du
fortsätter där du slutade. MKV-filer spelas i fliken. Se
[MKV i webbläsaren](/mkv-player-browser/).

## Behöver jag en separat mediaspelare?

Nej. Allt spelas i Kepuli-TV självt. För den sällsynta fil som det inte kan
spela lämnar spelarens meny över strömmen till VLC.

## Kan jag spela in?

Ja: kanalen du tittar på, eller ett program som planeras från guiden.
Inspelning är avstängd tills du slår på den i inställningarna, och
inspelningarna är för eget bruk.

## Var sparas mitt användarnamn och lösenord?

I spelarens egen lagring på din enhet. De når dina andra datorer bara om
du slår på synkronisering och tar med lösenord. Se
[integritetspolicyn](/privacy/).

## Vilka språk finns det på?

Trettio, och du byter i inställningarna.

## Något fungerar inte. Var frågar jag?

[Felsökning](/troubleshooting/) går igenom meddelandena och de vanliga
orsakerna. Skriv till [contact@kepuli.tv](mailto:contact@kepuli.tv) om det inte hjälper. Gäller det en bugg öppnar du ett [ärende på GitHub](https://github.com/BigTimeSam/kepuli-tv/issues)
med din webbläsare eller enhet och stegen, utan dina inloggningsuppgifter.
