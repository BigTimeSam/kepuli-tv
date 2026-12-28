---
title: Questions et réponses | Kepuli-TV – Lecteur IPTV
description: Kepuli-TV est-il gratuit ? Contient-il des chaînes ? Fonctionne-t-il sur Android et sur iPhone ? Des réponses courtes sur le lecteur IPTV pour Chrome, Firefox, Edge et Android.
alt: Kepuli-TV lit une chaîne en direct à côté de la liste des chaînes
---

# Questions et réponses

Des réponses courtes sur Kepuli-TV, le lecteur IPTV gratuit pour Chrome,
Firefox, Edge et Android, avec un lien vers la page qui décrit les étapes.

## Kepuli-TV est-il gratuit ?

Oui. Il est gratuit et open source, sous licence MIT. Il n’y a ni compte à
créer chez nous ni version payante, et le lecteur ne nous envoie rien.

## Kepuli-TV est-il livré avec des chaînes ?

Non. Ce n’est qu’un lecteur. Il est livré sans chaînes, sans playlists et
sans médias, et ne lit rien tant que vous n’avez pas ajouté un compte ou une
playlist de votre propre fournisseur. Nous ne vendons, ne fournissons et ne
recommandons aucun abonnement IPTV.

## Dans quels navigateurs fonctionne-t-il ?

Google Chrome 116 ou plus récent, Mozilla Firefox 130 ou plus récent et
Microsoft Edge sur un ordinateur, Firefox pour Android 142 ou plus récent, et
Orion sur iPhone. Voir [Chrome](/iptv-player-chrome/),
[Firefox](/iptv-player-firefox/), [Android](/iptv-player-android/) et
[iPhone](/iptv-player-iphone/).

## Kepuli-TV est-il affilié à un fournisseur IPTV ?

Non, ni à aucune autre entreprise : c’est un projet indépendant. Ne l’utilisez
que pour des contenus que vous avez le droit de regarder.

## Fonctionne-t-il sur Android ?

Oui. Kepuli-TV est une application à part entière pour les téléphones et les
tablettes Android, en test sur Google Play : rejoindre le test se fait en
trois étapes, décrites sur la [page de l’application
Android](/iptv-app-android/). Il fonctionne aussi dans [Firefox pour
Android](/iptv-player-android/). Chrome pour Android n’installe pas
d’extensions.

## Fonctionne-t-il sur Android TV et Google TV ?

Oui, avec la même [application Android](/iptv-app-android/), qui se pilote à
la télécommande. Vous rejoignez le test sur un téléphone ou un ordinateur, et
vous installez l’application depuis le Play Store du téléviseur.

## Fonctionne-t-il sur iPhone ?

Oui, dans le navigateur Orion, qui installe les modules complémentaires de
Firefox sur iOS. Safari ne le fait pas. Les étapes sont sur la [page
iPhone](/iptv-player-iphone/). Une application pour l’iPhone et l’iPad arrive
bientôt.

## Comment ajouter une playlist M3U ?

Collez son adresse dans le premier champ, ou choisissez le fichier, puis
appuyez sur **Se connecter**. Voir [Playlists M3U](/m3u-playlist-player/).

## Comment se connecter avec Xtream Codes ?

Collez l’adresse envoyée par votre fournisseur, ou saisissez le serveur, le
nom d’utilisateur et le mot de passe. Voir [Xtream Codes](/xtream-codes-player/).

## Les portails Stalker et les adresses MAC sont-ils pris en charge ?

Oui : l’adresse du portail et l’adresse MAC enregistrée pour votre propre
abonnement. Voir [Portails Stalker](/stalker-portal-player/).

## "Le serveur du fournisseur est mal configuré": qu’est-ce que cela signifie ? {#https}

Vous avez saisi une adresse qui commence par `http://`, mais la connexion est
passée en `https://`, et le serveur n’y répond pas. Votre nom d’utilisateur et
votre mot de passe ne sont pas en cause, et l’erreur ne vient pas de Kepuli-TV.

**Un exemple.** Votre fournisseur vous donne l’adresse
`http://tv.panel.example.com`. Le serveur y répond, mais les réglages du
domaine (DNS) contiennent un enregistrement HTTPS, qui demande aux navigateurs
d’utiliser HTTPS. Le navigateur obéit et ouvre `https://tv.panel.example.com`.
Le serveur n’a pas de certificat valide pour ce nom : la connexion échoue donc
avant que quoi que ce soit ne soit chargé.

**Pourquoi cela fonctionne-t-il dans un autre lecteur ?** Beaucoup de lecteurs
ne lisent pas l’enregistrement et utilisent l’adresse telle que vous l’avez
saisie. Un navigateur suit l’enregistrement, et une extension ne peut pas
l’empêcher. L’erreur peut aussi aller et venir, car le navigateur ne reçoit pas
toujours l’enregistrement à temps.

**Que pouvez-vous faire ?**

- Demandez une autre adresse au fournisseur. Beaucoup en ont plusieurs.
- Dites au fournisseur : "Le domaine a un enregistrement DNS HTTPS, mais HTTPS
  ne fonctionne pas sur le serveur." Il peut ajouter un certificat ou supprimer
  l’enregistrement.
- Ne passez pas le protocole en HTTPS dans les réglages : c’est justement ce
  qui ne fonctionne pas.

## Y a-t-il un guide des programmes (EPG) ?

Oui, avec le replay, la recherche de programmes et les rappels. Voir
[le guide des programmes](/iptv-epg-guide/).

## Puis-je regarder des films et des séries ?

Oui. Les films et les séries ont chacun leur onglet, avec jaquettes, résumés
et reprise de la lecture, et les fichiers MKV se lisent dans l’onglet. Voir
[Le MKV dans le navigateur](/mkv-player-browser/).

## Faut-il un lecteur multimédia à part ?

Non. Tout se lit dans Kepuli-TV même. Pour le rare fichier qu’il ne sait pas
lire, le menu du lecteur passe le flux à VLC.

## Puis-je enregistrer ?

Oui : la chaîne que vous regardez, ou une émission programmée depuis le
guide. L’enregistrement est désactivé tant que vous ne l’activez pas dans
les réglages, et les enregistrements sont réservés à votre usage personnel.

## Où sont conservés mon nom d’utilisateur et mon mot de passe ?

Dans le stockage du lecteur, sur votre appareil. Ils n’atteignent vos autres
ordinateurs que si vous activez la synchronisation et y incluez les mots de
passe. Voir la [politique de confidentialité](/privacy/).

## Quelles langues parle-t-il ?

Trente, à choisir dans les réglages.

## Quelque chose ne fonctionne pas. Où demander ?

La page [Dépannage](/troubleshooting/) passe en revue les messages et les causes
habituelles. Écrivez à [contact@kepuli.tv](mailto:contact@kepuli.tv) si elle ne
suffit pas. Pour un bogue, ouvrez un
[ticket sur GitHub](https://github.com/BigTimeSam/kepuli-tv/issues) en
indiquant votre navigateur ou votre appareil et les étapes, sans vos
identifiants.
