# Credits and licences

## Saxophone samples
Tenor saxophone recordings from the **Versilian Community Sample Library (VCSL)** by Versilian Studios LLC
(tenor saxophone played by Brett; "Non-Vibrato" mp & f layers and "Vibrato" sets), sampled every whole tone
from concert A♭2 to E6.

- Source: https://github.com/sgossner/VCSL (folder `Aerophones/Reed Aerophones/Tenor Saxophone`)
- Licence: Creative Commons CC0 1.0 Universal (public domain dedication) – see `licences/VCSL_LICENSE.txt`
- Changes: leading silence trimmed, converted to mono, peak-normalised, cut to 7 s with a fade-out,
  encoded as 112 kbps MP3 and embedded as base64 in `samples-*.js` so the app runs straight from file://.

## Drum samples
Also from the **VCSL** (CC0 1.0, `licences/VCSL_LICENSE.txt`): Bass Drum 1, Snare Modern 2 (hit, taps,
cross-stick), Hi-Hat (closed, pedal, open), Suspended Cymbal 1 (ride stick hit and bell), Tom 1, Conga,
Tumba, Cowbell 1, Claves 1, Small Shaker. Changes: one hit per instrument, trimmed, mono, peak-normalised,
128 kbps MP3, embedded in `samples-drums.js`. The brush "sweep" in Ballad brushes is synthesised
(filtered noise) because no CC0 brush recordings were available; the brush taps use the snare taps sample.

## Piano samples
**Salamander Grand Piano V3** by Alexander Holm (Yamaha C5), the 18-note subset (A1–C6, every minor third)
as distributed with Tone.js (https://tonejs.github.io/audio/salamander/).
Original: https://archive.org/details/SalamanderGrandPianoV3
- Licence: Creative Commons Attribution 3.0 (CC BY 3.0) – see `licences/SALAMANDER_LICENSE.txt`
- Changes: onset-trimmed and embedded as base64 MP3 in `samples-piano.js`.

## Fonts
- **EB Garamond** (wordmark, titles, chord symbols) – © The EB Garamond Project Authors
- **Libre Franklin** (interface text) – © The Libre Franklin Project Authors
- **Archivo Narrow** (small capitals labels and badges) – © The Archivo Narrow Project Authors
- **League Gothic** (stacked TENOR SAX title; a revival of Alternate Gothic) – © 2010 The League Gothic Project Authors (https://github.com/theleagueof/league-gothic)
- **News Cycle** Regular and Bold (STEREO strip, small labels and credits; a revival of News Gothic) – © 2010–2011 Nathan Willis, Reserved Font Name "News Cycle"
- **Barlow Condensed** (key wheel lettering) – © The Barlow Project Authors (Jeremy Tribby)
- **Playfair Display** Black, upright ("studio!") – © The Playfair Display Project Authors (Claus Eggers Sørensen)
All under the SIL Open Font License 1.1 (`licences/OFL-*.txt`); Latin subsets from the Fontsource
packages, embedded as base64 web fonts in `fonts.css` (browsers block font files loaded by URL from file:// pages).
League Gothic and News Cycle are the unmodified TTF files from the Google Fonts repository, embedded the same way.

## Visual design
The look is an homage to cool-jazz sleeves of about 1959: a square LP sleeve with a cream title strip in
the spirit of Contemporary Records' STEREO strips, a stacked teal title in the spirit of Esmond Edwards'
design for Coltrane's *Soultrane* (Prestige 7142, 1958) and the lettering of Cecil Taylor's *Looking
Ahead!*, and, for the title type, Reid Miles's Alternate Gothic / News Gothic lettering on Lee Morgan's
*The Sidewinder* (Blue Note 4157, 1964), set here in the free revivals League Gothic and News Cycle. The teal (#6FC9D2) is a colour match only. No historical sleeve artwork, logo, photograph or
trademark is used, and the Nightside label and NS–7101 catalogue number are fictitious. The card-stock and
print-grain textures are small original noise tiles embedded as data URIs in `style.css`.

## Libraries
- Tone.js 15.1.22 – MIT licence (`licences/TONE_LICENSE.txt`)
- VexFlow 4.2.5 – MIT licence (`licences/VEXFLOW_LICENSE.txt`)

## Tuner
- Pitch detection uses the YIN method (A. de Cheveigné and H. Kawahara, "YIN, a fundamental frequency estimator for speech and music", JASA 2002). It is written from the paper into app.js; no third-party code.

## Chord-tone drills
- The drills follow the YouTube lesson https://www.youtube.com/watch?v=20N4oeSHonY (chord tones: diatonic 7th arpeggios, 3-6-2-5-1, a tune's changes, and up and down the horn). The exercises are written from scratch for this app. Autumn Leaves (Kosma/Prévert/Mercer): only its chord changes are used, no melody.
