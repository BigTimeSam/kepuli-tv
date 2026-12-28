# Kepuli-TV user guide

How to use the player: connecting, browsing, playback, recording, the guide, the keys and the settings. Back to the [README](../README.md).

See [Keyboard shortcuts](#keyboard-shortcuts) for quick controls, including
switching audio tracks, pausing playback and entering full screen.

## Getting started

1. Open the player using the Kepuli-TV icon in your browser toolbar.
2. Paste the address your provider sent into **Subscription or playlist
   address**, where the form starts (**Playlist address (M3U)**, with the
   caret in it). It fills in the form it belongs to: an address with a user
   name and password in it (`get.php?username=…&password=…`, or the guide's
   `xmltv.php?…`) the server, port, user name and password under **Server and credentials (Xtream Codes)**, a portal's
   address (ending in `/c/`) **Stalker portal (MAC address)**, which then asks
   for the MAC address, and any other web address stays as the playlist's.
   Or choose one of the three yourself
   and fill it in by hand. You need your own subscription: the app does not
   include channels or content. The dialog says as much on a first run and
   links to these steps; the eye at the end of the password field shows what
   was typed — a provider's password is long, random and entered by hand
   exactly once. **Name** comes before the fields that connect; the fields
   that must be filled in have a * after their name. A port that is not a
   number from 1 to 65535 is said before anything is tried.
3. Press **Connect**. Unless the browser already allows that server, the
   dialog says beforehand that the browser will now ask to let Kepuli-TV
   reach it: choose **Allow**, which covers that server only. Refused, the dialog says so and that pressing **Connect**
   again brings the question back. You can change your connection details
   and the interface language later in **Settings**.

On an iPhone, Kepuli-TV runs in the Orion browser, which installs Firefox
add-ons: in Orion's menu choose **Extensions**, then **+** and **Install
Firefox extension**, search for Kepuli-TV and install it. Then choose
**Kepuli-TV** in Orion's menu to open the player. Films and
episodes play there, an MKV file read a piece at a time, and a live channel
plays through the iPhone's own player as HLS.

Closed before a connection, the dialog leaves the welcome in the player with
a **Connect to your provider** button, and the list says **Not connected yet**
with the same button; the programme guide's button appears once there is a
connection to show a guide for.

## Several accounts

**Settings → Connection** lists every account added, the one in use marked,
above the form: a click on an account shows its details in the form, and saving
changes it without switching to it. **Add account** puts a new row in the list
with an empty form under it — an Xtream server or an M3U playlist, with a name
of your choosing — and saving connects to it; **Cancel** in its row takes it
away again. An Xtream server needs its server, user name and password; a
playlist that needs no sign-in, such as a free one, goes under **Playlist
address (M3U)**. A playlist you have as a file (`.m3u`, `.m3u8`, or gzipped)
is chosen with **Choose a file…** under the address: the account is named
after the file, and the playlist is read into this browser when you press
**Connect**, so nothing is downloaded for it. To bring it up to date, choose
the file again in **Settings**; the account stays the same, its favourites
and history with it. Sync carries such an account to your other computers
but not the file: there the player asks you to choose it again. A new
account's form starts on **Playlist address (M3U)**,
as the first run does; an account that is in the list already is not added
a second time. Once there are two, **Switch** in another account's
row switches to it. Each account keeps its own favourites, history, resume points,
reminders and channel lists, and its own catalogue in the cache, so switching
back is quick. **Remove** takes an account away with its lists and its
catalogue in the cache, after asking twice. The account in use can be removed
too: with another in the list, the player switches to that one first; the
last one leaves the player as it was before the first run, at the welcome,
with the language, theme and other settings kept.

## Stalker portals

A provider that sells its service for MAG set-top boxes gives a **portal
address** (often ending in `/c/`) and registers a **MAC address** for the box;
there is no user name or password. Use only the MAC address registered to your
own subscription — another person's, or one from a shared list, may not be
used (see the [terms of use](https://kepuli.tv/terms/)). **Stalker portal (MAC address)** in
**Settings → Connection** takes the two. The player then talks to the portal as
a MAG box does (`js/stalker.js`): the MAC address goes in a cookie and the
User-Agent names a MAG250, both set by a session rule of `declarativeNetRequest`
for the extension's own requests to the portal's host alone, since a page cannot set those headers itself; the
rule is gone when the browser closes. A stream's address is asked of the portal
when it is played, and asked again when a live stream reconnects, since a
portal's link is often good for one connection only. Channels, films, series and
the portal's own programme data are there; the portal's archive is not yet. A
Stalker account does not go to the other computers without **Include
passwords**, the MAC address being as good as a password.

## Recording

Recording is off until it is turned on under **Settings › Playback › Enable
recording**. Turning it on first shows a reminder — record only programmes you
have the right to watch, for your own use, and never share recordings — and the
box stays ticked only when that is acknowledged with **I understand, turn it
on**; Cancel leaves it off. Turned off again, the Record buttons go away, while
recordings already made stay listed under **Recordings** until deleted. See
the [terms of use](https://kepuli.tv/terms/) for what may be
recorded.

**Record** beside the player's controls records the live channel on screen to
the end of the programme on now (with a few minutes over), or until it is
stopped when the guide does not know the programme. In the guide, **Record** on
a programme on now or later plans it, a minute before to three minutes after.
While a channel is recorded, the dot on its **Stop recording** button beats; a recording
under way that the button does not show (another channel, a film playing)
beats as a dot on `☰`. The recordings are listed under **Recordings** in the
player's `☰` menu, where each can be played, saved to the computer as a `.ts`
file (an `.mp4` for an fMP4 HLS channel) or deleted.

A recording is the stream as the provider sends it, written to the browser's own
storage (`js/recorder.js`, the origin private file system) in parts of a few
megabytes, so a closed tab keeps all but the last seconds. Nothing is
re-encoded unless you ask for it (see below). An HLS channel that sends its sound apart from the picture is
recorded with the sound beside the picture in the one file
(`js/hlssound.js`), and one whose segments are enciphered (AES-128) is
written as it plays. A playlist's MPEG-DASH channel (an address ending in
`.mpd`) plays and is recorded the same way, as an `.mp4`; one with protected
tracks does not play. A recording of the channel being watched shares the player's
connection (`js/streamhub.js`): an account that allows one connection can
record what it shows, though not another channel at the same time — the player
says so. A dropped connection is opened again until the recording's end.

A recording is made by a player open in a tab. When a plan's time comes with
none open, Kepuli-TV opens one itself, in a tab behind the one in view, and it
records there (`background.js`, an alarm for the plan); the tab stays when the
recording is done. That takes the browser running: a plan whose programme
came and went while the browser was closed is marked missed, and one still on
when the browser starts is recorded from there. Closing the tab mid-recording
asks first. On the iPhone (Orion) a plan still waits for an open player.

### A smaller recording

A recording as broadcast is large: a 1080-line channel takes close to three
gigabytes an hour. **Settings › Playback › Recording format** has the picture
encoded again as it is recorded, as **H.264**, **H.265 (HEVC)**, **VP9** or
**AV1**, whichever of them your browser and computer can encode, at a
**Picture quality** of **High**, **Medium** or **Low**. The result is an
`.mp4` of about half the size or less, with a little of the picture lost; the
newer formats lose less at the same size and take more work. H.264 and
H.265 are usually encoded by the graphics card and keep up with the
programme; VP9 and AV1 are encoded in software, which on a 1080-line
channel is slower than the programme in Firefox, so the compressing goes on
after it. Leave the setting at **As broadcast** and nothing is compressed.
Where there is no encoder at all, only the two choices that encode nothing
are listed: **As broadcast** and **MP4 without re-encoding** (below).

A format missing from the list is one the browser says it cannot encode, and
there is nothing to install for it in Kepuli-TV. H.265 is the usual one:
Firefox and Edge did not offer it when they were tried (on a Mac, versions
162 and 159), while Chrome did on the same computer. On Windows, Chrome
leaves H.265 to the graphics card, so the card and its driver have to encode
it and **Use graphics acceleration when available** has to be on in Chrome's
settings. `chrome://gpu` lists what the card encodes under **Video
Acceleration Information**.

In the Android apps the formats are **H.264** and **H.265 (HEVC)**, encoded
by the device's own hardware: a tablet measured did a 1080-line channel of
fifty pictures a second at three times its speed. There the picture goes to
the encoder ten seconds at a time, so the compressing runs that far behind
the programme and the recording is ready a moment after it ends; an HDR
picture comes out as an ordinary one (SDR), which the settings say under
the format there. Recorded as broadcast it keeps its HDR.

- The recording is first written as broadcast and compressed behind that
  (`js/compress.js`), so a slow computer drops nothing: it falls behind and
  finishes after the programme, and the list says **Compressing** with how
  far it has got. Close the tab meanwhile and the next player you open goes
  on with it.
- The sound is kept as it was sent, every track with its language. A
  sound the browser cannot play itself (AC-3, E-AC-3) gets a second track
  beside it, the same sound in stereo, so that the recording is heard in
  the player too; the track as it was sent stays first, and a player such
  as VLC plays that one, 5.1 and all.
  Subtitles sent as pictures (DVB subtitles) and teletext are not kept: an
  MP4 has no place for them. Record as broadcast when you need them.
- Some pictures are kept as broadcast, and the list says **Not compressed**:
  one that cannot be decoded (MPEG-2), an HDR picture where the encoder has
  no 10 bits (H.264 never has; VP9 is the likeliest to), and a channel that
  is not sent as a transport stream (fMP4 HLS, MPEG-DASH).
- An interlaced channel is compressed too. Firefox's own decoder reads it;
  Chrome's and Edge's do not, and the player's own takes over there (FFmpeg's,
  a little slower: a 1080-line channel at three times its own speed when
  measured). Most of what such channels send is not interlaced at all
  (films, animation) and comes out whole; where the picture really is
  interlaced, it is made from one of its two fields, which halves its lines
  and its movement and leaves no comb in it.
- A recording already made as broadcast has **Compress** in the list while
  a format is chosen in Settings.

### An MP4 with nothing re-encoded

**MP4 without re-encoding**, in the same list, lays the picture and the
sound into an `.mp4` as they were broadcast. The codecs and the quality stay
what they were, it takes hardly any processing power, and the file is a few
per cent smaller than the transport stream (`.ts`), which carries what a
broadcast needs against errors on the way. Many devices and programs open an
MP4 and not a TS.

- It holds H.264 and H.265 pictures. An MPEG-2 channel stays as broadcast,
  and the list says so.
- The sound tracks, the stereo track added beside AC-3 and E-AC-3, and the
  subtitles that are not kept are as for a compressed recording, above.
- A recording already made as broadcast has **Make MP4** in the list while
  this format is chosen.

### The name of a saved file

A recording is saved under the channel, the programme and the time the
programme began, or the time you began to record in the middle of one. Under
**Add to the name of the saved file**, in **Settings › Playback**,
**Codecs**, **Resolution** and **Frame rate** each add a piece. The
example under them always shows how the name will read, here with all three:

`Channel – Programme – 2026-12-27 20.00 [H264 AAC 1080p50].mp4`

They are off to begin with. The details are read from the recording itself as
it is saved, so earlier recordings get them too; one that the file does not
tell is left out. An interlaced picture reads `1080i`.

## Sync between computers

**Settings → Account & data → Sync between computers** carries the accounts, the
settings, and each account's favourites, channel lists, reminders and the newest
of its history and resume points to every computer signed in to the same browser
account — Chrome's Google account or Firefox's account — through the browser's
own sync. Nothing goes to Kepuli-TV. It is off until it is turned on, and
passwords go only when **Include passwords** is ticked as well: without it, a
computer receives an Xtream account without its password and asks for it once.
A computer turning sync on for the first time joins its accounts and favourites
with the others' rather than replacing them.

## The app for the iPhone and the iPad

The app is the same player in a window of its own, and this guide holds for
it except where it speaks of a browser. Its own short guide, which the
app's **Help** opens, is
[Kepuli-TV on the iPhone and the iPad](https://kepuli.tv/iptv-app-iphone-ipad/).
What differs:

- **The app needs a subscription**, bought in it from the App Store, with a
  free week for new subscribers. The browser extension is free.
- **The app follows the way the device is held**, upright or on its side,
  on the iPhone and the iPad, in full screen too; the device's own rotation
  lock decides, and turning it does not interrupt what plays. Laid on its
  side with something on, the device gives the picture the whole screen,
  and stood up again the picture is back in its place; a menu, a dialog,
  the guide or, on an iPhone, the list in front is left as it is. On the iPad
  it also runs beside another app, and takes the one-pane layout when its
  share of the screen is narrow.
- **Everything that takes a press is at least 40 points high and wide**,
  on any touch screen (a phone's or a tablet's browser as well): rows'
  stars and menus, the bars' buttons, tabs, fields, selectors and menu
  rows. A small mark keeps its look and takes the press around it.
- **A low window has a layout of its own.** In a window 440 px high or
  less, which is a phone on its side, the list keeps several rows in sight
  beside a whole picture with its bar under it, the guide's controls fit on
  one row, and a dialog scrolls as one piece so that its fields stay
  reachable above the keyboard. The rule is the window's height, so a low
  browser window gets the same.
- **Full screen** gives the picture the whole screen, without the
  system's bars and with the subtitles and the controls in it: the button
  in the picture's corner, which shows with the controls after a tap,
  or `f` on a keyboard. The same button, a swipe down over the picture
  or `Esc` leaves it. A double tap seeks instead: thirty seconds back on
  the picture's left half and on on its right, in a film, an episode or
  a recording. The picture keeps clear of the camera island and the rounded corners, so
  that its controls stay in reach. The full-screen mark among the
  system's own video controls opens the system's player instead, which
  shows the track's subtitles in the system's style and not the player's
  messages. The header's full-screen button is not there: the app has no
  browser frame to leave.
- **The app's own player** shows a channel that has an HLS address and a
  film or an episode in MP4: its controls are the app's, shown by a tap
  and gone four seconds later. The bar at the top has subtitles and
  sound tracks (when the stream brings its own), picture in picture,
  AirPlay and the Chromecast; the one at the bottom the time line, or
  that the channel is live, and full screen. What that player does not
  play (a channel with no HLS address, Matroska, the archive) plays as
  before, with the system's video controls.
- **Two channels side by side** are offered on the iPad, as on any
  tablet, and not on the iPhone.
- **On an upright iPhone** the start page (Continue watching, the picks)
  shares the player's pane, which is in sight while something plays and
  when the logo is pressed: **Browse** then leads back to the list. A
  film's place is also offered by the bar on its row in the list.
- **A live channel on the iPad** has a time line in the system's controls
  and rewinds as far as it is kept, as in a browser; on the iPhone the
  system's controls say that it is live.
- **If the system has had to start the player again**, it returns to the
  list and the channel you were on and plays nothing until you choose it.
- **The screen stays on** while a picture plays and may sleep otherwise.
- **Cast to a Chromecast** (the Cast mark at the top of the screen, or `c`) opens Google's
  own device dialog. The Chromecast then fetches the stream by itself from
  the address it is handed, and the picture stops here first, as an account
  commonly allows one connection. Over the player stands **Playing on** and
  the device's name, with **Remote control** (seeking, volume and tracks, in
  Google's controls) and **Stop casting**, after which the picture plays on
  here from where the device had got to. An episode seen to its end on
  the television is followed by the next one's countdown, as here, when
  **Play the next episode when one ends** is on. What ended on the television
  while the phone slept (a film seen to its end, a television turned off)
  starts nothing here. A film or an episode in MP4, M4V,
  MOV or WebM is cast from its resume point, and its position on the device
  is saved as it would be here. A live channel is cast as HLS, and only
  when the provider's server lets another device read it: the app asks the
  server once before it lets go of the picture, and when the answer is no
  it says so and the channel stays here. MKV and AVI files, MPEG-TS
  streams, catch-up and Stalker portals are not cast; choosing one while a
  session is on stops the device and plays it here. Nothing looks for
  devices before the first cast. The very first time, Google shows a note
  of its own and the system asks about the local network; after both, the
  devices are listed as soon as one is found. If none is found within
  half a minute, choose **Cast to a Chromecast** once more.
- **Reminders** arrive as notifications, with the system's sound, when
  **Show reminders as notifications** is on in **Settings**, also while
  the app is closed; tapping one starts the channel. While the app is in
  front, its own message strip says the reminder instead, unless something
  lies over the player (Google's remote control, a web page, Settings or
  another dialog of the player's) or the reminder is another account's:
  then the notification is shown. The system asks
  for its leave at the first reminder; if notifications have been turned
  off for Kepuli-TV in the device's settings, the player says so, at that
  first reminder (with **Open Settings**, which leads there, and the
  reminder is not set) and under the switch. Once they are allowed there, the
  reminders already set are scheduled when you come back to the app, and
  the switch is on. A change of language words the scheduled
  notifications anew. Turning the switch off cancels the
  notifications of every account; an account's reminders are scheduled
  again when it is next opened with the switch on.
- **Open in VLC** hands VLC the stream's address on the iPad as on the
  iPhone; no playlist file is saved. Without VLC on the device, its page
  in the App Store opens. A Chromecast that is playing the stream lets go
  of it first, and **Continue in Kepuli-TV** goes on from where the
  Chromecast had got to.
- **Links** (IMDb, TMDb, trailers, the guide) open in a Safari view over
  the player. **Help** also holds the **Privacy policy** and the
  **Licences**.
- **Not in the app:** recording and everything of it (the **Record**
  button, **Recordings**, planned recordings, its row in **Settings**), and
  **Sync between computers**. Recording is left out because Apple's rules
  for the App Store do not let an app save video from a provider without
  that provider's permission; it is not something a setting can turn on.
  A channel's archive (catch-up) plays as usual. Everything is kept on the
  device and is deleted with the app.
- **Behind another app**, and with the screen locked, the sound of what
  is playing goes on. The lock screen and Control Centre name the
  programme and pause and resume it. What you had paused stays paused,
  there and when you come back, and a muted picture pauses. **Picture in
  picture**, in the player's menu and in the picture's own controls, keeps
  the picture in sight over other apps.
- **If the app cannot start** it says so, with a **Try again** button.

## Where the player opens

The player returns to the view you left, by two routes that answer different
questions.

The address bar names where you are: `#/live/Finland/312` is **Channels →
Finland**, narrowed to a topic within it, and a series you have opened rides
along in it. The collections are named in words: `#/favorites?kind=category`
is the favourite categories, `#/history?kind=channel` the channels in the
history (an older `#/recent` address still opens the history). The channel
played last from the list is in it too: `#/live/Finland?channel=4321` opens
Finland standing on that channel, ready for `Enter`, without starting it by
itself, and a film the same way: `#/movie/Action?movie=5000` stands on the
film in its list. A film, a channel or a series opened from somewhere
else (the start page, a tile under the picture, another copy of the
title) has its own address in its own list, so it can be linked and
reloaded too: until you choose another place in the sidebar, the address
names it rather than the list beside it. The programme guide is `#/guide`, followed by the group
and topic it shows (`#/guide/Finland`); a reload opens the guide again. It is written as each list settles, so reloading the page
comes back exactly there, episode list and all. Each tab keeps its own
group as well: with Finland chosen under **Movies**, the player opened
again later shows Finland when you go to **Movies**, unless the account no
longer has that group, when the usual first one is chosen. The address is written over
the current history entry rather than added to it: stepping back is what the
breadcrumb above the list is for, and the browser's own back button stays a
way out of the player rather than a walk back through every topic you have
touched. The browser tab's title says the same path in words,
**Channels › Finland › Kids**, with whatever is playing in front of it, so
that a window of tabs tells you which one is the player and where it stands.
An address typed or pasted into the bar is a navigation like any other.

The tab, the group within it and the chosen topic are also remembered as each
list settles. That is the second route, and it is what opening the toolbar
icon after the player's tab has been closed comes back to.

Before there is anything to come back to — the first time an account's
channels open — the list starts at the country your browser points to when
the provider has it: the interface language you chose in **Settings**
first, then your browser's languages, a region the browser names before the
language's own country (Finnish opens Finland, Swedish Sweden, German for
Austria Austria, Swedish for Finland Finland). US and British
English say nothing about where you are, so with only those the list starts
at the provider's first country, as it does when the provider has none of
yours. Countries you have chosen with **Filter categories** start at the first
of them instead.

A search is a detour rather than a place: it stays out of the address, and
reloading while one is running returns to the group the search took over from,
which is where clearing the search would return anyway. Playback is not
resumed by the reload either — an address that started a stream by itself
would play something you did not ask for — but a film or episode keeps its own
playback position, offered when you open it again.

What the account no longer offers is not restored. A group, topic or series
the provider has renamed or removed, or one the channel-list editor now hides,
falls back to the list underneath it, and the address is rewritten from where
the player actually arrives.

## Channels, movies and series

- Choose **Channels**, **Movies** or **Series** in the top bar, then narrow
  the list using the categories on the left. The search field finds titles
  within the selected content type.
- Countries and languages in the list on the left are named in the
  language of the interface, whichever way the provider wrote them (`FI`
  and `Finland` are both *Suomi* in Finnish). A group that is no country
  but whose channels' names begin with one (`FR: …`, `GR: …`) offers those
  countries under **Filter channels**, and under one of them the code is
  off the names. A group of films or series that is a single category but
  files its titles by more than one tag offers those tags the same way.
- Names are shown as names are written, however a provider wrote them: a
  name in capitals throughout is set in ordinary ones (`BBC ONE LONDON` is
  *BBC One London*), and what a provider wrote in raised letters, usually
  the picture's quality (`ᴴᴰ`, `ᴿᴬᵂ`), follows a channel's name in a quieter
  style. The search finds a title by either way of writing it.
- A film's length is the one the player found once the film has been
  opened, where the provider's own figure was wrong.
- Above the list, **Filter channels** holds a country's topics, and
  **Filter movies** and **Filter series** a group's topics and their filters; each has **Show only
  favourites** at their foot. What is in force shows as chips under the
  fold, each with a × to take it away, and **Reset** after them; the
  choices are kept over a reload or a closed player until Reset or the
  logo, which starts afresh. Both are open the first time (folded on a
  phone, where they would take half the screen) and fold away,
  and open or folded is remembered for each; folded or not, the heading
  says how many of how many are shown (**2 / 15**), with a dot after the
  name while a topic or a filter narrows the list. **Filter categories** at the foot of the sidebar (of the channels, the
  films and the series alike: a provider's channel groups are countries,
  languages, picture sizes and sports) shows all of them, only the
  favourite ones (those you have starred), or the ones you tick in its
  list; a tick chooses that last mode by itself, and the list is kept when
  you switch to another. The button says which is on, such as
  **Categories: favourites** or **Categories: 3/12**. An account with twenty
  countries or more opens the dialog once by itself, at all countries, with
  the ones that match your browser's language ticked as a suggestion: a
  tick chooses them, **Save** keeps all. A filter typed in
  the sidebar or in the dialog that leaves nothing says so in the empty
  column.
- A search that finds nothing says so, with **Clear search** back to the
  list. When **Filter categories** leaves some
  out, it also says how many were searched, such as **Categories searched:
  3/12**, with **Search all**, which runs the same search over every
  country; the next search keeps to the filter again.
- Click a channel or movie to start playback. For a series, choose a season
  and then an episode. **Back** restores the parent list's scroll position,
  selected item and search, including when the series is inside a favourite category.
- On a series' page each episode shows its number and its own title,
  **Episode 1: Sarmatian Exam**, with its code (S03E01) beside it. A
  provider that names every episode "Series name – S03E01 – Title" does not
  get the series' name repeated on every row, however it spells the name:
  what stands before the code is taken for the series. Where an episode has
  no title of its own, the row says **Episode 3**. Over the picture the
  series is named too, **Supporting Actor – Episode 2**, and the word
  follows the interface language.
- Above the picture a channel's logo stands before its name, the one its row
  shows (a television mark where the provider has none); a film, an episode
  or a recording has its name alone (an episode with its series). A channel's logo is looked for first in
  tv-logos, a public collection on GitHub, because many providers' logo
  addresses lead nowhere; GitHub then sees which logo files are loaded (see
  the privacy policy).
- Every list has its order at its foot, a selector like the player's
  **Playback mode** that names the order in force, and the choice is
  remembered: the channels by name (A–Z or Z–A) or by the provider's
  channel number; the favourites by name or the latest added first; the
  movies and the series by name, by release year (newest or oldest
  first), by rating or what the provider added lately first; the history
  the latest watched first or by name. Before it the foot says how many
  the list holds, with the tab's mark: "15 channels". A favourite
  category has the order of its own type at its foot. A search keeps the
  order of its hits. The history by name is headed by type, as the
  favourites are, rather than by day.
- Movies and series show as covers, as many across as the column has room
  for; the two marks at the foot of the list switch between covers and a
  list, and the choice is remembered. Among covers the arrows move left,
  right and a line up or down. A title the provider lists more than once
  (each language it has, a 4K copy) is one cover, the first; its other
  copies are under **Other versions** on its own page. A film you have seen to the
  end carries a ✓ in its top corner, and, with **Mark titles added in the
  last two weeks as new** on in **Settings › Playback**, one the provider
  added in that time **New**. The list's rows say the same as badges, with the film's
  first genre on its line (on a cover, in its tooltip). A film's menu (right
  click, a long press, or the context-menu key) has **Mark as watched** and
  **Mark as unwatched**: the mark is kept apart from the history, so a film
  seen long ago keeps its ✓, and it syncs with the rest. A film whose file
  an earlier reading found the browser cannot play, or play with sound,
  says **NOT SUPPORTED** or **NO SOUND** on its cover before it is clicked
  again.
- Movie and series filters let you narrow titles by release year or rating
  (their order is the list's foot's, and **Reset** leaves it); films also by **Duration**, two handles from
  the shortest to the longest film whose length is known, the list cut when a
  handle is let go. Many providers give a film's length only with its
  details, one request a film, read as its row comes on screen: while a
  range is set, a film whose length is not known yet stays at the end of
  the list marked *length unknown*, and drops out once its length is read
  and does not fit; a spinner beside the count turns while lengths are
  being read. A range keeps the scale it was chosen on in another
  category. **Duration** is there in a category only: under **All**, or a
  search of the whole catalogue, the slider is hidden and a range set
  before waits for the next category. Filters use the available metadata, so some
  titles may be missing particular details. Active filters remain visible as
  removable chips even when the filter form is collapsed.
- **Programme guide**, in the top bar while the **Channels** tab is on show, opens
  the TV programme guide. Catch-up playback is available
  when your provider supports recordings for that channel.
- The star button adds an item to **Favourites**. With a mouse, an empty star
  shows on the row under the pointer or the keyboard cursor; favourites keep
  theirs, and a touch screen or a system asking for more contrast shows every
  star. **History** lists the
  channels, movies and episodes you have recently started. Each account keeps
  up to 60 entries; older entries are removed as new ones are added.

At 600px wide or less, browsing and playback each use the full window width.
Starting playback opens **Player**; **Browse** returns to the list while the
stream continues. Starting a search or choosing a content tab also opens the list.
There the programme guide's days have a row of their own, scrolling sideways,
and its programme search shows the field and its button alone until the field
is used, when the two choices that narrow the search come in under it.
**Settings** keeps its sections at the top, above **Save**.

## Closing dialogs and cancelling loading

Settings, the channel-list editor and enlarged covers use the same dialog
style, with an **X** close button at the top right. You can also press **Esc**
or click outside the dialog. Player keyboard shortcuts are inactive while a
dialog is open.

- In **Settings**, **Cancel** and the X discard the draft and close; Esc
  and clicking outside ask before discarding unsaved changes, as either
  may be a slip. **Save** applies the draft.
- In **Filter categories**, X, Esc, clicking outside and **Cancel** leave the
  choice as it was; **Save** applies it.
- Enlarged covers close immediately without changing playback.

Loading a list is not a dialog at all. It used to be one, over everything, and
that meant typing three letters into the search box — a search needs the whole
list of its type — stopped the volume, the subtitle selector and full screen
until it was over. It is a strip at the top of the list column instead, saying
what is being fetched, how far it has come when the total is known, and
carrying its own **Cancel**; **Esc** cancels it from wherever the focus is.
Everything else keeps working while it runs, the picture included, and an
interrupted channel-list load restores the previous list.

## Playback and cover images

- A channel the browser cannot show is shown by the player itself, in
  Chrome, Firefox and Edge on a computer. Chrome and Edge draw nothing of an
  interlaced channel sent as fields and refuse a channel whose only sound
  is AC-3, and no browser decodes MPEG-2. Such a channel's stream is
  decoded by the player's own decoder (FFmpeg's, `js/softplay.js`) and
  encoded again by the browser for its picture: the picture comes a few
  seconds after it would, it has been encoded twice, and the processor
  works for it. The browser's own way is tried first; a channel that
  needed the other starts with it the next time, until the tab is
  closed. Not in the apps, which have players of their own.
- Click the picture of a film or an episode to pause it, and again to play
  on. A double click goes to full screen without pausing. On a live channel
  a click does nothing in Chrome; Firefox's own controls keep the click to
  themselves, and pause live channels too. Both are the browser's own
  controls doing it.
- Below the player a film or an episode shows its year, genre, rating and
  length, for an episode the series' own, followed by the file's format,
  picture, sound and subtitles. A part with nothing to show is left out.
- Use the selectors below the player to choose audio and subtitles when
  the file offers selectable tracks. Set your preferred languages and
  subtitle appearance in **Settings**.
- Loading indicators appear in the video, audio and subtitle fields while
  the player reads the file's metadata.
- Click a cover image in the series details or below the player to enlarge
  it. Close the image with the close button, by clicking outside it or by
  pressing Esc.
- If playback fails in the browser, copy the address with the **URL** button
  and open it in a player such as VLC. The address contains your username
  and password, so do not paste it anywhere others can see it. The external
  player button can also hand playback directly to the player selected in
  your settings.

## If something goes wrong

- **Refresh lists** (in **Settings › Account & data**, under **Manage stored data**) fetches the content
  lists again from the server, including the countries and categories
  already opened, and shows the new list where you were. A tab left open
  checks by itself when you come back to it, once its lists are older than
  the cache keeps them.
- If the connection fails, the message under **Connection failed** says
  whose side the fault is likely on and what to try: the address and the
  port, the user name and password (copied rather than typed), the
  provider's server being down or overloaded, or the account itself. When
  the browser has not allowed Kepuli-TV to reach the server, it says that
  too, and **Allow access** comes first among the buttons. When the server
  refuses the connection and the account says why (the subscription has run
  out, or the provider has shut it), the message is that reason with its
  date, for a playlist fetched from a provider's `get.php` address as well.
  **Troubleshooting** beside the other buttons opens the site's page of the
  messages and their causes, and **Email us** a letter to contact@kepuli.tv
  with the version, the browser and the message in it, for you to finish.
- A provider's `get.php` address is taken as an Xtream Codes account. When a
  new account's server turns out to have no Xtream Codes interface, its
  playlist is connected instead, and a message says so. An account that has
  connected before is never changed by itself.
- When a stream does not start, the message names the controls as they read
  on screen: **Playback mode: Automatic** under the picture can be set to **TS** or **HLS**, and
  the ☰ menu opens the stream in an external player. When the account turns
  out to be the reason (run out, shut, or every connection in use), the
  message says that instead, since another try or format would not help.
- A channel on a server the browser has not yet allowed Kepuli-TV to reach
  says **Permission needed** instead of a failure, with **Allow access**
  for that server and **Allow all addresses** beside it. An address that
  sends the request on to another server (a short link, a broadcaster's
  own relinker, as in many public playlists) needs the second: the browser
  does not say which server it was sent to, so only every address covers
  it. Once allowed, the channel starts and the question does not come
  again.
- A channel that answers with a video file in place of its broadcast has
  that file played once, as it is usually the broadcaster's own notice (the
  channel is not available in your country, say), and the message after it,
  **No broadcast right now**, says what happened: no other try or format
  brings the broadcast. A provider does the same on a channel made for one
  event, before the event and after it, often with a clip of nothing but
  black: the clip is fetched once and the same message is shown at once,
  without the black played out. Where the channel is played as HLS (the
  stream format chosen so, and the apps), the clip comes as a playlist
  that ends: it is played once and the message follows it. No file was
  sent then, and the message says instead that the broadcast has ended or
  has not begun yet.
- A playlist address that
  answers with a web page or an error message rather than a playlist — a
  login page, an expired-account notice — says **The address did not return
  an M3U playlist.** instead of showing the page's lines as channels; a
  plain list of full `http://` or `https://` stream addresses with no
  `#EXTM3U` line is still read (addresses relative to the playlist's own
  need the `#EXTM3U` line).
- Rows of a playlist that a browser has no way to play (RTMP, RTSP, UDP
  and the like) are left out of the lists, and a message says once how many
  there were and of which kinds.
- If cached information is outdated, clear the cache in Settings. Resetting
  everything also removes your saved connection details.
- Report app bugs in [GitHub Issues](https://github.com/BigTimeSam/kepuli-tv/issues).
  Include your browser, a description of the problem and steps to reproduce
  it. Do not include credentials or playback URLs containing them.

## Everything it does

- **Programme data** for visible channels: the programme on air and a progress
  bar on the list row, a description and the next programme below the player
- **An interactive programme guide** (`g`): channels as rows, time on the
  horizontal axis and a moving now line — see below; **Favourites** in its bar
  shows the favourite channels alone, from every group, and stays on for the
  next opening
- **Catch-up** for channels that have an archive: a past programme can be
  started straight from the guide; an ongoing programme offers **Start from
  beginning** when the channel advertises an archive
- **Programme search** by title and description, with a choice of shown or all
  visible channels and past/upcoming programmes
- **Personal channel lists**: hide and reorder live channels and categories
- **An empty player** offers what was left halfway, as covers, and the
  channels watched lately, as logos — each a click from playing
- **A card about the Android app** on the empty player's page, in the browsers,
  from the third day of use: **Show me how** opens the guide to its test, and
  **No thanks** or the ✕ takes the card away for good
- **On your channels now and soon** on the empty player's page: what is on now and in the
  next hours on your favourite channels (with no favourite channel there are no picks), a programme
  watched before first, each with the reason it was picked; one on now starts
  with a click, a later one sets its reminder (`js/picks.js`). What was
  watched is learnt from the programmes watched for five minutes or more, kept
  per account in this browser, and synced with the other lists when sync is on
- **Series** by season, with cover art and plots from TMDB
- **Movie details**: plot, running time, rating, codec
- **MKV plays** without an external player: the container is unpacked on the
  fly into fMP4, seeking included, and an AC-3, E-AC-3 or DTS track is
  decoded in the player — in Firefox too, and in Firefox for Android, which
  has no audio encoder of its own and gets the player's. For the few tracks
  that are not decoded, **Play without sound** is on offer
- **Subtitles** from MKV files, drawn by the player in a look of your choosing
  — shadow, outline, yellow, box or high contrast, at a size of your choosing
  — and the chosen language carries over to the following episodes — see below
- **Unplayable files are marked in the list** before you click; once a file has
  been examined the mark sharpens according to its codecs
- **Hand-off to an external player** (the player's `☰` menu or `x`) for what the
  browser cannot do: a one-item `.m3u` file is saved, and the system opens it
  in the player registered for playlists, VLC for one. The file holds the
  stream address with your user name and password, so keep it as you keep
  the password. On a phone the menu item reads **Open in VLC** and no file is
  saved. On Android Firefox asks to open the stream in VLC, which starts it
  where the browser was (VLC can send it on to a Chromecast); without VLC, the
  Play Store opens at its page. On the iPhone (Orion) VLC is handed the
  address and plays it from the start; without VLC, the App Store opens at
  its page
- **The screen stays on** while a picture plays, and may dim again once it is
  paused; on the iPhone the first tap after the start may be what keeps it on
- **Chromecast** (the same menu or `c`): a natively played file goes to the
  device through the Remote Playback API, and for the rest the menu explains how
  Chrome's own tab casting does it — see below. On the iPhone the item is not
  there: no browser on it reaches a Chromecast, and AirPlay is in the iPhone's
  own player controls in full screen. The app for the iPhone and the iPad
  casts in a way of its own: see
  [The app for the iPhone and the iPad](#the-app-for-the-iphone-and-the-ipad)
- **Resume positions remembered** for movies and episodes, with a progress bar
  on the row; what was left halfway heads the history under **Continue
  watching**
- **The next episode** after a ten-second countdown when one ends, with **Play
  now** and **Cancel** over the picture; a switch under **Playback** turns it off
- **The previous channel** with `l`, as a television's own button has it
- **A live channel rewinds as far as it is kept**, a little under a minute:
  the seek bar under the picture is the browser's and runs from the moment
  the channel was started, but only the last minute is in memory and a live
  stream cannot be asked for its past. Dragged further back, the picture
  goes on at once from the earliest point there is and a message says how
  many seconds that is; dragged ahead, it goes to the present. A channel
  with an archive has the rest in the programme guide
- **A channel that can be wound back** is one whose HLS playlist lists
  hours of what was sent, as some broadcasters' own channels do (three and
  four hours): its seek bar reaches as far back as the playlist does, the
  picture goes on from wherever it is dragged, and from its right end at
  the present. In the apps the live mark then has a time line beside it,
  with how far behind the present the picture is at its end, and on a
  television the remote's Left and Right wind it. A recording of such a
  channel begins at the present
- **Side by side**: a second picture, another live channel beside the one playing, the two
  side by side in the picture's box and in full screen (`js/secondui.js`).
  Not on a phone, where two pictures would each be a stamp: in a window
  600 px wide or less, or on a touch screen that low, it is neither offered
  nor mentioned. A tablet has it.
  It is opened from a channel's row menu (⋯, or a right click): **Play
  alongside**. It takes a connection of its own, so the item is
  there only when one is to be had. When the subscription's details say the
  account allows two or more streams at once (**Settings › Account & data**
  shows the figure), the channel plays at once. When it allows one and you
  have entered another account with the same provider (an Xtream Codes
  account of the same server and port under another user name), the
  channel plays through that account; with several, the menu asks **Play
  through which account?**, by the names you gave them. Another provider's
  account gives no second picture: its channels are others, under other
  names, and none of them is known to be the one you asked for.
  **Side by side** in the player's `☰` menu, there only when a second
  picture can be had, reaches what the list on screen does not hold: the
  account's favourite and recently watched channels. The
  second picture is silent until the speaker in its corner is pressed,
  which moves the sound to it and mutes the first; unmuting the first moves
  it back, and the second picture's own controls (volume, pause, picture in
  picture) work as the first one's do; a click on the picture itself does
  not pause it in Chrome, as it does not pause a live channel in the first
  (Firefox's own controls take the click on either). The two arrows beside the speaker swap the
  pictures' sides, with their halves of the title bar and the details;
  both go on playing as they were. The four corners beside them
  take both pictures full screen, side by side, as `f` and a double click
  on the first picture do; there the pictures are all there is, and the
  buttons show only while the pointer moves, as the browser's own controls
  do. The ✕ beside them, or **Close side by side**
  in the `☰` menu, closes it, as does starting the same channel
  in the first picture or stopping the first. Changing the first picture's
  channel leaves it playing. In the programme guide it plays on out of
  sight. The title bar and the details are in two halves while it is on:
  each channel's logo and name over its own picture, and its programme
  now and next under it. It is for live channels: no films, no archive,
  no recording. The player says that it is there in three places, and
  nowhere else: once, in the message strip, the first time a channel
  plays where a second picture can be had; in the `☰` menu, whose **Side
  by side** is there only then; and in **Settings › Account & data**,
  where **Two channels side by side** reads **Available** or **Takes
  another account with the same provider**
- **Programme reminders** from the guide: a minute before the programme starts,
  a notification of the system's names it where notifications are allowed,
  the player open or not, and an open player says it too, with **Watch**
- **Media keys** and the system's media controls: the programme and channel,
  or the title and series, are named there, next and previous step as `n` and
  `p` do, and the seek keys move a film or a recording
- **Updates offered** rather than held back silently: the browser does not
  take an update while the player is open, so the player says one is ready
  and takes it on request, reopening where it was. The foot of **Help** names
  the version running, with the update's button when one is waiting
- **Favourites** and **history** as tabs of their own — a whole category can be
  a favourite too, see below. The favourites are in alphabetical order to
  begin with and the history the latest first; the selector at the foot of
  either list chooses another order, and the choice is remembered
- **Thirty languages**, switched in the settings without a page reload
- **M3U playlists and XMLTV guides** as well as Xtream servers, a playlist
  by its address or as a file: its channels, films and series, its
  programme guide and catch-up. A playlist without groups that marks its
  sections with heading rows ("===== Sweden =====", as an Xtream panel's
  plain `type=m3u` list does) has its channels grouped under those
  headings, and its films and series by the language or country code in
  their titles ("FI:", "SE - ", "(FR)") where a score of titles share one.
  Such a list has no categories, covers or guide ids of its own; when its
  addresses show that it comes from an Xtream Codes server, and the server
  answers as one, the player says so once, after it connects, with **Connect as Xtream Codes**: the server
  becomes an account of its own beside the playlist, with the server's
  categories, covers and guide. The `m3u_plus` list carries the groups,
  logos and guide ids itself, and a panel's address that asks for the plain
  list (`get.php?…&type=m3u`) is asked for as that fuller one, so the
  covers are there without changing the address; a panel that has no
  fuller list gives the plain one — see
  [Connection mode](internals.md#connection-mode). A group written as
  several tags joined by semicolons ("Animation;Kids", as public lists
  write them) is each of its tags: the channel is under **Animation** and
  under **Kids**, and where five channels or more share two tags, one is
  a topic to narrow the other by. A group named "Undefined" is the
  channels with no group. A group or a topic that is a common subject in
  English ("News", "Kids", "Weather", "Shop") is named in the interface's
  language, in any list. A playlist file read before this takes the new
  grouping when it is chosen again. When your provider gives its movies at an
  address of their own, put it in **Movie list address** in the same form: an
  M3U playlist or a JSON list of films with their covers and descriptions.
  A channel that its playlist says must be asked with a certain User-Agent or
  Referer is played and recorded so; it cannot be sent to a Chromecast, which
  would ask without them
- **A User-Agent of the account's own**, for a provider that turns browsers
  away: under **Advanced settings** in Settings › Connection, for an Xtream
  account or a playlist. It is sent with everything asked of the provider's
  address, and with the streams unless the playlist names another for them.
  Leave it empty when the account works without one: with it, streams cannot be
  sent to a Chromecast, and an app's own player is not used for them
- **Stalker portals** by portal address and MAC address, as a MAG box sees
  them — see [Stalker portals](#stalker-portals)
- **Recording** a live channel now or a programme from the guide, to the
  browser's own storage, played back or saved as a file; a planned one opens
  the player by itself when its time comes — see
  [Recording](#recording)
- **Several accounts**, switched in Settings › Connection, each with its own lists
- **Sync between computers** through the browser's own sync, off until asked for
- **A short form when the extension is removed** (`runtime.setUninstallURL` in
  `background.js`): why the viewer left and, if they like, how they tried to connect and what
  the player said, on Google Forms. The
  address carries only the version, the browser and the interface language, pre-filled
- **Picture quality** is chosen beside the playback mode on a channel or a
  film that is sent in several picture sizes (HLS and MPEG-DASH). It starts
  on **Best**, which names the size that plays, *Best (2160p)*, and takes the
  largest whatever bit rate the stream claims for it. If the picture does not
  keep up with the connection or the computer, the next smaller size is taken
  until the channel is chosen again. A size you pick yourself is kept as it
  is while the channel is on. It works in the Android apps too; in the
  iPhone and iPad app the system still chooses the size by itself. A
  recording always takes the largest.
- **Automatic reconnection** when a live stream drops — the death of a source
  is recognised in three ways: the server cuts the connection, the buffer is
  played out, or the picture freezes while the connection stays open. The
  viewer's own pause is told apart from these and is never overridden. A
  channel the server closes mid-broadcast is asked for again at once, while
  the buffer still plays, and the picture goes on without a break; the
  seconds the new connection repeats are left out. A live channel keeps up to
  half a minute of picture in hand rather than jumping to the newest second,
  and resumed after a pause on the iPhone it goes to the present. On the
  iPhone the player's own HLS player is left to wait for a slow connection
  while the picture still arrives, rather than being restarted, and a start
  the browser holds back until a tap (the iPhone allows sound only after
  one, after a return from another app say) shows a **Play** button over
  the picture
- **Technical details** over the picture — resolution, bit rate, engine — for
  working out why a stream stutters. Off unless the settings ask for them: they
  answer no question about what to watch

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `/` | go to the search box |
| `Tab` | move between the areas of the page; the arrows move inside the sidebar, the tabs, the topics and the list |
| `↑` `↓` `PgUp` `PgDn` | move in the list; on a strip of tiles (the related titles under the picture, the empty player's cards) the arrows, `Home` and `End` move between its tiles instead |
| `Enter` | play / open a series |
| `Backspace` | back to the series list |
| `space` | pause (a click on the picture of a film or an episode does the same) |
| `f` | full screen |
| `m` | mute |
| `a` | the next audio track, when the file has more than one |
| `s` | star what the cursor is on — a list row, or the sidebar row, topic chip or tile the keyboard stands on |
| `+` `−` | subtitles larger or smaller, by ten per cent of the size the picture asks for |
| `Shift`+`F10` | the menu of the channel the list stands on: hide it, or play it alongside; the context-menu key does the same |
| `Delete` | drop the history row the cursor is on; on a **Continue watching** card, forget that card |
| `n` `p` | next / previous; from a list that does not hold the episode, `n` plays the series' next one |
| `l` | the previous channel; from a film or a recording, the last channel |
| `g` | open and close the programme guide |
| `x` | hand over to an external player, after a confirmation over the picture |
| `c` | cast to a Chromecast |

These are the bare keys: a key held down with Ctrl, Cmd or Alt is left to the
browser, so `Cmd+F` and `Ctrl+F` open its search box rather than taking the
picture to full screen.

### With a television's remote control

In the Android TV app the player is driven with the remote's arrows, **OK**
and **Back** alone:

| Key | Action |
| --- | --- |
| arrows | move the focus to the nearest control that way; in the list, the sidebar and the programme guide they move its cursor, and leave it from its edge |
| **OK** | press what has the focus; on a row, play it; on the row already playing, fill the screen; on a text field, bring up the television's keyboard; on a country, a genre or a topic, show it and move to the first of its rows (a topic's fold closes) |
| **OK** held down | the row's menu, which begins with **Add to favourites**; on a country, a topic or a card of the start page, its star (the stars are not stops of their own) |
| **Back** | close what is open (the keyboard, a menu, a dialog, the full screen, the guide, a series' page), then return to the list, and from the list to the start page (what plays stops); from the start page a first press says so and a second within three seconds leaves the app |
| in full screen | up and down change the channel, left and right move ten seconds in a film or an episode, **OK** pauses |
| play/pause, rewind, fast forward, channel up and down | the same, where the remote has them |

What would do nothing on a television is not shown there: the playback
mode, picture in picture, copying the stream's address, an external
player, sync, the system's notifications and the stream statistics.

### In the Android app on a phone or a tablet

The app is the same player as in Firefox for Android, with the whole screen
to itself. It follows the way the device is held, upright or lying down, in
full screen too: laid on its side with something on, it gives the picture
the whole screen, and stood up again the picture is back in its place (a
menu, a dialog, the guide or, on a phone, the list in front is left as it
is). Android's **Back** closes what is open (the keyboard, a
menu, a dialog, the full screen, the guide), then shows the list again when
the player's pane is in front, and from the list leaves the app with the
player as it was. A file the player saves (a recording, a playlist for
another player) goes to the device's **Downloads**; a link opens in the
browser, and **Open in VLC** in VLC.

Leave the app with Home while something plays and the picture stays on top
of whatever you open next, in a small window: tap it for pause, the next
and the previous channel, and the way back to the whole app; its cross
stops the playback. With the screen turned off the sound goes on, and
Android's notifications show what is on with a pause button; a headset's
buttons work too. If you have turned picture in picture
off for the app in Android's settings, Home leaves the sound on in the same
way. Back from the list leaves the app and pauses.

Reminders set in the guide come as Android's notifications even when the
app is not running, once **Show reminders as notifications** is on in
Settings. Android decides the exact moment: the notification is asked for
two minutes before the programme and may come a little later than that. A
tap on it opens the app on that channel.

**Cast to a Chromecast** in the app hands the device the stream's address,
and the device fetches it by itself: choose the device from Google's list,
and what plays moves to it from where it was; the app is then its remote
control (**Remote control** over the picture's place, the notification,
the volume buttons), and **Stop casting** brings the picture back to the
app at the same place. A Cast button stands on the top bar once a device
is found on the network. A Chromecast plays films and episodes in MP4 and
channels the provider sends as HLS; anything else is said and plays in the
app. The account's one connection goes with the stream, so nothing plays
in the app meanwhile.

**Help** in the app names these instead of the keys: a row's menu by
touching and holding it, what **Back** does, the small window and the sound
with the screen off. The keyboard shortcuts are folded under them, for a
tablet with a keyboard.

`?` opens the same list inside the player, along with the guide's own keys and
a note on why the browser's back button leaves the player rather than stepping
back inside it. **Help** in the top bar opens it too.

The interface is sized in `rem`, so it follows the reader's own font setting
in the browser rather than ignoring it. That takes the row heights with it:
the lists are virtualised, which means something has to divide by a row's
height, and that number is now asked of the browser rather than written down —
`cssPixels` and `watchLength` in `js/vlist.js` measure it and measure it again
when the setting moves under a running page. Measured, a 24px root gives 75px
rows and text to match, with the virtualisation still landing every row where
it belongs. A system asking for more contrast is answered too: the borders
that separate one panel from the next go to 3.7:1 and the muted text to
9.8:1. Every control the keyboard reaches shows the same focus ring, 2px in
the accent's text colour, at 3:1 or more against what lies around it in both
themes. Under Windows' forced colours (High Contrast) the chosen tab, group,
topic and day, the list's cursor and the playing row are drawn as outlines and
edges in the system's highlight colour, which the system keeps where it
replaces backgrounds; so are the order and list-or-covers marks, the guide
search's results and the related covers under the mouse or the keyboard, and
the covers' ✓ and **New** keep a border of their own. The stars, the row's ⋯ and the topic chips answer a tap
anywhere in a 24px square around them; on a touch screen the row's buttons are
32px and the chips 2rem high.

The first Tab stop on the page is **Skip to the list**, which appears at the
top left when the keyboard reaches it and takes the focus straight to the
list. Tab reaches the places that hold a cursor of their own, one stop each:
the tab strip, the sidebar, the topic chips and the list; inside the topic
chips the left and right arrows move between them and `Home` and `End` reach
the ends, and `Enter` or `space` chooses one. Help lists the Tab key too.
For a screen reader the page has headings (Kepuli-TV, the list's tab and
group, the player), the player is a named region, and the overlay's title is
said together with the sentence under it, so "Connection failed" or
"Playback failed" is heard and not only what follows it. Inside the strip the arrows move
between **Channels**, **Movies**, **Series**, **Favourites** and **History**,
and `Home` and `End` reach its ends; the panel below takes its name from
whichever is chosen. Inside the sidebar the arrows move a cursor down the
countries or topics, `Home` and `End` reach its ends, and `Enter` or `space`
chooses the row the cursor is on — the row being marked as the cursor's, which
is a different thing from the group being shown. Both are listboxes, as the
list itself already was, so a screen reader is told what the eye can see: which
row is selected and which one the keyboard stands on. A row is named by what it
shows — the name, then "Favourites" when it is one, then the line under it —
rather than by the star in it, and the row playing is announced as the current
one. In **Settings** the connection choices are one named group, and the
password field is named **Password** alone.

In the guide the arrows move between channels and programmes, `PgUp` and
`PgDn` a screen at a time, `Home` returns to the present, `+` and `−` adjust
the timeline's scale, `Enter` starts playback and `Esc` closes. The guide's
search results take the same keys: `↓` from the search field into them, the
arrows and `PgUp`/`PgDn`, `Home` and `End` through them, and `Enter` does
what it does in the grid. The first `Esc` clears the search and returns to
the grid, the next closes the guide.

## The buttons

The top bar starts with the logo, which goes back to the start — the channels, the first country chosen, the top of its list — closing the search, the guide and any page opened from the list, and stops what is playing for the empty player's page: a film's place is kept under **Continue watching** and a channel heads **History**, each a click from playing again. Continue watching shows the ten films and series watched last — left halfway or seen to the end; a series seen to the end of its last episode goes on with the next — newest at the left, in one row that scrolls sideways — with the ‹ and › at its ends, the trackpad or the keyboard — a series as one card; the ✕ in a cover's corner, on hover, forgets where it was left and takes it out of the history — every episode of a series — and the heading goes with the last card. The ☆ in the other corner stars the film, or the series of an episode, as the lists do, and stays in sight on a favourite. **Settings › Viewing** turns each of the page's sections off: **On your channels now and soon**, **Continue watching** and **History**, all on to begin with. Then the five tabs, each with its mark before its name (the marks step aside between 600 and 1100 px, where they would push the buttons onto a second row), the search box, **Programme guide** (over the channels), the **Cast** mark where a picture can be sent to a television, **Help** (a question mark), then
**Full screen** (four corners) and **Settings** at the far right. Full screen
takes the whole player out of the browser's address bar and tabs, and on a
phone or a tablet out of the system's bars too, for a quarter more height on
a tablet; the corners turn inward, and a press on them, `Esc` or Android's
back gesture returns. `f` still takes the picture alone full screen, and
leaving it returns to the player still full screen. Where the bar does not fit on one row
— a tablet held upright, a window at half a screen — Help,
Full screen and Settings go behind a hamburger (☰) at its right end, the guide's button is its mark alone, the
search takes the room that is left, and the bar stays on one row. Whether it fits is measured,
so a language with longer tab names makes the switch at a wider window. The theme is chosen in Settings > Viewing > Appearance, which starts on *Automatic*, named with the theme it comes to now (*Automatic (dark)*) and following the operating system's light or dark mode while the player is open (in the Android TV app *Automatic* is dark). The picture and the bar
under it stay dark in either, and the choice is kept with the settings and
copied to `localStorage`, so a light theme does not flash dark at start
(`js/theme.js`);
in a window 600px wide or less, Settings is a cog alone and the three share
the brand's row. **Refresh lists**, in Settings > Account & data, fetches the categories and
the lists already loaded from the server again — the whole lists, and the
categories and groups opened this session, which used to stay as first
fetched until a reload — drops the series' episode lists, and empties the
programme cache; the list on screen is repainted in place. The same refresh
runs quietly, without the strip or the programme cache, when a tab is
shown again after its lists have outlived their cache time (categories a
day, lists six hours). **Help** lists the shortcuts, and its foot leads
to this user guide and to the project's page on GitHub, where a star helps
others to find the player. Full screen is the
browser's own button at the right end of its control bar, in Chrome and
Firefox alike: it takes the bare video full screen, where the browser draws the
subtitles itself, at the chosen height. `f` takes the picture full screen with
the player's own subtitle layer. With **Show stream statistics over the
picture** ticked in **Settings › Playback**, the picture's size, the bit rate
and the engine stand at the top left; **Show codecs, frame rate, dropped
frames and buffer too**, under it, gives them a line each with the stream's
kind (HLS, TS, DASH, MKV) and whether the picture is decoded by the hardware or
the processor, as far as the browser tells: of a very small picture, and in the
iPhone and iPad app's own player, it does not. The bit rate is measured from
what arrives, not taken from the playlist's claim, and what an engine or an app
does not know is left out. The remaining player controls are below the picture:

| Button | Action |
| --- | --- |
| **Playback mode** `Automatic` `TS` `HLS` (a film frame) | the engine for a live channel; *Automatic* is described below (the name before the value where the bar has room) |
| the audio selector | the track, on a file that carries more than one; `a` steps to the next |
| the subtitle selector (a caption box) | the language, on a file that carries subtitles |
| `Aa` | the look and the size of the subtitles, over the picture they are judged against |
| `☰` | the menu of the rest, opened upward over the picture |

The menu holds what is wanted now and then rather than during every programme:
**Reload the stream** (from the point it stopped at, for a stream stuck without
an error), **Picture in picture** (where the browser or the device can put the
picture in one), **Copy the stream
address** and **Open in an external player**. Buttons that said what they did in
two letters and an arrow are lines that say it in words, and the row keeps only
what a viewer reaches for while watching. After a failed playback the message
over the picture offers **Try again**, which also starts from where it stopped,
and an external player; neither where the provider has no file, and no Try again
for a sound track the browser cannot play, which would fail the same way. It opens upward — below the row is the
bottom of the window — and closes on the button again, a click outside, Esc or a
choice; the arrows, Home and End step through it. `x` and `c` still reach the
external player and the Chromecast without it. The hamburger turns gold while a
Chromecast is playing, as the `Cast` button used to.

There is no favourite star below the picture any more: every row in the list
carries its own, and a series page has one beside its title.

Series and movie details separate the year, genre, provider rating and episode
count or duration into labelled fields. **IMDb** opens the title directly when
its ID is available; otherwise **Search IMDb** uses its name and year. **Trailer**
appears only for a valid YouTube trailer. Links open in a new tab;
constructing them requires no external API calls or API keys.

While a film or an episode plays, its IMDb page (or an IMDb search) and its
trailer, where the provider names one, are in the player's ☰ menu. The director's and the cast's names search IMDb for
the person; the original title shows when the provider gives one that differs,
and the sound names its language when the file or the provider does
(**AAC (5.1, Finnish)**). The subtitles are in sight, and so is a sound track
the player cannot play; **Description** heads what the title is about. With
**Show technical details of movies and episodes** on in **Settings › Playback**
(it is off at first), the credits go on, a little apart, with how the file
plays here (**Directly, without conversion**, **Audio decoded by the player**,
**Without sound**, **Cannot be played here**), its format, the picture's size
(**1920×800, 1080p**, measured from the picture once it plays), the sound, the
bit rate and the file's size where the header read gave it.
TMDb is in the ☰ menu beside IMDb when the provider names the film's TMDb
id. Under them, **Other versions** lists the other
copies of the same film, each named by what tells it apart (where it is
filed, such as **Spanish** or **Thriller**, and **MKV**, **4K**,
**Multi-Sub**; a copy nothing tells apart is left out), and **In the same series** its other parts
("Title: The Return", "Title 2"), and **Similar** up to twelve titles
filed in the same category, of a genre in common or from about the same
years, the best rated first, from the whole catalogue when it has been
loaded and from the list on screen otherwise; a click plays one. A copy
an earlier reading found will not play here says so on its tile. A row
wider than the strip scrolls sideways, with ‹ and › at its ends for a
mouse, as Continue watching on the start page, the guide's days and the
tabs in a narrow window do. The title above
the picture leaves out a year at the end of the name, which the facts give,
and the line under it names the group ("Nordic") rather than the provider's
category ("Movies: Nordic").

Movie rows show running time (for example, **1h 35 min**) instead of technical
format badges. Missing durations load for visible rows in a
category, with two detail requests at a time; under **All** only the
durations already known are shown, as reading them for the whole catalogue
would take a request a film. A film's details are kept for 90 days. If the provider supplies no duration, it is
omitted.

File format, video, audio and subtitles have separate labels in the playback
details. The subtitle summary names at most three languages — English and
Finnish first, then in alphabetical order — and counts the rest as **+ 2**. No
track count stands in front of them: a file holds more tracks than languages,
and the two numbers side by side only invited a subtraction that was never meant
to add up. Hovering reveals every language; individual tracks remain available in
the subtitle selector. A file whose subtitles are all bitmap tracks names no
language at all, and there the count stands instead, beside the warning.

Wherever a box holds more than it shows — a list, a long description, a
Settings panel, the help — a thin bar at its right edge says so and stays in
sight, also in Firefox on a tablet or a Mac, where the browser's own bar fades
away after a scroll and a box would otherwise look finished. Where that thin
bar is the player's own (the details beside the picture), Firefox's own bar
no longer comes up over it while the box is scrolled.

## Settings

Settings always opens on **Connection**, with five focused tabs:

| Section | Holds |
| --- | --- |
| **Connection** | the provider address and credentials, entered as Xtream Codes fields, an M3U address, or a Stalker portal and its MAC address |
| **Viewing** | in four groups: *Language and appearance* (interface language, dark, light or the system's, the clock), *Channels* (the countries, the international channels, **Hide adult content (18+)**, which leaves out of the sidebar, the lists and the search the group a provider names so and what it marks as adult), *Start page* (its sections) and *Programme guide* (automatic programme data, reminders as notifications) |
| **Playback** | remembered playback positions, the next episode, the stream statistics over the picture and recording |
| **Subtitles** | style and size, with a local preview |
| **Account & data** | in three groups: *Subscription* (its details and the cache), *Sync between computers* and *Manage stored data* (cache clearing and reset) |

Changes on every tab remain drafts until **Save**. Switching tabs keeps the
draft; **Cancel** and the cross discard it. Escape and a backdrop click ask
before discarding unsaved changes. A slider drag released outside does not
close the dialog. The tabs support arrow keys, Home and End.

Saving preferences applies them without reconnecting. Only changed connection
credentials reconnect and reload the lists. A denied host permission or failed
storage write leaves the draft open for correction or retry. An existing M3U
connection does not require its address to be pasted again when saving viewing
preferences. Cache clearing and reset require a clean form and remain explicit
actions, with a separate confirmation for reset.

Before credentials exist, the tabs are hidden, the form starts on
**Playlist address (M3U)**, a line above the buttons says that the browser
will ask for access to the server next, and **Connect** saves the initial
connection. Otherwise the same **Save** action is available from every tab.

In **Subtitles**, the style and size controls sit above the preview. The
preview's frame stands in for the picture, so the sample is the same share of
its height as the subtitles will be of the film's; only a sample too wide for
a narrow dialog is scaled down to fit.

The look of the subtitles is also under the player's own **Aa** button, which
appears beside the subtitle selector on a file that carries subtitles. It
opens the same two controls over the picture, so the size is judged against
what is being watched rather than against a preview in a dialog; the
subtitles rise out of the popover's way while it is open, as they do for the
browser's controls. The Aa controls apply and save immediately; Settings previews
locally and applies the same stored setting only on Save. In
full screen neither is reachable, as neither was before.

The cache belongs to the server and the account. Saving a connection whose
server, port, protocol or username differs from the previous one empties it
first, so another server's listing — or another account's on the same server
— never shows under the new one. The password is not part of the comparison,
so correcting it costs nothing.

Rows whose time is up are deleted a little after the player starts:
categories after a day, whole lists after six hours, a series' episodes after
a day, a film's details after a week, a file's header after 90 days. The rows
are indexed by the time they were written, so finding the old ones reads no
list's contents.

A favourite and a history entry are copies made when they were saved. When
the library has the same title in memory — a list or category loaded, a
series' episodes read — playback takes the container, guide id and catch-up
window from there, and the stored copy is brought up to date, so that a
provider re-encoding a film from `.mkv` to `.mp4` does not break it in the
favourites or Continue watching.

## The programme guide

The guide is a grid with a column beside it: the programme's own details on
top of that column and the picture below them, and the grid taking the whole
height to their left.

It used to be three bands — details and picture side by side across the top,
then the controls, then the grid in what was left. The top band was
`minmax(240px, 30vh)`, a fixed share of the window whatever happened to be in
it, so a 900px-tall window spent 270px on 105px of details and a picture that
wanted 194. The grid, which is the reason anyone opens the guide, got the
remainder. Measured against the mock server, visible channel rows:

| Window | Three bands | Sized to content | Column beside the grid |
| --- | --- | --- | --- |
| 1024×800 | 4.6 | 4.8 | **9.1** |
| 1280×800 | 6.6 | 6.9 | **11.7** |
| 1440×900 | 8.1 | 8.6 | **13.8** |

The picture keeps its own 16:9 shape rather than stretching to whatever height
a row hands it — a stretched picture is only letterboxing — and the details
above it take the slack instead, because a long description is the thing that
actually grows. The rule that shapes it excludes `:fullscreen`, or the ratio
would follow the picture there and letterbox it against the screen.

**Programme guide**, in the top bar (or `g`),
turns the whole window into a grid view: channels as rows,
time on the horizontal axis and a moving now line. The video continues in the
top right corner and the selected programme shows on the left with its
description. The grid shows the same set of channels as the list, so the group
selection and the search narrow the guide as well. The star button beside the
group shows your favourite channels alone, from every country; it is
remembered from one opening to the next, also while no channel is starred,
when the guide says so in the grid's place: "No channel is a favourite yet:
star one in the list, and only the starred ones are shown." It is separate
from the favourite mode of **Filter categories**.

On a phone (a window 600 px or narrower) the guide keeps to two rows of
controls, the way back (←), the group, the favourites' star and the
search's magnifier, then the days, and gives the rest to the grid: some
ten channels on a Pixel 7 where four showed. Swipe to move in time and pinch to zoom; today's button in the days' strip,
marked with a clock, leads back to what is on now, with the hour before it in sight. A tap on a
programme opens its details as a sheet from the bottom, with **Start from
the beginning**, **Go to channel** or **Remind me**, and plays nothing until
you choose; swipe it down, or press its ✕, to close it. The search hides
behind the magnifier, and the scale is fixed at about an hour and a half
across.

**Back to channels** at the top left returns to the channel list. You can
also close the guide with `Esc` or `g`.

A click on a channel's name, or on a programme on now in the grid or in the
programme search, plays the channel at once in the corner (unless it is
playing already, live or from its archive); a programme that has ended or is
still to come, in the grid as in the search, is only chosen, with
**Watch catch-up** or **Remind me** in the column, as the channel live
would show something else. The column shows the channel's name,
**Go to channel**, the programme with its description and, for a click on the
name, the next ten programmes with their times and titles. Walking the grid
with the arrow keys only shows; `Enter` plays. **Go to channel** closes the
guide and opens the channel's own country in the list, standing on the
channel, which carries on playing in the big player. The channels carry their names as
the list shows them, without the provider's running number.

The timeline runs back as far as the longest advertised channel archive in the
current view, with at least two days of history, and five days forward. Invalid
provider durations are bounded to one year. Past programmes are
dimmed; those the channel's archive reaches get a **Watch catch-up**
button. The day strip above the grid has buttons from yesterday on — today and
tomorrow are what the guide is opened for, and with a button for each day of
a week's archive they sat behind a scroll at the strip's far end — and the
archive's older days in an **Earlier** menu before them. A programme continuing past the left edge is marked with `‹` and its
name is nudged into view.

An upcoming programme offers **Remind me**, and pressing `Enter` on one offers
it in the message that says when it starts. A bell marks the programme in the
grid. A minute before it starts, a message names the programme and its
channel, with **Go to channel**. Reminders belong to the account and are kept with
it. The ones set are listed at the head of **History**, under **Upcoming**,
the soonest first, each with its day, its times and its channel: a press
goes to the channel, and the row's ⋯ menu (or `Delete`) has **Cancel
reminder**. **Upcoming** is also a kind of its own in History's sidebar,
with their number, which shows them alone; neither is there when no
reminder is set. A reminder is also said as a notification of the system's, naming the
programme and its channel, whether the player is closed, out of sight or
in front of you: a player in sight may lie under another window, and a
message in it alone reminded nobody then. Clicking the notification brings
the player forward, opening one if need be, on that
channel; one of another account in the list takes that account into use
first. Notifications are asked for when the first reminder is set, and
turned on or off afterwards under **Settings › Viewing › Programme guide**
(**Show reminders as notifications**); the
permission is an optional one, so that the update that brought it disabled
nothing. Without it a reminder waits as before: one that falls due in a
hidden tab until the tab is looked at again, one from a closed player until
the next is opened, for as long as the programme is still on. The browser
has to be running either way. Whether a notification is shown is the
system's to decide: a Focus or Do Not Disturb mode (macOS's Sleep focus at
night, say) holds it in the notification centre without a banner or a sound,
and the system's own settings can turn the browser's notifications off.

**Start from the beginning** is offered for an ongoing programme on an archive
channel. Whether the provider makes that programme available before it ends
depends on the service; the archive may stop at its latest available moment.
**Back to live** returns to the channel. Catch-up playback is finite: reaching
its end does not trigger the live reconnection loop. Reload and Retry keep the
archive programme selected. This is provider catch-up, not a local DVR buffer.

The guide's **Search programmes** field searches channel names,
programme titles and descriptions: every word must be in one of them, so
"Liiga 7" finds that channel's programmes and "Liiga 7 final" its final. It searches as you type, a moment after the last key and from two letters on, and an emptied field puts the guide back. Two selectors at the foot of the results say which programmes: **Now and upcoming** (to begin with), **Past programmes** or both; and **This category's channels** (to begin with: the ones the guide shows) or **All channels**, which
loads the full channel catalogue and excludes personal hidden channels and
categories. Only channels with programme identifiers can be searched.
A search makes at most four
requests in parallel and reuses full programme tables in the guide cache, so the letters typed after the first search ask the provider nothing more.
That cache keeps the 200 most recently fetched full tables and programme data
for 5,000 channels at most, so a search of thousands of channels does not keep
every table it read. A search of all channels when more than 500 of them have
programme data asks first, with a **Search all** button, since each channel
costs its whole programme table.
Results appear as answers arrive, grouped by channel under its logo and
name (as the guide writes it, without a provider's "FI:"), each programme
with its day and time and the first line of its description, and **Now** on
one being shown. A channel shows its first three programmes and **Show
all** with the number for the rest, and its heading opens them all or folds
them back, so a short query that matches nearly everything still leaves each
channel a few rows. The line above them gives the number found and the channels
searched, and failed channels are counted separately. A search that finds
nothing says so in the results' place, with the query and **Clear search**,
and, when **Filter categories** leaves countries out, how many were searched
and **Search all**, which searches every visible channel of every country.
**Stop search** keeps partial results. Selecting a result
shows its description and live/catch-up actions, and `Enter` on one plays
its recording, offers a reminder or plays the channel, as in the grid; **Back to guide** restores the
grid. Closing the guide or changing channels' scope cancels the search.

Programme data is fetched at three levels of detail into the same cache: a list
row needs four programmes, looking ahead in the guide needs 40, and the whole
programme table is fetched only when the grid is scrolled past the known
programmes. A coarser level is never fetched over a finer one, so a channel
visited in the guide does not fall back to four programmes as the list is
browsed.
