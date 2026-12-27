---
title: Rešavanje problema: povezivanje i reprodukcija | Kepuli-TV
description: Povezivanje ne uspeva, kanal se ne pušta ili slika secka? Šta znači svaka poruka u Kepuli-TV, verovatni uzroci i šta prvo probati.
alt: Kepuli-TV pušta kanal uživo pored liste kanala
---

# Rešavanje problema

Šta znače poruke u Kepuli-TV, šta ih obično izaziva i šta probati, počevši od
najverovatnijeg. Većina problema potiče od adrese, dozvole pregledača ili
servera provajdera.

## Povezivanje ne uspeva: šta prvo da proverim?

1. **Nalepi, nemoj kucati.** Kopiraj celu adresu iz poruke provajdera, od
   `http` do kraja. Kepuli-TV iz nje zaključuje o kojoj je vrsti veze reč.
2. **Dozvoli pristup.** Pregledač pita da li Kepuli-TV sme da pristupi
   serveru tvog provajdera. Bez **Dozvoli** ništa ne može da se učita.
3. **Isključi VPN**, ili ga uključi, pa probaj ponovo. Neki provajderi
   odbijaju veze preko VPN-a, a kod drugih rade samo iz određenih zemalja.
4. **Probaj iste podatke u drugom plejeru ili na drugom uređaju.** Ako ni
   tamo ne rade, greška je u nalogu ili na serveru i tvoj provajder može da
   pomogne.

## „Server nije odgovorio“

Server uopšte nije mogao da se dosegne. Uobičajeni uzroci:

- pogrešno ukucana adresa ili port, ili `https` tamo gde provajder koristi
  `http`, ili obrnuto
- pregledaču nije dozvoljeno da pristupi serveru: poruka to tada kaže, a
  **Dozvoli pristup** je prvo dugme
- VPN, zaštitni zid, DNS filter ili tvoj internet provajder blokira server
- server provajdera ne radi: probaj ponovo za nekoliko minuta

## „Server nije prihvatio ovo korisničko ime i lozinku“

Ponovo kopiraj korisničko ime i lozinku iz poruke provajdera: velika i mala
slova su bitna, a razmak na kraju se lako kopira uz njih. Ako su tačni, pitaj
provajdera da li je nalog aktivan. Za isteklu pretplatu navodi se datum
isteka.

## „Server je odbio pristup“

Server je odgovorio, ali ništa nije propustio. Obično je to blokada po zemlji,
VPN ili previše pokušaja za kratko vreme. Probaj bez VPN-a ili preko druge
zemlje, sačekaj nekoliko minuta i pitaj provajdera koju adresu da koristiš tu
gde si.

Neki serveri puštaju samo plejere koje poznaju. Ako ti provajder kaže da
koristiš određeni **User-Agent**, upiši ga u podešavanjima veze, pod **Napredna
podešavanja** (od verzije 1.22.0).

## „Ova adresa ne odgovara kao Xtream Codes server“

Adresa vodi nekud, ali ne do Xtream Codes servera. Proveri server i port. Ako
ti je provajder dao adresu plejliste, izaberi **Adresa plejliste (M3U)** i
tamo je nalepi celu. Od verzije 1.21.0 nov nalog čiji server ima samo
plejlistu povezuje se preko nje sam od sebe. Vidi
[Xtream Codes](/xtream-codes-player/) i
[M3U plejliste](/m3u-playlist-player/).

## „Adresa nije vratila M3U plejlistu“

Server je umesto plejliste poslao veb-stranicu ili poruku o grešci: često
stranicu za prijavu, obaveštenje o isteklom nalogu ili je adresa bila
odsečena. Otvori adresu u kartici pregledača. Plejlista se sačuva kao datoteka
ili se prikaže kao tekst koji počinje sa `#EXTM3U`; veb-stranica znači da ti
od provajdera treba druga adresa.

## Stalker portal se ne povezuje

Proveri da li je adresa portala ona koju ti je dao provajder, često se
završava sa `/c/`, i da li je MAC adresa ona koja je registrovana za tvoju
pretplatu. Jedna MAC adresa obično radi na samo jednom uređaju istovremeno.
Vidi [Stalker portale](/stalker-portal-player/).

## Koju vrstu veze imam?

- Jedna duga adresa u kojoj su `username=` i `password=`: nalepi je takvu
  kakva je.
- Server, korisničko ime i lozinka zasebno:
  **Server i podaci za prijavu (Xtream Codes)**.
- Adresa koja se završava sa `.m3u` ili `.m3u8`, ili datoteka:
  **Adresa plejliste (M3U)**.
- Adresa portala i MAC adresa: **Stalker portal (MAC adresa)**.

Ako nemaš ništa od ovoga, prvo ti treba pretplata ili plejlista: Kepuli-TV je
samo plejer i ne dolazi ni sa jednim kanalom. Provajder koji nudi samo svoju
aplikaciju ili veb-sajt ne može da se doda.

## Liste se učitavaju, ali kanal se ne pušta

- **Probaj drugi kanal.** Ako ne radi samo jedan, verovatno je kod provajdera
  van funkcije.
- **„Potrebna je dozvola“** znači da strim dolazi sa drugog servera: izaberi
  **Dozvoli pristup**, ili **Dozvoli sve adrese** kada te kanal šalje na
  server koji pregledač ne imenuje.
- **Promeni režim reprodukcije** ispod slike sa **Automatski** na **TS** ili
  **HLS**.
- **Zatvori druge uređaje.** Mnoge pretplate dozvoljavaju samo jednu vezu
  istovremeno.
- **„Trenutno nema emitovanja“** znači da je provajder umesto kanala poslao
  obaveštenje ili snimak, na primer zato što se ne prikazuje u tvojoj zemlji.

## Slika secka ili staje

Ako kanal ima više veličina slike, pored režima reprodukcije izaberi manju.
Probaj kabl ili mesto bliže ruteru, i kanal u mirnije vreme: server
provajdera je često najopterećeniji uveče. U podešavanjima pregledača proveri
da li je uključeno grafičko ubrzanje.
**Prikazuj statistiku strima na slici** u podešavanjima prikazuje rezoluciju
i protok.

## Film nema zvuk ili se ne pušta

Pregledači ne puštaju svaki format. Kepuli-TV sam raspakuje MKV datoteke i
dekodira AC-3, E-AC-3 i DTS zvuk, ali sa nekim datotekama ne može da izađe na
kraj: meni ☰ ispod slike prosleđuje ih VLC-u. Vidi
[MKV u pregledaču](/mkv-player-browser/).

## Liste su stare ili nešto nedostaje

U **Podešavanja › Nalog i podaci** otvori
**Upravljanje sačuvanim podacima** i izaberi **Osveži liste**. Kategorija koju
si sakrio ostaje skrivena dok je ponovo ne prikažeš.

## Ništa od ovoga nije pomoglo

Piši na [contact@kepuli.tv](mailto:contact@kepuli.tv) ili otvori
[GitHub issue](https://github.com/BigTimeSam/kepuli-tv/issues). Navedi svoj pregledač ili uređaj,
verziju Kepuli-TV, vrstu veze i poruku koju si video. Izostavi korisničko ime,
lozinku i svaku adresu koja ih sadrži.
