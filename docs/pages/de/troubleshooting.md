---
title: Fehlerbehebung: Probleme bei Verbindung und Wiedergabe | Kepuli-TV
description: Die Verbindung schlägt fehl, ein Kanal läuft nicht oder das Bild ruckelt? Was die Meldungen in Kepuli-TV bedeuten, die wahrscheinlichen Ursachen und was zuerst hilft.
alt: Kepuli-TV spielt einen Live-Kanal neben der Kanalliste ab
---

# Fehlerbehebung

Was die Meldungen in Kepuli-TV bedeuten, was sie meist verursacht und was du
versuchen kannst, das Wahrscheinlichste zuerst. Die meisten Probleme liegen an
der Adresse, an der Berechtigung des Browsers oder am Server des Anbieters.

## Die Verbindung schlägt fehl: Was prüfe ich zuerst?

1. **Einfügen, nicht abtippen.** Kopiere die ganze Adresse aus der Nachricht
   deines Anbieters, von `http` bis zum Ende. Kepuli-TV erkennt daran, um welche
   Art von Verbindung es sich handelt.
2. **Erlaube den Zugriff.** Der Browser fragt, ob Kepuli-TV den Server deines
   Anbieters erreichen darf. Ohne **Zulassen** kann nichts geladen werden.
3. **Schalte das VPN aus**, oder ein, und versuche es erneut. Manche Anbieter
   lehnen Verbindungen über ein VPN ab, andere funktionieren nur aus bestimmten
   Ländern.
4. **Probiere dieselben Angaben in einem anderen Player oder auf einem anderen
   Gerät aus.** Funktionieren sie dort auch nicht, liegt der Fehler beim Konto
   oder beim Server, und dein Anbieter kann helfen.

## "Der Server hat nicht geantwortet"

Der Server war gar nicht erreichbar. Die üblichen Ursachen:

- ein Tippfehler in Adresse oder Port, oder `https`, wo der Anbieter `http`
  verwendet, oder umgekehrt
- der Browser darf den Server noch nicht erreichen: Dann sagt die Meldung das,
  und **Zugriff erlauben** ist die erste Schaltfläche
- ein VPN, eine Firewall, ein DNS-Filter oder dein Internetanbieter sperrt den
  Server
- der Server des Anbieters ist ausgefallen: in ein paar Minuten erneut versuchen

## "Der Server hat diesen Benutzernamen und dieses Passwort nicht akzeptiert"

Kopiere Benutzernamen und Passwort noch einmal aus der Nachricht deines
Anbieters: Groß- und Kleinschreibung zählt, und ein Leerzeichen am Ende wird
leicht mitkopiert. Stimmen sie, frage den Anbieter, ob das Konto aktiv ist. Bei
einem abgelaufenen Abonnement wird das Datum genannt.

## "Der Server hat den Zugriff verweigert"

Der Server hat geantwortet, aber nichts durchgelassen. Meist ist es eine Sperre
nach Land, ein VPN oder zu viele Versuche in kurzer Zeit. Versuche es ohne VPN
oder über ein anderes Land, warte ein paar Minuten und frage den Anbieter, welche
Adresse an deinem Standort zu verwenden ist.

Manche Server lassen auch nur Player zu, die sie kennen. Nennt dir dein Anbieter
einen bestimmten **User-Agent**, trage ihn in den Verbindungseinstellungen unter
**Erweiterte Einstellungen** ein (ab Version 1.22.0).

## "Diese Adresse antwortet nicht als Server für Xtream Codes"

Die Adresse führt irgendwohin, aber nicht zu einem Server für Xtream Codes.
Prüfe Server und Port. Hat dir dein Anbieter eine Playlist-Adresse gegeben, wähle
**Playlist-Adresse (M3U)** und füge sie dort vollständig ein. Ab Version 1.21.0
wird ein neues Konto, dessen Server nur eine Playlist bietet, von selbst darüber
verbunden. Siehe [Xtream Codes](/xtream-codes-player/) und
[M3U-Playlists](/m3u-playlist-player/).

## "Die Adresse hat keine M3U-Playlist geliefert"

Der Server hat statt der Playlist eine Webseite oder eine Fehlermeldung
geschickt: oft eine Anmeldeseite, ein Hinweis auf ein abgelaufenes Konto oder die
Antwort auf eine abgeschnittene Adresse. Öffne die Adresse in einem Browser-Tab.
Eine Playlist wird als Datei gespeichert oder als Text angezeigt, der mit
`#EXTM3U` beginnt; eine Seite bedeutet, dass du von deinem Anbieter eine andere
Adresse brauchst.

## Das Stalker-Portal verbindet nicht

Prüfe, ob die Portal-Adresse die ist, die dein Anbieter genannt hat (oft endet
sie auf `/c/`), und ob die MAC-Adresse die für dein Abonnement registrierte ist.
Eine MAC-Adresse funktioniert meist nur auf einem Gerät gleichzeitig. Siehe
[Stalker-Portale](/stalker-portal-player/).

## Welche Art von Verbindung habe ich?

- Eine lange Adresse mit `username=` und `password=` darin: Füge sie so ein, wie
  sie ist.
- Server, Benutzername und Passwort einzeln: **Server und Zugangsdaten (Xtream
  Codes)**.
- Eine Adresse, die auf `.m3u` oder `.m3u8` endet, oder eine Datei:
  **Playlist-Adresse (M3U)**.
- Eine Portal-Adresse und eine MAC-Adresse: **Stalker-Portal (MAC-Adresse)**.

Hast du nichts davon, brauchst du zuerst ein Abonnement oder eine Playlist:
Kepuli-TV ist nur ein Player und bringt keine Kanäle mit. Ein Anbieter, der nur
eine eigene App oder Website bietet, kann nicht hinzugefügt werden.

## Die Listen laden, aber ein Kanal läuft nicht

- **Probiere einen anderen Kanal.** Läuft nur einer nicht, ist er
  wahrscheinlich beim Anbieter ausgefallen.
- **"Berechtigung erforderlich"** bedeutet, dass der Stream von einem anderen
  Server kommt: Wähle **Zugriff erlauben**, oder **Alle Adressen erlauben**, wenn
  der Kanal dich zu einem Server weiterleitet, den der Browser nicht nennt.
- **Ändere den Wiedergabemodus** unter dem Bild von **Automatisch** auf **TS**
  oder **HLS**.
- **Schließe die anderen Geräte.** Viele Abonnements erlauben nur eine
  Verbindung gleichzeitig.
- **"Zurzeit keine Sendung"** bedeutet, dass der Anbieter statt des Kanals einen
  Hinweis oder einen Clip geschickt hat, zum Beispiel weil der Kanal in deinem
  Land nicht gezeigt wird.

## Das Bild ruckelt oder bleibt stehen

Wähle neben dem Wiedergabemodus ein kleineres Bild, falls der Kanal mehrere
Größen hat. Probiere ein Kabel oder einen Platz näher am Router und den Kanal zu
einer ruhigeren Zeit: Der Server eines Anbieters ist abends oft am stärksten
ausgelastet. Prüfe in den Einstellungen des Browsers, ob die
Grafikbeschleunigung eingeschaltet ist. **Streamstatistik über dem Bild
anzeigen** in den Einstellungen zeigt Auflösung und Bitrate.

## Ein Film hat keinen Ton oder läuft nicht

Browser spielen nicht jedes Format ab. Kepuli-TV entpackt MKV-Dateien und
dekodiert AC-3-, E-AC-3- und DTS-Ton selbst, aber einige wenige Dateien schafft
es nicht: Das Menü ☰ unter dem Bild übergibt sie an VLC. Siehe
[MKV im Browser](/mkv-player-browser/).

## Die Listen sind alt oder es fehlt etwas

Öffne unter **Einstellungen › Konto & Daten** den Punkt **Gespeicherte Daten
verwalten** und wähle **Listen aktualisieren**. Eine ausgeblendete Kategorie
bleibt ausgeblendet, bis du sie wieder einblendest.

## Nichts davon hat geholfen

Schreib an [contact@kepuli.tv](mailto:contact@kepuli.tv) oder eröffne ein [GitHub-Issue](https://github.com/BigTimeSam/kepuli-tv/issues). Nenne deinen Browser oder
dein Gerät, die Version von Kepuli-TV, die Art der Verbindung und die Meldung, die
du gesehen hast. Lass Benutzernamen, Passwort und jede Adresse weg, die sie
enthält.
