# Transcribe Studio

A small, self-contained tool for learning solos by ear: slow a recording down without changing its pitch,
loop the hard bits, mark the sections of the tune and play them back in your own order. It shares the
1959 LP-sleeve look of Tenor Sax Studio (same fonts, colours and square sleeve), so it can later join that
app as a third mode.

**Your audio file is never changed.** The app only reads it. Everything you set up (sections, loop,
play list, speed, pitch, stored drafts) is kept separately: automatically in this browser, and in a small `.sax.json`
"choices" file that you can save next to the song.

## Opening it

Double-click `index.html` (Chrome, Edge, Firefox or Safari). It works straight from the folder (file://),
needs no internet connection and no installation. Then click **Open audio…** or drag an MP3 or WAV file
onto the window.

**To record yourself** (Record myself) the browser has to allow the microphone, and browsers only do that
for a web address, not a file. So for recording, open it like this instead (once Python is installed):

1. Open a terminal (Mac: Terminal; Windows: Command Prompt) in the `transcribe-app` folder.
2. Run `python -m http.server 8000` (on a Mac it may be `python3 -m http.server 8000`) and leave it running.
3. In Chrome go to **http://localhost:8000** and allow the microphone when asked.

Everything else works either way. Note that the browser keeps your saved choices and takes per address,
so the file:// copy and the localhost copy each have their own; use Save choices / Load choices to move them.

## What's on screen

- **Left panel**
  - **Song**: Open audio…, Save choices, Load choices…, and a line telling you what's been saved or restored.
  - **Sections** (also your play list): one numbered row per section, e.g. *1: Head*, *2: Bridge*. Make
    them with **+ From loop** (keeps the current A–B loop) or **Make section**, or press **M** while it
    plays: the first press marks a start, each further press closes that section and starts the next.
    Sections may overlap. Each row shows its number, a name box (type to rename), its start–end times and
    a mini picture of the whole song with the section shaded, so you can see where it sits.
    - **Click a row** to load it as the A–B loop (it is lit teal). If it has a stored draft (♪), the
      Draft notes panel opens showing it.
    - **Reorder** by dragging the ⋮⋮ grip, or with the ↑ ↓ buttons. **⧉** duplicates a row (just below,
      draft included); **×** deletes it after asking.
    - **Tick** a row to include it in the play list; the **×1 … ×8** box sets how many times it plays.
    - **▶ Play list** plays the ticked rows top to bottom at the current speed and pitch, with the GAP
      setting between items (and between repeats). Tick *Loop whole list* to go round again. The row
      playing now is lit red. Gaps are timed on the audio clock (accurate to well under 5 ms).
- **Transport** (black strip): back to start, play/pause, playhead time and length (m:ss.t), what's
  playing (e.g. *Loop A–B · 70%*, *Bridge (2/3)*), and **Note**: the note sounding at the playhead with
  how many cents sharp or flat it is. It works best on a single line (a sax or trumpet solo); in a full
  band mix it may show the loudest note or nothing.
- **Speed**: 25%–150% with quick buttons for 50 / 70 / 85 / 100%. The pitch stays where it is.
- **Pitch**: semitones (−12 to +12) and cents (−50 to +50), e.g. to match a record that's a little sharp,
  or to move a tune into a friendlier key. **Notes as**: name the notes as they sound (*Concert*) or as
  written for tenor sax (*Tenor (written)*, a major 9th higher).
- **Loop**: **[ Set A** / **Set B ]** at the playhead, or just drag across the zoomed waveform. Nudge either
  edge with ◀ ▶ by the **Step** chosen beside them (0.01 s, 0.1 s, 0.5 s, 1 beat or 1 bar; beat and bar use the tempo
  from ♪ Draft notes and are greyed out until there is one; Shift-click for a fine 0.01 s), or drag a loop edge to resize it (edges stay at least 50 ms
  apart). Drag inside the loop to slide it, keeping its length. **↶** undoes the last loop change
  (up to 20 steps, drags included); Ctrl + Z is kept for throwing away your newest take. **Gap** adds a short silence
  before each repeat (also between playlist repeats). **Make section** turns the loop into a named section.
- **Waveforms**: the top strip is the whole song (click or drag to move around; the box shows what the
  zoomed view covers; you can also resize or slide a loop there). The big view below is zoomable (slider, − / +, *Fit loop*, or the mouse wheel;
  Shift + wheel scrolls). Click to move the playhead, drag to set a loop, drag a loop edge to resize, drag inside the loop to slide it, drag a coloured section flag to
  move that section's start, double-click a flag to rename it. *Follow playhead* keeps the playhead in view.

## Help, hints and the quick tour

- **? Help** (bottom left) opens a short instruction sheet: getting started, loops, sections and the play list,
  Record myself and takes, Draft notes, and the shortcut keys. It scrolls inside; Esc closes it.
- Tick **Hints** to see what any button or control does as soon as you hover over it (remembered in this browser).
- The first time you open the app it offers a six-step **Quick tour**; it's always available again from ? Help.

## Keyboard shortcuts

| Key | Does |
|---|---|
| Space | Play / pause |
| Home | Back to the start (or the loop start when looping) |
| ← / → | Playhead back / on 1 s (Shift: 5 s) |
| [ / ] | Set loop start (A) / end (B) at the playhead |
| L | Loop on / off |
| Alt + ← / → | Move the loop start (A) earlier / later by the Step (Shift too: fine 0.01 s) |
| Ctrl + ← / → | Move the loop end (B) earlier / later by the Step (Shift too: fine 0.01 s) |
| ↑ / ↓ | Speed up / down 5% |
| M | Mark sections as it plays (start, then each press ends one and starts the next) |
| 1 – 9 | Loop section 1 – 9 |
| P | Play the list (ticked sections) |
| R | Record yourself playing the selected section (R again stops) |
| Ctrl + Z (⌘ + Z on Mac) | Throw away your newest take; a ‘Take removed’ note with Undo shows for about 6 s. While recording, cancels the take |
| Z / X | Zoom out / in |
| Ctrl + S | Save choices |
| N | Draft notes (open, or re-run) |
| Esc | Close Draft notes |
| ? | Shortcuts pop-up |

Shortcuts are ignored while you're typing in a box (e.g. naming a section).

## Record myself (compare your playing with the record)

Click a section in the list, then **● Record myself** (or **R**). Your take is recorded from the
microphone with the browser's "voice call" processing switched off (no echo cancelling, automatic gain or
noise suppression), so it sounds like your horn, not a phone call.

- **Count-in**: four clicks first, at the section's tempo (from its Draft notes, otherwise 100 BPM) and the
  current speed. **Guide**: plays the original section quietly while you record, to play along with. Use
  headphones, or the guide ends up in your take.
- **Input**: *auto* records whichever side has your signal. A mic on input 2 of a Focusrite Scarlett 2i2
  (e.g. a Rode NT1) arrives on the right channel only, and auto picks that. Choose **In 1 (L)**, **In 2 (R)**
  or **Both** to force it.
- It stops by itself at the end of the section (or press R / the button). The recording is lined up so
  the start of the section is at the moment the original's section starts.
- **Your take becomes a row in the Sections list**, in red with a 🎤, just below the section it was
  recorded against (named e.g. *Run – my take 1*). It works like any other row: rename, tick, repeats
  (×1…), drag, ↑ ↓, duplicate, delete, and Draft notes. When its row plays (clicked and looped, or in
  **▶ Play list**) you hear your take instead of the record, at the current speed. So for "original, then
  me", tick both rows: the list plays them one after the other with the Gap setting between.
- **Timing** ◀ ▶ moves your take 10 ms earlier or later (Shift: 100 ms) if it sounds out of step;
  **Line up** does it automatically by matching where the notes start in the take and the original.
- **Your take's lane, under the song.** The detailed waveform has a second lane beneath it (red) showing
  your take of the selected section (the take you clicked, or the newest take of the section you clicked,
  or of the section under the playhead), at exactly the same time and zoom, so the notes line up by eye.
  Its label says which take it is (*My take 1 · Run*) and any Timing change; Timing ◀ ▶ and Line up move
  it straight away. Click in the song lane to hear the record from there; click in your lane to hear your
  take from there. The playhead runs through both. With no take, the lane shrinks to a one-line hint.
  - **M** (left of each lane) mutes that lane: the record, or your take. It works while playing.
  - **Both** (left of your lane) plays the record and your take together, lined up, at the current speed
    (the record also at the current pitch; your take at the pitch you played it). It works for the
    section loop, for your take's row, and in the list. With M you can then hear the record only, your
    take only, or both. Switch Both off and every row plays on its own again, exactly as before.
- **Draft notes on a take**: click the take's row with Draft notes open (or press N). If the original
  section has a draft, your take is written on the same beat grid and **notes that differ from the
  original (wrong pitch, or starting at a different place) are shown in orange**, with a count. Click the
  original's row to flip back to its draft.
- **Where takes are kept**: each take is its own recording; the song file is never touched. Takes are kept
  in this browser (IndexedDB, which has room for audio; the localStorage autosave only holds a few MB of
  text), so they come back when you reopen the song. **Save** downloads the selected take as a .wav named
  `<song>.<section>.take1.wav`; keep it next to the song. The .sax.json lists your takes by file name
  (with their timing and drafts) but doesn't contain the audio. On another computer, or after clearing the
  browser, load the .sax.json: take rows whose audio isn't there are shown faded; **Load…** the .wav and
  it goes back into its row (a .wav or .webm with another name becomes a new take of the selected section).

## The choices ("sidecar") file

**Save choices** downloads `<song file name>.sax.json`, e.g. `Blue Train.mp3.sax.json`. Keep it next to
the song. **Load choices…** (or drag the .json onto the window) brings it all back. It's plain text JSON:

```json
{
  "app": "Transcribe Studio", "version": 2,
  "audio": { "name": "test-sax.wav", "duration": 17, "sampleRate": 48000, "channels": 2 },
  "speed": 0.7, "semitones": -2, "cents": 15, "noteNames": "tenor",
  "loop": { "a": 8.25, "b": 9.75, "on": true }, "gap": 1,
  "sections": [
    { "id": "s1", "name": "Head", "start": 0, "end": 4, "inList": true, "repeats": 1 },
    { "id": "s2", "name": "Bridge", "start": 4, "end": 9.5, "inList": true, "repeats": 3,
      "draft": { "bpm": 120, "notes": [[0, 2, 66, 4.02, 4.51], "…"], "made": "2026-11-20T18:30:00.000Z" } },
    { "id": "s3", "name": "Bridge – my take 1", "start": 4, "end": 9.5, "inList": true, "repeats": 1,
      "take": { "file": "Blue Train.Bridge.take1.wav", "of": "s2", "off": 0.3, "nudge": -0.02, "rs": 0.85,
                "sr": 48000, "dur": 7.2, "key": "kmwq…", "n": 1, "input": "input 2 (right)", "made": "2026-11-21T13:00:00.000Z" } }
  ],
  "selected": "s2",
  "playlistRepeat": true, "savedAt": "2026-11-20T18:40:00.000Z"
}
```

For a take, `off` is where the section starts in the take's own recording (seconds), `nudge` your Timing
adjustment, and `rs` the speed it was recorded at (a take recorded at 85% plays correctly at any speed).
Times are seconds from the start of the original recording, so they stay right at any speed. The audio
name and length are there as a check: if you load choices saved for a different file (or a different
edit of it), the app still loads them but warns you to check the sections line up.
Older version 1 files (markers + a separate playlist) still load: each marker becomes a section running
to the next one, ticked and repeated as it was in the old playlist.

Your choices are also saved automatically in this browser (localStorage), matched by file name and
length, so opening the same song again brings them back. Clearing the browser's site data clears these;
the .sax.json file is your permanent copy.

## How the slow-down works (and why)

Speed and pitch are worked out on a copy of the audio in the background (about 1.5–2 seconds for a
4-minute song on a typical laptop; the transport strip shows *Preparing… nn%*), then playback
switches over at the same place. Recent settings are kept, so going back to a speed you've used is instant.

- **Time-stretch: WSOLA** (waveform-similarity overlap-add). The audio is cut into overlapping 46 ms
  slices; each slice is taken from near its proper place at the exact offset (within ±12 ms) where its
  waveform best lines up with the one before, so whole cycles of the note are joined up in step. On a
  single line such as a sax or trumpet this keeps the tone, breath and vibrato clean, without the
  "phasey", smeared sound a plain phase vocoder gives, and without the warble of the quick real-time
  granular stretchers. At very slow speeds (25–40%) fast runs can sound slightly "stepped"; that's the
  nature of slowing a recording four-fold.
- **Pitch: resampling.** The audio is stretched by the pitch ratio as well, then resampled with an
  anti-aliased windowed-sinc filter, so the speed is unchanged and the new pitch is exact.
- Measured on the test clip: notes stay within 1 cent at 50% and 25%, and a ±2 semitone shift lands within
  1 cent of ±200.

## Draft notes (rough transcription)

**♪ Draft notes** (above the close-up wave, or press N) writes a rough stave of the A–B loop. With no
loop it uses the section under the playhead, or failing that the next 20 seconds. It is labelled
"Rough draft — check by ear" for a reason: it is a starting point to correct by ear, not a finished
transcription.

- It listens to the **original** audio (not the slowed copy), so the speed and pitch settings don't change
  the result.
- Pitch: the YIN single-note detector every 10 ms. Notes start where the sound gets suddenly louder
  (a tongued attack) or the pitch moves and stays put; short or quiet blips are dropped.
- Tempo: guessed from the note starts and put in the **BPM** box. Type your own, or tap it with **Tap**
  (4 taps or more); **Detect** goes back to the guess.
- **Quantise**: **Auto** (default) uses 8ths, and 16ths only where a note clearly falls on one; or force 8ths,
  triplet 8ths or 16ths. **Min note**: Auto is 70 ms (less at fast tempos); scoops and slides into a note are
  joined to it rather than written as extra notes.
- **Bar lines**: the tempo and beat are fitted to all the note starts. Beat 1 is taken from the loop start
  (set A at, or just before, a bar line) or, without a loop, from where the strong, long notes fall. If it's
  wrong, **Bar ◀ / ▶** moves the bar lines a beat at a time.
- **Show** follows **Notes as**. Draft notes opens in **Tenor B♭ (written)**: what a tenor player reads, a
  major 9th above the sound, so the line sits on the treble stave. For concert pitch pick **Concert, treble
  8vb** (treble clef with a small 8 under it: sounds an octave lower than written) or **Concert, bass clef**.
  The label beside it always says which pitch is shown.
- **Key** is the concert key; written for tenor it moves up a tone (concert E♭ is written in F). Default none:
  accidentals written in, but sharps or flats chosen to fit the key the notes suggest (shown in the label).
  **Guess** draws that key's signature. Notes held over a bar line are tied (split into two half-ties at a line end);
  silences become rests.
- **▶ Play notes** plays the draft itself, not the recording, on a sax-like synth at concert (sounding) pitch,
  lighting each note as it plays; **■ Stop** (or Space, or ▶) stops it. **As heard** (the default) plays
  each note exactly when it started and stopped in the recording, so the held notes and phrasing match;
  **In time** plays the rhythm as drawn, on the beat. Both follow the **Speed** setting like the recording
  (the label says e.g. "102 BPM (120 at 85%)"); the BPM box is always the original recording's tempo.
- **½×** / **2×** halve or double the BPM and re-run, for when the tempo was heard at half or double time.
- A note lasts until it is released: a slow fade or a breathy end on a held note keeps it going, the room's
  echo after a release doesn't, and a real silence stays a rest (only short articulation gaps are joined). A
  detached note let go early, with silence to the next beat, is written to the end of its beat (a short E
  then a rest becomes a crotchet, as a transcriber would write it); a genuine quaver plus quaver rest on a beat
  can come out as a crotchet too.
- Click a note to move the playhead there; while playing, the current note is lit in red.
- **Copy as text** copies a bar-by-bar list ("Bar 1: E5 quarter, G5 8th, …") to paste anywhere.

Measured on a made-up legato sax phrase at 120 BPM (23 notes over 6 bars, with tongued repeats, a held
note with vibrato, rests and a dotted rhythm): tempo 120, 23/23 pitches right, 23/23 starts and lengths
right at 8ths, in under a second. The same phrase in the low register (concert B♭2–B♭3), and a version where the long notes fade 14 dB and get
breathy in a more echoey room, also scored 23/23 for pitch and rhythm with every rest kept, at 100% and 85%
speed; real note starts and ends were found within 10 ms.

On a real solo tenor recording (B.B. King, "The Thrill Is Gone", 86 BPM, a 3-bar phrase with 16ths, a tie and
scoops) it matched a published transcription note for note: 17/17 pitches, spellings, starts and lengths, with
the bar lines in place.

**Drafts kept with sections.** When Draft notes works out a passage that is one of your sections (the
selected row, or a loop exactly matching one), the result is kept with that section (♪ on its row) in the
autosave and the .sax.json. Clicking the row later shows the stored draft straight away; **Re-run** works
it out afresh and replaces it. Very short, much quieter blips (a breath or the edge of a scoop) are left out.

## Limits

- Very long files (an hour-long concert) take more memory and a little longer to prepare at a new speed.
- The note readout and Draft notes are single-note detectors: good on a solo line, unreliable on chords,
  a full band mix or a sax with loud piano or drums under it.
- Draft notes assumes 4/4. Beat 1 comes from the loop start: a loop starting a beat or more away from a bar line,
  or right on the first note of a pick-up, can put the bar lines a beat or two out (use Bar ◀ / ▶).
  Swing 8ths come out as straight 8ths or as triplets; ghost notes, fast runs (16ths at a fast tempo),
  slurred repeats of the same note, grace notes and growls are often missed or merged. The tempo guess can
  be half or double: type or tap the BPM if it reads oddly. Bends and scoops are rounded to the nearest
  note. It does not do articulations, dynamics or chord symbols.
- The original file is never written to; the browser can't save the .sax.json into the song's folder for
  you, so it lands in Downloads: move it next to the song.

## Files

`index.html`, `style.css`, `app.js` (the app), `stretch.js` (time-stretch and pitch-shift), `draft.js`
(Draft notes), `takes.js` (Record myself), `lib/vexflow.js` (music engraving),
`fonts.css` (embedded fonts), `cover-sax-duotone.jpg`, `CREDITS.md`, `licences/`.
