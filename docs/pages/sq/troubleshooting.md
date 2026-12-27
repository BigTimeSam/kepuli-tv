---
title: Zgjidhja e problemeve: lidhja dhe luajtja | Kepuli-TV
description: Lidhja dështon, një kanal nuk luhet apo figura ngec? Çfarë do të thotë çdo mesazh në Kepuli-TV, shkaqet e mundshme dhe çfarë të provosh së pari.
alt: Kepuli-TV duke luajtur një kanal drejtpërdrejt pranë listës së kanaleve
---

# Zgjidhja e problemeve

Çfarë do të thonë mesazhet në Kepuli-TV, çfarë i shkakton zakonisht dhe
çfarë të provosh, duke nisur nga më e mundshmja. Shumica e problemeve vijnë
nga adresa, leja e shfletuesit ose serveri i ofruesit.

## Lidhja dështon: çfarë të kontrolloj së pari?

1. **Ngjite, mos e shkruaj.** Kopjo të gjithë adresën nga mesazhi i
   ofruesit, nga `http` deri në fund. Kepuli-TV kupton prej saj se çfarë
   lloji lidhjeje është.
2. **Lejo qasjen.** Shfletuesi pyet nëse Kepuli-TV mund të lidhet me serverin
   e ofruesit tënd. Pa **Lejo** nuk mund të ngarkohet asgjë.
3. **Fike VPN-në**, ose ndize, dhe provo sërish. Disa ofrues i refuzojnë
   lidhjet përmes VPN-së, te të tjerë funksionojnë vetëm nga disa shtete.
4. **Provo të njëjtat të dhëna në një luajtës tjetër ose në një pajisje
   tjetër.** Nëse as atje nuk punojnë, faji është te llogaria ose serveri dhe
   ofruesi yt mund të të ndihmojë.

## „Serveri nuk u përgjigj“

Serveri nuk u arrit fare. Shkaqet e zakonshme:

- adresë ose portë e shkruar gabim, ose `https` aty ku ofruesi përdor `http`,
  apo anasjelltas
- shfletuesit nuk i është lejuar të lidhet me serverin: mesazhi e thotë këtë
  dhe **Lejo qasjen** është butoni i parë
- një VPN, firewall, filtër DNS ose ofruesi yt i internetit e bllokon
  serverin
- serveri i ofruesit është jashtë funksionit: provo sërish pas disa minutash

## „Serveri nuk e pranoi këtë emër përdoruesi dhe fjalëkalim“

Kopjo sërish emrin e përdoruesit dhe fjalëkalimin nga mesazhi i ofruesit:
shkronjat e mëdha dhe të vogla kanë rëndësi, dhe një hapësirë në fund
kopjohet lehtë bashkë me to. Nëse janë të sakta, pyet ofruesin nëse llogaria
është aktive. Për një abonim të skaduar tregohet data e skadimit.

## „Serveri e refuzoi qasjen“

Serveri u përgjigj, por nuk lejoi asgjë të kalonte. Zakonisht është bllokim
sipas shtetit, një VPN ose shumë përpjekje brenda pak kohe. Provo pa VPN ose
përmes një shteti tjetër, prit disa minuta dhe pyet ofruesin cilën adresë të
përdorësh aty ku je.

Disa serverë lejojnë vetëm luajtësit që njohin. Nëse ofruesi të thotë të
përdorësh një **User-Agent** të caktuar, shkruaje te cilësimet e lidhjes, nën
**Cilësime të përparuara** (nga versioni 1.22.0).

## „Kjo adresë nuk përgjigjet si server Xtream Codes“

Adresa çon diku, por jo te një server Xtream Codes. Kontrollo serverin dhe
portën. Nëse ofruesi të ka dhënë adresën e një liste, zgjidh
**Adresa e listës (M3U)** dhe ngjite të plotë atje. Nga versioni 1.21.0 e
tutje, një llogari e re, serveri i së cilës ka vetëm listë, lidhet përmes saj
vetvetiu. Shih [Xtream Codes](/xtream-codes-player/) dhe
[Listat M3U](/m3u-playlist-player/).

## „Adresa nuk ktheu një listë M3U“

Në vend të listës, serveri dërgoi një faqe interneti ose një mesazh gabimi:
shpesh një faqe hyrjeje, një njoftim për llogari të skaduar, ose adresa ishte
e prerë. Hape adresën në një skedë të shfletuesit. Lista ruhet si skedar ose
shfaqet si tekst që fillon me `#EXTM3U`; një faqe interneti do të thotë se të
duhet një adresë tjetër nga ofruesi.

## Portali Stalker nuk lidhet

Kontrollo që adresa e portalit është ajo që të ka dhënë ofruesi, shpesh
mbaron me `/c/`, dhe që adresa MAC është ajo e regjistruar për abonimin tënd.
Një adresë MAC zakonisht punon në një pajisje në të njëjtën kohë. Shih
[Portalet Stalker](/stalker-portal-player/).

## Çfarë lloji lidhjeje kam?

- Një adresë e gjatë me `username=` dhe `password=` brenda: ngjite ashtu siç
  është.
- Serveri, emri i përdoruesit dhe fjalëkalimi veç e veç:
  **Serveri dhe kredencialet (Xtream Codes)**.
- Një adresë që mbaron me `.m3u` ose `.m3u8`, ose një skedar:
  **Adresa e listës (M3U)**.
- Adresa e portalit dhe një adresë MAC: **Portal Stalker (adresa MAC)**.

Nëse nuk ke asnjë nga këto, të duhet më parë një abonim ose një listë:
Kepuli-TV është vetëm një luajtës dhe nuk vjen me kanale. Një ofrues që ofron
vetëm aplikacionin ose faqen e vet nuk mund të shtohet.

## Listat ngarkohen, por një kanal nuk luhet

- **Provo një kanal tjetër.** Nëse dështon vetëm një, ka gjasa të jetë jashtë
  funksionit te ofruesi.
- **„Nevojitet leje“** do të thotë se transmetimi vjen nga një server tjetër:
  zgjidh **Lejo qasjen**, ose **Lejo të gjitha adresat** kur kanali të dërgon
  te një server që shfletuesi nuk e emërton.
- **Ndrysho mënyrën e luajtjes** nën pamje nga **Automatike** në **TS** ose
  **HLS**.
- **Mbylli pajisjet e tjera.** Shumë abonime lejojnë vetëm një lidhje në të
  njëjtën kohë.
- **„Nuk ka transmetim tani“** do të thotë se ofruesi dërgoi një njoftim ose
  një klip në vend të kanalit, për shembull sepse nuk shfaqet në shtetin tënd.

## Figura ngec ose ndalet

Nëse kanali ka disa madhësi figure, zgjidh një më të vogël pranë mënyrës së
luajtjes. Provo me kabllo ose më afër routerit, dhe kanalin në një orë më të
qetë: serveri i ofruesit shpesh është më i ngarkuari në mbrëmje. Te cilësimet
e shfletuesit shiko që përshpejtimi grafik të jetë i ndezur.
**Shfaq statistikat e transmetimit mbi pamje** te cilësimet tregon
rezolucionin dhe shpejtësinë e të dhënave.

## Një film nuk ka zë ose nuk luhet

Shfletuesit nuk luajnë çdo format. Kepuli-TV i shpaketon vetë skedarët MKV
dhe dekodon zërin AC-3, E-AC-3 dhe DTS, por disa skedarë janë përtej
mundësive të tij: menyja ☰ nën pamje ia kalon ata VLC-së. Shih
[MKV në shfletues](/mkv-player-browser/).

## Listat janë të vjetra, ose diçka mungon

Te **Cilësimet › Llogaria dhe të dhënat**, hap
**Menaxhimi i të dhënave të ruajtura** dhe zgjidh **Rifresko listat**. Një
kategori që ke fshehur qëndron e fshehur derisa ta shfaqësh sërish.

## Asgjë këtu nuk ndihmoi

Shkruaj te [contact@kepuli.tv](mailto:contact@kepuli.tv) ose hap një
[çështje në GitHub](https://github.com/BigTimeSam/kepuli-tv/issues). Na trego shfletuesin ose
pajisjen, versionin e Kepuli-TV, llojin e lidhjes dhe mesazhin që pe. Mos e
përfshi emrin e përdoruesit, fjalëkalimin dhe asnjë adresë që i përmban.
