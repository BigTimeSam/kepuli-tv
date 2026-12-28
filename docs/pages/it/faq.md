---
title: Domande e risposte | Kepuli-TV – Lettore IPTV
description: Kepuli-TV è gratuito? Include canali? Funziona su Android e iPhone? Risposte brevi sul lettore IPTV per Chrome, Firefox, Edge e Android.
alt: Kepuli-TV riproduce un canale in diretta accanto all'elenco dei canali
---

# Domande e risposte

Risposte brevi su Kepuli-TV, il lettore IPTV gratuito per Chrome, Firefox,
Edge e Android, con un link alla pagina che spiega i passaggi.

## Kepuli-TV è gratuito?

Sì. È gratuito e open source, con licenza MIT. Non c'è nessun account da
creare presso di noi, nessuna versione a pagamento, e il lettore non ci invia
nulla.

## Kepuli-TV include dei canali?

No. È solo un lettore. Non include canali, playlist o contenuti
multimediali e non riproduce nulla finché non aggiungi un account o una
playlist del tuo provider. Non vendiamo, forniamo né consigliamo
abbonamenti IPTV.

## In quali browser funziona?

Google Chrome 116 o successivo, Mozilla Firefox 130 o successivo e Microsoft
Edge su computer, Firefox per Android 142 o successivo e Orion su iPhone. Vedi
[Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) e [iPhone](/iptv-player-iphone/).

## Kepuli-TV è affiliato a qualche provider IPTV?

No, e nemmeno ad altre aziende: è un progetto indipendente. Usalo solo per
contenuti che hai il diritto di guardare.

## Funziona su Android?

Sì. Kepuli-TV è un'app a sé per telefoni e tablet Android, in prova su Google
Play: per partecipare al test bastano tre passaggi, descritti nella
[pagina dell'app per Android](/iptv-app-android/). Funziona anche in
[Firefox per Android](/iptv-player-android/). Chrome per Android non installa
estensioni.

## Funziona su Android TV e Google TV?

Sì, con la stessa [app per Android](/iptv-app-android/), comandata con il
telecomando. Ti unisci al test su un telefono o un computer e installi l'app
dal Play Store del televisore.

## Funziona su iPhone?

Sì, nel browser Orion, che su iOS installa i componenti aggiuntivi di Firefox.
Safari non lo fa. I passaggi sono nella
[pagina per iPhone](/iptv-player-iphone/). È in arrivo un'app dedicata per
iPhone e iPad.

## Come aggiungo una playlist M3U?

Incolla il suo indirizzo nel primo campo, oppure scegli il file, e premi
**Connetti**. Vedi [Playlist M3U](/m3u-playlist-player/).

## Come mi collego con Xtream Codes?

Incolla l'indirizzo che ti ha mandato il provider, oppure inserisci server,
nome utente e password. Vedi [Xtream Codes](/xtream-codes-player/).

## Supporta i portali Stalker e gli indirizzi MAC?

Sì: l'indirizzo del portale e l'indirizzo MAC registrato per il tuo
abbonamento. Vedi [Portali Stalker](/stalker-portal-player/).

## "Il server del fornitore è configurato male": che cosa significa? {#https}

Hai inserito un indirizzo che inizia con `http://`, ma la connessione è stata
spostata su `https://`, e lì il server non risponde. Il nome utente e la
password non c'entrano, e l'errore non è in Kepuli-TV.

**Un esempio.** Il fornitore ti dà l'indirizzo `http://tv.panel.example.com`.
Il server lì risponde, ma le impostazioni del dominio (DNS) contengono un
record HTTPS, che dice ai browser di usare HTTPS. Il browser obbedisce e apre
`https://tv.panel.example.com`. Il server non ha un certificato valido per quel
nome, quindi la connessione fallisce prima di caricare qualcosa.

**Perché in un altro lettore funziona?** Molti lettori non leggono il record e
usano l'indirizzo così come l'hai inserito. Un browser segue il record, e
un'estensione non può impedirlo. L'errore può anche andare e venire, perché il
browser non riceve sempre il record in tempo.

**Che cosa puoi fare?**

- Chiedi al fornitore un altro indirizzo. Molti ne hanno più di uno.
- Di' al fornitore: "Il dominio ha un record DNS HTTPS, ma HTTPS non funziona
  sul server." Può aggiungere un certificato o togliere il record.
- Non impostare il protocollo su HTTPS: è proprio quello che non funziona.

## C'è una guida programmi (EPG)?

Sì, con catch-up, ricerca dei programmi e promemoria. Vedi
[la guida programmi](/iptv-epg-guide/).

## Posso guardare film e serie?

Sì. Film e serie hanno schede proprie, con copertine, trame e punti di
ripresa, e i file MKV si riproducono nella scheda del browser. Vedi
[MKV nel browser](/mkv-player-browser/).

## Mi serve un lettore multimediale a parte?

No. Tutto si riproduce in Kepuli-TV stesso. Per i rari file che non riesce a
riprodurre, il menu del lettore passa il flusso a VLC.

## Posso registrare?

Sì: il canale che stai guardando o un programma pianificato dalla guida.
La registrazione è disattivata finché non la attivi nelle impostazioni, e
le registrazioni sono per uso personale.

## Dove sono conservati il mio nome utente e la mia password?

Nell'archivio del lettore sul tuo dispositivo. Raggiungono gli altri tuoi
computer solo se attivi la sincronizzazione e includi le password. Vedi
l'[informativa sulla privacy](/privacy/).

## Quali lingue parla?

Trenta, e si cambiano nelle impostazioni.

## Qualcosa non funziona. Dove chiedo?

La pagina [Risoluzione dei problemi](/troubleshooting/) passa in rassegna i
messaggi e le cause più comuni. Se non basta, scrivi a [contact@kepuli.tv](mailto:contact@kepuli.tv). Per un bug, apri una [segnalazione su GitHub](https://github.com/BigTimeSam/kepuli-tv/issues)
indicando il tuo browser o dispositivo e i passaggi, senza le tue credenziali.
