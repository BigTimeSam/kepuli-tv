---
title: Preguntas y respuestas | Kepuli-TV – Reproductor IPTV
description: ¿Kepuli-TV es gratis? ¿Incluye canales? ¿Funciona en Android y en el iPhone? Respuestas breves sobre el reproductor IPTV para Chrome, Firefox, Edge y Android.
alt: Kepuli-TV reproduce un canal en directo junto a la lista de canales
---

# Preguntas y respuestas

Respuestas breves sobre Kepuli-TV, el reproductor IPTV gratuito para Chrome,
Firefox, Edge y Android, con un enlace a la página que explica los pasos.

## ¿Kepuli-TV es gratis?

Sí. Es gratuito y de código abierto, con licencia MIT. No hay cuenta que abrir
con nosotros ni versión de pago, y el reproductor no nos envía nada.

## ¿Kepuli-TV incluye canales?

No. Es solo un reproductor. No incluye canales, listas ni contenido
multimedia, y no reproduce nada hasta que añades una cuenta o una lista de tu
propio proveedor. No vendemos, ofrecemos ni recomendamos suscripciones de
IPTV.

## ¿En qué navegadores funciona?

En Google Chrome 116 o posterior, Mozilla Firefox 130 o posterior y Microsoft
Edge en un ordenador, en Firefox para Android 142 o posterior y en Orion en el
iPhone. Consulta [Chrome](/iptv-player-chrome/),
[Firefox](/iptv-player-firefox/), [Android](/iptv-player-android/) e
[iPhone](/iptv-player-iphone/).

## ¿Kepuli-TV está vinculado a algún proveedor de IPTV?

No, ni a ninguna otra empresa: es un proyecto independiente. Úsalo solo para
contenido que tengas derecho a ver.

## ¿Funciona en Android?

Sí. Kepuli-TV es una aplicación propia para móviles y tabletas Android, en
pruebas en Google Play: apuntarse a la prueba son tres pasos, que están en la
[página de la aplicación para Android](/iptv-app-android/). También funciona
en [Firefox para Android](/iptv-player-android/). Chrome para Android no
instala extensiones.

## ¿Funciona en Android TV y Google TV?

Sí, con la misma [aplicación para Android](/iptv-app-android/), que se maneja
con el mando a distancia. Te apuntas a la prueba en un móvil o un ordenador e
instalas la aplicación desde la Play Store del propio televisor.

## ¿Funciona en el iPhone?

Sí, en el navegador Orion, que instala complementos de Firefox en iOS. Safari
no lo hace. Los pasos están en la [página del iPhone](/iptv-player-iphone/).
Próximamente habrá una aplicación propia para el iPhone y el iPad.

## ¿Cómo añado una lista M3U?

Pega su dirección en el primer campo, o elige el archivo, y pulsa
**Conectar**. Consulta [Listas M3U](/m3u-playlist-player/).

## ¿Cómo me conecto con Xtream Codes?

Pega la dirección que te envió tu proveedor, o introduce el servidor, el
usuario y la contraseña. Consulta [Xtream Codes](/xtream-codes-player/).

## ¿Admite portales Stalker y direcciones MAC?

Sí: la dirección del portal y la dirección MAC registrada en tu propia
suscripción. Consulta [Portales Stalker](/stalker-portal-player/).

## "El servidor del proveedor está mal configurado": ¿qué significa? {#https}

Has introducido una dirección que empieza por `http://`, pero la conexión se
cambió a `https://`, y ahí el servidor no responde. Tu usuario y tu contraseña
no son la causa, y el fallo no está en Kepuli-TV.

**Un ejemplo.** Tu proveedor te da la dirección `http://tv.panel.example.com`.
El servidor responde ahí, pero los ajustes del dominio (DNS) contienen un
registro HTTPS que indica a los navegadores que usen HTTPS. El navegador
obedece y abre `https://tv.panel.example.com`. El servidor no tiene un
certificado válido para ese nombre, así que la conexión falla antes de cargar
nada.

**¿Por qué funciona en otro reproductor?** Muchos reproductores no leen el
registro y usan la dirección tal como la has introducido. Un navegador sigue el
registro, y una extensión no puede impedirlo. El fallo también puede ir y
venir, porque el navegador no siempre recibe el registro a tiempo.

**¿Qué puedes hacer?**

- Pide otra dirección al proveedor. Muchos tienen varias.
- Dile al proveedor: "El dominio tiene un registro DNS HTTPS, pero HTTPS no
  funciona en el servidor." Puede añadir un certificado o quitar el registro.
- No cambies el protocolo a HTTPS en los ajustes: es justo lo que falla.

## ¿Hay guía de programación (EPG)?

Sí, con catch-up, búsqueda de programas y recordatorios. Consulta
[la guía de programación](/iptv-epg-guide/).

## ¿Puedo ver películas y series?

Sí. Las películas y las series tienen sus propias pestañas, con carátulas,
sinopsis y el punto donde lo dejaste, y los archivos MKV se reproducen en la
pestaña. Consulta [MKV en el navegador](/mkv-player-browser/).

## ¿Necesito un reproductor multimedia aparte?

No. Todo se reproduce en el propio Kepuli-TV. Para el raro archivo que no
puede reproducir, el menú del reproductor pasa la emisión a VLC.

## ¿Puedo grabar?

Sí: el canal que estás viendo o un programa planificado desde la guía. La
grabación está desactivada hasta que la activas en los ajustes, y las
grabaciones son para tu uso personal.

## ¿Dónde se guardan mi usuario y mi contraseña?

En el almacenamiento del propio reproductor, en tu dispositivo. Solo llegan a
tus otros ordenadores si activas la sincronización e incluyes las contraseñas.
Consulta la [política de privacidad](/privacy/).

## ¿Qué idiomas habla?

Treinta, y se cambian en los ajustes.

## Algo no funciona. ¿Dónde pregunto?

[Solución de problemas](/troubleshooting/) repasa los mensajes y las causas
habituales. Escribe a [contact@kepuli.tv](mailto:contact@kepuli.tv) si no te
sirve. Si es un error, abre una
[incidencia en GitHub](https://github.com/BigTimeSam/kepuli-tv/issues) con tu
navegador o dispositivo y los pasos, y no incluyas tus credenciales.
