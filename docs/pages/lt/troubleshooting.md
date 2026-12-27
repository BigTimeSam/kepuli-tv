---
title: Trikčių šalinimas: prisijungimo ir atkūrimo problemos | Kepuli-TV
description: Nepavyksta prisijungti, kanalas negroja ar vaizdas stringa? Ką reiškia kiekvienas Kepuli-TV pranešimas, tikėtinos priežastys ir ką pabandyti pirmiausia.
alt: Kepuli-TV groja tiesioginį kanalą šalia kanalų sąrašo
---

# Trikčių šalinimas

Ką reiškia Kepuli-TV pranešimai, dėl ko jie paprastai atsiranda ir ką
pabandyti, tikėtiniausius dalykus pirmiausia. Dauguma problemų kyla dėl
adreso, naršyklės leidimo arba tiekėjo serverio.

## Prisijungti nepavyksta: ką patikrinti pirmiausia?

1. **Įklijuok, nerašyk.** Nukopijuok visą adresą iš tiekėjo žinutės, nuo
   `http` iki galo. Kepuli-TV pagal jį nustato, koks tai prisijungimo būdas.
2. **Leisk prieigą.** Naršyklė klausia, ar Kepuli-TV gali jungtis prie tavo
   tiekėjo serverio. Nepasirinkus **Leisti** nieko įkelti neįmanoma.
3. **Išjunk VPN**, arba įjunk, ir bandyk dar kartą. Kai kurie tiekėjai
   atmeta ryšius per VPN, kiti veikia tik iš tam tikrų šalių.
4. **Išbandyk tuos pačius duomenis kitame grotuve ar kitame įrenginyje.** Jei
   jie neveikia ir ten, kalta paskyra arba serveris, ir padėti gali tavo
   tiekėjas.

## „Serveris neatsakė“

Serverio iš viso nepavyko pasiekti. Įprastos priežastys:

- klaidingai įvestas adresas ar prievadas, arba `https` ten, kur tiekėjas
  naudoja `http`, ar atvirkščiai
- naršyklei neleista pasiekti serverio: tada pranešime tai pasakyta, o
  pirmasis mygtukas yra **Leisk prieigą**
- serverį blokuoja VPN, užkarda, DNS filtras ar tavo interneto tiekėjas
- tiekėjo serveris neveikia: bandyk dar kartą po kelių minučių

## „Serveris nepriėmė šio naudotojo vardo ir slaptažodžio“

Dar kartą nukopijuok naudotojo vardą ir slaptažodį iš tiekėjo žinutės:
didžiosios ir mažosios raidės skiriasi, o tarpą gale lengva nukopijuoti
kartu. Jei jie teisingi, paklausk tiekėjo, ar paskyra aktyvi. Apie
pasibaigusią prenumeratą pranešama nurodant jos datą.

## „Serveris atmetė prieigą“

Serveris atsakė, bet nieko neįleido. Paprastai tai blokavimas pagal šalį,
VPN arba per daug bandymų per trumpą laiką. Pabandyk be VPN arba per kitą
šalį, palauk kelias minutes ir paklausk tiekėjo, kokį adresą naudoti ten,
kur esi.

Kai kurie serveriai įleidžia tik jiems žinomus grotuvus. Jei tiekėjas nurodo
naudoti tam tikrą **User-Agent**, įrašyk jį ryšio nustatymuose, dalyje
**Išplėstiniai nustatymai** (nuo 1.22.0 versijos).

## „Šis adresas neatsako kaip Xtream Codes serveris“

Adresas kažkur veda, bet ne į Xtream Codes serverį. Patikrink serverį ir
prievadą. Jei tiekėjas davė grojaraščio adresą, pasirink **Grojaraščio
adresas (M3U)** ir ten įklijuok jį visą. Nuo 1.21.0 versijos nauja paskyra,
kurios serveris turi tik grojaraštį, per jį prijungiama savaime. Žr.
[Xtream Codes](/xtream-codes-player/) ir
[M3U grojaraščiai](/m3u-playlist-player/).

## „Adresas negrąžino M3U grojaraščio“

Vietoj grojaraščio serveris atsiuntė tinklalapį arba klaidos pranešimą:
dažnai tai prisijungimo puslapis, pranešimas apie pasibaigusią paskyrą arba
nukirptas adresas. Atverk adresą naršyklės skirtuke. Grojaraštis įrašomas
kaip failas arba parodomas kaip tekstas, prasidedantis `#EXTM3U`; jei matai
puslapį, iš tiekėjo reikia kito adreso.

## Stalker portalas neprisijungia

Patikrink, ar portalo adresas yra tas, kurį davė tiekėjas (dažnai baigiasi
`/c/`), ir ar MAC adresas yra tas, kuris užregistruotas tavo prenumeratai.
Vienas MAC adresas paprastai veikia viename įrenginyje vienu metu. Žr.
[Stalker portalai](/stalker-portal-player/).

## Kokį prisijungimo būdą turiu?

- Vienas ilgas adresas su `username=` ir `password=`: įklijuok jį, koks yra.
- Atskirai serveris, naudotojo vardas ir slaptažodis: **Serveris ir
  prisijungimo duomenys (Xtream Codes)**.
- Adresas, kuris baigiasi `.m3u` ar `.m3u8`, arba failas: **Grojaraščio
  adresas (M3U)**.
- Portalo adresas ir MAC adresas: **Stalker portalas (MAC adresas)**.

Jei neturi nė vieno iš jų, pirmiausia reikia prenumeratos arba grojaraščio:
Kepuli-TV yra tik grotuvas, jame nėra jokių kanalų. Tiekėjo, kuris siūlo tik
savo programėlę ar svetainę, pridėti negalima.

## Sąrašai įkeliami, bet kanalas negroja

- **Pabandyk kitą kanalą.** Jei neveikia tik vienas, greičiausiai jis
  neveikia pas tiekėją.
- **„Reikia leidimo“** reiškia, kad srautas ateina iš kito serverio:
  pasirink **Leisk prieigą** arba **Leisti visus adresus**, kai kanalas
  nukreipia tave į serverį, kurio naršyklė neįvardija.
- **Pakeisk atkūrimo režimą** po vaizdu iš **Automatinis** į **TS** arba
  **HLS**.
- **Uždaryk kitus įrenginius.** Daugelis prenumeratų leidžia tik vieną ryšį
  vienu metu.
- **„Šiuo metu transliacijos nėra“** reiškia, kad vietoj kanalo tiekėjas
  atsiuntė pranešimą ar įrašą, pavyzdžiui, todėl, kad tavo šalyje jis
  nerodomas.

## Vaizdas stringa arba sustoja

Pasirink mažesnį vaizdą šalia atkūrimo režimo, jei kanalas turi kelis
dydžius. Pabandyk laidinį ryšį arba vietą arčiau maršruto parinktuvo, taip pat
kanalą ramesniu metu: tiekėjo serveris dažnai labiausiai apkrautas vakare.
Naršyklės nustatymuose patikrink, ar įjungta grafikos spartinimo funkcija.
Nustatymų parinktis **Rodyti srauto statistiką ant vaizdo** parodo
skiriamąją gebą ir bitų spartą.

## Filmas be garso arba negroja

Naršyklės atkuria ne visus formatus. Kepuli-TV pats išpakuoja MKV failus ir
dekoduoja AC-3, E-AC-3 bei DTS garsą, tačiau keli failai jam neįveikiami:
☰ meniu po vaizdu perduoda juos VLC. Žr.
[MKV naršyklėje](/mkv-player-browser/).

## Sąrašai seni arba kažko trūksta

Skiltyje **Nustatymai › Paskyra ir duomenys** atverk **Išsaugotų duomenų
tvarkymas** ir pasirink **Atnaujinti sąrašus**. Paslėpta kategorija lieka
paslėpta, kol ją vėl parodai.

## Niekas nepadėjo

Rašyk adresu [contact@kepuli.tv](mailto:contact@kepuli.tv) arba sukurk
[GitHub pranešimą](https://github.com/BigTimeSam/kepuli-tv/issues). Nurodyk
naršyklę ar įrenginį, Kepuli-TV versiją, prisijungimo būdą ir matytą
pranešimą. Nerašyk naudotojo vardo, slaptažodžio ir jokio adreso, kuriame jie
yra.
