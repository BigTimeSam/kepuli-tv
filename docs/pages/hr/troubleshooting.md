---
title: Rješavanje problema: povezivanje i reprodukcija | Kepuli-TV
description: Povezivanje ne uspijeva, kanal se ne reproducira ili slika zastajkuje? Što znači svaka poruka u Kepuli-TV-u, mogući uzroci i što najprije pokušati.
alt: Kepuli-TV reproducira kanal uživo pokraj popisa kanala
---

# Rješavanje problema

Što znače poruke u Kepuli-TV-u, što ih najčešće uzrokuje i što pokušati,
najvjerojatnije najprije. Većina problema dolazi od adrese, dopuštenja
preglednika ili pružateljeva poslužitelja.

## Povezivanje ne uspijeva: što prvo provjeriti?

1. **Zalijepi, ne upisuj.** Kopiraj cijelu adresu iz pružateljeve poruke, od
   `http` do kraja. Kepuli-TV iz nje zaključuje o kojoj je vrsti veze riječ.
2. **Dopusti pristup.** Preglednik pita smije li Kepuli-TV pristupiti
   pružateljevu poslužitelju. Bez gumba **Dopusti** ništa se ne može učitati.
3. **Isključi VPN**, ili ga uključi, i pokušaj ponovno. Neki pružatelji
   odbijaju veze preko VPN-a, a drugi rade samo iz određenih država.
4. **Isprobaj iste podatke u drugom reproduktoru ili na drugom uređaju.** Ako
   ni tamo ne rade, problem je u računu ili poslužitelju i pružatelj ti može
   pomoći.

## „Poslužitelj nije odgovorio”

Do poslužitelja se uopće nije moglo doći. Uobičajeni su uzroci:

- pogrešno upisana adresa ili port, ili `https` tamo gdje pružatelj koristi
  `http`, ili obrnuto
- pregledniku nije dopušten pristup poslužitelju: poruka to tada kaže, a
  **Dopusti pristup** prvi je gumb
- VPN, vatrozid, DNS filtar ili tvoj davatelj internetskih usluga blokira
  poslužitelj
- pružateljev poslužitelj ne radi: pokušaj ponovno za nekoliko minuta

## „Poslužitelj nije prihvatio ovo korisničko ime i lozinku”

Ponovno kopiraj korisničko ime i lozinku iz pružateljeve poruke: velika i mala
slova su važna, a razmak na kraju lako se kopira s njima. Ako su točni, pitaj
pružatelja je li račun aktivan. Za istekli pretplatnički paket navodi se datum
isteka.

## „Poslužitelj je odbio pristup”

Poslužitelj je odgovorio, ali nije ništa propustio. Obično je to blokada po
državi, VPN ili previše pokušaja u kratkom vremenu. Pokušaj bez VPN-a ili
preko druge države, pričekaj nekoliko minuta i pitaj pružatelja koju adresu
koristiti tamo gdje jesi.

Neki poslužitelji propuštaju samo reproduktore koje poznaju. Ako ti pružatelj
kaže da koristiš određeni **User-Agent**, upiši ga u postavkama veze, pod
**Napredne postavke** (od verzije 1.22.0).

## „Ova adresa ne odgovara kao Xtream Codes poslužitelj”

Adresa vodi nekamo, ali ne na Xtream Codes poslužitelj. Provjeri poslužitelj i
port. Ako ti je pružatelj dao adresu popisa za reprodukciju, odaberi **Adresa
popisa za reprodukciju (M3U)** i tamo je zalijepi cijelu. Od verzije 1.21.0
novi račun čiji poslužitelj ima samo popis za reprodukciju sam se povezuje
preko njega. Vidi [Xtream Codes](/xtream-codes-player/) i
[M3U popisi za reprodukciju](/m3u-playlist-player/).

## „Adresa nije vratila M3U popis za reprodukciju”

Poslužitelj je umjesto popisa poslao web-stranicu ili poruku o pogrešci: često
stranicu za prijavu, obavijest o isteklom računu ili adresu koja je bila
odrezana. Otvori adresu u kartici preglednika. Popis za reprodukciju sprema se
kao datoteka ili se prikazuje kao tekst koji počinje s `#EXTM3U`; web-stranica
znači da trebaš drugu adresu od pružatelja.

## Stalker portal se ne povezuje

Provjeri je li adresa portala ona koju je dao pružatelj, često završava s
`/c/`, i je li MAC adresa ona registrirana na tvoju pretplatu. Jedna MAC adresa
obično radi na jednom uređaju odjednom. Vidi
[Stalker portali](/stalker-portal-player/).

## Koju vrstu veze imam?

- Jedna duga adresa s `username=` i `password=` u njoj: zalijepi je takvu
  kakva jest.
- Poslužitelj, korisničko ime i lozinka zasebno: **Poslužitelj i podaci za
  prijavu (Xtream Codes)**.
- Adresa koja završava na `.m3u` ili `.m3u8`, ili datoteka: **Adresa popisa za
  reprodukciju (M3U)**.
- Adresa portala i MAC adresa: **Stalker portal (MAC adresa)**.

Ako nemaš ništa od toga, najprije ti treba pretplata ili popis za
reprodukciju: Kepuli-TV je samo reproduktor i ne dolazi s kanalima. Pružatelj
koji nudi samo vlastitu aplikaciju ili web-mjesto ne može se dodati.

## Popisi se učitavaju, ali kanal se ne reproducira

- **Isprobaj drugi kanal.** Ako ne radi samo jedan, vjerojatno ne radi kod
  pružatelja.
- **„Potrebno je dopuštenje”** znači da tok dolazi s drugog poslužitelja:
  odaberi **Dopusti pristup** ili **Dopusti sve adrese** kad te kanal
  preusmjerava na poslužitelj koji preglednik ne navodi.
- **Promijeni način reprodukcije** ispod slike s **Automatski** na **TS** ili
  **HLS**.
- **Zatvori ostale uređaje.** Mnoge pretplate dopuštaju samo jednu vezu
  odjednom.
- **„Trenutačno nema emitiranja”** znači da je pružatelj umjesto kanala poslao
  obavijest ili isječak, na primjer zato što se ne prikazuje u tvojoj državi.

## Slika zastajkuje ili staje

Odaberi manju sliku pokraj načina reprodukcije, ako kanal ima nekoliko
veličina. Isprobaj kabel ili mjesto bliže usmjerivaču te kanal u mirnije
vrijeme: pružateljev poslužitelj često je najopterećeniji navečer. U
postavkama preglednika provjeri je li uključeno grafičko ubrzanje. **Prikaži
statistiku toka na slici** u postavkama prikazuje razlučivost i protok.

## Film nema zvuka ili se ne reproducira

Preglednici ne reproduciraju sve formate. Kepuli-TV sam raspakira MKV datoteke
i dekodira AC-3, E-AC-3 i DTS zvuk, ali neke datoteke ne može: izbornik ☰ ispod
slike prosljeđuje ih u VLC. Vidi [MKV u pregledniku](/mkv-player-browser/).

## Popisi su stari ili nešto nedostaje

U **Postavke › Račun i podaci** otvori **Upravljanje spremljenim podacima** i
odaberi **Osvježi popise**. Kategorija koju si sakrio ostaje skrivena dok je
ponovno ne prikažeš.

## Ništa od ovoga nije pomoglo

Piši na [contact@kepuli.tv](mailto:contact@kepuli.tv) ili otvori
[prijavu na GitHubu](https://github.com/BigTimeSam/kepuli-tv/issues). Navedi
preglednik ili uređaj, verziju Kepuli-TV-a, vrstu veze i poruku koju si vidio.
Izostavi korisničko ime, lozinku i svaku adresu koja ih sadrži.
