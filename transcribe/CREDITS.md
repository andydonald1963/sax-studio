# Credits and licences

## Code
All code (app.js, stretch.js, draft.js, style.css, index.html) is written for this app; playback uses the
browser's Web Audio API. The one third-party library is **VexFlow 4.2.5** (`lib/vexflow.js`, the same copy
as Tenor Sax Studio), used to draw the Draft notes stave; MIT licence, © Mohit Muthanna Cheppudira and
contributors, see `licences/VEXFLOW_LICENSE.txt`.

- **WSOLA time-stretching** follows the method described by W. Verhelst and M. Roelands, "An overlap-add
  technique based on waveform similarity (WSOLA) for high quality time-scale modification of speech",
  ICASSP 1993. Written from the description; no third-party code.
- **Note readout** uses the YIN method (A. de Cheveigné and H. Kawahara, "YIN, a fundamental frequency
  estimator for speech and music", JASA 2002), the same code as Tenor Sax Studio's tuner.
- **Draft notes** uses YIN for pitch plus a simple loudness-jump and pitch-change note splitter and an
  8th-note grid search for the tempo, all written for this app.
  The key guess for spelling uses the Krumhansl–Kessler key profiles (C. L. Krumhansl, *Cognitive Foundations of
  Musical Pitch*, 1990), written from the published numbers.

## Fonts
Shared with Tenor Sax Studio (`fonts.css`, embedded so they work from file://), all under the SIL Open Font
Licence 1.1 (`licences/OFL-*.txt`): EB Garamond, Libre Franklin, Archivo Narrow, League Gothic, News Cycle,
Barlow Condensed and Playfair Display.

## Picture and design
`cover-sax-duotone.jpg` is the original generated duotone image from Tenor Sax Studio. The look is the same
homage to cool-jazz LP sleeves of about 1959 described in Tenor Sax Studio's CREDITS; the Nightside label
and NS–7102 catalogue number are fictitious. No historical artwork, logo, photograph or trademark is used.
