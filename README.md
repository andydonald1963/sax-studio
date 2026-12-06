# Tenor Sax Studio (combined app)

Open **index.html** in Chrome. The bar at the top switches between:

- **Practice**: the sax app (scales and patterns, chords, progressions, tuner, keyboard, long tones) plus the **Scale play list** (tab at the top of the left panel: one row per key, 4ths / 5ths / chromatic / random).
- **Transcribe**: Transcribe Studio, now using the whole window.
- **Log**: an automatic practice log, grouped by day, with weekly totals, notes and CSV/JSON export.

Each section keeps its state when you switch (audio stays loaded; a recording keeps going). Whatever was playing pauses.
Shortcut: Alt+1 / Alt+2 / Alt+3 when the top bar has focus.

Everything except the microphone works when the file is opened directly. For the tuner and recording, serve the folder:
`python -m http.server 8000`, then open http://localhost:8000/.

Your original audio is never changed; Transcribe choices go into `<song>.sax.json` when you press Save choices.
Data is kept in this browser (localStorage): play list `saxStudio.scalePlaylist`, log `saxStudio.log`.

Folders: `practice/` and `transcribe/` are full copies of the two apps with small additions (`bridge.js`, help, play list, full-width CSS).
See each folder's README and CREDITS for libraries, samples and licences.
