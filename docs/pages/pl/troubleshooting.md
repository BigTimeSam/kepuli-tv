---
title: Rozwiązywanie problemów z połączeniem i odtwarzaniem | Kepuli-TV
description: Połączenie się nie udaje, kanał nie działa albo obraz się zacina? Co oznaczają komunikaty Kepuli-TV, jakie są ich przyczyny i czego spróbować najpierw.
alt: Kepuli-TV odtwarza kanał na żywo obok listy kanałów
---

# Rozwiązywanie problemów

Co oznaczają komunikaty w Kepuli-TV, co je zwykle powoduje i czego spróbować,
zaczynając od najbardziej prawdopodobnych. Większość problemów wynika z adresu,
uprawnienia przeglądarki lub serwera dostawcy.

## Połączenie się nie udaje: co sprawdzić najpierw?

1. **Wklej, nie przepisuj.** Skopiuj cały adres z wiadomości od dostawcy, od
   `http` do końca. Kepuli-TV rozpoznaje po nim, jaki to rodzaj połączenia.
2. **Zezwól na dostęp.** Przeglądarka pyta, czy Kepuli-TV może łączyć się z
   serwerem Twojego dostawcy. Bez **Zezwól** nic się nie wczyta.
3. **Wyłącz VPN** albo go włącz i spróbuj ponownie. Niektórzy dostawcy
   odrzucają połączenia przez VPN, inne usługi działają tylko z wybranych krajów.
4. **Wypróbuj te same dane w innym odtwarzaczu lub na innym urządzeniu.** Jeśli
   tam też nie działają, problem leży po stronie konta lub serwera i może pomóc
   Twój dostawca.

## „Serwer nie odpowiedział”

W ogóle nie udało się połączyć z serwerem. Najczęstsze przyczyny:

- błąd w adresie lub porcie albo `https` tam, gdzie dostawca używa `http`, lub
  odwrotnie
- przeglądarka nie dostała zgody na łączenie się z serwerem: komunikat wtedy to
  mówi, a **Zezwól na dostęp** jest pierwszym przyciskiem
- serwer jest blokowany przez VPN, zaporę, filtr DNS lub dostawcę internetu
- serwer dostawcy nie działa: spróbuj ponownie za kilka minut

## „Serwer nie przyjął tej nazwy użytkownika i hasła”

Skopiuj jeszcze raz nazwę użytkownika i hasło z wiadomości od dostawcy: wielkość
liter ma znaczenie, a spacja na końcu łatwo się dokopiuje. Jeśli są poprawne,
zapytaj dostawcę, czy konto jest aktywne. O wygasłej subskrypcji odtwarzacz
informuje wraz z datą.

## „Serwer odmówił dostępu”

Serwer odpowiedział, ale niczego nie przepuścił. Zwykle to blokada krajowa, VPN
albo zbyt wiele prób w krótkim czasie. Spróbuj bez VPN lub przez inny kraj,
poczekaj kilka minut i zapytaj dostawcę, jakiego adresu używać tam, gdzie
jesteś.

Niektóre serwery wpuszczają też tylko odtwarzacze, które znają. Jeśli dostawca
każe użyć określonego **User-Agent**, wpisz go w ustawieniach połączenia, w
sekcji **Ustawienia zaawansowane** (od wersji 1.22.0).

## „Ten adres nie odpowiada jak serwer Xtream Codes”

Adres dokądś prowadzi, ale nie do serwera Xtream Codes. Sprawdź serwer i port.
Jeśli dostawca podał Ci adres playlisty, wybierz **Adres playlisty (M3U)** i wklej go tam w
całości. Od wersji 1.21.0 nowe konto, którego serwer ma tylko playlistę, samo
łączy się przez nią. Zobacz [Xtream Codes](/xtream-codes-player/) i
[playlisty M3U](/m3u-playlist-player/).

## „Pod tym adresem nie było playlisty M3U”

Serwer zamiast playlisty wysłał stronę internetową lub komunikat o błędzie:
często stronę logowania, informację o wygasłym koncie albo odpowiedź na ucięty
adres. Otwórz adres w karcie przeglądarki. Playlista zapisuje się jako plik lub
wyświetla się jako tekst zaczynający się od `#EXTM3U`; strona oznacza, że
potrzebujesz od dostawcy innego adresu.

## Portal Stalker się nie łączy

Sprawdź, czy adres portalu to ten od dostawcy, często zakończony na `/c/`, i czy
adres MAC to ten zarejestrowany w Twojej subskrypcji. Jeden adres MAC działa
zwykle na jednym urządzeniu naraz. Zobacz
[portale Stalker](/stalker-portal-player/).

## Jaki rodzaj połączenia mam?

- Jeden długi adres z `username=` i `password=`: wklej go tak, jak jest.
- Osobno serwer, nazwa użytkownika i hasło: **Serwer i dane logowania (Xtream Codes)**.
- Adres zakończony na `.m3u` lub `.m3u8` albo plik: **Adres playlisty (M3U)**.
- Adres portalu i adres MAC: **Portal Stalker (adres MAC)**.

Jeśli nie masz żadnej z tych rzeczy, najpierw potrzebujesz subskrypcji lub
playlisty: Kepuli-TV to tylko odtwarzacz i nie ma w nim kanałów. Usługi, która
oferuje wyłącznie własną aplikację lub stronę, nie da się dodać.

## Listy się wczytują, ale kanał się nie odtwarza

- **Spróbuj innego kanału.** Jeśli nie działa tylko jeden, prawdopodobnie jest
  wyłączony u dostawcy.
- **„Wymagane uprawnienie”** oznacza, że strumień pochodzi z innego serwera: wybierz
  **Zezwól na dostęp** albo **Zezwól na wszystkie adresy**, gdy kanał przekierowuje na serwer, którego
  przeglądarka nie podaje.
- **Zmień tryb odtwarzania** pod obrazem z **Automatyczny** na **TS** lub **HLS**.
- **Zamknij inne urządzenia.** Wiele subskrypcji pozwala na jedno połączenie
  naraz.
- **„Teraz nie ma transmisji”** oznacza, że dostawca zamiast kanału wysłał komunikat lub krótki
  film, na przykład dlatego, że kanał nie jest dostępny w Twoim kraju.

## Obraz się zacina lub zatrzymuje

Wybierz mniejszy obraz obok trybu odtwarzania, jeśli kanał ma kilka rozmiarów.
Spróbuj kabla lub miejsca bliżej routera, a kanału o spokojniejszej porze:
serwer dostawcy bywa najbardziej obciążony wieczorem. W ustawieniach
przeglądarki sprawdź, czy włączona jest akceleracja grafiki. Opcja **Pokazuj statystyki strumienia na obrazie**
w ustawieniach pokazuje rozdzielczość i przepływność.

## Film nie ma dźwięku albo się nie odtwarza

Przeglądarki nie odtwarzają wszystkich formatów. Kepuli-TV sam rozpakowuje
pliki MKV i dekoduje dźwięk AC-3, E-AC-3 i DTS, ale z niektórymi plikami sobie
nie radzi: menu ☰ pod obrazem przekazuje je do VLC. Zobacz
[MKV w przeglądarce](/mkv-player-browser/).

## Listy są nieaktualne albo czegoś brakuje

W **Ustawienia › Konto i dane** otwórz **Zarządzanie zapisanymi danymi** i wybierz **Odśwież listy**. Ukryta kategoria
pozostaje ukryta, dopóki jej ponownie nie pokażesz.

## Nic z tego nie pomogło

Napisz na [contact@kepuli.tv](mailto:contact@kepuli.tv) lub otwórz
[zgłoszenie na GitHubie](https://github.com/BigTimeSam/kepuli-tv/issues). Podaj przeglądarkę lub urządzenie,
wersję Kepuli-TV, rodzaj połączenia i komunikat, który widzisz. Pomiń nazwę
użytkownika, hasło i adresy, które je zawierają.
