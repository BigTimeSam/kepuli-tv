---
title: Risoluzione dei problemi: connessione e riproduzione | Kepuli-TV
description: La connessione non riesce, un canale non parte o l'immagine va a scatti? Cosa significa ogni messaggio di Kepuli-TV, le cause probabili e cosa provare.
alt: Kepuli-TV riproduce un canale in diretta accanto all'elenco dei canali
---

# Risoluzione dei problemi

Cosa significano i messaggi di Kepuli-TV, cosa li causa di solito e cosa
provare, cominciando dall'ipotesi più probabile. La maggior parte dei problemi
dipende dall'indirizzo, dall'autorizzazione del browser o dal server del
provider.

## La connessione non riesce: cosa controllo per primo?

1. **Incolla, non digitare.** Copia l'intero indirizzo dal messaggio del
   provider, da `http` alla fine. Kepuli-TV capisce da lì di che tipo di
   connessione si tratta.
2. **Consenti l'accesso.** Il browser chiede se Kepuli-TV può raggiungere il
   server del provider. Senza **Consenti** non si può caricare nulla.
3. **Disattiva la VPN**, o attivala, e riprova. Alcuni provider rifiutano le
   connessioni tramite VPN, altri funzionano solo da certi paesi.
4. **Prova gli stessi dati in un altro lettore o su un altro dispositivo.** Se
   non funzionano neanche lì, il problema è nell'account o nel server, e il
   provider può aiutarti.

## «Il server non ha risposto»

Non è stato proprio possibile raggiungere il server. Le cause più comuni:

- un indirizzo o una porta digitati male, oppure `https` dove il provider usa
  `http`, o viceversa
- il browser non è stato autorizzato a raggiungere il server: il messaggio in
  quel caso lo dice, e **Consenti accesso** è il primo pulsante
- una VPN, un firewall, un filtro DNS o il tuo provider internet blocca il
  server
- il server del provider è fuori servizio: riprova tra qualche minuto

## «Il server non ha accettato questo nome utente e questa password»

Copia di nuovo il nome utente e la password dal messaggio del provider:
maiuscole e minuscole contano, e uno spazio finale viene copiato facilmente
insieme al resto. Se sono corretti, chiedi al provider se l'account è attivo.
Un abbonamento scaduto viene segnalato con la sua data.

## «Il server ha negato l’accesso»

Il server ha risposto ma non ha fatto passare nulla. Di solito è un blocco per
paese, una VPN o troppi tentativi in poco tempo. Prova senza VPN o passando da
un altro paese, aspetta qualche minuto e chiedi al provider quale indirizzo
usare dove ti trovi.

Alcuni server inoltre lasciano entrare solo i lettori che conoscono. Se il tuo
provider ti indica uno **User-Agent** preciso, scrivilo nelle impostazioni della
connessione, sotto **Impostazioni avanzate** (dalla versione 1.22.0).

## «Questo indirizzo non risponde come un server Xtream Codes»

L'indirizzo porta da qualche parte, ma non a un server Xtream Codes. Controlla
il server e la porta. Se il provider ti ha dato l'indirizzo di una playlist,
scegli **Indirizzo della playlist (M3U)** e incollalo lì per intero. Dalla
versione 1.21.0, un nuovo account il cui server ha solo una playlist viene
collegato automaticamente tramite questa. Vedi
[Xtream Codes](/xtream-codes-player/) e [Playlist M3U](/m3u-playlist-player/).

## «L’indirizzo non ha restituito una playlist M3U»

Il server ha inviato una pagina web o un messaggio di errore al posto della
playlist: spesso una pagina di accesso, l'avviso di un account scaduto o un
indirizzo troncato. Apri l'indirizzo in una scheda del browser. Una playlist
viene salvata come file o mostrata come testo che inizia con `#EXTM3U`; se
compare una pagina, ti serve un altro indirizzo dal provider.

## Il portale Stalker non si connette

Controlla che l'indirizzo del portale sia quello dato dal provider, che spesso
termina con `/c/`, e che l'indirizzo MAC sia quello registrato per il tuo
abbonamento. Di solito un indirizzo MAC funziona su un solo dispositivo alla
volta. Vedi [Portali Stalker](/stalker-portal-player/).

## Che tipo di connessione ho?

- Un unico indirizzo lungo che contiene `username=` e `password=`: incollalo
  così com'è.
- Server, nome utente e password separati: **Server e credenziali (Xtream
  Codes)**.
- Un indirizzo che finisce con `.m3u` o `.m3u8`, oppure un file: **Indirizzo
  della playlist (M3U)**.
- L'indirizzo di un portale e un indirizzo MAC: **Portale Stalker (indirizzo
  MAC)**.

Se non hai nessuno di questi, ti serve prima un abbonamento o una playlist:
Kepuli-TV è solo un lettore e non include canali. Un provider che offre
soltanto una propria app o un proprio sito web non si può aggiungere.

## Gli elenchi si caricano, ma un canale non parte

- **Prova un altro canale.** Se non funziona solo quello, probabilmente è fuori
  servizio presso il provider.
- **«Autorizzazione necessaria»** significa che il flusso arriva da un altro
  server: scegli **Consenti accesso**, oppure **Consenti tutti gli indirizzi**
  quando il canale ti inoltra a un server che il browser non nomina.
- **Cambia la modalità di riproduzione** sotto l'immagine da **Automatico** a
  **TS** o **HLS**.
- **Chiudi gli altri dispositivi.** Molti abbonamenti consentono una sola
  connessione alla volta.
- **«Nessuna trasmissione al momento»** significa che il provider ha inviato un
  avviso o una clip al posto del canale, per esempio perché non viene trasmesso
  nel tuo paese.

## L'immagine va a scatti o si ferma

Scegli un'immagine più piccola accanto alla modalità di riproduzione, se il
canale ne offre diverse. Prova un cavo o un posto più vicino al router, e il
canale in un momento più tranquillo: il server del provider è spesso più carico
la sera. Nelle impostazioni del browser verifica che l'accelerazione grafica
sia attiva. **Mostra le statistiche dello stream sopra l'immagine**, nelle
impostazioni, mostra la risoluzione e il bitrate.

## Un film non ha audio o non parte

I browser non riproducono tutti i formati. Kepuli-TV spacchetta i file MKV e
decodifica da sé l'audio AC-3, E-AC-3 e DTS, ma alcuni file vanno oltre le sue
possibilità: il menu ☰ sotto l'immagine li passa a VLC. Vedi
[MKV nel browser](/mkv-player-browser/).

## Gli elenchi sono vecchi, o manca qualcosa

In **Impostazioni › Account e dati**, apri **Gestisci i dati memorizzati** e
scegli **Aggiorna elenchi**. Una categoria che hai nascosto resta nascosta
finché non la mostri di nuovo.

## Niente di tutto questo ha aiutato

Scrivi a [contact@kepuli.tv](mailto:contact@kepuli.tv) oppure apri una
[segnalazione su GitHub](https://github.com/BigTimeSam/kepuli-tv/issues).
Indica il tuo browser o dispositivo, la versione di Kepuli-TV, il tipo di
connessione e il messaggio che hai visto. Ometti il nome utente, la password e
qualsiasi indirizzo che li contenga.
