---
title: Vprašanja in odgovori | Kepuli-TV – predvajalnik IPTV
description: Je Kepuli-TV brezplačen? Ali vsebuje kanale? Deluje v Androidu in na iPhonu? Kratki odgovori o predvajalniku IPTV za Chrome, Firefox, Edge in Android.
alt: Kepuli-TV predvaja kanal v živo ob seznamu kanalov
---

# Vprašanja in odgovori

Kratki odgovori o Kepuli-TV, brezplačnem predvajalniku IPTV za Chrome,
Firefox, Edge in Android, s povezavo do strani, kjer so koraki.

## Je Kepuli-TV brezplačen?

Da. Je brezplačen in odprtokoden, pod licenco MIT. Ni računa pri nas, ni
plačljive različice in predvajalnik nam ne pošilja ničesar.

## Ali Kepuli-TV vsebuje kanale?

Ne. Je samo predvajalnik. Ne vsebuje kanalov, seznamov predvajanja ne
medijskih vsebin in ne predvaja ničesar, dokler ne dodaš računa ali seznama
predvajanja svojega ponudnika. Naročnin IPTV ne prodajamo, ne ponujamo in ne
priporočamo.

## V katerih brskalnikih deluje?

V Google Chromu 116 ali novejšem, Mozilla Firefoxu 130 ali novejšem in
Microsoft Edgeu na računalniku, v Firefoxu za Android 142 ali novejšem in v
Orionu na iPhonu. Glej [Chrome](/iptv-player-chrome/),
[Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) in [iPhone](/iptv-player-iphone/).

## Je Kepuli-TV povezan s katerim ponudnikom IPTV?

Ne, pa tudi z nobenim drugim podjetjem ne: je neodvisen projekt. Uporabljaj ga
le za vsebine, ki jih smeš gledati.

## Ali deluje v Androidu?

Da. Kepuli-TV je samostojna aplikacija za telefone in tablice z Androidom, v
preizkušanju v Googlu Play: preizkušanju se pridružiš v treh korakih, ki so na
[strani aplikacije za Android](/iptv-app-android/). Deluje tudi v
[Firefoxu za Android](/iptv-player-android/). Chrome za Android razširitev ne
namešča.

## Ali deluje na Android TV in Google TV?

Da, kot ista [aplikacija za Android](/iptv-app-android/), ki jo upravljaš z
daljinskim upravljalnikom. Preizkušanju se pridružiš na telefonu ali
računalniku, aplikacijo pa namestiš iz Trgovine Play na samem televizorju.

## Ali deluje na iPhonu?

Da, v brskalniku Orion, ki v sistemu iOS namešča dodatke za Firefox. Safari
jih ne. Koraki so na [strani za iPhone](/iptv-player-iphone/). Samostojna
aplikacija za iPhone in iPad je v pripravi.

## Kako dodam seznam predvajanja M3U?

Prilepi njegov naslov v prvo polje ali izberi datoteko in pritisni
**Poveži**. Glej [Seznami predvajanja M3U](/m3u-playlist-player/).

## Kako se povežem z Xtream Codes?

Prilepi naslov, ki ti ga je poslal ponudnik, ali vnesi strežnik, uporabniško
ime in geslo. Glej [Xtream Codes](/xtream-codes-player/).

## Ali podpira portale Stalker in naslove MAC?

Da: naslov portala in naslov MAC, ki je registriran za tvojo naročnino. Glej
[Portali Stalker](/stalker-portal-player/).

## "Ponudnikov strežnik je napačno nastavljen": kaj to pomeni? {#https}

Vneseni naslov se začne s `http://`, vendar je bila povezava preklopljena na
`https://`, tam pa strežnik ne odgovarja. Uporabniško ime in geslo nista vzrok
in napaka ni v Kepuli-TV.

**Primer.** Ponudnik ti da naslov `http://tv.panel.example.com`. Strežnik se
tam odziva, vendar je v nastavitvah domene (DNS) zapis HTTPS, ki brskalnikom
naroča, naj uporabijo HTTPS. Brskalnik uboga in odpre
`https://tv.panel.example.com`. Strežnik za to ime nima veljavnega potrdila,
zato se povezava prekine, preden se kar koli naloži.

**Zakaj deluje v drugem predvajalniku?** Številni predvajalniki zapisa ne
berejo in uporabijo naslov tak, kot je vnesen. Brskalnik zapis upošteva in
razširitev tega ne more preprečiti. Napaka se lahko tudi pojavlja in izginja,
ker brskalnik zapisa ne dobi vedno pravočasno.

**Kaj lahko narediš?**

- Ponudnika prosi za drug naslov. Številni jih imajo več.
- Ponudniku povej: "Domena ima v DNS zapis HTTPS, vendar HTTPS na strežniku ne
  deluje." Lahko doda potrdilo ali odstrani zapis.
- V nastavitvah ne spreminjaj protokola v HTTPS: prav ta ne deluje.

## Ali ima programski vodič (EPG)?

Da, s catch-upom, iskanjem oddaj in opomniki. Glej
[programski vodič](/iptv-epg-guide/).

## Ali lahko gledam filme in serije?

Da. Filmi in serije imajo svoja zavihka, z naslovnicami, opisi in mesti za
nadaljevanje, datoteke MKV pa se predvajajo v zavihku. Glej
[MKV v brskalniku](/mkv-player-browser/).

## Ali potrebujem ločen predvajalnik?

Ne. Vse se predvaja v samem Kepuli-TV. Redko datoteko, ki je ne zna
predvajati, meni predvajalnika preda programu VLC.

## Ali lahko snemam?

Da: kanal, ki ga gledaš, ali oddajo, načrtovano iz vodiča. Snemanje je
izklopljeno, dokler ga ne vklopiš v nastavitvah, posnetki pa so za lastno
uporabo.

## Kje sta shranjena moje uporabniško ime in geslo?

V lastni shrambi predvajalnika na tvoji napravi. Do tvojih drugih računalnikov
prideta le, če vklopiš sinhronizacijo in vključiš gesla. Glej
[pravilnik o zasebnosti](/privacy/).

## Katere jezike govori?

Trideset, zamenjaš jih v nastavitvah.

## Nekaj ne deluje. Kje lahko vprašam?

[Odpravljanje težav](/troubleshooting/) razloži sporočila in običajne
vzroke. Če ne pomaga, piši na [contact@kepuli.tv](mailto:contact@kepuli.tv). Za napako odpri [prijavo na GitHubu](https://github.com/BigTimeSam/kepuli-tv/issues),
navedi svoj brskalnik ali napravo in korake, prijavne podatke pa izpusti.
