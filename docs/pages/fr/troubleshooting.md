---
title: Dépannage : problèmes de connexion et de lecture | Kepuli-TV
description: La connexion échoue, une chaîne ne se lit pas ou l’image saccade ? Le sens de chaque message de Kepuli-TV, les causes probables et ce qu’il faut essayer d’abord.
alt: Kepuli-TV lit une chaîne en direct à côté de la liste des chaînes
---

# Dépannage

Ce que signifient les messages de Kepuli-TV, ce qui les cause le plus souvent et
quoi essayer, le plus probable en premier. La plupart des problèmes viennent de
l’adresse, de l’autorisation du navigateur ou du serveur du fournisseur.

## La connexion échoue : que vérifier d’abord ?

1. **Collez, ne tapez pas.** Copiez l’adresse entière depuis le message de votre
   fournisseur, de `http` jusqu’à la fin. Kepuli-TV en déduit de quel type de
   connexion il s’agit.
2. **Autorisez l’accès.** Le navigateur demande si Kepuli-TV peut accéder au
   serveur de votre fournisseur. Sans **Autoriser**, rien ne peut être chargé.
3. **Désactivez le VPN**, ou activez-le, puis réessayez. Certains fournisseurs
   refusent les connexions passant par un VPN, d’autres ne fonctionnent que
   depuis certains pays.
4. **Essayez les mêmes informations dans un autre lecteur ou sur un autre
   appareil.** Si elles n’y fonctionnent pas non plus, le problème vient du
   compte ou du serveur, et votre fournisseur peut vous aider.

## « Le serveur n’a pas répondu »

Le serveur n’a pas pu être joint du tout. Les causes habituelles :

- une adresse ou un port mal saisis, ou `https` là où le fournisseur utilise
  `http`, ou l’inverse
- le navigateur n’a pas été autorisé à accéder au serveur : le message le dit
  alors, et **Autoriser l’accès** est le premier bouton
- un VPN, un pare-feu, un filtre DNS ou votre fournisseur d’accès à Internet
  bloque le serveur
- le serveur du fournisseur est en panne : réessayez dans quelques minutes

## « Le serveur n’a pas accepté ce nom d’utilisateur et ce mot de passe »

Copiez de nouveau le nom d’utilisateur et le mot de passe depuis le message de
votre fournisseur : les majuscules et les minuscules comptent, et un espace à la
fin se copie facilement avec le reste. S’ils sont corrects, demandez à votre
fournisseur si le compte est actif. Pour un abonnement expiré, la date est
indiquée.

## « Le serveur a refusé l’accès »

Le serveur a répondu mais n’a rien laissé passer. Il s’agit généralement d’un
blocage par pays, d’un VPN ou de trop de tentatives en peu de temps. Essayez
sans le VPN ou en passant par un autre pays, attendez quelques minutes et
demandez à votre fournisseur quelle adresse utiliser là où vous êtes.

Certains serveurs n’acceptent aussi que les lecteurs qu’ils connaissent. Si
votre fournisseur vous indique un **User-Agent** précis, saisissez-le dans les
réglages de la connexion, sous **Réglages avancés** (à partir de la version
1.22.0).

## « Cette adresse ne répond pas comme un serveur Xtream Codes »

L’adresse mène quelque part, mais pas à un serveur Xtream Codes. Vérifiez le
serveur et le port. Si votre fournisseur vous a donné une adresse de playlist,
choisissez **Adresse de la playlist (M3U)** et collez-la en entier à cet
endroit. À partir de la version 1.21.0, un nouveau compte dont le serveur n’a
qu’une playlist est connecté automatiquement par celle-ci. Voir
[Xtream Codes](/xtream-codes-player/) et
[Playlists M3U](/m3u-playlist-player/).

## « L’adresse n’a pas renvoyé de playlist M3U »

Le serveur a envoyé une page web ou un message d’erreur à la place de la
playlist : souvent une page de connexion, un avis de compte expiré ou la réponse
à une adresse tronquée. Ouvrez l’adresse dans un onglet du navigateur. Une
playlist est enregistrée comme fichier ou affichée comme un texte qui commence
par `#EXTM3U` ; si vous voyez une page, il vous faut une autre adresse de votre
fournisseur.

## Le portail Stalker ne se connecte pas

Vérifiez que l’adresse du portail est celle donnée par votre fournisseur, qui se
termine souvent par `/c/`, et que l’adresse MAC est celle enregistrée pour votre
abonnement. Une adresse MAC ne fonctionne généralement que sur un appareil à la
fois. Voir [Portails Stalker](/stalker-portal-player/).

## Quel type de connexion ai-je ?

- Une longue adresse contenant `username=` et `password=` : collez-la telle
  quelle.
- Un serveur, un nom d’utilisateur et un mot de passe séparés : **Serveur et
  identifiants (Xtream Codes)**.
- Une adresse qui se termine par `.m3u` ou `.m3u8`, ou un fichier : **Adresse de
  la playlist (M3U)**.
- Une adresse de portail et une adresse MAC : **Portail Stalker (adresse MAC)**.

Si vous n’avez rien de tout cela, il vous faut d’abord un abonnement ou une
playlist : Kepuli-TV n’est qu’un lecteur et n’est livré avec aucune chaîne. Un
fournisseur qui ne propose que sa propre application ou son propre site web ne
peut pas être ajouté.

## Les listes se chargent, mais une chaîne ne se lit pas

- **Essayez une autre chaîne.** Si une seule échoue, elle est probablement en
  panne chez le fournisseur.
- **« Autorisation requise »** signifie que le flux vient d’un autre serveur :
  choisissez **Autoriser l’accès**, ou **Autoriser toutes les adresses** quand
  la chaîne vous renvoie vers un serveur que le navigateur ne nomme pas.
- **Changez le mode de lecture** sous l’image, de **Automatique** à **TS** ou
  **HLS**.
- **Fermez les autres appareils.** Beaucoup d’abonnements n’autorisent qu’une
  connexion à la fois.
- **« Pas de diffusion en ce moment »** signifie que le fournisseur a envoyé un
  avis ou un clip à la place de la chaîne, par exemple parce qu’elle n’est pas
  diffusée dans votre pays.

## L’image saccade ou s’arrête

Choisissez une image plus petite à côté du mode de lecture, si la chaîne existe
en plusieurs tailles. Essayez un câble ou un endroit plus proche du routeur, et
la chaîne à un moment plus calme : le serveur d’un fournisseur est souvent le
plus chargé le soir. Dans les réglages du navigateur, vérifiez que
l’accélération graphique est activée. **Afficher les statistiques du flux sur
l’image**, dans les réglages, montre la résolution et le débit.

## Un film n’a pas de son ou ne se lit pas

Les navigateurs ne lisent pas tous les formats. Kepuli-TV déballe les fichiers
MKV et décode lui-même le son AC-3, E-AC-3 et DTS, mais quelques fichiers le
dépassent : le menu ☰ sous l’image les confie à VLC. Voir
[Le MKV dans le navigateur](/mkv-player-browser/).

## Les listes sont anciennes, ou il manque quelque chose

Sous **Réglages › Compte et données**, ouvrez **Gérer les données stockées** et
choisissez **Actualiser les listes**. Une catégorie que vous avez masquée le
reste jusqu’à ce que vous l’affichiez de nouveau.

## Rien ici n’a aidé

Écrivez à [contact@kepuli.tv](mailto:contact@kepuli.tv) ou ouvrez un
[ticket sur GitHub](https://github.com/BigTimeSam/kepuli-tv/issues).
Indiquez-nous votre navigateur ou votre appareil, la version de Kepuli-TV, le
type de connexion et le message affiché. N’indiquez pas votre nom d’utilisateur,
votre mot de passe ni aucune adresse qui les contient.
