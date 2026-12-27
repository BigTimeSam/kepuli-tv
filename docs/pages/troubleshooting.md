---
title: Troubleshooting: connection and playback problems | Kepuli-TV
description: The connection fails, a channel does not play or the picture stutters? What each message in Kepuli-TV means, the likely causes and what to try first.
shot: 01-channels
alt: Kepuli-TV playing a live channel beside the channel list
stores: chrome, firefox, edge, android
order: 11
layout: questions
open: 2
---

# Troubleshooting

What the messages in Kepuli-TV mean, what usually causes them and what to
try, the likeliest first. Most problems come from the address, the browser's
permission or the provider's server.

## The connection fails: what do I check first?

1. **Paste, do not type.** Copy the whole address from your provider's
   message, from `http` to the end. Kepuli-TV works out from it which kind of
   connection it is.
2. **Allow access.** The browser asks whether Kepuli-TV may reach your
   provider's server. Without **Allow** nothing can be loaded.
3. **Turn the VPN off**, or on, and try again. Some providers refuse
   connections through a VPN, others work only from certain countries.
4. **Try the same details in another player or on another device.** If they do
   not work there either, the fault is in the account or the server, and your
   provider can help.

## "The server did not answer"

The server could not be reached at all. The usual causes:

- a mistyped address or port, or `https` where the provider uses `http`, or
  the other way round
- the browser has not been allowed to reach the server: the message then says
  so, and **Allow access** is the first button
- a VPN, a firewall, a DNS filter or your internet provider blocks the server
- the provider's server is down: try again in a few minutes

## "The server did not accept this username and password"

Copy the user name and the password again from your provider's message:
capital and small letters matter, and a space at the end is easily copied
along. If they are right, ask your provider whether the account is active. A
subscription that has run out is told with its date.

## "The server refused access"

The server answered but let nothing through. It is usually a block by country,
a VPN, or too many attempts in a short time. Try without the VPN or through
another country, wait a few minutes, and ask your provider which address to use
where you are.

Some servers also let in only players they know. If your provider tells you to
use a certain **User-Agent**, write it in the connection settings, under
**Advanced settings** (from version 1.22.0 on).

## "This address does not answer as an Xtream Codes server"

The address leads somewhere, but not to an Xtream Codes server. Check the
server and the port. If your provider gave you a playlist address, choose
**Playlist address (M3U)** and paste the whole of it there. From version 1.21.0
on, a new account whose server has only a playlist is connected through it by
itself. See [Xtream Codes](/xtream-codes-player/) and
[M3U playlists](/m3u-playlist-player/).

## "The address did not return an M3U playlist"

The server sent a web page or an error message in place of the playlist: often
a login page, a notice of an expired account, or an address that was cut
short. Open the address in a browser tab. A playlist is saved as a file or shown
as text that begins with `#EXTM3U`; a page means that you need another address
from your provider.

## The Stalker portal does not connect

Check that the portal's address is the one your provider gave, often ending in
`/c/`, and that the MAC address is the one registered to your subscription.
One MAC address usually works on one device at a time. See
[Stalker portals](/stalker-portal-player/).

## Which kind of connection do I have?

- One long address with `username=` and `password=` in it: paste it as it is.
- A server, a user name and a password separately: **Server and credentials
  (Xtream Codes)**.
- An address that ends in `.m3u` or `.m3u8`, or a file: **Playlist address
  (M3U)**.
- A portal address and a MAC address: **Stalker portal (MAC address)**.

If you have none of these, you need a subscription or a playlist first:
Kepuli-TV is only a player and comes with no channels. A provider that offers
nothing but an app or a website of its own cannot be added.

## The lists load, but a channel does not play

- **Try another channel.** If only one fails, it is probably down at the
  provider.
- **"Permission needed"** means that the stream comes from another server:
  choose **Allow access**, or **Allow all addresses** when the channel sends
  you on to a server the browser does not name.
- **Change the playback mode** under the picture from **Automatic** to **TS**
  or **HLS**.
- **Close the other devices.** Many subscriptions allow one connection at a
  time.
- **"No broadcast right now"** means that the provider sent a notice or a clip
  in place of the channel, for example because it is not shown in your
  country.

## The picture stutters or stops

Choose a smaller picture beside the playback mode, if the channel has several
sizes. Try a cable or a place nearer to the router, and the channel at a
quieter time: a provider's server is often busiest in the evening. In the
browser's settings, see that graphics acceleration is on. **Show stream
statistics over the picture** in the settings shows the resolution and the
bit rate.

## A film has no sound or does not play

Browsers do not play every format. Kepuli-TV unpacks MKV files and decodes AC-3, E-AC-3 and
DTS sound itself, but a few files are beyond it: the ☰ menu under the
picture hands those to VLC. See [MKV in the browser](/mkv-player-browser/).

## The lists are old, or something is missing

In **Settings › Account & data**, open **Manage stored data** and choose
**Refresh lists**. A category you have hidden stays hidden until you show it
again.

## Nothing here helped

Write to [contact@kepuli.tv](mailto:contact@kepuli.tv) or open a
[GitHub issue](https://github.com/BigTimeSam/kepuli-tv/issues). Tell us your browser or device,
the version of Kepuli-TV, the kind of connection and the message you saw. Leave
out your user name, your password and any address that has them in it.
