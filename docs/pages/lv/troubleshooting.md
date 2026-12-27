---
title: Problēmu novēršana: savienojuma un atskaņošanas kļūdas | Kepuli-TV
description: Savienojums neizdodas, kanāls neatskaņojas vai attēls raustās? Ko nozīmē katrs Kepuli-TV paziņojums, ticamākie cēloņi un ko mēģināt vispirms.
alt: Kepuli-TV atskaņo tiešraides kanālu blakus kanālu sarakstam
---

# Problēmu novēršana

Ko nozīmē Kepuli-TV paziņojumi, kas tos parasti izraisa un ko mēģināt, sākot
ar ticamāko. Lielākā daļa problēmu rodas adreses, pārlūka atļaujas vai
sniedzēja servera dēļ.

## Savienojums neizdodas: ko pārbaudīt vispirms?

1. **Ielīmē, neraksti.** Nokopē visu adresi no sniedzēja ziņas, no `http`
   līdz beigām. Kepuli-TV pēc tās nosaka, kāda veida savienojums tas ir.
2. **Atļauj piekļuvi.** Pārlūks jautā, vai Kepuli-TV drīkst piekļūt tava
   sniedzēja serverim. Bez **Atļaut** neko nevar ielādēt.
3. **Izslēdz VPN** vai ieslēdz to un mēģini vēlreiz. Daži sniedzēji noraida
   savienojumus caur VPN, citi darbojas tikai no noteiktām valstīm.
4. **Izmēģini tos pašus datus citā atskaņotājā vai citā ierīcē.** Ja tie
   nedarbojas arī tur, vaina ir kontā vai serverī, un palīdzēt var tavs
   sniedzējs.

## “Serveris neatbildēja”

Serveri vispār neizdevās sasniegt. Parastie cēloņi:

- kļūda adresē vai portā, vai `https` tur, kur sniedzējs izmanto `http`, vai
  otrādi
- pārlūkam nav atļauts piekļūt serverim: tad paziņojumā tas ir pateikts, un
  pirmā poga ir **Atļaut piekļuvi**
- serveri bloķē VPN, ugunsmūris, DNS filtrs vai tavs interneta pakalpojumu
  sniedzējs
- sniedzēja serveris nedarbojas: mēģini vēlreiz pēc dažām minūtēm

## “Serveris nepieņēma šo lietotājvārdu un paroli”

Vēlreiz nokopē lietotājvārdu un paroli no sniedzēja ziņas: lielie un mazie
burti atšķiras, un atstarpi beigās var viegli nokopēt līdzi. Ja tie ir
pareizi, pajautā sniedzējam, vai konts ir aktīvs. Par beigušos abonementu
paziņo kopā ar tā datumu.

## “Serveris liedza piekļuvi”

Serveris atbildēja, bet neko nelaida cauri. Parasti tā ir bloķēšana pēc
valsts, VPN vai pārāk daudz mēģinājumu īsā laikā. Pamēģini bez VPN vai caur
citu valsti, pagaidi dažas minūtes un pajautā sniedzējam, kuru adresi lietot
tur, kur tu atrodies.

Daži serveri ielaiž tikai tos atskaņotājus, kurus pazīst. Ja sniedzējs norāda
lietot noteiktu **User-Agent**, ieraksti to savienojuma iestatījumos sadaļā
**Papildu iestatījumi** (no versijas 1.22.0).

## “Šī adrese neatbild kā Xtream Codes serveris”

Adrese kaut kur ved, bet ne uz Xtream Codes serveri. Pārbaudi serveri un
portu. Ja sniedzējs tev iedeva atskaņošanas saraksta adresi, izvēlies
**Atskaņošanas saraksta adrese (M3U)** un ielīmē to tur pilnībā. No versijas
1.21.0 jauns konts, kura serverim ir tikai atskaņošanas saraksts, tiek
savienots caur to pats. Skati [Xtream Codes](/xtream-codes-player/) un
[M3U atskaņošanas saraksti](/m3u-playlist-player/).

## “Adrese neatgrieza M3U atskaņošanas sarakstu”

Atskaņošanas saraksta vietā serveris atsūtīja tīmekļa lapu vai kļūdas
paziņojumu: bieži tā ir pieteikšanās lapa, paziņojums par beigušos kontu vai
apcirsta adrese. Atver adresi pārlūka cilnē. Atskaņošanas saraksts tiek
saglabāts kā fails vai parādīts kā teksts, kas sākas ar `#EXTM3U`; ja redzi
lapu, no sniedzēja vajag citu adresi.

## Stalker portāls nesavienojas

Pārbaudi, vai portāla adrese ir tā, ko iedeva sniedzējs (bieži tā beidzas ar
`/c/`), un vai MAC adrese ir tā, kas reģistrēta tavam abonementam. Viena MAC
adrese parasti vienlaikus darbojas vienā ierīcē. Skati
[Stalker portāli](/stalker-portal-player/).

## Kāda veida savienojums man ir?

- Viena gara adrese ar `username=` un `password=`: ielīmē to, kāda tā ir.
- Atsevišķi serveris, lietotājvārds un parole: **Serveris un pieteikšanās
  dati (Xtream Codes)**.
- Adrese, kas beidzas ar `.m3u` vai `.m3u8`, vai fails: **Atskaņošanas
  saraksta adrese (M3U)**.
- Portāla adrese un MAC adrese: **Stalker portāls (MAC adrese)**.

Ja tev nav neviena no šiem, vispirms vajag abonementu vai atskaņošanas
sarakstu: Kepuli-TV ir tikai atskaņotājs un tajā nav neviena kanāla.
Sniedzēju, kas piedāvā tikai savu lietotni vai vietni, pievienot nevar.

## Saraksti ielādējas, bet kanāls neatskaņojas

- **Pamēģini citu kanālu.** Ja neiet tikai viens, visticamāk tas nedarbojas
  pie sniedzēja.
- **“Nepieciešama atļauja”** nozīmē, ka straume nāk no cita servera:
  izvēlies **Atļaut piekļuvi** vai **Atļaut visas adreses**, ja kanāls
  pārsūta tevi uz serveri, kuru pārlūks nenosauc.
- **Nomaini atskaņošanas režīmu** zem attēla no **Automātisks** uz **TS**
  vai **HLS**.
- **Aizver pārējās ierīces.** Daudzi abonementi vienlaikus atļauj tikai
  vienu savienojumu.
- **“Pašlaik pārraides nav”** nozīmē, ka kanāla vietā sniedzējs atsūtīja
  paziņojumu vai klipu, piemēram, tāpēc, ka tavā valstī tas netiek rādīts.

## Attēls raustās vai apstājas

Izvēlies mazāku attēlu blakus atskaņošanas režīmam, ja kanālam ir vairāki
izmēri. Pamēģini kabeli vai vietu tuvāk maršrutētājam, kā arī kanālu
mierīgākā laikā: sniedzēja serveris bieži visvairāk noslogots ir vakarā.
Pārlūka iestatījumos pārbaudi, vai ieslēgts grafikas paātrinājums.
Iestatījumu opcija **Rādīt straumes statistiku uz attēla** parāda
izšķirtspēju un bitu pārraides ātrumu.

## Filmai nav skaņas vai tā neatskaņojas

Pārlūki neatskaņo visus formātus. Kepuli-TV pats atpako MKV failus un
atkodē AC-3, E-AC-3 un DTS skaņu, tomēr daži faili tam nav pa spēkam: ☰
izvēlne zem attēla tos nodod VLC. Skati [MKV pārlūkā](/mkv-player-browser/).

## Saraksti ir veci vai kaut kā trūkst

Sadaļā **Iestatījumi › Konts un dati** atver **Saglabāto datu pārvaldība**
un izvēlies **Atjaunot sarakstus**. Paslēpta kategorija paliek paslēpta, līdz
to atkal parādi.

## Nekas nepalīdzēja

Raksti uz [contact@kepuli.tv](mailto:contact@kepuli.tv) vai izveido
[GitHub pieteikumu](https://github.com/BigTimeSam/kepuli-tv/issues). Norādi
pārlūku vai ierīci, Kepuli-TV versiju, savienojuma veidu un redzēto
paziņojumu. Neraksti lietotājvārdu, paroli un nevienu adresi, kurā tie ir.
