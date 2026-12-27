---
title: Felsökning: problem med anslutning och uppspelning | Kepuli-TV
description: Anslutningen misslyckas, en kanal spelas inte eller bilden hackar? Vad meddelandena i Kepuli-TV betyder, troliga orsaker och vad du kan prova först.
alt: Kepuli-TV spelar en direktsänd kanal bredvid kanallistan
---

# Felsökning

Vad meddelandena i Kepuli-TV betyder, vad de oftast beror på och vad du kan
prova, det troligaste först. De flesta problemen beror på adressen, webbläsarens
behörighet eller leverantörens server.

## Anslutningen misslyckas: vad kontrollerar jag först?

1. **Klistra in, skriv inte.** Kopiera hela adressen ur leverantörens
   meddelande, från `http` till slutet. Kepuli-TV räknar av den ut vilken sorts
   anslutning det är.
2. **Ge åtkomst.** Webbläsaren frågar om Kepuli-TV får nå leverantörens
   server. Utan **Tillåt** kan ingenting laddas.
3. **Stäng av VPN-tjänsten**, eller slå på den, och försök igen. En del
   leverantörer nekar anslutningar via VPN, andra fungerar bara från vissa länder.
4. **Prova samma uppgifter i en annan spelare eller på en annan enhet.** Om de
   inte fungerar där heller ligger felet i kontot eller servern, och
   leverantören kan hjälpa.

## ”Servern svarade inte”

Servern gick inte att nå alls. Vanliga orsaker:

- fel i adressen eller porten, eller `https` där leverantören använder `http`,
  eller tvärtom
- webbläsaren har inte fått nå servern: då säger meddelandet det, och
  **Ge åtkomst** är den första knappen
- VPN, en brandvägg, ett DNS-filter eller din internetleverantör blockerar
  servern
- leverantörens server ligger nere: försök igen om några minuter

## ”Servern godtog inte det här användarnamnet och lösenordet”

Kopiera användarnamnet och lösenordet på nytt ur leverantörens meddelande:
stora och små bokstäver spelar roll, och ett mellanslag i slutet följer lätt
med. Om de stämmer, fråga leverantören om kontot är aktivt. Har en prenumeration
gått ut får du veta det, med datum.

## ”Servern nekade åtkomst”

Servern svarade men släppte inte igenom något. Det är oftast en spärr efter
land, en VPN-tjänst eller för många försök på kort tid. Prova utan VPN eller via
ett annat land, vänta några minuter och fråga leverantören vilken adress du ska
använda där du är.

Vissa servrar släpper också bara in spelare som de känner till. Ber leverantören
dig använda en viss **User-Agent** skriver du den i anslutningens inställningar,
under **Avancerade inställningar** (från version 1.22.0).

## ”Den här adressen svarar inte som en Xtream Codes-server”

Adressen leder någonstans, men inte till en Xtream Codes-server. Kontrollera
servern och porten. Om du fick en spellisteadress av leverantören, välj
**Spellistans adress (M3U)** och klistra in hela adressen där. Från version
1.21.0 ansluts ett nytt konto vars server bara har en spellista av sig självt
via den. Se [Xtream Codes](/xtream-codes-player/) och
[M3U-spellistor](/m3u-playlist-player/).

## ”Adressen gav ingen M3U-spellista”

Servern skickade en webbsida eller ett felmeddelande i stället för spellistan:
ofta en inloggningssida, ett besked om att kontot har gått ut, eller så var
adressen avklippt. Öppna adressen i en webbläsarflik. En spellista sparas som en
fil eller visas som text som börjar med `#EXTM3U`; en webbsida betyder att du
behöver en annan adress av leverantören.

## Stalker-portalen ansluter inte

Kontrollera att portalens adress är den leverantören gav, ofta med `/c/` i
slutet, och att MAC-adressen är den som är registrerad för din prenumeration. En
MAC-adress fungerar oftast på en enhet åt gången. Se
[Stalker-portaler](/stalker-portal-player/).

## Vilken sorts anslutning har jag?

- En lång adress med `username=` och `password=` i: klistra in den som den är.
- Server, användarnamn och lösenord var för sig: **Server och inloggning
  (Xtream Codes)**.
- En adress som slutar på `.m3u` eller `.m3u8`, eller en fil: **Spellistans
  adress (M3U)**.
- En portaladress och en MAC-adress: **Stalker-portal (MAC-adress)**.

Har du inget av detta behöver du först en prenumeration eller en spellista:
Kepuli-TV är bara en spelare och har inga kanaler med sig. En tjänst som bara
erbjuder en egen app eller webbplats går inte att lägga till.

## Listorna laddas, men en kanal spelas inte

- **Prova en annan kanal.** Om bara en inte fungerar ligger den troligen nere
  hos leverantören.
- **”Behörighet krävs”** betyder att strömmen kommer från en annan server: välj
  **Ge åtkomst**, eller **Tillåt alla adresser** när kanalen skickar dig vidare
  till en server som webbläsaren inte namnger.
- **Byt uppspelningsläge** under bilden från **Automatisk** till **TS** eller
  **HLS**.
- **Stäng de andra enheterna.** Många prenumerationer tillåter en anslutning åt
  gången.
- **”Ingen sändning just nu”** betyder att leverantören skickade ett besked
  eller ett klipp i stället för kanalen, till exempel för att den inte visas i
  ditt land.

## Bilden hackar eller stannar

Välj en mindre bild bredvid uppspelningsläget, om kanalen har flera storlekar.
Prova en nätverkskabel eller en plats närmare routern, och kanalen vid en
lugnare tid: leverantörens server är ofta mest belastad på kvällen. Kontrollera
i webbläsarens inställningar att maskinvaruacceleration är på. **Visa
strömstatistik över bilden** i inställningarna visar upplösningen och
bithastigheten.

## En film saknar ljud eller spelas inte

Webbläsare spelar inte alla format. Kepuli-TV packar själv upp MKV-filer och
avkodar AC-3-, E-AC-3- och DTS-ljud, men några filer klarar den inte: ☰-menyn
under bilden lämnar dem till VLC. Se [MKV i webbläsaren](/mkv-player-browser/).

## Listorna är gamla, eller något saknas

Öppna **Hantera lagrad data** under **Inställningar › Konto och data** och välj
**Uppdatera listor**. En kategori du har dolt förblir dold tills du visar den
igen.

## Inget av detta hjälpte

Skriv till [contact@kepuli.tv](mailto:contact@kepuli.tv) eller öppna ett
[ärende på GitHub](https://github.com/BigTimeSam/kepuli-tv/issues). Berätta vilken webbläsare eller enhet du har,
versionen av Kepuli-TV, sorten av anslutning och meddelandet du såg. Lämna bort
ditt användarnamn, ditt lösenord och adresser som innehåller dem.
