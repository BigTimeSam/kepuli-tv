---
title: Solución de problemas: conexión y reproducción | Kepuli-TV
description: ¿La conexión falla, un canal no se reproduce o la imagen va a tirones? Qué significa cada mensaje de Kepuli-TV, las causas probables y qué probar primero.
alt: Kepuli-TV reproduce un canal en directo junto a la lista de canales
---

# Solución de problemas

Qué significan los mensajes de Kepuli-TV, qué suele causarlos y qué probar,
empezando por lo más probable. La mayoría de los problemas vienen de la
dirección, del permiso del navegador o del servidor del proveedor.

## La conexión falla: ¿qué compruebo primero?

1. **Pega, no escribas.** Copia la dirección completa del mensaje de tu
   proveedor, desde `http` hasta el final. A partir de ella Kepuli-TV deduce de
   qué tipo de conexión se trata.
2. **Permite el acceso.** El navegador pregunta si Kepuli-TV puede acceder al
   servidor de tu proveedor. Sin **Permitir** no se puede cargar nada.
3. **Desactiva la VPN**, o actívala, y vuelve a intentarlo. Algunos proveedores
   rechazan las conexiones a través de una VPN, otros solo funcionan desde
   ciertos países.
4. **Prueba los mismos datos en otro reproductor o en otro dispositivo.** Si
   tampoco funcionan allí, el fallo está en la cuenta o en el servidor, y tu
   proveedor puede ayudarte.

## «El servidor no respondió»

No se pudo llegar al servidor de ningún modo. Las causas habituales:

- una dirección o un puerto mal escritos, o `https` donde el proveedor usa
  `http`, o al revés
- no se ha permitido al navegador acceder al servidor: el mensaje lo dice
  entonces, y **Permitir acceso** es el primer botón
- una VPN, un cortafuegos, un filtro DNS o tu proveedor de internet bloquea el
  servidor
- el servidor del proveedor está caído: vuelve a intentarlo en unos minutos

## «El servidor no aceptó este usuario y esta contraseña»

Vuelve a copiar el usuario y la contraseña del mensaje de tu proveedor: las
mayúsculas y las minúsculas importan, y es fácil copiar sin querer un espacio al
final. Si son correctos, pregunta a tu proveedor si la cuenta está activa. De
una suscripción caducada se indica la fecha.

## «El servidor denegó el acceso»

El servidor respondió, pero no dejó pasar nada. Suele ser un bloqueo por país,
una VPN o demasiados intentos en poco tiempo. Prueba sin la VPN o a través de
otro país, espera unos minutos y pregunta a tu proveedor qué dirección usar
donde estás.

Algunos servidores además solo dejan entrar a los reproductores que conocen. Si
tu proveedor te indica un **User-Agent** determinado, escríbelo en los ajustes
de la conexión, en **Ajustes avanzados** (desde la versión 1.22.0).

## «Esta dirección no responde como un servidor Xtream Codes»

La dirección lleva a algún sitio, pero no a un servidor Xtream Codes. Revisa el
servidor y el puerto. Si tu proveedor te dio una dirección de lista, elige
**Dirección de la lista (M3U)** y pégala entera allí. A partir de la versión
1.21.0, una cuenta nueva cuyo servidor solo tiene una lista se conecta a través
de ella automáticamente. Consulta [Xtream Codes](/xtream-codes-player/) y
[Listas M3U](/m3u-playlist-player/).

## «La dirección no devolvió una lista M3U»

El servidor envió una página web o un mensaje de error en lugar de la lista: a
menudo una página de inicio de sesión, un aviso de cuenta caducada o la
respuesta a una dirección cortada. Abre la dirección en una pestaña del
navegador. Una lista se guarda como archivo o se muestra como texto que empieza
por `#EXTM3U`; si ves una página, necesitas otra dirección de tu proveedor.

## El portal Stalker no se conecta

Comprueba que la dirección del portal es la que te dio tu proveedor, que a
menudo termina en `/c/`, y que la dirección MAC es la registrada en tu
suscripción. Una dirección MAC suele funcionar en un solo dispositivo a la vez.
Consulta [Portales Stalker](/stalker-portal-player/).

## ¿Qué tipo de conexión tengo?

- Una dirección larga con `username=` y `password=`: pégala tal cual.
- Un servidor, un usuario y una contraseña por separado: **Servidor y
  credenciales (Xtream Codes)**.
- Una dirección que termina en `.m3u` o `.m3u8`, o un archivo: **Dirección de la
  lista (M3U)**.
- La dirección de un portal y una dirección MAC: **Portal Stalker (dirección
  MAC)**.

Si no tienes nada de esto, primero necesitas una suscripción o una lista:
Kepuli-TV es solo un reproductor y no incluye canales. No se puede añadir un
proveedor que solo ofrece su propia aplicación o su propio sitio web.

## Las listas se cargan, pero un canal no se reproduce

- **Prueba otro canal.** Si solo falla uno, probablemente esté caído en el
  proveedor.
- **«Se necesita permiso»** significa que la emisión viene de otro servidor:
  elige **Permitir acceso**, o **Permitir todas las direcciones** cuando el
  canal te envía a un servidor que el navegador no nombra.
- **Cambia el modo de reproducción** bajo la imagen de **Automático** a **TS** o
  **HLS**.
- **Cierra los demás dispositivos.** Muchas suscripciones permiten una sola
  conexión a la vez.
- **«Sin emisión en este momento»** significa que el proveedor envió un aviso o
  un clip en lugar del canal, por ejemplo porque no se emite en tu país.

## La imagen va a tirones o se detiene

Elige una imagen más pequeña junto al modo de reproducción, si el canal tiene
varios tamaños. Prueba con un cable o en un sitio más cerca del router, y el
canal en un momento más tranquilo: el servidor de un proveedor suele estar más
cargado por la noche. En los ajustes del navegador, comprueba que la
aceleración gráfica está activada. **Mostrar estadísticas de la emisión sobre la
imagen**, en los ajustes, muestra la resolución y la tasa de bits.

## Una película no tiene sonido o no se reproduce

Los navegadores no reproducen todos los formatos. Kepuli-TV desempaqueta los
archivos MKV y decodifica él mismo el sonido AC-3, E-AC-3 y DTS, pero algunos
archivos quedan fuera de su alcance: el menú ☰ bajo la imagen se los pasa a
VLC. Consulta [MKV en el navegador](/mkv-player-browser/).

## Las listas están desactualizadas o falta algo

En **Ajustes › Cuenta y datos**, abre **Gestionar datos almacenados** y elige
**Actualizar listas**. Una categoría que hayas ocultado sigue oculta hasta que
la vuelvas a mostrar.

## Nada de esto ha servido

Escribe a [contact@kepuli.tv](mailto:contact@kepuli.tv) o abre una
[incidencia en GitHub](https://github.com/BigTimeSam/kepuli-tv/issues). Dinos tu
navegador o dispositivo, la versión de Kepuli-TV, el tipo de conexión y el
mensaje que viste. No incluyas tu usuario, tu contraseña ni ninguna dirección
que los contenga.
