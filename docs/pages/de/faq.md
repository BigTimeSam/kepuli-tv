---
title: Fragen und Antworten | Kepuli-TV – IPTV-Player
description: Ist Kepuli-TV kostenlos? Sind Kanäle dabei? Läuft es auf Android und dem iPhone? Kurze Antworten zum IPTV-Player für Chrome, Firefox, Edge und Android.
alt: Kepuli-TV spielt einen Live-Kanal neben der Kanalliste ab
---

# Fragen und Antworten

Kurze Antworten zu Kepuli-TV, dem kostenlosen IPTV-Player für Chrome, Firefox,
Edge und Android, jeweils mit einem Link zur Seite mit den Schritten.

## Ist Kepuli-TV kostenlos?

Ja. Es ist kostenlos und quelloffen unter der MIT-Lizenz. Es gibt kein Konto
bei uns und keine Bezahlversion, und der Player schickt uns nichts.

## Bringt Kepuli-TV Kanäle mit?

Nein. Es ist nur ein Player. Er bringt keine Kanäle, Playlists oder Medien
mit und spielt nichts ab, bis du ein Konto oder eine Playlist deines eigenen
Anbieters hinzufügst. Wir verkaufen, vermitteln oder empfehlen keine
IPTV-Abos.

## In welchen Browsern läuft es?

Google Chrome 116 oder neuer, Mozilla Firefox 130 oder neuer und Microsoft
Edge am Computer, Firefox für Android 142 oder neuer und Orion auf dem iPhone.
Siehe [Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) und [iPhone](/iptv-player-iphone/).

## Steht Kepuli-TV mit einem IPTV-Anbieter in Verbindung?

Nein, und auch nicht mit einem anderen Unternehmen: Es ist ein unabhängiges
Projekt. Nutze es nur für Inhalte, die du ansehen darfst.

## Läuft es auf Android?

Ja. Kepuli-TV gibt es als eigene App für Android-Handys und -Tablets, derzeit
im Test bei Google Play: Mitmachen geht in drei Schritten, sie stehen auf der
[Seite der Android-App](/iptv-app-android/). Es läuft auch in [Firefox für
Android](/iptv-player-android/). Chrome für Android installiert keine
Erweiterungen.

## Läuft es auf Android TV und Google TV?

Ja, als dieselbe [Android-App](/iptv-app-android/), gesteuert mit der
Fernbedienung. Dem Test trittst du am Handy oder Computer bei, und die App
installierst du aus dem Play Store des Fernsehers.

## Läuft es auf dem iPhone?

Ja, im Browser Orion, der unter iOS Firefox-Add-ons installiert. Safari tut
das nicht. Die Schritte stehen auf der [iPhone-Seite](/iptv-player-iphone/).
Eine eigene App für iPhone und iPad ist in Arbeit.

## Wie füge ich eine M3U-Playlist hinzu?

Füge ihre Adresse in das erste Feld ein oder wähle die Datei und drücke
**Verbinden**. Siehe [M3U-Playlists](/m3u-playlist-player/).

## Wie verbinde ich mich mit Xtream Codes?

Füge die Adresse ein, die dein Anbieter geschickt hat, oder gib Server,
Benutzername und Passwort ein. Siehe [Xtream Codes](/xtream-codes-player/).

## Werden Stalker-Portale und MAC-Adressen unterstützt?

Ja: die Adresse des Portals und die MAC-Adresse, die für dein eigenes Abo
registriert ist. Siehe [Stalker-Portale](/stalker-portal-player/).

## "Der Server des Anbieters ist falsch eingerichtet": Was bedeutet das? {#https}

Du hast eine Adresse angegeben, die mit `http://` beginnt, aber die Verbindung
wurde auf `https://` umgestellt, und dort antwortet der Server nicht. Dein
Benutzername und dein Passwort sind nicht die Ursache, und der Fehler liegt
nicht an Kepuli-TV.

**Ein Beispiel.** Dein Anbieter gibt dir die Adresse
`http://tv.panel.example.com`. Der Server antwortet dort, aber in den
Einstellungen der Domain (DNS) steht ein HTTPS-Eintrag, der Browser anweist,
stattdessen HTTPS zu verwenden. Der Browser gehorcht und öffnet
`https://tv.panel.example.com`. Der Server hat für diesen Namen kein gültiges
Zertifikat, also bricht die Verbindung ab, bevor etwas geladen ist.

**Warum funktioniert es in einem anderen Player?** Viele Player lesen den
Eintrag nicht und verwenden die Adresse so, wie du sie angegeben hast. Ein
Browser folgt dem Eintrag, und eine Erweiterung kann das nicht verhindern. Der
Fehler kann auch kommen und gehen, weil der Browser den Eintrag nicht immer
rechtzeitig erhält.

**Was kannst du tun?**

- Bitte den Anbieter um eine andere Adresse. Viele haben mehrere.
- Sag dem Anbieter: "Die Domain hat einen HTTPS-Eintrag im DNS, aber HTTPS
  funktioniert auf dem Server nicht." Er kann ein Zertifikat hinzufügen oder
  den Eintrag entfernen.
- Stell das Protokoll in den Einstellungen nicht auf HTTPS um: Genau das
  funktioniert nicht.

## Gibt es eine Programmübersicht (EPG)?

Ja, mit Catch-up, Sendungssuche und Erinnerungen. Siehe
[die Programmübersicht](/iptv-epg-guide/).

## Kann ich Filme und Serien ansehen?

Ja. Filme und Serien haben eigene Tabs, mit Covern, Handlung und
gemerkter Wiedergabeposition, und MKV-Dateien laufen im Tab. Siehe
[MKV im Browser](/mkv-player-browser/).

## Brauche ich einen separaten Mediaplayer?

Nein. Alles läuft in Kepuli-TV selbst. Für die seltene Datei, die es nicht
abspielen kann, übergibt das Menü des Players den Stream an VLC.

## Kann ich aufnehmen?

Ja: den Kanal, den du siehst, oder eine Sendung, die du in der
Programmübersicht einplanst. Die Aufnahme ist aus, bis du sie in den
Einstellungen einschaltest, und Aufnahmen sind für den eigenen Gebrauch.

## Wo liegen mein Benutzername und mein Passwort?

Im eigenen Speicher des Players auf deinem Gerät. Auf deine anderen Computer
gelangen sie nur, wenn du die Synchronisierung einschaltest und Passwörter
einschließt. Siehe die [Datenschutzerklärung](/privacy/).

## Welche Sprachen spricht es?

Dreißig, umschaltbar in den Einstellungen.

## Etwas funktioniert nicht. Wo frage ich nach?

Die [Fehlerbehebung](/troubleshooting/) geht die Meldungen und die üblichen
Ursachen durch. Hilft das nicht, schreib an [contact@kepuli.tv](mailto:contact@kepuli.tv). Bei einem Fehler eröffne ein
[GitHub-Issue](https://github.com/BigTimeSam/kepuli-tv/issues), nenne deinen Browser oder dein Gerät und die Schritte und
lass deine Zugangsdaten weg.
