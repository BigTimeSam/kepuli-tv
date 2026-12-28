---
title: Otázky a odpovědi | Kepuli-TV – IPTV přehrávač
description: Je Kepuli-TV zdarma? Obsahuje kanály? Funguje na Androidu a na iPhonu? Krátké odpovědi o IPTV přehrávači pro Chrome, Firefox, Edge a Android.
alt: Kepuli-TV přehrává živý kanál vedle seznamu kanálů
---

# Otázky a odpovědi

Krátké odpovědi o Kepuli-TV, bezplatném IPTV přehrávači pro Chrome, Firefox,
Edge a Android, s odkazem na stránku, kde je postup.

## Je Kepuli-TV zdarma?

Ano. Je zdarma a s otevřeným kódem pod licencí MIT. U nás si nezakládáš
žádný účet, placená verze neexistuje a přehrávač nám nic neposílá.

## Jsou v Kepuli-TV nějaké kanály?

Ne. Je to pouze přehrávač. Nejsou v něm žádné kanály, playlisty ani média a
nepřehraje nic, dokud nepřidáš účet nebo playlist od vlastního
poskytovatele. IPTV předplatné neprodáváme, neposkytujeme ani nedoporučujeme.

## Ve kterých prohlížečích běží?

Na počítači v Google Chrome 116 nebo novějším, v Mozilla Firefoxu 130 nebo
novějším a v Microsoft Edge, dále ve Firefoxu pro Android 142 nebo novějším a
v Orionu na iPhonu. Viz [Chrome](/iptv-player-chrome/),
[Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) a [iPhone](/iptv-player-iphone/).

## Je Kepuli-TV spojen s nějakým poskytovatelem IPTV?

Ne, ani s žádnou jinou společností: je to nezávislý projekt. Používej ho jen
pro obsah, který smíš sledovat.

## Funguje na Androidu?

Ano. Kepuli-TV je samostatná aplikace pro telefony a tablety s Androidem, v
testování na Google Play: k testování se přidáš ve třech krocích, které
najdeš na [stránce aplikace pro Android](/iptv-app-android/). Běží také ve
[Firefoxu pro Android](/iptv-player-android/). Chrome pro Android rozšíření
neinstaluje.

## Funguje na Android TV a Google TV?

Ano, jako stejná [aplikace pro Android](/iptv-app-android/), ovládaná
dálkovým ovladačem. K testování se přidáš na telefonu nebo počítači a
aplikaci nainstaluješ z Obchodu Play přímo na televizi.

## Funguje na iPhonu?

Ano, v prohlížeči Orion, který na iOS instaluje doplňky pro Firefox. Safari
to neumí. Postup je na [stránce o iPhonu](/iptv-player-iphone/). Samostatnou
aplikaci pro iPhone a iPad připravujeme.

## Jak přidám playlist M3U?

Vlož jeho adresu do prvního pole, nebo vyber soubor, a stiskni
**Připojit**. Viz [playlisty M3U](/m3u-playlist-player/).

## Jak se připojím přes Xtream Codes?

Vlož adresu, kterou ti poslal poskytovatel, nebo zadej server, uživatelské
jméno a heslo. Viz [Xtream Codes](/xtream-codes-player/).

## Podporuje portály Stalker a adresy MAC?

Ano: adresu portálu a adresu MAC registrovanou k tvému vlastnímu
předplatnému. Viz [portály Stalker](/stalker-portal-player/).

## "Server poskytovatele je špatně nastavený": co to znamená? {#https}

Zadaná adresa začíná na `http://`, ale připojení se přepnulo na `https://` a
tam server neodpovídá. Uživatelské jméno a heslo nejsou příčinou a chyba není v
Kepuli-TV.

**Příklad.** Poskytovatel ti dá adresu `http://tv.panel.example.com`. Server na
ní odpovídá, ale v nastavení domény (DNS) je záznam HTTPS, který prohlížečům
říká, aby použily HTTPS. Prohlížeč poslechne a otevře
`https://tv.panel.example.com`. Server nemá pro toto jméno platný certifikát,
takže se připojení přeruší dřív, než se cokoli načte.

**Proč to v jiném přehrávači funguje?** Mnoho přehrávačů záznam nečte a použije
adresu tak, jak je zadaná. Prohlížeč se záznamem řídí a rozšíření tomu nemůže
zabránit. Chyba se také může objevovat a mizet, protože prohlížeč nedostane
záznam vždy včas.

**Co můžeš udělat?**

- Požádej poskytovatele o jinou adresu. Mnozí jich mají několik.
- Napiš poskytovateli: "Doména má v DNS záznam HTTPS, ale HTTPS na serveru
  nefunguje." Může přidat certifikát, nebo záznam odstranit.
- Neměň v nastavení protokol na HTTPS: právě ten nefunguje.

## Je tu programový průvodce (EPG)?

Ano, s catch-upem, hledáním pořadů a připomenutími. Viz
[programový průvodce](/iptv-epg-guide/).

## Můžu sledovat filmy a seriály?

Ano. Filmy a seriály mají vlastní karty s obaly, popisem děje a místem, kde
jsi skončil, a soubory MKV se přehrávají přímo v kartě prohlížeče. Viz
[MKV v prohlížeči](/mkv-player-browser/).

## Potřebuju zvláštní přehrávač médií?

Ne. Všechno se přehrává přímo v Kepuli-TV. Vzácný soubor, který přehrát
neumí, předá nabídka přehrávače do VLC.

## Můžu nahrávat?

Ano: kanál, který sleduješ, nebo pořad naplánovaný z průvodce. Nahrávání je
vypnuté, dokud ho nezapneš v nastavení, a nahrávky jsou jen pro tvou vlastní
potřebu.

## Kde jsou uložené moje uživatelské jméno a heslo?

Ve vlastním úložišti přehrávače na tvém zařízení. Do tvých dalších počítačů
se dostanou jen tehdy, když zapneš synchronizaci a zahrneš hesla. Viz
[zásady ochrany soukromí](/privacy/).

## Kolika jazyky mluví?

Třiceti, přepínají se v nastavení.

## Něco nefunguje. Kde se můžu zeptat?

Stránka [Řešení potíží](/troubleshooting/) prochází hlášky a obvyklé příčiny.
Pokud nepomůže, napiš na [contact@kepuli.tv](mailto:contact@kepuli.tv). Když najdeš chybu, založ [hlášení na GitHubu](https://github.com/BigTimeSam/kepuli-tv/issues),
uveď svůj prohlížeč nebo zařízení a postup a přihlašovací údaje vynech.
