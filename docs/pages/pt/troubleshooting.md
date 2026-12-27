---
title: Solução de problemas de conexão e reprodução | Kepuli-TV
description: A conexão falha, um canal não toca ou a imagem trava? O que significa cada mensagem do Kepuli-TV, as causas mais prováveis e o que tentar primeiro.
alt: O Kepuli-TV reproduzindo um canal ao vivo ao lado da lista de canais
---

# Solução de problemas

O que significam as mensagens do Kepuli-TV, o que costuma causá-las e o que
tentar, do mais provável ao menos provável. A maioria dos problemas vem do
endereço, da permissão do navegador ou do servidor do provedor.

## A conexão falha: o que verifico primeiro?

1. **Cole, não digite.** Copie o endereço inteiro da mensagem do seu provedor,
   do `http` até o fim. O Kepuli-TV descobre por ele que tipo de conexão é.
2. **Permita o acesso.** O navegador pergunta se o Kepuli-TV pode acessar o
   servidor do seu provedor. Sem **Permitir**, nada pode ser carregado.
3. **Desligue a VPN**, ou ligue-a, e tente de novo. Alguns provedores recusam
   conexões por VPN, outros só funcionam em certos países.
4. **Teste os mesmos dados em outro player ou em outro dispositivo.** Se também
   não funcionarem lá, o problema está na conta ou no servidor, e o seu provedor
   pode ajudar.

## “O servidor não respondeu”

Não foi possível alcançar o servidor. As causas mais comuns:

- um endereço ou uma porta digitados errado, ou `https` onde o provedor usa
  `http`, ou o contrário
- o navegador não recebeu permissão para acessar o servidor: nesse caso a
  mensagem avisa, e **Permitir acesso** é o primeiro botão
- uma VPN, um firewall, um filtro de DNS ou o seu provedor de internet bloqueia
  o servidor
- o servidor do provedor está fora do ar: tente de novo em alguns minutos

## “O servidor não aceitou este usuário e esta senha”

Copie de novo o nome de usuário e a senha da mensagem do seu provedor:
maiúsculas e minúsculas fazem diferença, e é fácil copiar junto um espaço no
final. Se estiverem certos, pergunte ao provedor se a conta está ativa. Quando a
assinatura venceu, o player informa a data.

## “O servidor recusou o acesso”

O servidor respondeu, mas não deixou nada passar. Geralmente é um bloqueio por
país, uma VPN ou tentativas demais em pouco tempo. Tente sem a VPN ou por outro
país, espere alguns minutos e pergunte ao provedor qual endereço usar onde você
está.

Alguns servidores também só aceitam players que conhecem. Se o seu provedor
indicar um **User-Agent** específico, escreva-o nas configurações da conexão, em
**Configurações avançadas** (a partir da versão 1.22.0).

## “Este endereço não responde como um servidor Xtream Codes”

O endereço leva a algum lugar, mas não a um servidor Xtream Codes. Confira o
servidor e a porta. Se o seu provedor deu a você um endereço de playlist,
escolha **Endereço da playlist (M3U)** e cole-o inteiro ali. A partir da versão 1.21.0, uma conta
nova cujo servidor só tem uma playlist se conecta por ela sozinha. Veja
[Xtream Codes](/xtream-codes-player/) e
[playlists M3U](/m3u-playlist-player/).

## “O endereço não retornou uma playlist M3U”

O servidor enviou uma página web ou uma mensagem de erro no lugar da playlist:
muitas vezes uma página de login, um aviso de conta vencida ou a resposta a um
endereço cortado. Abra o endereço em uma aba do navegador. Uma playlist é salva
como arquivo ou mostrada como texto que começa com `#EXTM3U`; uma página
significa que você precisa de outro endereço do seu provedor.

## O portal Stalker não conecta

Confira se o endereço do portal é o que o seu provedor informou, muitas vezes
terminado em `/c/`, e se o endereço MAC é o registrado na sua assinatura. Um
endereço MAC costuma funcionar em um dispositivo por vez. Veja
[portais Stalker](/stalker-portal-player/).

## Que tipo de conexão eu tenho?

- Um endereço longo com `username=` e `password=`: cole-o como está.
- Servidor, nome de usuário e senha separados: **Servidor e credenciais (Xtream Codes)**.
- Um endereço que termina em `.m3u` ou `.m3u8`, ou um arquivo: **Endereço da playlist (M3U)**.
- Um endereço de portal e um endereço MAC: **Portal Stalker (endereço MAC)**.

Se você não tem nada disso, primeiro precisa de uma assinatura ou de uma
playlist: o Kepuli-TV é apenas um player e não vem com canais. Um serviço que só
oferece um aplicativo ou site próprio não pode ser adicionado.

## As listas carregam, mas um canal não toca

- **Tente outro canal.** Se só um falha, provavelmente ele está fora do ar no
  provedor.
- **“Permissão necessária”** significa que a transmissão vem de outro servidor: escolha
  **Permitir acesso**, ou **Permitir todos os endereços** quando o canal leva você a um servidor que o
  navegador não informa.
- **Troque o modo de reprodução** abaixo da imagem, de **Automático** para **TS** ou
  **HLS**.
- **Feche os outros dispositivos.** Muitas assinaturas permitem uma conexão por
  vez.
- **“Sem emissão neste momento”** significa que o provedor enviou um aviso ou um vídeo curto no lugar
  do canal, por exemplo porque ele não é exibido no seu país.

## A imagem trava ou para

Escolha uma imagem menor ao lado do modo de reprodução, se o canal tiver vários
tamanhos. Tente um cabo ou um lugar mais perto do roteador, e o canal em um
horário mais tranquilo: o servidor do provedor costuma ficar mais cheio à noite.
Nas configurações do navegador, veja se a aceleração gráfica está ativada.
**Mostrar estatísticas da transmissão sobre a imagem**, nas configurações, mostra a resolução e a taxa de bits.

## Um filme não tem som ou não toca

Os navegadores não reproduzem todos os formatos. O Kepuli-TV desempacota
arquivos MKV e decodifica o som AC-3, E-AC-3 e DTS por conta própria, mas alguns
arquivos estão além dele: o menu ☰ abaixo da imagem os envia para o VLC. Veja
[MKV no navegador](/mkv-player-browser/).

## As listas estão antigas ou falta alguma coisa

Em **Configurações › Conta e dados**, abra **Gerenciar dados armazenados** e escolha **Atualizar listas**. Uma categoria que
você ocultou continua oculta até você mostrá-la de novo.

## Nada disto ajudou

Escreva para [contact@kepuli.tv](mailto:contact@kepuli.tv) ou abra uma
[issue no GitHub](https://github.com/BigTimeSam/kepuli-tv/issues). Informe o seu navegador ou dispositivo,
a versão do Kepuli-TV, o tipo de conexão e a mensagem que você viu. Não inclua o
seu nome de usuário, a sua senha nem endereços que os contenham.
