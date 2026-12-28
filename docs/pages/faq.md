---
title: Questions and answers | Kepuli-TV – IPTV Player
description: Is Kepuli-TV free? Does it include channels? Does it work on Android and the iPhone? Short answers about the IPTV player for Chrome, Firefox, Edge and Android.
shot: 01-channels
alt: Kepuli-TV playing a live channel beside the channel list
stores: chrome, firefox, edge, android
order: 10
layout: questions
open: 3
---

# Questions and answers

Short answers about Kepuli-TV, the free IPTV player for Chrome,
Firefox, Edge and Android, with a link to the page that has the steps.

## Is Kepuli-TV free?

Yes. It is free and open source under the MIT licence. There is no account
with us, no paid version, and the player sends us nothing.

## Does Kepuli-TV come with channels?

No. It is only a player. It comes with no channels, playlists or media and
plays nothing until you add an account or a playlist from your own
provider. We do not sell, provide or recommend IPTV subscriptions.

## Which browsers does it run in?

Google Chrome 116 or newer, Mozilla Firefox 130 or newer and Microsoft Edge
on a computer,
Firefox for Android 142 or newer, and Orion on the iPhone. See
[Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) and [iPhone](/iptv-player-iphone/).

## Is Kepuli-TV affiliated with any IPTV provider?

No, nor with any other company: it is an independent project. Use it only for
content you have the right to watch.

## Does it work on Android?

Yes. Kepuli-TV is an app of its own for Android phones and tablets, in
testing on Google Play: joining the test takes three steps, which are on the
[Android app's page](/iptv-app-android/). It also runs in
[Firefox for Android](/iptv-player-android/). Chrome for Android does not
install extensions.

## Does it work on Android TV and Google TV?

Yes, as the same [Android app](/iptv-app-android/), driven with the remote
control. You join the test on a phone or a computer and install the app from
the television's own Play Store.

## Does it work on the iPhone?

Yes, in the Orion browser, which installs Firefox add-ons on iOS. Safari
does not. The steps are on the [iPhone page](/iptv-player-iphone/). An app
of its own for the iPhone and the iPad is coming.

## How do I add an M3U playlist?

Paste its address into the first field, or choose the file, and press
**Connect**. See [M3U playlists](/m3u-playlist-player/).

## How do I connect with Xtream Codes?

Paste the address your provider sent, or enter the server, user name and
password. See [Xtream Codes](/xtream-codes-player/).

## Does it support Stalker portals and MAC addresses?

Yes: the portal's address and the MAC address registered to your own
subscription. See [Stalker portals](/stalker-portal-player/).

## "The provider's server is set up incorrectly": what does it mean? {#https}

You entered an address that begins with `http://`, but the connection was
switched to `https://`, and the server does not answer there. Your user name
and password are not the cause, and the fault is not in Kepuli-TV.

**An example.** Your provider gives you the address
`http://tv.panel.example.com`. The server answers there, but the domain's
settings (its DNS) carry an HTTPS record, which tells browsers to use HTTPS
instead. The browser obeys and opens `https://tv.panel.example.com`. The
server has no valid certificate for that name, so the connection fails before
anything is loaded.

**Why does it work in another player?** Many players do not read the record
and use the address as you gave it. A browser follows the record, and an
extension cannot prevent it. The fault can also come and go, as the browser
does not always get the record in time.

**What can you do?**

- Ask your provider for another address. Many have several.
- Tell your provider: "The domain has a DNS HTTPS record, but HTTPS does not
  work on the server." They can add a certificate or remove the record.
- Do not change the protocol to HTTPS in the settings: it is what fails.

## Is there a programme guide (EPG)?

Yes, with catch-up, programme search and reminders. See
[the programme guide](/iptv-epg-guide/).

## Can I watch films and series?

Yes. Films and series have tabs of their own, with covers, plots and
resume points, and MKV files play in the tab. See
[MKV in the browser](/mkv-player-browser/).

## Do I need a separate media player?

No. Everything plays in Kepuli-TV itself. For the rare file it cannot play, the player's menu hands the stream to VLC.

## Can I record?

Yes: the channel you watch, or a programme planned from the guide.
Recording is off until you turn it on in the settings, and recordings are
for your own use.

## Where are my user name and password kept?

In the player's own storage on your device. They reach your other
computers only if you turn on sync and include passwords. See the
[privacy policy](/privacy/).

## Which languages does it speak?

Thirty, switched in the settings.

## Something does not work. Where do I ask?

[Troubleshooting](/troubleshooting/) goes through the messages and the usual
causes. Write to [contact@kepuli.tv](mailto:contact@kepuli.tv) if it does not help. For a bug, open a [GitHub issue](https://github.com/BigTimeSam/kepuli-tv/issues)
with your browser or device and the steps, and leave out your credentials.
