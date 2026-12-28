---
title: Pytania i odpowiedzi | Kepuli-TV – odtwarzacz IPTV
description: Czy Kepuli-TV jest darmowy? Czy zawiera kanały? Czy działa na Androidzie i iPhonie? Krótkie odpowiedzi o odtwarzaczu IPTV do Chrome, Firefoksa, Edge i na Androida.
alt: Kepuli-TV odtwarza kanał na żywo obok listy kanałów
---

# Pytania i odpowiedzi

Krótkie odpowiedzi o Kepuli-TV, darmowym odtwarzaczu IPTV do Chrome,
Firefoksa, Edge i na Androida, z odnośnikiem do strony, na której opisano
kroki.

## Czy Kepuli-TV jest darmowy?

Tak. Jest darmowy i ma otwarty kod źródłowy na licencji MIT. Nie zakłada
się u nas konta, nie ma wersji płatnej, a odtwarzacz niczego nam nie
wysyła.

## Czy Kepuli-TV zawiera kanały?

Nie. To wyłącznie odtwarzacz. Nie ma w nim kanałów, playlist ani
multimediów i niczego nie odtwarza, dopóki nie dodasz konta lub playlisty
od własnego dostawcy. Nie sprzedajemy, nie udostępniamy ani nie polecamy
subskrypcji IPTV.

## W jakich przeglądarkach działa?

W Google Chrome 116 lub nowszym, Mozilla Firefox 130 lub nowszym i Microsoft
Edge na komputerze, w Firefoksie na Androida 142 lub nowszym oraz w Orionie na
iPhonie. Zobacz [Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) i [iPhone](/iptv-player-iphone/).

## Czy Kepuli-TV jest powiązany z jakimś dostawcą IPTV?

Nie, ani też z żadną inną firmą: to niezależny projekt. Korzystaj z niego
tylko do oglądania treści, do których masz prawo.

## Czy działa na Androidzie?

Tak. Kepuli-TV to osobna aplikacja na telefony i tablety z Androidem, w
testach w Google Play: dołączenie do testów to trzy kroki, opisane na
[stronie aplikacji na Androida](/iptv-app-android/). Działa też w
[Firefoksie na Androida](/iptv-player-android/). Chrome na Androida nie
instaluje rozszerzeń.

## Czy działa na Android TV i Google TV?

Tak, jako ta sama [aplikacja na Androida](/iptv-app-android/), obsługiwana
pilotem. Do testów dołączasz na telefonie lub komputerze, a aplikację
instalujesz ze Sklepu Play na telewizorze.

## Czy działa na iPhonie?

Tak, w przeglądarce Orion, która instaluje dodatki do Firefoksa na iOS.
Safari tego nie robi. Kroki opisano na [stronie o iPhonie](/iptv-player-iphone/).
Osobna aplikacja na iPhone'a i iPada jest w przygotowaniu.

## Jak dodać playlistę M3U?

Wklej jej adres w pierwszym polu albo wybierz plik i naciśnij
**Połącz**. Zobacz [Playlisty M3U](/m3u-playlist-player/).

## Jak połączyć się przez Xtream Codes?

Wklej adres przysłany przez dostawcę albo wpisz serwer, nazwę użytkownika
i hasło. Zobacz [Xtream Codes](/xtream-codes-player/).

## Czy obsługuje portale Stalker i adresy MAC?

Tak: adres portalu i adres MAC zarejestrowany dla Twojej własnej
subskrypcji. Zobacz [Portale Stalker](/stalker-portal-player/).

## "Serwer dostawcy jest źle skonfigurowany": co to znaczy? {#https}

Podany adres zaczyna się od `http://`, ale połączenie zostało przełączone na
`https://`, a tam serwer nie odpowiada. Nazwa użytkownika i hasło nie są
przyczyną, a błąd nie leży w Kepuli-TV.

**Przykład.** Dostawca podaje Ci adres `http://tv.panel.example.com`. Serwer
tam odpowiada, ale w ustawieniach domeny (DNS) jest rekord HTTPS, który każe
przeglądarkom używać HTTPS. Przeglądarka go słucha i otwiera
`https://tv.panel.example.com`. Serwer nie ma ważnego certyfikatu dla tej
nazwy, więc połączenie zrywa się, zanim cokolwiek się wczyta.

**Dlaczego działa w innym odtwarzaczu?** Wiele odtwarzaczy nie czyta tego
rekordu i używa adresu w podanej postaci. Przeglądarka stosuje się do rekordu,
a rozszerzenie nie może temu zapobiec. Błąd może też pojawiać się i znikać, bo
przeglądarka nie zawsze dostaje rekord na czas.

**Co możesz zrobić?**

- Poproś dostawcę o inny adres. Wielu ma ich kilka.
- Napisz dostawcy: "Domena ma w DNS rekord HTTPS, ale HTTPS nie działa na
  serwerze." Może dodać certyfikat albo usunąć rekord.
- Nie zmieniaj w ustawieniach protokołu na HTTPS: to właśnie on nie działa.

## Czy jest przewodnik po programach (EPG)?

Tak, z catch-up, wyszukiwaniem programów i przypomnieniami. Zobacz
[przewodnik po programach](/iptv-epg-guide/).

## Czy mogę oglądać filmy i seriale?

Tak. Filmy i seriale mają własne karty, z okładkami, opisami fabuły i
miejscami wznowienia, a pliki MKV odtwarzają się w karcie przeglądarki.
Zobacz [MKV w przeglądarce](/mkv-player-browser/).

## Czy potrzebuję osobnego odtwarzacza multimediów?

Nie. Wszystko odtwarza się w samym Kepuli-TV. Rzadki plik, z którym sobie nie
poradzi, menu odtwarzacza przekazuje do VLC.

## Czy mogę nagrywać?

Tak: oglądany kanał albo program zaplanowany w przewodniku. Nagrywanie
jest wyłączone, dopóki nie włączysz go w ustawieniach, a nagrania są na
własny użytek.

## Gdzie są przechowywane moja nazwa użytkownika i hasło?

W pamięci samego odtwarzacza na Twoim urządzeniu. Na inne Twoje komputery
trafiają tylko wtedy, gdy włączysz synchronizację i dołączysz hasła.
Zobacz [politykę prywatności](/privacy/).

## W jakich językach jest dostępny?

W trzydziestu, do zmiany w ustawieniach.

## Coś nie działa. Gdzie zapytać?

[Rozwiązywanie problemów](/troubleshooting/) omawia komunikaty i typowe
przyczyny. Jeśli to nie pomoże, napisz na [contact@kepuli.tv](mailto:contact@kepuli.tv). Jeśli to błąd, otwórz [zgłoszenie na GitHubie](https://github.com/BigTimeSam/kepuli-tv/issues),
podaj przeglądarkę lub urządzenie i kroki, a dane logowania pomiń.
