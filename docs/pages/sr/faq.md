---
title: Pitanja i odgovori | Kepuli-TV – IPTV plejer
description: Da li je Kepuli-TV besplatan? Da li sadrži kanale? Da li radi na Androidu i iPhone-u? Kratki odgovori o IPTV plejeru za Chrome, Firefox, Edge i Android.
alt: Kepuli-TV pušta kanal uživo pored liste kanala
---

# Pitanja i odgovori

Kratki odgovori o Kepuli-TV, besplatnom IPTV plejeru za Chrome, Firefox, Edge
i Android, sa linkom ka stranici na kojoj su koraci.

## Da li je Kepuli-TV besplatan?

Da. Besplatan je i otvorenog koda, pod licencom MIT. Nema naloga kod nas,
nema plaćene verzije, i plejer nam ne šalje ništa.

## Da li Kepuli-TV sadrži kanale?

Ne. To je samo plejer. Ne sadrži kanale, plejliste ni medijske datoteke i ne
pušta ništa dok ne dodaš nalog ili plejlistu svog provajdera. Ne prodajemo,
ne obezbeđujemo i ne preporučujemo IPTV pretplate.

## U kojim pregledačima radi?

Google Chrome 116 ili noviji, Mozilla Firefox 130 ili noviji i Microsoft Edge
na računaru,
Firefox za Android 142 ili noviji i Orion na iPhone-u. Vidi
[Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) i [iPhone](/iptv-player-iphone/).

## Da li je Kepuli-TV povezan sa nekim IPTV provajderom?

Ne, a ni sa bilo kojom drugom kompanijom: to je nezavisan projekat. Koristi ga
samo za sadržaj koji imaš pravo da gledaš.

## Da li radi na Androidu?

Da. Kepuli-TV ima sopstvenu aplikaciju za Android telefone i tablete, koja je na
testiranju na Google Play-u: testu se pridružuješ u tri koraka, a oni su na
[stranici aplikacije za Android](/iptv-app-android/). Radi i u
[Firefoxu za Android](/iptv-player-android/). Chrome za Android ne instalira
proširenja.

## Da li radi na Android TV-u i Google TV-u?

Da, kao ista [aplikacija za Android](/iptv-app-android/), kojom se upravlja
daljinskim upravljačem. Testu se pridružuješ na telefonu ili računaru, a
aplikaciju instaliraš iz Play prodavnice na samom televizoru.

## Da li radi na iPhone-u?

Da, u pregledaču Orion, koji na iOS-u instalira Firefox dodatke. Safari to
ne radi. Koraci su na [stranici za iPhone](/iptv-player-iphone/). Uskoro stiže
i posebna aplikacija za iPhone i iPad.

## Kako da dodam M3U plejlistu?

Nalepi njenu adresu u prvo polje, ili izaberi datoteku, i pritisni
**Poveži**. Vidi [M3U plejliste](/m3u-playlist-player/).

## Kako da se povežem preko Xtream Codes?

Nalepi adresu koju ti je poslao provajder, ili upiši server, korisničko ime
i lozinku. Vidi [Xtream Codes](/xtream-codes-player/).

## Da li podržava Stalker portale i MAC adrese?

Da: adresu portala i MAC adresu registrovanu za tvoju sopstvenu pretplatu.
Vidi [Stalker portale](/stalker-portal-player/).

## "Server provajdera je pogrešno podešen": šta to znači? {#https}

Uneta adresa počinje sa `http://`, ali veza je prebačena na `https://`, a tamo
server ne odgovara. Korisničko ime i lozinka nisu uzrok i greška nije u
Kepuli-TV-u.

**Primer.** Provajder ti daje adresu `http://tv.panel.example.com`. Server tamo
odgovara, ali u podešavanjima domena (DNS) postoji HTTPS zapis, koji
pregledačima kaže da koriste HTTPS. Pregledač posluša i otvara
`https://tv.panel.example.com`. Server za to ime nema važeći sertifikat, pa se
veza prekida pre nego što se bilo šta učita.

**Zašto radi u drugom plejeru?** Mnogi plejeri ne čitaju zapis i koriste adresu
onako kako je uneta. Pregledač prati zapis i proširenje to ne može da spreči.
Greška može i da se pojavljuje i nestaje, jer pregledač ne dobije uvek zapis na
vreme.

**Šta možeš da uradiš?**

- Zatraži od provajdera drugu adresu. Mnogi ih imaju više.
- Reci provajderu: "Domen u DNS-u ima HTTPS zapis, ali HTTPS na serveru ne
  radi." Može da doda sertifikat ili da ukloni zapis.
- Ne menjaj protokol u podešavanjima na HTTPS: upravo on ne radi.

## Da li postoji vodič kroz program (EPG)?

Da, sa catch-upom, pretragom emisija i podsetnicima. Vidi
[vodič kroz program](/iptv-epg-guide/).

## Mogu li da gledam filmove i serije?

Da. Filmovi i serije imaju svoje kartice, sa omotima, radnjom i mestima
nastavka, a MKV datoteke se reprodukuju u kartici pregledača. Vidi
[MKV u pregledaču](/mkv-player-browser/).

## Da li mi treba poseban medija plejer?

Ne. Sve se reprodukuje u samom Kepuli-TV-u. Za retku datoteku koju on ne može
da pusti, meni plejera prosleđuje strim u VLC.

## Mogu li da snimam?

Da: kanal koji gledaš ili emisiju zakazanu iz vodiča. Snimanje je isključeno
dok ga ne uključiš u podešavanjima, a snimci su za ličnu upotrebu.

## Gde se čuvaju moje korisničko ime i lozinka?

U sopstvenom skladištu plejera na tvom uređaju. Na tvoje druge računare
stižu samo ako uključiš sinhronizaciju i u nju uključiš lozinke. Pogledaj
[politiku privatnosti](/privacy/).

## Koje jezike govori?

Trideset, a menjaju se u podešavanjima.

## Nešto ne radi. Gde da pitam?

[Rešavanje problema](/troubleshooting/) objašnjava poruke i uobičajene
uzroke. Ako ne pomogne, piši na [contact@kepuli.tv](mailto:contact@kepuli.tv). Za grešku otvori [GitHub issue](https://github.com/BigTimeSam/kepuli-tv/issues)
i navedi svoj pregledač ili uređaj i korake, a podatke za prijavu izostavi.
