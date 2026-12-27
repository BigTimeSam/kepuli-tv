---
title: Depanare: probleme de conectare și redare | Kepuli-TV
description: Conectarea eșuează, un canal nu pornește sau imaginea sacadează? Ce înseamnă mesajele din Kepuli-TV, cauzele probabile și ce să încerci mai întâi.
alt: Kepuli-TV redă un canal în direct lângă lista de canale
---

# Depanare

Ce înseamnă mesajele din Kepuli-TV, ce le provoacă de obicei și ce să încerci,
începând cu cele mai probabile. Majoritatea problemelor vin de la adresă, de la
permisiunea browserului sau de la serverul furnizorului.

## Conectarea eșuează: ce verific mai întâi?

1. **Lipește, nu tasta.** Copiază adresa întreagă din mesajul furnizorului, de
   la `http` până la capăt. Kepuli-TV își dă seama din ea ce fel de conexiune
   este.
2. **Permite accesul.** Browserul întreabă dacă Kepuli-TV poate ajunge la
   serverul furnizorului tău. Fără **Permite** nu se poate încărca nimic.
3. **Oprește VPN-ul** sau pornește-l și încearcă din nou. Unii furnizori refuză
   conexiunile prin VPN, alții funcționează doar din anumite țări.
4. **Încearcă aceleași date în alt player sau pe alt dispozitiv.** Dacă nici
   acolo nu merg, problema este la cont sau la server, iar furnizorul te poate
   ajuta.

## „Serverul nu a răspuns”

Nu s-a putut ajunge deloc la server. Cauzele obișnuite:

- o adresă sau un port scrise greșit, ori `https` acolo unde furnizorul
  folosește `http`, sau invers
- browserul nu a primit permisiunea de a ajunge la server: atunci mesajul
  spune asta, iar **Permite accesul** este primul buton
- un VPN, un firewall, un filtru DNS sau furnizorul de internet blochează
  serverul
- serverul furnizorului este căzut: încearcă din nou peste câteva minute

## „Serverul nu a acceptat acest nume de utilizator și această parolă”

Copiază din nou numele de utilizator și parola din mesajul furnizorului:
literele mari și mici contează, iar un spațiu la sfârșit se copiază ușor odată
cu ele. Dacă sunt corecte, întreabă furnizorul dacă este activ contul. Când un
abonament a expirat, playerul îți spune data.

## „Serverul a refuzat accesul”

Serverul a răspuns, dar nu a lăsat nimic să treacă. De obicei este un blocaj pe
țară, un VPN sau prea multe încercări într-un timp scurt. Încearcă fără VPN sau
prin altă țară, așteaptă câteva minute și întreabă furnizorul ce adresă să
folosești acolo unde ești.

Unele servere lasă să intre doar playerele pe care le cunosc. Dacă furnizorul
îți spune să folosești un anumit **User-Agent**, scrie-l în setările conexiunii,
la **Setări avansate** (de la versiunea 1.22.0).

## „Această adresă nu răspunde ca un server Xtream Codes”

Adresa duce undeva, dar nu la un server Xtream Codes. Verifică serverul și
portul. Dacă furnizorul ți-a dat o adresă de playlist, alege **Adresa playlistului (M3U)** și
lipește-o întreagă acolo. Începând cu versiunea 1.21.0, un cont nou al cărui
server are doar un playlist se conectează singur prin el. Vezi
[Xtream Codes](/xtream-codes-player/) și
[playlisturi M3U](/m3u-playlist-player/).

## „Adresa nu a întors un playlist M3U”

Serverul a trimis o pagină web sau un mesaj de eroare în locul playlistului:
adesea o pagină de autentificare, un anunț de cont expirat sau răspunsul la o
adresă trunchiată. Deschide adresa într-o filă a browserului. Un playlist se
salvează ca fișier sau apare ca text care începe cu `#EXTM3U`; o pagină
înseamnă că îți trebuie altă adresă de la furnizor.

## Portalul Stalker nu se conectează

Verifică dacă adresa portalului este cea dată de furnizor, care se termină
adesea în `/c/`, și dacă adresa MAC este cea înregistrată la abonamentul tău. O
adresă MAC funcționează de obicei pe un singur dispozitiv deodată. Vezi
[portaluri Stalker](/stalker-portal-player/).

## Ce fel de conexiune am?

- O singură adresă lungă cu `username=` și `password=` în ea: lipește-o așa cum
  este.
- Server, nume de utilizator și parolă separate: **Server și date de autentificare (Xtream Codes)**.
- O adresă care se termină în `.m3u` sau `.m3u8`, ori un fișier: **Adresa playlistului (M3U)**.
- O adresă de portal și o adresă MAC: **Portal Stalker (adresă MAC)**.

Dacă nu ai niciuna dintre acestea, îți trebuie mai întâi un abonament sau un
playlist: Kepuli-TV este doar un player și nu vine cu canale. Un serviciu care
oferă numai o aplicație sau un site propriu nu poate fi adăugat.

## Listele se încarcă, dar un canal nu pornește

- **Încearcă alt canal.** Dacă doar unul nu merge, probabil este căzut la
  furnizor.
- **„Este necesară permisiunea”** înseamnă că fluxul vine de pe alt server: alege **Permite accesul**, sau
  **Permite toate adresele** când canalul te trimite mai departe la un server pe care browserul
  nu îl numește.
- **Schimbă modul de redare** de sub imagine din **Automat** în **TS** sau
  **HLS**.
- **Închide celelalte dispozitive.** Multe abonamente permit o singură conexiune
  deodată.
- **„Nicio emisie în acest moment”** înseamnă că furnizorul a trimis un anunț sau un clip în locul
  canalului, de exemplu pentru că nu este difuzat în țara ta.

## Imaginea sacadează sau se oprește

Alege o imagine mai mică lângă modul de redare, dacă acel canal are mai multe
dimensiuni. Încearcă un cablu sau un loc mai aproape de router, iar canalul la o
oră mai liniștită: serverul furnizorului este adesea cel mai aglomerat seara. În
setările browserului, verifică dacă accelerarea grafică este pornită.
**Arată statisticile fluxului peste imagine**, din setări, arată rezoluția și rata de biți.

## Un film nu are sunet sau nu pornește

Browserele nu redau toate formatele. Kepuli-TV despachetează fișierele MKV și
decodează singur sunetul AC-3, E-AC-3 și DTS, dar câteva fișiere îl depășesc:
meniul ☰ de sub imagine le trimite la VLC. Vezi
[MKV în browser](/mkv-player-browser/).

## Listele sunt vechi sau lipsește ceva

În **Setări › Cont și date**, deschide **Gestionează datele stocate** și alege **Reîmprospătează listele**. O categorie pe
care ai ascuns-o rămâne ascunsă până o afișezi din nou.

## Nimic de aici nu a ajutat

Scrie la [contact@kepuli.tv](mailto:contact@kepuli.tv) sau deschide o
[sesizare pe GitHub](https://github.com/BigTimeSam/kepuli-tv/issues). Spune-ne browserul sau dispozitivul,
versiunea de Kepuli-TV, tipul conexiunii și mesajul pe care l-ai văzut. Nu
include numele de utilizator, parola și nicio adresă care le conține.
