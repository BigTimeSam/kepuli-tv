---
title: Perguntas e respostas | Kepuli-TV – Player IPTV
description: O Kepuli-TV é gratuito? Vem com canais? Funciona no Android e no iPhone? Respostas curtas sobre o player IPTV para Chrome, Firefox, Edge e Android.
alt: O Kepuli-TV reproduzindo um canal ao vivo ao lado da lista de canais
---

# Perguntas e respostas

Respostas curtas sobre o Kepuli-TV, o player IPTV gratuito para Chrome,
Firefox, Edge e Android, com um link para a página que traz o passo a passo.

## O Kepuli-TV é gratuito?

Sim. É gratuito e de código aberto, sob a licença MIT. Não há cadastro conosco
nem versão paga, e o player não nos envia nada.

## O Kepuli-TV vem com canais?

Não. É apenas um player. Não vem com canais, playlists nem mídia e não
reproduz nada até você adicionar uma conta ou uma playlist do seu próprio
provedor. Não vendemos, não fornecemos nem recomendamos assinaturas de IPTV.

## Em quais navegadores ele funciona?

No Google Chrome 116 ou mais recente, no Mozilla Firefox 130 ou mais recente e
no Microsoft Edge no computador, no Firefox para Android 142 ou mais recente e
no Orion no iPhone. Veja [Chrome](/iptv-player-chrome/),
[Firefox](/iptv-player-firefox/), [Android](/iptv-player-android/) e
[iPhone](/iptv-player-iphone/).

## O Kepuli-TV tem vínculo com algum provedor de IPTV?

Não, nem com qualquer outra empresa: é um projeto independente. Use-o apenas
para conteúdo que você tem o direito de assistir.

## Funciona no Android?

Sim. O Kepuli-TV é um aplicativo próprio para celulares e tablets Android, em
teste no Google Play: para participar do teste são três passos, que estão na
[página do aplicativo para Android](/iptv-app-android/). Ele também funciona
no [Firefox para Android](/iptv-player-android/). O Chrome para Android não
instala extensões.

## Funciona no Android TV e no Google TV?

Sim, com o mesmo [aplicativo para Android](/iptv-app-android/), comandado pelo
controle remoto. Você entra no teste pelo celular ou pelo computador e instala
o aplicativo pela Play Store da própria TV.

## Funciona no iPhone?

Sim, no navegador Orion, que instala extensões do Firefox no iOS. O Safari não
instala. O passo a passo está na [página do iPhone](/iptv-player-iphone/). Um
aplicativo próprio para o iPhone e o iPad chega em breve.

## Como adiciono uma playlist M3U?

Cole o endereço dela no primeiro campo, ou escolha o arquivo, e pressione
**Conectar**. Veja [Playlists M3U](/m3u-playlist-player/).

## Como me conecto com o Xtream Codes?

Cole o endereço que o seu provedor enviou, ou informe o servidor, o nome de
usuário e a senha. Veja [Xtream Codes](/xtream-codes-player/).

## Ele aceita portais Stalker e endereços MAC?

Sim: o endereço do portal e o endereço MAC registrado na sua própria
assinatura. Veja [Portais Stalker](/stalker-portal-player/).

## "O servidor do provedor está mal configurado": o que isso significa? {#https}

Você informou um endereço que começa com `http://`, mas a conexão foi mudada
para `https://`, e ali o servidor não responde. Seu nome de usuário e sua senha
não são a causa, e a falha não está no Kepuli-TV.

**Um exemplo.** Seu provedor lhe dá o endereço `http://tv.panel.example.com`. O
servidor responde ali, mas as configurações do domínio (DNS) têm um registro
HTTPS, que manda os navegadores usarem HTTPS. O navegador obedece e abre
`https://tv.panel.example.com`. O servidor não tem um certificado válido para
esse nome, então a conexão falha antes de carregar qualquer coisa.

**Por que funciona em outro player?** Muitos players não leem o registro e usam
o endereço como você o informou. Um navegador segue o registro, e uma extensão
não pode impedir isso. A falha também pode ir e vir, porque o navegador nem
sempre recebe o registro a tempo.

**O que você pode fazer?**

- Peça outro endereço ao provedor. Muitos têm vários.
- Diga ao provedor: "O domínio tem um registro DNS HTTPS, mas o HTTPS não
  funciona no servidor." Ele pode adicionar um certificado ou remover o
  registro.
- Não mude o protocolo para HTTPS nas configurações: é justamente ele que
  falha.

## Tem guia de programação (EPG)?

Sim, com catch-up, pesquisa de programas e lembretes. Veja
[o guia de programação](/iptv-epg-guide/).

## Posso assistir a filmes e séries?

Sim. Filmes e séries têm abas próprias, com capas, sinopses e pontos para
retomar, e os arquivos MKV tocam na aba. Veja
[MKV no navegador](/mkv-player-browser/).

## Preciso de um player de mídia separado?

Não. Tudo toca no próprio Kepuli-TV. Para o raro arquivo que ele não consegue
reproduzir, o menu do player passa a transmissão para o VLC.

## Posso gravar?

Sim: o canal que você está assistindo ou um programa agendado pelo guia. A
gravação fica desativada até você ativá-la nas configurações, e as gravações
são para uso próprio.

## Onde ficam o meu nome de usuário e a minha senha?

No armazenamento do próprio player, no seu dispositivo. Só chegam aos seus
outros computadores se você ativar a sincronização e incluir as senhas. Veja a
[política de privacidade](/privacy/).

## Em quais idiomas ele está disponível?

Trinta, que você troca nas configurações.

## Algo não funciona. Onde peço ajuda?

A página de [solução de problemas](/troubleshooting/) passa pelas mensagens e
pelas causas mais comuns. Se não ajudar, escreva para [contact@kepuli.tv](mailto:contact@kepuli.tv). Se for um bug, abra uma [issue no GitHub](https://github.com/BigTimeSam/kepuli-tv/issues)
informando o seu navegador ou dispositivo e os passos, sem incluir as suas credenciais.
