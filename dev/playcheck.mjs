#!/usr/bin/env node
// Playback scenarios against the mock server, in the development Chrome:
// the demo episode is played through the MKV unpacker and something is done
// to it that used to leave the picture dead without a word.
//
//   node dev/playcheck.mjs            every scenario
//   node dev/playcheck.mjs seek       two seeks in quick succession while the
//                                     seek table is being fetched: playback
//                                     must continue past the second target
//   node dev/playcheck.mjs death      the server goes away mid-episode: the
//                                     error overlay must say so, with Retry,
//                                     rather than the picture freezing at the
//                                     end of the buffer
//   node dev/playcheck.mjs cancel     the whole channel list stalls and the
//                                     viewer presses Cancel: the dialog must
//                                     close and the sidebar return to the
//                                     group it was on, with no error
//   node dev/playcheck.mjs timeout    the same stall left alone: the request
//                                     limit must end it with a message, as a
//                                     toast over the rows, rather than the
//                                     dialog staying open for good
//   node dev/playcheck.mjs restore    the address follows the path and the
//                                     title says it in words; a refresh comes
//                                     back to the group, the topic and the
//                                     open series from the address alone, a
//                                     typed address navigates, and the stored
//                                     view brings the tab, group and topic
//                                     back to a player opened fresh, while a
//                                     search, an unknown topic and an unknown
//                                     group do not take the list with them
//   node dev/playcheck.mjs search     a search takes over from the group and
//                                     clearing it brings the group back
//   node dev/playcheck.mjs paste      a whole address pasted into the Server
//                                     field is split into its parts
//   node dev/playcheck.mjs keys       Esc and the arrows keep working after a
//                                     button has been clicked with the mouse,
//                                     and f alone goes to full screen while
//                                     Cmd+F and Ctrl+F are left to the browser
//   node dev/playcheck.mjs switching  a channel switch during the wait before
//                                     a reconnect leaves the new channel alone,
//                                     and the tab's title names what is playing
//                                     before the path the list stands on
//   node dev/playcheck.mjs resume     a film with a resume position, abandoned
//                                     before its metadata arrived for an
//                                     episode, does not drag the episode to
//                                     its position
//   node dev/playcheck.mjs connections the account's one connection: an
//                                     episode started over and over, another
//                                     one, a film and seeks never ask for a second
//                                     stream while one is open; a server that
//                                     counts the closed stream for a few
//                                     seconds is waited out and playback
//                                     starts by itself; and another tab of
//                                     the player holding the connection is
//                                     named, and Play here takes it over
//   node dev/playcheck.mjs livequiet  zapping live MPEG-TS on a full account
//                                     that does not say no: the stream is
//                                     taken and left silent, or ended at
//                                     once, and the player must ask for it
//                                     again rather than fall back to HLS
//   node dev/playcheck.mjs reconnect  the download breaks once and resumes:
//                                     playback must carry on across the break
//   node dev/playcheck.mjs accounts   a favourite made under one account is
//                                     not shown under another
//   node dev/playcheck.mjs listerror  a group that cannot be fetched while a
//                                     channel plays: a toast, not the overlay
//   node dev/playcheck.mjs recordbehind a recording stopped while its compressing
//                                     is behind is over at once
//   node dev/playcheck.mjs plainpanel a panel's plain list (type=m3u) is asked
//                                     for as its fuller one, with the covers
//                                     and the groups, and as given when the
//                                     panel has no fuller one
//   node dev/playcheck.mjs filmlist      a playlist account's films from an
//                                       address of their own
//   node dev/playcheck.mjs forcedhttps   an http address its domain turns into an https that is not there
//   node dev/playcheck.mjs playlistonly  a provider with a playlist and no Xtream
//                                     interface connects as the playlist
//   node dev/playcheck.mjs expired    a subscription that has run out is said
//                                     to have, for a server and a playlist,
//                                     rather than the status of the refusal
//   node dev/playcheck.mjs a11y       roles and names for assistive technology,
//                                     the cursor announced and marked; rows
//                                     named by their text, not their star;
//                                     Settings' password and radio group;
//                                     the playing row aria-current; marks
//                                     kept under forced colours; one focus
//                                     ring of 3:1; text contrast in both
//                                     themes; 24 px hit areas
//                                     the skip link first, the topic chips one
//                                     stop, the overlay's title announced,
//                                     headings and a named player
//   node dev/playcheck.mjs phone      390 and 600 px in German: Settings'
//                                     sections above Save, the guide's days
//                                     the bar's whole width, its programme
//                                     search one row until used; a tab and a
//                                     Settings section chosen without the
//                                     focus are in sight in their strips, and
//                                     the logo shows the start page in the
//                                     one pane, Browse the list again
//   node dev/playcheck.mjs livecut  the server closes a live MPEG-TS channel
//                                     every 12 s: the picture goes on without
//                                     a restart, over connection after connection
//   node dev/playcheck.mjs phonescroll  a short phone screen, by touch: the
//                                     topics in Filter channels and the
//                                     settings scroll under a finger
//   node dev/playcheck.mjs menutap  the two menu buttons close what they
//                                     opened, also where a tap leaves the focus
//                                     nowhere (the iPhone)
//   node dev/playcheck.mjs wakelock  the screen is held on while a channel
//                                     plays, let go on pause, held again on play
//   node dev/playcheck.mjs pickertouch  a tap that closes a drop-down or makes
//                                     a choice leaves the focus off the select,
//                                     where the iPhone would open its own menu
//   node dev/playcheck.mjs pickerkeyboard  a phone's keyboard opening for the
//                                     country list's filter leaves the list open
//   node dev/playcheck.mjs starquiet  a star given in the channels and the films
//                                     repaints its row and nothing else
//   node dev/playcheck.mjs iossubs  the iPhone's own full screen player gets the
//                                     subtitles drawn by the browser
//   node dev/playcheck.mjs appnotice  the card about the Android app: from the
//                                     third day until it is answered
//   node dev/playcheck.mjs idlelight  the empty player's page in the light theme
//                                     is solid, its words readable
//   node dev/playcheck.mjs arrowmiddle  the ‹ › of a sideways row stand at the
//                                     middle of what the row shows
//   node dev/playcheck.mjs subsize  the subtitles at the default size and height,
//                                     as shares of the picture, in either browser
//   node dev/playcheck.mjs nowbarfit  the bar under the picture stays one line:
//                                     the format's words go when room runs out
//   node dev/playcheck.mjs onerow  Settings' sections and the player's bar are one
//                                     row at every width, in the longest languages
//   node dev/playcheck.mjs accountnow  Settings' account says the connections
//                                     in use now, the stream playing counted
//   node dev/playcheck.mjs headline  the programme guide's strip and the header
//                                     over the picture end on one line
//   node dev/playcheck.mjs phonestar  390 px: the country chosen in the menu is
//                                     starred by the star beside it, and the
//                                     menu lists the favourites first
//   node dev/playcheck.mjs useragent     an account's own User-Agent, on a
//                                        server that turns every other away
//   node dev/playcheck.mjs streamheaders  a playlist that says the User-Agent
//                                       and Referer its streams are asked with
//   node dev/playcheck.mjs relinker  a playlist channel whose address has no
//                                     ".m3u8" and redirects to an HLS playlist
//                                     plays, by the HLS engine; one listing
//                                     minutes of the past is recorded from
//                                     the present on and plays wound back
//   node dev/playcheck.mjs redirectaway  a channel whose address redirects to
//                                     a host not allowed says a permission is
//                                     needed and offers it for every address
//   node dev/playcheck.mjs quality  a channel sent in several picture
//                                 sizes: the largest, a choice, and one
//                                 that comes too slowly
//   node dev/playcheck.mjs dash  a playlist channel that is an MPEG-DASH
//                                     manifest plays, picture and sound, and
//                                     goes on past the manifest's first answer
//   node dev/playcheck.mjs xtreamoffer  an Xtream panel's plain list as a
//                                     playlist: its headings the channels'
//                                     groups, the server offered once and,
//                                     taken up, an account of its own in use
//   node dev/playcheck.mjs removeaccount  the account in use removed in
//                                     Settings: the other one in use, the
//                                     removed one's lists and catalogue gone;
//                                     the last one: the welcome, settings kept
//   node dev/playcheck.mjs welcome    the first run: the pasted address first
//                                     and sent to its form, the permission
//                                     prompt announced and a refusal
//                                     explained, a way back from the closed
//                                     dialog, no guide before a connection
//   node dev/playcheck.mjs recordtabs the player open twice, on one connection:
//                                     the one with the channel on records it
//   node dev/playcheck.mjs recordcompress a recording compressed to H.264 as it
//                                     is made and one compressed afterwards:
//                                     an MP4, smaller, which plays
//   node dev/playcheck.mjs recordmp4  a recording laid into an MP4 as it was
//                                      sent, its name with the codecs, the
//                                      picture's size and rate as ticked in
//                                      Settings, and the statistics' details
//   node dev/playcheck.mjs recordsoft a recording compressed with FFmpeg's
//                                     decoder where the browser's own refuses
//                                     the picture, whole and from its beginning
//   node dev/playcheck.mjs softplay   an old broadcast (MPEG-2, interlaced,
//                                     AC-3) shown with its sound by the
//                                     player's own decoder, without a comb,
//                                     at once when chosen again
//   node dev/playcheck.mjs softslow   the same made at a quarter of its speed, as
//                                     on a slow computer: it waits and goes on,
//                                     and is not taken for a frozen picture
//   node dev/playcheck.mjs recordold  the same recorded and compressed: every
//                                     picture, a stereo track beside the AC-3,
//                                     no comb
//   node dev/playcheck.mjs appcodec   a recording compressed with a borrowed
//                                     encoder, as in the Android apps: the
//                                     picture in pieces, every picture once
//   node dev/playcheck.mjs livefile   a channel sent on to a transport stream
//                                     file that ends (a clip of black where an
//                                     event is not on): "No broadcast right
//                                     now", and the file not asked for again,
//                                     nor as a playlist that ends
//   node dev/playcheck.mjs audio      the three-track episode: the automatic
//                                     choice is heard as the English track's
//                                     tone, the selector changes the track
//                                     mid-playback without stopping the
//                                     picture, and a remembered Finnish opens
//                                     the next playback on the Finnish track
//   node dev/playcheck.mjs iosapp    the page as the app for the iPhone and the
//                                     iPad shows it (player.html?ios=1, the
//                                     app's port played by the scenario): what
//                                     the app leaves out, its help, the screen
//                                     kept on, VLC, full screen asked of the
//                                     app, reminders, a whole cast
//                                     session with what goes wrong in one,
//                                     and the device turned to
//                                     750 x 380 and back while a channel plays
//   node dev/playcheck.mjs screenbutton the header's button takes the whole
//                                     player full screen; f puts the picture
//                                     over it and returns to it
//   node dev/playcheck.mjs topmenu    at a tablet's upright width the top bar
//                                     keeps one row with a hamburger menu,
//                                     in English and German
//   node dev/playcheck.mjs channelorder the channel list's foot orders it by
//                                     name or by number, as Settings does
//   node dev/playcheck.mjs lengthfilter the films' length slider cuts the list
//                                     to a range and its chip clears it
//   node dev/playcheck.mjs nowlogo    a channel's logo before its name above
//                                     the picture, none for a film
//   node dev/playcheck.mjs scrollbars the details under the picture keep a
//                                     bar in sight, lists and dialogs do not
//   node dev/playcheck.mjs touchcaret on a touch screen the settings and a
//                                     long drop-down open without the caret
//                                     in a field (no on-screen keyboard)
//   node dev/playcheck.mjs touchsizes on a touch screen everything a finger
//                                     presses is 40 px high and wide, view
//                                     by view in a tablet's window, an
//                                     upright phone's and one lying down
//   node dev/playcheck.mjs polish     Settings opens at its beginning in a
//                                     low window, a port that cannot be one
//                                     and an account added twice are said,
//                                     an empty guide says why, the older
//                                     days' menu stands beside the strip,
//                                     no black bands in a narrow pane, the
//                                     bar under the picture gives way in
//                                     two steps
//   node dev/playcheck.mjs wasmaudio  without WebCodecs (Firefox for Android)
//                                     the AC-3 episode still sounds, encoded
//                                     to AAC by the wasm module
//   node dev/playcheck.mjs settings   the settings dialog: drafts save on
//                                     demand without reconnecting, a slider
//                                     drag released outside does not close
//                                     it, a backdrop click guards edits, the Aa
//                                     popover sizes the real subtitles
//                                     without covering them, and the first
//                                     run is a connect dialog rather than
//                                     settings
//   node dev/playcheck.mjs subtitles  the cues are drawn by the layer, a
//                                     two-line cue in one box; the selector
//                                     changes the track and switches the
//                                     subtitles off without an error, and
//                                     the language it chose opens the next
//                                     episode; a double click takes the
//                                     wrapper to full screen with the
//                                     layer; a file without subtitles says
//                                     so in the details
//   node dev/playcheck.mjs blockedplay a start the browser refuses without a
//                                     tap (the iPhone's rule) waits for the
//                                     overlay's Play past the start timeout,
//                                     and the Play starts the channel
//   node dev/playcheck.mjs clickpause a click on the picture pauses an episode
//                                     and plays it on; a double click goes to
//                                     full screen without pausing; the control
//                                     bar and a live channel are left alone
//                                     (in Chrome; Firefox's own controls
//                                     keep the clicks to themselves)
//   node dev/playcheck.mjs channels   the channel order setting; a channel's
//                                     menu makes it a favourite, gathered
//                                     folded above the list, and hides it
//                                     with Undo; Hidden gives it back; the
//                                     countries chosen thin the sidebar
//   node dev/playcheck.mjs home       the logo goes back to the start: the
//                                     channels, the top of the list and the
//                                     empty player's page, what was playing
//                                     stopped and a click away there
//   node dev/playcheck.mjs resumemkv  an episode started again from where it
//                                     was left plays on from there
//   node dev/playcheck.mjs seeklag    a seek on a one-connection account whose
//                                     server counts the closed stream for a few
//                                     seconds: the seek table and the new
//                                     download are refused at first, and the
//                                     seek must arrive by waiting rather than
//                                     end the episode or lose the table
//   node dev/playcheck.mjs cuesretry  the seek table cannot be read during one
//                                     seek, which reads the file through; the
//                                     next seek must read the table and jump
//                                     straight to its cluster
//   node dev/playcheck.mjs quota      the source buffer is full long before
//                                     the minute ahead: playback must wait for
//                                     room and play the episode to its end
//                                     rather than stop with an error
//   node dev/playcheck.mjs catchupfreeze an archive programme whose server goes
//                                     quiet under an open connection: no error
//                                     while the viewer has paused, then the
//                                     frozen picture is reported with Retry,
//                                     which plays the programme again
//   node dev/playcheck.mjs catchupfull an archive programme read faster than
//                                     it plays fills the buffer, and mpegts.js
//                                     stops reading for good: the freeze is
//                                     reported rather than left silent
//   node dev/playcheck.mjs pickers    a drop-down opens the app's own list:
//                                     a long one with a filter that narrows
//                                     it, a short one without; Escape closes
//                                     the list and leaves the dialog open,
//                                     and a choice reaches the select's
//                                     listeners
//   node dev/playcheck.mjs lastchannel l returns to the channel before, and
//                                     again to the one after it; the media
//                                     session names the programme and the
//                                     channel
//   node dev/playcheck.mjs nextepisode an episode played to its end counts
//                                     down to the next one and plays it;
//                                     Cancel stays on the ended one, and n
//                                     finds the next episode from a list
//                                     that does not hold the series
//   node dev/playcheck.mjs continuewatching a film left halfway heads the
//                                     history under its own heading
//   node dev/playcheck.mjs upcoming   the reminders set head the history under
//                                     Upcoming and are a kind in its sidebar;
//                                     the row's menu cancels one, a press
//                                     goes to its channel
//   node dev/playcheck.mjs liverewind a live channel's seek bar dragged to
//                                     before what is kept goes on from the
//                                     earliest point and says so; no restart
//   node dev/playcheck.mjs secondpicture another channel beside the one
//                                     playing: on one connection and one
//                                     account the ☰ menu says what it takes;
//                                     a hint once; from the row's menu on
//                                     two connections, both streams open,
//                                     sound from one at a time and both full
//                                     screen from its button; on one
//                                     connection the same menu asks which
//                                     other account and plays the channel
//                                     through it; another account's own
//                                     favourites through the ☰ menu
//   node dev/playcheck.mjs closedplan a recording planned and the player closed:
//                                      the background opens a player behind
//                                      the tab in view, which records it
//   node dev/playcheck.mjs reminders  a reminder set in the guide marks the
//                                     programme, is kept, and when due says
//                                     so with Watch, which plays the channel
//   node dev/playcheck.mjs twotabs    two players open on one account: a
//                                     favourite made in one survives a change
//                                     in the other; another account saved in
//                                     one is said in the other, which writes
//                                     nothing into it and follows on request
//   node dev/playcheck.mjs switchstop another account saved in Settings while
//                                     a channel plays stops the channel
//   node dev/playcheck.mjs resettabs  Reset everything with a second tab open:
//                                     both start again empty, and the cache
//                                     opens again after it (Chrome only)
//   node dev/playcheck.mjs update     an update the browser holds back is
//                                     offered in a message and on the
//                                     version line
//   node dev/playcheck.mjs refresh    Refresh shows a channel the provider
//                                     added to a group opened earlier; the
//                                     cache's expired rows are purged
//   node dev/playcheck.mjs restorenav a reload naming a series does not open
//                                     it over a group chosen meanwhile
//   node dev/playcheck.mjs filmdetails the copies of a film told apart on their
//                                     covers, a film seen marked ✓, the title
//                                     without its year, and the details' end
//                                     time, original title, linked credits,
//                                     sound language, other copies and parts
//   node dev/playcheck.mjs countryfilter Filter countries: all, the favourite
//                                     ones or those chosen; a tick chooses the
//                                     last, and the list stays for next time
//   node dev/playcheck.mjs favorder   the favourites by name to begin with, the
//                                     latest added first from their foot's mark,
//                                     Z–A from the name mark; a favourite
//                                     category's foot; the history latest
//                                     first, then by name; all in Settings
//   node dev/playcheck.mjs tilekeys   the arrows, s and Delete on a Continue
//                                     watching card act on the card, not the
//                                     list's row
//   node dev/playcheck.mjs routes     #/guide, ?movie= and #/history in the
//                                     address; a reload reopens the guide and
//                                     stands on the film without playing it
//   node dev/playcheck.mjs gotochannel a channel chosen in the guide's search
//                                     plays in the corner; Go to channel opens
//                                     its country standing on it, the channel
//                                     in the address, and a reload stands on
//                                     it again without playing
//   node dev/playcheck.mjs guidekeep  the guide keeps its scroll and row over
//                                     a language switch, and its days and the
//                                     programme search's line follow it
//   node dev/playcheck.mjs emptyfile  a title the provider answers with "200
//                                     OK" and no bytes says so at once, not
//                                     that the account's connections are full
//   node dev/playcheck.mjs refusedfile a title let through and redirected, then
//                                     refused by the file server, says so at
//                                     once, not that the connections are full
//   node dev/playcheck.mjs badgateway a title answered "502 Bad Gateway" says
//                                     the error at once, not the connections
//   node dev/playcheck.mjs livebadgateway the same for a live channel
//   node dev/playcheck.mjs tsasmp4    a ".mp4" film that is MPEG-TS is played
//                                     over mpegts.js, without a wait for a
//                                     connection or a failure between
//   node dev/playcheck.mjs channelrefused a channel refused with 407 says so
//                                     at once, not that the account is full
//   node dev/playcheck.mjs noanswer   a server that never answers is given up
//                                     within seconds, an episode and a channel
//   node dev/playcheck.mjs buffering  the wait for the picture is told as it
//                                     goes: sent slowly, the episode's start
//                                     shows a share of known bytes that grows,
//                                     a bar, the bytes and the speed, and past
//                                     ten seconds the time waited and Cancel;
//                                     a seek on a connection slower than the
//                                     film shows the stall over the picture,
//                                     shows its speed against the film's on
//                                     an amber bar, and
//                                     leaves once the picture moves
//   node dev/playcheck.mjs livebuffering a live MPEG-TS channel sent slower
//                                     than it plays: the start shows the bytes
//                                     without a share, the
//                                     picture's stalls show over it with the
//                                     speed, and the
//                                     second stall says the connection is not
//                                     keeping up
//   node dev/playcheck.mjs filmbuffering the MP4 film sent slowly: in Firefox,
//                                     which reads it itself, the index and
//                                     then the samples to the first picture
//                                     each show a share that never goes
//                                     back; in Chrome, whose own
//                                     player says no bytes, no share at all
//   node dev/playcheck.mjs longfilm   with KEPULI_MOCK_LONG set to a folder of
//                                     long.mkv/.mp4/.ts (KEPULI_MOCK_EPISODE_EXT
//                                     picks one), a feature-length file plays
//                                     on with its own duration for
//                                     KEPULI_LONG_SECS; skipped without it
//   node dev/playcheck.mjs appcast    the cast session in the Android app
//   node dev/playcheck.mjs appplayer  the app's own player in the iPhone and iPad app, as the page meets it
//   node dev/playcheck.mjs androidplayer  the Android app's own player, as the page meets it
//                                     (player.html?app=1, the app's side
//                                     of the line played here): the mark
//                                     with a device near, a film handed
//                                     over and taken back, a device's
//                                     failure, what cannot be cast
//   node dev/playcheck.mjs appback    Back in the Android app on a phone
//                                     (player.html?app=1, sent as Escape):
//                                     it closes the drop-down that is open,
//                                     leaves the player's pane for the list,
//                                     and only then leaves the app
//   node dev/playcheck.mjs clearfields  every text field with words in it has
//                                     a cross at its end that empties it
//   node dev/playcheck.mjs chosengroup  the sidebar's chosen row is in sight
//                                     when its tab is come back to
//   node dev/playcheck.mjs appturn    in an app, a phone laid on its side
//                                     with a channel on takes the picture
//                                     full screen, and stood up leaves it
//   node dev/playcheck.mjs remotescrub  left and right in a film on a
//                                     television aim at a place on a bar
//                                     and jump once when the keys rest;
//                                     Back lets the aim go
//   node dev/playcheck.mjs remote     the player driven by a television's
//                                     remote control (player.html?tv=1): the
//                                     arrows carry the focus from the list
//                                     to the tabs and a field, OK plays and
//                                     then fills the screen, held down it
//                                     opens the row's menu, Back steps out
//   node dev/playcheck.mjs pseudo     the main views with pseudo-localised
//                                     text (player.html?pseudo=1, 40 %
//                                     longer): no button, tab, row, label or
//                                     dialog field whose text overflows its
//                                     box, other than those meant to ellipsis
//   node dev/playcheck.mjs startup    the player opened with the catalogue
//                                     cache empty and full, three times each:
//                                     the time to the first channel rows,
//                                     against a bound (Chrome only)
//   node dev/playcheck.mjs soak       about four minutes: a channel zapped
//                                     every 20 s for three minutes, a film
//                                     with eight seeks, the first channel
//                                     again; the heap after a collection at
//                                     the start and the end must not have
//                                     grown past a bound (KEPULI_SOAK_ZAPS
//                                     sets the number of zaps, 9)
//   node dev/playcheck.mjs focusrings every element Tab reaches, in the lists,
//                                     the guide, a film's and a series' page,
//                                     each section of Settings and the
//                                     dialogs, at 1280, 760 and 400 px: its
//                                     focus ring painted a colour of its own
//                                     must be in sight on all four sides
//
// The driver is the one dev/store-screenshots.mjs uses, from the same
// profile (KEPULI_DEV_PROFILE) and port (KEPULI_DEV_PORT), and it needs the
// player tab visible: a minimised window leaves the tab hidden, and Chrome
// then throttles its timers to once a minute, which stalls the start-up.
// A private headless instance is the reliable way to run it:
//
//   KEPULI_DEV_PORT=9333 KEPULI_DEV_PROFILE=/tmp/kepuli-profile KEPULI_HEADLESS=1 node dev/playcheck.mjs
//
// with the profile copied from ~/.cache/kepuli-tv-dev so that the host
// permission for the mock server is already granted. The mock server sends
// the media slowly so that the seek targets lie outside the buffer and the
// download is still under way when the server is cut; KEPULI_THROTTLE sets
// the rate in bytes per second (60 kB/s). Exit code 0 when every scenario
// passes, 1 otherwise.
import { startMockServer, connectionStats, MOCK_PORT, PASS, ensureChrome, openPlayer, session, sleep, DEVTOOLS_PORT, runner, THROTTLE, bare, freshPlayer } from './scenarios/shared.mjs';
import { buffering, filmbuffering, emptyfile, tsasmp4, refusedfile, badgateway, noanswer, longfilm, blockedplay, clickpause, resumemkv, seek, death, resume, connections, reconnect, subtitles, audio, wasmaudio, nextepisode, continuewatching, seeklag, cuesretry, dash, quality, flakyserver, wakelock, filmaddress, redirectaway, fullscreenControl, screenbutton, subsize, iossubs } from './scenarios/playback.mjs';
import { livebuffering, livebadgateway, channelrefused, channels, catchup, switching, livezap, livequiet, lastchannel, catchupfreeze, catchupfull, twotabs, switchstop, relinker, useragent, streamheaders, holes, livecut, livefile, liverewind, softplay, softslow, secondpicture, perflive } from './scenarios/live.mjs';
import { quota, record, recordtabs, recordcompress, recordmp4, recordsoft, recordold, appcodec, recordbehind, closedplan } from './scenarios/recording.mjs';
import { setupClarity, welcome, accounts, expired, forcedhttps, playlistonly, filmlist, settings, update, removeaccount, m3u, sync, accountform, stalker, accountnow, xtreamoffer, playlistfile, plainpanel, paste, resettabs, clearfields, perfplaylist } from './scenarios/accounts.mjs';
import { programmes, reminders, guidekeep, guidefavs, guidenames, guideclick, programmekeys, searchlimit, phoneguide, upcoming, gotochannel, nowlogo, headline } from './scenarios/guide.mjs';
import { catalogUi, channelorder, lengthfilter, home, restore, cancel, timeout, search, keys, listerror, refresh, restorenav, picks, categories, chosengroup, homecountry, episodenames, filmdetails, favorder, countryfilter, tilekeys, routes, filterfolds, filmfacts, remoteimages, starquiet } from './scenarios/browse.mjs';
import { pickers, touchcaret, touchsizes, topmenu, scrollbars, a11y, noleak, perf, pseudo, startup, soak, phone, nowbarfit, arrowmiddle, idlelight, phonestar, pickertouch, pickerkeyboard, phonescroll, menutap, focusrings, polish, handoff, onerow, appnotice } from './scenarios/ui.mjs';
import { iosapp, remote, remotescrub, appback, appturn, appcast, appplayer, androidplayer } from './scenarios/apps.mjs';

const SCENARIOS = { buffering, livebuffering, filmbuffering, emptyfile, tsasmp4, refusedfile, badgateway, livebadgateway, channelrefused, noanswer, longfilm, catalogUi, setupClarity, welcome, fullscreenControl, blockedplay, clickpause, pickers, touchcaret, touchsizes, screenbutton, topmenu, scrollbars, channelorder, lengthfilter, nowlogo, channels, home, resumemkv, restore, programmes, catchup, seek, death, cancel, timeout, search, paste, keys, switching, resume, connections, livezap, livequiet, reconnect, accounts, listerror, expired, forcedhttps, playlistonly, filmlist, a11y, subtitles, audio, wasmaudio, settings,
  lastchannel, nextepisode, continuewatching, reminders, update, seeklag, cuesretry, quota, catchupfreeze, catchupfull, twotabs, switchstop, resettabs,
  refresh, restorenav, guidekeep, removeaccount, m3u, relinker, streamheaders, useragent, redirectaway, dash, quality, sync, holes, picks, flakyserver, accountform, stalker, record, recordtabs, recordcompress, recordmp4, recordsoft, softplay, recordold, appcodec, guidefavs, guidenames, categories, chosengroup, clearfields, homecountry, noleak, perf, pseudo, startup, soak, phone, headline, accountnow, onerow, nowbarfit, subsize, arrowmiddle, idlelight, iossubs, starquiet, phonestar, pickertouch, pickerkeyboard, phonescroll, menutap, wakelock, livecut, livefile, episodenames, gotochannel, filmdetails, favorder, countryfilter, tilekeys, routes, programmekeys, searchlimit, filterfolds, focusrings, xtreamoffer, guideclick, filmaddress, filmfacts, playlistfile, perflive, perfplaylist, remoteimages, phoneguide, handoff, closedplan, secondpicture, liverewind, upcoming,
  polish, appnotice, iosapp,
  remote, remotescrub, appback, appturn, appcast, appplayer, androidplayer,
  // Last, as every new one is: the parts of a CI run are the list's every nth, and one put first moved them all.
  plainpanel, recordbehind, softslow };

// The mock's whole-list answers stall for these, longer than the request limit.
const SLOW_LIST_MS = { cancel: 60000, timeout: 60000 };
// The media is sent slowly for these: the seek targets must lie outside the
// buffer, and the download must still be under way when the server is cut.
const THROTTLED = new Set(['longfilm', 'seek', 'death', 'reconnect', 'connections', 'seeklag', 'cuesretry']);

/* -------------------------------------------------------------------- main */

const wanted = process.argv.slice(2).filter((a) => SCENARIOS[a]);
// Scenarios that read what only Chrome's DevTools protocol gives, with why;
// Firefox's run says SKIP for them instead of failing.
const CHROME_ONLY = {
  a11y: 'reads the accessibility tree through Chrome\'s DevTools protocol, which Marionette has no counterpart of',
  focusrings: 'takes a screenshot of a part of the page through Chrome\'s DevTools protocol for every element it focuses',
  iosapp: 'shows the page as the app for the iPhone and the iPad does, with touch emulation throughout, which the Marionette driver does not offer',
  appturn: 'turns the screen through Chrome\'s DevTools protocol, which Marionette has no counterpart of; the Android app\'s engine was turned in its emulator instead',
};
const unknown = process.argv.slice(2).filter((a) => !SCENARIOS[a]);
if (unknown.length) { console.error(`unknown scenario ${unknown.join(' ')}; the choices are ${Object.keys(SCENARIOS).join(' and ')}`); process.exit(1); }

/**
 * One player tab before each scenario, in front. A planned recording that
 * falls due while the test tab is away from the player (a scenario that
 * loads player.css, a reload under way) has background.js open a second
 * player behind it, as it should for a viewer with none open. openPlayer
 * then took the newer tab, out of sight: CI's full run failed menutap with
 * the page not focused, welcome on a tab that went away and record on a
 * plan the other tab had marked missed (1.11.0). The extra tabs are closed
 * and named, so that a scenario that leaves one behind is seen.
 */
// Set by a scenario after which the runner gives the player a new window.

async function oneChromePlayer(name) {
  const list = await (await fetch(`http://127.0.0.1:${DEVTOOLS_PORT}/json/list`)).json();
  const players = list.filter((t) => t.type === 'page' && /^chrome-extension:\/\/[a-p]{32}\/player\.html/.test(t.url));
  if (!players.length) return;
  // The oldest is the one the suite has worked in: /json/list puts the newest first.
  const [keep, ...extra] = players.reverse();
  for (const t of extra) await fetch(`http://127.0.0.1:${DEVTOOLS_PORT}/json/close/${t.id}`);
  // In front every time: CI's Chrome for Testing was found with an
  // about:blank tab in front and the player's page unfocused, one tab or
  // two (menutap, document.hasFocus() false).
  await fetch(`http://127.0.0.1:${DEVTOOLS_PORT}/json/activate/${keep.id}`);
  if (!extra.length) return;
  console.log(`NOTE  before ${name}: ${extra.length} more player tab(s) closed (${extra.map((t) => t.url.replace(/^chrome-extension:\/\/[a-p]+\//, '')).join(', ')})`);
}

await ensureChrome(['--autoplay-policy=no-user-gesture-required', ...(process.env.KEPULI_HEADLESS ? ['--headless=new', '--window-size=1280,800'] : [])]);
let failed = 0;
try {
  // KEPULI_SHARD=2/3 runs every third scenario, from the second: the CI
  // runs the whole suite as parts side by side. Taken in turn and not as
  // thirds of the list, so that the slow scenarios, which stand together
  // in it, are shared out.
  const [part, parts] = (process.env.KEPULI_SHARD || '1/1').split('/').map(Number);
  if (!(part >= 1 && part <= parts)) throw new Error(`KEPULI_SHARD is "${process.env.KEPULI_SHARD}", not a part like 2/3`);
  for (const name of (wanted.length ? wanted : Object.keys(SCENARIOS)).filter((_, i) => i % parts === part - 1)) {
    if (process.env.KEPULI_BROWSER === 'firefox' && CHROME_ONLY[name]) { console.log(`SKIP  ${name}: ${CHROME_ONLY[name]}`); continue; }
    // KEPULI_SKIP names scenarios to leave out of this run (the CI's
    // Firefox job has a short list of ones not yet green there): said,
    // so that a run's log shows what it did not look at.
    if ((process.env.KEPULI_SKIP || '').split(/\s+/).includes(name)) { console.log(`SKIP  ${name}: left out by KEPULI_SKIP`); continue; }
    // A mock server of its own for every scenario, one of them kills it —
    // sending slowly, so that the file is not on the browser's side whole
    // before the scenario begins (see KEPULI_MOCK_THROTTLE in the server).
    process.env.KEPULI_MOCK_THROTTLE = THROTTLED.has(name) ? String(THROTTLE) : '';
    process.env.KEPULI_MOCK_SLOW_LIST = String(SLOW_LIST_MS[name] || '');
    process.env.KEPULI_MOCK_HOLE = name === 'holes' ? '0.35-0.5' : '';
    const server = await startMockServer(MOCK_PORT);
    const requests = [];
    server.on('request', (req) => requests.push(req.url));
    if (DEVTOOLS_PORT) await oneChromePlayer(name);
    const target = await openPlayer();
    const page = session(target.webSocketDebuggerUrl);
    // The page behaves as focused whatever tab headless Chrome holds in
    // front: focus and blur, which the menus close on, need it.
    if (DEVTOOLS_PORT) await page.call('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {});
    try {
      await freshPlayer(target, page);
      const { ok, detail } = await SCENARIOS[name](page, { server, requests, target });
      console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${detail}`);
      if (!ok) failed++;
    } catch (err) {
      // As arguments: a message with a % in it is not a format.
      console.log('FAIL  %s: %s', name, err.message);
      if (process.env.KEPULI_DEBUG) console.log(JSON.stringify({ connections: connectionStats(), requests: requests.filter((r) => !/player_api|\/img\//.test(r)).slice(-15) }));
      failed++;
    } finally {
      // After the reminders scenario nothing went full screen again in
      // the CI's Chrome: remote and remotescrub failed in every full run,
      // a hundred scenarios later, and passed alone and on a laptop. A
      // run on demand that repeated remote after each scenario found
      // which one. What it leaves is the window's, and is not known: the
      // browser's question about notifications is not it (answered for
      // the page, with no, remote still failed), and closing the tab did
      // not help. A new window for the player and the old one closed
      // did, so that is what a scenario asks for with newWindowAfter.
      if (runner.newWindowAfter && DEVTOOLS_PORT) {
        runner.newWindowAfter = false;
        const { windowId } = await page.call('Browser.getWindowForTarget').catch(() => ({}));
        await page.call('Target.createTarget', { url: bare(target.url).split('?')[0], newWindow: true }).catch(() => {});
        await sleep(500);
        const all = await (await fetch(`http://127.0.0.1:${DEVTOOLS_PORT}/json/list`)).json().catch(() => []);
        for (const other of all.filter((t) => t.type === 'page')) {
          const tab = session(other.webSocketDebuggerUrl);
          const where = await tab.call('Browser.getWindowForTarget').catch(() => ({}));
          tab.close();
          if (windowId !== undefined && where.windowId === windowId) await fetch(`http://127.0.0.1:${DEVTOOLS_PORT}/json/close/${other.id}`).catch(() => {});
        }
        await sleep(500);
      }
      page.close();
      if (server.listening) { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); }
    }
  }
} finally {
  setTimeout(() => process.exit(failed ? 1 : 0), 200);
}
