---
title: Întrebări și răspunsuri | Kepuli-TV – Player IPTV
description: Este Kepuli-TV gratuit? Vine cu canale? Merge pe Android și pe iPhone? Răspunsuri scurte despre playerul IPTV pentru Chrome, Firefox, Edge și Android.
alt: Kepuli-TV redă un canal în direct lângă lista de canale
---

# Întrebări și răspunsuri

Răspunsuri scurte despre Kepuli-TV, playerul IPTV gratuit pentru Chrome,
Firefox, Edge și Android, cu un link către pagina care descrie pașii.

## Este Kepuli-TV gratuit?

Da. Este gratuit și open source, sub licența MIT. Nu există cont la noi și
nici versiune plătită, iar playerul nu ne trimite nimic.

## Vine Kepuli-TV cu canale?

Nu. Este doar un player. Nu vine cu canale, playlisturi sau conținut media
și nu redă nimic până nu adaugi un cont sau un playlist de la propriul tău
furnizor. Nu vindem, nu oferim și nu recomandăm abonamente IPTV.

## În ce browsere merge?

Google Chrome 116 sau mai nou, Mozilla Firefox 130 sau mai nou și Microsoft
Edge pe calculator, Firefox pentru Android 142 sau mai nou și Orion pe iPhone.
Vezi [Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) și [iPhone](/iptv-player-iphone/).

## Are Kepuli-TV vreo legătură cu vreun furnizor IPTV?

Nu, și nici cu vreo altă companie: este un proiect independent. Folosește-l
doar pentru conținut pe care ai dreptul să-l vezi.

## Merge pe Android?

Da. Kepuli-TV este o aplicație de sine stătătoare pentru telefoane și tablete
cu Android, în testare pe Google Play: te înscrii la testare în trei pași,
descriși pe [pagina aplicației pentru Android](/iptv-app-android/). Merge și
în [Firefox pentru Android](/iptv-player-android/). Chrome pentru Android nu
instalează extensii.

## Merge pe Android TV și Google TV?

Da, ca aceeași [aplicație pentru Android](/iptv-app-android/), folosită cu
telecomanda. Te înscrii la testare pe un telefon sau pe un calculator și
instalezi aplicația din Magazin Play de pe televizor.

## Merge pe iPhone?

Da, în browserul Orion, care instalează suplimente Firefox pe iOS. Safari nu o
face. Pașii sunt pe [pagina despre iPhone](/iptv-player-iphone/). O aplicație
proprie pentru iPhone și iPad va apărea în curând.

## Cum adaug un playlist M3U?

Lipește adresa lui în primul câmp sau alege fișierul, apoi apasă
**Conectează**. Vezi [Playlisturi M3U](/m3u-playlist-player/).

## Cum mă conectez cu Xtream Codes?

Lipește adresa trimisă de furnizor sau introdu serverul, numele de
utilizator și parola. Vezi [Xtream Codes](/xtream-codes-player/).

## Acceptă portaluri Stalker și adrese MAC?

Da: adresa portalului și adresa MAC înregistrată pe propriul tău
abonament. Vezi [Portaluri Stalker](/stalker-portal-player/).

## "Serverul furnizorului este configurat greșit": ce înseamnă? {#https}

Ai introdus o adresă care începe cu `http://`, dar conexiunea a fost trecută pe
`https://`, iar acolo serverul nu răspunde. Numele de utilizator și parola nu
sunt cauza, iar greșeala nu este în Kepuli-TV.

**Un exemplu.** Furnizorul îți dă adresa `http://tv.panel.example.com`.
Serverul răspunde acolo, dar setările domeniului (DNS) conțin o înregistrare
HTTPS, care le spune browserelor să folosească HTTPS. Browserul ascultă și
deschide `https://tv.panel.example.com`. Serverul nu are un certificat valid
pentru acest nume, așa că legătura se întrerupe înainte să se încarce ceva.

**De ce funcționează în alt player?** Multe playere nu citesc înregistrarea și
folosesc adresa așa cum ai introdus-o. Un browser urmează înregistrarea, iar o
extensie nu poate împiedica asta. Greșeala poate și să apară și să dispară,
fiindcă browserul nu primește mereu înregistrarea la timp.

**Ce poți face?**

- Cere-i furnizorului altă adresă. Mulți au mai multe.
- Spune-i furnizorului: "Domeniul are o înregistrare DNS HTTPS, dar HTTPS nu
  funcționează pe server." Poate adăuga un certificat sau poate șterge
  înregistrarea.
- Nu schimba protocolul pe HTTPS în setări: tocmai el nu funcționează.

## Există un ghid de programe (EPG)?

Da, cu catch-up, căutare de emisiuni și mementouri. Vezi
[ghidul de programe](/iptv-epg-guide/).

## Pot urmări filme și seriale?

Da. Filmele și serialele au file proprii, cu coperți, descrieri și puncte
de reluare, iar fișierele MKV se redau în filă. Vezi
[MKV în browser](/mkv-player-browser/).

## Am nevoie de un player media separat?

Nu. Totul se redă chiar în Kepuli-TV. Pentru rarele fișiere pe care nu le
poate reda, meniul playerului predă fluxul către VLC.

## Pot înregistra?

Da: canalul pe care îl urmărești sau o emisiune programată din ghid.
Înregistrarea este oprită până o activezi din setări, iar înregistrările
sunt pentru uz personal.

## Unde sunt păstrate numele de utilizator și parola?

În stocarea proprie a playerului, pe dispozitivul tău. Ajung pe celelalte
calculatoare ale tale doar dacă pornești sincronizarea și incluzi parolele.
Vezi [politica de confidențialitate](/privacy/).

## Ce limbi vorbește?

Treizeci, pe care le schimbi din setări.

## Ceva nu merge. Unde întreb?

Pagina de [depanare](/troubleshooting/) trece prin mesaje și prin cauzele
obișnuite. Dacă nu ajută, scrie la [contact@kepuli.tv](mailto:contact@kepuli.tv). Pentru o eroare, deschide o [sesizare pe GitHub](https://github.com/BigTimeSam/kepuli-tv/issues)
cu browserul sau dispozitivul folosit și pașii, fără datele tale de autentificare.
