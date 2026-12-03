# Tenor Sax Studio – scales, patterns, chords, progressions and grooves

Open **index.html** in Chrome, Edge, Safari or Firefox – double-click it, no server or internet needed.
(Everything, including the sax recordings, is bundled in this folder.)

If you'd rather serve it (e.g. to open on an iPad on the same Wi-Fi):
    cd sax-app && python3 -m http.server 8000      then visit http://localhost:8000

## Look
The window is framed as a jazz LP cover of about 1959. An exactly square sleeve sits on the right of a dark
nightclub board (its side is the smaller of the space's width and height, so it stays 1:1 at every window
size). The whole sleeve is one cream card-stock cover with a faint grain, divided by thin black rules:

- a top strip with the boxed catalogue number NS–7101, a spaced STEREO, the sound status, and a black
  NIGHTSIDE box reading "Jazz Learning Records" (Nightside is fictitious);
- a full-bleed teal-and-black duotone photo band, edge to edge from under the top strip down to the
  rule above Tempo, of a tenor player in profile (cover-sax-duotone.jpg, an original generated image,
  not a real musician). Over it sit the title TENOR over SAX in huge condensed light-teal capitals
  (#6FC9D2) with a print grain, a red slanted "studio!" overlapping SAX, and, on the right, the key
  wheel straight on the photo with slightly see-through segments (see below);
- three slim control rows: Tempo, Rhythm, Repeat and Direction; Count-in, Tap tempo, the Metronome and
  Accent off-beats; then the teal Play button (its label follows the mode: Play scale, Play pattern,
  Play chord, Play progression, and Stop while playing; Space does the same) with the Loop controls and
  "? How to loop tricky notes";
- the stave printed straight on the cover, scaled to fit the space, with a one-line caption;
- the keyboard along the foot, with the written and concert names and frequency on a small line above it.

The whole studio fits the window with no page scrolling.

Rhythm (with Swing and Accent off-beats), Repeat (Off / Whole exercise / Continuous) and Direction
(Forward / Reverse / Back & forth, plus Finish on root) sit in the control rows under the title as
small white dropdowns, reading "Rhythm: …", "Repeat: Off ▾" and "Direction:
Forward ▾" (click a chip to choose). Beside Play, just above the notes, is the Loop row (Set loop
start, Set loop end, Clear loop) with a small "? How to loop tricky notes" link that opens a short guide
(Shift-click the first note then the last, play, and slow the tempo for the low B♭–C and the top palm-key
notes). They show in Scales & Patterns mode once a key is chosen. Hover over any control for a one-line
explanation of what it does.

In Scales & Patterns mode a key wheel in soft rainbow pastels sits at the top right of the cover, over the photo. The outer ring holds the twelve major keys and the inner ring their
relative minors; click a segment to practise in that key (outer = major, inner = minor). It and the Key menu
in the side panel always agree. The chosen key is outlined and its family is coloured with Roman numerals
(I, IV, V and ii, iii, vi for a major key; i, iv, v and III, VI, VII for a minor key), shown in stronger pastels;
the rest fade back. Enharmonic spellings show as small second names (F♯/G♭, D♯m/E♭m…); click a lit
segment again to swap the spelling where both keys exist. "Fifths" (circle of fifths) puts C at the top with a sharp
added each step clockwise and a flat each step anticlockwise; "Chromatic" goes up a semitone at a time.
The choice is remembered.
The caption under the score names the written key, its concert key, the pattern and rhythm.

The left panel is a menu. The three mode tabs (Scales & Patterns, Chords, Progressions) open their own
settings directly underneath (key and pattern; chord root, quality and inversion; progression, key,
comping, sax part and bars). Below them are one-line sections that open on a click and show their
current setting when closed: Drums, Metronome sound, Sound & stave (volume, tone, note names, stave view,
altissimo), Keyboard help (computer keys and MIDI), and Credits. One thing is open at a time, so the panel never needs a
scrollbar; clicking a mode tab again brings its settings back. The cream "Panel" tab on the sleeve's
left edge hides or shows the whole panel, and the choice is remembered; on windows narrower than 1100px
it starts hidden. With the panel hidden, the sleeve, stave and keyboard widen to use the space. Every former green is the same teal, with a very light print grain on
filled teal buttons and the teal title.

## Sound on/off
Browsers only allow sound after you click or press a key on the page. Until then a banner says
"Click anywhere or press any key to enable sound", and the indicator at the top right shows
🔇 Sound: off. Any click or key turns it on (🔊 Sound: on). Clicking the indicator also plays a short
test tone. If something goes wrong while loading, a red bar at the top shows the error message.

## Modes
A Mode switch in the left-hand column chooses **Scales & Patterns**, **Chords** or **Progressions**.
Tempo, count-in, the metronome and the drums sit in the band above the stave and work in every mode;
loop and rhythm controls appear there once a scale is chosen.

## What it does
- Plays real tenor saxophone recordings across the full range: written B♭3–F♯6 (sounds A♭2–E5),
  plus an Altissimo switch up to written C7 (sounds B♭5).
- Shows the note on a stave (VexFlow): written pitch in treble clef, or concert pitch on a grand stave.
- Written and concert note names, frequency, register (lower / octave key / palm keys / altissimo).
- Flats or sharps spelling; three tones: Mellow, Full and Vibrato; volume control.
- Hold a key (mouse, touch, computer key or MIDI) to sustain; release to stop. Slide across keys for a glissando.
- Computer keys: A W S E D F T G Y H U J K O L P ; ' play chromatically from written C4;
  Z / X change octave; ← / → step a semitone; R replays the current note.
- Space = Play / Stop (same as the Play button). It starts from the beginning of the exercise, or the
  loop start if a loop is set, after a metronome count-in (Off / 1 bar / 2 bars, default 1 bar) with a
  big 4-3-2-1 countdown. Pressing Space again stops at once. In single-note mode Space plays the chromatic range.
- Web MIDI input (Chrome/Edge) – choose whether your controller sends written or concert pitch.

## Scales
- **Scale** menu (top of Scales & Patterns, above Key), grouped: *Major & modes* (major, Dorian, Mixolydian), *Minor* (natural, harmonic, melodic), *Blues & pentatonic* (minor blues, major blues, major pentatonic, minor pentatonic), *Symmetric* (whole tone, diminished H–W / W–H, chromatic), plus Single note. Changing the scale keeps the root where it can; the Key menu then lists only that scale's keys.
- Spelling: Dorian and Mixolydian are spelt from their parent major (D Dorian = C major notes; B♭ Dorian uses A♭ major); blues and pentatonics from the major/minor key; whole tone uses one letter per note with a single skipped letter (C D E F♯ G♯ A♯, D♭ E♭ F G A B). Dorian, minor blues and minor pentatonic sit on the wheel's minor ring; Mixolydian, major blues and major pentatonic on the major ring. Dorian/Mixolydian light their parent key's family on the wheel; whole tone, diminished and chromatic have no key signature (open key).
- 5- and 6-note scales: patterns built from chords (arpeggios, triads, sevenths and the arpeggio grooves) are greyed out for them, because they need 7-note scales; thirds, fourths and the step patterns still work.
- Key menu: all 12 major and 12 minor keys (written), with both F♯/G♭ major and D♯/E♭ minor listed.
  Each option also shows its key signature and the concert key (written key down a major 9th).
- Minor keys: natural, harmonic or melodic (jazz melodic minor: same up and down).
- The scale is drawn across the whole tenor range (plus altissimo if switched on), from the lowest
  available scale note to the highest and, optionally, back down: two systems on a laptop, more on a phone.
- Written view: treble clef with the written key signature. Concert view: grand stave in the concert key.
- Play button with tempo slider; the current note is highlighted on the stave and keyboard.
  Click any stave note or keyboard key to hear it. Choose "Single note (no key)" for the note explorer.

## Chromatic
- The key menu has a "Chromatic" group: all 12 written start notes. The exercise runs the full range
  from the start note up to the top, down to the bottom and back up to the start note.
- Spelling: Auto (sharps going up, flats coming down) or all sharps / all flats.
- Works with every rhythm, loop, Continuous and Back & forth. "In thirds" on a chromatic scale means
  minor thirds (a "third" counted along a chromatic line would only be a whole tone), spelled as real
  minor thirds (C–E♭, C♯–E, …). Chord-based patterns (arpeggios, triads, 7ths, enclosures…) are greyed out for chromatic.

## Musical patterns (style sections)
The Pattern menu is grouped by style. Every pattern is transposed to the chosen key/scale, runs up through the
range and back down (mirrored), works with rhythms, loops and Continuous, and is notated with the right
durations and beaming. Choosing a pattern sets a matching rhythm (when Rhythm is "Auto") and drum style;
you can change either afterwards.
- **Basics**: straight scale, thirds.
- **Bebop**: 1-2-3-5 ("digital"), 1-2-3-4 groups, enclosures (above–below–target, in triplets), bebop
  8-note scale runs (added passing note).
- **Swing / Standard**: 1-3-5-3 arpeggios, triads up the scale, 7th arpeggios, broken fourths.
- **Blues**: blues scale, blues lick, minor-pentatonic fours, minor and major pentatonic with blue-note
  grace notes (crushed just before the beat).
- **Bossa Nova**: scale and arpeggio figures and thirds in bossa / Charleston rhythms.
- **Latin**: tresillo triads (samba), montuno 1-3-2-4, Afro-Cuban 6/8 arpeggio figure.
- **Ballad**: arpeggiated 7ths in crotchet triplets, long notes, thirds (brushes).
- **Funk**: pentatonic 16th figures, digital patterns in semiquavers.

## Diminished, thirds and loops
- Diminished: 12 roots, half-whole or whole-half, written in an open key with accidentals
  (e.g. C half-whole: C D♭ E♭ E F♯ G A B♭; C whole-half: C D E♭ F G♭ A♭ A B).
- Pattern: Straight or In thirds (1-3, 2-4, 3-5 … up; 8-6, 7-5 … down), quavers beamed in pairs.
- Every exercise goes from the lowest note on the horn to the highest, back down to the bottom,
  then up to the nearest root and finishes there (B♭ scales simply finish on low B♭).
  No pitch is ever played twice in a row: the top note sounds once, and in thirds the descent starts
  a step below the top (…6-8, 7-5, 6-4 …).
- Loops: Shift-click the first note (or press Set loop start and click it), then simply click the last
  note – the app asks for it automatically. Esc cancels (and puts back any previous loop); if the end is before the start they are swapped.
  Set loop end changes just the end. Clear loop removes it.
- Repeat: Off / Whole exercise / Continuous.
  - Whole exercise repeats the full exercise (including the climb back to the root).
  - Continuous turns the exercise into one seamless cycle: up from the lowest note to the top and back
    down, with no "end on root" tail, so the last note steps straight into the first. Straight scales come
    down to the note above the lowest and wrap to the lowest; thirds come down to 4-2 and wrap into 1-3,
    so the pairs and quaver rhythm stay even. The stave shows one cycle between repeat signs, labelled
    "Continuous loop · N notes". With "Finish on root when stopped" ticked (default), the first Stop/Space
    carries on to the next root and stops there; a second press stops immediately.
  - A Shift-click section loop still works in any mode and takes priority. Tempo can change while playing
    (it takes effect on the next beat).
- Direction: Forward / Reverse / Back & forth. Reverse runs the section (or exercise) backwards;
  Back & forth goes up and down without playing the turnaround notes twice (e.g. a C half-whole loop
  E♭ E F♯ G A B♭ A G F♯ E | E♭ E …). It works with section loops, Whole exercise and Continuous; with
  Repeat Off it plays one there-and-back pass.

## Rhythm exercises
- Rhythm menu: Auto (crotchets for straight scales, quavers for thirds), crotchets, quavers, swing quavers
  (swing slider 50–75 %, default 66 % = triplet swing), quaver triplets, semiquavers, dotted quaver +
  semiquaver, quaver + 2 semiquavers, 2 semiquavers + quaver, and each note twice (repeated quavers).
- Works with straight scales and thirds; the "no pitch twice in a row" rule applies to the scale itself, so only
  "each note twice" repeats notes on purpose.
- Notation: 4/4, proper durations, beaming by beat, triplet brackets, dots, a "Swing" marking, rests to
  fill the last bar. Accent off-beats adds accent marks and plays the off-beats louder (velocity).
  Two systems where they fit; denser rhythms use more lines.

## Metronome and timing
- Metronome bar (always visible): click while playing (separate from the count-in), 2 & 4 only (jazz),
  click volume, a beat light (red on beat 1), Tap tempo (average of the last taps) and "▶ Metronome only".
- Everything – notes, clicks, count-in, loop wraps and tempo changes – is scheduled from one beat clock on the
  audio hardware clock with 100 ms look-ahead; the stave, keyboard and beat light follow via Tone.Draw.
  Live playing (keys, mouse, MIDI) bypasses the look-ahead so it responds immediately.
- Each recording's real starting point (which varied by up to 100 ms between notes) is measured and trimmed
  so every note has the same 10 ms lead-in, which is played early so the note lands on the beat.
- Self-test (developer console): `await __sax.timingTest({tempo: 120})` renders the current exercise offline and
  reports note and click errors against the beat grid in ms (also `tempo2`/`changeBeat` for a tempo change).
  Measured: notes ≤ 0.8 ms (≤ 4 ms on one vibrato sample with a breathy start), clicks ≤ 2 ms at ♩ = 60, 120
  and 200, across loop wraps and tempo changes.

## Chords
- 12 written roots (the menu shows the concert root too) and 19 qualities: major, minor, °, +, sus4, maj7, 7,
  m7, m7♭5, °7, m(maj7), 6, m6, 9, maj9, m9, 7♭9, 7♯9, 13. Inversions: root, 1st, 2nd, 3rd (3rd only for
  chords with a 7th/6th).
- The chord is drawn stacked on the stave with its symbol (slash bass for inversions, e.g. C7/E), spelled
  correctly (C°7 = C E♭ G♭ B𝄫, F♯+ = F♯ A♯ C𝄪). Written/Concert view applies (concert = grand stave).
- Play: a piano block chord (real Salamander Grand Piano samples), then optionally the chord arpeggiated
  on sax (up and down). Repeat loops it. Click the chord on the stave to hear it.

## Chord progressions
- Presets: ii–V–I major, ii–V–i minor, 12-bar jazz blues, Rhythm changes (A section), I–vi–ii–V,
  Autumn Leaves-style (minor ii–V–I cycle), 12-bar minor blues, and **Custom**: type symbols such as
  `Dm7 G7 | Cmaj7 A7b9` (bars separated by |, two chords in a bar share it) in concert or written pitch.
- Key menu (written, with the concert key). Chord symbols over the bars in the written key for tenor, or
  in concert pitch in Concert view; the current bar is highlighted while playing.
- Piano comping with voice leading (each chord voiced close to the last; rootless voicings for 9ths and
  13ths) plus a bass note: Auto (follows the drum style) / sustained / Charleston / four to the bar / bossa.
- Sax: nothing, guide tones (3rds and 7ths) or chord tones (arpeggios), and "Show suggested scales"
  prints a scale under each chord (Dorian, Mixolydian, altered, …).
- Tempo, count-in, metronome, looping (all or bars from–to) work as in the scales.
- With the jazz waltz drums on, the progression is laid out in 3/4 (one 3/4 bar per 4/4 bar).

## Drums
- Styles: Swing (ride, hi-hat on 2 & 4, feathered kick), Jazz waltz 3/4, Bossa nova, Samba, Afro-Cuban 6/8
  (12/8 bell), Funk, Rock, Ballad brushes, Shuffle, Straight 8ths. Volume slider.
- "Drums while playing" adds them to scales, patterns, chords or progressions; "▶ Drums only" plays the
  groove on its own (with the click if "Click while playing" is on).
- Same beat clock as everything else; swing styles follow the swing slider.
- In Scales and Chords the music stays in 4/4, so the waltz groove is just a 3/4 feel against it
  (Progressions switch to 3/4 bars).

## Timing of drums + piano + sax together
`await __sax.scoreTest({tempo: 140})` renders the current mode offline (drums, piano, bass, sax and clicks,
each sound on its own output channel) and measures every onset against an independently computed beat
grid. Tested across all 10 drum styles, 7 progressions, chords mode and 4 pattern/drum combinations at
♩ = 60–220, a loop wrap and a 120→180 tempo change: sax ≤ 1.75 ms, piano ≤ 0.5 ms, drums ≤ 1.3 ms,
clicks ≤ 2 ms (all ≤ 2 ms, scheduler error 0).

See CREDITS.md for sample and library licences.

## Title lettering
The stacked TENOR SAX is set in League Gothic (a free revival of Alternate Gothic) and the STEREO strip and small labels in News Cycle (a free revival of News Gothic), after Reid Miles's lettering for Lee Morgan's *The Sidewinder*. Both are SIL OFL fonts embedded in `fonts.css`, so they work offline from file://. "studio!" is upright red Playfair Display Black (no italic, no tilt).

## Start on root note, Play through keys
- **Start on root note** (Count-in row area, Scales & Patterns): begin on the scale's lowest root in the tenor range instead of the lowest playable note. The notes below the root still come on the way down; the stave, section loops, Reverse, Back & forth, Continuous and the note wheel all follow the new order. Saved in this browser.
- **Play through keys: From [n] to [n]** (its own row under Count-in): positions are numbered round the key wheel in its current Order (Fifths: 1 C, 2 G, 3 D …; Chromatic: 1 C, 2 D♭ …). From is the selected key (choosing a From selects that key, and clicking the wheel moves From). The range is marked on the wheel with an arc and bright numbers. Each key plays one pass back to back; the next key comes in on the next barline with the count-in only at the start. Repeat loops the whole chain. Stop returns to the first key.
- **Random order** shuffles the keys in the range, with a fresh shuffle each pass and never the same key twice in a row. **Pause** (None / 1 bar / 2 bars; ticking Random sets 1 bar) rests between keys while the metronome and drums keep time, and "Next: E♭ major" shows over the stave and in the centre of the note wheel.
- **Direction** (first control in the Play through keys row): *Adding sharps (C G D A…)* goes clockwise round the wheel; *Adding flats (C F B♭ E♭…)* goes anticlockwise. Position numbers, the arc on the wheel, From/To, Random, Pause and the Next banner all follow it. In Chromatic order it reads *Up in semitones* / *Down in semitones*. Saved in this browser.
- The key isn't saved between visits: a fresh load always opens on C major, straight scale. The play-through range is saved as a number of keys, along with Random and Pause.

## Stave title
A title sits to the left of the stave, like a track title on the sleeve:
- **Scales & Patterns:** the scale name in written pitch, e.g. "A♭ major", "A harmonic minor" or "C dim (H–W)", with concert pitch underneath (swapped in concert view) and the pattern name above. During Play through keys it changes with each key, and in a pause it shows "Next …".
- **Chords:** the chord symbol in jazz shorthand (Cmaj7, Dm7, G7, Cø7, C°7), with concert pitch and the inversion underneath.
- **Progressions:** the chord playing now, updating live, with the progression's name above.

## Drop-down lists
Lists no longer jump back to the selected item while you scroll them. The cause was a few page-wide CSS rules (`body:has(...)`) that made the browser restyle the whole page whenever anything was shown or hidden, plus a status line that rewrote itself every second; Chrome re-syncs an open list to its selected item whenever it is restyled. Those rules now key off a simple `data-mode` attribute on the page, and status text, menus and labels are only written when they actually change.

## Tuner ribbon
A thin strip under the photo, across the whole sleeve.
- Tick **Tuner: listen to my sax** to start it. It's off by default. The choice is remembered, but the microphone is only asked for when you switch it on (after a reload with it on, the first click or key press on the page starts it).
- It shows the note in **written tenor pitch** (big), the concert note and frequency (small), and a needle from −50 to +50 cents. The green middle is in tune (±10 cents, so a note that is well in tune but not perfect still counts). The reading is smoothed (a median of the last few readings, then eased), and "In tune" only changes to Sharp or Flat beyond about ±12 cents (it comes back inside ±8), so the hint does not flicker. Every part of the ribbon has a fixed size, so nothing moves when the text changes.
- Pitch detection is YIN, written into app.js. There are no extra files and no network. The microphone is opened raw: echo cancellation, noise suppression and auto gain are all off. All input channels are mixed together, so a mono mic on **input 2 of a Scarlett 2i2** is picked up even though the interface is a stereo device.
- On CachyOS with PipeWire, choose the Scarlett as the input in the browser's site settings (the padlock or microphone icon in the address bar), or in `pavucontrol` → Recording.
- The tuner only listens. It doesn't change the playback timing, and the click/drum/sax timing tests are unchanged with it on.

### If the microphone is blocked: open the app from a local server
Some browsers (Chrome/Chromium in particular) won't give a page opened as a `file://` link access to the microphone. The ribbon then says *"Microphone blocked — see README…"* or *"Microphone not available…"*. Everything else still works from the file. For the tuner, serve the folder locally:

```
cd /path/to/sax-app
python -m http.server 8000      # or: python3 -m http.server 8000
```

Then open **http://localhost:8000** in the browser and allow the microphone when asked. `localhost` counts as a secure page, so the mic is allowed. Press Ctrl+C in the terminal to stop the server.

## Chord-tone drills (Chords mode)
These follow a YouTube lesson on learning chord tones (https://www.youtube.com/watch?v=20N4oeSHonY). The lesson's tip: **say each chord's name in your head as you play it**. The big title to the left of the stave shows the chord playing now, and the chord symbols are written above the bars.

Pick a drill from **Chord-tone drill** at the top of the Chords panel. The Root menu becomes **Key (written)**, the major key of the drill.
- **Major scale 7th arpeggios:** 1-3-5-7 up on every degree: Imaj7, ii7, iii7, IVmaj7, V7, vi7, viiø7. **Start on 4th degree** plays IV V vi vii I ii iii, so each chord type comes up early.
  - **“? What's going on” (all chord drills):** the title column left of the stave now heads with the progression and key (e.g. “3-6-2-5-1 in B major”), with the current chord, its numeral and its job underneath (e.g. “VI7 · V7 of ii (C♯m7) — secondary dominant”). The button under it opens a pop-up written for the key on the stave: what each chord does, a chord-by-chord table with any notes outside the key highlighted, and why they're there. For 3-6-2-5-1 it explains that, as in the lesson, the 3 chord is half-diminished and the 6 chord a dominant 7 on purpose (a minor ii–V into the 2 chord), and gives the strictly in-key version (iii m7, vi m7). Hover over a chord symbol on the stave for its function.
- **Note dial while playing (all of Chords mode):** as in Scales, pressing Play swaps the key wheel for the chromatic note dial. It marks the current chord's tones (brighter segments joined into a shape, with the 3rds between them labelled m3/M3) and outlines the root in dark ink; when the block chord sounds all its tones light red, then each note lights as it's played. The chord symbol is shown in the middle. Stop brings the key-picking wheel back.
- **Overview:** the stave shows the key's 7 chords on one line, each bar written as the block chord (a half note) followed by its chord tones one at a time as four quavers, root-3-5-7 going up. Above each bar is its plain Roman numeral (I ii iii IV V vi vii°) and, under it, the chord symbol showing the quality (CΔ Dm7 Em7 FΔ G7 Am7 Bø7); hover over either for its notes. The key name (e.g. Cmaj) is to the left. Playback matches the page: the piano sounds the block chord, then the sax plays the four quavers, and each one lights up red as it plays (the 'Piano chords underneath' tick box isn't shown for this drill, as the block chord is part of it).
  - **Play area:** under the stave, a large chord symbol, its numeral and notes, updating as it plays.
  - **? Numerals & symbols:** opens a pop-up explaining Roman numerals, why each degree is major 7, minor 7, dominant 7 or half-diminished, the symbols (Δ, ø), and how to practise. Esc or a click outside closes it.
  - **Roots climb step by step:** each chord starts on the next scale note *above* the last one (C4 D4 E4 F4 G4 A4 B4), never jumping down. If the top chord would run past the top of the range, the whole key moves down an octave together.
  - **Key wheel:** shows in Chords mode too (Fifths / Chromatic). Clicking a key sets the chord root / drill key, and the Key menu turns the wheel.
- **3-6-2-5-1 arpeggios:** iiiø7 – VI7 – ii m7 – V7 – Imaj7, then down the last chord (in C: Eø7 A7 Dm7 G7 Cmaj7). **Smooth voice-leading:** up the first, down the second from its 3rd (3 1 ♭7 5), up the third, down the fourth the same way, then up and down the last. In C: E G B♭ D | C♯ A G E | D F A C | B G F D | C E G B | G E C.
- **Arpeggiate a tune's chords (Autumn Leaves):** one 7th arpeggio per bar through the A section. In C (written) that's Dm7 G7 Cmaj7 Fmaj7 Bø7 E7 Am7 A7, which is concert Cm7 F7 B♭maj7 E♭maj7 Aø7 D7 Gm7 G7. It moves with the key.
- **Up and down the horn (bonus):** a non-stop crotchet line through the Autumn Leaves changes. It keeps going one way. At each chord change it moves to the nearest note of the new chord in that direction, and it turns round at the top (written F♯6, or C7 with altissimo) and bottom (written B♭3). It plays four times round, so each pass starts on a different note. If **Start on root note** is ticked (in Scales & Patterns), it begins on the root.
- **Keys:** *This key only*, *All 12, adding sharps (C G D A…)* or *All 12, adding flats (C F B♭ E♭…)*. The stave shows one key at a time and turns the page as the key changes.
- **Piano chords underneath** (on by default) plays a soft chord at each change. **Repeat** loops the drill. Count-in, metronome, drums and tempo work as usual.
- Choose **Off · one chord** to get the single chord, inversions and arpeggio back.
